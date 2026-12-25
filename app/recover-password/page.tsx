import Link from 'next/link';
import {Shell} from '@/components/Shell';
import {RecoveryButton} from './recovery-button';

export const metadata = {title: 'Reset your password', robots: {index: false, follow: false}};

export default function RecoverPassword() {
  return <Shell title="Reset your password" kicker="Conference portal">
    <p>Continue to choose a new password for your conference account.</p>
    <RecoveryButton />
    <p><Link href="/login?mode=recover">Request a fresh reset link</Link></p>
  </Shell>;
}
