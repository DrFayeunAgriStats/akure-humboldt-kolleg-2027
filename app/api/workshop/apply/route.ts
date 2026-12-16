import {NextResponse} from 'next/server';
import {error, validText} from '@/lib/api';
import {getConferenceSettings, participantTestMode} from '@/lib/conference-mode';
import {currentUser, getSupabaseServer} from '@/lib/supabase/server';
import {EARLIEST_PHD_AWARD, todayInLagos} from '@/lib/workshop';

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user?.email || !user.email_confirmed_at) return error('Sign in with a confirmed email address to apply.', 401);
  const settings = await getConferenceSettings();
  if (!settings.available) return error('Workshop applications are temporarily unavailable.', 503);
  if (await participantTestMode(settings)) return error('Apply using the live conference portal.', 403);

  const data = await request.json().catch(() => null);
  if (!data || !validText(data.full_name, 2, 160) || !validText(data.institution, 2, 160) ||
      !validText(data.motivation, 1, 1200)) {
    return error('Enter your name, institution and a brief statement of what you hope to gain.');
  }
  if (data.consent_data !== 'on') return error('Confirm that the committee can use your information to assess your application.');
  if (data.phd_stage !== 'finishing' && data.phd_stage !== 'awarded') return error('Choose your PhD status.');

  const awardDate = data.phd_stage === 'awarded' ? data.phd_awarded_on : null;
  if (data.phd_stage === 'awarded' &&
      (typeof awardDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(awardDate) ||
        awardDate < EARLIEST_PHD_AWARD || awardDate > todayInLagos())) {
    return error('Enter a valid PhD award date on or after 15 March 2022.');
  }

  const db = await getSupabaseServer();
  const result = await db.from('workshop_applications').insert({
    full_name: data.full_name.trim(),
    institution: data.institution.trim(),
    phd_stage: data.phd_stage,
    phd_awarded_on: awardDate,
    motivation: data.motivation.trim(),
    consent_data: true
  });
  if (result.error?.code === '22007' || result.error?.code === '22008') return error('Enter a valid PhD award date.');
  if (result.error && result.error.code !== '23505') return error('Your application could not be submitted. Please try again.', 500);
  return NextResponse.json({submitted: true});
}
