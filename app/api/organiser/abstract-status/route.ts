import {NextRequest,NextResponse} from 'next/server';
import {error,emailSend,type PdfAttachment} from '@/lib/api';
import {acceptanceLetter} from '@/lib/acceptance-letter';
import {getSupabaseServer,requireRole} from '@/lib/supabase/server';

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const statuses=['submitted','under_review','accepted','rejected'];

export async function PATCH(req:NextRequest){
  const user=await requireRole('organiser').catch(()=>null);
  if(!user)return error('Organiser access required.',403);
  let data:{id?:string;status?:string;is_published?:boolean;version?:string};
  try{data=await req.json()}catch{return error('Invalid JSON.')}
  if(!uuid.test(data.id||'')||!statuses.includes(data.status||'')||typeof data.is_published!=='boolean')
    return error('Invalid decision request.');
  if(data.is_published&&data.status!=='accepted')
    return error('Only accepted abstracts can be published.');
  const db=await getSupabaseServer();
  const {data:previous,error:readError}=await db.from('abstracts')
    .select('id,serial_number,email,status,is_demo,author_name,institution,title,updated_at,revision_submitted_at')
    .eq('id',data.id!).maybeSingle();
  if(readError||!previous)return error('Abstract not found or inaccessible.',404);
  if (data.version && data.version !== previous.updated_at)
    return error('The abstract changed. Refresh the dashboard and try again.',409);
  if (previous.status === 'revision_requested')
    return error('The author must submit their revision before you record a decision.', 409);
  if(data.is_published&&previous.is_demo)
    return error('Test records cannot be released publicly.',403);

  const statusChanged = previous.status !== data.status;
  const accepted = data.status === 'accepted';
  const notificationRequired = statusChanged && (accepted || data.status === 'rejected');

  if(notificationRequired){
    const current=db.from('abstract_review_scorecards').select('id').eq('abstract_id',previous.id);
    const revision=previous.revision_submitted_at;
    const [scorecard,legacy]=await Promise.all([
      (revision ? current.eq('reviewed_revision_at',revision) : current.is('reviewed_revision_at',null)).limit(1),
      revision ? {data:[],error:null} : db.from('reviews').select('id,review_assignments!inner(abstract_id)')
        .eq('review_assignments.abstract_id',previous.id).limit(1)
    ]);
    if(scorecard.error||legacy.error)return error('Could not check peer-review records.',500);
    if(!scorecard.data?.length&&!legacy.data?.length)
      return error('A completed human assessment of the current version is required before a scientific decision.',409);
  }
  const issuedAt = new Date();
  const ref = (previous.is_demo ? 'DEMO-AKH-ABS-' : 'AKH-ABS-') + String(previous.serial_number).padStart(4, '0');
  let attachment: PdfAttachment | undefined;
  if (notificationRequired && accepted) {
    try {
      attachment = {
        filename: `Acceptance-Letter-${ref}.pdf`,
        content: await acceptanceLetter({
          author: previous.author_name,
          institution: previous.institution,
          title: previous.title,
          reference: ref,
          issuedAt,
          isDemo: previous.is_demo
        })
      };
    } catch (cause) {
      console.error('Acceptance letter generation failed', cause instanceof Error ? cause.name : 'UNKNOWN_ERROR');
      return error('The acceptance letter could not be prepared. Please try saving the decision again.', 500);
    }
  }

  const r=await db.from('abstracts').update({
    status:data.status,is_published:data.is_published,
    ...(statusChanged && {decision_at: notificationRequired ? issuedAt.toISOString() : null})
  }).eq('id',data.id!).eq('updated_at',previous.updated_at).select('updated_at').maybeSingle();
  if(r.error)return error('Decision could not be saved.',403);
  if(!r.data)return error('The abstract changed. Refresh the dashboard and try again.',409);

  let notified = false;
  if (notificationRequired) {
    const subject = accepted ? 'Abstract acceptance letter' : 'Abstract decision';
    notified = await emailSend(previous.email,
      (previous.is_demo ? 'Test: ' : '') + subject + ' — ' + ref,
      '<p>The organiser has changed the status of your abstract <strong>' + ref +
      '</strong> to <strong>' + data.status + '</strong>.</p>' +
      (attachment ? '<p>Your acceptance letter is attached as a PDF.</p>' : '') +
      '<p>Sign in to your conference dashboard to view your updated submission status.</p>' +
      (previous.is_demo ? '<p><strong>Test only:</strong> this is not a formal acceptance or rejection.</p>' : ''),
      attachment);
  }
  return NextResponse.json({saved:true,notified,notification_required:notificationRequired,updatedAt:r.data.updated_at});
}
