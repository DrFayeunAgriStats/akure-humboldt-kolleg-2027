export const REVIEW_CRITERIA = [
  {id: 'alignment', label: 'Alignment with the selected sub-theme', weight: 10, levels: [
    'Outside the conference scope', 'Weak fit with the selected sub-theme', 'Fits the selected sub-theme',
    'Clearly addresses a question within the sub-theme', 'Directly addresses a central question within the sub-theme'
  ]},
  {id: 'originality', label: 'Originality and novelty', weight: 15, levels: [
    'No original contribution is evident', 'Novelty is claimed but unclear', 'Adds a modest insight, application or dataset',
    'Explains a distinct original contribution', 'Demonstrates a substantial original contribution'
  ]},
  {id: 'significance', label: 'Significance and rationale', weight: 10, levels: [
    'No substantive problem or rationale is stated', 'Problem is named without a clear rationale', 'Explains why the problem matters',
    'Identifies an important gap and justifies the work', 'Makes a compelling case for addressing a consequential gap'
  ]},
  {id: 'objective', label: 'Clarity of objective', weight: 10, levels: [
    'Objective is absent', 'Objective is vague or too broad', 'Objective is clear and answerable',
    'Objective is specific and consistent with the approach', 'Objective is precise and clearly linked to the stated gap'
  ]},
  {id: 'methods', label: 'Methodological rigour', weight: 15, levels: [
    'Approach is absent or unsuitable', 'Important design or analysis details are missing', 'Approach is suitable and adequately described',
    'Design and analysis are sound and clearly described', 'Approach fits the objective and the details allow its rigour to be judged'
  ]},
  {id: 'evidence', label: 'Results and strength of evidence', weight: 15, levels: [
    'No findings are reported', 'Findings are vague or largely unsupported', 'Findings address the objective',
    'Specific findings are supported by appropriate evidence', 'Evidence is convincing with relevant context or uncertainty'
  ]},
  {id: 'conclusions', label: 'Interpretation and conclusions', weight: 10, levels: [
    'Conclusions are absent or contradict the findings', 'Claims substantially exceed the evidence', 'Conclusions follow from the main findings',
    'Conclusions answer the objective within the study scope', 'Interpretation is precise and appropriately qualified'
  ]},
  {id: 'structure', label: 'Structure and conciseness', weight: 5, levels: [
    'Disorganised and difficult to follow', 'Sequence or repetition obscures the message', 'Logical and generally concise',
    'Well organised and easy to scan', 'Every section serves a clear purpose and the central message is easy to find'
  ]},
  {id: 'english', label: 'Grammar and English readability', weight: 5, levels: [
    'Language makes the meaning largely inaccessible', 'Frequent errors obscure important points', 'Meaning is clear despite some errors',
    'Clear English with minor errors', 'Precise, readable English throughout'
  ]},
  {id: 'implications', label: 'Implications for research, practice, policy or communities', weight: 5, levels: [
    'No implication is stated or evident', 'Implication is generic or speculative', 'Identifies a plausible implication',
    'Explains a specific implication supported by the findings', 'Shows who can use the findings, how and within what limits'
  ]}
] as const;

export const RUBRIC_LEVELS = [1, 2, 3, 4, 5] as const;
export type CriterionId = typeof REVIEW_CRITERIA[number]['id'];
export type Rating = typeof RUBRIC_LEVELS[number];
export type Ratings = Record<CriterionId, Rating>;
export type Recommendation = 'accept' | 'revise' | 'reject';

export const REVIEW_RECOMMENDATIONS: Record<Recommendation, string> = {
  accept: 'Recommend acceptance',
  revise: 'Recommend revision',
  reject: 'Recommend rejection'
};

export function parseRatings(value: unknown): Ratings | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const candidate = value as Record<string, unknown>;
  if (Object.keys(candidate).length !== REVIEW_CRITERIA.length) return null;
  const ratings = {} as Ratings;
  for (const {id} of REVIEW_CRITERIA) {
    const score = candidate[id];
    if (!Object.hasOwn(candidate, id) || !RUBRIC_LEVELS.includes(score as Rating)) return null;
    ratings[id] = score as Rating;
  }
  return ratings;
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
