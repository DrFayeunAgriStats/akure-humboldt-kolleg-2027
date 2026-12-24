import {Shell} from '@/components/Shell';
import Link from 'next/link';
import {getSupabaseServer,hasConfig,currentUser,requireRole} from '@/lib/supabase/server';
import {SignOut} from '../sign-out';
import {ReviewForm} from './review-form';
import {abstractReference} from '@/lib/conference-mode-shared';
import {parseRatings, type Recommendation} from '@/lib/abstract-scorecard';

export const metadata={title:'Reviewer workspace',robots:{index:false,follow:false}};
export const dynamic='force-dynamic';

type Assignment={assignment_id:string;abstract_id:string;serial_number:number;title:string;body:string;track:number;keywords:string[]|null;presentation_type:string;status:string;is_demo:boolean;file_path:string|null;revision_submitted_at:string|null};
type ExistingReview={assignment_id:string;reviewed_revision_at:string|null;ratings:unknown;recommendation:Recommendation;comments:string};
export default async function Page(){
  if(!hasConfig())return <Shell title="Reviewer workspace"><div className="message warn">Reviewer login is not yet configured.</div></Shell>;
  const me=await currentUser();
  if(!me)return <Shell title="Reviewer sign-in"><p>Sign in using your authorised reviewer email address.</p><Link className="app-button" href="/login?next=/dashboard/reviewer">Sign in</Link></Shell>;
  const reviewer=await requireRole('reviewer');
  if(!reviewer)return <Shell title="Restricted reviewer area">
    <div className="message warn">Signed in as <strong>{me.email}</strong>. This account does not have the reviewer role.</div>
    <p>Use a separate browser profile or sign out and sign in with the authorised reviewer email.</p><SignOut/>
  </Shell>;
  const db=await getSupabaseServer();
  // Keep the text and its version token in the same blind database read.
  const assignments=await db.rpc('conference_review_scorecard_packets');
  const papers=await Promise.all(((assignments.data||[]) as Assignment[]).map(async x=>{
    const query=db.from('abstract_review_scorecards')
      .select('assignment_id,reviewed_revision_at,ratings,recommendation,comments')
      .eq('assignment_id',x.assignment_id).eq('reviewer_id',reviewer.id);
    const [link,review]=await Promise.all([
      x.file_path?db.storage.from('abstract-files').createSignedUrl(x.file_path,180):null,
      (x.revision_submitted_at ? query.eq('reviewed_revision_at',x.revision_submitted_at) : query.is('reviewed_revision_at',null)).maybeSingle()
    ]);
    const prior=review.data as ExistingReview|null;
    const ratings=parseRatings(prior?.ratings);
    return {...x,attachment:link?.data?.signedUrl||null,reviewUnavailable:Boolean(review.error),
      initialReview:prior&&ratings?{ratings,recommendation:prior.recommendation,comments:prior.comments}:undefined};
  }));
  return <Shell title="My assigned reviews" kicker="Peer review workspace" intro="Blind review: author identities are withheld. Score each abstract and give constructive comments." wide>
    <p>Signed in as <strong>{me.email}</strong>. You can assess only abstracts assigned to your account. Author identities are withheld for blind review.</p>
    {assignments.error&&<div className="message error">Assignments could not be loaded. Please refresh.</div>}
    {papers.length?papers.map(x=><article className="plain-card" key={x.assignment_id}>
      <div className="eyebrow-small">{abstractReference(x.serial_number,x.is_demo)}{x.is_demo?' · TEST RECORD':''} · Sub-theme {x.track} · {x.presentation_type==='poster'?'Poster':'Oral'}</div>
      <h2>{x.title}</h2><p>{x.body}</p>{x.keywords?.length?<p className="help">Keywords: {x.keywords.join(', ')}</p>:null}
      {x.attachment?<p><a href={x.attachment} className="app-button" target="_blank" rel="noreferrer">Open submitted attachment (temporary secure link) ↗</a></p>:
        <p className="help">{x.file_path?'Attachment unavailable; contact the organiser.':'No attachment supplied. Review the abstract text above.'}</p>}
      {x.revision_submitted_at && <p className="help">Review the revised submission shown above.</p>}
      {x.reviewUnavailable
        ? <p className="message error">The saved assessment could not be loaded. Refresh before scoring.</p>
        : <ReviewForm key={x.revision_submitted_at ?? 'original'} assignmentId={x.assignment_id}
          revisionAt={x.revision_submitted_at} initialReview={x.initialReview}/>}
    </article>):!assignments.error && <div className="message">No abstracts assigned to this reviewer yet.</div>}
  </Shell>;
}
