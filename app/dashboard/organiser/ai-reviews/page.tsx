import Link from 'next/link';
import {Shell} from '@/components/Shell';
import {getSupabaseServer,requireRole} from '@/lib/supabase/server';
import {aiReviewEnabled} from '@/lib/ai-abstract-review';
import {CRITERIA,type Assessment,type Criterion} from '@/lib/ai-abstract-rubric';
import {retryAiReview} from './actions';
import {abstractReference} from '@/lib/conference-mode-shared';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;
export const metadata = {title:'AI preliminary abstract reviews',robots:{index:false,follow:false}};
type Paper={id:string;serial_number:number;title:string;status:string;ai_review_consent:boolean;body:string;revision_submitted_at:string|null};
type Review={abstract_id:string;status:string;attempts:number;started_at:string;finished_at:string|null;total:number|null;model:string;rubric_version:string;assessment:Assessment|null};

export default async function Page({searchParams}:{searchParams:Promise<{page?:string}>}) {
  if (!await requireRole('organiser').catch(()=>null)) return <Shell title="Access restricted"><p>Organiser access required.</p><Link href="/dashboard">Return to my portal</Link></Shell>;
  const enabled = aiReviewEnabled();
  const number = Number((await searchParams).page);
  const page = Number.isInteger(number) && number>0 && number<10000 ? number:1;
  const pageSize=25;
  const db=await getSupabaseServer();
  const {data,error,count}=await db.from('abstracts')
    .select('id,serial_number,title,status,ai_review_consent,body,revision_submitted_at',{count:'exact'})
    .eq('is_demo',false).order('serial_number',{ascending:false}).range((page-1)*pageSize,page*pageSize-1);
  const papers=(data||[]) as Paper[];
  const reviews=papers.length?await db.from('abstract_ai_reviews').select('abstract_id,status,attempts,started_at,finished_at,total,model,rubric_version,assessment').in('abstract_id',papers.map(x=>x.id)):null;
  const byId=new Map<string,Review>(((reviews?.data||[]) as Review[]).map(x=>[x.abstract_id,x]));
  return <Shell title="AI preliminary abstract reviews" kicker="Organising committee" intro="Advisory assessment only. Independent human review and LOC approval remain mandatory." wide>
    <p><Link href="/dashboard/organiser">Back to organiser control centre</Link></p>
    {!enabled&&<div className="message warn"><strong>AI processing disabled.</strong> No abstracts will be sent to the AI provider. LOC approval of privacy, provider and budget is required before activation.</div>}
    {error||reviews?.error?<p className="message warn">Review storage is not available yet. Human review is unaffected.</p>:<>
      <p className="help">Official abstracts only. File-only, revised or non-consenting submissions continue through human review. AI reports are never shown to reviewers or authors.</p>
      {papers.map(p=>{
        const r=byId.get(p.id);
        const stale=Boolean(p.revision_submitted_at);
        const canRetry=enabled&&!stale&&p.ai_review_consent&&Boolean(p.body.trim())&&['submitted','under_review'].includes(p.status)&&(!r||(r.attempts<2&&(r.status==='failed'||(r.status==='running'&&Date.now()-Date.parse(r.started_at)>=300000))));
        return <article key={p.id} className="plain-card">
          <span className="eyebrow-small">{abstractReference(p.serial_number,false)}</span>
          <h2>{p.title}</h2>
          {stale?<p className="message warn">Revised submission — previous AI report is superseded. Human review only.</p>:r?.status==='completed'&&r.assessment?<div>
            <h3>Advisory score: {r.total}/100</h3>
            <p className="help">{r.model} · {r.rubric_version} · {r.finished_at ? new Date(r.finished_at).toLocaleDateString('en-GB',{timeZone:'Africa/Lagos'}):''}</p>
            <ul>{(Object.keys(CRITERIA) as Criterion[]).map(k=><li key={k}><strong>{CRITERIA[k].label}: {r.assessment!.scores[k].score}/{CRITERIA[k].max}</strong> — {r.assessment!.scores[k].reason}</li>)}</ul>
            <h4>Strengths</h4><ul>{r.assessment.strengths.map((x,i)=><li key={i}>{x}</li>)}</ul>
            <h4>Improvements</h4><ul>{r.assessment.improvements.map((x,i)=><li key={i}>{x}</li>)}</ul>
          </div>:<p>{!p.body.trim()?'File-only — human review only.':!p.ai_review_consent?'No AI consent — human review only.':r?.status==='running'?'AI assessment in progress.':r?.status==='failed'?'AI assessment unavailable — human review continues.':'AI assessment not run.'}</p>}
          {canRetry&&<form action={retryAiReview}><input type="hidden" name="abstract_id" value={p.id}/><button type="submit" className="app-button app-btn-secondary">{r?'Retry AI assessment':'Run AI assessment'}</button></form>}
        </article>;
      })}
      {!papers.length&&<p>No official abstracts on this page.</p>}
      <nav className="action-row" aria-label="Review pages">{page>1&&<Link href={'?page='+(page-1)}>Previous</Link>}{page*pageSize<(count??0)&&<Link href={'?page='+(page+1)}>Next</Link>}</nav>
    </>}
  </Shell>;
}
