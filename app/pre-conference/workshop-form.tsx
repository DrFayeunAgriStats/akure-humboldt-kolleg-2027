'use client';

import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useState, type FormEvent} from 'react';
import {EARLIEST_PHD_AWARD} from '@/lib/workshop';

export function WorkshopForm({email, latestAwardDate}: {email: string; latestAwardDate: string}) {
  const router = useRouter();
  const [stage, setStage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const application = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const response = await fetch('/api/workshop/apply', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(application)
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.error || 'Your application could not be submitted. Please try again.');
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Your application could not be submitted.');
      setBusy(false);
    }
  }

  return <form className="app-form" onSubmit={submit}>
    <h2>Workshop application</h2>
    <p className="help">Applying as {email}</p>
    <label>Full name<input name="full_name" autoComplete="name" required minLength={2} maxLength={160} /></label>
    <label>Institution<input name="institution" autoComplete="organization" required minLength={2} maxLength={160} /></label>
    <label>PhD status
      <select name="phd_stage" required value={stage} onChange={event => setStage(event.target.value)}>
        <option value="" disabled>Choose your PhD status</option>
        <option value="finishing">In the final stages of my PhD</option>
        <option value="awarded">PhD already awarded</option>
      </select>
    </label>
    {stage === 'awarded' && <label>Date your PhD was awarded
      <input type="date" name="phd_awarded_on" min={EARLIEST_PHD_AWARD} max={latestAwardDate} required />
      <span className="field-help">Your PhD must have been awarded on or after 15 March 2022.</span>
    </label>}
    <label>What do you hope to gain from the workshop?
      <textarea className="revision-note" name="motivation" maxLength={1200} required />
      <span className="field-help">Up to 1,200 characters.</span>
    </label>
    <label className="checkbox-row">
      <input type="checkbox" name="consent_data" required />
      <span>I agree to the use of my information to assess my application as described in the <Link href="/privacy">privacy notice</Link>.</span>
    </label>
    {error && <p className="message error" role="alert">{error}</p>}
    <button disabled={busy}>{busy ? 'Submitting…' : 'Submit workshop application'}</button>
  </form>;
}
