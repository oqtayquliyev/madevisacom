import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { HumanJobsBrowser } from '@/components/HumanJobsBrowser.tsx';
import { ROLES as MARKET, careerText, type Role } from '@/lib/humanJobs.ts';
import { GROUP_COLOR, YEARS, change, industries, liveCounts, outlook, slugOf, type Live } from '@/lib/roleMarket.ts';
import { ROLES as CORE, lensFor } from '@/lib/roles.ts';
import { Spark } from '@/components/Spark.tsx';
import { IArrowUpRight, IUsers } from '@/components/Icons.tsx';
import { HxIcon } from '@/components/human/HxIcon.tsx';
import { CapTag } from '@/components/human/CapTag.tsx';
import { SkillChips } from '@/components/human/SkillChips.tsx';
import { IndustryCard } from '@/components/human/IndustryCard.tsx';
import { budget, capsForRoles, hxIndex, industryCaps, listFutures, roleBrief, roleCaps, seedMatchTitles, similarRoles } from '@/lib/human/store.ts';
import { FAMILIES } from '@/lib/human/families.ts';
import { CAPABILITY_SEED } from '@/lib/human/capabilitySeed.ts';
import { FUTURE_SEED } from '@/lib/human/futureSeed.ts';
import { COMBOS } from '@/lib/human/discover.ts';
import { ExploreGraph } from '@/components/human/ExploreGraph.tsx';
import { parseFocus } from '@/lib/human/graph.ts';
import { cachedGraph } from '@/lib/human/cache.ts';
import { CLASS_LABEL, OUTLOOK_LABEL } from '@/lib/human/mapping.ts';
import { IMPORTANCE, type Importance } from '@/lib/human/families.ts';
import { OpenRoleTableButton } from '@/components/human/OpenRoleTableButton.tsx';

// Role and industry views live on query URLs (?role=, ?industry=), so each gets its own title, description and
// canonical: without this every role page shared the overview's metadata and competed with it in search.
export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }): Promise<Metadata> {
  const sp = await searchParams;
  const role = sp.role ? MARKET.find((r) => String(r.id) === sp.role) : undefined;
  if (role) {
    const out = OUTLOOK_WORD[role.impact] ?? 'changing';
    return {
      title: `${role.title} jobs 2026–2030: outlook, skills and AI impact`,
      description: `${role.title} in ${role.industry}: demand is ${out}. See the 2026–2030 outlook, the human capabilities the role needs, AI exposure, related roles and open remote projects.`.slice(0, 300),
      alternates: { canonical: `/human-jobs?role=${role.id}` },
      openGraph: { title: `${role.title}: outlook to 2030 · MadeVisa`, description: `Demand outlook, human skills and AI impact for ${role.title}.` },
    };
  }
  if (sp.industry) {
    const ind = industries({ seats: new Map(), pros: new Map() }).find((i) => i.slug === sp.industry);
    if (ind)
      return {
        title: `${ind.name} remote jobs and roles: 2026–2030 outlook`,
        description: `${ind.roles.length} remote roles in ${ind.name}, ${ind.expanding} of them growing. Demand outlook, the human capabilities each role needs, and open projects to hire for or join.`,
        alternates: { canonical: `/human-jobs?industry=${ind.slug}` },
      };
  }
  return {
    title: 'Human Advantage Explorer · What makes you valuable in a world of AI?',
    description: 'Explore 570+ human capabilities across every industry, find the professions that need your combination of strengths, and investigate jobs that could emerge as AI reshapes work.',
    alternates: { canonical: '/human-jobs' },
  };
}
const OUTLOOK_WORD: Record<string, string> = {
  'Likely to expand': 'growing',
  'Highly specialized': 'strong for specialists',
  'Relatively stable': 'stable',
  'Insufficient evidence': 'still unclear',
  'Likely to contract': 'shrinking',
  'May disappear in some industries': 'at risk in some industries',
};
export const dynamic = 'force-dynamic';

