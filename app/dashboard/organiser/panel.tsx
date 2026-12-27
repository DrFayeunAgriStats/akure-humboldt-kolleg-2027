'use client';
import {FormEvent,useCallback,useEffect,useMemo,useState} from 'react';
import Link from 'next/link';
import {useToast} from '@/components/ToastProvider';
import {revisionDeadlineLabel,todayInLagos} from '@/lib/revisions';
import {STATUS_LABEL} from '@/lib/labels';
import {THEMES} from '@/lib/themes';
import {abstractReference,registrationReference} from '@/lib/conference-mode-shared';
import {displayScore, type panelScores} from '@/lib/abstract-scorecard';

type Abstract={id:string;is_demo:boolean;serial_number:number;title:string;track:number;status:string;author_name:string;institution:string;is_published:boolean;updated_at:string;
  revision_instructions:string|null;revision_due_on:string|null;revision_submitted_at:string|null;
  revision_response:string|null;revisedBody:string|null;revisedFile:string|null};
type Registration={id:string;is_demo:boolean;serial_number:number;full_name:string;institution:string;email:string;category:string};
type Report={abstract_id:string;reviewer_id:string;reviewer_email:string;relevance:number;rigour:number;clarity:number;impact:number;recommendation:string;comments:string;updated_at:string};
type Count={abstract_id:string;count:number};
type Reviewer={id:string;email:string};

