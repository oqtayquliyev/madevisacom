// The Role Market as WhoIsMoth uses it: remote-friendly roles grouped by industry, each with a demand outlook drawn
// from the forecast fields, plus live numbers from the platform (open seats and professionals per role).
import { ROLES as MARKET, type Role } from './humanJobs.ts';
import { getDb } from './db.ts';

export const YEARS = [2026, 2027, 2028, 2029, 2030];

const GROWTH_K: Record<string, number> = { High: 1.5, Medium: 1, Low: 0.5 };
const IMPACT_STEP: Record<string, number> = {
  'Likely to expand': 7,
  'Highly specialized': 3,
  'Relatively stable': 1.5,
  'Insufficient evidence': 0,
  'Likely to contract': -5,
  'May disappear in some industries': -9,
};

/** A demand outlook index (2026 = 100) from the role's forecast: impact sets the direction, growth the speed. */
export function outlook(r: Pick<Role, 'impact' | 'growth'>): number[] {
  const step = (IMPACT_STEP[r.impact] ?? 0) * (GROWTH_K[r.growth] ?? 1);
  return YEARS.map((_, i) => Math.round(100 + step * i * (1 + i * 0.08)));
}

export const change = (series: number[]) => series[series.length - 1] - series[0];

/** Roles WhoIsMoth projects can use: real, surviving and remote-friendly. One entry per title. */
export function remoteRoles(): Role[] {
  const seen = new Set<string>();
  return MARKET.filter((r) => {
    if (r.type === 'Reclassified' || r.survival === 'Speculative' || !r.remote) return false;
    const k = `${r.industry}|${r.title}`.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export interface IndustryCard {
  name: string;
  slug: string;
  group: string;
  roles: Role[];
  expanding: number;
  series: number[];
  openSeats: number;
  pros: number;
}

export const slugOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export interface Live {
  seats: Map<string, number>;
  pros: Map<string, number>;
}

/** Open seats and professionals per role title, from the live platform. */
export async function liveCounts(): Promise<Live> {
  const db = await getDb();
  const seats = new Map<string, number>();
  const pros = new Map<string, number>();
  const rows = await db.all<{ label: string; n: number }>(
    `SELECT LOWER(s.role_label) AS label, COUNT(*) AS n FROM seats s JOIN products p ON p.id = s.product_id
     WHERE s.status = 'open' AND p.status = 'open' AND p.visibility = 'public' AND p.is_test = 0 AND s.role_label <> '' GROUP BY LOWER(s.role_label)`,
  );
  for (const r of rows) seats.set(r.label, Number(r.n));
  const users = await db.all<{ specializations: string }>("SELECT specializations FROM users WHERE account_type = 'pro' AND is_test = 0 AND specializations <> ''");
  for (const u of users) for (const t of u.specializations.split('\n')) if (t.trim()) pros.set(t.trim().toLowerCase(), (pros.get(t.trim().toLowerCase()) ?? 0) + 1);
  return { seats, pros };
}

export function industries(live: Live): IndustryCard[] {
  const by = new Map<string, Role[]>();
  for (const r of remoteRoles()) by.set(r.industry, [...(by.get(r.industry) ?? []), r]);
  return [...by.entries()].map(([name, roles]) => {
    const all = roles.map(outlook);
    const series = YEARS.map((_, i) => Math.round(all.reduce((a, s) => a + s[i], 0) / all.length));
    return {
      name,
      slug: slugOf(name),
      group: roles[0].group,
      roles,
      expanding: roles.filter((r) => r.impact === 'Likely to expand').length,
      series,
      openSeats: roles.reduce((a, r) => a + (live.seats.get(r.title.toLowerCase()) ?? 0), 0),
      pros: roles.reduce((a, r) => a + (live.pros.get(r.title.toLowerCase()) ?? 0), 0),
    };
  });
}

export const GROUP_COLOR: Record<string, string> = {
  Technology: '#3B5BDB',
  Creative: '#D6408B',
  'Finance & Business': '#1F9D63',
  Consumer: '#E8590C',
  'Built environment': '#0B7285',
  Industry: '#495057',
  Mobility: '#0E91C9',
  Health: '#C2255C',
  Education: '#D99300',
  'Law & Governance': '#6E56CF',
  'Public & Social': '#0F8F8B',
  Personal: '#E8590C',
  Trades: '#495057',
  'AI-native': '#7048E8',
};

const STARTERS = ['UI Designer', 'Software Engineer', 'Copywriter', 'Data Analyst', 'Product Manager', 'Social Media Manager', 'Translator', 'SEO Specialist'];

/** Roles to suggest next to the ones a person already has: other remote roles in the same industries. */
export function suggestRoles(mine: string[], limit = 6): string[] {
  const have = new Set(mine.map((x) => x.toLowerCase()));
  const roles = remoteRoles();
  const industries = new Set(roles.filter((r) => have.has(r.title.toLowerCase())).map((r) => r.industry));
  const pool = industries.size ? roles.filter((r) => industries.has(r.industry)).sort((a, b) => change(outlook(b)) - change(outlook(a))).map((r) => r.title) : STARTERS;
  return [...new Set(pool)].filter((t) => !have.has(t.toLowerCase())).slice(0, limit);
}
