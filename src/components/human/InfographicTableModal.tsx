'use client';
// Interactive detailed table workspace opened from any infographic (Global Job Market or Employee Profession Outlook).
// Displays professions, 2026–2030 growth forecasts, AI exposure, technical skills, tiered human capabilities
// (Essential / Highly valuable / Complementary), alternative careers, and live matching open MadeVisa projects.
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { GKind } from '@/lib/human/graph.ts';
import type { InfographicTableData } from '@/lib/human/projectIntelligence.ts';
import { money } from '@/lib/roles.ts';

interface Props {
  open: boolean;
  focusKind: GKind;
  focusId: string;
  focusTitle: string;
  onClose: () => void;
  onSelectRole?: (roleId: number, title: string) => void;
}

export function InfographicTableModal({ open, focusKind, focusId, focusTitle, onClose, onSelectRole }: Props) {
  const [data, setData] = useState<InfographicTableData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'professions' | 'projects'>('professions');
  const [q, setQ] = useState('');
  const [outlookFilter, setOutlookFilter] = useState<'all' | 'growing' | 'stable' | 'risk'>('all');

  useEffect(() => {
    if (!open) return;
    let live = true;
    setLoading(true);
    setError('');
    const x = focusId ? `${focusKind}.${focusId}` : focusKind;
    fetch(`/api/human/table?x=${encodeURIComponent(x)}`)
      .then(async (r) => {
        if (!r.ok) throw new Error('Could not load table.');
        return (await r.json()) as InfographicTableData;
      })
      .then((d) => {
        if (!live) return;
        setData(d);
        setLoading(false);
      })
      .catch(() => {
        if (!live) return;
        setError('Could not load the detailed table right now. Try again in a moment.');
        setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [open, focusKind, focusId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filteredProfessions = useMemo(() => {
    if (!data) return [];
    const low = q.trim().toLowerCase();
    return data.professions.filter((p) => {
      if (outlookFilter === 'growing' && p.outlook !== 'growing' && p.outlook !== 'specialized') return false;
      if (outlookFilter === 'stable' && p.outlook !== 'stable' && p.outlook !== 'unclear') return false;
      if (outlookFilter === 'risk' && p.outlook !== 'shrinking' && p.outlook !== 'displaced') return false;
      if (!low) return true;
      const hay = `${p.title} ${p.industry} ${p.technicalSkills.join(' ')} ${p.essentialCaps.map((c) => c.name).join(' ')} ${p.valuableCaps.map((c) => c.name).join(' ')}`.toLowerCase();
      return hay.includes(low);
    });
  }, [data, q, outlookFilter]);

  const filteredProjects = useMemo(() => {
    if (!data) return [];
    const low = q.trim().toLowerCase();
    if (!low) return data.matchingProjects;
    return data.matchingProjects.filter((m) =>
      `${m.projectName} ${m.roleTitle} ${m.category} ${m.humanSkills.join(' ')} ${m.tagline}`.toLowerCase().includes(low),
    );
  }, [data, q]);

  if (!open) return null;

  return (
    <div className="itbl-overlay" role="dialog" aria-modal="true" aria-label={`Detailed table for ${focusTitle}`} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="itbl-sheet">
        <header className="itbl-head">
          <div className="itbl-head-t">
            <span className="itbl-eyebrow">Interactive intelligence table</span>
            <h2>{data?.focusTitle || focusTitle}</h2>
            <p>{data?.subtitle || 'Professions, tiered human capabilities, 2030 forecasts, and matching live opportunities.'}</p>
          </div>
          <div className="itbl-head-actions">
            <Link href="/project-planner" className="btn btn-sm">
              Plan a project team
            </Link>
            <button type="button" className="btn btn-ink btn-sm" onClick={onClose}>
              Close
            </button>
          </div>
        </header>

        <div className="itbl-toolbar">
          <div className="itbl-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === 'professions'} className={tab === 'professions' ? 'on' : ''} onClick={() => setTab('professions')}>
              Professions & capabilities <span>{data ? data.professions.length : '…'}</span>
            </button>
            <button type="button" role="tab" aria-selected={tab === 'projects'} className={tab === 'projects' ? 'on' : ''} onClick={() => setTab('projects')}>
              Open matching projects <span>{data ? data.matchingProjects.length : '…'}</span>
            </button>
          </div>

          <div className="itbl-controls">
            <input
              type="search"
              className="itbl-search"
              placeholder="Filter roles, skills, capabilities or projects…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Filter table rows"
            />
            {tab === 'professions' ? (
              <div className="itbl-seg" role="group" aria-label="Filter by outlook">
                {([
                  ['all', 'All'],
                  ['growing', 'Growing'],
                  ['stable', 'Stable'],
                  ['risk', 'Shrinking'],
                ] as const).map(([k, label]) => (
                  <button key={k} type="button" className={outlookFilter === k ? 'on' : ''} onClick={() => setOutlookFilter(k)}>
                    {label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        <div className="itbl-body">
          {loading ? (
            <div className="itbl-loading">Loading profession intelligence and open opportunities…</div>
          ) : error ? (
            <div className="ha-error">{error}</div>
          ) : tab === 'professions' ? (
            <>
              <div className="itbl-scroll">
                <table className="itbl-grid">
                  <thead>
                    <tr>
                      <th>Profession & Industry</th>
                      <th>2030 Forecast</th>
                      <th>AI Exposure</th>
                      <th>Essential Capabilities</th>
                      <th>Highly Valuable & Complementary</th>
                      <th>Technical Skills</th>
                      <th className="itbl-num">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProfessions.map((p) => {
                      const tone = p.outlook === 'growing' || p.outlook === 'specialized' ? 'up' : p.outlook === 'shrinking' || p.outlook === 'displaced' ? 'down' : 'flat';
                      return (
                        <tr key={p.roleId}>
                          <td>
                            <div className="itbl-role">
                              {onSelectRole ? (
                                <button type="button" className="itbl-role-btn" onClick={() => { onSelectRole(p.roleId, p.title); onClose(); }}>
                                  {p.title}
                                </button>
                              ) : (
                                <Link href={p.href} className="itbl-role-link">
                                  {p.title}
                                </Link>
                              )}
                              <span className="itbl-meta">
                                {p.industry} · {p.level}{p.remote ? ' · Remote' : ''}
                              </span>
                            </div>
                          </td>
                          <td className="itbl-num">
                            <strong className={`itbl-growth ${tone}`}>
                              {p.growth2030 > 0 ? '+' : ''}
                              {p.growth2030}%
                            </strong>
                            <span className="itbl-meta">{p.outlookLabel}</span>
                          </td>
                          <td>
                            <span className="itbl-expo">{p.aiExposure}</span>
                          </td>
                          <td>
                            <div className="itbl-caps">
                              {p.essentialCaps.map((c) => (
                                <Link key={c.id} href={`/human-jobs/capabilities/${c.id}`} className="itbl-cap essential">
                                  {c.name}
                                </Link>
                              ))}
                              {!p.essentialCaps.length ? <span className="itbl-meta">—</span> : null}
                            </div>
                          </td>
                          <td>
                            <div className="itbl-caps">
                              {p.valuableCaps.slice(0, 3).map((c) => (
                                <Link key={c.id} href={`/human-jobs/capabilities/${c.id}`} className="itbl-cap valuable">
                                  {c.name}
                                </Link>
                              ))}
                              {p.complementaryCaps.slice(0, 2).map((c) => (
                                <Link key={c.id} href={`/human-jobs/capabilities/${c.id}`} className="itbl-cap complementary">
                                  {c.name}
                                </Link>
                              ))}
                            </div>
                          </td>
                          <td>
                            <span className="itbl-skills">{p.technicalSkills.slice(0, 4).join(' · ') || '—'}</span>
                          </td>
                          <td className="itbl-num">
                            <div className="itbl-row-acts">
                              <Link href={p.href} className="itbl-act">
                                Outlook
                              </Link>
                              <Link href={`/project-planner?role=${encodeURIComponent(p.title)}`} className="itbl-act">
                                Hire role
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {!filteredProfessions.length ? (
                      <tr>
                        <td colSpan={7} className="itbl-empty">
                          No professions match this filter. Try clearing the search box.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>

              {data && data.relatedAlternatives.length > 0 ? (
                <section className="itbl-alts">
                  <h3>Alternative career paths in other industries</h3>
                  <div className="itbl-alt-grid">
                    {data.relatedAlternatives.map((a) => (
                      <Link key={a.roleId} href={a.href} className="itbl-alt-card">
                        <b>{a.title}</b>
                        <span>
                          {a.industry} · {a.outlookLabel} · {a.growth2030 > 0 ? '+' : ''}
                          {a.growth2030}%
                        </span>
                      </Link>
                    ))}
                  </div>
                </section>
              ) : null}
            </>
          ) : (
            <div className="itbl-scroll">
              <table className="itbl-grid">
                <thead>
                  <tr>
                    <th>Project</th>
                    <th>Open Role</th>
                    <th className="itbl-num">Budget / Pay</th>
                    <th>Required Human Capabilities</th>
                    <th>Match Reason</th>
                    <th className="itbl-num">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProjects.map((m) => (
                    <tr key={m.seatId}>
                      <td>
                        <div className="itbl-role">
                          <Link href={m.projectHref} className="itbl-role-link">
                            {m.projectName}
                          </Link>
                          <span className="itbl-meta">
                            {m.category} · {m.tagline}
                          </span>
                        </div>
                      </td>
                      <td>
                        <b>{m.roleTitle}</b>
                      </td>
                      <td className="itbl-num">
                        <strong className="itbl-pay">{money(m.rewardCents)}</strong>
                      </td>
                      <td>
                        <span className="itbl-skills">{m.humanSkills.join(' · ') || 'Human judgment & review'}</span>
                      </td>
                      <td>
                        <span className="itbl-meta">{m.matchReason}</span>
                      </td>
                      <td className="itbl-num">
                        <div className="itbl-row-acts">
                          <Link href={m.applyHref} className="btn btn-ink btn-sm">
                            Apply
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!filteredProjects.length ? (
                    <tr>
                      <td colSpan={6} className="itbl-empty">
                        No open matching projects found right now.{' '}
                        <Link href="/tables" className="ha-link">
                          Browse all open tables
                        </Link>
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
