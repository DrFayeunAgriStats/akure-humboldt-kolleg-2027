'use client';

import {useRouter} from 'next/navigation';
import {useState, type FormEvent} from 'react';

export function WordReviewForm({assignment, pendingFile, releasedFile}: {
  assignment: string;
  pendingFile: boolean;
  releasedFile: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{text: string; error: boolean}>();

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    data.set('assignment', assignment);
    setBusy(true);
    setMessage(undefined);
    try {
      const response = await fetch('/api/word-reviews', {method: 'POST', body: data});
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error || 'The Word review could not be uploaded.');
      form.reset();
      setMessage({text: 'Word review uploaded for the organiser to preview.', error: false});
      router.refresh();
    } catch (failure) {
      setMessage({text: failure instanceof Error ? failure.message : 'Please try the upload again.', error: true});
    } finally {
      setBusy(false);
    }
  }

  return <details className="app-review-details">
    <summary>Review in Microsoft Word</summary>
    <p><a href={'/api/word-reviews?assignment=' + assignment}>Download anonymised abstract (.docx)</a></p>
    <p>Use Track Changes and comments in the downloaded file. Save it as .docx and upload it here. The organiser will preview it before release.</p>
    <form className="app-form" onSubmit={upload}>
      <label>Reviewed Word file (.docx, up to 2 MB)
        <input name="file" type="file" accept=".docx" required disabled={busy}/>
      </label>
      <button type="submit" className="app-button app-btn-secondary" disabled={busy}>
        {busy ? 'Uploading…' : pendingFile ? 'Replace pending Word review' : 'Upload Word review'}
      </button>
    </form>
    {pendingFile && !message && <p className="help">A Word review is waiting for the organiser to preview.</p>}
    {releasedFile && <p className="help">The organiser has released a Word review for this version.</p>}
    {message && <p role={message.error ? 'alert' : 'status'} className={'message ' + (message.error ? 'error' : 'success')}>{message.text}</p>}
  </details>;
}
