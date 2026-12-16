import Link from 'next/link';
import {Shell} from '@/components/Shell';
import {getSupabaseServer, requireRole} from '@/lib/supabase/server';
import {WORKSHOP_PLACES, WORKSHOP_STATUS} from '@/lib/workshop';
import {DecisionForm} from './decision-form';

export const metadata = {title: 'Workshop applications', robots: {index: false, follow: false}};

type Application = {
  user_id: string;
  email: string;
  full_name: string;
  institution: string;
  phd_stage: 'finishing' | 'awarded';
  phd_awarded_on: string | null;
  motivation: string;
  status: keyof typeof WORKSHOP_STATUS;
};

const PAGE_SIZE = 50;
const organiserPath = '/dashboard/organiser/pre-conference';

export default async function WorkshopApplicationsPage({searchParams}: {searchParams: Promise<{page?: string}>}) {
  if (!await requireRole('organiser')) {
    return <Shell title="Workshop applications"><p>This page is for conference organisers.</p>
      <Link href={`/login?next=${organiserPath}`}>Sign in to continue</Link>
    </Shell>;
  }

  const requestedPage = Number((await searchParams).page);
  const page = Number.isInteger(requestedPage) && requestedPage > 0 && requestedPage < 10000 ? requestedPage : 1;
  const offset = (page - 1) * PAGE_SIZE;
  const db = await getSupabaseServer();
  const [applications, selected] = await Promise.all([
    db.from('workshop_applications')
      .select('user_id,email,full_name,institution,phd_stage,phd_awarded_on,motivation,status', {count: 'exact'})
      .order('created_at', {ascending: false}).order('user_id')
      .range(offset, offset + PAGE_SIZE - 1).returns<Application[]>(),
    db.from('workshop_applications').select('user_id', {count: 'exact', head: true}).eq('status', 'selected')
  ]);
  const count = applications.count ?? 0;

  return <Shell title="Workshop applications" kicker="Organising committee" wide>
    <Link href="/dashboard/organiser">Back to organiser control centre</Link>
    {applications.error || selected.error
      ? <p className="message error" role="alert">Applications could not be loaded. Please try again.</p>
      : <>
          <p><strong>{selected.count ?? 0} of {WORKSHOP_PLACES} places allocated</strong> · {count} applications received</p>
          {applications.data?.length ? <div className="app-grid">
            {applications.data.map(application => <article className="plain-card" key={application.user_id}>
              <h2>{application.full_name}</h2>
              <p>{application.institution}<br /><a href={`mailto:${application.email}`}>{application.email}</a></p>
              <p>{application.phd_stage === 'finishing' ? 'PhD in final stages' :
                `PhD awarded ${new Date(application.phd_awarded_on + 'T00:00:00Z').toLocaleDateString('en-GB', {dateStyle: 'long', timeZone: 'UTC'})}`}</p>
              <p>{application.motivation}</p>
              <DecisionForm key={application.status} userId={application.user_id} status={application.status} />
            </article>)}
          </div> : <p>{count ? 'There are no applications on this page.' : 'No workshop applications have been submitted yet.'}</p>}
          {(page > 1 || offset + PAGE_SIZE < count) && <nav className="action-row" aria-label="Application pages">
            {page > 1 && <Link href={`${organiserPath}?page=${page - 1}`}>Previous page</Link>}
            {offset + PAGE_SIZE < count && <Link href={`${organiserPath}?page=${page + 1}`}>Next page</Link>}
          </nav>}
        </>}
  </Shell>;
}
