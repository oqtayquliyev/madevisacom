import type { Metadata } from 'next';
import Link from 'next/link';
import { demandedRoles, faqJsonLd } from '@/lib/seo.ts';
import { DemandGrid, Faq } from '@/components/SeoBits.tsx';
import { liveFees } from '@/lib/content/fees.ts';
import { HIRE_ROLES } from '@/lib/content/hireRoles.ts';
import { ldScript } from '@/lib/content/jsonld.ts';

export const metadata: Metadata = {
  title: 'Hire freelancers: build a remote team for your project',
  description:
    'Hire remote freelancers for every role your project needs: designers, developers, writers, marketers and analysts. Set a budget per role, pay once, and release money only when you approve the work.',
  alternates: { canonical: '/hire-freelancers' },
  openGraph: { title: 'Hire freelancers · MadeVisa', description: 'Build a remote team around your project, role by role. Money held until you approve.' },
};
export const revalidate = 3600;

const faqFor = (c: number): [string, string][] => [
  ['How do I hire freelancers on MadeVisa?', 'Publish a project, add the roles it needs (or start from a template) and set a budget per role. Pay once; professionals apply or take the seats, and you approve each part when it is done.'],
  ['What does it cost?', `A ${c}% service fee on top of the team budget, with a minimum budget of $25. Unfilled roles are refunded. There is no subscription, no contract fee and no markup.`],
  ['How is this different from Upwork or Toptal?', 'Those platforms hire one person per contract (Upwork) or match you at a blended rate with an undisclosed markup (Toptal). Here the whole team sits on one project with a published price per role, one checkout and approval per part.'],
  ['Is my money safe?', 'Your payment is held and released role by role, only when you approve that role’s work. If something goes wrong you can open a dispute, and the MadeVisa team decides.'],
  ['Can I add roles later?', 'Yes. You can add a role or a paid milestone to a running project at any time, and replace professionals who have nothing pending.'],
];

export default async function HireFreelancersPage() {
  const [roles, fees] = await Promise.all([demandedRoles(18), liveFees()]);
  const FAQ = faqFor(fees.clientPct);
  return (
    <div className="wrap section seo">
      <script type="application/ld+json" dangerouslySetInnerHTML={ldScript(faqJsonLd(FAQ))} />
      <header className="seo-hero">
        <p className="db-kicker">Hire freelancers</p>
        <h1>Hire a whole remote team, role by role</h1>
        <p className="seo-lead">Not one freelancer for everything: a designer, a developer, a writer and a reviewer, each with their own brief, price and the human skills the role needs. Different perspectives catch what one person would miss. You pay once and release money only when you approve each part.</p>
        <div className="seo-cta">
          <Link className="btn btn-ink btn-lg" href="/submit">
            Post a project
          </Link>
          <Link className="btn btn-lg" href="/pros">
            Browse professionals
          </Link>
        </div>
        <ul className="seo-facts">
          <li>
            <b>$25</b> minimum budget
          </li>
          <li>
            <b>{fees.clientPct}%</b> service fee
          </li>
          <li>
            <b>Held</b> until you approve
          </li>
          <li>
            <b>24+</b> team templates
          </li>
        </ul>
      </header>

      <section className="seo-sec">
        <h2>Roles clients hire most in 2026–2027</h2>
        <p className="muted">The remote roles with the strongest demand outlook. Add any of them to your project.</p>
        <DemandGrid roles={roles} hrefFor={(r) => `/human-jobs?industry=${r.slug}`} />
      </section>

      <section className="seo-sec">
        <h2>Hire by role, with a ready brief</h2>
        <p className="muted">Each role comes with the questions to answer before you start, what AI drafts versus what the professional owns, and a suggested budget.</p>
        <ul className="ib-roles">
          {HIRE_ROLES.slice(0, 12).map((r) => (
            <li key={r.slug}>
              <Link href={`/hire/${r.slug}`}>
                {r.emerging ? <span className="badge-new">New role</span> : null}
                <b>{r.title}</b>
                <span>{r.questions[0]}</span>
                <i>Hire {/^[AEIOU]/i.test(r.title) ? 'an' : 'a'} {r.title} →</i>
              </Link>
            </li>
          ))}
        </ul>
        <p>
          <Link className="link strong" href="/hire">
            All roles →
          </Link>{' '}
          ·{' '}
          <Link className="link strong" href="/compare">
            Compare with Upwork, Fiverr and Toptal →
          </Link>
        </p>
      </section>

      <section className="seo-sec seo-steps">
        <h2>How hiring works</h2>
        <ol>
          <li>
            <b>Describe the project</b> A title, a short description and who can see it. Templates fill the roles for you.
          </li>
          <li>
            <b>Set a budget per role</b> Fixed price or hourly with a cap. Spread a total budget across roles in one click.
          </li>
          <li>
            <b>Pay once</b> Pay a deposit or the full amount at one checkout. The money is held for the team.
          </li>
          <li>
            <b>Approve and release</b> Each role is paid when you approve its work. Unfilled roles are refunded.
          </li>
        </ol>
      </section>

      <section className="seo-sec">
        <h2>Questions</h2>
        <Faq items={FAQ} />
      </section>
    </div>
  );
}
