'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { jobPath, type BoardRow } from '../../shared/jobs.ts';
import type { VisaRouteBrief } from '@/lib/madevisaJobs.ts';

type CountryOpt = { code: string; name: string; count: number; visaCount: number };

const FEATURED_CORRIDORS = ['DE', 'NL', 'GB', 'IE', 'CA', 'US', 'FR', 'ES'];
const NEW_HOURS = 6;
const PAGE_SIZE = 24;

function shortAgo(unixSeconds: number, nowMs: number) {
  const s = Math.max(0, Math.round((nowMs - unixSeconds * 1000) / 1000));
  if (s < 3600) {
    const m = Math.max(1, Math.round(s / 60));
    return { val: `${m}m`, unit: 'ago', full: `${m} min ago` };
  }
  if (s < 86400) {
    const h = Math.round(s / 3600);
    return { val: `${h}h`, unit: 'ago', full: `${h} h ago` };
  }
  const d = Math.max(1, Math.round(s / 86400));
  return { val: `${d}d`, unit: 'ago', full: d === 1 ? '1 day ago' : `${d} days ago` };
}

function isoToFlagEmoji(code: string): string {
  if (!code || code.length !== 2) return '🌍';
  return code
    .toUpperCase()
    .split('')
    .map((c) => String.fromCodePoint(127397 + c.charCodeAt(0)))
    .join('');
}

