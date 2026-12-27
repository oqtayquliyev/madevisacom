import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { HIRE_ROLES, budgetRange, hireRole, templatesFor } from '@/lib/content/hireRoles.ts';
import { articleBySlug } from '@/lib/content/articles.ts';
import { liveFees } from '@/lib/content/fees.ts';
import { breadcrumbs, ldScript, serviceLd } from '@/lib/content/jsonld.ts';
import { faqJsonLd } from '@/lib/seo.ts';
import { ROLES as MARKET } from '@/lib/humanJobs.ts';
import { PromptBox } from '@/components/content/PromptBox.tsx';
import { Faq } from '@/components/SeoBits.tsx';
import { ICheck } from '@/components/Icons.tsx';

export const revalidate = 3600;
export const dynamicParams = false;

export function generateStaticParams() {
  return HIRE_ROLES.map((r) => ({ role: r.slug }));
}

const an = (t: string) => (/^[AEIOU]/i.test(t) ? 'an' : 'a');

export async function generateMetadata({ params }: { params: Promise<{ role: string }> }): Promise<Metadata> {
  const r = hireRole((await params).role);
  if (!r) return {};
  const title = `Hire ${an(r.title)} ${r.title}: brief, budget and how it works`;
  return {
    title: title.length > 62 ? `Hire ${an(r.title)} freelance ${r.title}` : title,
    description: r.summary,
    alternates: { canonical: `/hire/${r.slug}` },
    keywords: [`hire ${r.title.toLowerCase()}`, `freelance ${r.title.toLowerCase()}`, `${r.title.toLowerCase()} brief`, `${r.title.toLowerCase()} cost`],
    openGraph: { title: `Hire ${an(r.title)} ${r.title} · MadeVisa`, description: r.summary },
  };
}

const usd = (n: number) => `$${n.toLocaleString('en-US')}`;

