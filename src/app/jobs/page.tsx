import Link from 'next/link';
import type { Metadata } from 'next';
import { allCountryNamesObject, countryOptionsData, getLiveJobsList, getLiveJobsStats, visaRouteBriefs } from '@/lib/madevisaJobs.ts';
import { MadeVisaJobBoard } from '@/components/MadeVisaJobBoard.tsx';
import { breadcrumbs, ldScript, siteBase } from '@/lib/content/jsonld.ts';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Jobs Abroad Direct from Company Careers Pages',
  description: 'Live international jobs straight from employer careers pages with visa sponsorship, remote work, and salary filters.',
  alternates: { canonical: '/jobs' },
  openGraph: {
    title: 'Jobs Abroad Direct from Company Careers Pages | MadeVisa',
    description: 'Live international jobs straight from employer careers pages with visa sponsorship, remote work, and salary filters.',
    url: '/jobs',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Jobs Abroad Direct from Company Careers Pages | MadeVisa',
    description: 'Live international jobs straight from employer careers pages with visa sponsorship, remote work, and salary filters.',
  },
};

export default async function JobsPage() {
  const [list, stats] = await Promise.all([getLiveJobsList(), getLiveJobsStats()]);
  const countries = countryOptionsData(stats.byCountry);
  const collectionLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Jobs Abroad Direct from Company Careers Pages',
    description: metadata.description,
    url: `${siteBase()}/jobs`,
    numberOfItems: stats.total || list.jobs.length,
  };

  return (
    <section className="wrap res-sec mv-jobs-scope">
      <script type="application/ld+json" dangerouslySetInnerHTML={ldScript(collectionLd)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldScript(breadcrumbs([['Home', '/'], ['Jobs', '/jobs']]))} />
      <div className="mv-jobs-head">
        <div>
          <h1 className="mv-jobs-title">Jobs abroad, straight from employers</h1>
          <p className="mv-jobs-sub">
            Live openings synced directly from company careers pages—filter by visa sponsorship, country, remote flexibility, and salary transparency.
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <span className="mv-count-chip">
            <b>+{stats.new24h.toLocaleString('en-US')}</b> new in 24h
          </span>
          <Link href="/jobs/visa-sponsorship" className="btn btn-ink btn-sm">
            Visa-sponsored roles →
          </Link>
        </div>
      </div>

      <MadeVisaJobBoard
        jobs={list.jobs}
        countryNames={allCountryNamesObject()}
        countries={countries}
        visaBriefs={visaRouteBriefs}
        updated={list.updated}
      />
    </section>
  );
}
