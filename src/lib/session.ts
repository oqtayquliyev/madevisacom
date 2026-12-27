// Request-scoped auth helpers for pages, server actions and route handlers.
import 'server-only';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { createSession, destroySession, getSessionUser, SESSION_TTL_MS, type SessionUser } from './auth.ts';
import { env, isAdminEmail } from './env.ts';
import { keyedHash } from './crypto.ts';

const isProd = process.env.NODE_ENV === 'production';
export const SESSION_COOKIE = isProd ? '__Host-wm_session' : 'wm_session';

export async function currentUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  return getSessionUser(jar.get(SESSION_COOKIE)?.value);
}

export async function requireUser(next = '/'): Promise<SessionUser> {
  const u = await currentUser();
  if (!u) redirect(`/login?next=${encodeURIComponent(next)}`);
  return u;
}

export async function requireAdmin(): Promise<SessionUser> {
  const u = await requireUser('/admin');
  if (!isAdminEmail(u.email)) redirect('/');
  return u;
}

export async function isAdmin(u: SessionUser | null): Promise<boolean> {
  return Boolean(u && isAdminEmail(u.email));
}

async function isHttpsRequest(): Promise<boolean> {
  try {
    const h = await headers();
    const proto = (h.get('x-forwarded-proto') || '').split(',')[0].trim();
    if (proto) return proto === 'https';
  } catch {
    // ignore outside request headers
  }
  return isProd && !String(process.env.APP_URL || '').startsWith('http://');
}

export async function startSession(userId: string): Promise<void> {
  const token = await createSession(userId);
  const jar = await cookies();
  const secure = await isHttpsRequest();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax',
    partitioned: secure ? true : undefined,
    path: '/',
    maxAge: SESSION_TTL_MS / 1000,
  });
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  await destroySession(jar.get(SESSION_COOKIE)?.value);
  jar.delete(SESSION_COOKIE);
}

/** Rate-limit key for the caller: a keyed hash of the first X-Forwarded-For hop, never the raw IP. */
export async function clientKey(scope: string): Promise<string> {
  const h = await headers();
  const ip = (h.get('x-forwarded-for') || '').split(',')[0].trim() || h.get('x-real-ip') || 'unknown';
  return `${scope}:${keyedHash(ip).slice(0, 32)}`;
}

/** Only same-site relative paths are allowed as post-login destinations. */
export function safeNext(next: unknown): string {
  return typeof next === 'string' && /^\/(?!\/)[\w\-/?=&#.%]*$/.test(next) ? next : '/';
}

export { env };
