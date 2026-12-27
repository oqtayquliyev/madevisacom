// Transactional email through Resend's HTTP API. In local development only,
// AUTH_DEV_PRINT_EMAILS=true prints messages to the server console instead.
import type { AppEnv } from './env.ts';

export type SendResult = { ok: true } | { ok: false; reason: 'not_configured' | 'provider_error' };

export async function sendEmail(e: AppEnv, to: string, subject: string, text: string, fetchImpl: typeof fetch = fetch): Promise<SendResult> {
  if (e.email) {
    try {
      const res = await fetchImpl('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${e.email.apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: e.email.from, to: [to], subject, text }),
      });
      return res.ok ? { ok: true } : { ok: false, reason: 'provider_error' };
    } catch {
      return { ok: false, reason: 'provider_error' };
    }
  }
  if (e.devPrintEmails && !e.isProduction) {
    console.info(`[whoismoth dev email] to=${to} subject="${subject}"\n${text}\n`);
    return { ok: true };
  }
  return { ok: false, reason: 'not_configured' };
}

export const emails = {
  verify: (e: AppEnv, token: string, next = '/') => ({
    subject: 'Confirm your WHOISMOTH email',
    text: `Confirm your email to start using WHOISMOTH:\n\n${e.appUrl}/verify?token=${token}${next !== '/' ? `&next=${encodeURIComponent(next)}` : ''}\n\nThe link works once and expires in 48 hours. If you did not sign up, ignore this email.`,
  }),
  exists: (e: AppEnv) => ({
    subject: 'You already have a WHOISMOTH account',
    text: `Someone tried to sign up with this email, but it already has an account.\n\nSign in: ${e.appUrl}/login\nForgot your password? ${e.appUrl}/forgot\n\nIf this was not you, you can ignore this email.`,
  }),
  reset: (e: AppEnv, token: string) => ({
    subject: 'Reset your WHOISMOTH password',
    text: `Choose a new password:\n\n${e.appUrl}/reset?token=${token}\n\nThe link works once and expires in 1 hour. If you did not ask for this, ignore this email; your password stays the same.`,
  }),
};
