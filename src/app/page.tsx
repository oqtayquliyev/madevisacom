import Link from 'next/link';
import type { Metadata } from 'next';
import { currentUser } from '@/lib/session.ts';
import { listTables } from '@/lib/tables.ts';
import { getDb } from '@/lib/db.ts';
import { verifiedTraceForProducts } from '@/lib/trace/store.ts';
import { clientFacts, jobFromTable, type JobView } from '@/lib/jobView.ts';
import { DEMO_PROJECTS } from '@/lib/demoProjects.ts';
import { ProjectBox } from '@/components/ProjectBox.tsx';
import { ExploreGraph } from '@/components/human/ExploreGraph.tsx';
import { cachedGraph } from '@/lib/human/cache.ts';
import { budget, hxIndex } from '@/lib/human/store.ts';
import { getGlobalMarketOverview, listProjectBlueprints } from '@/lib/human/projectIntelligence.ts';
import { listAssessments } from '@/lib/human/assessments.ts';
import { liveFees } from '@/lib/content/fees.ts';
import { ldScript, siteBase } from '@/lib/content/jsonld.ts';
import { faqJsonLd } from '@/lib/seo.ts';
import { allCountryNamesObject, countryNameOf, countryOptionsData, countrySlugOf, getLiveJobsList, getLiveJobsStats, visaRouteBriefs } from '@/lib/madevisaJobs.ts';
import { MadeVisaJobBoard } from '@/components/MadeVisaJobBoard.tsx';

export const metadata: Metadata = {
  title: { absolute: 'MadeVisa · Jobs Abroad, Future of Work & Open Projects' },
  description:
    'Find live jobs abroad straight from employer careers pages with visa sponsorship, explore how 1,000+ roles evolve with AI, and join paid multi-role project tables.',
  alternates: { canonical: '/' },
  openGraph: {
    title: 'MadeVisa · Jobs Abroad, Future of Work & Open Projects',
    description:
      'Live jobs abroad straight from employer careers pages with visa sponsorship, AI-era role market intelligence, and paid multi-role project tables.',
    url: '/',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'MadeVisa · Jobs Abroad, Future of Work & Open Projects',
    description:
      'Live jobs abroad, visa sponsorship, 1,000+ evolving roles, and paid multi-role project tables.',
  },
};

export const dynamic = 'force-dynamic';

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

  const faq: [string, string][] = [
    [
      'What is MadeVisa?',
      'A global career and work platform uniting live employer-direct jobs abroad and visa sponsorship with AI-era role outlook research and paid multi-role project tables.',
    ],
    [
      'Are the jobs direct from employers?',
      'Yes. Openings are synced straight from company careers pages with filters for visa sponsorship, remote flexibility, country, and salary transparency.',
    ],
    [
      'What is the Future of Work graph?',
      `An interactive map connecting ${stats.totalRoles.toLocaleString()} professions, ${stats.industriesCount} industries, and ${stats.capabilitiesCount.toLocaleString()} human capabilities—so you can see which skills grow where you want to work next.`,
    ],
    [
      'How do Open Projects work?',
      `Teams post one project table with clear role budgets—flat ${fees.clientPct}% client fee, professionals keep ${100 - fees.proPct}%, and seats are awarded on reasoning and human judgment instead of paid bids.`,
    ],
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
      'Find employer-direct jobs abroad with visa sponsorship, explore the future of work across 1,000+ professions, and collaborate on paid multi-role project tables.',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  };
  const topCountriesLd = mvStats.byCountry.slice(0, 12).map(([code], i) => ({
    '@type': 'ListItem',
    position: i + 7,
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
      { '@type': 'ListItem', position: 3, name: 'Understand the Future of Work', url: `${base}/human-jobs/roles` },
      { '@type': 'ListItem', position: 4, name: 'Human Capabilities Index', url: `${base}/human-jobs/capabilities` },
      { '@type': 'ListItem', position: 5, name: 'Open Projects', url: `${base}/tables` },
      { '@type': 'ListItem', position: 6, name: 'Behavioral Assessments', url: `${base}/assessments` },
      ...topCountriesLd,
    ],
  };

  return (
    <div className="res-home">
      <script type="application/ld+json" dangerouslySetInnerHTML={ldScript(faqJsonLd(faq))} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldScript(webAppLd)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldScript(itemListLd)} />

      {/* 1. LIVE JOBS ABROAD — RIGHT AT THE TOP */}
      <section className="wrap res-sec mv-jobs-scope" aria-labelledby="mv-home-jobs-h" style={{ paddingTop: 28 }}>
        <div className="mv-jobs-head">
          <div>
            <h1 id="mv-home-jobs-h" className="mv-jobs-title">
              Where your global career moves next.
            </h1>
            <p className="mv-jobs-sub">
              Live jobs abroad straight from company careers pages—filter by visa sponsorship, remote work, and salary, then see how each role is evolving and prove your value on real project teams.
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <span className="mv-count-chip tnum">
              <b>+{mvStats.new24h.toLocaleString('en-US')}</b> new in 24h
            </span>
            <Link href="/jobs/visa-sponsorship" className="btn btn-sm">
              Visa-sponsored ({mvStats.visa.toLocaleString('en-US')})
            </Link>
            <Link href="/jobs" className="btn btn-ink btn-sm">
              All {mvStats.total.toLocaleString('en-US')} jobs →
            </Link>
          </div>
        </div>

        {mvJobs.jobs.length > 0 ? (
          <MadeVisaJobBoard
            jobs={mvJobs.jobs}
            countryNames={allCountryNamesObject()}
            countries={countryOptionsData(mvStats.byCountry)}
            visaBriefs={visaRouteBriefs}
            limit={6}
            updated={mvJobs.updated}
          />
        ) : (
          <div className="card" style={{ padding: 28 }}>
            <p className="muted" style={{ margin: '0 0 12px' }}>
              Live jobs are syncing now. Browse the full directory or check visa-sponsored routes in the meantime.
            </p>
            <Link href="/jobs" className="btn btn-ink btn-sm">
              Open jobs directory →
            </Link>
          </div>
        )}
      </section>

      {/* 2. UNDERSTAND THE FUTURE OF WORK (GRAPH ONLY, NO EXTRA CHARTS) */}
      <section className="wrap res-sec" aria-labelledby="res-fow-h">
        <div className="res-sec-head">
          <div>
            <h2 id="res-fow-h">Understand the Future of Work</h2>
            <p className="res-sec-sub">
              Before you relocate or apply, explore how {stats.totalRoles.toLocaleString()} professions connect to human capabilities, industries, and emerging roles. Click any node to drill in.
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
          showCharts={false}
        />
      </section>

      {/* 3. OPEN PROJECTS (MULTI-ROLE TABLES) */}
      <section className="wrap res-sec" aria-labelledby="pj-title">
        <div className="res-sec-head">
          <div>
            <h2 id="pj-title">Open Projects</h2>
            <p className="res-sec-sub">
              Not ready to relocate yet—or hiring across borders? Claim a seat on a funded multi-role table and get selected for your human judgment, with transparent role budgets and zero paid bids.
            </p>
          </div>
          <div className="res-sec-right">
            <span className="count-chip tnum">{jobs.length} Featured tables</span>
            <Link href="/tables" className="btn btn-ink btn-sm">
              Browse all projects →
            </Link>
          </div>
        </div>
        <div className="pb-grid">
          {jobs.map((j) => (
            <ProjectBox key={j.id} job={j} applyHref={j.example ? proHref : undefined} />
          ))}
        </div>
      </section>
    </div>
  );
}
