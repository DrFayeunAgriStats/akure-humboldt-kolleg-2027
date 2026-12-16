'use server';

import {revalidatePath} from 'next/cache';
import {getSupabaseServer, requireRole} from '@/lib/supabase/server';
import {WORKSHOP_STATUS} from '@/lib/workshop';

type DecisionResult = {message: string; success: boolean};

export async function saveWorkshopDecision(_previous: DecisionResult, form: FormData): Promise<DecisionResult> {
  if (!await requireRole('organiser')) return {message: 'Organiser access required.', success: false};
  const userId = form.get('applicant');
  const status = form.get('status');
  if (typeof userId !== 'string' || typeof status !== 'string' || !Object.hasOwn(WORKSHOP_STATUS, status)) {
    return {message: 'Choose a valid application decision.', success: false};
  }

  const db = await getSupabaseServer();
  const result = await db.rpc('set_workshop_application_status', {p_user_id: userId, p_status: status});
  if (result.error?.code === 'P0001') return {message: 'All 20 workshop places have been allocated.', success: false};
  if (result.error) return {message: 'The decision could not be saved. Please try again.', success: false};

  revalidatePath('/dashboard/organiser/pre-conference');
  return {message: 'Decision saved.', success: true};
}
