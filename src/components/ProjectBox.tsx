// Landing page project card: header (category, title, client), round table of roles with expandable + hoverable
// human skills per specialization, and verified TRACE Human Contribution summary.
import Link from 'next/link';
import type { JobView } from '@/lib/jobView.ts';
import { money } from '@/lib/roles.ts';
import { countryName } from '@/lib/pros.ts';
import { MiniTable, seatColor } from './MiniTable.tsx';
import { IPin, IVerified } from './Icons.tsx';
import { SkillExpand, SkillHover } from './human/SkillChips.tsx';
import { skillChipsFor } from '@/lib/human/store.ts';
import { HumanContributionBox } from './HumanContributionBox.tsx';

export function ProjectBox({ job, applyHref }: { job: JobView; applyHref?: string }) {
  const open = job.roles.filter((r) => r.open).length;
  return (
    <article className="pb">
      <header className="pb-head">
        <p className="pb-cat">
          <span>{job.category}</span>
          {job.example ? <i>Example</i> : null}
        </p>
        <h3 className="pb-title">
          <Link href={job.href}>{job.title}</Link>
        </h3>
        <p className="pb-client">
          {job.client.paymentVerified ? (
            <span>
              <IVerified size={14} /> Verified
            </span>
          ) : null}
          {job.client.country ? (
            <span>
              <IPin size={14} /> {countryName(job.client.country)}
            </span>
          ) : null}
          <span>{job.sequential ? 'In order' : 'Flexible'}</span>
        </p>
      </header>
      <div className="pb-table">
        <MiniTable seats={job.roles.map((r) => ({ name: r.name, cents: r.cents, open: r.open, working: r.working }))} total={job.budgetCents} size={230} />
        <ul className="pb-roles" aria-label="Roles">
          {job.roles.slice(0, 6).map((r, i) => {
            const skills = r.skills ?? skillChipsFor(r.name);
            return (
              <li key={i} className={`${r.open ? '' : 'done'} pb-role-x`}>
                <SkillHover skills={skills} title={r.name} className="hsk-hover-block">
                  <span className="pb-role-line">
                    <i style={{ background: seatColor({ name: r.name }) }} />
                    <span>{r.name}</span>
                    <b>{money(r.cents)}</b>
                  </span>
                </SkillHover>
                <SkillExpand skills={skills} />
              </li>
            );
          })}
          {job.roles.length > 6 ? <li className="more">+{job.roles.length - 6} more roles</li> : null}
        </ul>
      </div>
      {job.trace?.verified ? <HumanContributionBox trace={job.trace} compact /> : null}
      <footer className="pb-foot">
        <span className="pb-budget">
          <i>Budget</i>
          <b>{money(job.budgetCents)}</b>
        </span>
        <span className="pb-open">
          <b>{open}</b>/{job.roles.length} open
        </span>
        {applyHref || job.example ? (
          <Link className="btn btn-ink btn-sm" href={applyHref ?? job.href}>
            Apply
          </Link>
        ) : (
          <a className="btn btn-ink btn-sm" href={`${job.href}/apply`} target="_blank" rel="noopener">
            Apply
          </a>
        )}
      </footer>
    </article>
  );
}
