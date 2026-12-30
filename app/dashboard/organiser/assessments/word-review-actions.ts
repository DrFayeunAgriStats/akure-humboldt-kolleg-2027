'use server';

import {revalidatePath} from 'next/cache';
import {revisionUuid} from '@/lib/revisions';
import {getSupabaseServer, requireRole} from '@/lib/supabase/server';
import {readStoredWord} from '@/lib/word-review-document';
import {loadWordReview} from '@/lib/word-review-data';

export async function releaseWordReview(_previous: {error?: string}, form: FormData) {
  if (!await requireRole('organiser').catch(() => null)) return {error: 'Organiser access required.'};
  const file = form.get('file');
  if (typeof file !== 'string' || !revisionUuid.test(file) || form.get('confirmed') !== 'yes') {
    return {error: 'Preview the Word review and confirm that it is ready to release.'};
  }
  const db = await getSupabaseServer();
  const {data: review, error: lookupError} = await loadWordReview(db, file);
  if (lookupError || !review) return {error: 'Open the current Word review and preview it again.'};
  try {
    const document = readStoredWord(review.document);
    const {data: abstract, error} = await db.rpc('release_conference_word_review', {p_file: file, p_document: document});
    if (error?.code === '40001') return {error: 'The review or abstract changed. Open the current version and preview it again.'};
    if (error || typeof abstract !== 'string') return {error: 'The Word review could not be released. Please try again.'};
    revalidatePath('/dashboard/organiser/assessments');
    revalidatePath('/dashboard');
    revalidatePath('/dashboard/abstracts/' + abstract + '/revise');
    return {};
  } catch {
    return {error: 'This Word review could not be opened. Ask the reviewer to upload it again.'};
  }
}
