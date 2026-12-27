import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { allCountryNamesObject, countryBySlugMap, countryNameOf, countryOptionsData, countrySlugOf, getLiveJobsList, getLiveJobsStats, visaRouteBriefs } from '@/lib/madevisaJobs.ts';
import { MadeVisaJobBoard } from '@/components/MadeVisaJobBoard.tsx';
import { breadcrumbs, ldScript, siteBase } from '@/lib/content/jsonld.ts';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ country: string }> }): Promise<Metadata> {
  const { country } = await params;
  const code = countryBySlugMap.get(country.toLowerCase());
  const name = code ? countryNameOf(code) : country;
  const canonical = `/jobs/in/${code ? countrySlugOf(code) : country.toLowerCase()}`;
  const description = `Browse live openings in ${name} directly from company careers pages with visa sponsorship and remote work filters.`;
  return {
    title: `Jobs in ${name} · Direct & Visa Sponsorship`,
    description,
    alternates: { canonical },
    openGraph: {
      title: `Jobs in ${name} | MadeVisa`,
      description,
      url: canonical,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: `Jobs in ${name} | MadeVisa`,
      description,
    },
  };
}

export default async function CountryJobsPage({ params }: { params: Promise<{ country: string }> }) {
  const { country } = await params;
  const code = countryBySlugMap.get(country.toLowerCase());
  if (!code) notFound();

  const [list, stats] = await Promise.all([getLiveJobsList(), getLiveJobsStats()]);
  const name = countryNameOf(code);
  const canonical = `/jobs/in/${countrySlugOf(code)}`;
  const brief = visaRouteBriefs[code];
  const countries = countryOptionsData(stats.byCountry);
  const countryCount = stats.byCountry.find(([c]) => c === code)?.[1] ?? list.jobs.filter((r) => r[3] === code).length;
  const collectionLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `Jobs in ${name}`,
    description: brief ? `${brief.visaName} · ${brief.prText}. Direct openings from employer careers pages in ${name}.` : `Live openings in ${name} from company careers pages.`,
    url: `${siteBase()}${canonical}`,
    numberOfItems: countryCount,
  };

  return (
    <section className="wrap res-sec mv-jobs-scope">
      <script type="application/ld+json" dangerouslySetInnerHTML={ldScript(collectionLd)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldScript(breadcrumbs([['Home', '/'], ['Jobs', '/jobs'], [`Jobs in ${name}`, canonical]]))} />
      <div className="mv-jobs-head">
        <div>
          <h1 className="mv-jobs-title">Jobs in {name}</h1>
          <p className="mv-jobs-sub">
            {brief
              ? `Primary route: ${brief.visaName} · ${brief.prText}. Direct openings from employer careers pages.`
              : `Live openings in ${name} sourced directly from company careers pages.`}
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <Link href="/jobs" className="btn btn-sm">← All countries</Link>
          <Link href="/jobs/visa-sponsorship" className="btn btn-ink btn-sm">Visa jobs</Link>
        </div>
      </div>

      <MadeVisaJobBoard
        jobs={list.jobs}
        countryNames={allCountryNamesObject()}
        countries={countries}
        visaBriefs={visaRouteBriefs}
        initialCountry={code}
        updated={list.updated}
      />
    </section>
  );
}
