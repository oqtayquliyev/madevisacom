// Accounts and sessions. Exactly two ways in:
//   1. Continue with Google (OAuth 2.0 / OpenID Connect, authorization code + PKCE)
//   2. Email + password, with email verification and password reset.
// Both land in the same `users` table. A Google sign-in whose verified email
// matches an existing account links to it instead of creating a duplicate.
//
// Only SHA-256 hashes of session ids and email tokens are stored. Passwords are
// hashed with scrypt and a per-user salt.
import crypto from 'node:crypto';
import { mirrorUser } from './supabaseMirror.ts';
import { getDb, nowIso, type Db } from './db.ts';
import { randomId, sha256, safeEqual } from './crypto.ts';
import type { AppEnv } from './env.ts';

export const SESSION_TTL_MS = 30 * 24 * 60 * 60_000;
export const VERIFY_TTL_MS = 48 * 60 * 60_000;
export const RESET_TTL_MS = 60 * 60_000;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{30,64}$/;
const EMAIL_PATTERN = /^[^\s@<>()[\]\\,;:"]{1,64}@[a-z0-9.-]{1,253}\.[a-z]{2,24}$/;

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  handle: string;
  /** Profile photo upload id, shown at /api/uploads/<id>. */
  avatar_id?: string | null;
}

// ---------- validation ----------

export function normalizeEmail(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const e = input.trim().toLowerCase();
  if (e.length > 254 || !EMAIL_PATTERN.test(e)) return null;
  return e;
}

export function passwordProblem(pw: unknown): string | null {
  if (typeof pw !== 'string') return 'Enter a password.';
  if (pw.length < 10) return 'Use at least 10 characters.';
  if (pw.length > 200) return 'Use 200 characters or fewer.';
  return null;
}

export function cleanName(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const n = input.replace(/\s+/g, ' ').trim();
  if (n.length < 1 || n.length > 60) return null;
  return n;
}

// ---------- passwords ----------

