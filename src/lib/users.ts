// Profiles and account settings.
import { getDb } from './db.ts';
import { encryptSecret, randomId } from './crypto.ts';
import { payoutFingerprint } from './antiabuse.ts';
import { cleanName } from './auth.ts';
import { cleanUrl } from './tables.ts';
import { isRole, type RoleKey } from './roles.ts';

export interface Profile {
  id: string;
  email: string;
  name: string;
  handle: string;
  bio: string;
  skills: RoleKey[];
  portfolio_url: string | null;
  payout_method: string | null;
  /** Never the real details: "••••1234" when something is saved. The real value is encrypted at rest. */
  payout_details: string | null;
  payout_set: boolean;
  legal_name: string | null;
  country: string | null;
  identity_verified_at: string | null;
  match_alerts: number;
  totp_enabled: boolean;
  notify_email: number;
  created_at: string;
  has_password: boolean;
  has_google: boolean;
  /** '' until they choose after sign-up, then 'client' or 'pro'. */
  account_type: '' | 'client' | 'pro';
  headline: string;
  linkedin_url: string;
  years_experience: number | null;
  languages: string;
  rate_cents: number | null;
  hourly_rate_cents: number | null;
  specializations: string[];
  /** Human capability ids the professional declares (self-declared, shown as such). */
  human_skills: string[];
  avatar_id: string | null;
  pro_review: string;
  available: number;
  company: string;
  client_goal: string;
  is_test: number;
}

type Raw = Omit<Profile, 'skills' | 'specializations' | 'human_skills' | 'has_password' | 'has_google' | 'payout_set' | 'totp_enabled' | 'account_type'> & { account_type: string } & { skills: string; specializations: string | null; human_skills?: string | null; password_hash: string | null; banned_at: string | null; payout_last4: string | null; totp_enabled_at: string | null };

async function hydrate(r: Raw | undefined): Promise<Profile | null> {
  if (!r || r.banned_at) return null;
  const db = await getDb();
  const google = await db.get("SELECT 1 AS x FROM auth_accounts WHERE user_id = ? AND provider = 'google'", [r.id]);
  // Pick fields explicitly: SELECT * also returns secrets (password hash, 2FA seed, payout fingerprint) that must never leave this module.
  return {
    id: r.id,
    email: r.email,
    name: r.name,
    handle: r.handle,
    bio: r.bio,
    skills: r.skills.split(',').filter(isRole),
    portfolio_url: r.portfolio_url,
    payout_method: r.payout_method,
    payout_details: r.payout_last4 ? `••••${r.payout_last4}` : r.payout_details ? '••••' : null,
    payout_set: Boolean(r.payout_details),
    legal_name: r.legal_name ?? null,
    country: r.country ?? null,
    identity_verified_at: r.identity_verified_at ?? null,
    match_alerts: Number(r.match_alerts ?? 1),
    totp_enabled: Boolean(r.totp_enabled_at),
    notify_email: r.notify_email,
    created_at: r.created_at,
    has_password: Boolean(r.password_hash),
    has_google: Boolean(google),
    account_type: r.account_type === 'client' || r.account_type === 'pro' ? r.account_type : '',
    headline: r.headline ?? '',
    linkedin_url: r.linkedin_url ?? '',
    years_experience: r.years_experience ?? null,
    languages: r.languages ?? '',
    rate_cents: r.rate_cents ?? null,
    hourly_rate_cents: r.hourly_rate_cents ?? null,
    specializations: (r.specializations ?? '').split('\n').filter(Boolean),
    human_skills: (r.human_skills ?? '').split('\n').filter(Boolean),
    avatar_id: r.avatar_id ?? null,
    pro_review: r.pro_review ?? 'approved',
    available: Number(r.available ?? 1),
    company: r.company ?? '',
    client_goal: r.client_goal ?? '',
    is_test: Number(r.is_test ?? 0),
  };
}

export async function getProfile(userId: string): Promise<Profile | null> {
  const db = await getDb();
  return hydrate(await db.get<Raw>('SELECT * FROM users WHERE id = ?', [userId]));
}

export async function getProfileByHandle(handle: string): Promise<Profile | null> {
  if (typeof handle !== 'string' || !/^[a-z0-9]{2,24}$/.test(handle)) return null;
  const db = await getDb();
  return hydrate(await db.get<Raw>('SELECT * FROM users WHERE handle = ?', [handle]));
}

export interface ProfileInput {
  name: unknown;
  handle: unknown;
  bio: unknown;
  skills: unknown[];
  portfolioUrl: unknown;
  payoutMethod: unknown;
  payoutDetails: unknown;
  notifyEmail: unknown;
  legalName?: unknown;
  country?: unknown;
  matchAlerts?: unknown;
}

