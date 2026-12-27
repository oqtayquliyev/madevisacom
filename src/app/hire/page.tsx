import type { Metadata } from 'next';
import Link from 'next/link';
import { HIRE_ROLES, ROLE_GROUPS, budgetRange } from '@/lib/content/hireRoles.ts';
import { breadcrumbs, ldScript, siteBase } from '@/lib/content/jsonld.ts';
import { RoleBriefPicker } from '@/components/content/RoleBriefPicker.tsx';

export const metadata: Metadata = {
  title: 'Hire freelancers by role: briefs, budgets and new AI roles',
  description: 'Hire freelance developers, designers, writers, marketers and new AI-era roles like AI automation engineers and AI evaluation specialists. Every role comes with a ready brief and a suggested budget.',
  alternates: { canonical: '/hire' },
};

export default function HireIndex() {
  const base = siteBase();
  const list = { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: HIRE_ROLES.map((r, i) => ({ '@type': 'ListItem', position: i + 1, url: `${base}/hire/${r.slug}`, name: `Hire ${r.title}` })) };
  const picks = HIRE_ROLES.filter((r) => ['ai-automation-engineer', 'software-engineer', 'ui-designer', 'copywriter', 'seo-geo-specialist', 'data-analyst'].includes(r.slug)).map((r) => ({ slug: r.slug, title: r.title, context: r.context, questions: r.questions }));
  return (
    <div className="wrap section hi">
      <script type="application/ld+json" dangerouslySetInnerHTML={ldScript([list, breadcrumbs([['Home', '/'], ['Hire', '/hire']])])} />
      <header className="hi-head">
        <div>
          <p className="db-kicker">Hire by role</p>
          <h1>Asking the right questions is the brief</h1>
          <p className="seo-lead">Every role starts with the questions an experienced professional would ask you on the first call. Answer them, set a budget per role, and build the whole team on one project.</p>
          <div className="seo-cta">
            <Link className="btn btn-ink btn-lg" href="/submit">
              Publish a project
            </Link>
            <Link className="btn btn-lg" href="/blog/how-to-write-a-brief-ai-era">
              How to write a brief
            </Link>
          </div>
        </div>
        <RoleBriefPicker roles={picks} />
      </header>
      {ROLE_GROUPS.map((g) => {
        const roles = HIRE_ROLES.filter((r) => r.group === g);
        if (!roles.length) return null;
        return (
          <section key={g} className="hi-group" aria-labelledby={`g-${g}`}>
            <h2 id={`g-${g}`}>{g}</h2>
            <ul className="ib-roles">
              {roles.map((r) => {
                const range = budgetRange(r);
                return (
                  <li key={r.slug}>
                    <Link href={`/hire/${r.slug}`}>
                      {r.emerging ? <span className="badge-new">New role</span> : null}
                      <b>{r.title}</b>
                      <span>{r.questions[0]}</span>
                      <i>{range ? `From $${range[0].toLocaleString('en-US')} · ` : ''}Open brief →</i>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      <p className="muted">
        Looking for another role? The <Link className="link" href="/human-jobs/roles">Role Market</Link> covers hundreds of remote roles across every industry, with demand outlooks and the human capabilities each needs.
      </p>
    </div>
  );
}
