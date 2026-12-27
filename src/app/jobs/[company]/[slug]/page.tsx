import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { countrySlugOf, getLiveJobById, getLiveJobsList, jobPath } from '@/lib/madevisaJobs.ts';
import { breadcrumbs, ldScript, siteBase } from '@/lib/content/jsonld.ts';

export const dynamic = 'force-dynamic';

function extractId(slug: string): string {
  const parts = slug.split('-');
  return parts[parts.length - 1] ?? slug;
}

export async function generateMetadata({ params }: { params: Promise<{ company: string; slug: string }> }): Promise<Metadata> {
  const { company: companySlug, slug } = await params;
  const found = await getLiveJobById(extractId(slug));
  if (!found) return { title: 'Job listing' };
  const [, title, company, , city, isRemote, vFlag] = found.row;
  const place = [city && city !== found.countryName ? city : '', found.countryName].filter(Boolean).join(', ') || (isRemote ? 'Remote' : 'Worldwide');
  const visaNote = vFlag === 1 ? ' Visa sponsorship offered.' : '';
  const description = `${title} at ${company} (${place}).${visaNote} Apply directly on the employer careers page via MadeVisa.`.slice(0, 160);
  const canonical = found.href || `/jobs/${companySlug}/${slug}`;
  return {
    title: `${title} at ${company}`,
    description,
    alternates: { canonical },
    openGraph: {
      title: `${title} at ${company} | MadeVisa`,
      description,
      url: canonical,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} at ${company} | MadeVisa`,
      description,
    },
  };
}

export default async function JobDetailPage({ params }: { params: Promise<{ company: string; slug: string }> }) {
  const { slug } = await params;
  const id = extractId(slug);
  const [found, list] = await Promise.all([getLiveJobById(id), getLiveJobsList()]);
  if (!found) notFound();

  const [jobId, title, company, cCode, city, isRemote, vFlag, postedSec, arrangement, hasSalary] = found.row;
  const postedDate = new Date(postedSec * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const visaLabel = vFlag === 1 ? 'Visa sponsorship offered' : vFlag === 2 ? 'Sponsorship not offered' : 'Not explicitly stated';
  const workMode = isRemote ? 'Remote' : arrangement === 'hybrid' ? 'Hybrid' : arrangement === 'onsite' ? 'On-site' : 'See employer posting';
  const place = [city && city !== found.countryName ? city : '', found.countryName].filter(Boolean).join(', ') || (isRemote ? 'Remote' : 'Multiple locations');

  const moreAtCompany = list.jobs.filter((r) => r[2] === company && r[0] !== jobId).slice(0, 4);
  const canonicalPath = jobPath({ id: jobId, title, company });
  const base = siteBase();
  const postedMs = postedSec * 1000;
  const postedIso = new Date(postedMs).toISOString();
  const validThroughIso = new Date(Math.max(postedMs, Date.now()) + 45 * 86_400_000).toISOString();
  const applyUrl = `https://madevisa.com${canonicalPath}`;

  const jobPostingLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title,
    description: [
      `${title} at ${company} in ${place}.`,
      `Work mode: ${workMode}.`,
      `Visa sponsorship status: ${visaLabel}.`,
      found.brief ? `Relocation route: ${found.brief.visaName} (${found.brief.kind}, ${found.brief.prText}).` : '',
      'Apply directly on the employer careers page.',
    ]
      .filter(Boolean)
      .join(' '),
    datePosted: postedIso,
    validThrough: validThroughIso,
    employmentType: 'FULL_TIME',
    directApply: true,
    url: `${base}${canonicalPath}`,
    hiringOrganization: {
      '@type': 'Organization',
      name: company,
    },
    identifier: {
      '@type': 'PropertyValue',
      name: company,
      value: jobId,
    },
    ...(found.countryName
      ? {
          jobLocation: {
            '@type': 'Place',
            address: {
              '@type': 'PostalAddress',
              ...(city && city !== found.countryName ? { addressLocality: city } : {}),
              addressCountry: cCode || found.countryName,
            },
          },
        }
      : {}),
    ...(isRemote
      ? {
          jobLocationType: 'TELECOMMUTE',
          ...(found.countryName
            ? {
                applicantLocationRequirements: {
                  '@type': 'Country',
                  name: found.countryName,
                },
              }
            : {}),
        }
      : {}),
    sameAs: applyUrl,
  };

  const crumbItems: [string, string][] = [
    ['Home', '/'],
    ['Jobs', '/jobs'],
    ...(found.countryName && cCode ? [[`Jobs in ${found.countryName}`, `/jobs/in/${countrySlugOf(cCode)}`] as [string, string]] : []),
    [`${title} at ${company}`, canonicalPath],
  ];

  return (
    <section className="wrap res-sec mv-jobs-scope">
      <script type="application/ld+json" dangerouslySetInnerHTML={ldScript(jobPostingLd)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldScript(breadcrumbs(crumbItems))} />
      <div style={{ marginBottom: 18, display: 'flex', gap: 10, alignItems: 'center' }}>
        <Link href="/jobs" className="btn btn-sm">← Back to jobs</Link>
        {found.brief && (
          <Link href="/jobs/visa-sponsorship" className="btn btn-ghost btn-sm">
            Compare visa routes
          </Link>
        )}
      </div>

      <div className="mv-detail-shell">
        <article className="mv-detail-card mv-hero-mesh">
          <div className="jc-tags" style={{ marginBottom: 14 }}>
            {vFlag === 1 && <span className="tag tag-visa">VISA SPONSORSHIP</span>}
            {Boolean(isRemote) && <span className="tag tag-remote">REMOTE</span>}
            {!isRemote && arrangement === 'hybrid' && <span className="tag">HYBRID</span>}
            {Boolean(hasSalary) && <span className="tag">SALARY SHOWN</span>}
          </div>
          <h1 style={{ margin: '0 0 8px', fontSize: 'clamp(26px, 3.2vw, 38px)', lineHeight: 1.08, fontFamily: 'var(--mono, "JetBrains Mono", monospace)', letterSpacing: '-0.02em' }}>
            {title}
          </h1>
          <p style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#0a0a0c' }}>{company}</p>
          <p style={{ margin: '6px 0 0', fontSize: 15, color: '#3a3d45' }}>{place} · Posted {postedDate}</p>

          <div className="mv-kv-grid">
            <div className="mv-kv">
              <span>Visa status</span>
              <b>{visaLabel}</b>
            </div>
            <div className="mv-kv">
              <span>Work mode</span>
              <b>{workMode}</b>
            </div>
            <div className="mv-kv">
              <span>Location</span>
              <b>{place}</b>
            </div>
            <div className="mv-kv">
              <span>Salary info</span>
              <b>{hasSalary ? 'Listed on employer page' : 'Not disclosed in feed'}</b>
            </div>
          </div>

          {found.brief && (
            <div style={{ marginTop: 22, padding: 18, borderRadius: 16, background: 'rgba(255,255,255,0.88)', border: '1px solid rgba(15,23,42,0.10)' }}>
              <h2 style={{ margin: '0 0 6px', fontSize: 16 }}>Relocation route: {found.brief.country}</h2>
              <p style={{ margin: 0, fontSize: 14, color: '#3a3d45' }}>
                <strong>{found.brief.visaName}</strong> ({found.brief.kind}) · {found.brief.prText} · {found.brief.validity}.
              </p>
              {found.brief.reqs.length > 0 && (
                <p style={{ margin: '6px 0 0', fontSize: 13, color: '#5a606c' }}>Key requirements: {found.brief.reqs.join(' · ')}.</p>
              )}
            </div>
          )}

          <div style={{ marginTop: 24, display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <a
              href={`https://madevisa.com${jobPath({ id: jobId, title, company })}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ink btn-lg"
            >
              View full posting &amp; apply direct ↗
            </a>
            <Link href="/assessments" className="btn btn-lg">
              Test role capabilities
            </Link>
          </div>
        </article>

        <aside className="mv-detail-side">
          <div className="card" style={{ padding: 22 }}>
            <h2 style={{ margin: '0 0 8px', fontSize: 16 }}>Prepare for this role</h2>
            <p className="muted" style={{ margin: '0 0 14px', fontSize: 14 }}>
              Measure your judgment across situational dilemmas and map the human capabilities teams screen for.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <Link href="/assessments" className="btn btn-orange btn-sm">Open assessments →</Link>
              <Link href="/human-jobs/roles" className="btn btn-sm">Explore role market</Link>
              <Link href="/project-planner" className="btn btn-ghost btn-sm">Plan a portfolio project</Link>
            </div>
          </div>

          {moreAtCompany.length > 0 && (
            <div className="card" style={{ padding: 22 }}>
              <h2 style={{ margin: '0 0 12px', fontSize: 16 }}>More at {company}</h2>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {moreAtCompany.map((r) => (
                  <li key={r[0]}>
                    <Link href={jobPath({ id: r[0], title: r[1], company: r[2] })} style={{ fontWeight: 600, fontSize: 14 }}>
                      {r[1]}
                    </Link>
                    <div className="muted" style={{ fontSize: 12 }}>
                      {[r[4], r[3] || cCode].filter(Boolean).join(', ')}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
