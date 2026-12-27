import type { Metadata } from 'next';
import Link from 'next/link';
import { demandedRoles, faqJsonLd } from '@/lib/seo.ts';
import { DemandGrid, Faq } from '@/components/SeoBits.tsx';
import { listTables } from '@/lib/tables.ts';
import { liveFees } from '@/lib/content/fees.ts';
import { ldScript } from '@/lib/content/jsonld.ts';

export const metadata: Metadata = {
  title: 'Remote freelance jobs 2026–2027: the most in-demand roles',
  description:
    'Find remote freelance jobs on funded projects. See the most in-demand freelance roles for 2026 and 2027, take a seat on a team and get paid when your work is approved.',
  alternates: { canonical: '/freelance-jobs' },
  openGraph: { title: 'Remote freelance jobs 2026–2027 · MadeVisa', description: 'The most in-demand remote freelance roles, on funded projects with the money held up front.' },
};
export const revalidate = 3600;

const faqFor = (p: number): [string, string][] => [
  ['What are the most in-demand freelance jobs in 2026–2027?', 'Roles that grow with AI and digital products lead the list: AI and data roles, product and UX design, software and QA engineering, content and growth marketing, and specialist consulting. The list on this page is ranked by the demand outlook from 2026 to 2030.'],
  ['Are the jobs remote?', 'Yes. MadeVisa lists remote work only. Every project is a team of remote roles, each with its own brief and pay.'],
  ['How do I get paid?', 'The client pays before the project opens and the money is held. When the client approves your part, your pay is released to your balance and paid out by PayPal, Wise or bank transfer.'],
  ['Is it free for professionals?', `Joining is free and you get 60 Connects every month. Applying for a seat uses 1 Connect, so you never pay to apply. A ${p}% service fee is taken from approved pay; you keep ${100 - p}%.`],
  ['How does this compare with Upwork or Fiverr?', `Upwork charges for Connects to apply and a variable 0–15% fee; Fiverr keeps 20%. Here applying is free and the fee is a flat ${p}%.`],
];

export default async function FreelanceJobsPage() {
  const [roles, open, fees] = await Promise.all([demandedRoles(24), listTables({ limit: 200 }), liveFees()]);
  const FAQ = faqFor(fees.proPct);
  const seats = open.reduce((a, t) => a + t.seats.filter((s) => s.status === 'open').length, 0);
  return (
    <div className="wrap section seo">
      <script type="application/ld+json" dangerouslySetInnerHTML={ldScript(faqJsonLd(FAQ))} />
      <header className="seo-hero">
        <p className="db-kicker">Freelance jobs · 2026–2027</p>
        <h1>Remote freelance jobs on funded teams</h1>
        <p className="seo-lead">
          Every project on MadeVisa is paid up front and split into roles: designer, developer, writer, analyst and more. Pick the seat that fits you, deliver your part and get paid when it is approved.
        </p>
        <div className="seo-cta">
          <Link className="btn btn-ink btn-lg" href="/signup?as=pro">
            Join free as a professional
          </Link>
          <Link className="btn btn-lg" href="/tables">
            Browse open projects
          </Link>
        </div>
        <ul className="seo-facts">
          <li>
            <b>{open.length}</b> open projects
          </li>
          <li>
            <b>{seats}</b> open seats
          </li>
          <li>
            <b>60</b> free Connects a month
          </li>
          <li>
            <b>100%</b> remote
          </li>
        </ul>
      </header>

      <section className="seo-sec">
        <h2>The most in-demand freelance roles for 2026–2027</h2>
        <p className="muted">Ranked by the demand outlook to 2030. Open a role to see its market and live projects.</p>
        <DemandGrid roles={roles} hrefFor={(r) => `/human-jobs?industry=${r.slug}`} />
        <p style={{ marginTop: 14 }}>
          <Link className="link strong" href="/human-jobs">
            See the full role market →
          </Link>
        </p>
      </section>

      <section className="seo-sec seo-steps">
        <h2>How freelance work on MadeVisa works</h2>
        <ol>
          <li>
            <b>Find a seat</b> A project lists every role it needs, with a fixed price or an hourly cap per role.
          </li>
          <li>
            <b>Apply with 1 Connect</b> Send a short proposal, or take the seat straight away when the client allows it.
          </li>
          <li>
            <b>Deliver your part</b> Work with the rest of the team in one workspace: chat, milestones, tasks and time.
          </li>
          <li>
            <b>Get paid on approval</b> The money is already held. It is released to you as soon as your part is approved.
          </li>
        </ol>
      </section>

      <section className="seo-sec">
        <h2>Guides for professionals</h2>
        <p>
          <Link className="link strong" href="/blog/freelancer-keep-more-earnings">
            How to keep more of what you earn in 2026 →
          </Link>{' '}
          ·{' '}
          <Link className="link strong" href="/blog/new-ai-roles-2027">
            9 new roles teams are hiring for →
          </Link>
        </p>
      </section>

      <section className="seo-sec">
        <h2>Questions</h2>
        <Faq items={FAQ} />
      </section>
    </div>
  );
}
