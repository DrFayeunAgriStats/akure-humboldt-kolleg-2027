import {NextRequest, NextResponse} from 'next/server';
import {error, validText} from '@/lib/api';
import {parseRatings, REVIEW_RECOMMENDATIONS} from '@/lib/abstract-scorecard';
import {requireRole, getSupabaseServer} from '@/lib/supabase/server';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: NextRequest) {
  const reviewer = await requireRole('reviewer').catch(() => null);
  if (!reviewer) return error('Reviewer permission required.', 403);
  const data = await request.json().catch(() => null);
  const ratings = parseRatings(data?.ratings);
  if (!data || typeof data.assignment_id !== 'string' || !uuid.test(data.assignment_id) || !ratings ||
      typeof data.recommendation !== 'string' || !Object.hasOwn(REVIEW_RECOMMENDATIONS, data.recommendation) ||
      !validText(data.comments, 0, 4000) || !validText(data.author_comments ?? '', 0, 4000) ||
      (!data.comments.trim() && !data.author_comments?.trim()) ||
      !(data.revision_at === null || (typeof data.revision_at === 'string' &&
        data.revision_at.length <= 40 && Number.isFinite(Date.parse(data.revision_at))))) {
    return error('Give all seven criteria an integer score from 1 to 5, choose a recommendation and add comments.');
  }

  const db = await getSupabaseServer();
  const result = await db.rpc('save_conference_abstract_scorecard', {
    p_assignment: data.assignment_id,
    p_revision: data.revision_at,
    p_ratings: ratings,
    p_recommendation: data.recommendation,
    p_comments: data.comments.trim(),
    p_author_comments: data.author_comments?.trim() ?? null
  });
  if (result.error?.code === '40001') {
    return error('The abstract has been revised. Refresh the page and assess the latest version.', 409);
  }
  if (result.error?.code === '55000') return error('This abstract is waiting for its anonymous copy.', 409);
  if (result.error?.code === '42501') return error('This review assignment is no longer available to you.', 403);
  if (result.error?.code === '22023') return error('Check the ratings, recommendation and feedback fields.');
  if (result.error) return error('The scorecard could not be saved. Please try again.', 500);
  return NextResponse.json({saved: true});
}

