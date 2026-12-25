import Link from 'next/link';
import {headers} from 'next/headers';
import {Shell} from '@/components/Shell';
import {requireRole} from '@/lib/supabase/server';
import {providerTestConfigured, SYNTHETIC_ABSTRACT} from '@/lib/synthetic-abstract-review';
import {TestForm} from './test-form';

export const metadata = {title:'Synthetic AI assessment test',robots:{index:false,follow:false}};
export const dynamic = 'force-dynamic';

export default async function Page() {
  if (!await requireRole('organiser').catch(() => null)) {
    return <Shell title="Restricted area"><p>Organiser access is required to run the assessment test.</p></Shell>;
  }
  const providerAvailable = providerTestConfigured((await headers()).get('x-vercel-oidc-token'));
  return <Shell title="AI reviewer test" kicker="Organising committee"
    intro="Check the ten-criterion assessment and panel average with a built-in fictional abstract." wide>
    <Link href="/dashboard/organiser/assessments">Back to abstract assessments</Link>
    <div className="plain-card">
      <h2>{SYNTHETIC_ABSTRACT.title}</h2>
      <p className="help">{SYNTHETIC_ABSTRACT.subtheme}</p>
      <p>{SYNTHETIC_ABSTRACT.body}</p>
      <p className="help">Test results are separate from conference submissions and committee decisions.</p>
      {!providerAvailable && <p className="help">The simulation is enabled. The external test model requires provider configuration.</p>}
      <TestForm providerAvailable={providerAvailable}/>
    </div>
  </Shell>;
}
