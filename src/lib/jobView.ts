// One shape for every project card (Upwork-style job listing), filled from a real table or a demo project.
import type { TableCard } from './tables.ts';
import { seatName } from './roles.ts';
import { getDb } from './db.ts';
import { skillChipsFor } from './human/store.ts';
import type { VerifiedTraceSummary } from './trace/store.ts';

export interface JobRole {
  name: string;
  cents: number;
  open: boolean;
  hourly: boolean;
  working?: boolean;
  /** Human skills for this seat (capability id + name). */
  skills?: { id: string; name: string }[];
}

export interface JobClient {
  country: string | null;
  paymentVerified: boolean;
  spentCents: number;
  rating: number | null;
  projects: number;
  hireRate?: number | null;
  cancelled?: number;
}

export interface JobView {
  id: string;
  href: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  posted: string;
  sequential: boolean;
  duration: string | null;
  budgetCents: number;
  roles: JobRole[];
  client: JobClient;
  example?: boolean;
  trace?: VerifiedTraceSummary | null;
}

export function postedAgo(iso: string, now = Date.now()): string {
  const m = Math.max(1, Math.round((now - Date.parse(iso)) / 60_000));
  if (m < 60) return `${m} minute${m === 1 ? '' : 's'} ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? '' : 's'} ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} day${d === 1 ? '' : 's'} ago`;
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function daysLeft(iso: string, now = Date.now()): string | null {
  const d = Math.ceil((Date.parse(iso) - now) / 86_400_000);
  if (d <= 0) return null;
  return d === 1 ? 'Ends tomorrow' : `${d} days left`;
}

/** Client facts for many owners at once: country, payment verified, money spent, average rating from professionals. */
export async function clientFacts(ownerIds: string[]): Promise<Map<string, JobClient>> {
  const out = new Map<string, JobClient>();
  const ids = [...new Set(ownerIds)];
  if (!ids.length) return out;
  const db = await getDb();
  const q = ids.map(() => '?').join(',');
  const users = await db.all<{ id: string; country: string | null }>(`SELECT id, country FROM users WHERE id IN (${q})`, ids);
  const prods = await db.all<{ owner_id: string; n: number; f: number }>(
    `SELECT owner_id, COUNT(*) AS n, SUM(CASE WHEN funded_at IS NOT NULL THEN 1 ELSE 0 END) AS f FROM products WHERE owner_id IN (${q}) AND status <> 'hidden' GROUP BY owner_id`,
    ids,
  );
  const spent = await db.all<{ owner_id: string; total: number }>(
    `SELECT p.owner_id, COALESCE(SUM(l.amount_cents), 0) AS total FROM ledger_entries l JOIN seats s ON s.id = l.seat_id JOIN products p ON p.id = s.product_id
     WHERE p.owner_id IN (${q}) AND l.kind IN ('reward','reversal') GROUP BY p.owner_id`,
    ids,
  );
  const hires = await db.all<{ owner_id: string; n: number; h: number }>(
    `SELECT p.owner_id, COUNT(*) AS n, SUM(CASE WHEN s.judge_id IS NOT NULL THEN 1 ELSE 0 END) AS h FROM seats s JOIN products p ON p.id = s.product_id WHERE p.owner_id IN (${q}) AND p.funded_at IS NOT NULL GROUP BY p.owner_id`,
    ids,
  );
  const cancels = await db.all<{ user_id: string; n: number }>(`SELECT user_id, COUNT(*) AS n FROM credit_entries WHERE user_id IN (${q}) AND kind = 'cancelled' GROUP BY user_id`, ids);
  const rated = await db.all<{ ratee_id: string; avg: number | null }>(`SELECT ratee_id, AVG((brief_clear + fair) / 2.0) AS avg FROM creator_ratings WHERE ratee_id IN (${q}) GROUP BY ratee_id`, ids);
  for (const id of ids) {
    const p = prods.find((x) => x.owner_id === id);
    const r = rated.find((x) => x.ratee_id === id);
    out.set(id, {
      country: users.find((x) => x.id === id)?.country ?? null,
      paymentVerified: Number(p?.f ?? 0) > 0,
      spentCents: Number(spent.find((x) => x.owner_id === id)?.total ?? 0),
      rating: r?.avg === null || r?.avg === undefined ? null : Number(r.avg),
      projects: Number(p?.n ?? 0),
      hireRate: (() => {
        const h = hires.find((x) => x.owner_id === id);
        return h && Number(h.n) ? Number(h.h) / Number(h.n) : null;
      })(),
      cancelled: Number(cancels.find((x) => x.user_id === id)?.n ?? 0),
    });
  }
  return out;
}

const LIVE = ['taken', 'revision', 'submitted'];

export function jobFromTable(
  card: TableCard,
  client: JobClient | undefined,
  now = Date.now(),
  trace?: VerifiedTraceSummary | null,
): JobView {
  const p = card.product;
  const seats = card.seats as (TableCard['seats'][number] & { working_at?: string | null; pricing?: string })[];
  const tags = [p.stage ? p.stage[0].toUpperCase() + p.stage.slice(1) : '', p.audience].filter((x) => x && x.length <= 40) as string[];
  return {
    id: p.id,
    href: `/p/${p.slug}`,
    title: p.name,
    description: p.tagline + (p.description && p.description !== p.tagline ? ` ${p.description}` : ''),
    category: p.category,
    tags,
    posted: postedAgo(p.created_at, now),
    sequential: p.work_order === 'sequential',
    duration: p.status === 'open' ? daysLeft(p.deadline_at, now) : null,
    budgetCents: seats.reduce((a, s) => a + s.reward_cents, 0),
    roles: seats.map((s) => ({
      name: seatName(s),
      cents: s.reward_cents,
      open: s.status === 'open',
      hourly: s.pricing === 'hourly',
      working: Boolean(s.working_at && s.judge_id && LIVE.includes(s.status)),
      skills: skillChipsFor(seatName(s), (s as { human_skills?: string }).human_skills),
    })),
    client: client ?? { country: null, paymentVerified: Boolean(p.funded_at), spentCents: 0, rating: null, projects: 1 },
    trace: trace ?? null,
  };
}
