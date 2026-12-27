import Link from 'next/link';
import type { Metadata } from 'next';
import { currentUser } from '@/lib/session.ts';
import { listTables } from '@/lib/tables.ts';
import { getDb } from '@/lib/db.ts';
import { verifiedTraceForProducts } from '@/lib/trace/store.ts';
import { clientFacts, jobFromTable, type JobView } from '@/lib/jobView.ts';
import { DEMO_PROJECTS } from '@/lib/demoProjects.ts';
import { ProjectBox } from '@/components/ProjectBox.tsx';
import { CentralSearch } from '@/components/CentralSearch.tsx';
import { ExploreGraph } from '@/components/human/ExploreGraph.tsx';
import { EmpathyValueInfographic } from '@/components/human/EmpathyValueInfographic.tsx';
import { CounterRoll, FlipCard } from '@/components/MotionEffects.tsx';
import { cachedGraph } from '@/lib/human/cache.ts';
import { budget, hxIndex } from '@/lib/human/store.ts';
import { getGlobalMarketOverview, listProjectBlueprints } from '@/lib/human/projectIntelligence.ts';
import { listAssessments } from '@/lib/human/assessments.ts';
import { liveFees } from '@/lib/content/fees.ts';
import { ldScript, siteBase } from '@/lib/content/jsonld.ts';
import { faqJsonLd } from '@/lib/seo.ts';
import { money } from '@/lib/roles.ts';
import { allCountryNamesObject, countryNameOf, countryOptionsData, countrySlugOf, getLiveJobsList, getLiveJobsStats, visaRouteBriefs } from '@/lib/madevisaJobs.ts';
import { MadeVisaJobBoard } from '@/components/MadeVisaJobBoard.tsx';

export const metadata: Metadata = {
  title: { absolute: 'MadeVisa · Jobs Abroad, Visa Sponsorship & Role Market' },
  description:
    'Live jobs abroad straight from company careers pages with visa sponsorship, plus 1,000+ role outlooks, human capability tests, and project templates.',
  alternates: { canonical: '/' },
  openGraph: {
    title: 'MadeVisa · Jobs Abroad, Visa Sponsorship & Role Market',
    description:
      'Live jobs abroad straight from company careers pages with visa sponsorship, plus 1,000+ role outlooks, human capability tests, and project templates.',
    url: '/',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'MadeVisa · Jobs Abroad, Visa Sponsorship & Role Market',
    description:
      'Live jobs abroad straight from company careers pages with visa sponsorship, plus 1,000+ role outlooks and human capability tests.',
  },
};

export const dynamic = 'force-dynamic';

const RESEARCH_METHODS = [
  {
    name: 'Situational Judgment Tests (SJTs)',
    tag: 'Validated',
    front: 'Realistic workplace dilemmas with competing trade-offs and non-obvious consequences.',
    back: 'Scored against domain-expert behavioral rubrics across recognition, calibration, and constructive agency—never self-rated adjectives.',
  },
  {
    name: 'Cognitive Flexibility Tasks',
    tag: 'Validated',
    front: 'Mid-stream rule inversions and shifting constraints that expose rigid heuristics.',
    back: 'Measures how rapidly a person releases sunk-cost assumptions and identifies durable invariants when the operating environment changes.',
  },
  {
    name: 'Behavioral Trust & Cooperation Games',
    tag: 'Experimental',
    front: 'Multi-round shared-resource interactions testing reciprocity, boundaries, and repair.',
    back: 'Captures how individuals distinguish situational noise from bad faith and protect long-horizon collaborative value.',
  },
  {
    name: 'Assessment Center Simulations',
    tag: 'Validated',
    front: 'High-stakes leadership and operational triage exercises under incomplete information.',
    back: 'Evaluates reversible bet sizing, single-owner accountability, and calm alignment under acute time pressure.',
  },
  {
    name: 'Critical Incident Technique',
    tag: 'Validated',
    front: 'Structured analysis of concrete high-impact decisions and rejected alternatives.',
    back: 'Directly connected to our TRACE Human Contribution Index—requiring verifiable evidence of reasoning and authorship.',
  },
  {
    name: 'Observational & Consequence Drills',
    tag: 'Experimental',
    front: 'Contextual signal reading across cultures, stakeholders, and cascading failure modes.',
    back: 'Reveals how accurately people interpret indirect cues and sequence containment before speculation.',
  },
];

