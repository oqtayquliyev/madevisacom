import { markProForReview } from './review.ts';
import { env } from './env.ts';
// Professionals and clients, Upwork style:
//   * Professionals have a public profile (LinkedIn required, headline, experience, roles, track record) and are
//     listed in the directory at /pros.
//   * Clients stay private. Professionals see a short client card on a table (country, payment verified,
//     tables posted, money spent), never a profile page.
// Sign-up asks one or two questions; the rest is asked only when it is needed (taking a seat, posting a table).
import { getDb, nowIso } from './db.ts';
import { isRole, lensFor, ROLES, GOALS, type RoleKey } from './roles.ts';
import { COUNTRIES } from './countries.ts';
import type { Profile } from './users.ts';
import { validSkills } from './human/store.ts';
import { MAX_PROFILE_SKILLS } from './human/skills.ts';

export const MAX_PRO_ROLES = 8;
export const LANGUAGES = [
  'English', 'Spanish', 'French', 'German', 'Portuguese', 'Italian', 'Dutch', 'Turkish', 'Azerbaijani', 'Russian', 'Ukrainian', 'Polish', 'Arabic', 'Hindi', 'Urdu', 'Bengali',
  'Chinese', 'Japanese', 'Korean', 'Indonesian', 'Swedish', 'Norwegian', 'Danish', 'Finnish', 'Greek', 'Czech', 'Slovak', 'Hungarian', 'Romanian', 'Bulgarian', 'Serbian', 'Croatian',
  'Bosnian', 'Slovenian', 'Albanian', 'Macedonian', 'Lithuanian', 'Latvian', 'Estonian', 'Georgian', 'Armenian', 'Kazakh', 'Uzbek', 'Kyrgyz', 'Turkmen', 'Tajik', 'Persian', 'Pashto',
  'Kurdish', 'Hebrew', 'Amharic', 'Swahili', 'Hausa', 'Yoruba', 'Igbo', 'Zulu', 'Afrikaans', 'Somali', 'Punjabi', 'Gujarati', 'Marathi', 'Tamil', 'Telugu', 'Kannada', 'Malayalam',
  'Sinhala', 'Nepali', 'Thai', 'Vietnamese', 'Malay', 'Filipino', 'Burmese', 'Khmer', 'Lao', 'Mongolian', 'Catalan', 'Basque', 'Galician', 'Irish', 'Welsh', 'Icelandic', 'Maltese',
  'Belarusian', 'Haitian Creole', 'Sign language (ASL)', 'Sign language (BSL)',
] as const;

