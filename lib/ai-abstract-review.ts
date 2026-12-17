import {createHash} from 'node:crypto';
import {getAdminClient} from '@/lib/supabase/admin';
import {THEMES,isThemeTrack} from '@/lib/themes';
import {assessmentSchema,validateAssessment,redact,RUBRIC_VERSION,SYSTEM_PROMPT} from '@/lib/ai-abstract-rubric';

/** A deliberately opt-in, server-only kill switch. Never use a browser-visible key. */
export function aiReviewEnabled() {
  return process.env.AI_ABSTRACT_REVIEW_ENABLED === 'true' &&
    Boolean(process.env.AI_GATEWAY_API_KEY && process.env.AI_ABSTRACT_REVIEW_MODEL && process.env.SUPABASE_SECRET_KEY);
}
const MAX_ATTEMPTS = 2;
const TIMEOUT_MS = 25000;

export async function runAiAbstractReview(id: string): Promise<'completed'|'skipped'|'failed'> {
  if (!aiReviewEnabled()) return 'skipped';
  const db = getAdminClient();
  const [{data:paper,error:readError},{data:settings,error:settingsError}] = await Promise.all([
    db.from('abstracts').select('id,title,body,track,author_name,co_authors,institution,email,is_demo,status,ai_review_consent,revision_submitted_at').eq('id',id).maybeSingle(),
    db.from('conference_settings').select('demo_mode').eq('id',1).maybeSingle()
  ]);
  if (readError || settingsError || !settings || settings.demo_mode || !paper || paper.is_demo ||
      !paper.ai_review_consent || paper.revision_submitted_at || !paper.body?.trim() ||
      !['submitted','under_review'].includes(paper.status) || !isThemeTrack(paper.track) ||
      paper.body.length > 5000 || paper.body.trim().split(/\s+/u).length > 300) return 'skipped';
  const model = process.env.AI_ABSTRACT_REVIEW_MODEL!;
  const identifiers = [paper.author_name,paper.institution,paper.email,...(paper.co_authors || '').split(';')].filter((x): x is string => typeof x === 'string');
  const input = {title:redact(paper.title,identifiers),abstract:redact(paper.body,identifiers),subtheme:THEMES[paper.track-1]};
  const hash = createHash('sha256').update(JSON.stringify(input)).digest('hex');
  const started = new Date().toISOString();
  const table = db.from('abstract_ai_reviews');
  // Unique row claims first attempt; an atomic attempt/status filter claims a retry.
  const existing = await table.select('status,attempts,started_at,input_hash').eq('abstract_id',id).maybeSingle();
  if (existing.error) return 'failed';
  let attempt = 1;
  if (!existing.data) {
    const claim = await table.insert({abstract_id:id,status:'running',attempts:attempt,started_at:started,input_hash:hash,model,rubric_version:RUBRIC_VERSION});
    if (claim.error) return claim.error.code === '23505' ? 'skipped' : 'failed';
  } else {
    const row = existing.data;
    if (row.input_hash !== hash || row.attempts >= MAX_ATTEMPTS || row.status === 'completed' ||
        (row.status === 'running' && Date.now()-Date.parse(row.started_at) < 300000)) return 'skipped';
    attempt = row.attempts+1;
    const claim = await table.update({status:'running',attempts:attempt,started_at:started,model,rubric_version:RUBRIC_VERSION,finished_at:null})
      .eq('abstract_id',id).eq('status',row.status).eq('attempts',row.attempts).select('abstract_id').maybeSingle();
    if (claim.error) return 'failed';
    if (!claim.data) return 'skipped';
  }
  try {
    const response = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
      method:'POST', headers:{'Content-Type':'application/json',Authorization:'Bearer '+process.env.AI_GATEWAY_API_KEY},
      cache:'no-store', signal:AbortSignal.timeout(TIMEOUT_MS),
      body:JSON.stringify({
        model, max_tokens:1200, temperature:0, stream:false,
        messages:[{role:'system',content:SYSTEM_PROMPT},{role:'user',content:JSON.stringify(input)}],
        response_format:{type:'json_schema',json_schema:{name:'abstract_assessment',strict:true,schema:assessmentSchema}}
      })
    });
    if (!response.ok) throw new Error('Provider failed');
    const payload = await response.json();
    const choice = payload.choices?.[0];
    if (choice?.finish_reason !== 'stop' || typeof choice.message?.content !== 'string') throw new Error('Incomplete AI response');
    const review = validateAssessment(JSON.parse(choice.message.content));
    const save = await table.update({status:'completed',assessment:review,total:review.total,finished_at:new Date().toISOString()})
      .eq('abstract_id',id).eq('attempts',attempt).eq('status','running');
    return save.error ? 'failed' : 'completed';
  } catch {
    // No abstract, prompt, credentials or provider body is ever logged.
    await table.update({status:'failed',finished_at:new Date().toISOString()})
      .eq('abstract_id',id).eq('attempts',attempt).eq('status','running');
    return 'failed';
  }
}
