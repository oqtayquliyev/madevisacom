// The explorer graph: any focus (the whole market, a role, an industry, a capability, a family or a future
// profession) with its branches, and one page of the chosen branch's items. Every item is itself a focus, so the
// graph can be walked as deep as the data goes. Server-only.
import { getDb } from '../db.ts';
import { buildRoleWhere, capabilityDetail, hxIndex, industryList, listFutures, marketFacets, roleBrief, roleCaps, roleGrowth, roleSeries, searchRoles, similarRoles, type RoleFilters } from './store.ts';
import { parseRoleFilters } from './params.ts';
import { HORIZONS } from './futureSeed.ts';
import { IMPORTANCE } from './families.ts';
import { OUTLOOK_LABEL, type Outlook } from './mapping.ts';

export type GKind = 'market' | 'role' | 'industry' | 'capability' | 'family' | 'future';
export const G_KINDS: GKind[] = ['market', 'role', 'industry', 'capability', 'family', 'future'];
export type GTone = 'up' | 'flat' | 'down' | 'spec';

export interface GItem {
  kind: GKind;
  id: string;
  label: string;
  meta: string;
  tone: GTone;
  level: number; // 1–3
}
export interface GBranch {
  key: string;
  label: string;
  count: number;
  icon: string;
}
export interface GStats {
  expoOf: string; // "AI exposure of …"
  trendOf: string; // "Outlook trend of …"
  total: number;
  growing: number;
  exposure: { level: string; n: number; growing: number }[];
  trend: { label: string; values: number[] }[];
}
export interface GView {
  focus: { kind: GKind; id: string; title: string; eyebrow: string; href: string; total: number; unit: string; facts: string[]; tone: GTone };
  stats: GStats | null;
  branches: GBranch[];
  branch: string;
  items: GItem[];
  page: number;
  pages: number;
}

export const G_PAGE = 16;

/** The colour of a group: green when growth clearly outweighs decline, red when decline does, amber otherwise. */
function groupTone(o: Record<string, number>, total: number): GTone {
  if (!total) return 'flat';
  const up = (o.growing ?? 0) + (o.specialized ?? 0);
  const down = (o.shrinking ?? 0) + (o.displaced ?? 0);
  const score = (up - down) / total;
  return score >= 0.15 ? 'up' : score <= -0.1 ? 'down' : 'flat';
}

/** Exposure spread and outlook trend for a set of role filters, titled for the focus. */
async function statsFor(f: RoleFilters, of: string): Promise<{ stats: GStats; tone: GTone }> {
  const m = await marketFacets(f);
  return {
    stats: { expoOf: of, trendOf: of, total: m.total, growing: m.growing, exposure: m.exposure, trend: m.trend.map((t) => (t.label === 'This view' ? { ...t, label: of } : t)) },
    tone: groupTone(m.outlook, m.total),
  };
}
const UP: Outlook[] = ['growing', 'specialized'];
const tone = (o: Outlook): GTone => (o === 'growing' || o === 'specialized' ? 'up' : o === 'shrinking' || o === 'displaced' ? 'down' : 'flat');
const level = (o: Outlook) => (o === 'growing' || o === 'specialized' ? 3 : o === 'stable' || o === 'unclear' ? 2 : 1);
const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
const pages = (n: number) => Math.max(1, Math.ceil(n / G_PAGE));
const clampPage = (p: number, n: number) => Math.max(1, Math.min(p, pages(n)));
const slice = <T,>(xs: T[], p: number) => xs.slice((p - 1) * G_PAGE, p * G_PAGE);
const growthMeta = (id: number) => {
  const g = roleGrowth(id);
  return `${g > 0 ? '+' : ''}${g}%`;
};
const roleItem = (r: { id: number; title: string; outlook: Outlook }): GItem => ({ kind: 'role', id: String(r.id), label: r.title, meta: growthMeta(r.id), tone: tone(r.outlook), level: level(r.outlook) });
const horizonLabel = (h: string) => HORIZONS.find((x) => x.key === h)?.label ?? h;