/** A language picked from the list or typed by the person ("Add your own"). */
export function cleanLanguage(v: unknown): string | null {
  const t = String(v ?? '').replace(/\s+/g, ' ').trim();
  if (t.length < 2 || t.length > 30 || !/^[\p{L}][\p{L} ()'-]*$/u.test(t)) return null;
  return (LANGUAGES as readonly string[]).find((l) => l.toLowerCase() === t.toLowerCase()) ?? t;
}

/** A LinkedIn profile link (linkedin.com/in/<name>), normalised. */
export function cleanLinkedIn(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  let s = v.trim();
  if (!s) return null;
  if (/^[a-z0-9-]{3,100}$/i.test(s)) s = `https://www.linkedin.com/in/${s}`;
  if (!/^https?:\/\//i.test(s)) s = `https://${s}`;
  try {
    const u = new URL(s);
    if (!/(^|\.)linkedin\.com$/i.test(u.hostname)) return null;
    const m = u.pathname.match(/^\/in\/([A-Za-z0-9\-_%]{3,100})\/?$/);
    if (!m) return null;
    return `https://www.linkedin.com/in/${m[1]}`;
  } catch {
    return null;
  }
}

export function isPro(p: Pick<Profile, 'account_type' | 'skills'>): boolean {
  return p.account_type === 'pro' || p.skills.length > 0;
}

/** What a professional still has to fill in before taking a seat. */
/** What a professional still has to fill in: only the primary fields (headline, roles, overview). */
export function proGaps(p: Pick<Profile, 'headline' | 'skills' | 'bio'>): string[] {
  const gaps: string[] = [];
  if (p.headline.trim().length < 10) gaps.push('headline');
  if (!p.skills.length) gaps.push('roles');
  if ((p.bio ?? '').trim().length < OVERVIEW_MIN) gaps.push('overview');
  return gaps;
}

export const OVERVIEW_MIN = 40;

// ---------- the choice after sign-up ----------

export type Intent = { as: 'client'; goal?: unknown; company?: unknown } | { as: 'pro'; roles: unknown[]; linkedin: unknown };

export async function chooseAccountType(userId: string, intent: Intent, now = new Date()): Promise<{ ok: true } | { ok: false; error: string; field?: string }> {
  const db = await getDb();
  if (intent.as === 'client') {
    const goal = typeof intent.goal === 'string' && GOALS.some((g) => g.key === intent.goal) ? intent.goal : '';
    const company = typeof intent.company === 'string' ? intent.company.trim().slice(0, 80) : '';
    await db.run("UPDATE users SET account_type = 'client', client_goal = ?, company = ?, onboarded_at = COALESCE(onboarded_at, ?) WHERE id = ?", [goal, company, nowIso(now), userId]);
    return { ok: true };
  }
  await markProForReview(userId);
  const roles = [...new Set(intent.roles.filter(isRole))].slice(0, MAX_PRO_ROLES);
  if (!roles.length) return { ok: false, field: 'roles', error: 'Pick at least one role you work as.' };
  const li = cleanLinkedIn(intent.linkedin);
  if (!li) return { ok: false, field: 'linkedin', error: 'Paste your LinkedIn profile link (linkedin.com/in/your-name). Clients see it next to your name.' };
  await db.run("UPDATE users SET account_type = 'pro', skills = ?, linkedin_url = ?, onboarded_at = COALESCE(onboarded_at, ?) WHERE id = ?", [roles.join(','), li, nowIso(now), userId]);
  return { ok: true };
}

// ---------- the full professional profile (asked before the first seat) ----------

export interface ProInput {
  headline: unknown;
  linkedin: unknown;
  country: unknown;
  years: unknown;
  languages: unknown[];
  rate: unknown;
  roles: unknown[];
  bio?: unknown;
  portfolioUrl?: unknown;
  available?: unknown;
  /** Hourly rate in dollars (string from the form). */
  hourly?: unknown;
  /** Specialisations: titles from the role market or typed, one per line or comma separated. */
  specializations?: unknown;
  /** Human capability ids (one per line). Undefined = leave unchanged. */
  humanSkills?: unknown;
}

/** Cleans a list of specialisation titles (role market or typed). */
export function cleanSpecializations(raw: unknown): string[] | null {
  const list = (Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(/[\n,]/) : []).map((x) => String(x).replace(/\s+/g, ' ').trim()).filter(Boolean);
  const out: string[] = [];
  for (const t of list) {
    if (t.length > 70 || /[<>{}]|https?:|www\./i.test(t)) return null;
    if (!out.some((o) => o.toLowerCase() === t.toLowerCase())) out.push(t);
  }
  return out.slice(0, 12);
}

export async function saveProProfile(userId: string, input: ProInput): Promise<{ ok: true } | { ok: false; error: string; field?: string }> {
  const headline = typeof input.headline === 'string' ? input.headline.replace(/\s+/g, ' ').trim() : '';
  if (headline.length < 10 || headline.length > 90) return { ok: false, field: 'headline', error: 'Write a headline of 10 to 90 characters, like “Product designer for B2B SaaS onboarding”.' };
  const rawLi = typeof input.linkedin === 'string' ? input.linkedin.trim() : '';
  const li = rawLi ? cleanLinkedIn(rawLi) : '';
  if (rawLi && !li) return { ok: false, field: 'linkedin', error: 'That LinkedIn link does not look right. Use linkedin.com/in/your-name, or leave it empty.' };
  const country = typeof input.country === 'string' && COUNTRIES.some(([c]) => c === input.country) ? input.country : null;
  const rawYears = typeof input.years === 'string' ? input.years.trim() : input.years == null ? '' : String(input.years);
  const years = rawYears === '' ? null : Number(rawYears);
  if (years !== null && (!Number.isInteger(years) || years < 0 || years > 60)) return { ok: false, field: 'years', error: 'Years of experience: a whole number from 0 to 60, or leave it empty.' };
  const picked = [...new Set(input.languages.map(cleanLanguage).filter((l): l is string => Boolean(l)))].slice(0, 8);
  const languages = picked.length ? picked : ['English'];
  const rawRate = typeof input.rate === 'string' ? input.rate.trim() : '';
  const rate = rawRate ? Math.round(Number(rawRate) * 100) : null;
  if (rate !== null && (!Number.isFinite(rate) || rate < 300 || rate > 10_000_000)) return { ok: false, field: 'rate', error: 'Your usual seat price is $3 or more (or leave it empty).' };
  const rawHourly = typeof input.hourly === 'string' ? input.hourly.trim() : '';
  const hourly = rawHourly ? Math.round(Number(rawHourly) * 100) : null;
  if (hourly !== null && (!Number.isFinite(hourly) || hourly < 500 || hourly > 100_000)) return { ok: false, field: 'hourly', error: 'Your hourly rate is between $5 and $1,000 (or leave it empty).' };
  const specs = cleanSpecializations(input.specializations ?? '');
  if (specs === null) return { ok: false, field: 'specializations', error: 'Specialisations are up to 70 characters each, without links.' };
  // Roles come from the picked titles too: each title maps to the core role it works as (used for matching).
  const fromTitles = specs.map((t) => (Object.keys(ROLES) as RoleKey[]).find((k) => ROLES[k].name.toLowerCase() === t.toLowerCase()) ?? lensFor(t));
  const roles = [...new Set([...input.roles.filter(isRole), ...fromTitles])].slice(0, MAX_PRO_ROLES);
  if (!roles.length && !specs.length) return { ok: false, field: 'specializations', error: 'Pick at least one role you work as.' };
  const bio = typeof input.bio === 'string' ? input.bio.trim() : '';
  if (input.bio !== undefined && bio.length < OVERVIEW_MIN) return { ok: false, field: 'bio', error: `Write an overview of at least ${OVERVIEW_MIN} characters: what you are great at and the work you have done.` };
  await markProForReview(userId);
  const db = await getDb();
  const sets = ['account_type = ?', 'headline = ?', 'linkedin_url = ?', 'country = ?', 'years_experience = ?', 'languages = ?', 'rate_cents = ?', 'skills = ?', 'hourly_rate_cents = ?', 'specializations = ?'];
  const vals: unknown[] = ['pro', headline, li, country, years, languages.join(','), rate, roles.join(','), hourly, specs.join('\n')];
  if (input.bio !== undefined) {
    sets.push('bio = ?');
    vals.push(typeof input.bio === 'string' ? input.bio.trim().slice(0, 1200) : '');
  }
  if (input.available !== undefined) {
    sets.push('available = ?');
    vals.push(input.available === true || input.available === 'on' ? 1 : 0);
  }
  if (input.portfolioUrl !== undefined) {
    const raw = typeof input.portfolioUrl === 'string' ? input.portfolioUrl.trim() : '';
    let url: string | null = null;
    if (raw) {
      try {
        const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
        if (!u.hostname.includes('.')) throw new Error('host');
        url = u.toString();
      } catch {
        return { ok: false, field: 'portfolioUrl', error: 'The portfolio link is not a valid web address.' };
      }
    }
    sets.push('portfolio_url = ?');
    vals.push(url);
  }
  if (input.humanSkills !== undefined) {
    sets.push('human_skills = ?');
    vals.push((await validSkills(input.humanSkills, MAX_PROFILE_SKILLS)).join('\n'));
  }
  await db.run(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, [...vals, userId]);
  return { ok: true };
}

// ---------- directory ----------

export interface ProCard {
  id: string;
  name: string;
  handle: string;
  headline: string;
  linkedin_url: string;
  country: string | null;
  years_experience: number | null;
  languages: string[];
  rate_cents: number | null;
  hourly_rate_cents: number | null;
  specializations: string[];
  /** Self-declared human capability ids. */
  humanSkills: string[];
  bio: string;
  avatar_id: string | null;
  available: number;
  skills: RoleKey[];
  identity_verified: boolean;
  approved: number;
  decided: number;
  successRate: number | null;
  earnedCents: number;
  avgQuality: number | null;
  badges: RoleKey[];
  created_at: string;
}

export type ProSort = 'best' | 'earned' | 'new' | 'rate_low';

export async function listPros(opts: { q?: string; role?: RoleKey; spec?: string; country?: string; sort?: ProSort; limit?: number; includeTest?: boolean } = {}): Promise<ProCard[]> {
  const db = await getDb();
  const where = [...(env().reviewRequired ? ["u.pro_review = 'approved'"] : []), "u.banned_at IS NULL", 'u.deleted_at IS NULL', "(u.account_type = 'pro' OR u.skills <> '')", "u.linkedin_url <> ''"];
  const params: unknown[] = [];
  if (!opts.includeTest) where.push('u.is_test = 0');
  if (opts.spec) {
    where.push('LOWER(u.specializations) LIKE ?');
    params.push(`%${opts.spec.toLowerCase().replace(/[%_]/g, '')}%`);
  }
  if (opts.role) {
    where.push("(',' || u.skills || ',') LIKE ?");
    params.push(`%,${opts.role},%`);
  }
  if (opts.country) {
    where.push('u.country = ?');
    params.push(opts.country);
  }
  if (opts.q) {
    const like = `%${opts.q.toLowerCase().replace(/[%_]/g, '')}%`;
    where.push('(LOWER(u.name) LIKE ? OR LOWER(u.headline) LIKE ? OR LOWER(u.bio) LIKE ? OR LOWER(u.skills) LIKE ? OR LOWER(u.specializations) LIKE ? OR LOWER(u.human_skills) LIKE ?)');
    params.push(like, like, like, like, like, `%${opts.q.toLowerCase().replace(/[%_]/g, '').replace(/\s+/g, '-')}%`);
  }
  const rows = await db.all<{
    id: string; name: string; handle: string; headline: string; linkedin_url: string; country: string | null; years_experience: number | null; languages: string; rate_cents: number | null; hourly_rate_cents: number | null; specializations: string; human_skills: string | null; bio: string | null; avatar_id: string | null;
    available: number; skills: string; identity_verified_at: string | null; created_at: string; approved: number; decided: number; earned: number; q: number | null;
  }>(
    `SELECT u.id, u.name, u.handle, u.headline, u.linkedin_url, u.country, u.years_experience, u.languages, u.rate_cents, u.hourly_rate_cents, u.specializations, u.human_skills, u.bio, u.avatar_id, u.available, u.skills, u.identity_verified_at, u.created_at,
       (SELECT COUNT(*) FROM seats s WHERE s.judge_id = u.id AND s.status = 'approved') AS approved,
       (SELECT COUNT(*) FROM seats s WHERE s.judge_id = u.id AND s.status IN ('approved','rejected')) AS decided,
       (SELECT COALESCE(SUM(l.amount_cents), 0) FROM ledger_entries l WHERE l.user_id = u.id AND l.kind IN ('reward','reversal')) AS earned,
       (SELECT AVG((COALESCE(t.q_relevance,0) + COALESCE(t.q_specific,0) + COALESCE(t.q_actionable,0) + COALESCE(t.q_evidence,0)) / 4.0) FROM takes t WHERE t.judge_id = u.id AND t.q_relevance IS NOT NULL) AS q
     FROM users u WHERE ${where.join(' AND ')} LIMIT 300`,
    params,
  );
  const badgeRows = rows.length
    ? await db.all<{ user_id: string; role: string }>(`SELECT user_id, role FROM role_badges WHERE user_id IN (${rows.map(() => '?').join(',')})`, rows.map((r) => r.id))
    : [];
  const cards: ProCard[] = rows.map((r) => {
    const decided = Number(r.decided);
    const approved = Number(r.approved);
    return {
      id: r.id,
      name: r.name,
      handle: r.handle,
      headline: r.headline,
      linkedin_url: r.linkedin_url,
      country: r.country,
      years_experience: r.years_experience === null ? null : Number(r.years_experience),
      languages: (r.languages || '').split(',').filter(Boolean),
      rate_cents: r.rate_cents === null ? null : Number(r.rate_cents),
      hourly_rate_cents: r.hourly_rate_cents === null || r.hourly_rate_cents === undefined ? null : Number(r.hourly_rate_cents),
      specializations: (r.specializations ?? '').split('\n').filter(Boolean),
      humanSkills: (r.human_skills ?? '').split('\n').filter(Boolean),
      bio: r.bio ?? '',
      avatar_id: r.avatar_id ?? null,
      available: Number(r.available),
      skills: r.skills.split(',').filter(isRole),
      identity_verified: Boolean(r.identity_verified_at),
      approved,
      decided,
      successRate: decided ? approved / decided : null,
      earnedCents: Number(r.earned),
      avgQuality: r.q === null || r.q === undefined ? null : Number(r.q),
      badges: badgeRows.filter((b) => b.user_id === r.id).map((b) => b.role).filter(isRole),
      created_at: r.created_at,
    };
  });
  const sort = opts.sort ?? 'best';
  const score = (c: ProCard) => (c.successRate ?? 0.5) * 100 + Math.min(c.approved, 50) * 2 + (c.avgQuality ?? 0) * 4 + (c.identity_verified ? 10 : 0) + (c.available ? 5 : 0);
  cards.sort((a, b) =>
    sort === 'earned' ? b.earnedCents - a.earnedCents : sort === 'new' ? b.created_at.localeCompare(a.created_at) : sort === 'rate_low' ? (a.rate_cents ?? 9e15) - (b.rate_cents ?? 9e15) : score(b) - score(a),
  );
  return cards.slice(0, Math.min(opts.limit ?? 60, 200));
}

/** "Top rated" style label from the track record. */
export function proLabel(c: Pick<ProCard, 'approved' | 'successRate' | 'identity_verified'>): string | null {
  if (c.approved >= 25 && (c.successRate ?? 0) >= 0.9 && c.identity_verified) return 'Top rated plus';
  if (c.approved >= 10 && (c.successRate ?? 0) >= 0.9) return 'Top rated';
  if (c.approved >= 3 && (c.successRate ?? 0) >= 0.8) return 'Rising talent';
  return null;
}

// ---------- the private client card ----------

export interface ClientCard {
  country: string | null;
  paymentVerified: boolean;
  tablesPosted: number;
  spentCents: number;
  hireRate: number | null;
  memberSince: string;
  firstName: string;
  /** "Matthew K.": what professionals see instead of the full name or company. */
  shortName: string;
  /** Paid projects the client cancelled and took back (lowers their hiring score). */
  cancelled: number;
}

/** "Matthew Kowalski" → "Matthew K.": clients are shown by first name and initial only. */
export function shortName(name: string | null | undefined): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'Client';
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.` : parts[0];
}

export async function clientCard(ownerId: string): Promise<ClientCard> {
  const db = await getDb();
  const u = await db.get<{ country: string | null; created_at: string; name: string }>('SELECT country, created_at, name FROM users WHERE id = ?', [ownerId]);
  const t = await db.get<{ n: number; f: number }>("SELECT COUNT(*) AS n, SUM(CASE WHEN funded_at IS NOT NULL THEN 1 ELSE 0 END) AS f FROM products WHERE owner_id = ? AND status <> 'hidden'", [ownerId]);
  const spent = await db.get<{ total: number }>(
    "SELECT COALESCE(SUM(l.amount_cents), 0) AS total FROM ledger_entries l JOIN seats s ON s.id = l.seat_id JOIN products p ON p.id = s.product_id WHERE p.owner_id = ? AND l.kind IN ('reward','reversal')",
    [ownerId],
  );
  const seats = await db.get<{ n: number; h: number }>(
    "SELECT COUNT(*) AS n, SUM(CASE WHEN s.judge_id IS NOT NULL THEN 1 ELSE 0 END) AS h FROM seats s JOIN products p ON p.id = s.product_id WHERE p.owner_id = ? AND p.funded_at IS NOT NULL",
    [ownerId],
  );
  const n = Number(seats?.n ?? 0);
  const cancelled = await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM credit_entries WHERE user_id = ? AND kind = 'cancelled'", [ownerId]);
  return {
    country: u?.country ?? null,
    paymentVerified: Number(t?.f ?? 0) > 0,
    tablesPosted: Number(t?.n ?? 0),
    spentCents: Number(spent?.total ?? 0),
    hireRate: n ? Number(seats?.h ?? 0) / n : null,
    memberSince: u?.created_at ?? '',
    firstName: (u?.name ?? 'Client').split(' ')[0],
    shortName: shortName(u?.name),
    cancelled: Number(cancelled?.n ?? 0),
  };
}

export function countryName(code: string | null | undefined): string {
  if (!code) return '';
  return COUNTRIES.find(([c]) => c === code)?.[1] ?? code;
}

// ---------- profile photo ----------

/** Sets (uploadId) or clears (null) the profile photo. Without one, the illustrated portrait is shown. */
export async function setAvatar(userId: string, uploadId: string | null): Promise<{ ok: true } | { ok: false; error: string }> {
  const db = await getDb();
  if (uploadId) {
    const up = await db.get<{ id: string }>("SELECT id FROM uploads WHERE id = ? AND owner_id = ? AND purpose = 'avatar'", [uploadId, userId]);
    if (!up) return { ok: false, error: 'Upload the photo again.' };
    await db.run('UPDATE uploads SET attached = 1 WHERE id = ?', [uploadId]);
  }
  await db.run('UPDATE users SET avatar_id = ? WHERE id = ?', [uploadId, userId]);
  return { ok: true };
}
