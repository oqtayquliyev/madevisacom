'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  CAPABILITY_LEVELS,
  FORMAT_LABELS,
  type AssessmentFormat,
  type AttemptSummary,
} from '@/lib/human/assessmentTypes.ts';
import type {
  CertificateRecord,
  DashboardSummary,
  RoleDevelopmentPath,
  RoleOption,
  TrendingInfographicsData,
} from '@/lib/human/development.ts';

export interface PlatformAssessmentCard {
  id: string;
  slug: string;
  title: string;
  summary: string;
  methodology: string;
  validationStatus: 'validated' | 'experimental';
  durationMinutes: number;
  familyId: string;
  version: string;
  format: AssessmentFormat;
  formatLabel: string;
  difficultyTier: number;
  difficultyLabel: string;
  timerSecondsPerRound: number | null;
  feedbackMode: 'immediate' | 'delayed';
  capabilityIds: string[];
  scenarioCount: number;
}

export interface PlatformFamily {
  id: string;
  name: string;
  color: string;
}

interface Props {
  assessments: PlatformAssessmentCard[];
  families: PlatformFamily[];
  featuredRoles: RoleOption[];
  initialPathway: RoleDevelopmentPath | null;
  initialInfographics: TrendingInfographicsData;
  initialDashboard: DashboardSummary;
  initialAttempts: AttemptSummary[];
  initialCertificates: CertificateRecord[];
}

function getOrCreateSessionKey(): string {
  if (typeof window === 'undefined') return 'anon';
  try {
    const existing = window.localStorage.getItem('whoismoth_asmt_session');
    if (existing) return existing;
    const created = `sess_${Math.random().toString(36).slice(2, 12)}${Date.now().toString(36)}`;
    window.localStorage.setItem('whoismoth_asmt_session', created);
    return created;
  } catch {
    return 'anon';
  }
}

type InfographicTab = 'advantage' | 'changing' | 'gap' | 'matrix';

