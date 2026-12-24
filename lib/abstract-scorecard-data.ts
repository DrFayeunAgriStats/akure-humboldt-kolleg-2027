import type {getSupabaseServer} from '@/lib/supabase/server';
import {
  type Ratings, type Recommendation, panelScores, parseRatings, sameAbstractVersion, weightedTotal
} from '@/lib/abstract-scorecard';

type Database = Awaited<ReturnType<typeof getSupabaseServer>>;
export type Scorecard = {
  id: string;
  abstract_id: string;
  assignment_id: string;
  reviewer_id: string;
  reviewed_revision_at: string | null;
  ratings: Ratings;
  recommendation: Recommendation;
  comments: string;
  updated_at: string;
  total: number;
};

export async function loadScorecards(db: Database, ids: string[]) {
  if (!ids.length) return {rows: [], unavailable: false} as {rows: Scorecard[]; unavailable: boolean};
  const rows: Scorecard[] = [];
  const limit = 200;
  for (let offset = 0; ; offset += limit) {
    const result = await db.from('abstract_review_scorecards')
      .select('id,abstract_id,assignment_id,reviewer_id,reviewed_revision_at,ratings,recommendation,comments,updated_at')
      .in('abstract_id', ids).order('id').range(offset, offset + limit - 1);
    if (result.error) return {rows: [], unavailable: true};
    for (const row of result.data ?? []) {
      const ratings = parseRatings(row.ratings);
      if (!ratings) return {rows: [], unavailable: true};
      rows.push({...row, ratings, total: weightedTotal(ratings)} as Scorecard);
    }
    if ((result.data?.length ?? 0) < limit) return {rows, unavailable: false};
  }
}

export function currentScorecards(rows: Scorecard[], abstractId: string, revision: string | null) {
  return rows.filter(row => row.abstract_id === abstractId && sameAbstractVersion(row.reviewed_revision_at, revision));
}

export function abstractScoreSummary(rows: Scorecard[], abstractId: string, revision: string | null) {
  return panelScores(currentScorecards(rows, abstractId, revision));
}
