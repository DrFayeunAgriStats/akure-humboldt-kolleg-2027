import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fromBuffer} from 'yauzl';
import {ZipFile} from 'yazl';
import {
  buildWordFile, createWordPacket, previewWordReview, readStoredWord, readUploadedWord,
  wordPacketToken, WORD_REVIEW_MAX_BYTES
} from '../lib/word-review-document.ts';

const word = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const w14 = 'http://schemas.microsoft.com/office/word/2010/wordml';
const w15 = 'http://schemas.microsoft.com/office/word/2012/wordml';
const token = wordPacketToken('fictional-assignment', null, 'Soil cover', 'Original text.');

function zip(parts) {
  const archive = new ZipFile();
  for (const [name, text] of Object.entries(parts)) archive.addBuffer(Buffer.from(text), name);
  return new Promise((resolve, reject) => {
    const bytes = [];
    archive.outputStream.on('data', chunk => bytes.push(chunk));
    archive.outputStream.on('error', reject);
    archive.outputStream.on('end', () => resolve(Buffer.concat(bytes)));
    archive.end();
  });
}

function unzip(buffer) {
  return new Promise((resolve, reject) => {
    fromBuffer(buffer, {lazyEntries: true}, (error, archive) => {
      if (error) return reject(error);
      const files = {};
      archive.on('error', reject);
      archive.on('end', () => resolve(files));
      archive.on('entry', entry => {
        archive.openReadStream(entry, (failure, stream) => {
          if (failure) return reject(failure);
          const chunks = [];
          stream.on('error', reject);
          stream.on('data', chunk => chunks.push(chunk));
          stream.on('end', () => {
            files[entry.fileName] = Buffer.concat(chunks).toString('utf8');
            archive.readEntry();
          });
        });
      });
      archive.readEntry();
    });
  });
}

async function wordFixture() {
  const parts = await unzip(await createWordPacket('Anonymous title', 'Soil samples were collected.', token));
  parts['word/document.xml'] = '<w:document xmlns:w="' + word + '"><w:body><w:p>' +
    '<w:r><w:t>Soil samples were </w:t></w:r><w:commentRangeStart w:id="0"/>' +
    '<w:del w:id="10" w:author="Private Reviewer" w:date="2026-12-28T14:22:01Z">' +
      '<w:r><w:delText>collected</w:delText></w:r></w:del>' +
    '<w:ins w:id="11" w:author="Private Reviewer" w:date="2026-12-28T14:22:01Z"><w:r><w:rPr><w:b/>' +
      '<w:rPrChange w:id="12" w:author="Private Reviewer"><w:rPr><w:i/></w:rPr></w:rPrChange></w:rPr>' +
      '<w:t>collected weekly</w:t></w:r></w:ins>' +
    '<w:commentRangeEnd w:id="0"/><w:r><w:commentReference w:id="0"/></w:r>' +
    '<w:r><w:t>.</w:t></w:r></w:p></w:body></w:document>';
  parts['word/comments.xml'] = '<w:comments xmlns:w="' + word + '" xmlns:w14="' + w14 + '">' +
    '<w:comment w:id="0" w:author="Private Reviewer" w:initials="PR"><w:p w14:paraId="AABA0001"><w:r>' +
      '<w:t>State the sampling interval and dates.</w:t></w:r></w:p></w:comment>' +
    '<w:comment w:id="1" w:author="Private Reviewer" w:initials="PR"><w:p w14:paraId="AABA0002"><w:r>' +
      '<w:t>Also report the number of sites.</w:t></w:r></w:p></w:comment></w:comments>';
  parts['word/commentsExtended.xml'] = '<w15:commentsEx xmlns:w15="' + w15 + '">' +
    '<w15:commentEx w15:paraId="AABA0001" w15:done="0"/>' +
    '<w15:commentEx w15:paraId="AABA0002" w15:paraIdParent="AABA0001" w15:done="0"/></w15:commentsEx>';
  parts['docProps/core.xml'] = '<properties>private.reviewer@example.test</properties>';
  parts['word/people.xml'] = '<people>Private Reviewer</people>';
  parts['word/embeddings/hidden.txt'] = 'Personal content embedded by the uploader.';
  parts['word/_rels/document.xml.rels'] = '<Relationships>https://identity.example.test/PrivateReviewer</Relationships>';
  return parts;
}

