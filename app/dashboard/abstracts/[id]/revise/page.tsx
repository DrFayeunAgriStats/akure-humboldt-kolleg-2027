import Link from 'next/link';
import {notFound, redirect} from 'next/navigation';
import {Shell} from '@/components/Shell';
import {abstractReference} from '@/lib/conference-mode-shared';
import {revisionDeadlineLabel, revisionUuid, todayInLagos} from '@/lib/revisions';
import {CONTACT} from '@/lib/site-content';
import {getSupabaseServer, hasConfig} from '@/lib/supabase/server';
import {RevisionForm} from './revision-form';
import {listWordReviews} from '@/lib/word-review-data';

export const metadata = {title: 'Abstract feedback and revisions', robots: {index: false, follow: false}};

export default async function Page({params}: {params: Promise<{id: string}>}) {
  const {id} = await params;
  if (!revisionUuid.test(id)) notFound();
  if (!hasConfig()) return <Shell title="Revise your abstract"><p>The portal is temporarily unavailable.</p></Shell>;
  const db = await getSupabaseServer();
  const {data: {user}} = await db.auth.getUser();
  if (!user) redirect('/login?next=' + encodeURIComponent('/dashboard/abstracts/' + id + '/revise'));

  const {data: paper, error} = await db.from('abstracts')
    .select('serial_number,is_demo,title,body,file_path,status,revision_request_id,revision_instructions,revision_due_on,revision_submitted_at')
    .eq('id', id).eq('user_id', user.id).maybeSingle();
  if (error) return <Shell title="Revise your abstract"><p>The abstract could not be loaded. Please try again.</p></Shell>;
  if (!paper) notFound();

  const [feedback, wordReviews] = await Promise.all([
    db.from('abstract_author_feedback').select('body,reviewed_revision_at').eq('abstract_id', id).maybeSingle(),
    listWordReviews(db, id)
  ]);
  const releasedFiles = wordReviews.files.filter(file => file.released_at);
  const reference = abstractReference(paper.serial_number, paper.is_demo);
  const revisionOpen = paper.status === 'revision_requested';
  return <Shell title={revisionOpen ? 'Revise your abstract' : 'Feedback on your abstract'} kicker={reference}>
    <p><Link href="/dashboard">Return to my portal</Link></p>
    {feedback.error && <p className="message error">Reviewer feedback could not be loaded. Refresh and try again.</p>}
    {feedback.data && <section className="plain-card">
      <h2>Anonymous reviewer feedback</h2>
      {feedback.data.reviewed_revision_at !== paper.revision_submitted_at &&
        <p className="help">This feedback refers to an earlier version of your abstract.</p>}
      <p style={{whiteSpace: 'pre-wrap', overflowWrap: 'anywhere'}}>{feedback.data.body}</p>
    </section>}
    {wordReviews.unavailable && <p className="message error">Word reviews could not be loaded. Refresh and try again.</p>}
    {releasedFiles.length > 0 && <section className="plain-card">
      <h2>Reviewed Word files</h2>
      <ul>{releasedFiles.map((file, index) => <li key={file.id}>
        <a href={'/api/word-reviews?file=' + file.id}>Download anonymous Word review {index + 1} (.docx)</a>
        {!file.current_version && ' (earlier abstract version)'}
      </li>)}</ul>
    </section>}
    {!revisionOpen ? (!feedback.data && !feedback.error && !releasedFiles.length && <p>There is no open revision request for this abstract.</p>) :
      <section className="plain-card">
        <h2>Requested corrections</h2>
        <p style={{whiteSpace: 'pre-wrap'}}>{paper.revision_instructions}</p>
        {paper.revision_due_on && <p><strong>Due {revisionDeadlineLabel(paper.revision_due_on)}</strong> (West Africa Time)</p>}
        {paper.revision_due_on && paper.revision_due_on < todayInLagos()
          ? <p>The deadline has passed. Contact the <a href={'mailto:' + CONTACT.secretariatEmail}>conference secretariat</a>.</p>
          : <RevisionForm id={id} request={paper.revision_request_id} title={paper.title} body={paper.body} hasFile={Boolean(paper.file_path)} />}
      </section>}
  </Shell>;
}

