'use client';

import {type FormEvent, useState} from 'react';
import {
  type CriterionId, type Ratings, type Recommendation, type Rating, parseRatings, REVIEW_CRITERIA,
  REVIEW_RECOMMENDATIONS, RUBRIC_LEVELS, weightedTotal
} from '@/lib/abstract-scorecard';

type Prior = {ratings: Ratings; recommendation: Recommendation; comments: string; authorComments: string};

export function ReviewForm({assignmentId, revisionAt, initialReview}: {
  assignmentId: string; revisionAt: string | null; initialReview?: Prior;
}) {
  const [ratings, setRatings] = useState<Partial<Ratings>>(initialReview?.ratings ?? {});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(Boolean(initialReview));
  const [feedback, setFeedback] = useState<{message: string; success: boolean}>();
  const completeRatings = parseRatings(ratings);

  function setRating(criterion: CriterionId, value: string) {
    setRatings(current => ({...current, [criterion]: Number(value) as Rating}));
    setFeedback(undefined);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!completeRatings || busy) return;
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setFeedback(undefined);
    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          assignment_id: assignmentId, revision_at: revisionAt, ratings: completeRatings,
          recommendation: fields.get('recommendation'), comments: fields.get('comments'),
          author_comments: fields.get('author_comments')
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Assessment could not be saved.');
      setSaved(true);
      setFeedback({message: 'Assessment saved. The committee will review any comments you wrote for the author before releasing them.', success: true});
    } catch (error) {
      setFeedback({message: error instanceof Error ? error.message : 'Network error. Please try again.', success: false});
    } finally {
      setBusy(false);
    }
  }

  return <form className="app-form" onSubmit={submit}>
    <h3>Scientific assessment {saved && <span className="pill">Saved</span>}</h3>
    <p className="help">Rate all seven criteria from 1 to 5. Assess evidence appropriate to the research design. Judge English by readability and accept consistent British or American spelling.</p>
    {REVIEW_CRITERIA.map(criterion => <label key={criterion.id}>
      {criterion.label} ({criterion.weight} points)
      <select name={criterion.id} required value={ratings[criterion.id] ?? ''}
        onChange={event => setRating(criterion.id, event.target.value)}>
        <option value="" disabled>Select a rating</option>
        {RUBRIC_LEVELS.map(level => <option key={level} value={level}>
          {level} — {criterion.levels[level - 1]}
        </option>)}
      </select>
    </label>)}
    <p aria-live="polite"><strong>{completeRatings ? `Weighted score ${weightedTotal(completeRatings)} / 100` : `${Object.keys(ratings).length} of ${REVIEW_CRITERIA.length} criteria rated`}</strong></p>
    <label>Recommendation
      <select name="recommendation" required defaultValue={initialReview?.recommendation ?? ''}>
        <option value="" disabled>Select recommendation</option>
        {Object.entries(REVIEW_RECOMMENDATIONS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
    </label>
    <p>Complete at least one of the two feedback fields.</p>
    <label>Comments for the author
      <span className="help">List specific corrections or suggestions. Leave out your name and contact details. The organiser decides what to release.</span>
      <textarea name="author_comments" defaultValue={initialReview?.authorComments ?? ''} maxLength={4000} rows={5}/>
    </label>
    <label>Confidential comments for the committee
      <span className="help">Use this field for concerns or context meant only for the committee.</span>
      <textarea name="comments" defaultValue={initialReview?.comments ?? ''} maxLength={4000} rows={4}/>
    </label>
    <button className="app-button" disabled={busy}>{busy ? 'Saving…' : saved ? 'Update assessment' : 'Submit assessment'}</button>
    {feedback && <div role={feedback.success ? 'status' : 'alert'} className={`message ${feedback.success ? 'success' : 'error'}`}>{feedback.message}</div>}
  </form>;
}

