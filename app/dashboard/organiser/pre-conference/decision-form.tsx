'use client';

import {useActionState} from 'react';
import {WORKSHOP_STATUS} from '@/lib/workshop';
import {saveWorkshopDecision} from './actions';

export function DecisionForm({userId, status}: {userId: string; status: keyof typeof WORKSHOP_STATUS}) {
  const [result, action, pending] = useActionState(saveWorkshopDecision, {message: '', success: false});
  return <form className="app-inline-form" action={action}>
    <input type="hidden" name="applicant" value={userId} />
    <label>Application decision
      <select name="status" defaultValue={status} disabled={pending}>
        {Object.entries(WORKSHOP_STATUS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
    </label>
    <button className="app-button" disabled={pending}>{pending ? 'Saving…' : 'Save decision'}</button>
    {result.message && <p role={result.success ? 'status' : 'alert'}>{result.message}</p>}
  </form>;
}
