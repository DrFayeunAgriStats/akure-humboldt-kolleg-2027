'use server';
import {requireRole} from '@/lib/supabase/server';
import {aiReviewEnabled,runAiAbstractReview} from '@/lib/ai-abstract-review';
import {revalidatePath} from 'next/cache';
export async function retryAiReview(form: FormData) {
  if (!await requireRole('organiser').catch(()=>null) || !aiReviewEnabled()) return;
  const id = form.get('abstract_id');
  if (typeof id !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)) return;
  try { await runAiAbstractReview(id); } catch { /* no provider details exposed */ }
  revalidatePath('/dashboard/organiser/ai-reviews');
}