const SCRYPT = { N: 16384, r: 8, p: 1, len: 64 };

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, SCRYPT.len, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString('base64url')}$${hash.toString('base64url')}`;
}

export function verifyPassword(password: string, stored: string | null | undefined): boolean {
  const parts = (stored || '').split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') {
    // Burn comparable time so a missing account is not distinguishable by timing.
    crypto.scryptSync(password, 'whoismoth-dummy-salt', SCRYPT.len, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
    return false;
  }
  const [, N, r, p, salt, hash] = parts;
  const expected = Buffer.from(hash, 'base64url');
  const actual = crypto.scryptSync(password, Buffer.from(salt, 'base64url'), expected.length, { N: Number(N), r: Number(r), p: Number(p) });
  return crypto.timingSafeEqual(expected, actual);
}

// ---------- users ----------

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 18);
}

async function uniqueHandle(db: Db, seed: string): Promise<string> {
  const base = slugify(seed) || 'moth';
  for (let i = 0; i < 6; i++) {
    const candidate = i === 0 ? base : `${base}${crypto.randomInt(10, 9999)}`;
    const taken = await db.get('SELECT 1 AS x FROM users WHERE handle = ?', [candidate]);
    if (!taken) return candidate;
  }
  return `${base}${randomId(4).toLowerCase().replace(/[^a-z0-9]/g, '')}`;
}

async function insertUser(db: Db, u: { email: string; name: string; passwordHash: string | null; verified: boolean }, now: Date): Promise<string> {
  const id = randomId();
  const handle = await uniqueHandle(db, u.name || u.email.split('@')[0]);
  await db.run(
    'INSERT INTO users (id, email, email_verified_at, password_hash, name, handle, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [id, u.email, u.verified ? nowIso(now) : null, u.passwordHash, u.name, handle, nowIso(now)],
  );
  await mirrorUser({ id, email: u.email, name: u.name, verified: u.verified });
  // Admin alert after the sign-up itself; capped so a slow email can't hold up the person signing up.
  const { notifyAdmins, capped } = await import('./notify.ts');
  await capped(notifyAdmins(`New user: ${u.name || handle} (@${handle}, ${u.email}) signed up${u.passwordHash ? ' with email' : ' with Google'}.`, `/admin/users/${id}`, 'new user signed up'));
  return id;
}

// ---------- email tokens ----------

export async function createEmailToken(userId: string, purpose: 'verify' | 'reset', now = new Date(), db?: Db): Promise<string> {
  const token = randomId(32);
  const d = db ?? (await getDb());
  const ttl = purpose === 'verify' ? VERIFY_TTL_MS : RESET_TTL_MS;
  await d.run('INSERT INTO email_tokens (token_hash, user_id, purpose, created_at, expires_at) VALUES (?, ?, ?, ?, ?)', [
    sha256(token),
    userId,
    purpose,
    nowIso(now),
    nowIso(new Date(now.getTime() + ttl)),
  ]);
  return token;
}

async function consumeEmailToken(db: Db, token: unknown, purpose: 'verify' | 'reset', now: Date): Promise<string | null> {
  if (typeof token !== 'string' || !TOKEN_PATTERN.test(token)) return null;
  const row = await db.get<{ user_id: string }>(
    'UPDATE email_tokens SET used_at = ? WHERE token_hash = ? AND purpose = ? AND used_at IS NULL AND expires_at > ? RETURNING user_id',
    [nowIso(now), sha256(token), purpose, nowIso(now)],
  );
  return row?.user_id ?? null;
}

// ---------- email + password ----------

export type RegisterResult =
  | { ok: true; kind: 'created'; userId: string; verifyToken: string }
  | { ok: true; kind: 'exists'; userId: string }
  | { ok: false; error: string };

/**
 * Creates an unverified account and returns a verification token to email.
 * If the email is already registered we do not reveal it on screen; the caller
 * emails the owner a "you already have an account" notice instead.
 */
export async function registerWithEmail(input: { name: unknown; email: unknown; password: unknown }, now = new Date()): Promise<RegisterResult> {
  const name = cleanName(input.name);
  if (!name) return { ok: false, error: 'Enter your name (up to 60 characters).' };
  const email = normalizeEmail(input.email);
  if (!email) return { ok: false, error: 'Enter a valid email address.' };
  const pwProblem = passwordProblem(input.password);
  if (pwProblem) return { ok: false, error: pwProblem };
  const passwordHash = hashPassword(input.password as string);
  return (await getDb()).tx(async (db) => {
    const existing = await db.get<{ id: string }>('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) return { ok: true as const, kind: 'exists' as const, userId: existing.id };
    const userId = await insertUser(db, { email, name, passwordHash, verified: false }, now);
    const verifyToken = await createEmailToken(userId, 'verify', now, db);
    return { ok: true as const, kind: 'created' as const, userId, verifyToken };
  });
}

export async function verifyEmail(token: unknown, now = new Date()): Promise<string | null> {
  return (await getDb()).tx(async (db) => {
    const userId = await consumeEmailToken(db, token, 'verify', now);
    if (!userId) return null;
    await db.run('UPDATE users SET email_verified_at = COALESCE(email_verified_at, ?) WHERE id = ?', [nowIso(now), userId]);
    return userId;
  });
}

export type LoginResult = { ok: true; userId: string } | { ok: false; error: 'invalid' | 'unverified' | 'banned' };

export async function loginWithPassword(emailInput: unknown, password: unknown): Promise<LoginResult> {
  const email = normalizeEmail(emailInput);
  const pw = typeof password === 'string' ? password.slice(0, 200) : '';
  const db = await getDb();
  const user = email
    ? await db.get<{ id: string; password_hash: string | null; email_verified_at: string | null; banned_at: string | null }>(
        'SELECT id, password_hash, email_verified_at, banned_at FROM users WHERE email = ?',
        [email],
      )
    : undefined;
  const good = verifyPassword(pw, user?.password_hash);
  if (!user || !good) return { ok: false, error: 'invalid' };
  if (user.banned_at) return { ok: false, error: 'banned' };
  if (!user.email_verified_at) return { ok: false, error: 'unverified' };
  return { ok: true, userId: user.id };
}

/** Returns a reset token for an existing account, or null (caller replies identically either way). */
export async function requestPasswordReset(emailInput: unknown, now = new Date()): Promise<{ userId: string; token: string } | null> {
  const email = normalizeEmail(emailInput);
  if (!email) return null;
  const db = await getDb();
  const user = await db.get<{ id: string }>('SELECT id FROM users WHERE email = ? AND banned_at IS NULL', [email]);
  if (!user) return null;
  return { userId: user.id, token: await createEmailToken(user.id, 'reset', now) };
}

export async function resetPassword(token: unknown, password: unknown, now = new Date()): Promise<{ ok: true; userId: string } | { ok: false; error: string }> {
  const problem = passwordProblem(password);
  if (problem) return { ok: false, error: problem };
  const hash = hashPassword(password as string);
  return (await getDb()).tx(async (db) => {
    const userId = await consumeEmailToken(db, token, 'reset', now);
    if (!userId) return { ok: false as const, error: 'This reset link has expired or was already used. Request a new one.' };
    // Opening the emailed link proves inbox control, so the email counts as verified.
    await db.run('UPDATE users SET password_hash = ?, email_verified_at = COALESCE(email_verified_at, ?) WHERE id = ?', [hash, nowIso(now), userId]);
    await db.run('DELETE FROM sessions WHERE user_id = ?', [userId]);
    return { ok: true as const, userId };
  });
}

export async function changePassword(userId: string, current: unknown, next: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  const problem = passwordProblem(next);
  if (problem) return { ok: false, error: problem };
  const db = await getDb();
  const row = await db.get<{ password_hash: string | null }>('SELECT password_hash FROM users WHERE id = ?', [userId]);
  // Google-only accounts may set a first password without a current one.
  if (row?.password_hash && !verifyPassword(typeof current === 'string' ? current : '', row.password_hash)) {
    return { ok: false, error: 'Your current password is not correct.' };
  }
  await db.run('UPDATE users SET password_hash = ? WHERE id = ?', [hashPassword(next as string), userId]);
  return { ok: true };
}

// ---------- sessions ----------

export async function createSession(userId: string, now = new Date()): Promise<string> {
  const token = randomId(32);
  const db = await getDb();
  await db.run('INSERT INTO sessions (id_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)', [
    sha256(token),
    userId,
    nowIso(now),
    nowIso(new Date(now.getTime() + SESSION_TTL_MS)),
  ]);
  return token;
}

export async function getSessionUser(token: string | null | undefined, now = new Date()): Promise<SessionUser | null> {
  if (!token || !TOKEN_PATTERN.test(token)) return null;
  const db = await getDb();
  const row = await db.get<SessionUser>(
    `SELECT u.id, u.email, u.name, u.handle, u.avatar_id FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.id_hash = ? AND s.expires_at > ? AND u.email_verified_at IS NOT NULL AND u.banned_at IS NULL`,
    [sha256(token), nowIso(now)],
  );
  return row ?? null;
}

export async function destroySession(token: string | null | undefined): Promise<void> {
  if (!token) return;
  const db = await getDb();
  await db.run('DELETE FROM sessions WHERE id_hash = ?', [sha256(token)]);
}

// ---------- Google ----------

const GOOGLE_AUTH = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN = 'https://oauth2.googleapis.com/token';

export function pkcePair(): { verifier: string; challenge: string } {
  const verifier = randomId(48);
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
  return { verifier, challenge };
}

export function googleAuthUrl(e: AppEnv, state: string, challenge: string): string {
  if (!e.google) throw new Error('Google sign-in is not configured');
  const u = new URL(GOOGLE_AUTH);
  u.searchParams.set('client_id', e.google.clientId);
  u.searchParams.set('redirect_uri', `${e.appUrl}/api/auth/google/callback`);
  u.searchParams.set('response_type', 'code');
  u.searchParams.set('scope', 'openid email profile');
  u.searchParams.set('state', state);
  u.searchParams.set('code_challenge', challenge);
  u.searchParams.set('code_challenge_method', 'S256');
  u.searchParams.set('prompt', 'select_account');
  return u.toString();
}

export interface GoogleProfile {
  sub: string;
  email: string;
  emailVerified: boolean;
  name: string;
}

/**
 * Exchanges the authorization code. The ID token comes straight from Google's
 * token endpoint over TLS (authenticated with our client secret), so per OpenID
 * Connect Core §3.1.3.7 its claims can be validated without a signature check.
 */
export async function exchangeGoogleCode(e: AppEnv, code: string, verifier: string, fetchImpl: typeof fetch = fetch, now = Date.now()): Promise<GoogleProfile | null> {
  if (!e.google) return null;
  let res: Response;
  try {
    res = await fetchImpl(GOOGLE_TOKEN, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: e.google.clientId,
        client_secret: e.google.clientSecret,
        redirect_uri: `${e.appUrl}/api/auth/google/callback`,
        grant_type: 'authorization_code',
        code_verifier: verifier,
      }).toString(),
    });
  } catch {
    return null;
  }
  if (!res.ok) return null;
  const body = (await res.json().catch(() => null)) as { id_token?: string } | null;
  const parts = body?.id_token?.split('.') ?? [];
  if (parts.length !== 3) return null;
  let claims: Record<string, unknown>;
  try {
    claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  const issOk = claims.iss === 'https://accounts.google.com' || claims.iss === 'accounts.google.com';
  const audOk = claims.aud === e.google.clientId;
  const expOk = typeof claims.exp === 'number' && claims.exp * 1000 > now;
  const email = normalizeEmail(claims.email);
  if (!issOk || !audOk || !expOk || typeof claims.sub !== 'string' || !email) return null;
  return {
    sub: claims.sub,
    email,
    emailVerified: claims.email_verified === true || claims.email_verified === 'true',
    name: cleanName(claims.name) ?? email.split('@')[0],
  };
}

export type GoogleSignIn = { ok: true; userId: string; created: boolean } | { ok: false; error: 'unverified_email' | 'banned' };

export async function signInWithGoogle(p: GoogleProfile, now = new Date()): Promise<GoogleSignIn> {
  return signInWithProvider('google', p, now);
}

export async function signInWithProvider(provider: 'google', p: GoogleProfile, now = new Date()): Promise<GoogleSignIn> {
  return (await getDb()).tx(async (db) => {
    const linked = await db.get<{ user_id: string }>("SELECT user_id FROM auth_accounts WHERE provider = ? AND provider_account_id = ?", [provider, p.sub]);
    let userId = linked?.user_id;
    let created = false;
    if (!userId) {
      // Only link by email when Google says the address is verified; otherwise a
      // Google account claiming someone else's email could take over their account.
      if (!p.emailVerified) return { ok: false as const, error: 'unverified_email' as const };
      const byEmail = await db.get<{ id: string }>('SELECT id FROM users WHERE email = ?', [p.email]);
      if (byEmail) {
        userId = byEmail.id;
        await db.run('UPDATE users SET email_verified_at = COALESCE(email_verified_at, ?) WHERE id = ?', [nowIso(now), userId]);
      } else {
        userId = await insertUser(db, { email: p.email, name: p.name, passwordHash: null, verified: true }, now);
        created = true;
      }
      await db.run("INSERT INTO auth_accounts (id, user_id, provider, provider_account_id, created_at) VALUES (?, ?, ?, ?, ?)", [
        randomId(),
        userId,
        provider,
        p.sub,
        nowIso(now),
      ]);
    }
    const banned = await db.get('SELECT 1 AS x FROM users WHERE id = ? AND banned_at IS NOT NULL', [userId]);
    if (banned) return { ok: false as const, error: 'banned' as const };
    return { ok: true as const, userId, created };
  });
}

export function sameState(a: string | null | undefined, b: string | null | undefined): boolean {
  return Boolean(a && b && safeEqual(a, b));
}
