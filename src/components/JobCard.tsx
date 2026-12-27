// A project as a compact job listing (Upwork Find Work): details on the left, budget, table and apply on the right.
import Link from 'next/link';
import type { JobView } from '@/lib/jobView.ts';
import { money } from '@/lib/roles.ts';
import { countryName } from '@/lib/pros.ts';
import { CONNECTS_PER_APPLICATION } from '@/lib/connects.ts';
import { MiniTable, seatColor } from './MiniTable.tsx';
import { IPin, IStar, IVerified } from './Icons.tsx';
import { RoleSkillsExpand, SkillHover } from './human/SkillChips.tsx';
import { skillChipsFor } from '@/lib/human/store.ts';
import { HumanContributionBox } from './HumanContributionBox.tsx';

const k = (cents: number) => {
  const d = cents / 100;
  if (d >= 1000) return `$${(d / 1000).toFixed(d % 1000 >= 100 ? 1 : 0)}k`;
  return `$${Math.round(d)}`;
};

/** locked: signed-out visitors see the table, seats and roles; the project details are blurred behind a sign-up link. */
export function JobCard({ job, applyHref, locked = false }: { job: JobView; applyHref?: string; locked?: boolean }) {
  const open = job.roles.filter((r) => r.open).length;
  const hourly = job.roles.some((r) => r.hourly);
  const fixed = job.roles.some((r) => !r.hourly);
  const pricing = hourly && fixed ? 'Fixed + hourly' : hourly ? 'Hourly' : 'Fixed-price';
  const c = job.client;
  return (
    <article className={`jc${locked ? ' jc-locked' : ''}`}>
      <div className="jc-main">
        <div className="jc-head">
        {locked ? (
          <Link className="jc-lock" href="/signup?as=pro">
            <b>Sign up free to see this project</b>
            <span>Title, brief and client details are for professionals. 60 free Connects every month.</span>
            <i>Join as a professional →</i>
          </Link>
        ) : null}
        <div className="jc-blur" aria-hidden={locked || undefined}>
        <p className="jc-meta">
          {job.example ? <span className="jc-ex">Example</span> : null}
          Posted {job.posted}
          <span aria-hidden="true">·</span>
          <span className="jc-cat">{job.category}</span>
        </p>
        <h3 className="jc-title">
          {locked ? <span>Remote project with {job.roles.length} open roles on MadeVisa</span> : <Link href={job.href}>{job.title}</Link>}
        </h3>
        <p className="jc-facts">
          <span>{pricing}</span>
          <span>{job.roles.length} roles</span>
          <span>{job.sequential ? 'In order' : 'Flexible order'}</span>
          {job.duration ? <span>{job.duration}</span> : null}
        </p>
        <p className="jc-desc">{locked ? 'The brief, deliverables and the client’s main question are shown to signed-in professionals. Create a free account to read the full project and apply for a seat.' : job.description}</p>
        </div>
        </div>
        <ul className="jc-roles" aria-label="Roles">
          {job.roles.map((r, i) => {
            const skills = r.skills ?? skillChipsFor(r.name);
            return (
              <li key={i} className={r.open ? 'open' : r.working ? 'working' : 'filled'}>
                <SkillHover skills={skills} title={r.name}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <i className="jc-dot" style={{ background: seatColor({ name: r.name }) }} />
                    <span className="jc-role-n">{r.name}</span>
                    <b>
                      {money(r.cents)}
                      {r.hourly ? ' max' : ''}
                    </b>
                    {!r.open ? <i>{r.working ? 'Working' : 'Filled'}</i> : null}
                  </span>
                </SkillHover>
              </li>
            );
          })}
        </ul>
        <RoleSkillsExpand roles={job.roles.map((r) => ({ name: r.name, skills: r.skills ?? skillChipsFor(r.name) }))} />
        <HumanContributionBox trace={job.trace} />
        {job.tags.length ? (
          <ul className="jc-tags" aria-label="Skills">
            {job.tags.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        ) : null}
        <p className={`jc-client${locked ? ' jc-blur' : ''}`} aria-hidden={locked || undefined}>
          {c.paymentVerified ? (
            <span>
              <IVerified size={15} /> Payment verified
            </span>
          ) : (
            <span className="muted">Payment unverified</span>
          )}
          {c.rating !== null ? (
            <span>
              <IStar size={15} /> {c.rating.toFixed(1)}
            </span>
          ) : null}
          {c.spentCents ? <span>{k(c.spentCents)} spent</span> : null}
          {c.hireRate !== undefined && c.hireRate !== null ? <span className={c.hireRate >= 0.6 ? 'good' : 'bad'}>{Math.round(c.hireRate * 100)}% hire rate</span> : null}
          {c.cancelled ? <span className="bad">{c.cancelled} cancelled</span> : null}
          {c.country ? (
            <span>
              <IPin size={15} /> {countryName(c.country)}
            </span>
          ) : null}
        </p>
      </div>
      <aside className="jc-side">
        <div className="jc-budget">
          <span>Budget</span>
          <b>{money(job.budgetCents)}</b>
          <i>{pricing}</i>
        </div>
        <div className="jc-table">
          <MiniTable seats={job.roles.map((r) => ({ name: r.name, cents: r.cents, open: r.open, working: r.working }))} size={104} />
          <span>
            <b>{open}</b> of {job.roles.length} roles open
          </span>
        </div>
        {locked ? (
          <Link className="btn btn-ink btn-sm jc-apply" href="/signup?as=pro">
            Sign up to apply
          </Link>
        ) : open && !applyHref && !job.example ? (
          <a className="btn btn-ink btn-sm jc-apply" href={`${job.href}/apply`} target="_blank" rel="noopener">
            Apply
          </a>
        ) : (
          <Link className="btn btn-ink btn-sm jc-apply" href={applyHref ?? job.href}>
            {open ? 'Apply' : 'View project'}
          </Link>
        )}
        {open ? <span className="jc-connects">{CONNECTS_PER_APPLICATION} Connect to apply</span> : null}
      </aside>
    </article>
  );
}
