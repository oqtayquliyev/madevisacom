import type { Metadata } from 'next';
import Link from 'next/link';
import { HeroStory } from '@/components/HeroStory.tsx';
import { HERO_SCENARIOS } from '@/lib/people.ts';
import { hasPhoto } from '@/lib/photos.ts';
import { MiniTable } from '@/components/MiniTable.tsx';
import { POPULAR_TEMPLATES } from '@/lib/teamTemplates.ts';
import { SkillChips } from '@/components/human/SkillChips.tsx';
import { capLabel } from '@/lib/human/store.ts';
import { IBolt, IBriefcase, ICheck, IClock, IGrid, IHr, IMessage, ISearch, ITable, IUsers, IWallet } from '@/components/Icons.tsx';

export const metadata: Metadata = {
  title: 'How it works: hire every role on one project',
  description: 'Hire and manage a whole team around one project: the right questions for each role, a budget per role, one checkout, one workspace, and payment released on approval.',
  alternates: { canonical: '/how-it-works' },
};

// What different professionals contribute to one project. Wording adapts to the profession; capabilities link to their pages.
const CONTRIBUTIONS = [
  { role: 'Researcher', text: 'Identifies weak assumptions, evaluates evidence, and brings context to important decisions.', caps: ['challenging-assumptions', 'evaluating-source-credibility'] },
  { role: 'Designer', text: 'Understands user needs, challenges visual assumptions, and turns complex requirements into clear experiences.', caps: ['understanding-unmet-user-needs', 'aesthetic-judgment'] },
  { role: 'Developer', text: 'Evaluates architecture, security, integration and how the system behaves in the real world.', caps: ['making-architecture-tradeoffs', 'taking-responsibility-for-system-reliability'] },
  { role: 'Project manager', text: 'Coordinates people, resolves conflicts, manages uncertainty, and takes responsibility for delivery.', caps: ['coordinating-multidisciplinary-teams', 'conflict-resolution'] },
];

const CLIENT_STEPS = [
  { t: 'Publish a project', d: 'Start from a template or build your own table of roles.', icon: <IBriefcase size={22} /> },
  { t: 'Answer the right questions per role', d: 'Each role starts from the questions a pro would ask you. Add a budget and the human skills the seat needs.', icon: <IWallet size={22} /> },
  { t: 'Professionals take the seats', d: 'Each brings their own perspective and owns their part. You see who is working now.', icon: <IUsers size={22} /> },
  { t: 'Review, approve and pay per role', d: 'Reviews improve the result. Each person is paid on the agreed terms when you approve their part.', icon: <ICheck size={22} /> },
];
const PRO_STEPS = [
  { t: 'Build your profile', d: 'Your roles, rate and the human strengths you bring beyond the job title.', icon: <IUsers size={22} /> },
  { t: 'Find a project', d: 'Search open seats by role, budget and category.', icon: <ISearch size={22} /> },
  { t: 'Apply with a Connect', d: '60 free Connects a month. One per application.', icon: <IBolt size={22} /> },
  { t: 'Own your part and get paid', d: 'Question assumptions, flag risks for the team, deliver. Paid on approval at the price agreed up front.', icon: <IWallet size={22} /> },
];
const FEATURES = [
  { t: 'Different expertise, one project', d: 'Designer, developer, researcher, reviewer… each sees what the others miss.', icon: <ITable size={20} />, c: '#D6408B' },
  { t: 'A budget per role', d: 'Every seat has its own price, fixed or hourly.', icon: <IWallet size={20} />, c: '#1F9D63' },
  { t: 'Order or flexible', d: 'Run roles one after another, or all at once.', icon: <IClock size={20} />, c: '#3B5BDB' },
  { t: 'Project Manager option', d: 'Let a PM pick the roles and run the team.', icon: <IHr size={20} />, c: '#E8590C' },
  { t: 'Team chat and workspace', d: 'Messages, tasks, time logs and milestones in one place.', icon: <IMessage size={20} />, c: '#0B7285' },
  { t: 'Human skills per role', d: 'Every seat shows the judgment, care or responsibility it needs, not just a title.', icon: <IGrid size={20} />, c: '#7048E8' },
];