export function CapabilityPlatform({
  assessments,
  families,
  featuredRoles,
  initialPathway,
  initialInfographics,
  initialDashboard,
  initialAttempts,
  initialCertificates,
}: Props) {
  const [sessionKey, setSessionKey] = useState<string>('anon');
  const [pathway, setPathway] = useState<RoleDevelopmentPath | null>(initialPathway);
  const [infographics, setInfographics] = useState<TrendingInfographicsData>(initialInfographics);
  const [dashboard, setDashboard] = useState<DashboardSummary>(initialDashboard);
  const [attempts, setAttempts] = useState<AttemptSummary[]>(initialAttempts);
  const [certificates, setCertificates] = useState<CertificateRecord[]>(initialCertificates);

  // Role selection & search state
  const [roleQuery, setRoleQuery] = useState('');
  const [roleResults, setRoleResults] = useState<RoleOption[]>([]);
  const [searchingRoles, setSearchingRoles] = useState(false);
  const [showTargetPicker, setShowTargetPicker] = useState(Boolean(initialPathway?.targetRole));
  const [targetQuery, setTargetQuery] = useState('');
  const [targetResults, setTargetResults] = useState<RoleOption[]>([]);
  const [loadingPath, setLoadingPath] = useState(false);

  // Infographics tab state
  const [infoTab, setInfoTab] = useState<InfographicTab>('advantage');

  // Assessment library filters
  const [familyFilter, setFamilyFilter] = useState<string>('all');
  const [formatFilter, setFormatFilter] = useState<string>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');
  const [libQuery, setLibQuery] = useState('');

  const hydratedRef = useRef(false);

  // Sync guest session history, saved dev path, and certificates from API on mount
  useEffect(() => {
    const sk = getOrCreateSessionKey();
    setSessionKey(sk);
    if (hydratedRef.current || sk === 'anon') return;
    hydratedRef.current = true;

    Promise.all([
      fetch(`/api/human/assessments?session=${encodeURIComponent(sk)}`).then((r) => (r.ok ? r.json() : null)),
      fetch(`/api/human/development?session=${encodeURIComponent(sk)}`).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([asmtData, devData]) => {
        if (asmtData?.attempts) setAttempts(asmtData.attempts);
        if (asmtData?.certificates) setCertificates(asmtData.certificates);
        if (devData?.pathway) setPathway(devData.pathway);
        if (devData?.infographics) setInfographics(devData.infographics);
        if (devData?.dashboard) setDashboard(devData.dashboard);
        if (devData?.certificates) setCertificates(devData.certificates);
      })
      .catch(() => {});
  }, []);

  // Debounced search for current profession
  useEffect(() => {
    const q = roleQuery.trim();
    if (q.length < 2) {
      setRoleResults([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      setSearchingRoles(true);
      try {
        const res = await fetch(`/api/human/development?mode=search&q=${encodeURIComponent(q)}`);
        if (res.ok) {
          const data = await res.json();
          setRoleResults(data.roles ?? []);
        }
      } catch {
        // ignore network hiccup
      } finally {
        setSearchingRoles(false);
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [roleQuery]);

  // Debounced search for target career-switch profession
  useEffect(() => {
    const q = targetQuery.trim();
    if (q.length < 2) {
      setTargetResults([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/human/development?mode=search&q=${encodeURIComponent(q)}`);
        if (res.ok) {
          const data = await res.json();
          setTargetResults(data.roles ?? []);
        }
      } catch {
        // ignore
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [targetQuery]);

  async function selectPath(currentRoleId: number, targetRoleId: number | null) {
    setLoadingPath(true);
    try {
      const res = await fetch('/api/human/development', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentRoleId,
          targetRoleId,
          sessionKey,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.pathway) setPathway(data.pathway);
        if (data.infographics) setInfographics(data.infographics);
        if (data.dashboard) setDashboard(data.dashboard);
      }
    } catch {
      // ignore
    } finally {
      setLoadingPath(false);
    }
  }

  const bestBySlug = useMemo(() => {
    const map = new Map<string, AttemptSummary>();
    for (const a of attempts) {
      const prev = map.get(a.assessmentSlug);
      if (!prev || a.score > prev.score) map.set(a.assessmentSlug, a);
    }
    return map;
  }, [attempts]);

  const familyNameById = useMemo(() => new Map(families.map((f) => [f.id, f.name])), [families]);

  const filteredAssessments = useMemo(() => {
    const q = libQuery.trim().toLowerCase();
    return assessments.filter((a) => {
      if (familyFilter !== 'all' && a.familyId !== familyFilter) return false;
      if (formatFilter !== 'all' && a.format !== formatFilter) return false;
      if (difficultyFilter !== 'all' && String(a.difficultyTier) !== difficultyFilter) return false;
      if (q) {
        const hay = `${a.title} ${a.summary} ${a.methodology} ${a.formatLabel} ${familyNameById.get(a.familyId) ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [assessments, familyFilter, formatFilter, difficultyFilter, libQuery, familyNameById]);

  const firstChallengeSlug =
    pathway?.summary.nextChallengeSlug ??
    dashboard.recommendedNext[0]?.slug ??
    assessments[0]?.slug ??
    'emotional-shift-calibration';

  const maxWeeklyAttempts = Math.max(1, ...dashboard.weeklyActivity.map((d) => d.attempts));

  return (
    <div className="cdev-page">
      {/* 1. HERO — HUMAN CAPABILITY DEVELOPMENT PLATFORM */}
      <section className="cdev-hero">
        <div className="wrap cdev-hero-grid">
          <div className="cdev-hero-copy">
            <h1>Build the human skills that move your career forward.</h1>
            <p className="cdev-hero-sub">
              Measure real judgment through interactive behavioral tests, follow a structured development path tied to your profession, and earn verifiable proof of progress from Level 1 to Professional Mastery.
            </p>
            <div className="cdev-hero-ctas">
              <a href="#development-paths" className="btn btn-orange btn-lg">
                Explore development paths
              </a>
              <Link href={`/assessments/${firstChallengeSlug}?start=1`} className="btn btn-ink btn-lg">
                Take your first assessment →
              </Link>
            </div>
          </div>

          {/* Compact Capability Level Progression Visual */}
          <div className="cdev-prog-card" aria-label="Capability progression levels">
            <div className="cdev-prog-head">
              <strong>Capability Progression</strong>
              <span className="count-chip tnum">5 Levels</span>
            </div>
            <ol className="cdev-level-ladder">
              {CAPABILITY_LEVELS.map((lvl) => {
                const reached = dashboard.highestLevelNum >= lvl.level;
                const isCurrent = dashboard.highestLevelNum === lvl.level;
                return (
                  <li key={lvl.level} className={`cdev-lvl-row ${reached ? 'is-reached' : ''} ${isCurrent ? 'is-current' : ''}`}>
                    <span className="cdev-lvl-num tnum">L{lvl.level}</span>
                    <div className="cdev-lvl-body">
                      <div className="cdev-lvl-top">
                        <strong>{lvl.label}</strong>
                        <span className="tnum">{lvl.minScore === 0 ? 'Baseline' : `${lvl.minScore}+ pts`}</span>
                      </div>
                      <small>{lvl.summary}</small>
                    </div>
                  </li>
                );
              })}
            </ol>
            <p className="cdev-prog-note">
              Level 5 requires mastery on an Advanced/Mastery simulation or across distinct tests—never by repeating identical questions.
            </p>
          </div>
        </div>
      </section>

      {/* 2. PERSONALIZED DEVELOPMENT PATHS */}
      <section id="development-paths" className="wrap cdev-sec" aria-labelledby="cdev-path-h">
        <div className="res-sec-head">
          <div>
            <h2 id="cdev-path-h">Choose where you want to grow.</h2>
            <p className="res-sec-sub">
              Pick your current profession—and optionally a target role you want to transition into—to map essential capabilities, skill gaps, and your exact sequence of interactive challenges.
            </p>
          </div>
          <div className="res-sec-right">
            <span className="count-chip tnum">{infographics.humanAdvantage.totalRoles.toLocaleString()} Professions</span>
          </div>
        </div>

        {/* Role Selector Bar */}
        <div className="cdev-picker-card">
          <div className="cdev-picker-row">
            <div className="cdev-search-col">
              <label htmlFor="cdev-role-search" className="cdev-label">Current profession</label>
              <div className="cdev-search-wrap">
                <input
                  id="cdev-role-search"
                  type="search"
                  className="cdev-input"
                  value={roleQuery}
                  onChange={(e) => setRoleQuery(e.target.value)}
                  placeholder={pathway ? `Active: ${pathway.currentRole.title} — search any profession…` : 'Search 1,000+ professions…'}
                />
                {searchingRoles && <span className="cdev-search-spin">Searching…</span>}
              </div>
              {roleResults.length > 0 && (
                <ul className="cdev-dropdown" role="listbox">
                  {roleResults.map((r) => (
                    <li key={r.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setRoleQuery('');
                          setRoleResults([]);
                          selectPath(r.id, pathway?.targetRole?.id ?? null);
                        }}
                      >
                        <strong>{r.title}</strong>
                        <span>{r.industry} · {r.outlook}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="cdev-target-col">
              <div className="cdev-label-row">
                <label htmlFor="cdev-target-search" className="cdev-label">Target role (optional career switch)</label>
                {pathway?.targetRole && (
                  <button
                    type="button"
                    className="cdev-clear-btn"
                    onClick={() => {
                      setShowTargetPicker(false);
                      setTargetQuery('');
                      selectPath(pathway.currentRole.id, null);
                    }}
                  >
                    Clear target
                  </button>
                )}
              </div>
              {showTargetPicker || pathway?.targetRole ? (
                <div className="cdev-search-wrap">
                  <input
                    id="cdev-target-search"
                    type="search"
                    className="cdev-input"
                    value={targetQuery}
                    onChange={(e) => setTargetQuery(e.target.value)}
                    placeholder={pathway?.targetRole ? `Switching toward: ${pathway.targetRole.title}` : 'Search target profession…'}
                  />
                  {targetResults.length > 0 && (
                    <ul className="cdev-dropdown" role="listbox">
                      {targetResults.map((r) => (
                        <li key={r.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setTargetQuery('');
                              setTargetResults([]);
                              if (pathway) selectPath(pathway.currentRole.id, r.id);
                            }}
                          >
                            <strong>{r.title}</strong>
                            <span>{r.industry} · {r.outlook}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  className="btn sm"
                  onClick={() => setShowTargetPicker(true)}
                >
                  + Add a target role for career transition
                </button>
              )}
            </div>
          </div>

          {/* Quick Profession Picks */}
          <div className="cdev-quick-roles" role="group" aria-label="Popular professions">
            {featuredRoles.map((role) => {
              const active = pathway?.currentRole.id === role.id;
              return (
                <button
                  key={role.id}
                  type="button"
                  className={`cdev-role-btn ${active ? 'is-active' : ''}`}
                  onClick={() => selectPath(role.id, pathway?.targetRole?.id ?? null)}
                >
                  {role.title}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Role Outlook & Structured Pathway */}
        {pathway && (
          <div className={`cdev-pathway-wrap ${loadingPath ? 'is-loading' : ''}`}>
            <div className="cdev-role-banner">
              <div className="cdev-role-banner-main">
                <h3>
                  {pathway.currentRole.title}
                  {pathway.targetRole && (
                    <span className="cdev-switch-arrow"> → {pathway.targetRole.title}</span>
                  )}
                </h3>
                <p className="cdev-role-meta">
                  <span>{pathway.currentRole.industry}</span>
                  <span>·</span>
                  <span>Outlook: <strong>{pathway.currentRole.outlook}</strong></span>
                  <span>·</span>
                  <span>AI Exposure: <strong>{pathway.currentRole.exposure}</strong></span>
                  <span>·</span>
                  <span>{pathway.currentRole.classification}</span>
                </p>
              </div>
              <div className="cdev-role-kpis tnum">
                <div>
                  <strong>{pathway.summary.readinessPct}%</strong>
                  <span>Path readiness</span>
                </div>
                <div>
                  <strong>{pathway.summary.assessedCount}/{pathway.summary.totalCapabilities}</strong>
                  <span>Assessed</span>
                </div>
                <div>
                  <strong>{pathway.summary.essentialCount}</strong>
                  <span>Essential skills</span>
                </div>
              </div>
            </div>

            {/* Ordered Capability Pathway & Skill Tree */}
            <div className="cdev-tree-grid">
              {pathway.steps.map((step) => (
                <article key={step.capabilityId} className={`cdev-step-card is-${step.status}`}>
                  <div className="cdev-step-top">
                    <span className="cdev-step-order tnum">{String(step.order).padStart(2, '0')}</span>
                    <div className="cdev-step-badges">
                      <span className={`cdev-imp-tag is-${step.importance}`}>{step.importance}</span>
                      {step.sourceRole === 'target' && <span className="cdev-src-tag">Target role</span>}
                      {step.sourceRole === 'shared' && <span className="cdev-src-tag is-shared">Shared</span>}
                    </div>
                  </div>

                  <h4>
                    <Link href={`/human-jobs/capabilities/${step.capabilityId}`}>{step.capabilityName}</Link>
                  </h4>
                  <p className="cdev-step-desc">{step.explanation}</p>

                  {/* 5-segment Level Indicator */}
                  <div className="cdev-seg-wrap">
                    <div className="cdev-seg-meta">
                      <span>
                        {step.currentLevel > 0 ? `Level ${step.currentLevel} · ${step.currentLevelLabel}` : 'Not assessed yet'}
                      </span>
                      <span className="tnum">Target L{step.targetLevel}</span>
                    </div>
                    <div className="cdev-segs" aria-label={`Level ${step.currentLevel} of target ${step.targetLevel}`}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <span
                          key={n}
                          className={`cdev-seg ${
                            n <= step.currentLevel
                              ? 'is-filled'
                              : n <= step.targetLevel
                                ? 'is-target'
                                : ''
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {step.recommendedAssessment && (
                    <div className="cdev-step-foot">
                      <div className="cdev-step-test">
                        <strong>{step.recommendedAssessment.title}</strong>
                        <small>
                          {step.recommendedAssessment.formatLabel} · {step.recommendedAssessment.difficultyLabel} · ~{step.recommendedAssessment.durationMinutes} min
                        </small>
                      </div>
                      <Link
                        href={`/assessments/${step.recommendedAssessment.slug}?start=1`}
                        className="btn sm primary"
                      >
                        {step.currentLevel > 0 ? 'Level up →' : 'Start test →'}
                      </Link>
                    </div>
                  )}
                </article>
              ))}
            </div>

            {/* Related Professions */}
            {pathway.relatedRoles.length > 0 && (
              <div className="cdev-related-bar">
                <span className="cdev-related-label">Adjacent career transitions:</span>
                <div className="cdev-related-chips">
                  {pathway.relatedRoles.map((rel) => (
                    <button
                      key={rel.id}
                      type="button"
                      className="cdev-rel-btn"
                      onClick={() => {
                        setShowTargetPicker(true);
                        selectPath(pathway.currentRole.id, rel.id);
                      }}
                    >
                      <span>{rel.title}</span>
                      <small className="tnum">{rel.sharedCount} shared</small>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 3. TRENDING HUMAN CAPABILITY INFOGRAPHICS ("What should you develop next?") */}
      <section className="res-band-tint" aria-labelledby="cdev-info-h">
        <div className="wrap cdev-sec">
          <div className="res-sec-head">
            <div>
              <h2 id="cdev-info-h">What should you develop next?</h2>
              <p className="res-sec-sub">
                Live labor-market and capability intelligence separating employer demand, AI task exposure, and your observed test performance.
              </p>
            </div>
            <div className="res-sec-right">
              <span className="count-chip tnum">4 Visual views</span>
            </div>
          </div>

          <div className="cdev-info-tabs" role="tablist" aria-label="Capability intelligence visualizations">
            <button type="button" role="tab" aria-selected={infoTab === 'advantage'} className={`cdev-tab ${infoTab === 'advantage' ? 'is-active' : ''}`} onClick={() => setInfoTab('advantage')}>
              A. The Human Advantage
            </button>
            <button type="button" role="tab" aria-selected={infoTab === 'changing'} className={`cdev-tab ${infoTab === 'changing' ? 'is-active' : ''}`} onClick={() => setInfoTab('changing')}>
              B. Your Profession Is Changing
            </button>
            <button type="button" role="tab" aria-selected={infoTab === 'gap'} className={`cdev-tab ${infoTab === 'gap' ? 'is-active' : ''}`} onClick={() => setInfoTab('gap')}>
              C. The Skill Gap
            </button>
            <button type="button" role="tab" aria-selected={infoTab === 'matrix'} className={`cdev-tab ${infoTab === 'matrix' ? 'is-active' : ''}`} onClick={() => setInfoTab('matrix')}>
              D. Future Value Matrix
            </button>
          </div>

          <div className="cdev-info-stage">
            {/* A. THE HUMAN ADVANTAGE */}
            {infoTab === 'advantage' && (
              <div className="cdev-viz-grid">
                <div className="cdev-viz-panel">
                  <div className="cdev-panel-head">
                    <h3>How human capabilities relate to AI automation</h3>
                    <span className="count-chip tnum">{infographics.humanAdvantage.totalCapabilities.toLocaleString()} Capabilities</span>
                  </div>

                  {/* Stacked editorial proportion bar */}
                  <div className="cdev-stack-bar" role="img" aria-label="Distribution of capabilities by AI exposure">
                    {infographics.humanAdvantage.bands.map((b) => (
                      <div
                        key={b.label}
                        className={`cdev-stack-seg is-${b.tone}`}
                        style={{ width: `${Math.max(8, b.pct)}%` }}
                        title={`${b.label}: ${b.count} (${b.pct}%)`}
                      />
                    ))}
                  </div>

                  <div className="cdev-band-list">
                    {infographics.humanAdvantage.bands.map((b) => (
                      <div key={b.label} className="cdev-band-item">
                        <div className="cdev-band-top">
                          <span className={`cdev-dot is-${b.tone}`} />
                          <strong>{b.label}</strong>
                          <span className="tnum cdev-band-num">{b.count.toLocaleString()} ({b.pct}%)</span>
                        </div>
                        <p>{b.note}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="cdev-viz-panel">
                  <div className="cdev-panel-head">
                    <h3>Most in-demand capability families across roles</h3>
                    <span className="count-chip tnum">{infographics.humanAdvantage.totalRoles.toLocaleString()} Roles</span>
                  </div>
                  <div className="cdev-bars">
                    {infographics.humanAdvantage.topFamilies.map((f) => {
                      const maxDemand = infographics.humanAdvantage.topFamilies[0]?.roleDemand || 1;
                      const widthPct = Math.max(12, Math.round((f.roleDemand / maxDemand) * 100));
                      return (
                        <div key={f.id} className="cdev-bar-row">
                          <div className="cdev-bar-top">
                            <span>{f.name}</span>
                            <span className="tnum">{f.roleDemand.toLocaleString()} role links · {f.assessmentCount} tests</span>
                          </div>
                          <div className="cdev-bar-track">
                            <div className="cdev-bar-fill" style={{ width: `${widthPct}%`, backgroundColor: f.color }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* B. YOUR PROFESSION IS CHANGING */}
            {infoTab === 'changing' && (
              <div className="cdev-viz-grid">
                <div className="cdev-viz-panel">
                  <div className="cdev-panel-head">
                    <h3>{infographics.professionChanging.roleTitle} — 2030 Outlook</h3>
                    <span className="count-chip">{infographics.professionChanging.outlook}</span>
                  </div>
                  <dl className="cdev-fact-grid">
                    <div>
                      <dt>Industry</dt>
                      <dd>{infographics.professionChanging.industry}</dd>
                    </div>
                    <div>
                      <dt>AI Task Exposure</dt>
                      <dd>{infographics.professionChanging.exposure}</dd>
                    </div>
                    <div>
                      <dt>Role Archetype</dt>
                      <dd>{infographics.professionChanging.classification}</dd>
                    </div>
                    <div>
                      <dt>Evidence Confidence</dt>
                      <dd>{infographics.professionChanging.confidence}</dd>
                    </div>
                  </dl>
                  <p className="cdev-evidence-note">{infographics.professionChanging.evidence}</p>
                </div>

                <div className="cdev-viz-panel">
                  <div className="cdev-panel-head">
                    <h3>Rising human skills reported by global employers</h3>
                    <span className="count-chip">WEF 2025</span>
                  </div>
                  <ul className="cdev-wef-list">
                    {infographics.professionChanging.wefRisingSkills.map((item) => (
                      <li key={item.skill}>
                        <div>
                          <strong>{item.skill}</strong>
                          <small>{item.shareNote}</small>
                        </div>
                        <Link href={`/assessments/${item.mappedAssessmentSlug}?start=1`} className="btn sm">
                          Test skill →
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* C. THE SKILL GAP */}
            {infoTab === 'gap' && (
              <div className="cdev-viz-panel">
                <div className="cdev-panel-head">
                  <h3>Required vs. your measured level — {infographics.skillGap.roleTitle}</h3>
                  <span className="count-chip tnum">{infographics.skillGap.items.length} Core skills</span>
                </div>
                <div className="cdev-gap-list">
                  {infographics.skillGap.items.map((item) => (
                    <div key={item.capabilityId} className="cdev-gap-row">
                      <div className="cdev-gap-name">
                        <strong>{item.capabilityName}</strong>
                        <span className={`cdev-imp-tag is-${item.importance}`}>{item.importance}</span>
                      </div>
                      <div className="cdev-gap-viz">
                        <div className="cdev-gap-track">
                          <div
                            className="cdev-gap-target"
                            style={{ width: `${(item.targetLevel / 5) * 100}%` }}
                            title={`Target Level ${item.targetLevel}`}
                          />
                          <div
                            className="cdev-gap-current"
                            style={{ width: `${(item.currentLevel / 5) * 100}%` }}
                            title={`Your Level ${item.currentLevel}`}
                          />
                        </div>
                        <span className="tnum cdev-gap-nums">
                          L{item.currentLevel} / L{item.targetLevel} {item.gap > 0 ? `(−${item.gap})` : '✓'}
                        </span>
                      </div>
                      {item.nextSlug && (
                        <Link href={`/assessments/${item.nextSlug}?start=1`} className="btn sm">
                          {item.gap > 0 ? 'Close gap →' : 'Retest →'}
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* D. FUTURE VALUE MATRIX (SEPARATE HONEST AXES) */}
            {infoTab === 'matrix' && (
              <div className="cdev-viz-panel">
                <div className="cdev-panel-head">
                  <h3>Multi-factor capability value breakdown</h3>
                  <span className="count-chip tnum">{infographics.futureValueMatrix.rows.length} Capabilities</span>
                </div>
                <p className="cdev-evidence-note">{infographics.futureValueMatrix.note}</p>
                <div className="cdev-table-wrap">
                  <table className="cdev-matrix-table">
                    <thead>
                      <tr>
                        <th>Capability</th>
                        <th>Role Demand</th>
                        <th>Importance</th>
                        <th>AI Exposure</th>
                        <th>Evidence</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {infographics.futureValueMatrix.rows.map((row) => (
                        <tr key={row.capabilityId}>
                          <td>
                            <strong>{row.capabilityName}</strong>
                            <small>{row.familyName}</small>
                          </td>
                          <td className="tnum">{row.roleDemand.toLocaleString()} roles</td>
                          <td>
                            <span className={`cdev-imp-tag is-${row.importanceInRole}`}>{row.importanceInRole}</span>
                          </td>
                          <td>{row.aiExposure}</td>
                          <td>{row.evidenceConfidence}</td>
                          <td>
                            {row.assessmentSlug && (
                              <Link href={`/assessments/${row.assessmentSlug}?start=1`} className="res-inline-link">
                                Launch →
                              </Link>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Research Citations Strip */}
            <footer className="cdev-citations">
              <strong>Research sources:</strong>
              {infographics.citations.map((c) => (
                <a key={c.id} href={c.url} target="_blank" rel="noreferrer">
                  {c.publisher} — {c.title} ({c.published})
                </a>
              ))}
            </footer>
          </div>
        </div>
      </section>

      {/* 4. PERSONAL DEVELOPMENT DASHBOARD */}
      <section className="wrap cdev-sec" aria-labelledby="cdev-dash-h">
        <div className="res-sec-head">
          <div>
            <h2 id="cdev-dash-h">Your Capability Development Dashboard</h2>
            <p className="res-sec-sub">
              Track your progression across all 15 human capability families, weekly practice rhythm, historical scores, and earned verification certificates.
            </p>
          </div>
          <div className="res-sec-right">
            <span className="count-chip tnum">
              {dashboard.distinctAssessmentsCompleted}/{dashboard.totalAssessmentsAvailable} Tests completed
            </span>
          </div>
        </div>

        {/* Summary Metrics Row */}
        <div className="cdev-kpi-strip tnum">
          <div className="cdev-kpi">
            <span>Highest level</span>
            <strong>{dashboard.highestLevelNum > 0 ? `L${dashboard.highestLevelNum} · ${dashboard.highestLevelLabel}` : 'Start Level 1'}</strong>
          </div>
          <div className="cdev-kpi">
            <span>Average score</span>
            <strong>{dashboard.totalAttempts > 0 ? `${dashboard.averageScore}/100` : '—'}</strong>
          </div>
          <div className="cdev-kpi">
            <span>Accuracy · Consistency · Adaptability</span>
            <strong>
              {dashboard.totalAttempts > 0
                ? `${dashboard.averageAccuracy}% · ${dashboard.averageConsistency}% · ${dashboard.averageAdaptability}%`
                : 'Take first test'}
            </strong>
          </div>
          <div className="cdev-kpi">
            <span>Verified certificates</span>
            <strong>{certificates.length}</strong>
          </div>
        </div>

        <div className="cdev-dash-grid">
          {/* Weekly Progress + Recent Trend */}
          <div className="cdev-dash-card">
            <div className="cdev-panel-head">
              <h3>Weekly practice &amp; score history</h3>
              <span className="count-chip tnum">{dashboard.totalAttempts} Attempts</span>
            </div>
            <div className="cdev-week-bars" aria-label="Attempts over the past 7 days">
              {dashboard.weeklyActivity.map((day) => {
                const h = day.attempts > 0 ? Math.max(22, Math.round((day.attempts / maxWeeklyAttempts) * 100)) : 8;
                return (
                  <div key={day.date} className="cdev-week-col">
                    <div className="cdev-week-bar-wrap">
                      <div
                        className={`cdev-week-bar ${day.attempts > 0 ? 'is-lit' : ''}`}
                        style={{ height: `${h}%` }}
                        title={`${day.date}: ${day.attempts} attempt(s)${day.bestScore !== null ? `, best ${day.bestScore}/100` : ''}`}
                      />
                    </div>
                    <span className="cdev-week-day">{day.day}</span>
                  </div>
                );
              })}
            </div>

            {dashboard.recentTrend.length > 0 ? (
              <ul className="cdev-history-list">
                {dashboard.recentTrend.slice(-5).reverse().map((item) => (
                  <li key={item.id}>
                    <Link href={`/assessments/${item.slug}?start=1`}>{item.title}</Link>
                    <span className="tnum">
                      <strong>{item.score}/100</strong> · L{item.levelNum} {item.level}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="cdev-empty-note">
                Complete your first interactive challenge to populate your historical score timeline.
              </p>
            )}
          </div>

          {/* Recommended Next Challenges */}
          <div className="cdev-dash-card">
            <div className="cdev-panel-head">
              <h3>Recommended next challenges</h3>
              <span className="count-chip tnum">{dashboard.recommendedNext.length} Queued</span>
            </div>
            <ul className="cdev-rec-list">
              {dashboard.recommendedNext.map((rec) => (
                <li key={rec.slug}>
                  <div>
                    <strong>{rec.title}</strong>
                    <small>{rec.reason}</small>
                    <span className="cdev-rec-meta">
                      {rec.formatLabel} · {rec.difficultyLabel} · ~{rec.durationMinutes} min
                    </span>
                  </div>
                  <Link href={`/assessments/${rec.slug}?start=1`} className="btn sm primary">
                    Launch →
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* 15-Family Visual Progress Map */}
        <div className="cdev-map-card">
          <div className="cdev-panel-head">
            <h3>Capability Family Progress Map</h3>
            <span className="count-chip tnum">{dashboard.familyProgress.length} Families</span>
          </div>
          <div className="cdev-fam-map">
            {dashboard.familyProgress.map((fp) => (
              <button
                key={fp.familyId}
                type="button"
                className={`cdev-fam-node ${fp.currentLevel > 0 ? 'is-active' : ''}`}
                onClick={() => {
                  setFamilyFilter(fp.familyId);
                  document.getElementById('assessment-lab')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                <div className="cdev-fam-node-top">
                  <span className="cdev-fam-swatch" style={{ backgroundColor: fp.color }} />
                  <span className="tnum">L{fp.currentLevel}/5</span>
                </div>
                <strong>{fp.familyName}</strong>
                <div className="cdev-mini-segs">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span key={n} className={n <= fp.currentLevel ? 'is-on' : ''} />
                  ))}
                </div>
                <small className="tnum">
                  {fp.completedCount}/{fp.availableCount} tests
                </small>
              </button>
            ))}
          </div>
        </div>

        {/* Earned Verifiable Certificates Shelf */}
        <div className="cdev-certs-card">
          <div className="cdev-panel-head">
            <h3>Earned Certificates of Assessment Completion</h3>
            <span className="count-chip tnum">{certificates.length} Issued</span>
          </div>
          {certificates.length > 0 ? (
            <div className="cdev-cert-grid">
              {certificates.map((cert) => (
                <article key={cert.id} className="cdev-cert-item">
                  <div className="cdev-cert-top">
                    <span className="cdev-cert-code tnum">{cert.certCode}</span>
                    <span className="count-chip tnum">{cert.score}/100</span>
                  </div>
                  <h4>{cert.capabilityName}</h4>
                  <p>
                    {cert.assessmentTitle} · <strong>Level {cert.levelNum} ({cert.achievedLevel})</strong>
                  </p>
                  <div className="cdev-cert-actions">
                    <Link href={`/certificates/${cert.certCode}`} className="btn sm primary">
                      View &amp; verify →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="cdev-empty-note">
              Score 60/100 or higher on any behavioral assessment to generate a verifiable MadeVisa digital certificate with a public verification code and LinkedIn sharing link.
            </p>
          )}
        </div>
      </section>

      {/* 5. INTERACTIVE TESTING LAB (33 ASSESSMENTS ACROSS ALL 15 FAMILIES) */}
      <section id="assessment-lab" className="res-band-tint" aria-labelledby="cdev-lab-h">
        <div className="wrap cdev-sec">
          <div className="res-sec-head">
            <div>
              <h2 id="cdev-lab-h">Interactive Capability Testing Lab</h2>
              <p className="res-sec-sub">
                Choose a behavioral challenge across all 15 human capability families—situational judgment, timed rule shifts, trust games, evidence audits, and high-stakes simulations.
              </p>
            </div>
            <div className="res-sec-right">
              <span className="count-chip tnum">{filteredAssessments.length} Assessments</span>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="cdev-filter-bar">
            <input
              type="search"
              className="cdev-input"
              value={libQuery}
              onChange={(e) => setLibQuery(e.target.value)}
              placeholder="Search challenges by skill, format, or keyword…"
              aria-label="Search assessments"
            />
            <select
              className="cdev-select"
              value={familyFilter}
              onChange={(e) => setFamilyFilter(e.target.value)}
              aria-label="Filter by capability family"
            >
              <option value="all">All 15 capability families</option>
              {families.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
            <select
              className="cdev-select"
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value)}
              aria-label="Filter by test format"
            >
              <option value="all">All test formats</option>
              {(Object.entries(FORMAT_LABELS) as [AssessmentFormat, string][]).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
            <select
              className="cdev-select"
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              aria-label="Filter by difficulty level"
            >
              <option value="all">All difficulty levels</option>
              <option value="1">Level 1 · Foundation</option>
              <option value="2">Level 2 · Developing</option>
              <option value="3">Level 3 · Independent</option>
              <option value="4">Level 4 · Advanced</option>
              <option value="5">Level 5 · Mastery</option>
            </select>
          </div>

          <div className="asmt-grid">
            {filteredAssessments.map((a) => {
              const best = bestBySlug.get(a.slug);
              return (
                <article key={a.id} className="asmt-card m-spot">
                  <div className="asmt-card-top">
                    <span className="cdev-format-pill">{a.formatLabel}</span>
                    <span className="count-chip tnum">
                      L{a.difficultyTier} · ~{a.durationMinutes}m
                    </span>
                  </div>
                  <h3>{a.title}</h3>
                  <p className="asmt-card-sum">{a.summary}</p>
                  <div className="asmt-card-meta">
                    <span>{familyNameById.get(a.familyId) ?? a.methodology}</span>
                    <span>{a.timerSecondsPerRound ? `${a.timerSecondsPerRound}s/round` : `${a.scenarioCount} rounds`}</span>
                  </div>
                  <div className="asmt-card-foot">
                    {best ? (
                      <span className="asmt-best tnum">
                        Best: <strong>{best.score}/100</strong> (L{best.levelNum} {best.level})
                      </span>
                    ) : (
                      <span className="asmt-unplayed">{a.difficultyLabel}</span>
                    )}
                    <Link href={`/assessments/${a.slug}?start=1`} className="btn btn-ink btn-sm">
                      {best ? 'Retake →' : 'Launch →'}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          {filteredAssessments.length === 0 && (
            <div className="cdev-empty-box">
              <p>No challenges match your active filters.</p>
              <button
                type="button"
                className="btn sm"
                onClick={() => {
                  setFamilyFilter('all');
                  setFormatFilter('all');
                  setDifficultyFilter('all');
                  setLibQuery('');
                }}
              >
                Reset filters
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