const pct = (n: number) => `${n > 0 ? '+' : ''}${n}%`;
const DEMAND: Record<string, { label: string; tone: string }> = {
  'Likely to expand': { label: 'Growing', tone: 'up' },
  'Highly specialized': { label: 'Specialist demand', tone: 'up' },
  'Relatively stable': { label: 'Stable', tone: 'flat' },
  'Insufficient evidence': { label: 'Unclear', tone: 'flat' },
  'Likely to contract': { label: 'Shrinking', tone: 'down' },
  'May disappear in some industries': { label: 'At risk', tone: 'down' },
};
const EXPO: Record<string, number> = { Low: 1, Moderate: 2, High: 3, 'Very high': 4 };
const EVID: Record<string, number> = { 'None found': 0, Weak: 1, Moderate: 2, Strong: 3 };

export default async function HumanJobsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  if (sp.view === 'research') return <HumanJobsBrowser />;
  // The industry grid with its search and sort now lives on Industry Outlook; keep old links working.
  if (sp.q || sp.group || sp.sort) redirect(`/human-jobs/industries?${new URLSearchParams(Object.entries(sp).filter((e): e is [string, string] => Boolean(e[1]))).toString()}`);
  // Live seat and professional counts are a bonus: never let them hold the page.
  const live = (await budget('live counts', liveCounts(), 2500)) ?? { seats: new Map<string, number>(), pros: new Map<string, number>() };
  const role = sp.role ? MARKET.find((r) => String(r.id) === sp.role) : undefined;
  if (role) return <RoleDetail r={role} live={live} />;
  const all = industries(live);
  const industry = sp.industry ? all.find((i) => i.slug === sp.industry) : undefined;
  if (industry) return <IndustryView ind={industry} live={live} />;
  // Overview and Role Market showed the same thing: the plain address now opens Role Market. Shared explorer
  // views (?x=…) still open here.
  if (!sp.x) redirect('/human-jobs/roles');
  return <Overview live={live} sp={sp} />;
}

// ---------- overview: the Human Advantage Explorer ----------

