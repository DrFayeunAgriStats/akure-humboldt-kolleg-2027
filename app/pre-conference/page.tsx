import Link from 'next/link';
import {Shell} from '@/components/Shell';
import {getConferenceSettings, participantTestMode} from '@/lib/conference-mode';
import {currentUser, getSupabaseServer} from '@/lib/supabase/server';
import {todayInLagos, WORKSHOP_DATE, WORKSHOP_PLACES, WORKSHOP_STATUS} from '@/lib/workshop';
import {WorkshopForm} from './workshop-form';

export const metadata = {
  title: 'Pre-conference workshop application',
  description: 'Apply for the research proposal-writing workshop for early-career researchers at FUTA Humboldt Kolleg, 2027.',
  alternates: {canonical: '/pre-conference'}
};

export default async function WorkshopApplicationPage() {
  const [user, settings] = await Promise.all([currentUser(), getConferenceSettings()]);
  const testing = await participantTestMode(settings);
  const application = user && settings.available && !testing
    ? await (await getSupabaseServer()).from('workshop_applications')
      .select('status').eq('user_id', user.id).maybeSingle<{status: keyof typeof WORKSHOP_STATUS}>()
    : null;

  return <Shell title="Pre-conference proposal-writing workshop" kicker={WORKSHOP_DATE}
    intro={`Free for the ${WORKSHOP_PLACES} applicants selected by the organising committee.`}>
    <section className="plain-card" aria-labelledby="workshop-eligibility">
      <h2 id="workshop-eligibility">Who can apply</h2>
      <ul>
        <li>Doctoral candidates in the final stages of their PhD.</li>
        <li>Early-career researchers whose PhD was awarded within five years of the workshop date.</li>
      </ul>
      <p>Submit a separate workshop application using your conference portal account. You can apply before registering for the main conference.</p>
    </section>

    {application?.error || !settings.available
      ? <p className="message error" role="alert">Workshop applications are temporarily unavailable. Please try again shortly.</p>
      : testing
        ? <p className="message">Workshop applications are available in the live conference portal. <Link href="/loc-test">Check your test mode settings</Link>.</p>
        : application?.data
          ? <section className="plain-card" aria-labelledby="workshop-status">
              <h2 id="workshop-status">Application received</h2>
              <p><strong>{WORKSHOP_STATUS[application.data.status]}</strong></p>
              {application.data.status === 'pending' && <p>Check this page for the organising committee’s decision.</p>}
              {application.data.status === 'selected' && <p>You have a place at the workshop on {WORKSHOP_DATE}.</p>}
              <Link href="/dashboard">Return to my portal</Link>
            </section>
          : user
            ? <WorkshopForm email={user.email ?? ''} latestAwardDate={todayInLagos()} />
            : <section className="plain-card cta-card">
                <h2>Apply for the workshop</h2>
                <div className="action-row">
                  <Link className="app-button" href="/login?next=/pre-conference">Sign in to apply</Link>
                  <Link className="app-button app-btn-secondary" href="/login?mode=create&next=/pre-conference">Create an account</Link>
                </div>
              </section>}
  </Shell>;
}
