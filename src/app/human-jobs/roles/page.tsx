import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ActiveFilters, CompareBox, CompareProvider, Pager } from '@/components/human/RoleFilters.tsx';
import { ExploreGraph } from '@/components/human/ExploreGraph.tsx';
import { LoadGate, Ready } from '@/components/human/LoadGate.tsx';
import { SuggestBox } from '@/components/human/SuggestBox.tsx';
import { parseFocus, type GKind } from '@/lib/human/graph.ts';
import { budget, roleGrowth, type RoleFilters } from '@/lib/human/store.ts';
import { cachedFacets, cachedGraph, cachedIndustries, cachedRoles } from '@/lib/human/cache.ts';
import { getGlobalMarketOverview } from '@/lib/human/projectIntelligence.ts';
import { parseRoleFilters } from '@/lib/human/params.ts';
import { CLASS_LABEL, OUTLOOK_LABEL, TIMELINE_LABEL, type Outlook } from '@/lib/human/mapping.ts';
import { FAMILIES, IMPORTANCE } from '@/lib/human/families.ts';
import { CAP_SEED_BY_ID } from '@/lib/human/capabilitySeed.ts';
import { rolePath } from '@/lib/roleSeo.ts';

export const metadata: Metadata = {
  title: 'Role Market · AI Outlook for 1,000+ Professions',
  description: 'Explore 2030 job outlook, AI exposure, human capabilities, and live jobs abroad across 1,000+ professions and industries.',
  alternates: { canonical: '/human-jobs/roles' },
  openGraph: {
    title: 'Role Market · AI Outlook for 1,000+ Professions | MadeVisa',
    description: 'Explore 2030 job outlook, AI exposure, human capabilities, and live jobs abroad across 1,000+ professions.',
    url: '/human-jobs/roles',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Role Market · AI Outlook for 1,000+ Professions | MadeVisa',
    description: 'Explore 2030 job outlook, AI exposure, human capabilities, and live jobs abroad across 1,000+ professions.',
  },
};
export const dynamic = 'force-dynamic';

const LABELS = {
  out: OUTLOOK_LABEL,
  cls: CLASS_LABEL,
  tl: TIMELINE_LABEL,
  ai: {
    low: 'Low AI exposure',
    medium: 'Medium AI exposure',
    high: 'High AI exposure',
    automation: 'High task automation',
    accountability: 'High human accountability',
    physical: 'Significant physical intervention',
  },
  imp: { essential: 'Essential', valuable: 'Highly valuable', complementary: 'Complementary' },
  edu: { nodegree: 'No degree required', degree: 'Degree or licence typical' },
} as Record<string, Record<string, string>>;

const tone = (o: Outlook): 'up' | 'flat' | 'down' => (o === 'growing' || o === 'specialized' ? 'up' : o === 'shrinking' || o === 'displaced' ? 'down' : 'flat');
const capName = (id: string) => CAP_SEED_BY_ID.get(id)?.name ?? id.replace(/-/g, ' ');
const famName = Object.fromEntries(FAMILIES.map((x) => [x.id, x.name]));

/** A part that could not load in time: says so in place and offers a retry (the rest of the page still shows). */
function PartSlow({ what, id }: { what: string; id: string }) {
  return (
    <div className="ha-empty lg-part">
      {what} is taking longer than usual.{' '}
      <a className="ha-link" href="">
        Reload
      </a>
      <Ready id={id} />
    </div>
  );
}

async function Head({ f, fKey }: { f: RoleFilters; fKey: string }) {
  const data = await budget('role market head', Promise.all([cachedFacets(fKey), cachedIndustries()]), 8000);
  if (!data) return <PartSlow what="Counting roles" id="head" />;
  const [facets, inds] = data;
  const indName = Object.fromEntries(inds.map((i) => [i.industry_slug, i.industry]));
  const caps = f.caps ?? [];
  const focus =
    f.industry?.length === 1
      ? { eyebrow: 'Industry', title: indName[f.industry[0]] ?? 'Industry' }
      : caps.length
        ? { eyebrow: caps.length > 1 ? 'Capabilities' : 'Capability', title: caps.slice(0, 3).map(capName).join(' + ') + (caps.length > 3 ? ` +${caps.length - 3}` : '') }
        : f.family?.length === 1
          ? { eyebrow: 'Capability family', title: famName[f.family[0]] }
          : f.q
            ? { eyebrow: 'Search', title: `“${f.q}”` }
            : f.outlook?.length === 1
              ? { eyebrow: 'Outlook', title: OUTLOOK_LABEL[f.outlook[0]] }
              : { eyebrow: 'Role market', title: 'All roles' };
  return (
    <header className="mk-head">
      <p className="mk-eyebrow">{focus.eyebrow}</p>
      <h2 className="mk-title">{focus.title}</h2>
      <p className="mk-meta">
        <span>
          {facets.total.toLocaleString('en-US')} {facets.total === 1 ? 'role' : 'roles'}
        </span>
        <span>
          {facets.industryCount} {facets.industryCount === 1 ? 'industry' : 'industries'}
        </span>
        <span className="up">{facets.total ? Math.round((facets.growing / facets.total) * 100) : 0}% growing</span>
      </p>
      <Ready id="head" />
    </header>
  );
}

