// Parsing helpers for Human Advantage URLs and API query strings (shareable, deep-linkable state).
import { ENVIRONMENTS, PREFERENCES, type EnvKey, type PrefKey } from './match.ts';
import type { RoleFilters } from './store.ts';
import type { Outlook, RoleClass, Timeline } from './mapping.ts';
import type { Importance } from './families.ts';


export const list = (v: string | string[] | null | undefined, max = 15): string[] =>
  (Array.isArray(v) ? v.join(',') : (v ?? ''))
    .split(',')
    .map((x) => x.trim().toLowerCase())
    .filter((x) => /^[a-z0-9][a-z0-9+-]{0,79}$/.test(x))
    .filter((x, i, a) => a.indexOf(x) === i)
    .slice(0, max);

const ENV_KEYS = new Set<string>(ENVIRONMENTS.map((e) => e.key));
const PREF_KEYS = new Set<string>(PREFERENCES.map((p) => p.key));
export const envList = (v: string | string[] | null | undefined) => list(v, 10).filter((x): x is EnvKey => ENV_KEYS.has(x));
export const prefList = (v: string | string[] | null | undefined) => list(v, 12).filter((x): x is PrefKey => PREF_KEYS.has(x));


const pick = <T extends string>(v: string | undefined, allowed: readonly T[]) => list(v, 20).filter((x): x is T => (allowed as readonly string[]).includes(x));
export const OUTLOOKS = ['growing', 'stable', 'shrinking', 'specialized', 'displaced', 'unclear'] as const;
export const CLASSES = ['existing', 'evolved', 'new', 'emerging', 'speculative'] as const;
export const TIMELINES = ['now', '2026-2027', '2028-2030', '2031-2035', '2036+'] as const;
export const AI_KEYS = ['low', 'medium', 'high', 'automation', 'accountability', 'physical'] as const;
export const IMPORTANCES = ['essential', 'valuable', 'complementary'] as const;
export const LEVELS = ['Entry', 'Intermediate', 'Senior', 'Specialist', 'Manager', 'Executive'] as const;
export const EVIDENCES = ['Strong', 'Moderate', 'Weak', 'None found'] as const;
export const CONFIDENCES = ['High', 'Medium', 'Low'] as const;
export const SORTS = ['relevance', 'growth', 'title', 'exposure', 'evidence'] as const;

const raw = (v: string | undefined) => (v ?? '').split(',').map((x) => x.trim()).filter(Boolean);

/** Role Market filters from the URL. Every key is optional; unknown values are ignored. */
export function parseRoleFilters(sp: Record<string, string | undefined>): RoleFilters {
  return {
    q: (sp.q ?? '').slice(0, 60),
    caps: list(sp.c, 12),
    capMode: sp.mode === 'any' ? 'any' : 'all',
    importance: pick(sp.imp, IMPORTANCES) as Importance[],
    family: list(sp.fam, 15),
    outlook: pick(sp.out, OUTLOOKS) as Outlook[],
    ai: pick(sp.ai, AI_KEYS),
    cls: pick(sp.cls, CLASSES) as RoleClass[],
    timeline: raw(sp.tl).filter((x): x is Timeline => (TIMELINES as readonly string[]).includes(x)),
    industry: list(sp.ind, 30),
    level: raw(sp.lvl).filter((x) => (LEVELS as readonly string[]).includes(x)),
    remote: sp.remote === '1',
    freelance: sp.free === '1',
    noDegree: raw(sp.edu).includes('nodegree'),
    degree: raw(sp.edu).includes('degree'),
    evidence: raw(sp.ev).filter((x) => (EVIDENCES as readonly string[]).includes(x)),
    confidence: raw(sp.conf).filter((x) => (CONFIDENCES as readonly string[]).includes(x)),
    sort: (SORTS as readonly string[]).includes(sp.sort ?? '') ? (sp.sort as RoleFilters['sort']) : 'relevance',
    page: Math.max(1, Number(sp.page) || 1),
  };
}
