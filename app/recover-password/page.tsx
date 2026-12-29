import Link from 'next/link';
import {cookies} from 'next/headers';
import {Shell} from '@/components/Shell';
import {NEXT_COOKIE, safeNext} from '@/lib/redirect';
import {RecoveryButton} from './recovery-button';

export const metadata = {title: 'Reset your password', robots: {index: false, follow: false}};

export default async function RecoverPassword() {
  const target = safeNext((await cookies()).get(NEXT_COOKIE)?.value);
  const next = target.startsWith('/set-password?')
    ? safeNext(new URLSearchParams(target.slice('/set-password?'.length)).get('next'))
    : '/dashboard';
  return <Shell title="Reset your password" kicker="Conference portal">
    <p>Continue to choose a new password for your conference account.</p>
    <RecoveryButton next={next} />
    <p><Link href={'/login?mode=recover&next=' + encodeURIComponent(next)}>Request a fresh reset link</Link></p>
  </Shell>;
}
