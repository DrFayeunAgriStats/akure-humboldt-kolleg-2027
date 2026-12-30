import {Shell} from '@/components/Shell';
import Link from 'next/link';
import {getSupabaseServer,hasConfig,currentUser,requireRole} from '@/lib/supabase/server';
import {SignOut} from '../sign-out';
import {ReviewForm} from './review-form';
import {abstractReference} from '@/lib/conference-mode-shared';
import {CURRENT_RUBRIC_VERSION, parseRatings, type Recommendation} from '@/lib/abstract-scorecard';
import {listWordReviews} from '@/lib/word-review-data';
import {WordReviewForm} from './word-review-form';

export const metadata={title:'Reviewer workspace',robots:{index:false,follow:false}};
export const dynamic='force-dynamic';

type Assignment={assignment_id:string;serial_number:number;title:string|null;body:string|null;track:number;presentation_type:string;is_demo:boolean;revision_submitted_at:string|null};
type ExistingReview={assignment_id:string;reviewed_revision_at:string|null;ratings:unknown;recommendation:Recommendation;comments:string;author_comments:string};
export default async function Page(){
  if(!hasConfig())return <Shell title="Reviewer workspace"><div className="message warn">Reviewer login is not yet configured.</div></Shell>;
  const me=await currentUser();
  if(!me)return <Shell title="Reviewer sign-in"><p>Sign in using your authorised reviewer email address.</p><Link className="app-button" href="/login?mode=review">Get an email sign-in link</Link></Shell>;
  const reviewer=await requireRole('reviewer');
  if(!reviewer)return <Shell title="Restricted reviewer area">
    <div className="message warn">Signed in as <strong>{me.email}</strong>. This account does not have the reviewer role.</div>
    <p>Use a separate browser profile or sign out and sign in with the authorised reviewer email.</p><SignOut/>
  </Shell>;
  const db=await getSupabaseServer();
  // Keep the text and its version token in the same blind database read.
  const [assignments, wordReviews] = await Promise.all([
    db.rpc('conference_anonymous_review_packets'), listWordReviews(db)
  ]);
  const papers=await Promise.all(((assignments.data||[]) as Assignment[]).map(async x=>{
    const query=db.from('abstract_review_scorecards')
      .select('assignment_id,reviewed_revision_at,ratings,recommendation,comments,author_comments')
      .eq('assignment_id',x.assignment_id).eq('reviewer_id',reviewer.id).eq('rubric_version',CURRENT_RUBRIC_VERSION);
    const review=await (x.revision_submitted_at
      ? query.eq('reviewed_revision_at',x.revision_submitted_at) : query.is('reviewed_revision_at',null)).maybeSingle();
    const prior=review.data as ExistingReview|null;
    const ratings=parseRatings(prior?.ratings);
    return {...x,reviewUnavailable:Boolean(review.error),
      initialReview:prior&&ratings?{ratings,recommendation:prior.recommendation,comments:prior.comments,authorComments:prior.author_comments}:undefined};
  }));
  return <Shell title="My assigned reviews" kicker="Peer review workspace" intro="Blind review: author identities are withheld. Score each abstract and give constructive comments." wide>
    <p>Signed in as <strong>{me.email}</strong>. You can assess only abstracts assigned to your account. Author identities are withheld for blind review.</p>
    {assignments.error&&<div className="message error">Assignments could not be loaded. Please refresh.</div>}
    {papers.length?papers.map(x=><article className="plain-card" key={x.assignment_id}>
      <div className="eyebrow-small">{abstractReference(x.serial_number,x.is_demo)}{x.is_demo?' · TEST RECORD':''} · Sub-theme {x.track} · {x.presentation_type==='poster'?'Poster':'Oral'}</div>
      {x.title && x.body ? <>
        <h2>{x.title}</h2>
        <p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{x.body}</p>
        {x.revision_submitted_at && <p className="help">This is the anonymous copy of the revised submission.</p>}
        <WordReviewForm assignment={x.assignment_id}
          pendingFile={wordReviews.files.some(file => file.assignment_id === x.assignment_id && file.current_version && !file.released_at)}
          releasedFile={wordReviews.files.some(file => file.assignment_id === x.assignment_id && file.current_version && Boolean(file.released_at))}/>
        {x.reviewUnavailable
          ? <p className="message error">The saved assessment could not be loaded. Refresh before scoring.</p>
          : <ReviewForm key={x.revision_submitted_at ?? 'original'} assignmentId={x.assignment_id}
            revisionAt={x.revision_submitted_at} initialReview={x.initialReview}/>}
      </> : <p>The organiser is preparing the anonymous copy for this assignment.</p>}
    </article>):!assignments.error && <div className="message">No abstracts assigned to this reviewer yet.</div>}
  </Shell>;
}