export default async function HowItWorks({ searchParams }: { searchParams: Promise<{ as?: string }> }) {
  const as = (await searchParams).as === 'pro' ? 'pro' : 'client';
  const steps = as === 'pro' ? PRO_STEPS : CLIENT_STEPS;
  return (
    <div className="hiw2">
      <section className="wrap hiw2-hero">
        <div>
          <p className="hiw2-kicker">How it works</p>
          <h1>
            One project. The right <em>people</em> around it.
          </h1>
          <p className="hiw2-lead">Better work happens when different expertise, human judgment and shared responsibility come together. Each professional owns their contribution; you keep approval of every part.</p>
          <div className="seg hiw2-seg" role="tablist">
            <Link href="/how-it-works" role="tab" className="seg-link" aria-checked={as === 'client'}>
              For clients
            </Link>
            <Link href="/how-it-works?as=pro" role="tab" className="seg-link" aria-checked={as === 'pro'}>
              For professionals
            </Link>
          </div>
        </div>
        <div className="lp-art">
          <HeroStory scenarios={HERO_SCENARIOS.map((s) => ({ ...s, photos: s.seats.map((x) => hasPhoto(x.name)) }))} />
        </div>
      </section>

      <section className="wrap hiw2-steps">
        {steps.map((s, i) => (
          <div key={s.t} className="hiw2-step">
            <span className="hiw2-n">{i + 1}</span>
            <span className="hiw2-ico">{s.icon}</span>
            <b>{s.t}</b>
            <p>{s.d}</p>
          </div>
        ))}
      </section>

      <section className="wrap hiw2-sec">
        <h2>Everything a team needs</h2>
        <div className="hiw2-feats">
          {FEATURES.map((f) => (
            <div key={f.t} className="hiw2-feat" style={{ ['--c' as string]: f.c }}>
              <span>{f.icon}</span>
              <b>{f.t}</b>
              <p>{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="wrap hiw2-sec">
        <h2>Popular tables</h2>
        <div className="hiw2-tables">
          {POPULAR_TEMPLATES.map((t) => (
            <Link key={t.key} href="/submit" className="hiw2-table">
              <MiniTable seats={t.roles.map((r) => ({ name: r.title, open: true }))} size={180} prices={false} />
              <b>{t.name}</b>
              <span>{t.roles.map((r) => r.title).join(' · ')}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="wrap hiw2-sec">
        <h2>Why a table, not one freelancer</h2>
        <div className="dt-wrap">
          <table className="dt hiw2-cmp">
            <thead>
              <tr>
                <th />
                <th>One freelancer</th>
                <th>Agency</th>
                <th className="hiw2-us">MadeVisa</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['Several specialists on one project', 'No', 'Yes', 'Yes'],
                ['You choose each person', 'Yes', 'No', 'Yes'],
                ['Price per role, set by you', 'One price', 'Bundled', 'Yes'],
                ['Pay each part on approval', 'Partly', 'Rarely', 'Yes'],
                ['One chat and workspace for the team', 'No', 'Their tools', 'Yes'],
                ['Several professional perspectives on the result', 'No', 'Internal only', 'Yes'],
                ['A ready brief of questions per role', 'No', 'Their process', 'Yes'],
                ['Published fees, no markup', 'Platform-dependent', 'Markup built in', 'Yes'],
              ].map((r) => (
                <tr key={r[0]}>
                  <td>{r[0]}</td>
                  <td className="muted">{r[1]}</td>
                  <td className="muted">{r[2]}</td>
                  <td className="hiw2-us">
                    <ICheck size={16} /> {r[3]}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="wrap hiw2-sec" aria-labelledby="hv-title">
        <div className="lp-section-head">
          <h2 id="hv-title" className="lp-h2">
            One project. Different expertise. Better decisions.
          </h2>
          <Link href="/human-jobs/roles" className="lp-more">
            Explore human capabilities
          </Link>
        </div>
        <p className="lp-hv-lead">AI can help produce the work. People bring the judgment, verification, collaboration and responsibility that make the work worth trusting, and every seat on MadeVisa names which of those it needs.</p>
        <ul className="lp-hv">
          {CONTRIBUTIONS.map((c) => (
            <li key={c.role}>
              <b>{c.role}</b>
              <p>{c.text}</p>
              <SkillChips skills={c.caps.map((id) => ({ id, name: capLabel(id) }))} size="xs" />
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap hiw2-sec">
        <div className="lp-seat">
          <div>
            <h2 className="lp-h2">Bring the right people to your project.</h2>
            <p>
              See the <Link href="/pricing" className="link">fees</Link>, <Link href="/compare" className="link">compare with Upwork, Fiverr and Toptal</Link>, or start now.
            </p>
          </div>
          <div className="lp-seat-cta">
            <Link href="/submit" className="btn btn-ink btn-lg">
              Publish a project
            </Link>
            <Link href="/tables" className="btn btn-lg">
              Find a project
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
