import {Shell} from '@/components/Shell';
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
  return <Shell title={title} kicker={action === 'review' ? 'Peer review' : 'Conference portal'}>
    {action === 'review' && <p>Enter the email address authorised by the conference organisers. We will email you a sign-in link that takes you directly to your assigned abstracts.</p>}
    {error && <p className="message error" role="alert">{error === 'activation'
      ? 'Reviewer access could not be activated. Request a new link and try again.'
      : action === 'review' ? 'The sign-in link could not be verified. Request a new link and open it in this browser.'
      : 'The email link could not be verified. Request a new password setup link and open it in the same browser.'}</p>}
    {password === 'updated' && <p className="message success" role="status">Your password has been updated. Sign in with your new password.</p>}
    <LoginForm key={action} mode={action} next={action === 'review' ? '/dashboard/reviewer' : safeNext(next)} />
  </Shell>;
}
