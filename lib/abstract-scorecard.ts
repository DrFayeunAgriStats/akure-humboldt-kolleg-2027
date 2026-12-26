export const REVIEW_CRITERIA = [
  {id: 'alignment', label: 'Alignment with the selected sub-theme', weight: 20, levels: [
    'Outside the conference scope', 'Weak fit with the selected sub-theme', 'Fits the selected sub-theme',
    'Clearly addresses a question within the sub-theme', 'Directly addresses a central question within the sub-theme'
  ]},
  {id: 'originality', label: 'Originality and novelty', weight: 15, levels: [
    'No original contribution is evident', 'Novelty is claimed but unclear', 'Adds a modest insight, application or dataset',
    'Explains a distinct original contribution', 'Demonstrates a substantial original contribution'
  ]},
  {id: 'objective', label: 'Clarity of objective', weight: 15, levels: [
    'Objective is absent', 'Objective is vague or too broad', 'Objective is clear and answerable',
    'Objective is specific and consistent with the approach', 'Objective is precise and clearly linked to the stated gap'
  ]},
  {id: 'methods', label: 'Methodological rigour', weight: 15, levels: [
    'Approach is absent or unsuitable', 'Important design or analysis details are missing', 'Approach is suitable and adequately described',
    'Design and analysis are sound and clearly described', 'Approach fits the objective and the details allow its rigour to be judged'
  ]},
  {id: 'results', label: 'Results and discussion', weight: 15, levels: [
    'Findings are absent or unsupported', 'Findings or discussion are too limited to judge',
    'Findings address the objective with a basic discussion', 'Specific findings are supported and interpreted in context',
    'Findings are convincing and the discussion addresses uncertainty or limitations'
  ]},
  {id: 'conclusions', label: 'Conclusions, recommendations and policy implications', weight: 10, levels: [
    'Conclusions are absent or contradict the evidence', 'Conclusions or recommendations substantially exceed the evidence',
    'Conclusions follow from the findings', 'Conclusions are supported and identify an appropriate recommendation or implication',
    'Conclusions are well qualified and explain actionable recommendations or implications where relevant'
  ]},
  {id: 'english', label: 'Grammar and English readability', weight: 10, levels: [
    'Language makes the meaning largely inaccessible', 'Frequent errors obscure important points', 'Meaning is clear despite some errors',
    'Clear English with minor errors', 'Precise, readable English throughout'
  ]},
] as const;

export const PREVIOUS_CRITERIA = [
  {id: 'alignment', label: 'Alignment with the selected sub-theme', weight: 10},
  {id: 'originality', label: 'Originality and novelty', weight: 15},
  {id: 'significance', label: 'Significance and rationale', weight: 10},
  {id: 'objective', label: 'Clarity of objective', weight: 10},
  {id: 'methods', label: 'Methodological rigour', weight: 15},
  {id: 'evidence', label: 'Results and strength of evidence', weight: 15},
  {id: 'conclusions', label: 'Interpretation and conclusions', weight: 10},
  {id: 'structure', label: 'Structure and conciseness', weight: 5},
  {id: 'english', label: 'Grammar and English readability', weight: 5},
  {id: 'implications', label: 'Implications for research, practice, policy or communities', weight: 5},
] as const;

export const CURRENT_RUBRIC_VERSION = 2;
export const RUBRIC_LEVELS = [1, 2, 3, 4, 5] as const;
export type CriterionId = typeof REVIEW_CRITERIA[number]['id'];
export type Rating = typeof RUBRIC_LEVELS[number];
export type Ratings = Record<CriterionId, Rating>;
export type PreviousRatings = Record<typeof PREVIOUS_CRITERIA[number]['id'], Rating>;
export type Recommendation = 'accept' | 'revise' | 'reject';

export const REVIEW_RECOMMENDATIONS: Record<Recommendation, string> = {
  accept: 'Recommend acceptance',
  revise: 'Recommend revision',
  reject: 'Recommend rejection'
};

function parseCriterionRatings<K extends string>(value: unknown, criteria: readonly {id: K}[]): Record<K, Rating> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const candidate = value as Record<string, unknown>;
  if (Object.keys(candidate).length !== criteria.length) return null;
  const ratings = {} as Record<K, Rating>;
  for (const {id} of criteria) {
    const score = candidate[id];
    if (!Object.hasOwn(candidate, id) || !RUBRIC_LEVELS.includes(score as Rating)) return null;
    ratings[id] = score as Rating;
  }
  return ratings;
}

export function parseRatings(value: unknown): Ratings | null {
  return parseCriterionRatings(value, REVIEW_CRITERIA);
}

export function parsePreviousRatings(value: unknown): PreviousRatings | null {
  return parseCriterionRatings(value, PREVIOUS_CRITERIA);
}

export function previousWeightedTotal(ratings: PreviousRatings): number {
  return PREVIOUS_CRITERIA.reduce((total, criterion) => total + ratings[criterion.id] * criterion.weight / 5, 0);
}

export function weightedTotal(ratings: Ratings): number {
  return REVIEW_CRITERIA.reduce((total, criterion) => total + ratings[criterion.id] * criterion.weight / 5, 0);
}

export function sameAbstractVersion(left: string | null, right: string | null): boolean {
  // Both timestamps come from PostgREST and preserve PostgreSQL's fractional precision.
  return left === right;
}

export function panelScores(human: {total: number; recommendation: Recommendation}[], ai: number | null = null) {
  const totals = human.map(review => review.total);
  const average = totals.length ? totals.reduce((sum, total) => sum + total, 0) / totals.length : null;
  const combined = ai !== null && average !== null && human.length >= 2
    ? 0.75 * average + 0.25 * ai
    : null;
  return {
    count: human.length,
    average,
    combined,
    provisional: human.length < 3,
    scoreDisagreement: human.length > 1 && Math.max(...totals) - Math.min(...totals) >= 20,
    recommendationDisagreement: human.some(review => review.recommendation === 'accept') &&
      human.some(review => review.recommendation === 'reject')
  };
}

export function displayScore(score: number | null): string {
  return score === null ? '—' : `${score.toFixed(1)} / 100`;
}