export function MadeVisaJobBoard({
  jobs,
  countryNames,
  countries,
  visaBriefs,
  initialCountry = '',
  visaOnly = false,
  compact = false,
  limit,
  updated = '',
}: {
  jobs: BoardRow[];
  countryNames: Record<string, string>;
  countries: CountryOpt[];
  visaBriefs: Record<string, VisaRouteBrief>;
  initialCountry?: string;
  visaOnly?: boolean;
  compact?: boolean;
  limit?: number;
  updated?: string;
}) {
  const [q, setQ] = useState('');
  const [country, setCountry] = useState(initialCountry.toUpperCase());
  const [days, setDays] = useState<string>('');
  const [visa, setVisa] = useState(visaOnly);
  const [remote, setRemote] = useState(false);
  const [salary, setSalary] = useState(false);
  const [page, setPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [nowMs] = useState(() => Date.now());

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const maxAgeSec = days ? Number(days) * 86400 : 0;
    return jobs.filter((r) => {
      const [, title, company, cCode, city, isRemote, vFlag, postedSec, , hasSalary] = r;
      if (visa && vFlag !== 1) return false;
      if (remote && isRemote !== 1) return false;
      if (salary && hasSalary !== 1) return false;
      if (country && cCode !== country) return false;
      if (maxAgeSec && nowMs / 1000 - postedSec > maxAgeSec) return false;
      if (needle) {
        const cLabel = (countryNames[cCode] ?? cCode).toLowerCase();
        const hay = `${title} ${company} ${city} ${cLabel}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [jobs, q, country, days, visa, remote, salary, countryNames, nowMs]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = limit ? filtered.slice(0, limit) : filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleCopy = async (e: React.MouseEvent, id: string, href: string) => {
    e.preventDefault();
    e.stopPropagation();
    const full = `${window.location.origin}${href}`;
    try {
      await navigator.clipboard.writeText(full);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
    } catch {
      // clipboard unavailable
    }
  };

  const resetAndSet = (fn: () => void) => {
    fn();
    setPage(1);
  };

  return (
    <div className="mv-jobs-scope">
      {!compact && visaOnly && (
        <div className="corridor-bar" role="group" aria-label="Filter by relocation corridor">
          <button
            type="button"
            className={`corridor-btn${!country ? ' active' : ''}`}
            onClick={() => resetAndSet(() => setCountry(''))}
          >
            <span className="cflag cflag-world" aria-hidden="true">🌍</span>
            <span className="cb-body">
              <b>All corridors</b>
              <small>{jobs.filter((r) => r[6] === 1).length.toLocaleString('en-US')} sponsored</small>
            </span>
          </button>
          {FEATURED_CORRIDORS.filter((code) => visaBriefs[code]).map((code) => {
            const b = visaBriefs[code];
            const count = jobs.filter((r) => r[6] === 1 && r[3] === code).length;
            return (
              <button
                key={code}
                type="button"
                className={`corridor-btn${country === code ? ' active' : ''}`}
                onClick={() => resetAndSet(() => setCountry(code))}
              >
                <span className="cflag" aria-hidden="true">{isoToFlagEmoji(code)}</span>
                <span className="cb-body">
                  <b>{b.country}</b>
                  <small>{b.visaName}{count ? ` · ${count}` : ''}</small>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {!compact && (
        <form
          className="mv-filter-bar"
          role="search"
          onSubmit={(e) => e.preventDefault()}
        >
          <input
            type="search"
            value={q}
            onChange={(e) => resetAndSet(() => setQ(e.target.value))}
            placeholder={visaOnly ? 'Search sponsored role, skill, company or city' : 'Job title, skill, company or city'}
            aria-label="Search jobs"
          />
          <select
            value={country}
            onChange={(e) => resetAndSet(() => setCountry(e.target.value))}
            aria-label="Filter by country"
          >
            <option value="">All countries ({countries.length})</option>
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name} ({(visa ? c.visaCount : c.count).toLocaleString('en-US')})
              </option>
            ))}
          </select>
          <select
            value={days}
            onChange={(e) => resetAndSet(() => setDays(e.target.value))}
            aria-label="Posted timeframe"
          >
            <option value="">Any time (7d)</option>
            <option value="1">Last 24h</option>
            <option value="3">Last 3 days</option>
          </select>
          <div className="mv-filter-checks">
            {!visaOnly && (
              <label className={`mv-chk${visa ? ' is-on' : ''}`}>
                <input type="checkbox" checked={visa} onChange={(e) => resetAndSet(() => setVisa(e.target.checked))} />
                <span>Visa sponsorship</span>
              </label>
            )}
            <label className={`mv-chk${remote ? ' is-on' : ''}`}>
              <input type="checkbox" checked={remote} onChange={(e) => resetAndSet(() => setRemote(e.target.checked))} />
              <span>Remote</span>
            </label>
            <label className={`mv-chk${salary ? ' is-on' : ''}`}>
              <input type="checkbox" checked={salary} onChange={(e) => resetAndSet(() => setSalary(e.target.checked))} />
              <span>Salary shown</span>
            </label>
            <span className="mv-count-chip" style={{ marginLeft: 'auto' }}>
              <b>{filtered.length.toLocaleString('en-US')}</b> matching roles{updated ? ` · live` : ''}
            </span>
          </div>
        </form>
      )}

      {visible.length === 0 ? (
        <div className="card" style={{ padding: '36px', textAlign: 'center' }}>
          <p style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>No matching roles right now.</p>
          <p className="muted" style={{ margin: '8px 0 0' }}>Try clearing a filter or broadening your search term.</p>
        </div>
      ) : visaOnly && !compact ? (
        <ul className="visa-list">
          {visible.map((r, idx) => {
            const [id, title, company, cCode, city, isRemoteFlag, vFlag, postedSec, arrangement] = r;
            const href = jobPath({ id, title, company });
            const t = shortAgo(postedSec, nowMs);
            const fresh = nowMs - postedSec * 1000 < NEW_HOURS * 3600_000;
            const cLabel = countryNames[cCode] ?? cCode;
            const place = [city && city !== cLabel ? city : '', cLabel].filter(Boolean).join(', ') + (isRemoteFlag ? ' · remote' : '');
            const brief = cCode ? visaBriefs[cCode] : undefined;
            const neededVisa = brief ? brief.visaName : isRemoteFlag ? 'Remote / Digital Nomad or EOR' : 'Employer-sponsored work permit';
            const routeMeta = brief ? `${brief.prText} · ${brief.validity}` : 'Confirm national work permit requirements with employer';
            const reqLine = brief?.reqs.length ? brief.reqs.join(' · ') : 'Direct sponsorship stated in listing';
            return (
              <li key={id} className={`visa-strip-card tone-${idx % 6}${fresh ? ' is-new' : ''}`}>
                <div className="jc-notch" aria-label={`Posted ${t.full}`} title={`Posted ${t.full}`}>
                  <span className="jc-time-circle">
                    <b>{t.val}</b>
                    <small>{t.unit}</small>
                  </span>
                </div>
                <div className="vs-role">
                  <div className="vs-role-top">
                    <div className="jc-tags vs-tags">
                      {fresh && <span className="tag tag-new">NEW</span>}
                      {vFlag === 1 && <span className="tag tag-visa">VISA</span>}
                      {(isRemoteFlag || arrangement === 'remote') && <span className="tag tag-remote">REMOTE</span>}
                      {!isRemoteFlag && arrangement === 'hybrid' && <span className="tag">HYBRID</span>}
                    </div>
                    <h3 className="jc-title vs-title">
                      <Link className="jl-t" href={href}>{title}</Link>
                    </h3>
                  </div>
                  <p className="jc-company"><b className="jc-co">{company}</b></p>
                  <p className="jc-loc">
                    <span className="jc-flags" aria-hidden="true">
                      <span className="cflag">{cCode ? isoToFlagEmoji(cCode) : '🌍'}</span>
                    </span>
                    <span className="jc-place">{place || 'Remote'}</span>
                  </p>
                </div>
                <div className="vs-route-panel">
                  <div className="vs-route-row">
                    <span className="vs-k">Needed visa</span>
                    <strong className="vs-visa-name">{neededVisa}</strong>
                  </div>
                  <div className="vs-route-row">
                    <span className="vs-k">Relocation route</span>
                    <span className="vs-route-val">{routeMeta}</span>
                  </div>
                  <p className="vs-route-reqs">{reqLine}</p>
                </div>
                <div className="vs-actions">
                  <Link className="jc-pill-btn vs-cta" href={href}>View role</Link>
                  <button
                    type="button"
                    className={`jc-ico-btn${copiedId === id ? ' copied' : ''}`}
                    onClick={(e) => handleCopy(e, id, href)}
                    title="Copy job link"
                    aria-label={`Copy link for ${title}`}
                  >
                    {copiedId === id ? '✓' : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                      </svg>
                    )}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <ul className="joblist">
          {visible.map((r, idx) => {
            const [id, title, company, cCode, city, isRemoteFlag, vFlag, postedSec, arrangement] = r;
            const href = jobPath({ id, title, company });
            const t = shortAgo(postedSec, nowMs);
            const fresh = nowMs - postedSec * 1000 < NEW_HOURS * 3600_000;
            const cLabel = countryNames[cCode] ?? cCode;
            const place = [city && city !== cLabel ? city : '', cLabel].filter(Boolean).join(', ') + (isRemoteFlag ? ' · remote' : '');
            return (
              <li key={id} className={`job-card tone-${idx % 6}${fresh ? ' is-new' : ''}${vFlag === 1 ? ' has-visa' : ''}`}>
                <div className="jc-notch" aria-label={`Posted ${t.full}`} title={`Posted ${t.full}`}>
                  <span className="jc-time-circle">
                    <b>{t.val}</b>
                    <small>{t.unit}</small>
                  </span>
                </div>
                <div className="jc-head">
                  {(fresh || vFlag === 1 || isRemoteFlag || arrangement === 'remote' || arrangement === 'hybrid') && (
                    <div className="jc-tags">
                      {fresh && <span className="tag tag-new">NEW</span>}
                      {vFlag === 1 && <span className="tag tag-visa">VISA</span>}
                      {(isRemoteFlag || arrangement === 'remote') && <span className="tag tag-remote">REMOTE</span>}
                      {!isRemoteFlag && arrangement === 'hybrid' && <span className="tag">HYBRID</span>}
                    </div>
                  )}
                  <h3 className="jc-title">
                    <Link className="jl-t" href={href}>{title}</Link>
                  </h3>
                </div>
                <div className="jc-meta">
                  <p className="jc-company"><b className="jc-co">{company}</b></p>
                  <p className="jc-loc">
                    <span className="jc-flags" aria-hidden="true">
                      <span className="cflag">{cCode ? isoToFlagEmoji(cCode) : '🌍'}</span>
                    </span>
                    <span className="jc-place">{place || (isRemoteFlag ? 'Remote' : 'Several locations')}</span>
                  </p>
                </div>
                <div className="jc-actions">
                  <Link className="jc-pill-btn" href={href}>View role</Link>
                  <button
                    type="button"
                    className={`jc-ico-btn${copiedId === id ? ' copied' : ''}`}
                    onClick={(e) => handleCopy(e, id, href)}
                    title="Copy job link"
                    aria-label={`Copy link for ${title}`}
                  >
                    {copiedId === id ? '✓' : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                      </svg>
                    )}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {!limit && totalPages > 1 && (
        <div className="mv-jobs-pager">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            « Previous
          </button>
          <span>Page {safePage} of {totalPages}</span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next »
          </button>
        </div>
      )}
    </div>
  );
}