async function Overview({ live, sp }: { live: Live; sp: Record<string, string | undefined> }) {
  // The explorer comes first: the whole market (or a shared view, ?x=role.60&b=caps&p=2), walkable in place.
  const start = { ...parseFocus(sp.x), branch: (sp.b ?? '').slice(0, 20) || undefined, page: Math.max(1, Number(sp.p) || 1) };
  // The overview never waits long on the database: if it is slow, it shows the built-in taxonomy and forecasts,
  // and the explorer loads itself in the browser.
  const [db, graph] = await Promise.all([
    budget('overview data', Promise.all([hxIndex(), listFutures()]), 3000),
    budget('overview graph', cachedGraph(start.kind, start.id, start.branch ?? '', start.page), 3000),
  ]);
  const families = db
    ? db[0].families
    : FAMILIES.map((f) => ({ ...f, count: CAPABILITY_SEED.filter((c) => c.familyId === f.id).length }));
  const capCount = db ? db[0].list.length : CAPABILITY_SEED.length;
  const futures = db ? db[1] : FUTURE_SEED;
  const idx = { families, list: { length: capCount } };
  const inds = industries(live);
  const roleCount = new Set(MARKET.filter((r) => r.type !== 'Reclassified').map((r) => r.title)).size;
  const combos = COMBOS.map((c) => ({ ...c, titles: seedMatchTitles([...c.caps], 3) }));
  const topInd = [...inds].sort((a, b) => change(b.series) - change(a.series)).slice(0, 6);
  return (
    <>
      <div className="ha">
        <ExploreGraph initial={graph ?? null} start={start} sync />
        <section className="ha-hero">
          <div>
            <p className="ha-eyebrow">The future of human work</p>
            <h1 className="ha-h1">What makes you valuable in a world of AI?</h1>
            <p className="ha-lead">Explore the human capabilities that create value across industries, discover careers that match your strengths, and investigate professions that could emerge in the years ahead.</p>
            <div className="ha-ctas">
              <Link className="btn btn-ink btn-lg" href="/human-jobs/capabilities">
                Explore Human Capabilities <HxIcon name="arrowRight" size={16} />
              </Link>
              <Link className="btn btn-lg" href="/human-jobs/future">
                Discover Future Jobs
              </Link>
            </div>
          </div>
          <dl className="ha-hero-stats">
            <div>
              <dt>Human capabilities</dt>
              <dd>{idx.list.length}</dd>
            </div>
            <div>
              <dt>Capability families</dt>
              <dd>{idx.families.length}</dd>
            </div>
            <div>
              <dt>Roles researched</dt>
              <dd>{roleCount}</dd>
            </div>
            <div>
              <dt>Future professions</dt>
              <dd>{futures.length}</dd>
            </div>
          </dl>
        </section>

        <section className="ha-paths" aria-label="Three ways to explore">
          <Link href="/human-jobs/industries" className="ha-path">
            <span className="ha-path-k">
              <span className="ha-path-ico">
                <HxIcon name="briefcase" size={18} />
              </span>
              A · By industry
            </span>
            <h3>Explore by industry</h3>
            <p>Discover roles across {inds.length} industries and see how each profession is changing.</p>
            <span className="ha-path-mini">
              {topInd.slice(0, 4).map((i) => (
                <span key={i.slug}>{i.name}</span>
              ))}
            </span>
            <span className="ha-path-go">
              Industry outlook <HxIcon name="arrowRight" size={15} />
            </span>
          </Link>
          <Link href="/human-jobs/capabilities" className="ha-path ha-path-ember">
            <span className="ha-path-k">
              <span className="ha-path-ico">
                <HxIcon name="heart" size={18} />
              </span>
              B · By human capabilities
            </span>
            <h3>Explore by human capabilities</h3>
            <p>Select the capabilities you have or want to develop. Professions that need that combination come first.</p>
            <span className="ha-path-mini">
              {idx.families.slice(0, 4).map((f) => (
                <span key={f.id}>{f.name}</span>
              ))}
            </span>
            <span className="ha-path-go">
              Explore capabilities <HxIcon name="arrowRight" size={15} />
            </span>
          </Link>
          <Link href="/human-jobs/future" className="ha-path ha-path-violet">
            <span className="ha-path-k">
              <span className="ha-path-ico">
                <HxIcon name="telescope" size={18} />
              </span>
              C · The future
            </span>
            <h3>Explore the future</h3>
            <p>Emerging and speculative professions that may appear as AI and automation reshape industries. Clearly labelled as forecasts.</p>
            <span className="ha-path-mini">
              {futures.slice(0, 3).map((f) => (
                <span key={f.id}>{f.title}</span>
              ))}
            </span>
            <span className="ha-path-go">
              Jobs that don’t exist yet <HxIcon name="arrowRight" size={15} />
            </span>
          </Link>
        </section>

        <section className="ha-box" style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between', background: 'var(--mist)', border: 0 }}>
          <div>
            <h2 className="ha-h3">Not sure where to start?</h2>
            <p className="ha-muted" style={{ margin: '4px 0 0' }}>Discover Your Fit takes a minute: pick your strengths, how you like to work, and see matching professions with the reasons.</p>
          </div>
          <Link className="btn btn-ink" href="/human-jobs/discover">
            <HxIcon name="user" size={16} /> Discover your fit
          </Link>
        </section>

        <section>
          <div className="ha-sec-head">
            <div>
              <h2 className="ha-h2">Fifteen families of human capability</h2>
              <p>Each family opens into individual, searchable capabilities with definitions and the roles where they matter.</p>
            </div>
            <Link className="ha-link" href="/human-jobs/capabilities">
              All {idx.list.length} capabilities
            </Link>
          </div>
          <div className="ha-fams">
            {idx.families.map((f) => (
              <Link key={f.id} href={`/human-jobs/capabilities?f=${f.id}`} className="ha-fam">
                <span className="ha-fico" style={{ ['--fc' as string]: f.color }}>
                  <HxIcon name={f.icon} size={16} />
                </span>
                <span>
                  <b>{f.name}</b>
                  <span>
                    {f.count} capabilities · {f.summary}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section>
          <div className="ha-sec-head">
            <div>
              <h2 className="ha-h2">Capability combinations</h2>
              <p>Specialised careers often sit where several capabilities meet. Matches below come from the role database, not from keywords.</p>
            </div>
          </div>
          <div className="ha-combos">
            {combos.map((c) => (
              <Link key={c.name} href={`/human-jobs/discover?c=${c.caps.join(',')}&step=4`} className="ha-combo">
                <span className="ha-combo-caps">
                  {c.name.split(' + ').map((p, i) => (
                    <span key={p}>
                      {i ? <i>+ </i> : null}
                      {p}
                    </span>
                  ))}
                </span>
                <p>{c.why}</p>
                <span className="ha-combo-roles">{c.titles.length ? `Top matches: ${c.titles.join(', ')}` : 'No mapped roles yet'}</span>
              </Link>
            ))}
          </div>
        </section>

        <section>
          <div className="ha-sec-head">
            <div>
              <h2 className="ha-h2">Fastest-growing industries</h2>
              <p>Outlook index (2026 = 100) from each role’s labour-market forecast. Not a count of jobs.</p>
            </div>
            <Link className="ha-link" href="/human-jobs/industries">
              All {inds.length} industries
            </Link>
          </div>
          <div className="rm-grid">
            {topInd.map((i) => (
              <IndustryCard key={i.slug} i={i} />
            ))}
          </div>
        </section>
        <p className="rm-note">
          MadeVisa explains why human involvement matters in each job. It does not claim that AI cannot do these things. <Link href="/human-jobs/methodology">Methodology and sources</Link>
        </p>
      </div>
    </>
  );
}

// ---------- industry detail ----------

function RoleCard({ r, live, skills }: { r: Role; live: Live; skills: { id: string; name: string }[] }) {
  const s = outlook(r);
  const c = CORE[lensFor(r.title)].color;
  const d = DEMAND[r.impact] ?? DEMAND['Insufficient evidence'];
  const seats = live.seats.get(r.title.toLowerCase()) ?? 0;
  const pros = live.pros.get(r.title.toLowerCase()) ?? 0;
  return (
    <article className="rc" style={{ ['--c' as string]: c }}>
      <Link href={`/human-jobs?role=${r.id}`} className="rc-main">
        <span className="rc-top">
          <span className="rc-logo">{r.title[0]}</span>
          <span className="rc-id">
            <b>{r.title}</b>
            <i>
              {r.level} · {r.freelance ? 'Freelance-friendly' : 'Remote'}
            </i>
          </span>
          <span className={`rc-pill ${d.tone}`}>{d.label}</span>
        </span>
        <span className="rc-mid">
          <Meter label="AI exposure" value={EXPO[r.exposure]} max={4} />
          <Meter label="Evidence" value={EVID[r.employerEvidence]} max={3} />
          <span className="rc-spark">
            <Spark values={s} width={96} height={34} color={c} />
            <b className={change(s) > 0 ? 'up' : change(s) < 0 ? 'down' : ''}>{pct(change(s))}</b>
          </span>
        </span>
      </Link>
      {skills.length ? (
        <div style={{ padding: '0 16px 10px' }}>
          <SkillChips skills={skills} max={3} size="xs" />
        </div>
      ) : null}
      <footer className="rc-foot">
        <span>
          {seats} open · {pros} pros
        </span>
        <Link href={`/submit?role=${encodeURIComponent(r.title)}`} className="rc-cta">
          Start a table <IArrowUpRight size={15} />
        </Link>
      </footer>
    </article>
  );
}

function Meter({ label, value, max }: { label: string; value: number; max: number }) {
  return (
    <span className="meter">
      <i>{label}</i>
      <span>
        {Array.from({ length: max }, (_, k) => (
          <b key={k} className={k < value ? 'on' : ''} />
        ))}
      </span>
    </span>
  );
}

async function IndustryView({ ind, live }: { ind: ReturnType<typeof industries>[number]; live: Live }) {
  const c = GROUP_COLOR[ind.group] ?? '#3b5bdb';
  const roles = [...ind.roles].sort((a, b) => change(outlook(b)) - change(outlook(a)));
  const [caps, top] = (await budget('industry view', Promise.all([capsForRoles(roles.map((r) => r.id), 3), industryCaps(ind.slug, 10)]), 5000)) ?? [new Map<number, { id: string; name: string }[]>(), []];
  return (
    <>
      <div className="section rm">
        <Link href="/human-jobs/industries" className="rm-back">
          ← All industries
        </Link>
        <header className="rm-ind">
          <span className="rm-logo rm-logo-lg" style={{ background: `color-mix(in srgb, ${c} 12%, #fff)`, color: c }}>
            {ind.name[0]}
          </span>
          <div className="rm-ind-t">
            <p style={{ color: c }}>{ind.group}</p>
            <h1>{ind.name}</h1>
          </div>
          <dl className="rm-kpis">
            <div>
              <dt>Remote roles</dt>
              <dd>{ind.roles.length}</dd>
            </div>
            <div>
              <dt>Growing</dt>
              <dd className="up">{ind.expanding}</dd>
            </div>
            <div>
              <dt>Open seats</dt>
              <dd>{ind.openSeats}</dd>
            </div>
          </dl>
          <span className="rm-ind-spark">
            <Spark values={ind.series} width={220} height={64} color={c} />
            <i>
              Outlook 2026–2030 <b className="up">{pct(change(ind.series))}</b>
            </i>
          </span>
        </header>
        {top.length ? (
          <section className="ha-box">
            <div className="ha-sec-head" style={{ marginBottom: 10 }}>
              <div>
                <h2 className="ha-h3">Human capabilities that matter most in {ind.name.toLowerCase()}</h2>
                <p>Weighted across every researched role in this industry, including on-site roles.</p>
              </div>
              <Link className="ha-link" href={`/human-jobs/roles?industry=${ind.slug}`}>
                Filter roles in this industry
              </Link>
            </div>
            <div className="ha-taglist">
              {top.map((t) => (
                <CapTag key={t.id} id={t.id} name={t.name} note={`${t.roles} role${t.roles === 1 ? '' : 's'} in ${ind.name}`} />
              ))}
            </div>
          </section>
        ) : null}
        <div className="rc-grid">
          {roles.map((r) => (
            <RoleCard key={r.id} r={r} live={live} skills={caps.get(r.id) ?? []} />
          ))}
        </div>
      </div>
    </>
  );
}

// ---------- role detail ----------

function beyond2035(r: Role): string {
  switch (r.career) {
    case 'Enter':
      return 'Demand is expected to hold or grow. The work centres on what the professional owns, with AI handling more of the preparation.';
    case 'Specialize':
      return 'Fewer generalist positions. Specialists in complex cases, regulated work or client relationships remain.';
    case 'Transition away':
      return 'The routine core is largely automated. Remaining work concentrates on review, exceptions and client contact, with far fewer people.';
    case 'Watch, do not bet on it yet':
      return 'Uncertain. The work may become a distinct job, or be absorbed by existing roles.';
    default:
      return 'The title survives with different tasks: more judgment, verification and client work, less routine production.';
  }
}
const WORKFORCE: Record<string, { label: string; tone: string; text: string }> = {
  growing: { label: 'Likely to expand', tone: 'up', text: 'Employment in this role is expected to grow.' },
  specialized: { label: 'Becoming more specialized', tone: 'up', text: 'Demand concentrates on specialists.' },
  stable: { label: 'Likely to remain stable', tone: '', text: 'Headcount is expected to hold while tasks change.' },
  unclear: { label: 'Insufficient evidence', tone: '', text: 'There is not enough evidence to forecast employment.' },
  shrinking: { label: 'Likely to contract', tone: 'down', text: 'Fewer people are likely to be needed for the same output.' },
  displaced: { label: 'At risk in some settings', tone: 'down', text: 'The role may disappear in some industries.' },
};

async function RoleDetail({ r, live }: { r: Role; live: Live }) {
  const s = outlook(r);
  const c = CORE[lensFor(r.title)].color;
  const d = DEMAND[r.impact] ?? DEMAND['Insufficient evidence'];
  const seats = live.seats.get(r.title.toLowerCase()) ?? 0;
  const pros = live.pros.get(r.title.toLowerCase()) ?? 0;
  const skills = r.skills.split(/,\s*/).filter(Boolean);
  // Capability sections need the database; the rest of the page does not. If it is slow, render without them.
  const loaded = await budget(
    'role detail',
    Promise.all([
      roleBrief(r.id),
      roleCaps(r.id),
      r.type === 'Reclassified' ? Promise.resolve([]) : similarRoles(r.id, { limit: 6 }),
      r.type === 'Reclassified' ? Promise.resolve([]) : similarRoles(r.id, { otherGroups: true, limit: 6 }),
    ]),
    6000,
  );
  const [brief, caps, related, alternative] = loaded ?? [undefined, [], [], []];
  const byImp = (i: Importance) => caps.filter((x) => x.importance === i);
  const mine = new Set(caps.map((x) => x.capability_id));
  // Career development: capabilities that recur in related, growing roles but are not part of this one yet.
  const develop = new Map<string, number>();
  const relCaps = (related.length ? await budget('related capabilities', capsForRoles(related.map((x) => x.id), 8), 3000) : null) ?? new Map<number, { id: string; name: string }[]>();
  for (const x of related)
    if (x.outlook === 'growing' || x.outlook === 'specialized' || x.outlook === 'stable') for (const k of relCaps.get(x.id) ?? []) if (!mine.has(k.id)) develop.set(`${k.id}|${k.name}`, (develop.get(`${k.id}|${k.name}`) ?? 0) + 1);
  const devList = [...develop.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k]) => ({ id: k.split('|')[0], name: k.split('|')[1] }));
  const wf = WORKFORCE[brief?.outlook ?? 'stable'] ?? WORKFORCE.stable;
  return (
    <>
      <div className="section rm rd" style={{ ['--c' as string]: c }}>
        <Link href={`/human-jobs?industry=${slugOf(r.industry)}`} className="rm-back">
          ← {r.industry}
        </Link>
        <header className="rd-head">
          <span className="rc-logo rd-logo">{r.title[0]}</span>
          <div className="rd-id">
            <h1>{r.title}</h1>
            <p>
              {r.industry} · {r.level} {r.remote ? '· Remote' : '· On site'} {r.freelance ? '· Freelance-friendly' : ''}
            </p>
            <p style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
              {brief ? <span className={`ha-pill${brief.classification === 'speculative' ? ' spec' : ''}`}>{CLASS_LABEL[brief.classification]}</span> : null}
              {brief ? <span className={`ha-pill ${wf.tone}`}>{OUTLOOK_LABEL[brief.outlook]}</span> : null}
              <span className="ha-pill">AI exposure: {r.exposure}</span>
              <span className="ha-pill">Employer evidence: {r.employerEvidence}</span>
            </p>
          </div>
          <div className="rd-cta">
            <Link className="btn btn-ink" href={`/project-planner?role=${encodeURIComponent(r.title)}`}>
              Plan a project with this role
            </Link>
            <OpenRoleTableButton roleId={r.id} title={r.title} />
            <Link className="btn" href={`/pros?q=${encodeURIComponent(r.title)}`}>
              <IUsers size={16} /> Find professionals
            </Link>
          </div>
        </header>

        <div className="rd-kpis">
          <div className="rd-kpi rd-kpi-chart">
            <span className="rm-k">Demand outlook</span>
            <span className={`rc-pill ${d.tone}`}>{d.label}</span>
            <Spark values={s} width={260} height={70} color={c} />
            <span className="rd-years">
              {YEARS.map((y) => (
                <i key={y}>{y}</i>
              ))}
            </span>
          </div>
          <div className="rd-kpi">
            <span className="rm-k">AI exposure</span>
            <Gauge value={EXPO[r.exposure]} max={4} color={c} />
            <b>{r.exposure}</b>
          </div>
          <div className="rd-kpi">
            <span className="rm-k">Employer evidence</span>
            <Gauge value={EVID[r.employerEvidence]} max={3} color={c} />
            <b>{r.employerEvidence}</b>
          </div>
          <div className="rd-kpi">
            <span className="rm-k">On MadeVisa</span>
            <span className="rd-live">
              <b>{seats}</b> open seats
            </span>
            <span className="rd-live">
              <b>{pros}</b> professionals
            </span>
          </div>
        </div>

        <div className="rd-split">
          <div className="rd-col rd-ai">
            <span className="rd-col-k">What AI does</span>
            <p>{r.ai}</p>
          </div>
          <div className="rd-col rd-human">
            <span className="rd-col-k">What the professional owns</span>
            <p>{r.human}</p>
          </div>
          <div className="rd-col rd-verify">
            <span className="rd-col-k">What the professional checks</span>
            <p>{r.verify}</p>
          </div>
        </div>

        {caps.length ? (
          <section aria-labelledby="caps-h">
            <div className="ha-sec-head">
              <div>
                <h2 id="caps-h" className="rd-h2">
                  Human capabilities required
                </h2>
                <p>Click a capability for its definition and other jobs where it matters.</p>
              </div>
              <Link className="ha-link" href={`/human-jobs/discover?c=${caps.slice(0, 6).map((x) => x.capability_id).join(',')}&step=4`}>
                Find roles with the same strengths
              </Link>
            </div>
            <div className="ha-box ha-capimp">
              {(['essential', 'valuable', 'complementary'] as Importance[]).map((imp) =>
                byImp(imp).length ? (
                  <div key={imp} className="ha-capimp-row">
                    <div>
                      <span className={`ha-imp ${imp}`}>{IMPORTANCE[imp].label}</span>
                      <span className="ha-muted" style={{ fontSize: '0.78rem' }}>
                        {IMPORTANCE[imp].text}
                      </span>
                    </div>
                    <div>
                      <div className="ha-taglist">
                        {byImp(imp).map((x) => (
                          <CapTag key={x.capability_id} id={x.capability_id} name={x.cap.name} importance={imp} note={x.explanation} />
                        ))}
                      </div>
                      {imp !== 'complementary' ? (
                        <ul>
                          {byImp(imp).slice(0, 3).map((x) => (
                            <li key={x.capability_id}>
                              <b>{x.cap.name}:</b> {x.explanation}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  </div>
                ) : null,
              )}
            </div>
          </section>
        ) : null}

        <section aria-labelledby="evo-h">
          <h2 id="evo-h" className="rd-h2">
            Future evolution
          </h2>
          <div className="ha-tl">
            {[
              { k: 'Today', tag: 'Observed', t: r.automation.now, cls: 'obs' },
              { k: '2027', tag: 'Forecast', t: r.automation.by2027, cls: 'proj' },
              { k: '2030', tag: 'Forecast', t: r.automation.by2030, cls: 'proj' },
              { k: '2035 and beyond', tag: 'Scenario', t: beyond2035(r), cls: 'proj' },
            ].map((x) => (
              <div key={x.k} className={x.cls}>
                <span className="ha-tl-k">{x.tag}</span>
                <b>{x.k}</b>
                <p>{x.t}</p>
              </div>
            ))}
          </div>
          <p className="ha-muted" style={{ marginTop: 8 }}>
            Observed developments come from current practice and employer evidence. Forecasts and scenarios are researcher interpretations. <Link className="ha-link" href="/human-jobs/methodology">Methodology</Link>
          </p>
        </section>

        <div className="rd-two">
          <section>
            <h2>Workforce impact</h2>
            <p>
              <span className={`ha-pill ${wf.tone}`}>{wf.label}</span> {wf.text} Survival of the title: {r.survival.toLowerCase()}.
            </p>
            {r.note ? <p className="ha-muted">{r.note}</p> : null}
            <h2>A day in this role</h2>
            <p>{r.daily}</p>
            <h2>Professional skills</h2>
            <ul className="rd-chips">
              {skills.map((k) => (
                <li key={k}>{k}</li>
              ))}
            </ul>
            {devList.length ? (
              <>
                <h2>Capabilities to develop</h2>
                <p className="ha-muted" style={{ marginTop: 0 }}>Common in related roles with a stable or growing outlook, and not yet part of this one.</p>
                <div className="ha-taglist">
                  {devList.map((x) => (
                    <CapTag key={x.id} id={x.id} name={x.name} />
                  ))}
                </div>
              </>
            ) : null}
          </section>
          <aside className="rd-advice">
            <span className="rm-k">Career outlook</span>
            <p>{careerText(r)}</p>
            <p className="ha-muted" style={{ fontSize: '0.84rem' }}>
              {r.entry}
            </p>
            <Link className="btn btn-sm" href="/pro/setup">
              Offer this role
            </Link>
          </aside>
        </div>

        {related.length ? (
          <section id="transitions" style={{ scrollMarginTop: 80 }}>
            <div className="ha-sec-head">
              <div>
                <h2 className="rd-h2">Related roles</h2>
                <p>Recommended by shared human capabilities, not by similar job titles.</p>
              </div>
              <Link className="ha-link" href={`/human-jobs/compare?roles=${[r.id, ...related.slice(0, 2).map((x) => x.id)].join(',')}`}>
                Compare capabilities
              </Link>
            </div>
            <ul className="ha-mini-roles">
              {related.map((x) => (
                <li key={x.id}>
                  <Link href={`/human-jobs?role=${x.id}`}>
                    <b>{x.title}</b>
                    <span>
                      {x.industry} · {x.shared} shared capabilit{x.shared === 1 ? 'y' : 'ies'} · {OUTLOOK_LABEL[x.outlook]}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {alternative.length ? (
          <section>
            <div className="ha-sec-head">
              <div>
                <h2 className="rd-h2">Alternative careers in other industries</h2>
                <p>Completely different industries where the same human capabilities create value.</p>
              </div>
            </div>
            <ul className="ha-mini-roles">
              {alternative.map((x) => (
                <li key={x.id}>
                  <Link href={`/human-jobs/compare?roles=${r.id},${x.id}`}>
                    <b>{x.title}</b>
                    <span>
                      {x.industry} · shares {x.sharedCaps.slice(0, 2).map((id) => caps.find((k) => k.capability_id === id)?.cap.name ?? id).join(', ')}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </>
  );
}

function Gauge({ value, max, color }: { value: number; max: number; color: string }) {
  const f = Math.max(0, Math.min(1, value / max));
  const a = Math.PI * (1 - f);
  const x = 50 + 40 * Math.cos(a);
  const y = 50 - 40 * Math.sin(a);
  return (
    <svg className="gauge" viewBox="0 0 100 56" width="120" height="68" aria-hidden="true">
      <path d="M10 50 A40 40 0 0 1 90 50" fill="none" stroke="#ececf0" strokeWidth="9" strokeLinecap="round" />
      {f > 0 ? <path d={`M10 50 A40 40 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}`} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" /> : null}
    </svg>
  );
}
