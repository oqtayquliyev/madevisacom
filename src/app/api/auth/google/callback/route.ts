import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { env } from '@/lib/env.ts';
import { exchangeGoogleCode, signInWithGoogle, sameState } from '@/lib/auth.ts';
import { startSession, clientKey } from '@/lib/session.ts';
import { hitRateLimit } from '@/lib/ratelimit.ts';
import { audit } from '@/lib/audit.ts';
import { afterAuthPath } from '@/lib/onboarding.ts';

export const runtime = 'nodejs';
const OAUTH_COOKIE = process.env.NODE_ENV === 'production' ? '__Host-wm_oauth' : 'wm_oauth';

export async function GET(req: Request) {
  const e = env();
  const url = new URL(req.url);
  const fail = (code: string) => NextResponse.redirect(new URL(`/login?error=${code}`, e.appUrl));
  if (!(await hitRateLimit(await clientKey('google'), 20, 600)).allowed) return fail('slow');
  const jar = await cookies();
  let saved: { state?: string; verifier?: string; next?: string } = {};
  try {
    saved = JSON.parse(jar.get(OAUTH_COOKIE)?.value ?? '{}');
  } catch {
    saved = {};
  }
  jar.delete(OAUTH_COOKIE);
  const code = url.searchParams.get('code');
  if (!code || !saved.verifier || !sameState(url.searchParams.get('state'), saved.state)) return fail('google_state');
  const profile = await exchangeGoogleCode(e, code, saved.verifier);
  if (!profile) return fail('google_failed');
  const r = await signInWithGoogle(profile);
  if (!r.ok) return fail(r.error === 'banned' ? 'banned' : 'google_unverified');
  if (r.created) await audit('user.created', r.userId, { provider: 'google' });
  await startSession(r.userId);
  return NextResponse.redirect(new URL(await afterAuthPath(r.userId, saved.next || '/'), e.appUrl));
}
