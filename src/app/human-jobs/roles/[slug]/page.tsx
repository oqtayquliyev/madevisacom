import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ROLES, careerText } from '@/lib/humanJobs.ts';
import { findRoleBySlug, rolePath } from '@/lib/roleSeo.ts';
import { ldScript, breadcrumbs, siteBase } from '@/lib/content/jsonld.ts';
import { faqJsonLd } from '@/lib/seo.ts';
import { getLiveJobsList, jobPath } from '@/lib/madevisaJobs.ts';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const role = findRoleBySlug(slug);
  if (!role) return { title: 'Role Outlook' };
  const base = siteBase();
  const path = rolePath(role);
  const title = `${role.title}: 2030 Outlook & AI Exposure`;
  const description = `${role.title} in ${role.industry}: ${role.impact}. AI exposure: ${role.exposure}. Explore human skills, automation timeline, and live jobs abroad on MadeVisa.`;
  return {
    title,
    description: description.slice(0, 158),
    alternates: { canonical: `${base}${path}` },
    openGraph: {
      type: 'article',
      siteName: 'MadeVisa',
      title,
      description: description.slice(0, 158),
      url: `${base}${path}`,
      images: [{ url: `${base}/og-logo.png`, alt: role.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: description.slice(0, 158),
      images: [`${base}/og-logo.png`],
    },
  };
}

export default async function RoleDetailSeoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const role = findRoleBySlug(slug);
  if (!role) notFound();

  const base = siteBase();
  const path = rolePath(role);
  const canonical = `${base}${path}`;

  // Automatically match live MadeVisa jobs abroad sharing the core keyword from this role title
  const words = role.title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !['senior', 'junior', 'lead', 'head', 'manager', 'specialist', 'officer', 'analyst'].includes(w));
  const list = await getLiveJobsList();
  const matchedJobs = words.length
    ? list.jobs
        .filter((j) => {
          const t = j[1].toLowerCase();
          return words.some((w) => t.includes(w));
        })
        .slice(0, 6)
    : [];

  const relatedRoles = ROLES.filter((r) => r.industry === role.industry && r.id !== role.id && r.type !== 'Reclassified').slice(0, 8);
  const careerSummary = careerText(role);

  const faq: [string, string][] = [
    [`Will AI replace ${role.title} roles?`, `${role.impact}. Current AI exposure is rated ${role.exposure}. ${role.automation.by2030}`],
    [`What keeps humans valuable as a ${role.title}?`, role.human],
    [`Can ${role.title} work be done remotely?`, role.remote ? `Yes — ${role.title} roles are frequently remote-friendly and eligible for global teams.` : `This role typically requires hybrid or on-site presence depending on the employer.`],
  ];

  const occupationLd = {
    '@context': 'https://schema.org',
    '@type': 'Occupation',
    name: role.title,
    description: `${role.title} (${role.industry}): ${role.daily}. ${role.human}`,
    occupationalCategory: role.industry,
    qualifications: role.skills,
    skills: role.skills,
    mainEntityOfPage: canonical,
    url: canonical,
    responsibilities: role.daily,
  };

  return (
    <section className="wrap res-sec">
      <script type="application/ld+json" dangerouslySetInnerHTML={ldScript(occupationLd)} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={ldScript(
          breadcrumbs([
            ['Home', '/'],
            ['Role Market', '/human-jobs/roles'],
            [role.title, path],
          ]),
        )}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldScript(faqJsonLd(faq))} />

      <nav aria-label="Breadcrumb" style={{ marginBottom: 16, fontSize: 13 }} className="muted">
        <Link href="/">Home</Link> · <Link href="/human-jobs/roles">Role market</Link> · <span>{role.industry}</span>
      </nav>

      <header style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, marginBottom: 24 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 'clamp(28px, 3.8vw, 46px)', lineHeight: 1.05, letterSpacing: '-0.03em' }}>{role.title}</h1>
          <p className="muted" style={{ margin: '10px 0 0', fontSize: 16 }}>
            {role.industry} · {role.level} · {role.remote ? 'Remote-friendly' : 'On-site / Hybrid'} · Horizon {role.horizon}
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <Link href={`/human-jobs?role=${role.id}`} className="btn btn-sm">Interactive graph →</Link>
          <Link href="/assessments" className="btn btn-ink btn-sm">Test your capabilities</Link>
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14, marginBottom: 24 }}>
        <div className="card" style={{ padding: 18 }}>
          <div className="muted" style={{ fontSize: 12 }}>2030 workforce impact</div>
          <div style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>{role.impact}</div>
        </div>
        <div className="card" style={{ padding: 18 }}>
          <div className="muted" style={{ fontSize: 12 }}>AI exposure</div>
          <div style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>{role.exposure}</div>
        </div>
        <div className="card" style={{ padding: 18 }}>
          <div className="muted" style={{ fontSize: 12 }}>Growth potential</div>
          <div style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>{role.growth}</div>
        </div>
        <div className="card" style={{ padding: 18 }}>
          <div className="muted" style={{ fontSize: 12 }}>Role outcome</div>
          <div style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>{role.outcome}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.45fr) minmax(280px, 0.85fr)', gap: 20, alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <article className="card" style={{ padding: 24 }}>
            <h2 style={{ margin: '0 0 8px', fontSize: 19 }}>Human advantage</h2>
            <p style={{ margin: 0, lineHeight: 1.6 }}>{role.human}</p>
            <h3 style={{ margin: '18px 0 6px', fontSize: 15 }}>What AI handles today</h3>
            <p className="muted" style={{ margin: 0, lineHeight: 1.6 }}>{role.ai}</p>
          </article>

          <article className="card" style={{ padding: 24 }}>
            <h2 style={{ margin: '0 0 10px', fontSize: 19 }}>Automation timeline</h2>
            <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.65 }}>
              <li><strong>Now:</strong> {role.automation.now}</li>
              <li><strong>By 2027:</strong> {role.automation.by2027}</li>
              <li><strong>By 2030:</strong> {role.automation.by2030}</li>
            </ul>
          </article>

          <article className="card" style={{ padding: 24 }}>
            <h2 style={{ margin: '0 0 8px', fontSize: 19 }}>Daily work &amp; entry path</h2>
            <p style={{ margin: '0 0 10px', lineHeight: 1.6 }}>{role.daily}</p>
            <p className="muted" style={{ margin: 0, lineHeight: 1.6 }}>{careerSummary}</p>
            <p className="muted" style={{ margin: '10px 0 0', fontSize: 14 }}><strong>Key skills:</strong> {role.skills}</p>
          </article>

          <article className="card" style={{ padding: 24 }}>
            <h2 style={{ margin: '0 0 12px', fontSize: 19 }}>Frequently asked questions</h2>
            {faq.map(([q, a]) => (
              <div key={q} style={{ marginBottom: 14 }}>
                <h3 style={{ margin: '0 0 4px', fontSize: 15 }}>{q}</h3>
                <p className="muted" style={{ margin: 0, fontSize: 14, lineHeight: 1.55 }}>{a}</p>
              </div>
            ))}
          </article>
        </div>

        <aside style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {matchedJobs.length > 0 && (
            <div className="card" style={{ padding: 22 }}>
              <h2 style={{ margin: '0 0 10px', fontSize: 16 }}>Live jobs abroad matching this role</h2>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {matchedJobs.map((j) => (
                  <li key={j[0]}>
                    <Link href={jobPath({ id: j[0], title: j[1], company: j[2] })} style={{ fontWeight: 700, fontSize: 14 }}>
                      {j[1]}
                    </Link>
                    <div className="muted" style={{ fontSize: 12 }}>
                      {j[2]} {j[3] ? `· ${j[3]}` : ''} {j[6] === 1 ? '· Visa sponsorship' : ''}
                    </div>
                  </li>
                ))}
              </ul>
              <Link href="/jobs" className="btn btn-ink btn-sm" style={{ marginTop: 14 }}>
                Browse all live jobs →
              </Link>
            </div>
          )}

          <div className="card" style={{ padding: 22 }}>
            <h2 style={{ margin: '0 0 10px', fontSize: 16 }}>Related roles in {role.industry}</h2>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {relatedRoles.map((r) => (
                <li key={r.id}>
                  <Link href={rolePath(r)} style={{ fontSize: 14, fontWeight: 500 }}>
                    {r.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </section>
  );
}