/** Roles, industries, capabilities, growing roles and future professions for one set of role filters. */
async function marketParts(f: RoleFilters) {
  const db = await getDb();
  const idx = await hxIndex();
  const { where, params } = buildRoleWhere({ ...f, page: 1 });
  const w = where.join(' AND ');
  const upW = buildRoleWhere({ ...f, outlook: f.outlook?.length ? f.outlook.filter((o) => UP.includes(o)) : UP, page: 1 });
  const [tot, inds, caps, grow] = await Promise.all([
    db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM hx_roles r WHERE ${w}`, params),
    db.all<{ industry: string; industry_slug: string; n: number; g: number }>(
      `SELECT r.industry, r.industry_slug, COUNT(*) AS n, SUM(CASE WHEN r.outlook IN ('growing', 'specialized') THEN 1 ELSE 0 END) AS g
       FROM hx_roles r WHERE ${w} GROUP BY r.industry, r.industry_slug ORDER BY n DESC, r.industry`,
      params,
    ),
    db.all<{ capability_id: string; n: number; e: number }>(
      `SELECT rc.capability_id, COUNT(*) AS n, SUM(CASE WHEN rc.importance = 'essential' THEN 1 ELSE 0 END) AS e
       FROM hx_role_caps rc JOIN hx_roles r ON r.id = rc.role_id WHERE ${w} GROUP BY rc.capability_id ORDER BY n DESC, rc.capability_id`,
      params,
    ),
    upW.where.length && (!f.outlook?.length || f.outlook.some((o) => UP.includes(o)))
      ? db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM hx_roles r WHERE ${upW.where.join(' AND ')}`, upW.params)
      : Promise.resolve({ n: 0 }),
  ]);
  const capList = caps
    .filter((c) => idx.caps.get(c.capability_id)?.status === 'published')
    .map((c) => ({ id: c.capability_id, name: idx.caps.get(c.capability_id)!.name, n: Number(c.n), e: Number(c.e) }));
  // Future professions that lean on the same capabilities, strongest overlap first.
  const top = new Map(capList.slice(0, 60).map((c, i) => [c.id, 60 - i]));
  const filtered = Object.entries(f).some(([k, v]) => k !== 'page' && k !== 'size' && k !== 'sort' && k !== 'capMode' && (Array.isArray(v) ? v.length : Boolean(v)));
  const futures = (await listFutures())
    .map((x) => ({ x, score: x.caps.reduce((s, c) => s + (top.get(c.id) ?? 0), 0) }))
    .filter((r) => !filtered || r.score > 0)
    .sort((a, b) => b.score - a.score || a.x.title.localeCompare(b.x.title))
    .map((r) => r.x);
  return {
    total: Number(tot?.n ?? 0),
    growing: Number(grow?.n ?? 0),
    industries: inds.map((i) => ({ slug: i.industry_slug, name: i.industry, n: Number(i.n), g: Number(i.g) })),
    caps: capList,
    futures,
  };
}

type Parts = Awaited<ReturnType<typeof marketParts>>;

/** Items for one of the shared market branches. */
async function marketBranch(f: RoleFilters, parts: Parts, key: string, page: number): Promise<{ items: GItem[]; total: number }> {
  if (key === 'roles' || key === 'growing') {
    const up = key === 'growing' ? (f.outlook?.length ? f.outlook.filter((o) => UP.includes(o)) : UP) : f.outlook;
    const n = key === 'growing' ? parts.growing : parts.total;
    if (!n) return { items: [], total: 0 };
    const res = await searchRoles({ ...f, outlook: up, sort: key === 'growing' ? 'growth' : f.sort, page: clampPage(page, n), size: G_PAGE });
    return { items: res.items.map(roleItem), total: res.total };
  }
  if (key === 'industries') {
    return {
      total: parts.industries.length,
      items: slice(parts.industries, clampPage(page, parts.industries.length)).map((i) => ({
        kind: 'industry' as const,
        id: i.slug,
        label: i.name,
        meta: plural(i.n, 'role'),
        tone: i.g ? ('up' as const) : ('flat' as const),
        level: Math.max(1, Math.min(3, Math.ceil((i.g / Math.max(1, i.n)) * 3))),
      })),
    };
  }
  if (key === 'caps') {
    return {
      total: parts.caps.length,
      items: slice(parts.caps, clampPage(page, parts.caps.length)).map((c) => ({
        kind: 'capability' as const,
        id: c.id,
        label: c.name,
        meta: plural(c.n, 'role'),
        tone: c.e ? ('up' as const) : ('flat' as const),
        level: Math.max(1, Math.min(3, Math.ceil((c.e / Math.max(1, c.n)) * 3))),
      })),
    };
  }
  if (key === 'future') {
    return { total: parts.futures.length, items: slice(parts.futures, clampPage(page, parts.futures.length)).map(futureItem) };
  }
  return { items: [], total: 0 };
}

