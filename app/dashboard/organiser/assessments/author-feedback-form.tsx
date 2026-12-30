'use client';

import {useActionState, useState} from 'react';
import {releaseAuthorFeedback} from './author-feedback-actions';

export function AuthorFeedbackForm({abstract, revision, comments, published, previousRelease}: {
  abstract: string;
  revision: string | null;
  comments: string[];
  published: string | null;
  previousRelease: string | null;
}) {
  const suggested = comments.join('\n\n');
  const [body, setBody] = useState(published ?? suggested);
  const [preview, setPreview] = useState<string | null>(null);
  const [state, action, pending] = useActionState(releaseAuthorFeedback, {});

  return preview === null ? (
    <div className="app-form">
      <label>Feedback to release
        <span className="help">Edit the author-facing comments and remove names, contact details and other clues to reviewer identity.</span>
        <textarea value={body} onChange={event => setBody(event.target.value)} rows={7} maxLength={24000}/>
      </label>
      {published !== null && suggested && suggested !== body &&
        <button type="button" className="app-btn-link" onClick={() => setBody(suggested)}>Load current reviewer comments</button>}
      <button type="button" className="app-button" disabled={!body.trim() || body.length > 24000}
        onClick={() => setPreview(body.trim())}>Preview author feedback</button>
    </div>
  ) : (
    <form action={action} className="app-form">
      <input type="hidden" name="abstract" value={abstract}/>
      <input type="hidden" name="revision" value={revision ?? ''}/>
      <input type="hidden" name="previous_release" value={previousRelease ?? ''}/>
      <input type="hidden" name="body" value={preview}/>
      <div className="plain-card">
        <h3>Preview as the author</h3>
        <p style={{whiteSpace: 'pre-wrap', overflowWrap: 'anywhere'}}>{preview}</p>
      </div>
      <label className="app-check"><input type="checkbox" name="confirmed" value="yes" required/>
        I checked that this feedback omits reviewer names, contact details and confidential remarks.
      </label>
      <button type="submit" className="app-button" disabled={pending}>
        {pending ? 'Releasing…' : 'Release anonymously to the author'}
      </button>
      <button type="button" className="app-btn-link" disabled={pending} onClick={() => setPreview(null)}>Back to editing</button>
      {state.error && <p className="message error" role="alert">{state.error}</p>}
    </form>
  );
}
