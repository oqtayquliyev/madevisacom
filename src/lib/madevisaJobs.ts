import 'server-only';
import { allCountries } from '../../fetcher/lib/countries.ts';
import { REQUIREMENT_LABEL, ROUTE_KIND_LABEL, visaGuides } from '../../content/visa/index.ts';
import { jobPath, slugify, type BoardList, type BoardRow, type Stats } from '../../shared/jobs.ts';

export type VisaRouteBrief = {
  slug: string;
  country: string;
  visaName: string;
  kind: string;
  validity: string;
  prText: string;
  reqs: string[];
  leadsToPR: boolean;
  routeCount: number;
};

export const countryNameMap = new Map<string, string>(allCountries.map((c) => [c.code, c.name]));
countryNameMap.set('GB', 'United Kingdom');
countryNameMap.set('US', 'United States');

export const countryBySlugMap = new Map<string, string>(allCountries.map((c) => [slugify(c.name), c.code]));
countryBySlugMap.set('united-kingdom', 'GB');
countryBySlugMap.set('uk', 'GB');
countryBySlugMap.set('united-states', 'US');
countryBySlugMap.set('usa', 'US');

export const countryNameOf = (code: string | null | undefined) => (code ? countryNameMap.get(code.toUpperCase()) ?? code : '');
export const countrySlugOf = (code: string) => slugify(countryNameOf(code) || code);

export const visaRouteBriefs: Record<string, VisaRouteBrief> = Object.fromEntries(
  visaGuides.map((g) => {
    const primary = g.routes.find((r) => r.kind === 'work' && r.leadsToPR) ?? g.routes[0];
    const prText =
      g.prYears === null
        ? 'Varies by route'
        : g.prYears === 0
          ? 'PR on arrival (select routes)'
          : `PR in ~${g.prYears} yrs`;
    return [
      g.code,
      {
        slug: g.slug,
        country: g.name,
        visaName: primary?.name ?? 'Work permit',
        kind: primary ? (ROUTE_KIND_LABEL[primary.kind] ?? primary.kind) : 'Work permit',
        validity: primary?.validity ?? 'Employer-tied',
        prText,
        reqs: (primary?.requires ?? []).slice(0, 2).map((k) => REQUIREMENT_LABEL[k] ?? k),
        leadsToPR: Boolean(primary?.leadsToPR),
        routeCount: g.routes.length,
      },
    ];
  }),
);

export const EMPTY_STATS: Stats = {
  updated: '',
  total: 0,
  visa: 0,
  notVisa: 0,
  remote: 0,
  salary: 0,
  new24h: 0,
  companies: 0,
  windowDays: 7,
  byCountry: [],
  topCompanies: [],
  topVisaCompanies: [],
  perDay: [],
  byArrangement: [],
};

const JOBS_API_BASE = (process.env.MADEVISA_JOBS_API || 'https://madevisa.com').replace(/\/+$/, '');
const CACHE_TTL_MS = 5 * 60_000;

type CacheEntry<T> = { at: number; data: T };
const g = globalThis as unknown as {
  __mvJobsListCache?: CacheEntry<BoardList>;
  __mvJobsStatsCache?: CacheEntry<Stats>;
};

export async function getLiveJobsList(): Promise<BoardList> {
  const hit = g.__mvJobsListCache;
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.data;
  try {
    const res = await fetch(`${JOBS_API_BASE}/api/jobs.json`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(8000),
      headers: { Accept: 'application/json', 'User-Agent': 'madevisa-next/2.0' },
    });
    if (!res.ok) throw new Error(`jobs.json ${res.status}`);
    const data = (await res.json()) as BoardList;
    if (Array.isArray(data.jobs)) {
      g.__mvJobsListCache = { at: Date.now(), data };
      return data;
    }
  } catch (err) {
    console.error('[madevisaJobs] failed to load live jobs:', err instanceof Error ? err.message : err);
    if (hit) return hit.data;
  }
  return { v: 1, updated: '', jobs: [] };
}

export async function getLiveJobsStats(): Promise<Stats> {
  const hit = g.__mvJobsStatsCache;
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.data;
  try {
    const res = await fetch(`${JOBS_API_BASE}/api/stats.json`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(6000),
      headers: { Accept: 'application/json', 'User-Agent': 'madevisa-next/2.0' },
    });
    if (!res.ok) throw new Error(`stats.json ${res.status}`);
    const data = (await res.json()) as Stats;
    const merged = { ...EMPTY_STATS, ...data };
    g.__mvJobsStatsCache = { at: Date.now(), data: merged };
    return merged;
  } catch (err) {
    console.error('[madevisaJobs] failed to load live stats:', err instanceof Error ? err.message : err);
    if (hit) return hit.data;
  }
  return EMPTY_STATS;
}

export async function getLiveJobById(id: string): Promise<{ row: BoardRow; href: string; countryName: string; brief: VisaRouteBrief | null } | null> {
  const list = await getLiveJobsList();
  const row = list.jobs.find((r) => r[0] === id);
  if (!row) return null;
  const href = jobPath({ id: row[0], title: row[1], company: row[2] });
  const cCode = row[3];
  return {
    row,
    href,
    countryName: countryNameOf(cCode),
    brief: cCode ? visaRouteBriefs[cCode] ?? null : null,
  };
}

export function countryOptionsData(byCountry: [string, number, number][]) {
  return byCountry
    .filter(([code]) => countryNameMap.has(code))
    .map(([code, count, visaCount]) => ({ code, name: countryNameOf(code), count, visaCount }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export const allCountryNamesObject = () => Object.fromEntries(countryNameMap.entries());
export { jobPath, visaGuides };
export type { BoardList, BoardRow, Stats };
