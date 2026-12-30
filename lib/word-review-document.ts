import {createHash} from 'node:crypto';
import {DOMParser, type Element} from '@xmldom/xmldom';
import {fromBuffer, type ZipFile} from 'yauzl';
import {ZipFile as WordZip} from 'yazl';

const WORD = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const WORD14 = 'http://schemas.microsoft.com/office/word/2010/wordml';
const WORD15 = 'http://schemas.microsoft.com/office/word/2012/wordml';
const COMPAT = 'http://schemas.openxmlformats.org/markup-compatibility/2006';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PKG_REL = 'http://schemas.openxmlformats.org/package/2006/relationships';
const CUSTOM = 'http://schemas.openxmlformats.org/officeDocument/2006/custom-properties';
const VT = 'http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes';
const AUTHOR = 'Anonymous reviewer';
const MAX_PART_BYTES = 512 * 1024;
const PARTS = new Set(['word/document.xml', 'word/comments.xml', 'word/commentsExtended.xml', 'docProps/custom.xml']);

export const WORD_REVIEW_MAX_BYTES = 2 * 1024 * 1024;
export const DOCX_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const WORD_REVIEW_XML_LIMIT = 1_000_000;

export type ReviewedWord = {document: string; comments: string; threads: string};
export type ReviewPreview = {
  paragraphs: {text: string; kind: 'plain' | 'inserted' | 'deleted' | 'note'}[][];
  comments: {id: string; text: string; replyTo?: string}[];
  hasFormattingChanges: boolean;
};

export class WordReviewError extends Error {}

function invalid(message: string): never {
  throw new WordReviewError(message);
}

