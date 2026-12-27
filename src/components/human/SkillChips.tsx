// Human skills shown next to a specialization: compact chips, expandable "Human skills" row with an arrow,
// and an accessible hover/focus popover ("SkillHover") that works anywhere a specialization appears.
// Server-safe (no hooks). Each chip links to the capability page so the skill is explained, not just named.
import Link from 'next/link';
import type { ReactNode } from 'react';
import { HxIcon } from './HxIcon.tsx';

export interface SkillChip {
  id: string;
  name: string;
}

export function SkillChips({ skills, max = 4, size = 'sm', link = true }: { skills: SkillChip[]; max?: number; size?: 'xs' | 'sm'; link?: boolean }) {
  if (!skills.length) return null;
  const shown = skills.slice(0, max);
  const more = skills.length - shown.length;
  return (
    <ul className={`hsk-chips hsk-${size}`} aria-label="Human skills">
      {shown.map((s) => (
        <li key={s.id}>
          {link ? (
            <Link href={`/human-jobs/capabilities/${s.id}`} title={`What ${s.name.toLowerCase()} means and where it matters`}>
              {s.name}
            </Link>
          ) : (
            <span>{s.name}</span>
          )}
        </li>
      ))}
      {more > 0 ? <li className="hsk-more">+{more}</li> : null}
    </ul>
  );
}

/** "Human skills ▾" under a specialization: closed by default, opens to the chips. */
export function SkillExpand({ skills, label = 'Human skills', open = false }: { skills: SkillChip[]; label?: string; open?: boolean }) {
  if (!skills.length) return null;
  return (
    <details className="hsk-x" open={open}>
      <summary>
        <HxIcon name="sparkles" size={13} />
        <span>{label}</span>
        <i>{skills.length}</i>
        <HxIcon name="chevronDown" size={13} className="hsk-x-arrow" />
      </summary>
      <SkillChips skills={skills} max={12} size="xs" />
    </details>
  );
}

/** Hover/focus popover for any specialization badge, row, or link. Uses pure CSS :hover/:focus-within (server-safe). */
export function SkillHover({
  skills,
  title,
  children,
  className = '',
  linkChips = true,
  align = 'left',
}: {
  skills: SkillChip[];
  title?: string;
  children: ReactNode;
  className?: string;
  linkChips?: boolean;
  align?: 'left' | 'right';
}) {
  if (!skills.length) return <>{children}</>;
  return (
    <span className={`hsk-hover${align === 'right' ? ' hsk-hover-r' : ''}${className ? ` ${className}` : ''}`}>
      {children}
      <span className="hsk-pop" role="tooltip">
        <span className="hsk-pop-head">
          <HxIcon name="sparkles" size={12} />
          <b>{title ? `Human skills · ${title}` : 'Human skills'}</b>
          <i>{skills.length}</i>
        </span>
        <SkillChips skills={skills} max={6} size="xs" link={linkChips} />
      </span>
    </span>
  );
}

/** For a whole team: "Human skills · N ▾" opening to one row per role (role name, then its chips). */
export function RoleSkillsExpand({ roles, label = 'Human skills this team needs' }: { roles: { name: string; skills: SkillChip[] }[]; label?: string }) {
  const withSkills = roles.filter((r) => r.skills.length);
  if (!withSkills.length) return null;
  const total = new Set(withSkills.flatMap((r) => r.skills.map((s) => s.id))).size;
  return (
    <details className="hsk-x hsk-team">
      <summary>
        <HxIcon name="sparkles" size={13} />
        <span>{label}</span>
        <i>{total}</i>
        <HxIcon name="chevronDown" size={13} className="hsk-x-arrow" />
      </summary>
      <div className="hsk-team-rows">
        {withSkills.map((r, i) => (
          <div key={`${r.name}-${i}`}>
            <b>{r.name}</b>
            <SkillChips skills={r.skills} max={5} size="xs" />
          </div>
        ))}
      </div>
    </details>
  );
}
