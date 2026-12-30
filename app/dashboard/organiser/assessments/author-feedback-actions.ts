'use server';

import {revalidatePath} from 'next/cache';
import {validText} from '@/lib/api';
import {revisionUuid} from '@/lib/revisions';
import {getSupabaseServer, requireRole} from '@/lib/supabase/server';

type State = {error?: string};

function validTimestamp(value: FormDataEntryValue | null): value is string {
  return typeof value === 'string' &&
    (value === '' || (value.length <= 40 && Number.isFinite(Date.parse(value))));
}

export async function releaseAuthorFeedback(_previous: State, input: FormData): Promise<State> {
  if (!await requireRole('organiser').catch(() => null)) return {error: 'Organiser access required.'};
  const abstract = input.get('abstract');
  const revision = input.get('revision');
  const previousRelease = input.get('previous_release');
  const body = input.get('body');
  if (typeof abstract !== 'string' || !revisionUuid.test(abstract) ||
      !validTimestamp(revision) || !validTimestamp(previousRelease)) {
    return {error: 'Reopen the abstract before releasing feedback.'};
  }
  if (!validText(body, 1, 24000) || input.get('confirmed') !== 'yes') {
    return {error: 'Preview the feedback and confirm that identifying details have been removed.'};
  }

  const db = await getSupabaseServer();
  const {error} = await db.rpc('release_conference_author_feedback', {
    p_abstract: abstract, p_revision: revision || null,
    p_previous_release: previousRelease || null, p_body: body
  });
  if (error?.code === '40001') return {error: 'The abstract or released feedback has changed. Reload and preview again.'};
  if (error?.code === '55000') return {error: 'There are no author comments on the current version.'};
  if (error) return {error: 'Feedback could not be released. Please try again.'};

  revalidatePath('/dashboard/organiser/assessments');
  revalidatePath('/dashboard');
  revalidatePath('/dashboard/abstracts/' + abstract + '/revise');
  return {};
}