function escapeXml(text: string) {
  return text.replace(/[&<>"']/g, s => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&apos;'}[s]!));
}

const elements = (element: Element) =>
  Array.from(element.childNodes).filter((node): node is Element => node.nodeType === 1);

function root(xml: string, namespace: string, name: string): Element {
  if (!xml || Buffer.byteLength(xml) > WORD_REVIEW_XML_LIMIT || /<!\s*(?:DOCTYPE|ENTITY)/i.test(xml)) {
    invalid('The Word document contains unsupported XML.');
  }
  let stopped = false;
  const document = new DOMParser({onError: () => {stopped = true;}}).parseFromString(xml, 'application/xml');
  const element = document.documentElement;
  if (stopped || !element || element.namespaceURI !== namespace || element.localName !== name) {
    invalid('The Word document is incomplete or unsupported.');
  }
  return element;
}

function readWordParts(buffer: Buffer): Promise<Map<string, string>> {
  if (!buffer.length || buffer.length > WORD_REVIEW_MAX_BYTES) {
    return Promise.reject(new WordReviewError('Choose a .docx file of 2 MB or less.'));
  }
  return new Promise((resolve, reject) => {
    fromBuffer(buffer, {lazyEntries: true, validateEntrySizes: true}, (error, zip) => {
      if (error || !zip) {
        reject(new WordReviewError('Choose a valid Microsoft Word .docx file.'));
        return;
      }
      if (zip.entryCount > 256) {
        zip.close();
        reject(new WordReviewError('This Word file contains too many embedded parts.'));
        return;
      }
      readEntries(zip, resolve, reject);
    });
  });
}

function readEntries(zip: ZipFile, resolve: (parts: Map<string, string>) => void, reject: (error: Error) => void) {
  const parts = new Map<string, string>();
  const fail = (message: string) => {
    reject(new WordReviewError(message));
    zip.close();
  };
  zip.on('error', () => fail('The Word file could not be read.'));
  zip.on('end', () => resolve(parts));
  zip.on('entry', entry => {
    if (!PARTS.has(entry.fileName)) {
      zip.readEntry();
      return;
    }
    if (parts.has(entry.fileName) || entry.uncompressedSize > MAX_PART_BYTES) {
      fail('The Word file contains duplicate parts or too much markup.');
      return;
    }
    zip.openReadStream(entry, (error, stream) => {
      if (error || !stream) {
        fail('The Word file could not be read.');
        return;
      }
      let bytes = 0;
      const chunks: Buffer[] = [];
      stream.on('data', (chunk: Buffer) => {
        bytes += chunk.length;
        if (bytes > MAX_PART_BYTES) stream.destroy(new Error('Word XML exceeds the size limit'));
        else chunks.push(chunk);
      });
      stream.on('error', () => fail('The Word file is damaged or has too much markup.'));
      stream.on('end', () => {
        try {
          parts.set(entry.fileName, new TextDecoder('utf-8', {fatal: true}).decode(Buffer.concat(chunks)));
          zip.readEntry();
        } catch {
          fail('The Word file has an unsupported text encoding.');
        }
      });
    });
  });
  zip.readEntry();
}

const revisionTags = new Set(['ins','del','moveFrom','moveTo','pPrChange','rPrChange']);
const commentTags = new Set(['commentRangeStart','commentRangeEnd','commentReference']);
const styleTags = new Set(['b','i','strike','dstrike','bCs','iCs','caps','smallCaps','rtl','cs']);
const passthrough = new Set(['body','p','r','pPr','rPr','tab','br','cr','noBreakHyphen','softHyphen']);
const ignore = new Set([
  'bookmarkStart','bookmarkEnd','proofErr','lastRenderedPageBreak','sectPr','permStart','permEnd',
  'moveFromRangeStart','moveFromRangeEnd','moveToRangeStart','moveToRangeEnd'
]);
const unwrap = new Set(['hyperlink','smartTag','customXml']);
const textTags = new Set(['t','delText']);

function idOf(node: Element): string {
  const id = node.getAttributeNS(WORD, 'id') ?? '';
  if (!/^\d{1,10}$/.test(id) || Number(id) > 2147483647) invalid('The Word file has an invalid annotation.');
  return String(Number(id));
}

type CleanState = {nodes: number; revisions: number; anchors: Set<string>; paraIds: Map<string, string>; comment: boolean};

function clean(node: Element, state: CleanState, depth = 0, parent = ''): string {
  if (depth > 70 || ++state.nodes > 25000) invalid('The Word file contains too much markup.');
  const name = node.localName ?? '';
  if (node.namespaceURI !== WORD) invalid('Use text, comments and tracked changes in the downloaded Word file.');
  const children = () => elements(node).map(child => clean(child, state, depth + 1, name)).join('');
  if (textTags.has(name)) return '<w:' + name + ' xml:space="preserve">' + escapeXml(node.textContent ?? '') + '</w:' + name + '>';
  if (revisionTags.has(name)) {
    idOf(node);
    const tag = name === 'moveFrom' ? 'del' : name === 'moveTo' ? 'ins' : name;
    return '<w:' + tag + ' w:id="' + (++state.revisions) + '" w:author="' + AUTHOR + '">' + children() + '</w:' + tag + '>';
  }
  if (commentTags.has(name)) {
    const id = idOf(node);
    state.anchors.add(id);
    return '<w:' + name + ' w:id="' + id + '"/>';
  }
  if (styleTags.has(name) && parent === 'rPr') {
    const value = node.getAttributeNS(WORD, 'val');
    return '<w:' + name + (value !== null && /^(?:1|0|true|false|on|off)$/.test(value) ? ' w:val="' + value + '"' : '') + '/>';
  }
  if (name === 'u' && parent === 'rPr') {
    const value = node.getAttributeNS(WORD, 'val') ?? 'single';
    return '<w:u w:val="' + (value === 'none' || value === 'double' ? value : 'single') + '"/>';
  }
  if (name === 'sz' && parent === 'rPr') {
    const value = node.getAttributeNS(WORD, 'val') ?? '';
    return /^\d{1,3}$/.test(value) && Number(value) >= 12 && Number(value) <= 144 ? '<w:sz w:val="' + value + '"/>' : '';
  }
  if (passthrough.has(name)) {
    let attrs = '';
    if (state.comment && name === 'p') {
      const id = node.getAttributeNS(WORD14, 'paraId');
      if (id && /^[0-9A-F]{8}$/i.test(id)) {
        const canonical = (state.paraIds.size + 1).toString(16).toUpperCase().padStart(8, '0');
        if (state.paraIds.has(id.toUpperCase())) invalid('Word comment paragraph identifiers repeat.');
        state.paraIds.set(id.toUpperCase(), canonical);
        attrs = ' w14:paraId="' + canonical + '"';
      }
    }
    const content = children();
    return '<w:' + name + attrs + (content ? '>' + content + '</w:' + name + '>' : '/>');
  }
  if (unwrap.has(name)) return children();
  if (ignore.has(name) || parent === 'rPr' || parent === 'pPr') return '';
  if (state.comment && name === 'annotationRef') return '<w:annotationRef/>';
  invalid('Use plain paragraphs, comments and Track Changes. Tables, images, fields and embedded objects are not supported.');
}

function cleanParts(input: ReviewedWord): ReviewedWord {
  const state: CleanState = {nodes: 0, revisions: 0, anchors: new Set(), paraIds: new Map(), comment: false};
  const source = root(input.document, WORD, 'document');
  const documentBody = elements(source).filter(node => node.namespaceURI === WORD && node.localName === 'body');
  if (documentBody.length !== 1) invalid('The Word file has no review text.');
  const body = clean(documentBody[0], state);
  const document = '<w:document xmlns:w="' + WORD + '">' + body + '</w:document>';

  const commentIds = new Set<string>();
  const commentText = input.comments ? elements(root(input.comments, WORD, 'comments')).map(comment => {
    if (comment.namespaceURI !== WORD || comment.localName !== 'comment') invalid('The Word comments are unsupported.');
    const id = idOf(comment);
    if (commentIds.has(id)) invalid('Word comment identifiers repeat.');
    commentIds.add(id);
    state.comment = true;
    const body = elements(comment).map(node => clean(node, state)).join('');
    return '<w:comment w:id="' + id + '" w:author="' + AUTHOR + '" w:initials="AR">' + body + '</w:comment>';
  }).join('') : '';
  if ([...state.anchors].some(id => !commentIds.has(id))) invalid('One or more Word comments could not be matched to the text.');
  const comments = commentText ? '<w:comments xmlns:w="' + WORD + '" xmlns:w14="' + WORD14 +
    '" xmlns:mc="' + COMPAT + '" mc:Ignorable="w14">' + commentText + '</w:comments>' : '';
  const threadsText = input.threads && comments ? elements(root(input.threads, WORD15, 'commentsEx')).map(node => {
    const para = state.paraIds.get((node.getAttributeNS(WORD15, 'paraId') ?? '').toUpperCase());
    const parent = state.paraIds.get((node.getAttributeNS(WORD15, 'paraIdParent') ?? '').toUpperCase());
    if (node.namespaceURI !== WORD15 || node.localName !== 'commentEx' || !para) return '';
    const done = /^(?:1|true)$/.test(node.getAttributeNS(WORD15, 'done') ?? '') ? '1' : '0';
    return '<w15:commentEx w15:paraId="' + para + '"' + (parent ? ' w15:paraIdParent="' + parent + '"' : '') + ' w15:done="' + done + '"/>';
  }).join('') : '';
  const threads = threadsText ? '<w15:commentsEx xmlns:w15="' + WORD15 + '">' + threadsText + '</w15:commentsEx>' : '';
  if (Buffer.byteLength(document + comments + threads) > WORD_REVIEW_XML_LIMIT) invalid('The Word review has too much markup.');
  return {document, comments, threads};
}

export function readStoredWord(value: unknown): ReviewedWord {
  const data = value as Partial<ReviewedWord> | null;
  if (!data || typeof data.document !== 'string' || typeof data.comments !== 'string' || typeof data.threads !== 'string') {
    invalid('This Word review could not be opened.');
  }
  return cleanParts({document: data.document, comments: data.comments, threads: data.threads});
}

export function wordPacketToken(assignment: string, revision: string | null, title: string, body: string) {
  return createHash('sha256').update(JSON.stringify([assignment, revision, title, body])).digest('hex');
}

export async function readUploadedWord(buffer: Buffer, token: string) {
  const parts = await readWordParts(buffer);
  const metadata = parts.get('docProps/custom.xml');
  if (!metadata) invalid('Use the Word copy downloaded for this abstract and save it as .docx.');
  const prop = elements(root(metadata, CUSTOM, 'Properties')).find(node =>
    node.namespaceURI === CUSTOM && node.localName === 'property' && node.getAttribute('name') === 'FUTAReviewPacket');
  if (prop?.textContent !== token) invalid('This file is for another assignment or an earlier version. Download a fresh Word copy.');
  const review = cleanParts({
    document: parts.get('word/document.xml') ?? '',
    comments: parts.get('word/comments.xml') ?? '',
    threads: parts.get('word/commentsExtended.xml') ?? ''
  });
  if (!review.comments && !/<w:(?:ins|del|rPrChange|pPrChange)\b/.test(review.document)) {
    invalid('Add at least one Word comment or use Track Changes before uploading.');
  }
  return review;
}

function relationship(id: string, type: string, target: string) {
  return '<Relationship Id="' + id + '" Type="' + type + '" Target="' + target + '"/>';
}

export async function buildWordFile(review: ReviewedWord, packet?: string): Promise<Buffer> {
  const zip = new WordZip();
  const add = (name: string, xml: string) => zip.addBuffer(Buffer.from('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + xml), name);
  const override = (part: string, type: string) => '<Override PartName="/' + part + '" ContentType="' + type + '"/>';
  const wordType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.';
  add('[Content_Types].xml', '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
    override('word/document.xml', wordType + 'document.main+xml') +
    (packet ? override('docProps/custom.xml', 'application/vnd.openxmlformats-officedocument.custom-properties+xml') + override('word/settings.xml', wordType + 'settings+xml') : '') +
    (review.comments ? override('word/comments.xml', wordType + 'comments+xml') : '') +
    (review.threads ? override('word/commentsExtended.xml', 'application/vnd.openxmlformats-officedocument.wordprocessingml.commentsExtended+xml') : '') + '</Types>');
  add('_rels/.rels', '<Relationships xmlns="' + PKG_REL + '">' + relationship('rId1', REL + '/officeDocument', 'word/document.xml') +
    (packet ? relationship('rId2', REL + '/custom-properties', 'docProps/custom.xml') : '') + '</Relationships>');
  if (packet || review.comments) {
    add('word/_rels/document.xml.rels', '<Relationships xmlns="' + PKG_REL + '">' +
      (packet ? relationship('rId1', REL + '/settings', 'settings.xml') : '') +
      (review.comments ? relationship('rId2', REL + '/comments', 'comments.xml') : '') +
      (review.threads ? relationship('rId3', 'http://schemas.microsoft.com/office/2011/relationships/commentsExtended', 'commentsExtended.xml') : '') +
      '</Relationships>');
  }
  add('word/document.xml', review.document);
  if (review.comments) add('word/comments.xml', review.comments);
  if (review.threads) add('word/commentsExtended.xml', review.threads);
  if (packet) {
    add('word/settings.xml', '<w:settings xmlns:w="' + WORD + '"><w:trackRevisions/></w:settings>');
    add('docProps/custom.xml', '<Properties xmlns="' + CUSTOM + '" xmlns:vt="' + VT +
      '"><property fmtid="{D5CDD505-2E9C-101B-9397-08002B2CF9AE}" pid="2" name="FUTAReviewPacket"><vt:lpwstr>' +
      escapeXml(packet) + '</vt:lpwstr></property></Properties>');
  }
  const chunks: Buffer[] = [];
  return new Promise((resolve, reject) => {
    zip.outputStream.on('data', chunk => chunks.push(chunk));
    zip.outputStream.on('error', reject);
    zip.outputStream.on('end', () => resolve(Buffer.concat(chunks)));
    zip.end();
  });
}

export function createWordPacket(title: string, body: string, token: string) {
  const paragraphs = [title, ...body.split(/\r?\n/)].map((text, index) =>
    '<w:p><w:r>' + (index ? '' : '<w:rPr><w:b/><w:sz w:val="32"/></w:rPr>') +
    '<w:t xml:space="preserve">' + escapeXml(text) + '</w:t></w:r></w:p>').join('');
  return buildWordFile({document: '<w:document xmlns:w="' + WORD + '"><w:body>' + paragraphs +
    '</w:body></w:document>', comments: '', threads: ''}, token);
}

function visibleText(node: Element): string {
  if (textTags.has(node.localName ?? '')) return node.textContent ?? '';
  if (node.localName === 'tab') return '\t';
  if (node.localName === 'br' || node.localName === 'cr') return '\n';
  return elements(node).map(visibleText).join(node.localName === 'comment' ? '\n' : '');
}

export function previewWordReview(data: ReviewedWord): ReviewPreview {
  const document = root(data.document, WORD, 'document');
  const paraToComment = new Map<string, string>();
  const replies = new Map<string, string>();
  const comments = data.comments ? elements(root(data.comments, WORD, 'comments')) : [];
  for (const comment of comments) {
    for (const para of elements(comment)) {
      const id = para.getAttributeNS(WORD14, 'paraId');
      if (id) paraToComment.set(id, idOf(comment));
    }
  }
  if (data.threads) for (const thread of elements(root(data.threads, WORD15, 'commentsEx'))) {
    const id = paraToComment.get(thread.getAttributeNS(WORD15, 'paraId') ?? '');
    const parent = paraToComment.get(thread.getAttributeNS(WORD15, 'paraIdParent') ?? '');
    if (id && parent) replies.set(id, parent);
  }
  const parts = (node: Element, kind: ReviewPreview['paragraphs'][number][number]['kind']): ReviewPreview['paragraphs'][number] => {
    if (node.localName === 'ins') return elements(node).flatMap(child => parts(child, 'inserted'));
    if (node.localName === 'del') return elements(node).flatMap(child => parts(child, 'deleted'));
    if (node.localName === 'commentReference') return [{text: ' [Comment ' + idOf(node) + ']', kind: 'note'}];
    if (node.localName === 'pPr' || node.localName === 'rPr') return [];
    const name = node.localName ?? '';
    if (textTags.has(name) || ['tab','br','cr'].includes(name)) return [{text: visibleText(node), kind}];
    return elements(node).flatMap(child => parts(child, kind));
  };
  const paragraphs = Array.from(document.getElementsByTagNameNS(WORD, 'p')).map(node => parts(node, 'plain'));
  return {
    paragraphs,
    comments: comments.map(comment => ({id: idOf(comment), text: visibleText(comment), replyTo: replies.get(idOf(comment))})),
    hasFormattingChanges: /<w:(?:rPrChange|pPrChange)\b/.test(data.document)
  };
}

