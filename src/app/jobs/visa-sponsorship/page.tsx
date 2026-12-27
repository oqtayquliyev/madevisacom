import Link from 'next/link';
import type { Metadata } from 'next';
import { allCountryNamesObject, countryOptionsData, getLiveJobsList, getLiveJobsStats, visaRouteBriefs } from '@/lib/madevisaJobs.ts';
import { MadeVisaJobBoard } from '@/components/MadeVisaJobBoard.tsx';
import { breadcrumbs, ldScript, siteBase } from '@/lib/content/jsonld.ts';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Visa Sponsorship Jobs & Relocation Routes',
  description: 'Explore live roles explicitly offering visa sponsorship, paired directly with national work visa and permanent residence routes.',
  alternates: { canonical: '/jobs/visa-sponsorship' },
  openGraph: {
    title: 'Visa Sponsorship Jobs & Relocation Routes | MadeVisa',
    description: 'Explore live roles explicitly offering visa sponsorship, paired directly with national work visa and permanent residence routes.',
    url: '/jobs/visa-sponsorship',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Visa Sponsorship Jobs & Relocation Routes | MadeVisa',
    description: 'Explore live roles explicitly offering visa sponsorship, paired directly with national work visa and permanent residence routes.',
  },
};

export default async function VisaSponsorshipJobsPage() {
  const [list, stats] = await Promise.all([getLiveJobsList(), getLiveJobsStats()]);
  const countries = countryOptionsData(stats.byCountry);
  const collectionLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Visa Sponsorship Jobs & Relocation Routes',
    description: metadata.description,
    url: `${siteBase()}/jobs/visa-sponsorship`,
    numberOfItems: stats.visa,
  };

  return (
    <section className="wrap res-sec mv-jobs-scope">
      <script type="application/ld+json" dangerouslySetInnerHTML={ldScript(collectionLd)} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={ldScript(breadcrumbs([['Home', '/'], ['Jobs', '/jobs'], ['Visa Sponsorship', '/jobs/visa-sponsorship']]))}
      />
      <div className="mv-jobs-head">
        <div>
          <h1 className="mv-jobs-title">Visa-sponsored roles &amp; relocation routes</h1>
          <p className="mv-jobs-sub">
            Every role below explicitly states visa sponsorship on the employer&apos;s careers page—paired beside the matching national work permit and path to permanent residence.
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <span className="mv-count-chip">
            <b>{stats.visa.toLocaleString('en-US')}</b> sponsored roles
          </span>
          <Link href="/jobs" className="btn btn-sm">
            All jobs abroad →
          </Link>
        </div>
      </div>

      <MadeVisaJobBoard
        jobs={list.jobs}
        countryNames={allCountryNamesObject()}
        countries={countries}
        visaBriefs={visaRouteBriefs}
        visaOnly
        updated={list.updated}
      />
    </section>
  );
}
