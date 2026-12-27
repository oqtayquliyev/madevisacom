import type { Metadata } from 'next';
import Link from 'next/link';
import { liveFees } from '@/lib/content/fees.ts';
import { FEES_CHECKED } from '@/lib/content/competitors.ts';
import { breadcrumbs, ldScript } from '@/lib/content/jsonld.ts';
import { faqJsonLd } from '@/lib/seo.ts';
import { FeeCompare } from '@/components/content/FeeCompare.tsx';
import { Faq } from '@/components/SeoBits.tsx';

export const metadata: Metadata = {
  title: 'Upwork, Fiverr and Toptal alternative: compare hiring platforms',
  description: 'Compare MadeVisa with Upwork, Fiverr and Toptal: client and freelancer fees, paying to apply, hidden markups, hiring several roles at once and payment protection. Interactive calculator.',
  alternates: { canonical: '/compare' },
};
export const revalidate = 3600;

export default async function ComparePage() {
  const fees = await liveFees();
  const c = `${fees.clientPct}%`;
  const p = `${fees.proPct}%`;
  const rows: [string, string, string, string, string][] = [
    ['Hire several roles in one project', 'Separate contracts', 'Separate orders', 'Managed teams, quoted', 'Yes, a seat per role'],
    ['Budget per role, set by you', 'Per contract', 'Seller’s package', 'Blended rate', 'Yes'],
    ['Client fee', '~5% + contract fee', '5.5% (+ small-order fee)', 'Markup, est. 30–50%', `${c}, nothing else`],
    ['Professional fee', '0–15% (~10%)', '20%', '0% of their rate', p],
    ['Pay to apply', 'Connects ($0.15 each)', 'No', 'No', 'No, 60 free a month'],
    ['Subscription', 'Optional', 'Optional', '$79/month', 'None'],
    ['Money held, released per approved part', 'Fixed-price milestones', 'On delivery', 'Billed on time', 'Yes, role by role'],
    ['Unfilled roles refunded', 'n/a', 'n/a', 'n/a', 'Yes'],
    ['One workspace for the whole team', 'Per contract', 'Per order', 'Their process', 'Yes'],
    ['Brief questions per role', 'No', 'No', 'Matching call', 'Yes, every role'],
    ['Human skills per role', 'Skill tags', 'Gig tags', 'Screening', '570+ mapped capabilities'],
  ];
  const faq: [string, string][] = [
    ['What is the best Upwork alternative for hiring a team?', 'If your project needs several roles that must work together, a platform built around projects rather than single contracts saves time and fees. On MadeVisa one project holds every role, each with its own brief and budget, paid on approval.'],
    ['Which freelance platform takes the lowest fees?', `It depends on who pays and how many people you hire. MadeVisa charges ${c} to clients and ${p} to professionals with no per-contract, per-application or subscription fees. Use the calculator above with your own numbers.`],
    ['Is MadeVisa a staffing agency?', 'No. You choose each professional (or let a Project Manager seat do it) and keep approval of every payment. There is no markup on rates.'],
  ];
  return (
    <div className="wrap section cp">
      <script type="application/ld+json" dangerouslySetInnerHTML={ldScript([breadcrumbs([['Home', '/'], ['Compare', '/compare']]), faqJsonLd(faq)])} />
      <header className="seo-hero">
        <p className="db-kicker">Compare hiring platforms</p>
        <h1>The all-in-one alternative to Upwork, Fiverr and Toptal</h1>
        <p className="seo-lead">Other platforms are built around one hire at a time. MadeVisa is built around your project: every role it needs, one checkout, one workspace, and each person paid when you approve their part.</p>
      </header>
      <section className="seo-sec">
        <h2>What your project really costs on each platform</h2>
        <p className="muted">Set the value of the work and how many people you need.</p>
        <div className="ib-calc">
          <FeeCompare clientPct={fees.clientPct} proPct={fees.proPct} initial={3000} />
        </div>
      </section>
      <section className="seo-sec">
        <h2>Feature by feature</h2>
        <figure className="ib-cmp">
          <div className="ib-cmp-scroll">
            <table>
              <thead>
                <tr>
                  <th />
                  <th scope="col">Upwork</th>
                  <th scope="col">Fiverr</th>
                  <th scope="col">Toptal</th>
                  <th scope="col" className="us">
                    MadeVisa
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r[0]}>
                    <th scope="row">{r[0]}</th>
                    <td>{r[1]}</td>
                    <td>{r[2]}</td>
                    <td>{r[3]}</td>
                    <td className="us yes">{r[4]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="ib-note">Competitor fees from each platform’s public help and pricing pages and independent 2026 reviews; Toptal does not publish its markup. Checked {FEES_CHECKED}. Fees vary by plan and payment method.</p>
        </figure>
      </section>
      <section className="seo-sec">
        <h2>Detailed comparisons</h2>
        <ul className="cp-cards">
          {[
            ['whoismoth-vs-upwork', 'MadeVisa vs Upwork', 'Teams vs stacks of contracts, Connects, fees for both sides.', '#14a800'],
            ['whoismoth-vs-toptal', 'MadeVisa vs Toptal', 'Transparent pricing vs an undisclosed markup and subscription.', '#204ecf'],
            ['whoismoth-vs-fiverr', 'MadeVisa vs Fiverr', 'Seats on a project vs gigs from one seller; 20% vs {proFee}.', '#1dbf73'],
            ['freelance-platform-fees-2026', 'All platform fees, 2026', 'Every fee type on one page with a calculator.', '#ff5a1f'],
          ].map(([slug, t, d, col]) => (
            <li key={slug} style={{ ['--a' as string]: col }}>
              <Link href={`/blog/${slug}`}>
                <b>{t}</b>
                <span>{d.replace('{proFee}', p)}</span>
                <i>Read the comparison →</i>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="seo-sec">
        <h2>Questions</h2>
        <Faq items={faq} />
      </section>
      <div className="lp-seat">
        <div>
          <h2 className="lp-h2">Build your team on one project.</h2>
          <p>Publishing is free. Pay once, approve each part, and unfilled roles are refunded.</p>
        </div>
        <div className="lp-seat-cta">
          <Link href="/submit" className="btn btn-ink btn-lg">
            Publish a project
          </Link>
          <Link href="/pricing" className="btn btn-lg">
            See pricing
          </Link>
        </div>
      </div>
    </div>
  );
}