export function OrganiserPanel({registrations,abstracts,reports,assignmentCounts,scoreSummaries,scoresUnavailable}:{
  registrations:Registration[];abstracts:Abstract[];reports:Report[];assignmentCounts:Count[];
  scoreSummaries:Record<string,ReturnType<typeof panelScores>>;scoresUnavailable:boolean;
}){
  const toast=useToast(),[papers,setPapers]=useState(abstracts),[busy,setBusy]=useState(false);
  const [reviewers,setReviewers]=useState<Reviewer[]>([]),[reviewerChoices,setChoices]=useState<Record<string,string>>({});
  const [pendingInvitations,setPendingInvitations]=useState<{email:string}[]>([]);
  const [reviewerEmail,setReviewerEmail]=useState(''),[roleBusy,setRoleBusy]=useState(false);
  const [feedback,setFeedback]=useState('');
  const reportMap=useMemo(()=>{
    const map=new Map<string,Report[]>();for(const r of reports)map.set(r.abstract_id,[...(map.get(r.abstract_id)||[]),r]);
    return map;
  },[reports]);
  const assignedMap=new Map(assignmentCounts.map(x=>[x.abstract_id,x.count]));
  const loadReviewers=useCallback(async()=>{
    try{const res=await fetch('/api/organiser/reviewers',{cache:'no-store'});const data=await res.json();
      if(!res.ok)throw new Error(data.error||'Could not load reviewers');
      setReviewers(data.reviewers||[]);
      setPendingInvitations(data.invitations||[]);
    }catch(e){toast(e instanceof Error?e.message:'Could not load reviewers.','error');}
  },[toast]);
  useEffect(()=>{void loadReviewers();},[loadReviewers]);

  async function grantReviewer(e:FormEvent<HTMLFormElement>){
    e.preventDefault();setRoleBusy(true);
    try{
      const res=await fetch('/api/organiser/reviewers',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:reviewerEmail.trim()})});
      const data=await res.json().catch(()=>({}));
      if(!res.ok)throw new Error(data.error||'Could not grant reviewer access.');
      toast(data.pending
        ? 'Reviewer invitation ready for '+data.reviewer.email+'. Share the reviewer sign-in page with them.'
        : 'Reviewer access granted to '+data.reviewer.email+'.','success');
      setReviewerEmail('');await loadReviewers();
    }catch(e){toast(e instanceof Error?e.message:'Could not grant reviewer access.','error');}
    finally{setRoleBusy(false);}
  }

  async function removeReviewerAccess(email:string,reviewerId?:string){
    if(!window.confirm(reviewerId
      ? 'Remove reviewer access for '+email+'? Their saved reviews are kept, but they will no longer be able to open or edit assigned abstracts.'
      : 'Cancel the reviewer invitation for '+email+'?'))return;
    setRoleBusy(true);
    try{
      const res=await fetch('/api/organiser/reviewers',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify(reviewerId?{user_id:reviewerId}:{invitation_email:email})});
      const data=await res.json().catch(()=>({}));
      if(!res.ok)throw new Error(data.error||'Could not remove reviewer access.');
      toast(reviewerId?'Reviewer access removed for '+email+'.':'Reviewer invitation cancelled for '+email+'.','success');
      await loadReviewers();
    }catch(e){toast(e instanceof Error?e.message:'Could not remove reviewer access.','error');}
    finally{setRoleBusy(false);}
  }

  async function assign(abstract_id:string){
    const reviewer_id=reviewerChoices[abstract_id];
    if(!reviewer_id)return toast('Choose a reviewer first.','error');
    setBusy(true);
    try{
      const res=await fetch('/api/organiser/assign-reviewer',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({abstract_id,reviewer_id})});
      const data=await res.json();if(!res.ok)throw new Error(data.error||'Assignment failed');
      setPapers(list=>list.map(a=>a.id===abstract_id?{...a,status:'under_review',updated_at:data.updatedAt}:a));
      const msg='Reviewer assigned.'+(data.notified?' Email notification sent.':' Email delivery not confirmed.');
      setFeedback(msg);toast(msg,'success');
    }catch(e){toast(e instanceof Error?e.message:'Assignment failed','error');}
    finally{setBusy(false);}
  }

  async function change(paper:Abstract,status:string,published:boolean){
    setBusy(true);
    try{
      const res=await fetch('/api/organiser/abstract-status',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:paper.id,status,is_published:published,version:paper.updated_at})});
      const data=await res.json();if(!res.ok)throw new Error(data.error||'Could not save decision.');
      setPapers(list=>list.map(a=>a.id===paper.id?{...a,status,is_published:published,updated_at:data.updatedAt}:a));
      const msg='Decision saved.'+(data.notification_required?(data.notified?' Author notified by email.':' Email delivery not confirmed; the author can see the status in their dashboard.'):'');
      setFeedback(msg);toast(msg,'success');
    }catch(e){toast(e instanceof Error?e.message:'Could not save decision.','error');}
    finally{setBusy(false);}
  }

  async function requestRevision(event:FormEvent<HTMLFormElement>, paper:Abstract) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const instructions = String(form.get('instructions') || '').trim();
    const due = String(form.get('due') || '') || null;
    setBusy(true);
    try {
      const response = await fetch('/api/organiser/revision-request', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({id:paper.id, version:paper.updated_at, instructions, due})
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not request corrections.');
      setPapers(list => list.map(a => a.id === paper.id ? {
        ...a, status:'revision_requested', revision_instructions:instructions,
        revision_due_on:due, updated_at:data.updatedAt, is_published:false
      } : a));
      const message = data.notified ? 'Corrections requested. Author notified by email.'
        : 'Corrections saved in the author portal. Email delivery could not be confirmed.';
      setFeedback(message);
      toast(message, 'success');
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not request corrections.', 'error');
    } finally {
      setBusy(false);
    }
  }

  const bars = THEMES.map((_, index) => {
    const track = index + 1;
    return {track, count: papers.filter(paper => paper.track === track).length};
  });
  return <>
    <div className="plain-card">
      <h3>Authorise a conference reviewer</h3>
      <p className="help">Authorise the reviewer’s email and share the <Link href="/login?mode=review">reviewer sign-in page</Link>. New reviewers activate access through the link sent to their email. Conference registration is separate.</p>
      <form onSubmit={grantReviewer} className="app-inline-form">
        <label htmlFor="reviewer-email">Reviewer email</label>
        <input id="reviewer-email" type="email" required value={reviewerEmail} onChange={e=>setReviewerEmail(e.target.value)} placeholder="reviewer@university.edu"/>
        <button className="app-button" disabled={roleBusy}>{roleBusy?'Granting…':'Grant reviewer access'}</button>
      </form>
      {pendingInvitations.length > 0 && <>
        <h4>Awaiting first sign-in</h4>
        <ul className="reviewer-list">{pendingInvitations.map(({email})=><li key={email}><span>{email}</span>
          <button type="button" className="app-btn-link" disabled={roleBusy} onClick={()=>void removeReviewerAccess(email)}>Cancel invitation<span className="sr-only"> for {email}</span></button>
        </li>)}</ul>
      </>}
      <h4>Current reviewers</h4>
      {reviewers.length?<ul className="reviewer-list">{reviewers.map(r=><li key={r.id}><span>{r.email}</span>
        <button type="button" className="app-btn-link" disabled={roleBusy} onClick={()=>void removeReviewerAccess(r.email,r.id)}>Remove access<span className="sr-only"> for {r.email}</span></button></li>)}</ul>
        :<p className="help">No reviewers authorised yet.</p>}
    </div>
    <div className="plain-card"><h3>Abstracts by scientific track</h3>
      {bars.map(b=><div className="filter-row" key={b.track}>
        <span className="track-label">Sub-theme {b.track}</span>
        <div className="track-bar" style={{width:b.count===0?0:Math.min(100,Math.max(4,b.count*4))+'%'}} aria-hidden="true"/>
        <strong>{b.count}</strong>
      </div>)}
    </div>
    <div className="plain-card">
      <h3>Review reports & committee decisions</h3>
      <p className="help">Acceptance or rejection requires a completed human review of the current version. Test records cannot be released publicly.</p>
      {scoresUnavailable && <p className="message error">Seven-criterion averages could not be loaded.</p>}
      {feedback&&<div role="status" className="message">{feedback}</div>}
      <div className="app-table-scroll" role="region" aria-label="Abstract decisions table" tabIndex={0}><table className="styled-table decision-table">
        <thead><tr><th>Reference & author</th><th>Track</th><th>Peer-review evidence</th><th>Committee decision</th><th>Assign reviewer</th><th>Public release</th></tr></thead>
        <tbody>{papers.map(a=>{
          const myReports=reportMap.get(a.id)||[];
          const assigned=assignedMap.get(a.id)||0;
          const ref=abstractReference(a.serial_number,a.is_demo);
          const revisionOpen = a.status === 'revision_requested';
          const scores=scoreSummaries[a.id];
          const hasCurrentReview=Boolean(scores?.count || (!a.revision_submitted_at && myReports.length));
          return <tr key={a.id}>
            <td data-label="Reference and author"><strong>{ref}</strong><p>{a.title}</p><p className="help">{a.author_name} · {a.institution}</p></td>
            <td data-label="Track">{a.track}</td>
            <td data-label="Peer-review evidence">
              {!scoresUnavailable && <><strong>{displayScore(scores?.average ?? null)}</strong>
                <p className="help">{scores?.count ?? 0} current scorecards / {assigned} assigned{scores?.count && scores.provisional ? ' · Provisional' : ''}</p>
                {scores?.scoreDisagreement || scores?.recommendationDisagreement ? <p className="help">Disagreement flagged</p> : null}</>}
              <p><Link href={'/dashboard/organiser/assessments?abstract='+a.id}>All assessments<span className="sr-only"> for {ref}</span></Link></p>
              {myReports.length?myReports.map((r,i)=><details key={r.reviewer_id+'-'+i} className="app-review-details">
                <summary>{r.reviewer_email}: earlier four-criterion review</summary>
                <p className="help">Relevance {r.relevance}/5 · Rigour {r.rigour}/5 · Clarity {r.clarity}/5 · Impact {r.impact}/5</p>
                <p>{r.recommendation} · {r.comments}</p>
              </details>):null}
            </td>
            <td data-label="Committee decision"><label className="sr-only" htmlFor={'decision-'+a.id}>Scientific decision for {ref}</label>
              <select id={'decision-'+a.id} className="app-input-inline" value={a.status} disabled={busy || revisionOpen}
                onChange={e=>void change(a,e.target.value,false)}>
                {['submitted','under_review','revision_requested','accepted','rejected'].map(t=><option key={t} value={t} disabled={t==='revision_requested'||(['accepted','rejected'].includes(t)&&!hasCurrentReview&&t!==a.status)}>{STATUS_LABEL[t]}</option>)}
              </select>
              {a.revision_submitted_at && <details className="app-review-details">
                <summary>Latest revision received</summary>
                <p className="help">{new Date(a.revision_submitted_at).toLocaleString('en-GB', {timeZone:'Africa/Lagos'})} WAT</p>
                {a.revisedBody && <p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{a.revisedBody}</p>}
                {a.revisedFile && <p><a href={a.revisedFile} target="_blank" rel="noreferrer">Open revised attachment</a></p>}
                {a.revision_response && <p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}><strong>Author’s summary</strong><br/>{a.revision_response}</p>}
              </details>}
              {['submitted','under_review','revision_requested'].includes(a.status) &&
                <details className="app-review-details">
                  <summary>{revisionOpen ? 'Edit or resend corrections' : 'Request corrections'}</summary>
                  {revisionOpen && a.revision_due_on && <p className="help">Due {revisionDeadlineLabel(a.revision_due_on)} (WAT)</p>}
                  <form className="app-form revision-request-form" onSubmit={event => void requestRevision(event, a)}>
                    <label>Corrections for the author
                      <textarea className="revision-note" name="instructions" defaultValue={a.revision_instructions || ''} rows={4} maxLength={4000} required />
                    </label>
                    <label>Deadline (optional, WAT)<input name="due" type="date" defaultValue={a.revision_due_on || ''} min={todayInLagos()} /></label>
                    <button className="app-button" disabled={busy}>{revisionOpen ? 'Send updated request' : 'Send correction request'}</button>
                  </form>
                </details>}
            </td>
            <td data-label="Assign reviewer"><div className="app-assign-row">
              <label className="sr-only" htmlFor={'reviewer-'+a.id}>Assign reviewer for {ref}</label>
              <select id={'reviewer-'+a.id} className="app-input-inline" value={reviewerChoices[a.id]||''} disabled={busy}
                onChange={e=>setChoices(current=>({...current,[a.id]:e.target.value}))}>
                <option value="">Select reviewer</option>
                {reviewers.map(r=><option value={r.id} key={r.id}>{r.email}</option>)}
              </select>
              <button type="button" className="app-button" disabled={busy||!['submitted','under_review'].includes(a.status)}
                onClick={()=>void assign(a.id)}>Assign</button>
            </div></td>
            <td data-label="Public release">{a.is_demo?<span className="help">Test record: public release disabled</span>:
              <label><input type="checkbox" checked={a.is_published} disabled={busy||a.status!=='accepted'}
                onChange={e=>void change(a,a.status,e.target.checked)}/> In public book</label>}
            </td>
          </tr>;
        })}</tbody>
      </table></div>
    </div>
    <div className="plain-card"><h3>Registration and abstract exports</h3>
      <p><a className="app-button" href="/api/organiser/export?table=registrations">Download registration CSV</a>{' '}
        <a className="app-button" href="/api/organiser/export?table=abstracts">Download abstract CSV</a></p>
      <div className="app-table-scroll" role="region" aria-label="Latest registrations table" tabIndex={0}><table className="styled-table">
        <thead><tr><th>Registration reference</th><th>Delegate</th><th>Institution</th><th>Category</th></tr></thead>
        <tbody>{registrations.map(r=><tr key={r.id}>
          <td>{registrationReference(r.serial_number,r.is_demo)}</td>
          <td>{r.full_name}</td><td>{r.institution}</td><td>{r.category}</td>
        </tr>)}</tbody>
      </table></div>
    </div>
  </>;
}
