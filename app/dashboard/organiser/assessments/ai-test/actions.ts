'use server';

import {headers} from 'next/headers';
import {requireRole} from '@/lib/supabase/server';
import {providerTestConfigured, runSyntheticModelAssessment, simulatedAssessment, SyntheticGatewayBillingError, type SyntheticAssessment} from '@/lib/synthetic-abstract-review';

export type TestState = {result?: SyntheticAssessment; error?: string};

export async function runAssessmentTest(_previous: TestState, form: FormData): Promise<TestState> {
  if (!await requireRole('organiser').catch(() => null)) return {error:'Organiser access required.'};
  if (form.get('mode') !== 'provider') return {result:simulatedAssessment()};
  // Vercel injects a short-lived OIDC credential into each deployed function request.
  const oidcToken = (await headers()).get('x-vercel-oidc-token');
  if (!providerTestConfigured(oidcToken)) return {error:'The external test model is not configured.'};
  try {
    return {result:await runSyntheticModelAssessment(oidcToken)};
  } catch (error) {
    if (error instanceof SyntheticGatewayBillingError) {
      return {error:'Vercel AI Gateway credits are unavailable. Check the team’s payment settings or run the simulation.'};
    }
    return {error:'The model could not complete the synthetic test. Check provider configuration or run the simulation.'};
  }
}
