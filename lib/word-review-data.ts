import type {getSupabaseServer} from '@/lib/supabase/server';

type Database = Awaited<ReturnType<typeof getSupabaseServer>>;
export type WordReviewFile = {
  id: string;
  abstract_id: string;
  assignment_id: string | null;
  uploaded_at: string | null;
  released_at: string | null;
  current_version: boolean;
  can_release: boolean;
};

export async function listWordReviews(db: Database, abstract: string | null = null) {
  const {data, error} = await db.rpc('list_conference_word_reviews', {p_abstract: abstract});
  return {files: (data ?? []) as WordReviewFile[], unavailable: Boolean(error)};
}

export function loadWordReview(db: Database, file: string) {
  return db.rpc('get_conference_word_review', {p_file: file}).maybeSingle<{
    abstract_id: string; serial_number: number; is_demo: boolean; document: unknown
  }>();
}
