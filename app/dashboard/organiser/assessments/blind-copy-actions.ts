'use server';

import {revalidatePath} from 'next/cache';
import {getSupabaseServer, requireRole} from '@/lib/supabase/server';
import {validText} from '@/lib/api';

type State = {error?: string; saved?: boolean};
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function releaseBlindCopy(_previous: State, input: FormData): Promise<State> {
  if (!await requireRole('organiser').catch(() => null)) return {error:'Organiser access required.'};
  const abstract = input.get('abstract');
  const revision = input.get('revision');
  const title = input.get('title');
  const body = input.get('body');
  if (typeof abstract !== 'string' || !uuid.test(abstract) || typeof revision !== 'string' ||
      (revision !== '' && (revision.length > 40 || !Number.isFinite(Date.parse(revision))))) {
    return {error:'Open the abstract again before releasing its anonymous copy.'};
  }
  if (!validText(title, 1, 400) || !validText(body, 1, 8000) || input.get('confirmed') !== 'yes') {
    return {error:'Enter the anonymous title and text, then confirm you removed identifying details.'};
  }
  const db = await getSupabaseServer();
  const result = await db.rpc('release_conference_abstract_blind_copy', {
    p_abstract:abstract, p_revision:revision || null, p_title:title, p_body:body
  });
  if (result.error?.code === '40001') return {error:'The author submitted a revision. Reload and check the new version.'};
  if (result.error) return {error:'The anonymous copy could not be released. Refresh and try again.'};
  revalidatePath('/dashboard/organiser/assessments');
  revalidatePath('/dashboard/reviewer');
  return {saved:true};
}