const futureItem = (x: { id: string; title: string; horizon: string; caps: unknown[] }): GItem => ({
  kind: 'future',
  id: x.id,
  label: x.title,
  meta: horizonLabel(x.horizon),
  tone: 'spec',
  level: Math.max(1, Math.min(3, Math.ceil(x.caps.length / 4))),
});

const capItem = (c: { id: string; name: string; roles: number; essential: number }): GItem => ({
  kind: 'capability',
  id: c.id,
  label: c.name,
  meta: plural(c.roles, 'role'),
  tone: c.essential ? 'up' : 'flat',
  level: Math.max(1, Math.min(3, Math.ceil((c.essential / Math.max(1, c.roles)) * 3))),
});

function marketBranches(parts: Parts, extra: GBranch[] = [], skip: string[] = []): GBranch[] {
  return [
    { key: 'roles', label: parts.total === 1 ? 'Role' : 'Roles', count: parts.total, icon: 'briefcase' },
    { key: 'industries', label: parts.industries.length === 1 ? 'Industry' : 'Industries', count: parts.industries.length, icon: 'layers' },
    { key: 'caps', label: 'Capabilities', count: parts.caps.length, icon: 'heart' },
    { key: 'growing', label: 'Growing', count: parts.growing, icon: 'barChart' },
    { key: 'future', label: 'Future jobs', count: parts.futures.length, icon: 'telescope' },
    ...extra,
  ].filter((b) => !skip.includes(b.key));
}

const pick = (branches: GBranch[], want?: string) => (branches.find((b) => b.key === want && b.count) ?? branches.find((b) => b.count) ?? branches[0])?.key ?? 'roles';

