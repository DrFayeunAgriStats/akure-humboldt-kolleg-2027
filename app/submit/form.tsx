'use client';
import {useEffect, useRef, useState, FormEvent} from 'react';
import Link from 'next/link';
import {THEMES} from '@/lib/themes';

const countWords = (s: string) => s.trim() ? s.trim().split(/\s+/u).length : 0;

export function AbstractForm({aiReviewAvailable = false}: {aiReviewAvailable?: boolean}) {
  const [body, setBody] = useState('');
  const [reference, setReference] = useState('');
  const receipt = useRef<HTMLDivElement>(null);
  const [emailAccepted, setEmailAccepted] = useState(false);
  useEffect(() => {
    if (reference && receipt.current) {
      receipt.current.focus({preventScroll: true});
      receipt.current.scrollIntoView({block: 'center'});
    }
  }, [reference]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const words = countWords(body);
  const withinLimit = words > 0 && words <= 300;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const file = (e.currentTarget.elements.namedItem('file') as HTMLInputElement | null)?.files?.[0];
    if (!words && !file?.size) {
      setError('Enter abstract text or upload an abstract file.'); return;
    }
    const keywords = String(new FormData(e.currentTarget).get('keywords') || '').trim();
    if (keywords.length < 2 || !keywords.split(',').some(word => word.trim())) {
      setError('Enter at least one keyword (at least two characters in total).'); return;
    }
    if (words > 300) {
      const msg = `Your abstract must not exceed 300 words. It currently has ${words}.`;
      setError(msg); return;
    }
    if (file && file.size > 2 * 1024 * 1024) {
      const msg = 'The attachment is larger than 2 MB.'; setError(msg); return;
    }
    setBusy(true); setError('');
    try {
      const res = await fetch('/api/abstracts', {method: 'POST', body: new FormData(e.currentTarget)});
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Submission failed. Please try again.');
      if (!data.reference) throw new Error('No reference was returned. Check My portal before submitting again.');
      setEmailAccepted(data.receiptEmailAccepted === true);
      setReference(data.reference);
    } catch (err) {
      const msg = err instanceof TypeError ? 'The connection was interrupted. Check My portal before submitting again.' : err instanceof Error ? err.message : 'Submission failed.';
      setError(msg);
    } finally { setBusy(false); }
  }

  if (reference) return <div className="message success" role="status" ref={receipt} tabIndex={-1}>
    <h2>Your abstract has been submitted successfully.</h2>
    <p>Submission reference: <strong>{reference}</strong></p>
    <p>{emailAccepted ? 'Your confirmation email was accepted for sending.' : 'Email confirmation is unavailable. Please keep this reference.'} You can view your submission and its decision in My portal.</p>
    <div className="action-row">
      <Link className="app-button" href="/register">Register to attend</Link>
      <Link className="app-button app-btn-secondary" href="/dashboard">Go to my portal</Link>
      <button type="button" className="app-button app-btn-secondary" onClick={() => { setReference(''); setBody(''); }}>Submit another abstract</button>
    </div>
  </div>;

  return <form className="app-form" onSubmit={submit}>
    <fieldset>
      <legend>Abstract details</legend>
      <label>Title<input name="title" required minLength={8} maxLength={250} /></label>
      <label>Sub-theme<select name="track" required defaultValue=""><option value="" disabled>Choose a sub-theme</option>{THEMES.map((t, i) => <option key={i} value={i + 1}>{i + 1}. {t}</option>)}</select></label>
      <label>Presentation preference<select name="presentation_type" required defaultValue="oral"><option value="oral">Oral presentation</option><option value="poster">Poster</option></select></label>
      <label>Keywords <span className="optional">(required, comma-separated)</span><input name="keywords" maxLength={250} placeholder="e.g. agroforestry, soil carbon, resilience" /></label>
    </fieldset>
    <fieldset>
      <legend>Authors</legend>
      <label>Presenting / corresponding author<input name="author_name" required minLength={3} maxLength={160} autoComplete="name" /></label>
      <label>Institution<input name="institution" required minLength={2} maxLength={200} autoComplete="organization" /></label>
      <label>Co-authors <span className="optional">(optional, separate with semicolons)</span><input name="co_authors" maxLength={500} /></label>
    </fieldset>
    <fieldset>
      <legend>Abstract</legend>
      <p className="field-help">Enter your abstract below, upload a file, or do both. The abstract must not exceed 300 words.</p>
      <label>Abstract text (up to 300 words)
        <textarea name="body" rows={12} maxLength={5000} value={body} onChange={e => setBody(e.target.value)} aria-describedby="word-count" />
      </label>
      <p id="word-count" aria-live="polite" className={'word-count ' + (withinLimit ? 'is-ok' : words > 300 ? 'is-over' : '')}>
        <strong>{words}</strong> / 300 words · {words === 0 ? 'Upload a file if leaving this blank' : words > 300 ? `${words - 300} over the limit` : 'within the limit'}
      </p>
      <label>Attachment <span className="optional">(optional · PDF, DOC or DOCX · max 2 MB)</span><input name="file" type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" /></label>
    </fieldset>
    {aiReviewAvailable && <fieldset><legend>Optional AI preliminary assessment</legend>
      <p className="field-help">Human peer review is required whether or not you opt in. Remove identifying, personal or sensitive information from your title and abstract text. AI assessment uses the text, not the attachment.</p>
      <label className="checkbox-row"><input type="checkbox" name="ai_review_consent" disabled={!words} /> I agree that my title and abstract text, with known identifiers removed where possible, may be processed by the external AI service described in the <Link href="/privacy">privacy notice</Link> for preliminary assessment. I can submit without opting in.</label>
    </fieldset>}
    <button disabled={busy}>{busy ? 'Submitting…' : 'Submit abstract'}</button>
    <p className="field-help">Submission does not guarantee acceptance. Abstracts are published only after acceptance and approval.</p>
    {error && <div role="alert" className="message error">{error}</div>}
  </form>;
}
