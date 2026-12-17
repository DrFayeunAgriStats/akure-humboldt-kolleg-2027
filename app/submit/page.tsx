import {getPublicationStatus} from '@/lib/publication-status';
import {ConferenceTimeline} from '@/components/ConferenceTimeline';
import Link from 'next/link';
import {Shell, TestModeNotice} from '@/components/Shell';
import {AbstractForm} from './form';
import {aiReviewEnabled} from '@/lib/ai-abstract-review';
import {currentUser} from '@/lib/supabase/server';
import {participantTestMode, getConferenceSettings, submissionState} from '@/lib/conference-mode';

export const metadata = {
  title: 'Call for abstracts',
  description: 'Submit an abstract of up to 300 words to FUTA Humboldt Kolleg, 2027 under one of nine sub-themes on biodiversity, climate change and food security.',
  alternates: {canonical: '/submit'}
};
export const dynamic = 'force-dynamic';

export default async function Page() {
  const settings = await getConferenceSettings();
  const testing = await participantTestMode(settings);
  const state = submissionState(settings);
  const [user, publication] = await Promise.all([currentUser(), getPublicationStatus()]);
  return <Shell title="Call for abstracts" kicker="Nine scientific sub-themes"
    notice={<TestModeNotice show={testing && state === 'open'} />}>
    <ConferenceTimeline settings={settings} />
    <section className="plain-card guidelines" aria-labelledby="author-guidelines">
      <h2 id="author-guidelines">Author guidelines</h2>
      <ul>
        <li>Choose one of the <Link href="/subthemes">nine scientific sub-themes</Link>.</li>
        <li>Use a concise title. List all authors and their institutional affiliations, in presentation order, and identify the presenting or corresponding author.</li>
        <li>Write the abstract in English, up to 300 words. State the objective, methods, main findings and implications. Enter the text in the portal or upload a PDF, DOC or DOCX file up to 2 MB. For blind review, remove names, affiliations and other identifying information from any uploaded copy.</li>
        <li>Enter keywords separated by commas and choose oral or poster presentation.</li>
        <li>Submit your abstract before registering to attend. Humboldtians may register without submitting an abstract.</li>
      </ul>
      <p>Submission is free. Abstracts stay private unless accepted and released by the scientific committee. Only organisers and assigned reviewers can view attachments.</p>
      <p>Accepted abstracts cleared by the scientific committee will appear in the conference {publication.abstracts ? <Link href="/abstracts">abstract book</Link> : 'abstract book'} once released.</p>
      <a className="btn btn-secondary" href="/downloads/kolleg-2027-abstract-template.docx" download>Download the abstract template (.docx)</a>
    </section>

    {state === 'deadline-passed' && <p className="message" role="status">
      <strong>Abstract submission has closed.</strong> Contact the organisers if you have a question.{' '}
      <Link href="/">Conference homepage</Link>
    </p>}
    {state === 'unavailable' && <p className="message" role="status">
      <strong>Abstract submission is temporarily unavailable.</strong> Please try again shortly.{' '}
      <Link href="/">Conference homepage</Link>
    </p>}
    {state === 'open' && (user
      ? <AbstractForm aiReviewAvailable={!testing && aiReviewEnabled()} />
      : <div className="plain-card cta-card">
          <h2>Before you submit</h2>
          <Link className="app-button" href="/login?next=/submit">Sign in to submit</Link>
          <p>Use the same portal account when you register to attend.</p>
        </div>)}
  </Shell>;
}
