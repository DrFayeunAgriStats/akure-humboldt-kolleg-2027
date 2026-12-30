'use client';

import {useActionState} from 'react';
import {releaseWordReview} from './word-review-actions';

export function WordReviewReleaseForm({file}: {file: string}) {
  const [state, action, pending] = useActionState(releaseWordReview, {});
  return <form action={action} className="app-form">
    <input type="hidden" name="file" value={file}/>
    <label className="app-check"><input type="checkbox" name="confirmed" value="yes" required/>
      I checked that the text and comments omit identifying details and confidential remarks.
    </label>
    <button type="submit" className="app-button" disabled={pending}>
      {pending ? 'Releasing…' : 'Release Word review anonymously'}
    </button>
    {state.error && <p role="alert" className="message error">{state.error}</p>}
  </form>;
}