export async function graphView(kind: GKind, id: string, want?: string, page = 1): Promise<GView | null> {
  const idx = await hxIndex();

  if (kind === 'market' || kind === 'industry' || kind === 'family') {
    const f: RoleFilters =
      kind === 'market' ? { ...parseRoleFilters(Object.fromEntries(new URLSearchParams(id))), page: 1 } : kind === 'industry' ? { industry: [id] } : { family: [id] };
    const [parts, facts] = await Promise.all([marketParts(f), statsFor(f, '')]);
    let extra: GBranch[] = [];
    let extraItems: (key: string, p: number) => { items: GItem[]; total: number } | null = () => null;
    let focus: GView['focus'];
    if (kind === 'industry') {
      const name = parts.industries.find((i) => i.slug === id)?.name;
      if (!name) return null;
      // Neighbouring industries: the same industry group.
      const db = await getDb();
      const grp = await db.get<{ grp: string }>("SELECT grp FROM hx_roles WHERE industry_slug = ? AND status = 'published' LIMIT 1", [id]);
      const near = grp
        ? await db.all<{ industry: string; industry_slug: string; n: number; g: number }>(
            `SELECT industry, industry_slug, COUNT(*) AS n, SUM(CASE WHEN outlook IN ('growing', 'specialized') THEN 1 ELSE 0 END) AS g FROM hx_roles
             WHERE grp = ? AND industry_slug <> ? AND status = 'published' GROUP BY industry, industry_slug ORDER BY n DESC, industry`,
            [grp.grp, id],
          )
        : [];
      extra = [{ key: 'near', label: 'Nearby industries', count: near.length, icon: 'compass' }];
      extraItems = (key, p) =>
        key === 'near'
          ? {
              total: near.length,
              items: slice(near, clampPage(p, near.length)).map((i) => ({ kind: 'industry' as const, id: i.industry_slug, label: i.industry, meta: plural(Number(i.n), 'role'), tone: Number(i.g) ? ('up' as const) : ('flat' as const), level: 2 })),
            }
          : null;
      focus = { kind, id, title: name, eyebrow: 'Industry', href: `/human-jobs/roles?ind=${encodeURIComponent(id)}`, total: parts.total, unit: parts.total === 1 ? 'role' : 'roles', facts: [plural(parts.growing, 'growing role')], tone: 'flat' };
    } else if (kind === 'family') {
      const fam = idx.families.find((x) => x.id === id);
      if (!fam) return null;
      const famCaps = idx.list.filter((c) => c.family_id === id).sort((a, b) => b.roles - a.roles || a.name.localeCompare(b.name));
      extra = [{ key: 'members', label: 'In this family', count: famCaps.length, icon: 'sparkles' }];
      extraItems = (key, p) => (key === 'members' ? { total: famCaps.length, items: slice(famCaps, clampPage(p, famCaps.length)).map(capItem) } : null);
      focus = { kind, id, title: fam.name, eyebrow: 'Capability family', href: `/human-jobs/capabilities?f=${encodeURIComponent(id)}`, total: parts.total, unit: parts.total === 1 ? 'role' : 'roles', facts: [plural(famCaps.length, 'capability', 'capabilities')], tone: 'flat' };
    } else {
      const filtered = id.length > 0;
      focus = { kind, id, title: filtered ? 'This selection' : 'All roles', eyebrow: 'Role market', href: `/human-jobs/roles${id ? `?${id}` : ''}`, total: parts.total, unit: parts.total === 1 ? 'role' : 'roles', facts: [`${parts.total ? Math.round((parts.growing / parts.total) * 100) : 0}% growing`], tone: 'flat' };
    }
    const order = kind === 'family' ? ['members'] : [];
    const branches = [...marketBranches(parts, extra, kind === 'industry' ? ['industries'] : [])].sort((a, b) => (order.includes(b.key) ? 1 : 0) - (order.includes(a.key) ? 1 : 0));
    const branch = pick(branches, want);
    const got = extraItems(branch, page) ?? (await marketBranch(f, parts, branch, page));
    const of = focus.title === 'This selection' ? 'this selection' : focus.title;
    const stats = { ...facts.stats, expoOf: of, trendOf: of, trend: facts.stats.trend.map((t) => (t.label === '' ? { ...t, label: of } : t)) };
    return { focus: { ...focus, tone: facts.tone }, stats, branches, branch, items: got.items, page: clampPage(page, got.total), pages: pages(got.total) };
  }

  if (kind === 'capability') {
    const d = await capabilityDetail(id);
    if (!d) return null;
    const f: RoleFilters = { caps: [id] };
    const [parts, facts] = await Promise.all([marketParts(f), statsFor(f, d.cap.name)]);
    const related = [...d.related, ...d.sameFamily].map((c) => ({ id: c.id, name: c.name, roles: c.roles, essential: c.essential }));
    const extra: GBranch[] = [
      { key: 'related', label: 'Related', count: related.length, icon: 'link' },
      { key: 'family', label: 'Family', count: 1, icon: 'sparkles' },
    ];
    const branches = marketBranches({ ...parts, caps: [] }, extra, ['caps']);
    const branch = pick(branches, want);
    let got: { items: GItem[]; total: number };
    if (branch === 'related') got = { total: related.length, items: slice(related, clampPage(page, related.length)).map(capItem) };
    else if (branch === 'family') got = { total: 1, items: [{ kind: 'family', id: d.family.id, label: d.family.name, meta: plural(d.family.count, 'capability', 'capabilities'), tone: 'flat', level: 2 }] };
    else got = await marketBranch(f, parts, branch, page);
    return {
      focus: { kind, id, title: d.cap.name, eyebrow: 'Capability', href: `/human-jobs/capabilities/${id}`, total: parts.total, unit: parts.total === 1 ? 'role' : 'roles', facts: [d.family.name], tone: facts.tone },
      stats: facts.stats,
      branches,
      branch,
      items: got.items,
      page: clampPage(page, got.total),
      pages: pages(got.total),
    };
  }

  if (kind === 'role') {
    const rid = Number(id);
    if (!Number.isInteger(rid) || rid <= 0) return null;
    const r = await roleBrief(rid);
    if (!r || r.status !== 'published') return null;
    const [caps, similar, alt, futures, ind] = await Promise.all([
      roleCaps(rid),
      similarRoles(rid, { limit: 48 }),
      similarRoles(rid, { otherGroups: true, limit: 32 }),
      listFutures(),
      statsFor({ industry: [r.industry_slug] }, r.industry),
    ]);
    // The role's own line leads the trend, against its industry and the whole market; exposure shows its industry.
    const roleStats: GStats = {
      ...ind.stats,
      expoOf: r.industry,
      trendOf: r.title,
      trend: [{ label: r.title, values: roleSeries(rid) }, ...ind.stats.trend.filter((t) => t.label === r.industry || t.label === 'All roles')],
    };
    const mine = new Set(caps.map((c) => c.capability_id));
    const fut = futures
      .map((x) => ({ x, n: x.caps.filter((c) => mine.has(c.id)).length }))
      .filter((v) => v.n > 0)
      .sort((a, b) => b.n - a.n || a.x.title.localeCompare(b.x.title))
      .map((v) => v.x);
    const branches: GBranch[] = [
      { key: 'caps', label: 'Capabilities', count: caps.length, icon: 'heart' },
      { key: 'similar', label: 'Similar roles', count: similar.length, icon: 'briefcase' },
      { key: 'alt', label: 'Other careers', count: alt.length, icon: 'compass' },
      { key: 'industry', label: 'Industry', count: 1, icon: 'layers' },
      { key: 'future', label: 'Future jobs', count: fut.length, icon: 'telescope' },
    ];
    const branch = pick(branches, want);
    let got: { items: GItem[]; total: number };
    if (branch === 'caps') {
      got = {
        total: caps.length,
        items: slice(caps, clampPage(page, caps.length)).map((c) => ({
          kind: 'capability',
          id: c.capability_id,
          label: c.cap.name,
          meta: IMPORTANCE[c.importance].label,
          tone: c.importance === 'essential' ? 'up' : 'flat',
          level: c.importance === 'essential' ? 3 : c.importance === 'valuable' ? 2 : 1,
        })),
      };
    } else if (branch === 'similar' || branch === 'alt') {
      const xs = branch === 'similar' ? similar : alt;
      got = { total: xs.length, items: slice(xs, clampPage(page, xs.length)).map((x) => ({ ...roleItem(x), meta: `${x.industry}` })) };
    } else if (branch === 'industry') {
      got = { total: 1, items: [{ kind: 'industry', id: r.industry_slug, label: r.industry, meta: r.grp, tone: 'flat', level: 2 }] };
    } else {
      got = { total: fut.length, items: slice(fut, clampPage(page, fut.length)).map(futureItem) };
    }
    return {
      focus: { kind, id, title: r.title, eyebrow: r.industry, href: `/human-jobs?role=${rid}`, total: caps.length, unit: caps.length === 1 ? 'capability' : 'capabilities', facts: [OUTLOOK_LABEL[r.outlook], growthMeta(rid), r.level], tone: tone(r.outlook) },
      stats: roleStats,
      branches,
      branch,
      items: got.items,
      page: clampPage(page, got.total),
      pages: pages(got.total),
    };
  }

  if (kind === 'future') {
    const all = await listFutures();
    const x = all.find((v) => v.id === id);
    if (!x) return null;
    const capIds = x.caps.map((c) => c.id);
    const roles = capIds.length ? await searchRoles({ caps: capIds, capMode: 'any', page: 1, size: 60 }) : { items: [], total: 0 };
    const mine = new Set(capIds);
    const others = all
      .filter((v) => v.id !== id)
      .map((v) => ({ v, n: v.caps.filter((c) => mine.has(c.id)).length }))
      .filter((o) => o.n > 0)
      .sort((a, b) => b.n - a.n || a.v.title.localeCompare(b.v.title))
      .map((o) => o.v);
    const branches: GBranch[] = [
      { key: 'caps', label: 'Capabilities', count: x.caps.length, icon: 'heart' },
      { key: 'today', label: 'Roles today', count: roles.items.length, icon: 'briefcase' },
      { key: 'future', label: 'Related future jobs', count: others.length, icon: 'telescope' },
    ];
    const branch = pick(branches, want);
    let got: { items: GItem[]; total: number };
    if (branch === 'caps') {
      got = {
        total: x.caps.length,
        items: slice(x.caps, clampPage(page, x.caps.length)).map((c) => ({ kind: 'capability', id: c.id, label: c.name, meta: IMPORTANCE[c.importance].label, tone: c.importance === 'essential' ? 'up' : 'flat', level: c.importance === 'essential' ? 3 : c.importance === 'valuable' ? 2 : 1 })),
      };
    } else if (branch === 'today') {
      got = { total: roles.items.length, items: slice(roles.items, clampPage(page, roles.items.length)).map(roleItem) };
    } else {
      got = { total: others.length, items: slice(others, clampPage(page, others.length)).map(futureItem) };
    }
    return {
      focus: { kind, id, title: x.title, eyebrow: 'Future profession · forecast', href: `/human-jobs/future/${id}`, total: x.caps.length, unit: x.caps.length === 1 ? 'capability' : 'capabilities', facts: [horizonLabel(x.horizon), x.industry].filter(Boolean), tone: 'spec' },
      stats: null,
      branches,
      branch,
      items: got.items,
      page: clampPage(page, got.total),
      pages: pages(got.total),
    };
  }
  return null;
}