export default async function HireRolePage({ params }: { params: Promise<{ role: string }> }) {
  const r = hireRole((await params).role);
  if (!r) notFound();
  const fees = await liveFees();
  const range = budgetRange(r);
  const tpls = templatesFor(r);
  const related = r.related.map(hireRole).filter((x): x is NonNullable<typeof x> => Boolean(x));
  const articles = (r.articles ?? []).map(articleBySlug).filter((x): x is NonNullable<typeof x> => Boolean(x));
  const market = MARKET.find((m) => r.marketTitles.some((t) => t.toLowerCase() === m.title.toLowerCase()) && m.type !== 'Reclassified');
  const submitHref = `/submit?role=${encodeURIComponent(r.marketTitles[0])}`;
  const ld = [serviceLd(`Freelance ${r.title}`, r.summary, `/hire/${r.slug}`, range?.[0], range?.[1]), breadcrumbs([['Home', '/'], ['Hire', '/hire'], [r.title, `/hire/${r.slug}`]]), faqJsonLd(r.faq)];
  return (
    <div className="hr">
      <script type="application/ld+json" dangerouslySetInnerHTML={ldScript(ld)} />
      <section className="wrap hr-hero">
        <div className="hr-text">
          <nav className="ar-crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link> / <Link href="/hire">Hire</Link> / <span>{r.title}</span>
          </nav>
          <p className="hr-kicker">
            {r.group}
            {r.emerging ? <span className="badge-new">New role</span> : null}
          </p>
          <h1>
            Hire {an(r.title)} <em>{r.title}</em>
          </h1>
          <p className="hr-lead">{r.lead}</p>
          <div className="seo-cta">
            <Link className="btn btn-ink btn-lg" href={submitHref}>
              Add this role to a project
            </Link>
            <Link className="btn btn-lg" href={`/pros?q=${encodeURIComponent(r.marketTitles[0])}`}>
              Browse {r.title}s
            </Link>
          </div>
          <ul className="hr-facts">
            <li>
              <b>{range ? `${usd(range[0])}${range[1] !== range[0] ? `–${usd(range[1])}` : ''}` : 'You set it'}</b>
              <span>{range ? 'suggested starting budget' : 'budget per role'}</span>
            </li>
            <li>
              <b>{fees.clientPct}%</b>
              <span>client fee, nothing else</span>
            </li>
            <li>
              <b>Held</b>
              <span>paid when you approve</span>
            </li>
          </ul>
        </div>
        <div className="hr-art">
          <PromptBox role={r.title} context={r.context} questions={r.questions} />
        </div>
      </section>

      <section className="wrap hr-sec">
        <h2>What AI drafts, and what your {r.title} owns</h2>
        <p className="muted">AI makes the first draft cheap. You are hiring the judgment, verification and responsibility around it.</p>
        <figure className="ib-split">
          <div>
            <section className="ib-ai">
              <h4>AI drafts</h4>
              <ul>
                {r.aiDrafts.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </section>
            <section className="ib-human">
              <h4>The {r.title} owns</h4>
              <ul>
                {r.humanOwns.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </section>
          </div>
        </figure>
      </section>

      <section className="wrap hr-sec hr-two">
        <div className="hr-card">
          <h2>What you get</h2>
          <ul className="hr-checks">
            {r.deliverables.map((x) => (
              <li key={x}>
                <ICheck size={16} /> {x}
              </li>
            ))}
          </ul>
        </div>
        <div className="hr-card">
          <h2>Signs of a great {r.title}</h2>
          <ul className="hr-checks">
            {r.signals.map((x) => (
              <li key={x}>
                <ICheck size={16} /> {x}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {tpls.length ? (
        <section className="wrap hr-sec">
          <h2>Teams that include {an(r.title)} {r.title}</h2>
          <p className="muted">Start from a template: the roles and a suggested budget for each are filled in. Change anything before you publish.</p>
          <ul className="hr-tpls">
            {tpls.map((t) => (
              <li key={t.key}>
                <Link href={submitHref}>
                  <b>{t.name}</b>
                  <span className="hr-tpl-roles">
                    {t.roles.map((x) => (
                      <i key={x} className={r.marketTitles.some((m) => m.toLowerCase() === x.toLowerCase()) ? 'me' : ''}>
                        {x}
                      </i>
                    ))}
                  </span>
                  <span className="hr-tpl-price">
                    {t.seat}: {usd(t.cents / 100)} · {t.responsibilities}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="wrap hr-sec seo-steps">
        <h2>How hiring {an(r.title)} {r.title} works</h2>
        <ol>
          <li>
            <b>Answer the brief</b> Copy the questions above into your project and answer them. Good answers get better proposals.
          </li>
          <li>
            <b>Set the budget</b> Fixed price or hourly with a cap, for this role only. Add other roles to the same project.
          </li>
          <li>
            <b>Pay once</b> The budget plus a {fees.clientPct}% fee, held for the team. Professionals apply free.
          </li>
          <li>
            <b>Approve and release</b> The {r.title} is paid when you approve their part. Unfilled roles are refunded.
          </li>
        </ol>
      </section>

      {related.length ? (
        <section className="wrap hr-sec">
          <h2>Roles that work well with {an(r.title)} {r.title}</h2>
          <ul className="ib-roles">
            {related.map((x) => (
              <li key={x.slug}>
                <Link href={`/hire/${x.slug}`}>
                  {x.emerging ? <span className="badge-new">New role</span> : null}
                  <b>{x.title}</b>
                  <span>{x.summary.split(' to ')[1] ? `To ${x.summary.split(' to ').slice(1).join(' to ')}` : x.summary}</span>
                  <i>Hire {an(x.title)} {x.title} →</i>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="wrap hr-sec hr-two">
        <div>
          <h2>Questions</h2>
          <Faq items={r.faq} />
        </div>
        <div>
          {articles.length ? (
            <>
              <h2>Guides</h2>
              <ul className="hr-guides">
                {articles.map((a) => (
                  <li key={a.slug}>
                    <Link href={`/blog/${a.slug}`}>
                      <i>{a.category}</i>
                      <b>{a.title}</b>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {market ? (
            <p className="hr-market">
              See the demand outlook and the human capabilities behind this role in the{' '}
              <Link className="link" href={`/human-jobs?role=${market.id}`}>
                Role Market
              </Link>
              .
            </p>
          ) : null}
        </div>
      </section>

      <section className="wrap hr-sec">
        <div className="lp-seat">
          <div>
            <h2 className="lp-h2">Ready to hire {an(r.title)} {r.title}?</h2>
            <p>Publish free. Add this role and any others your project needs, and pay each person when their part is approved.</p>
          </div>
          <div className="lp-seat-cta">
            <Link href={submitHref} className="btn btn-ink btn-lg">
              Publish a project
            </Link>
            <Link href="/compare" className="btn btn-lg">
              Compare platforms
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
