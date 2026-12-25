'use client';

import {useActionState, useState} from 'react';
import {releaseBlindCopy} from './blind-copy-actions';

export function BlindCopyForm({abstract, revision, copy}: {
  abstract: string;
  revision: string | null;
  copy: {title: string; body: string} | null;
}) {
  const [state, action, pending] = useActionState(releaseBlindCopy, {});
  const [title, setTitle] = useState(copy?.title ?? '');
  const [body, setBody] = useState(copy?.body ?? '');
  const released = Boolean(copy || state.saved);

  return <form action={action} className="app-form">
    <input type="hidden" name="abstract" value={abstract} />
    <input type="hidden" name="revision" value={revision ?? ''} />
    <label>Title for reviewers<input name="title" required maxLength={400} value={title} onChange={e=>setTitle(e.target.value)} /></label>
    <label>Abstract text for reviewers<textarea name="body" required maxLength={8000} rows={10} value={body} onChange={e=>setBody(e.target.value)} /></label>
    <label><input type="checkbox" name="confirmed" value="yes" required /> I checked the title and text and removed author names, affiliations, contact details and identifying acknowledgements.</label>
    <button className="app-button" disabled={pending}>{pending ? 'Releasing…' : released ? 'Update anonymous copy' : 'Release anonymous copy'}</button>
    {state.error && <p className="message error" role="alert">{state.error}</p>}
    {state.saved && <p className="message success" role="status">The anonymous copy is visible to the assigned reviewers.</p>}
  </form>;
}
