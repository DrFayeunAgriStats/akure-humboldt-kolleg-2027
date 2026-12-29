'use client';

import {useState} from 'react';
import {createBrowserClient} from '@supabase/ssr';
import {SUPABASE_PUBLIC_URL, SUPABASE_PUBLIC_KEY} from '@/lib/supabase/public-config';
import {NEXT_COOKIE} from '@/lib/redirect';

export function RecoveryButton({next}: {next: string}) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function continueRecovery() {
    const tokenHash = new URLSearchParams(window.location.hash.slice(1)).get('token_hash');
    if (!tokenHash) {
      setError('Open the link in your password reset email, or request a fresh link below.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const {auth} = createBrowserClient(SUPABASE_PUBLIC_URL, SUPABASE_PUBLIC_KEY);
      const result = await auth.verifyOtp({type: 'recovery', token_hash: tokenHash});
      if (result.error || !result.data.session) {
        setError('This password reset link is invalid or has expired. Request a fresh link below.');
        return;
      }
      document.cookie = NEXT_COOKIE + '=; path=/; max-age=0; samesite=lax';
      window.location.replace('/set-password?next=' + encodeURIComponent(next));
    } catch {
      setError('Unable to reach the sign-in service. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  return <div aria-busy={busy}>
    <button type="button" className="app-button" disabled={busy} onClick={continueRecovery}>
      {busy ? 'Verifying…' : 'Continue to choose password'}
    </button>
    {error && <p className="message error" role="alert">{error}</p>}
  </div>;
}
