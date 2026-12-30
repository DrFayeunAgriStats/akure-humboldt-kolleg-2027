import {NextRequest, NextResponse} from 'next/server';
import {error} from '@/lib/api';
import {abstractReference} from '@/lib/conference-mode-shared';
import {revisionUuid} from '@/lib/revisions';
import {getSupabaseServer, requireRole} from '@/lib/supabase/server';
import {loadWordReview} from '@/lib/word-review-data';
import {
  buildWordFile, createWordPacket, DOCX_TYPE, readStoredWord, readUploadedWord,
  WORD_REVIEW_MAX_BYTES, WordReviewError, wordPacketToken
} from '@/lib/word-review-document';

export const runtime = 'nodejs';
type Database = Awaited<ReturnType<typeof getSupabaseServer>>;
type Packet = {
  assignment_id: string; revision_submitted_at: string | null; serial_number: number;
  title: string | null; body: string | null; is_demo: boolean;
};

async function getPacket(db: Database, assignment: string) {
  const {data, error: failure} = await db.rpc('conference_anonymous_review_packets')
    .eq('assignment_id', assignment).maybeSingle<Packet>();
  return {packet: data, failed: Boolean(failure)};
}

function download(file: Buffer, name: string) {
  return new Response(new Uint8Array(file), {headers: {
    'Content-Type': DOCX_TYPE, 'Content-Disposition': 'attachment; filename="' + name + '"',
    'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff'
  }});
}

export async function GET(request: NextRequest) {
  const assignment = request.nextUrl.searchParams.get('assignment');
  const file = request.nextUrl.searchParams.get('file');
  if (file && !assignment && revisionUuid.test(file)) {
    const db = await getSupabaseServer();
    const {data: {user}} = await db.auth.getUser();
    if (!user) return error('Sign in to download this Word review.', 403);
    const {data, error: failure} = await loadWordReview(db, file);
    if (failure) return error('This Word review could not be loaded.', 500);
    if (!data) return error('This Word review is unavailable.', 404);
    try {
      const doc = await buildWordFile(readStoredWord(data.document));
      return download(doc, abstractReference(data.serial_number, data.is_demo) + '-anonymous-review.docx');
    } catch {
      return error('This Word review could not be opened.', 422);
    }
  }
  if (!assignment || file || !revisionUuid.test(assignment)) return error('Choose a Word review or a review assignment.');
  if (!await requireRole('reviewer').catch(() => null)) return error('Reviewer access required.', 403);
  const db = await getSupabaseServer();
  const {packet, failed} = await getPacket(db, assignment);
  if (failed) return error('The assigned abstract could not be loaded.', 500);
  if (!packet?.title || !packet.body) return error('The anonymous abstract is unavailable.', 404);
  const tag = wordPacketToken(assignment, packet.revision_submitted_at, packet.title, packet.body);
  return download(await createWordPacket(packet.title, packet.body, tag),
    abstractReference(packet.serial_number, packet.is_demo) + '-for-review.docx');
}

export async function POST(request: NextRequest) {
  if (!await requireRole('reviewer').catch(() => null)) return error('Reviewer access required.', 403);
  if (Number(request.headers.get('content-length')) > WORD_REVIEW_MAX_BYTES + 16384) {
    return error('Choose a Word .docx file of 2 MB or less.', 413);
  }
  const data = await request.formData().catch(() => null);
  const assignment = data?.get('assignment');
  const file = data?.get('file');
  if (typeof assignment !== 'string' || !revisionUuid.test(assignment) ||
      !(file instanceof File) || !file.name.toLowerCase().endsWith('.docx')) {
    return error('Choose a Microsoft Word .docx file for this assignment.');
  }
  if (file.size > WORD_REVIEW_MAX_BYTES) return error('Choose a Word .docx file of 2 MB or less.', 413);
  const db = await getSupabaseServer();
  const {packet, failed} = await getPacket(db, assignment);
  if (failed) return error('The assigned abstract could not be loaded.', 500);
  if (!packet?.title || !packet.body) return error('The anonymous abstract is unavailable.', 404);

  try {
    const tag = wordPacketToken(assignment, packet.revision_submitted_at, packet.title, packet.body);
    const document = await readUploadedWord(Buffer.from(await file.arrayBuffer()), tag);
    const {error: failure} = await db.rpc('save_conference_word_review', {
      p_assignment: assignment, p_revision: packet.revision_submitted_at, p_title: packet.title, p_body: packet.body,
      p_document: document
    });
    if (failure?.code === '40001') return error('The anonymous abstract changed. Download a fresh Word copy.', 409);
    if (failure?.code === '42501') return error('This review assignment is no longer available to you.', 403);
    if (failure) return error('The Word review could not be saved. Please try again.', 500);
    return NextResponse.json({saved: true});
  } catch (failure) {
    return error(failure instanceof WordReviewError ? failure.message : 'This Word file could not be opened. Resave it as .docx and try again.', 422);
  }
}