test('anon Word packet includes only supplied abstract text, editable paragraphs and enabled tracking', async () => {
  const packet = await unzip(await createWordPacket('Anonymous <Title>', 'First & second.\nNew paragraph.', token));
  assert.match(packet['word/document.xml'], /Anonymous &lt;Title&gt;/);
  assert.match(packet['word/document.xml'], /First &amp; second/);
  assert.match(packet['word/settings.xml'], /trackRevisions/);
  assert.match(packet['docProps/custom.xml'], /FUTAReviewPacket/);
  assert.equal(packet['docProps/core.xml'], undefined);
});

test('retains edits, comments and replies in the preview and the anonymous downloadable Word file', async () => {
  const document = await readUploadedWord(await zip(await wordFixture()), token);
  assert.deepEqual(readStoredWord(document), document);
  const preview = previewWordReview(document);
  assert.ok(preview.paragraphs[0].some(part => part.kind === 'deleted' && part.text === 'collected'));
  assert.ok(preview.paragraphs[0].some(part => part.kind === 'inserted' && part.text === 'collected weekly'));
  assert.ok(preview.hasFormattingChanges);
  assert.equal(preview.comments[0].text, 'State the sampling interval and dates.');
  assert.equal(preview.comments[1].replyTo, '0');
  const archive = await unzip(await buildWordFile(document));
  assert.match(archive['word/document.xml'], /<w:ins .*w:author="Anonymous reviewer"/);
  assert.match(archive['word/document.xml'], /<w:del .*w:author="Anonymous reviewer"/);
  assert.match(archive['word/comments.xml'], /<w:comment .*w:author="Anonymous reviewer"/);
  assert.match(archive['word/commentsExtended.xml'], /paraIdParent="00000001"/);
  assert.equal(archive['docProps/core.xml'], undefined);
  assert.equal(archive['docProps/custom.xml'], undefined);
  assert.doesNotMatch(Object.values(archive).join(''), /Private Reviewer|identity\.example|example\.test|Personal content embedded|2026-12-28T14:22:01Z/);
});

test('rejects a file for the wrong assignment or abstract revision', async () => {
  const input = await zip(await wordFixture());
  const wrong = wordPacketToken('another-assignment', '2026-12-30T12:00:00+00:00', 'Soil cover', 'Original text.');
  await assert.rejects(readUploadedWord(input, wrong), /another assignment or an earlier version/);
});

test('rejects an untouched packet, invalid archive, and a file larger than the upload limit', async () => {
  await assert.rejects(readUploadedWord(await createWordPacket('Title', 'Some text.', token), token), /at least one Word comment/);
  await assert.rejects(readUploadedWord(Buffer.from('not a Word file'), token), /valid Microsoft Word/);
  await assert.rejects(readUploadedWord(Buffer.alloc(WORD_REVIEW_MAX_BYTES + 1), token), /2 MB/);
});

test('rejects unsupported embedded markup and unsafe XML before releasing anything', async () => {
  const parts = await wordFixture();
  const original = parts['word/document.xml'];
  parts['word/document.xml'] = original.replace('</w:p>', '<w:r><w:drawing/></w:r></w:p>');
  await assert.rejects(readUploadedWord(await zip(parts), token), /Tables, images, fields and embedded objects/);
  parts['word/document.xml'] = '<!DOCTYPE test [<!ENTITY e SYSTEM "file:///private.txt">]>' + original;
  await assert.rejects(readUploadedWord(await zip(parts), token), /unsupported XML/);
  parts['word/document.xml'] = original.replace('collected weekly', 'a'.repeat(600_000));
  await assert.rejects(readUploadedWord(await zip(parts), token), /too much markup/);
});