export async function updateProfile(userId: string, input: ProfileInput): Promise<{ ok: true } | { ok: false; error: string }> {
  const name = cleanName(input.name);
  if (!name) return { ok: false, error: 'Enter your name (up to 60 characters).' };
  const handle = typeof input.handle === 'string' ? input.handle.trim().toLowerCase() : '';
  if (!/^[a-z0-9]{2,24}$/.test(handle)) return { ok: false, error: 'Handles use 2–24 lowercase letters or numbers.' };
  const bio = typeof input.bio === 'string' ? input.bio.trim().slice(0, 280) : '';
  const skills = [...new Set(input.skills.filter(isRole))].slice(0, 8);
  const portfolioRaw = typeof input.portfolioUrl === 'string' ? input.portfolioUrl.trim() : '';
  const portfolio = portfolioRaw ? cleanUrl(portfolioRaw) : null;
  if (portfolioRaw && !portfolio) return { ok: false, error: 'The portfolio link is not a valid URL.' };
  const methods = ['', 'paypal', 'wise', 'bank', 'other'];
  const payoutMethod = typeof input.payoutMethod === 'string' && methods.includes(input.payoutMethod) ? input.payoutMethod || null : null;
  const rawDetails = typeof input.payoutDetails === 'string' ? input.payoutDetails.trim().slice(0, 800) : '';
  // The form shows "••••1234" for saved details. Leaving that untouched keeps what is stored.
  const keepDetails = rawDetails.startsWith('••••');
  const legalName = typeof input.legalName === 'string' ? input.legalName.trim().slice(0, 100) || null : null;
  const country = typeof input.country === 'string' && /^[A-Za-z]{2}$/.test(input.country.trim()) ? input.country.trim().toUpperCase() : null;
  if (typeof input.country === 'string' && input.country.trim() && !country) return { ok: false, error: 'Use the two-letter country code of your payout country (for example US, GB, DE).' };
  const db = await getDb();
  const clash = await db.get('SELECT 1 AS x FROM users WHERE handle = ? AND id <> ?', [handle, userId]);
  if (clash) return { ok: false, error: 'That handle is taken.' };
  await db.run(
    'UPDATE users SET name = ?, handle = ?, bio = ?, skills = ?, portfolio_url = ?, payout_method = ?, notify_email = ?, match_alerts = ?, legal_name = ?, country = ? WHERE id = ?',
    [name, handle, bio, skills.join(','), portfolio, payoutMethod, input.notifyEmail ? 1 : 0, input.matchAlerts === undefined || input.matchAlerts ? 1 : 0, legalName, country, userId],
  );
  if (!keepDetails) {
    if (!rawDetails) await db.run('UPDATE users SET payout_details = NULL, payout_last4 = NULL, payout_hash = NULL WHERE id = ?', [userId]);
    else {
      const fp = payoutFingerprint(rawDetails);
      await db.run('UPDATE users SET payout_details = ?, payout_last4 = ?, payout_hash = ? WHERE id = ?', [encryptSecret(rawDetails), rawDetails.slice(-4), fp, userId]);
      if (fp) {
        const twins = await db.all<{ id: string }>('SELECT id FROM users WHERE payout_hash = ? AND id <> ?', [fp, userId]);
        for (const t of twins) {
          const [a, b] = t.id < userId ? [t.id, userId] : [userId, t.id];
          await db.run("INSERT INTO account_links (id, user_a, user_b, kind, created_at) VALUES (?, ?, ?, 'payout', ?) ON CONFLICT (user_a, user_b, kind) DO NOTHING", [randomId(), a, b, new Date().toISOString()]);
        }
      }
    }
  }
  return { ok: true };
}

/** Seats a user holds, newest first, with product info. */
export async function seatsOf(userId: string) {
  const db = await getDb();
  return db.all<{ id: string; role: RoleKey; status: string; reward_cents: number; hold_expires_at: string | null; is_top: number; claimed_at: string | null; decided_at: string | null; product_name: string; product_slug: string; product_status: string; funded_at: string | null }>(
    `SELECT s.id, s.role, s.status, s.reward_cents, s.hold_expires_at, s.is_top, s.claimed_at, s.decided_at,
       p.name AS product_name, p.slug AS product_slug, p.status AS product_status, p.funded_at
     FROM seats s JOIN products p ON p.id = s.product_id WHERE s.judge_id = ? ORDER BY s.claimed_at DESC LIMIT 200`,
    [userId],
  );
}
