import Link from 'next/link';
import {Shell, TestModeNotice} from '@/components/Shell';
import {AbstractForm} from './form';
import {currentUser, getSupabaseServer} from '@/lib/supabase/server';
import {participantTestMode, getConferenceSettings, submissionState, formatDeadline} from '@/lib/conference-mode';

export const metadata = {
  title: 'Call for abstracts',
  description: 'Submit an abstract of up to 300 words to Akure Humboldt Kolleg 2027 under one of nine sub-themes on biodiversity, climate change and food security.',
  alternates: {canonical: '/submit'}
};
export const dynamic = 'force-dynamic';

export default async function Page() {
  const settings = await getConferenceSettings();
  const testing = await participantTestMode(settings);
  const state = submissionState(settings);
  const user = await currentUser();
  let registered = false;
  if (user) {
    const db = await getSupabaseServer();
    const r = await db.from('registrations').select('id').eq('user_id', user.id).eq('is_demo', testing).maybeSingle();
    registered = Boolean(r.data);
  }

  return <Shell title="Call for abstracts" kicker="Nine scientific sub-themes"
    notice={<TestModeNotice show={testing && state === 'open'} />}>
    {settings.abstract_deadline && <p className="message"><strong>Abstract submission deadline</strong><br />{formatDeadline(settings.abstract_deadline)}</p>}
    <section className="plain-card guidelines" aria-labelledby="author-guidelines">
      <h2 id="author-guidelines">Author guidelines</h2>
      <ul>
        <li>Choose one of the <Link href="/subthemes">nine scientific sub-themes</Link>.</li>
        <li>Write up to 300 words. Enter the text or upload a PDF, DOC or DOCX file up to 2 MB.</li>
        <li>Enter keywords separated by commas and choose oral or poster presentation.</li>
        <li>The presenting author must register for the Kolleg.</li>
      </ul>
      <p>Submission is free. Abstracts stay private unless accepted and released by the scientific committee. Only organisers and assigned reviewers can view attachments.</p>
    </section>

    {state !== 'open'
      ? <div className="message" role="status">
          <strong>{state === 'deadline-passed' ? 'Abstract submission has closed.' : state === 'unavailable' ? 'Abstract submission is temporarily unavailable.' : 'Abstract submission is not open yet.'}</strong>{' '}
          {state === 'closed' ? 'The call will open when the organising committee announces it.' : state === 'unavailable' ? 'Please try again shortly.' : 'Contact the organisers if you have a question.'}{' '}
          <Link href="/">Conference homepage</Link>
        </div>
      : !user
        ? <div className="plain-card cta-card">
            <h2>Before you submit</h2>
            <Link className="app-button" href="/login?next=/submit">Sign in to submit</Link>
            <p>Register for the Kolleg in your portal before submitting an abstract.</p>
          </div>
        : !registered
          ? <div className="plain-card cta-card">
              <h2>Register first</h2>
              <p>You are signed in as <strong>{user.email}</strong>. Please complete your free registration, then return here.</p>
              <Link className="app-button" href="/register">Register now</Link>
            </div>
          : <AbstractForm />}
  </Shell>;
}
