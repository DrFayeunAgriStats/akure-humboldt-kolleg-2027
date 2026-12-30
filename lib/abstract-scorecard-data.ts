import type {getSupabaseServer} from '@/lib/supabase/server';
import {
  CURRENT_RUBRIC_VERSION, type PreviousRatings, type Ratings, type Recommendation,
  panelScores, parsePreviousRatings, parseRatings, previousWeightedTotal, sameAbstractVersion, weightedTotal
} from '@/lib/abstract-scorecard';

type Database = Awaited<ReturnType<typeof getSupabaseServer>>;
export type Scorecard = {
  id: string;
  abstract_id: string;
  assignment_id: string;
  reviewer_id: string;
  reviewed_revision_at: string | null;
  recommendation: Recommendation;
  comments: string;
  author_comments: string;
  updated_at: string;
  total: number;
} & ({rubric_version: 1; ratings: PreviousRatings} |
  {rubric_version: typeof CURRENT_RUBRIC_VERSION; ratings: Ratings});

export async function loadScorecards(db: Database, ids: string[]) {
  if (!ids.length) return {rows: [], unavailable: false} as {rows: Scorecard[]; unavailable: boolean};
  const rows: Scorecard[] = [];
  const limit = 200;
  for (let offset = 0; ; offset += limit) {
    const result = await db.from('abstract_review_scorecards')
      .select('id,abstract_id,assignment_id,reviewer_id,reviewed_revision_at,rubric_version,ratings,recommendation,comments,author_comments,updated_at')
      .in('abstract_id', ids).order('id').range(offset, offset + limit - 1);
    if (result.error) return {rows: [], unavailable: true};
    for (const row of result.data ?? []) {
      if (row.rubric_version === 1) {
        const ratings = parsePreviousRatings(row.ratings);
        if (!ratings) return {rows: [], unavailable: true};
        rows.push({...row, rubric_version: 1, ratings, total: previousWeightedTotal(ratings)} as Scorecard);
      } else if (row.rubric_version === CURRENT_RUBRIC_VERSION) {
        const ratings = parseRatings(row.ratings);
        if (!ratings) return {rows: [], unavailable: true};
        rows.push({...row, rubric_version: CURRENT_RUBRIC_VERSION, ratings, total: weightedTotal(ratings)} as Scorecard);
      } else {
        return {rows: [], unavailable: true};
      }
    }
    if ((result.data?.length ?? 0) < limit) return {rows, unavailable: false};
  }
}

export function currentScorecards(rows: Scorecard[], abstractId: string, revision: string | null) {
  return rows.filter(row => row.abstract_id === abstractId && row.rubric_version === CURRENT_RUBRIC_VERSION &&
    sameAbstractVersion(row.reviewed_revision_at, revision));
}

export function abstractScoreSummary(rows: Scorecard[], abstractId: string, revision: string | null) {
  return panelScores(currentScorecards(rows, abstractId, revision));
}

