// Starts "Continue with Google": state + PKCE verifier live in a short-lived HttpOnly cookie.
import { NextResponse } from 'next/server';
import { env } from '@/lib/env.ts';
import { googleAuthUrl, pkcePair } from '@/lib/auth.ts';
import { randomId } from '@/lib/crypto.ts';
import { safeNext } from '@/lib/session.ts';

export const runtime = 'nodejs';
const isProd = process.env.NODE_ENV === 'production';
const OAUTH_COOKIE = isProd ? '__Host-wm_oauth' : 'wm_oauth';

export async function GET(req: Request) {
  const e = env();
  if (!e.google) return NextResponse.redirect(new URL('/login?error=google_off', e.appUrl));
  const next = safeNext(new URL(req.url).searchParams.get('next'));
  const state = randomId(24);
  const { verifier, challenge } = pkcePair();
  const res = NextResponse.redirect(googleAuthUrl(e, state, challenge));
  res.cookies.set(OAUTH_COOKIE, JSON.stringify({ state, verifier, next }), { httpOnly: true, secure: isProd, sameSite: 'lax', path: '/', maxAge: 600 });
  return res;
}