async function Graph({ start }: { start: { kind: GKind; id: string; branch?: string; page?: number } }) {
  const [graph, liveStats] = await Promise.all([
    budget('role market graph', cachedGraph(start.kind, start.id, start.branch ?? '', start.page ?? 1), 8000),
    budget('role market stats', getGlobalMarketOverview(), 4000),
  ]);
  // Slow or empty: the explorer loads itself in the browser instead.
  return (
    <>
      <ExploreGraph key={`${start.kind}.${start.id}`} initial={graph ?? null} start={start} sync liveStats={liveStats ?? undefined} />
      <Ready id="graph" />
    </>
  );
}

async function List({ sp, fKey }: { sp: Record<string, string | undefined>; fKey: string }) {
  const data = await budget('role market list', Promise.all([cachedRoles(fKey), cachedIndustries()]), 8000);
  if (!data) return <PartSlow what="The role list" id="list" />;
  const [res, inds] = data;
  const f = parseRoleFilters(sp);
  const labels = {
    ...LABELS,
    c: Object.fromEntries((f.caps ?? []).map((c) => [c, capName(c)])),
    fam: famName,
    ind: Object.fromEntries(inds.map((i) => [i.industry_slug, i.industry])),
  };
  const pages = Math.max(1, Math.ceil(res.total / res.size));
  return (
    <section aria-label="Roles" className="mk-results">
      <ActiveFilters labels={labels} total={res.total} />
      <CompareProvider>
        {!res.items.length ? (
          <div className="ha-empty">
            No role matches every filter.{' '}
            <Link className="ha-link" href="/human-jobs/roles">
              Clear all
            </Link>
          </div>
        ) : null}
        <div className="mk-rows">
          {res.items.map((r) => {
            const g = roleGrowth(r.id);
            const t = tone(r.outlook);
            return (
              <article key={r.id} className="mk-row">
                <div className="mk-row-t">
                  <Link href={rolePath(r)}>{r.title}</Link>
                  <span>
                    {r.industry} · {r.level}
                    {Number(r.remote) ? ' · Remote' : ''}
                  </span>
                </div>
                <ul className="hsk-chips hsk-xs mk-row-caps" aria-label="Human capabilities">
                  {[...r.caps.filter((c) => c.picked), ...r.caps.filter((c) => !c.picked)].slice(0, 3).map((c) => (
                    <li key={c.id} className={c.picked ? 'picked' : ''}>
                      <Link href={`/human-jobs/capabilities/${c.id}`} title={IMPORTANCE[c.importance].label}>
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
                <span className={`mk-growth ${t}`}>
                  {g > 0 ? '+' : ''}
                  {g}%
                </span>
                <span className={`ha-pill ${t === 'flat' ? '' : t}`}>{OUTLOOK_LABEL[r.outlook]}</span>
                <CompareBox id={r.id} title={r.title} />
              </article>
            );
          })}
        </div>
        <Pager page={res.page} pages={pages} />
      </CompareProvider>
      <Ready id="list" />
    </section>
  );
}

export default async function RolesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const f = parseRoleFilters(sp);
  const fKey = JSON.stringify({ ...f, size: 20 });
  // The explorer starts from what the filters point at: one industry, capability or family on its own becomes the
  // focus; anything else is "this selection" of the market. From there it can be walked in place.
  const keys = Object.entries(sp).filter(([k, v]) => v && !['page', 'sort', 'x', 'b', 'p'].includes(k));
  const only = keys.length === 1 ? keys[0] : null;
  const single = only && !String(only[1]).includes(',') ? only : null;
  const start: { kind: GKind; id: string; branch?: string; page?: number } = sp.x
    ? { ...parseFocus(sp.x), branch: (sp.b ?? '').slice(0, 20) || undefined, page: Math.max(1, Number(sp.p) || 1) }
    : single?.[0] === 'ind'
      ? { kind: 'industry', id: String(single[1]) }
      : single?.[0] === 'c'
        ? { kind: 'capability', id: String(single[1]) }
        : single?.[0] === 'fam'
          ? { kind: 'family', id: String(single[1]) }
          : { kind: 'market', id: new URLSearchParams(keys.map(([k, v]) => [k, String(v)]).sort()).toString() };
  const what = start.kind === 'capability' ? capName(start.id) : start.kind === 'family' ? famName[start.id] : start.kind === 'industry' ? 'this industry' : keys.length ? 'your selection' : 'all roles';

  // The search is the main element: it shows at once (outside the loading gate) and a pick opens the role's page
  // with its outlook, AI impact, human skills, similar roles and future jobs.
  return (
    <>
      <section className="rm-hero" aria-label="Search your profession">
        <h1 className="rm-hero-t">Where is your profession heading?</h1>
        <SuggestBox
          kinds={['role']}
          per={8}
          size="lg"
          className="rm-hero-sg"
          placeholder="Type your profession, e.g. Product Designer"
          ariaLabel="Search your profession"
        />
        <p className="rm-hero-s">Outlook to 2030 · how AI changes it · human skills it needs · similar roles</p>
      </section>
    <LoadGate
      title={`Role Market · ${what}`}
      steps={[
        { id: 'head', label: `Counting ${what === 'all roles' ? '450+ roles' : `roles for ${what}`}` },
        { id: 'graph', label: 'Building the explorer and outlook charts' },
        { id: 'list', label: 'Loading the role list' },
      ]}
    >
      <Suspense fallback={null}>
        <Head f={f} fKey={fKey} />
      </Suspense>
      <Suspense fallback={null}>
        <Graph start={start} />
      </Suspense>
      <Suspense fallback={null}>
        <List sp={sp} fKey={fKey} />
      </Suspense>
    </LoadGate>
    </>
  );
}