export default async function Home() {
  const [user, real, fees, graph, liveStats, idx, assessments, blueprints, mvJobs, mvStats] = await Promise.all([
    currentUser(),
    listTables({ sort: 'top', limit: 3 }),
    liveFees(),
    budget('home global graph', cachedGraph('market', '', '', 1), 4000),
    budget('home market overview', getGlobalMarketOverview(), 4000),
    hxIndex(),
    listAssessments(),
    listProjectBlueprints(),
    getLiveJobsList(),
    getLiveJobsStats(),
  ]);

  const [facts, traceMap] = await Promise.all([
    clientFacts(real.map((t) => t.product.owner_id)),
    real.length ? verifiedTraceForProducts(await getDb(), real.map((t) => t.product.id)) : Promise.resolve(new Map()),
  ]);

  const jobs: JobView[] = [
    ...real.map((t) => jobFromTable(t, facts.get(t.product.owner_id), Date.now(), traceMap.get(t.product.id))),
    ...DEMO_PROJECTS,
  ].slice(0, 3);

  const proHref = user ? '/tables?start=1&as=pro' : '/signup?as=pro';

  const capsByFamily = new Map<string, number>();
  for (const c of idx.list) {
    capsByFamily.set(c.family_id, (capsByFamily.get(c.family_id) ?? 0) + 1);
  }

  const stats = liveStats ?? {
    totalRoles: 1000,
    industriesCount: 100,
    capabilitiesCount: idx.list.length,
    familiesCount: idx.families.length,
    futureRolesCount: 60,
    growingPct: 68,
    openProjectsCount: real.length,
    openSeatsCount: 0,
    activeProsCount: 0,
    templatesCount: blueprints.length,
    assessmentsCount: assessments.length,
  };

  const featuredTemplates = blueprints
    .filter((b) => ['saas-product', 'ai-product', 'security-audit', 'market-research-strategy'].includes(b.slug))
    .concat(blueprints.slice(0, 4))
    .filter((b, i, arr) => arr.findIndex((x) => x.slug === b.slug) === i)
    .slice(0, 4);

  const faq: [string, string][] = [
    ['What is MadeVisa?', 'A global career platform combining live employer-direct jobs abroad and visa sponsorship guidance with human capabilities research, behavioral assessments, and multi-role project planning.'],
    ['How are capabilities measured?', 'Through situational judgment tests, cognitive flexibility tasks, trust games, and project-based TRACE Human Contribution evidence—clearly distinguishing self-reported, observed, and externally validated signals.'],
    ['How does the Project Planner work?', `Pick from ${stats.templatesCount.toLocaleString()} structured templates or describe a custom initiative to generate phases, deliverables, roles, required human capabilities, and a live hiring table.`],
    ['How do live multi-role projects work?', `One project table for your entire team with a flat ${fees.clientPct}% client fee, pros keeping ${100 - fees.proPct}%, and verified Human Insight Question proposals.`],
  ];

  const base = siteBase();
  const webAppLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'MadeVisa',
    url: base,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    description:
      'Global career platform combining employer-direct jobs abroad, visa sponsorship guides, 1,000+ AI role outlooks, behavioral assessments, and multi-role project planning.',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  };
  const topCountriesLd = mvStats.byCountry.slice(0, 12).map(([code], idx) => ({
    '@type': 'ListItem',
    position: idx + 1,
    name: `Jobs in ${countryNameOf(code)}`,
    url: `${base}/jobs/in/${countrySlugOf(code)}`,
  }));
  const itemListLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Explore MadeVisa',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Live Jobs Abroad', url: `${base}/jobs` },
      { '@type': 'ListItem', position: 2, name: 'Visa Sponsorship Jobs', url: `${base}/jobs/visa-sponsorship` },
      { '@type': 'ListItem', position: 3, name: 'Role Market (1,000+ Professions)', url: `${base}/human-jobs/roles` },
      { '@type': 'ListItem', position: 4, name: 'Human Capabilities Index', url: `${base}/human-jobs/capabilities` },
      { '@type': 'ListItem', position: 5, name: 'Behavioral Assessments', url: `${base}/assessments` },
      { '@type': 'ListItem', position: 6, name: 'Project Planner', url: `${base}/project-planner` },
      ...topCountriesLd.map((item, i) => ({ ...item, position: i + 7 })),
    ],
  };

  return (
    <div className="res-home">
      <script type="application/ld+json" dangerouslySetInnerHTML={ldScript(faqJsonLd(faq))} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldScript(webAppLd)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldScript(itemListLd)} />

      {/* 1. HERO — HUMAN CAPABILITIES RESEARCH */}
      <section className="res-hero">
        <div className="wrap res-hero-in">
          <div className="res-hero-copy">
            <h1>Understanding what makes humans valuable.</h1>
            <p className="res-hero-sub">
              An open research index of <strong className="tnum">{stats.capabilitiesCount.toLocaleString()}</strong> human capabilities,{' '}
              <strong className="tnum">{stats.totalRoles.toLocaleString()}</strong> evolving professions, interactive behavioral assessments,
              and structured project intelligence for the AI era.
            </p>
            <div className="res-hero-cta">
              <Link href="/human-jobs/capabilities" className="btn btn-orange btn-lg">
                Explore Human Capabilities
              </Link>
              <Link href="/assessments" className="btn btn-ink btn-lg">
                Discover Your Potential
              </Link>
              <Link href="/human-jobs/roles" className="btn btn-lg">
                Explore the Future of Work
              </Link>
            </div>
          </div>

          <div className="res-hero-search">
            <CentralSearch
              rolesCount={stats.totalRoles}
              capabilitiesCount={stats.capabilitiesCount}
              templatesCount={stats.templatesCount}
            />
          </div>
        </div>
      </section>

      {/* EDITORIAL INTERACTIVE INFOGRAPHIC DIRECTLY BELOW HERO */}
      <EmpathyValueInfographic />

      {/* LIVE RESEARCH METRICS STRIP */}
      <section className="res-metrics-band" aria-label="Live research database metrics">
        <div className="wrap res-metrics-grid">
          <Link href="/human-jobs/capabilities" className="res-metric">
            <strong className="tnum">
              <CounterRoll value={stats.capabilitiesCount} />
            </strong>
            <span>Human capabilities across {stats.familiesCount} families</span>
          </Link>
          <Link href="/human-jobs/roles" className="res-metric">
            <strong className="tnum">
              <CounterRoll value={stats.totalRoles} />
            </strong>
            <span>Professions across {stats.industriesCount} industries</span>
          </Link>
          <Link href="/assessments" className="res-metric">
            <strong className="tnum">
              <CounterRoll value={stats.assessmentsCount} />
            </strong>
            <span>Behavioral assessments &amp; lab exercises</span>
          </Link>
          <Link href="/project-planner" className="res-metric">
            <strong className="tnum">
              <CounterRoll value={stats.templatesCount} />
            </strong>
            <span>Structured project templates</span>
          </Link>
        </div>
      </section>

      {/* LIVE MADEVISA JOBS ABROAD (PRESERVED JOB-BOX CARDS) */}
      {mvJobs.jobs.length > 0 && (
        <section className="wrap res-sec mv-jobs-scope" aria-labelledby="mv-home-jobs-h">
          <div className="res-sec-head">
            <div>
              <h2 id="mv-home-jobs-h">Live Jobs Abroad</h2>
              <p className="res-sec-sub">
                Direct from company careers pages—filter by visa sponsorship, country, remote flexibility, and salary transparency.
              </p>
            </div>
            <div className="res-sec-right">
              <span className="count-chip tnum">{mvStats.total.toLocaleString('en-US')} Live roles</span>
              <Link href="/jobs/visa-sponsorship" className="btn btn-sm">
                Visa-sponsored ({mvStats.visa.toLocaleString('en-US')})
              </Link>
              <Link href="/jobs" className="btn btn-ink btn-sm">
                Browse all jobs →
              </Link>
            </div>
          </div>

          <MadeVisaJobBoard
            jobs={mvJobs.jobs}
            countryNames={allCountryNamesObject()}
            countries={countryOptionsData(mvStats.byCountry)}
            visaBriefs={visaRouteBriefs}
            compact
            limit={6}
            updated={mvJobs.updated}
          />
        </section>
      )}

      {/* 2. EXPLORE HUMAN CAPABILITIES */}
      <section className="wrap res-sec" aria-labelledby="res-caps-h">
        <div className="res-sec-head">
          <div>
            <h2 id="res-caps-h">Explore Human Capabilities</h2>
            <p className="res-sec-sub">
              Every capability is documented with observable behavioral indicators, AI exposure context, assessment methods, and deliberate practice pathways.
            </p>
          </div>
          <div className="res-sec-right">
            <span className="count-chip tnum">{stats.familiesCount} Research families</span>
            <Link href="/human-jobs/capabilities" className="btn btn-sm">
              View all {stats.capabilitiesCount.toLocaleString()} capabilities →
            </Link>
          </div>
        </div>

        <div className="res-fam-grid">
          {idx.families.slice(0, 9).map((fam) => {
            const count = capsByFamily.get(fam.id) ?? 0;
            return (
              <Link key={fam.id} href={`/human-jobs/capabilities?f=${fam.id}`} className="res-fam-card m-spot">
                <div className="res-fam-top">
                  <span className="res-fam-arrow" aria-hidden="true">→</span>
                  <span className="count-chip tnum">{count} capabilities</span>
                </div>
                <h3>{fam.name}</h3>
                <p>{fam.summary}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. MEASURE YOUR HUMAN CAPABILITIES */}
      <section className="res-band-tint" aria-labelledby="res-asmt-h">
        <div className="wrap res-sec">
          <div className="res-sec-head">
            <div>
              <h2 id="res-asmt-h">Measure Your Human Capabilities</h2>
              <p className="res-sec-sub">
                Skip personality quizzes. Test your judgment through situational dilemmas, rule shifts, trust games, and crisis triage—with concrete development drills.
              </p>
            </div>
            <div className="res-sec-right">
              <span className="count-chip tnum">{stats.assessmentsCount} Assessments</span>
              <Link href="/assessments" className="btn btn-ink btn-sm">
                Open development platform →
              </Link>
            </div>
          </div>

          <div className="res-asmt-grid">
            {assessments.slice(0, 6).map((a) => (
              <article key={a.id} className="res-asmt-card m-spot">
                <div className="res-asmt-top">
                  <span className={a.validationStatus === 'validated' ? 'asmt-val' : 'asmt-exp'}>
                    {a.validationStatus === 'validated' ? 'Validated' : 'Experimental'}
                  </span>
                  <span className="count-chip tnum">~{a.durationMinutes} min</span>
                </div>
                <h3>{a.title}</h3>
                <p>{a.summary}</p>
                <div className="res-asmt-foot">
                  <span>{a.methodology}</span>
                  <Link href={`/assessments/${a.slug}?start=1`} className="res-inline-link">
                    Launch →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. UNDERSTAND THE FUTURE OF WORK (PRESERVED ROLE MARKET GRAPH) */}
      <section className="wrap res-sec" aria-labelledby="res-fow-h">
        <div className="res-sec-head">
          <div>
            <h2 id="res-fow-h">Understand the Future of Work</h2>
            <p className="res-sec-sub">
              Explore how {stats.totalRoles.toLocaleString()} professions connect to human capabilities, AI exposure, and emerging roles. Click any node to drill in or expand fullscreen.
            </p>
          </div>
          <div className="res-sec-right">
            <span className="count-chip tnum">{stats.totalRoles.toLocaleString()} Professions</span>
            <Link href="/human-jobs/roles" className="btn btn-sm">
              Explore role market →
            </Link>
          </div>
        </div>

        <ExploreGraph
          initial={graph ?? null}
          start={{ kind: 'market', id: '' }}
          variant="landing"
          liveStats={stats}
        />
      </section>

      {/* 5. FOR ORGANIZATIONS — PROJECT INTELLIGENCE */}
      <section className="res-band-tint" aria-labelledby="res-org-h">
        <div className="wrap res-sec">
          <div className="res-sec-head">
            <div>
              <h2 id="res-org-h">Design capability-backed project teams.</h2>
              <p className="res-sec-sub">
                Start from an industry template or describe your initiative. Generate clear execution phases, required roles, essential human capabilities, and an actionable hiring table.
              </p>
            </div>
            <div className="res-sec-right">
              <span className="count-chip tnum">{stats.templatesCount.toLocaleString()} Project templates</span>
              <Link href="/project-planner" className="btn btn-orange btn-sm">
                Open Project Planner →
              </Link>
            </div>
          </div>

          <div className="res-org-grid">
            {featuredTemplates.map((bp) => (
              <Link key={bp.slug} href={`/project-planner?type=${encodeURIComponent(bp.slug)}`} className="res-org-card m-spot">
                <div className="res-org-top">
                  <h3>{bp.name}</h3>
                  <span className="count-chip tnum">{bp.roles.length} roles</span>
                </div>
                <p>{bp.summary}</p>
                <div className="pp-tpl-meta tnum">
                  <span>{bp.category}</span>
                  <span>·</span>
                  <span>~{bp.typicalWeeks}w</span>
                  <span>·</span>
                  <span>{money(bp.typicalBudgetCents)}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 6. OPEN PROJECTS (PRESERVED EXACT PROJECTBOX WORKSPACE) */}
      <section className="wrap res-sec" aria-labelledby="pj-title">
        <div className="res-sec-head">
          <div>
            <h2 id="pj-title">Open Projects</h2>
            <p className="res-sec-sub">
              Apply directly to specific roles with your reasoning and human judgment—no paid bids, transparent role budgets.
            </p>
          </div>
          <div className="res-sec-right">
            <span className="count-chip tnum">{jobs.length} Featured tables</span>
            <Link href="/tables" className="btn btn-sm">
              See all open projects →
            </Link>
          </div>
        </div>
        <div className="pb-grid">
          {jobs.map((j) => (
            <ProjectBox key={j.id} job={j} applyHref={j.example ? proHref : undefined} />
          ))}
        </div>
      </section>

      {/* 7. RESEARCH & METHODOLOGY */}
      <section className="res-band-tint" aria-labelledby="res-meth-h">
        <div className="wrap res-sec">
          <div className="res-sec-head">
            <div>
              <h2 id="res-meth-h">Research &amp; Methodology</h2>
              <p className="res-sec-sub">
                We separate self-perception from observed behavior and real-world project proof. Flip any method card to inspect how it works.
              </p>
            </div>
            <div className="res-sec-right">
              <span className="count-chip tnum">{RESEARCH_METHODS.length} Methods</span>
            </div>
          </div>

          <div className="res-meth-grid">
            {RESEARCH_METHODS.map((m) => (
              <FlipCard
                key={m.name}
                className="res-flip"
                front={
                  <div className="res-flip-face">
                    <span className={m.tag === 'Validated' ? 'asmt-val' : 'asmt-exp'}>{m.tag}</span>
                    <h3>{m.name}</h3>
                    <p>{m.front}</p>
                    <span className="res-flip-hint">Click to inspect scoring →</span>
                  </div>
                }
                back={
                  <div className="res-flip-face res-flip-back">
                    <h3>{m.name}</h3>
                    <p>{m.back}</p>
                    <span className="res-flip-hint">← Flip back</span>
                  </div>
                }
              />
            ))}
          </div>

          <div className="asmt-evidence-bar res-ev-bar">
            <div>
              <strong>1. Self-reported</strong>
              <span>Captures intent and reflection, but vulnerable to over-estimation. Treated as context only.</span>
            </div>
            <div>
              <strong>2. Observed performance</strong>
              <span>Captured directly in interactive SJTs, rule-shift labs, trust games, and crisis simulations.</span>
            </div>
            <div>
              <strong>3. Externally validated</strong>
              <span>Verified through TRACE Human Contribution evidence—deliverables, rejected alternatives, and client outcomes.</span>
            </div>
          </div>
        </div>
      </section>

      {/* 8. FINAL CTA */}
      <section className="wrap res-sec">
        <div className="res-final-cta">
          <div>
            <h2>The future of work needs a better understanding of people.</h2>
            <p>
              Explore human capabilities, benchmark your judgment in the lab, or structure your next multi-role initiative.
            </p>
          </div>
          <div className="res-final-btns">
            <Link href="/human-jobs/capabilities" className="btn btn-orange btn-lg">
              Explore Capabilities
            </Link>
            <Link href="/assessments" className="btn btn-ink btn-lg">
              Take an Assessment
            </Link>
            <Link href="/project-planner" className="btn btn-lg">
              Plan a Project
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
