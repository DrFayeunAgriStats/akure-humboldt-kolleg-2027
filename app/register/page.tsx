import Link from 'next/link';
import {Shell, TestModeNotice} from '@/components/Shell';
import {RegisterForm} from './form';
import {getSupabaseServer, currentUser} from '@/lib/supabase/server';
import {participantTestMode, getConferenceSettings, registrationState, registrationReference, formatDeadline} from '@/lib/conference-mode';

export const metadata = {
  title: 'Registration',
  description: 'Register to attend FUTA Humboldt Kolleg, 2027 at FUTA, Akure, 15–18 March 2027. Participation is free.',
  alternates: {canonical: '/register'}
};
export const dynamic = 'force-dynamic';

const CATEGORY: Record<string, string> = {student: 'Student', academic: 'Researcher / academic', professional: 'Professional / practitioner', other: 'Other'};

export default async function Page() {
  const settings = await getConferenceSettings();
  const testing = await participantTestMode(settings);
  const state = registrationState(settings);
  const user = await currentUser();
  let existing: {serial_number: number; full_name: string; institution: string; category: string; created_at: string; is_demo: boolean} | null = null;
  let hasAbstract = false;
  let eligibilityUnavailable = false;
  if (user) {
    const db = await getSupabaseServer();
    const [registration, abstracts] = await Promise.all([
      db.from('registrations').select('serial_number,full_name,institution,category,created_at,is_demo')
        .eq('user_id', user.id).eq('is_demo', testing).maybeSingle(),
      db.from('abstracts').select('id').eq('user_id', user.id).eq('is_demo', testing).neq('status', 'draft').limit(1)
    ]);
    existing = registration.data;
    hasAbstract = Boolean(abstracts.data?.length);
    eligibilityUnavailable = Boolean(registration.error || abstracts.error);
  }

  return <Shell title="Registration" kicker="15–18 March 2027 · Free participation"
    notice={<TestModeNotice show={testing && state === 'open'} />}>

    {existing ? <section className="plain-card summary-card" aria-labelledby="reg-summary">
      <span className="eyebrow-small">{existing.is_demo ? 'TEST REGISTRATION' : 'YOUR REGISTRATION'}</span>
      <h2 id="reg-summary">{registrationReference(existing.serial_number, existing.is_demo)}</h2>
      <dl className="detail-list">
        <div><dt>Name</dt><dd>{existing.full_name}</dd></div>
        <div><dt>Institution</dt><dd>{existing.institution}</dd></div>
        <div><dt>Category</dt><dd>{CATEGORY[existing.category] || existing.category}</dd></div>
        <div><dt>Registered</dt><dd>{new Date(existing.created_at).toLocaleDateString('en-GB', {dateStyle: 'long', timeZone: 'Africa/Lagos'})}</dd></div>
      </dl>
      <p className="help">To correct these details, contact the organisers quoting your reference.</p>
      <div className="action-row">
        <Link className="app-button" href="/submit">Submit an abstract</Link>
        <Link className="app-button app-btn-secondary" href="/dashboard">Go to my portal</Link>
      </div>
    </section>

    : eligibilityUnavailable ? <p className="message error" role="status">Your registration status could not be checked. Please try again.</p>
    : state === 'open' ? (user
      ? <>
          {settings.registration_deadline && <p className="help">Registration closes {formatDeadline(settings.registration_deadline)}.</p>}
          <p>Signed in as <strong>{user.email}</strong>. Your confirmation will be sent to this address.</p>
          {hasAbstract ? <RegisterForm /> : <>
            <section className="plain-card cta-card">
              <h2>Submit an abstract first</h2>
              <p>Use this account to submit your abstract, then return here to register.</p>
              <Link className="app-button" href="/submit">Go to the call for abstracts</Link>
            </section>
            <details className="plain-card">
              <summary>I am a Humboldtian and want to register without an abstract</summary>
              <RegisterForm humboldtianOnly />
            </details>
          </>}
        </>
      : <div className="plain-card cta-card">
          <h2>Start your registration</h2>
          <div className="action-row">
            <Link className="app-button" href="/login?mode=create&next=/register">Create an account</Link>
            <Link className="app-button app-btn-secondary" href="/login?next=/register">Sign in to register</Link>
          </div>
          <p>Use the same account to submit an abstract and register. Humboldtians may register without submitting an abstract.</p>
          {settings.registration_deadline && <p className="help">Registration closes {formatDeadline(settings.registration_deadline)}.</p>}
        </div>)

    : <div className="message" role="status">
        <strong>{state === 'deadline-passed' ? 'Registration has closed.' : state === 'unavailable' ? 'Registration is temporarily unavailable.' : 'Registration is not open yet.'}</strong>{' '}
        {state === 'deadline-passed' ? 'The registration deadline has passed. Contact the organisers if you have a question.'
          : state === 'unavailable' ? 'Please try again shortly.'
          : 'Registration will open once the organising committee announces it. Explore the scientific themes and programme in the meantime.'}{' '}
        <Link href="/">Conference homepage</Link>
      </div>}
  </Shell>;
}
