// Small pieces for professional profiles and the private client card.
import Link from 'next/link';
import { ROLES } from '@/lib/roles.ts';
import { countryName, proLabel, type ClientCard, type ProCard } from '@/lib/pros.ts';
import { Avatar, shortDate } from './ui.tsx';
import { RoleIcon } from './RoleIcon.tsx';
import { SkillExpand, SkillHover } from './human/SkillChips.tsx';
import { capLabel, skillChipsFor } from '@/lib/human/store.ts';

export function LinkedInIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect width="24" height="24" rx="4" fill="#0A66C2" />
      <path d="M6.9 9.6h2.6V18H6.9zM8.2 5.6a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM11.1 9.6h2.5v1.2h.1c.4-.7 1.2-1.4 2.6-1.4 2.7 0 3.2 1.8 3.2 4.1V18h-2.6v-4c0-1 0-2.2-1.4-2.2s-1.6 1.1-1.6 2.1V18h-2.6z" fill="#fff" />
    </svg>
  );
}

/** The LinkedIn badge that sits right next to a professional's name. */
export function LinkedInBadge({ url, size = 16 }: { url: string; size?: number }) {
  if (!url) return null;
  return (
    <a className="li-badge" href={url} target="_blank" rel="noopener noreferrer nofollow" aria-label="LinkedIn profile" title="LinkedIn profile">
      <LinkedInIcon size={size} />
    </a>
  );
}

export function flagEmoji(code: string | null | undefined): string {
  if (!code || !/^[A-Z]{2}$/.test(code)) return '';
  return String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

export function Stars({ value }: { value: number | null }) {
  if (value === null) return <span className="tiny muted">No ratings yet</span>;
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  return (
    <span className="stars" aria-label={`${value.toFixed(1)} out of 5`}>
      <span className="stars-bg">★★★★★</span>
      <span className="stars-fg" style={{ width: `${pct}%` }}>
        ★★★★★
      </span>
      <b>{value.toFixed(1)}</b>
    </span>
  );
}

const usd = (c: number) => `$${(c / 100).toLocaleString('en-US', { maximumFractionDigits: c % 100 ? 2 : 0 })}`;

/** One professional in the directory: Upwork-style card. */
export function ProCardView({ c }: { c: ProCard }) {
  const label = proLabel(c);
  return (
    <article className="pro-card">
      <Link href={`/u/${c.handle}`} className="pro-av" tabIndex={-1} aria-hidden="true">
        <Avatar name={c.name} seed={c.handle} size={64} />
        {c.available ? <span className="pro-dot" title="Available now" /> : null}
      </Link>
      <div className="pro-main">
        <div className="pro-name">
          <Link href={`/u/${c.handle}`} className="strong">
            {c.name}
          </Link>
          <LinkedInBadge url={c.linkedin_url} />
          {c.identity_verified ? <span className="pill pill-ok tiny">ID verified</span> : null}
          {label ? <span className="pill pill-ember tiny">{label}</span> : null}
        </div>
        <p className="pro-headline">{c.headline || 'Professional'}</p>
        <p className="tiny muted">
          {c.country ? `${flagEmoji(c.country)} ${countryName(c.country)}` : ''}
          {c.years_experience !== null ? ` · ${c.years_experience} yrs experience` : ''}
          {c.languages.length ? ` · ${c.languages.join(', ')}` : ''}
        </p>
        <div className="pro-stats">
          <span>
            <b>{c.successRate === null ? 'New' : `${Math.round(c.successRate * 100)}%`}</b> job success
          </span>
          <span>
            <b>{usd(c.earnedCents)}</b> earned
          </span>
          <span>
            <b>{c.approved}</b> approved takes
          </span>
          <Stars value={c.avgQuality} />
        </div>
        <ul className="pro-skills">
          {c.specializations.map((t) => (
            <li key={t} className="pro-spec">
              <SkillHover skills={skillChipsFor(t)} title={t}>
                <span>{t}</span>
              </SkillHover>
            </li>
          ))}
          {c.skills.map((r) => (
            <li key={r} style={{ ['--c' as string]: ROLES[r].color }}>
              <RoleIcon role={r} size={13} /> {ROLES[r].name}
              {c.badges.includes(r) ? <span title="Role badge: 3+ approved takes"> ✓</span> : null}
            </li>
          ))}
        </ul>
        <div className="pro-hs">
          {c.humanSkills.length ? (
            <SkillExpand skills={c.humanSkills.map((id) => ({ id, name: capLabel(id) }))} label="Human strengths" />
          ) : c.specializations[0] ? (
            <SkillExpand skills={skillChipsFor(c.specializations[0])} label={`Typical human skills for ${c.specializations[0]}`} />
          ) : null}
        </div>
      </div>
      <div className="pro-side">
        <b className="pro-rate">{c.hourly_rate_cents ? `${usd(c.hourly_rate_cents)}/h` : c.rate_cents ? usd(c.rate_cents) : '—'}</b>
        <span className="tiny muted">{c.hourly_rate_cents ? (c.rate_cents ? `hourly · fixed from ${usd(c.rate_cents)}` : 'hourly rate') : 'usual fixed price'}</span>
        <Link className="btn btn-sm btn-ember" href={`/u/${c.handle}`}>
          View profile
        </Link>
      </div>
    </article>
  );
}

/** What a professional sees about a client: like Upwork, no name link and no profile page. */
export function ClientCardView({ c, warning }: { c: ClientCard; warning?: string | null }) {
  return (
    <div className="card stack client-card" style={{ ['--gap' as string]: '8px' }}>
      <p className="label small" style={{ margin: 0 }}>
        About the client
      </p>
      <p className="strong">{c.shortName}</p>
      <div className="trust-score">
        <span className={c.hireRate === null ? '' : c.hireRate >= 0.6 ? 'good' : 'bad'}>
          <b>{c.hireRate === null ? '–' : `${Math.round(c.hireRate * 100)}%`}</b> hire rate
        </span>
        <span className={c.cancelled ? 'bad' : 'good'}>
          <b>{c.cancelled}</b> cancelled
        </span>
      </div>
      <p className="row" style={{ ['--gap' as string]: '8px' }}>
        {c.paymentVerified ? <span className="pill pill-ok">✓ Payment verified</span> : <span className="pill pill-warn">Payment not verified yet</span>}
      </p>
      {c.country ? (
        <p className="small">
          {flagEmoji(c.country)} {countryName(c.country)}
        </p>
      ) : null}
      <div className="summary-row small">
        <span className="muted">Tables posted</span>
        <b>{c.tablesPosted}</b>
      </div>
      <div className="summary-row small">
        <span className="muted">Paid to professionals</span>
        <b>{usd(c.spentCents)}</b>
      </div>
      <div className="summary-row small">
        <span className="muted">Seats filled</span>
        <b>{c.hireRate === null ? '—' : `${Math.round(c.hireRate * 100)}%`}</b>
      </div>
      <div className="summary-row small">
        <span className="muted">Member since</span>
        <span>{c.memberSince ? shortDate(c.memberSince) : '—'}</span>
      </div>
      {warning ? <p className="notice notice-warn tiny">Heads up: this client {warning}.</p> : null}
      <p className="tiny muted">Clients stay private. You see their record, not their profile.</p>
    </div>
  );
}
