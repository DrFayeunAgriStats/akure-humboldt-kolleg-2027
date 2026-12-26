'use client';

import {useActionState} from 'react';
import {displayScore, panelScores, REVIEW_CRITERIA} from '@/lib/abstract-scorecard';
import {ScoreTable} from '../score-table';
import {runAssessmentTest} from './actions';

const exampleHumanScores = [80, 75, 85].map(total => ({total,recommendation:'accept' as const}));

export function TestForm({providerAvailable}: {providerAvailable: boolean}) {
  const [state, action, pending] = useActionState(runAssessmentTest,{});
  const result = state.result;
  const panel = panelScores(exampleHumanScores,result?.total ?? null);
  return <>
    <form className="action-row" action={action}>
      <button className="app-button" name="mode" value="simulation" disabled={pending}>Run simulated assessment</button>
      {providerAvailable && <button className="app-button app-btn-secondary" name="mode" value="provider" disabled={pending}>Run Groq on fictional abstract</button>}
    </form>
    {pending && <p role="status">Running the assessment test…</p>}
    {state.error && <p className="message error" role="alert">{state.error}</p>}
    {result && <section className="plain-card" aria-live="polite">
      <h2>{result.source === 'simulation' ? 'Simulated AI assessment' : 'Groq assessment of fictional abstract'}</h2>
      <ScoreTable criteria={REVIEW_CRITERIA} ratings={result.ratings} reasons={result.reasons}/>
      <p>Example human scores {exampleHumanScores.map(review=>review.total).join(', ')}</p>
      <p>Human average <strong>{displayScore(panel.average)}</strong></p>
      <p>AI score <strong>{displayScore(result.total)}</strong></p>
      <p>Combined test score <strong>{displayScore(panel.combined)}</strong></p>
    </section>}
  </>;
}
