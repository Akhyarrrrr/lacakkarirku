'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { authClient } from '@/lib/auth-client';
import { dashboardReturn } from '@/lib/dashboard-return';

type Mode = 'sign-in' | 'sign-up' | 'forgot' | 'reset';

const TITLES: Record<Mode, string> = { 'sign-in': 'Sign in', 'sign-up': 'Create your account', forgot: 'Reset your password', reset: 'Choose a new password' };
const BUTTONS: Record<Mode, string> = { 'sign-in': 'Sign in', 'sign-up': 'Create account', forgot: 'Send reset link', reset: 'Save password' };

export default function AuthForm({ mode }: Readonly<{ mode: Mode }>) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    mode === 'sign-in' && searchParams.get('demo') === 'off' ? { ok: false, text: 'The demo is not available right now.' } : null,
  );

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage(null);
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email') || '').trim();
    const password = String(data.get('password') || '');
    const name = String(data.get('name') || '').trim();
    try {
      if (mode === 'sign-in') {
        const next = dashboardReturn(searchParams.get('next'));
        const r = await authClient.signIn.email({ email, password, callbackURL: next });
        if (r.error) throw new Error(r.error.status === 403 ? 'Verify your email first: check your inbox for the link.' : 'That email and password do not match.');
        router.push(next);
        router.refresh();
        return;
      }
      if (mode === 'sign-up') {
        const r = await authClient.signUp.email({ name, email, password, callbackURL: '/dashboard' });
        if (r.error) throw new Error(r.error.message || 'Could not create the account.');
        setMessage({ ok: true, text: 'Account created. Open the link in your email to verify it, then sign in.' });
      } else if (mode === 'forgot') {
        const r = await authClient.requestPasswordReset({ email, redirectTo: '/reset-password' });
        if (r.error) throw new Error(r.error.message || 'Could not send the link.');
        setMessage({ ok: true, text: 'If that email has an account, a reset link is on its way.' });
      } else {
        const r = await authClient.resetPassword({ newPassword: password, token: searchParams.get('token') || '' });
        if (r.error) throw new Error(r.error.message || 'The link has expired. Ask for a new one.');
        setMessage({ ok: true, text: 'Password saved. You can sign in now.' });
      }
    } catch (error) {
      setMessage({ ok: false, text: error instanceof Error ? error.message : 'Something went wrong. Try again.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-sm">
      <Link href="/" className="head text-xl"><span className="mark mark-sky">LacakKarirku</span></Link>
      <form onSubmit={submit} className="box mt-8 flex flex-col gap-4 p-6" aria-labelledby="auth-title">
        <h1 id="auth-title" className="head text-[length:var(--text-2xl)]"><span className="mark">{TITLES[mode]}</span></h1>
        {mode === 'sign-up' && (
          <label className="block">
            <span className="label">Name</span>
            <input name="name" required autoComplete="name" className="field" />
          </label>
        )}
        {mode !== 'reset' && (
          <label className="block">
            <span className="label">Email</span>
            <input name="email" type="email" required autoComplete="email" inputMode="email" className="field" />
          </label>
        )}
        {mode !== 'forgot' && (
          <label className="block">
            <span className="label">{mode === 'sign-in' ? 'Password' : 'New password'}</span>
            <input name="password" type="password" minLength={8} maxLength={128} required autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'} className="field" />
          </label>
        )}
        <button disabled={loading} className="btn btn-pen btn-lg mt-2">{loading ? 'One moment…' : BUTTONS[mode]}</button>
        <p role="status" aria-live="polite" className={`min-h-5 text-sm ${message?.ok === false ? 'font-semibold text-notice' : 'text-ink-soft'}`}>{message?.text}</p>
      </form>
      <div className="mt-4 flex flex-wrap justify-between gap-3 px-1 text-sm font-semibold">
        {mode === 'sign-in' ? <Link className="underline" href="/forgot-password">Forgot password?</Link> : <Link className="underline" href="/sign-in">Back to sign in</Link>}
        {mode === 'sign-in' && searchParams.get('demo') !== 'off' && <Link className="underline" href="/">Try the demo instead</Link>}
      </div>
    </div>
  );
}
