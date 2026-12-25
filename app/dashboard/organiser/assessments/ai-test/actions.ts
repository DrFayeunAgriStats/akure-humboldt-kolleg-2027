'use server';

import {requireRole} from '@/lib/supabase/server';
import {providerTestConfigured, runSyntheticModelAssessment, simulatedAssessment, SyntheticProviderError, type SyntheticAssessment} from '@/lib/synthetic-abstract-review';

export type TestState = {result?: SyntheticAssessment; error?: string};

export async function runAssessmentTest(_previous: TestState, form: FormData): Promise<TestState> {
  if (!await requireRole('organiser').catch(() => null)) return {error:'Organiser access required.'};
  if (form.get('mode') !== 'provider') return {result:simulatedAssessment()};
  if (!providerTestConfigured()) return {error:'The external test model is not configured.'};
  try {
    return {result:await runSyntheticModelAssessment()};
  } catch (error) {
    if (error instanceof SyntheticProviderError) return {error:error.message};
    return {error:'The model could not complete the synthetic test. Check provider configuration or run the simulation.'};
  }
}