/** Reads a focus from a compact string ("role.60", "capability.empathy", "market"). */
export function parseFocus(raw: string | undefined | null): { kind: GKind; id: string } {
  const s = String(raw ?? '');
  const dot = s.indexOf('.');
  const kind = (dot < 0 ? s : s.slice(0, dot)) as GKind;
  const id = dot < 0 ? '' : s.slice(dot + 1);
  if (!G_KINDS.includes(kind) || (kind !== 'market' && !id) || id.length > 400) return { kind: 'market', id: '' };
  return { kind, id };
}

// ---------- search (the big bar above the graph, and the search boxes' suggestion lists) ----------

export interface GHit {
  kind: GKind;
  id: string;
  label: string;
  meta: string;
}

/** Roles, capabilities, industries and future professions matching the text; popular ones when it is empty. */
export async function searchAll(raw: string, kinds: GKind[] = ['role', 'capability', 'industry', 'future', 'family'], per = 5): Promise<GHit[]> {
  const q = raw.trim().toLowerCase().slice(0, 60);
  const has = (k: GKind) => kinds.includes(k);
  const words = q.split(/\s+/).filter(Boolean);
  const match = (s: string) => words.every((w) => s.toLowerCase().includes(w));
  const rank = (s: string) => (s.toLowerCase().startsWith(q) ? 0 : 1);
  const [idx, inds, futures, roles] = await Promise.all([
    hxIndex(),
    has('industry') ? industryList() : Promise.resolve([]),
    has('future') ? listFutures() : Promise.resolve([]),
    has('role') ? searchRoles({ q: q || undefined, sort: q ? 'relevance' : 'growth', page: 1, size: per }) : Promise.resolve({ items: [] }),
  ]);
  const out: GHit[] = [];
  let roleItems = roles.items;
  // A profession that is not in the list under that exact name ("Product Designer") still gets close matches:
  // try each word on its own, the last one first (usually the job, e.g. "Designer").
  if (has('role') && !roleItems.length && words.length > 1) {
    const seen = new Set<number | string>();
    for (const w of [...words].reverse().filter((x) => x.length >= 3)) {
      const more = await searchRoles({ q: w, sort: 'relevance', page: 1, size: per });
      for (const r of more.items) if (!seen.has(r.id)) (seen.add(r.id), (roleItems = [...roleItems, r]));
      if (roleItems.length >= per) break;
    }
  }
  if (has('role')) for (const r of roleItems.slice(0, per)) out.push({ kind: 'role', id: String(r.id), label: r.title, meta: r.industry });
  if (has('capability'))
    out.push(
      ...idx.list
        .filter((c) => !q || match(c.name))
        .sort((a, b) => (q ? rank(a.name) - rank(b.name) : 0) || b.roles - a.roles || a.name.localeCompare(b.name))
        .slice(0, per)
        .map((c) => ({ kind: 'capability' as const, id: c.id, label: c.name, meta: idx.families.find((f) => f.id === c.family_id)?.name ?? 'Capability' })),
    );
  if (has('industry')) {
    const seen = new Map<string, { slug: string; name: string; n: number }>();
    for (const i of inds) {
      const cur = seen.get(i.industry_slug);
      seen.set(i.industry_slug, { slug: i.industry_slug, name: i.industry, n: (cur?.n ?? 0) + Number(i.n) });
    }
    out.push(
      ...[...seen.values()]
        .filter((i) => !q || match(i.name))
        .sort((a, b) => (q ? rank(a.name) - rank(b.name) : 0) || b.n - a.n)
        .slice(0, per)
        .map((i) => ({ kind: 'industry' as const, id: i.slug, label: i.name, meta: plural(i.n, 'role') })),
    );
  }
  if (has('family') && q)
    out.push(...idx.families.filter((f) => match(f.name)).slice(0, 3).map((f) => ({ kind: 'family' as const, id: f.id, label: f.name, meta: 'Capability family' })));
  if (has('future'))
    out.push(
      ...futures
        .filter((x) => !q || match(`${x.title} ${x.industry}`))
        .slice(0, q ? per : 3)
        .map((x) => ({ kind: 'future' as const, id: x.id, label: x.title, meta: `Future job · ${horizonLabel(x.horizon)}` })),
    );
  return out;
}
