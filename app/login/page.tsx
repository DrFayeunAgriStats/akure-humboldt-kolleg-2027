import {Shell} from '@/components/Shell';
import Link from 'next/link';
import {LoginForm} from './form';
import {safeNext} from '@/lib/redirect';

export const metadata = {
  title: 'Sign in',
  description: 'Secure email sign-in for FUTA Humboldt Kolleg, 2027 participants, reviewers and organisers.',
  alternates: {canonical: '/login'},
  robots: {index: false, follow: false}
};

export default async function Page({searchParams}: {searchParams: Promise<{error?: string; next?: string; mode?: string; password?: string}>}) {
  const {error, next, mode, password} = await searchParams;
  const action = mode === 'create' || mode === 'recover' || mode === 'review' ? mode : 'login';
  const title = {login: 'Sign in', create: 'Create a portal account', recover: 'Set or reset your password', review: 'Reviewer sign-in'}[action];
  const destination = action === 'review' ? '/dashboard/reviewer' : safeNext(next);
  return <Shell title={title} kicker={action === 'review' ? 'Peer review' : 'Conference portal'}>
    {action === 'login' && password !== 'updated' && <p><Link href="/login?mode=review">Reviewer sign-in</Link> for assigned abstracts.</p>}
    {action === 'review' && <p>Enter the email address authorised by the organisers to receive a link to your assigned abstracts. You can also set your own password below.</p>}
    {action === 'recover' && destination === '/dashboard/reviewer' && <p>Enter your authorised reviewer email address. Open the email and select <strong>Continue to choose password</strong> to set a password for the reviewer portal.</p>}
    {error && <p className="message error" role="alert">{error === 'activation'
      ? 'Reviewer access could not be activated. Request a new link and try again.'
      : action === 'review' ? 'The sign-in link could not be verified. Request a fresh link or choose Set or reset your reviewer password below.'
      : 'The email link could not be verified. Request a new password setup link and open it in the same browser.'}</p>}
    {password === 'updated' && <p className="message success" role="status">Your password has been updated. Sign in with your new password.</p>}
    <LoginForm key={action} mode={action} next={destination} />
  </Shell>;
}
