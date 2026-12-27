'use server';
import { redirect } from 'next/navigation';
import type { FormState } from './types.ts';
import { registerWithEmail, loginWithPassword, requestPasswordReset, resetPassword, createEmailToken, normalizeEmail, verifyEmail } from '@/lib/auth.ts';
import { sendEmail, emails } from '@/lib/email.ts';
import { env, emailConfigured } from '@/lib/env.ts';
import { hitRateLimit } from '@/lib/ratelimit.ts';
import { clientKey, startSession, endSession, safeNext } from '@/lib/session.ts';
import { afterAuthPath } from '@/lib/onboarding.ts';
import { getDb } from '@/lib/db.ts';
import { headers } from 'next/headers';
import { verifyTurnstile, recordSignupSignals, networkId } from '@/lib/antiabuse.ts';

async function ip(): Promise<string | null> {
  const h = await headers();
  return (h.get('x-forwarded-for') || '').split(',')[0].trim() || h.get('x-real-ip') || null;
}

const SLOW = 'Too many attempts. Wait a few minutes and try again.';
const NO_EMAIL = 'Email sign-up is not set up on this server yet. Continue with Google instead.';

export async function signupAction(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await hitRateLimit(await clientKey('signup'), 6, 3600)).allowed) return { error: SLOW };
  if (!emailConfigured()) return { error: NO_EMAIL };
  const human = await verifyTurnstile(fd.get('cf-turnstile-response'), await ip(), env());
  if (!human.ok) return { error: human.error };
  const r = await registerWithEmail({ name: fd.get('name'), email: fd.get('email'), password: fd.get('password') });
  if (!r.ok) return { error: r.error };
  const e = env();
  const email = normalizeEmail(fd.get('email'))!;
  if (r.kind === 'created') {
    // Flags for a human to look at, never a silent block.
    const addr = await ip();
    await recordSignupSignals(r.userId, email, addr ? networkId(addr) : null).catch(() => undefined);
  }
  const msg = r.kind === 'created' ? emails.verify(e, r.verifyToken, safeNext(fd.get('next'))) : emails.exists(e);
  const sent = await sendEmail(e, email, msg.subject, msg.text);
  if (!sent.ok) return { error: 'We could not send the confirmation email. Try again in a minute.' };
  redirect('/check-email');
}

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await hitRateLimit(await clientKey('login'), 10, 900)).allowed) return { error: SLOW };
  const r = await loginWithPassword(fd.get('email'), fd.get('password'));
  if (!r.ok) {
    if (r.error === 'unverified') {
      const email = normalizeEmail(fd.get('email'));
      const db = await getDb();
      const u = email ? await db.get<{ id: string }>('SELECT id FROM users WHERE email = ?', [email]) : undefined;
      if (u && email && (await hitRateLimit(`verify-resend:${u.id}`, 3, 3600)).allowed) {
        const m = emails.verify(env(), await createEmailToken(u.id, 'verify'));
        await sendEmail(env(), email, m.subject, m.text);
      }
      return { error: 'Confirm your email first. We just sent you a fresh link.' };
    }
    if (r.error === 'banned') return { error: 'This account has been suspended. Contact support if you think this is a mistake.' };
    return { error: 'That email and password do not match.' };
  }
  await startSession(r.userId);
  redirect(await afterAuthPath(r.userId, safeNext(fd.get('next'))));
}

export async function forgotAction(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await hitRateLimit(await clientKey('forgot'), 5, 3600)).allowed) return { error: SLOW };
  if (!emailConfigured()) return { error: 'Password reset email is not set up on this server yet.' };
  const human = await verifyTurnstile(fd.get('cf-turnstile-response'), await ip(), env());
  if (!human.ok) return { error: human.error };
  const r = await requestPasswordReset(fd.get('email'));
  if (r) {
    const db = await getDb();
    const u = await db.get<{ email: string }>('SELECT email FROM users WHERE id = ?', [r.userId]);
    const m = emails.reset(env(), r.token);
    if (u) await sendEmail(env(), u.email, m.subject, m.text);
  }
  // Same reply either way, so this form cannot be used to discover accounts.
  return { ok: 'If an account uses that email, a reset link is on its way. It expires in 1 hour.' };
}

export async function resetAction(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await hitRateLimit(await clientKey('reset'), 10, 3600)).allowed) return { error: SLOW };
  const r = await resetPassword(fd.get('token'), fd.get('password'));
  if (!r.ok) return { error: r.error };
  await startSession(r.userId);
  redirect('/dashboard?welcome=reset');
}

export async function logoutAction(): Promise<void> {
  await endSession();
  redirect('/');
}

export async function verifyAction(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await hitRateLimit(await clientKey('verify'), 20, 3600)).allowed) return { error: SLOW };
  const userId = await verifyEmail(fd.get('token'));
  if (!userId) return { error: 'This link has expired or was already used. Sign in and we will send a new one.' };
  await startSession(userId);
  redirect(await afterAuthPath(userId, safeNext(fd.get('next'))));
}
