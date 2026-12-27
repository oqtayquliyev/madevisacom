'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

interface PracticeModule {
  id: string;
  label: string;
  kind: string;
  gain: number;
  behavior: string;
}

interface ProfessionBranch {
  id: string;
  title: string;
  application: string;
  outcomes: ('teams' | 'relationships' | 'projects')[];
  query: string;
}

const PRACTICE_MODULES: PracticeModule[] = [
  { id: 'games', label: 'Interactive games', kind: 'Scenario SJT', gain: 7, behavior: 'Reads unspoken emotional shifts early' },
  { id: 'exercises', label: 'Practical exercises', kind: 'Live drill', gain: 6, behavior: 'Reflects perspectives before prescribing' },
  { id: 'feedback', label: 'Calibrated feedback', kind: 'Debrief loop', gain: 5, behavior: 'Adjusts tone under stakeholder friction' },
  { id: 'repetition', label: 'Repeated practice', kind: 'Habit transfer', gain: 6, behavior: 'Sustains composure across high-stakes reviews' },
];

const PROFESSIONS: ProfessionBranch[] = [
  {
    id: 'ux-researcher',
    title: 'UX Researcher',
    application: 'Uncovers unstated user friction and mental models behind surface interview answers.',
    outcomes: ['relationships', 'projects'],
    query: 'UX Researcher',
  },
  {
    id: 'psychologist',
    title: 'Psychologist',
    application: 'Holds non-judgmental cognitive and emotional space while interpreting nuanced human signals.',
    outcomes: ['relationships', 'teams'],
    query: 'Psychologist',
  },
  {
    id: 'team-leader',
    title: 'Team Leader',
    application: 'Spots quiet disengagement early and turns tense disagreements into accountable decisions.',
    outcomes: ['teams', 'projects'],
    query: 'Team Lead',
  },
  {
    id: 'csm',
    title: 'Customer Success Manager',
    application: 'Senses renewal hesitation beneath polite check-ins and aligns product value to real client pressure.',
    outcomes: ['relationships', 'projects'],
    query: 'Customer Success',
  },
  {
    id: 'hr-specialist',
    title: 'Human Resources Specialist',
    application: 'Mediates workplace conflict with fairness, dignity, and psychological safety across teams.',
    outcomes: ['teams', 'relationships'],
    query: 'Human Resources',
  },
];

const VALUE_OUTCOMES = [
  {
    id: 'teams' as const,
    title: 'Better teams',
    detail: 'Higher psychological safety, faster conflict repair, and clearer shared ownership.',
  },
  {
    id: 'relationships' as const,
    title: 'Stronger relationships',
    detail: 'Durable client and colleague trust built on accurate listening rather than scripts.',
  },
  {
    id: 'projects' as const,
    title: 'Successful projects',
    detail: 'Fewer misaligned handoffs and earlier detection of real stakeholder blockers.',
  },
];

const STAGE_LABELS = ['Identify', 'Measure', 'Develop', 'Discover', 'Create value'] as const;

export function EmpathyValueInfographic() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [visibleStage, setVisibleStage] = useState<number>(5);
  const [activeStage, setActiveStage] = useState<number | null>(null);
  const [completedPractice, setCompletedPractice] = useState<string[]>(['games', 'exercises']);
  const [selectedProfessionId, setSelectedProfessionId] = useState<string>('ux-researcher');
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    if (mq.matches) {
      setVisibleStage(5);
      return;
    }

    let timers: number[] = [];
    const runReveal = () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers = [];
      setVisibleStage(1);
      [2, 3, 4, 5].forEach((step, idx) => {
        timers.push(window.setTimeout(() => setVisibleStage(step), (idx + 1) * 210));
      });
    };

    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisibleStage(5);
      return;
    }

    let triggered = false;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !triggered) {
          triggered = true;
          runReveal();
          obs.disconnect();
        }
      },
      { threshold: 0.18 },
    );
    obs.observe(el);

    return () => {
      obs.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const replayFlow = () => {
    if (reducedMotion) {
      setVisibleStage(5);
      return;
    }
    setActiveStage(null);
    setVisibleStage(1);
    [2, 3, 4, 5].forEach((step, idx) => {
      window.setTimeout(() => setVisibleStage(step), (idx + 1) * 240);
    });
  };

  const togglePractice = (id: string) => {
    setCompletedPractice((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((x) => x !== id) : prev) : [...prev, id],
    );
  };

  const baseScore = 64;
  const gainedScore = PRACTICE_MODULES.filter((m) => completedPractice.includes(m.id)).reduce(
    (sum, m) => sum + m.gain,
    0,
  );
  const currentScore = Math.min(96, baseScore + gainedScore);
  const currentLevel =
    currentScore >= 88 ? 'Level 5 · Mastery' : currentScore >= 78 ? 'Level 4 · Advanced' : 'Level 3 · Independent';
  const progressPct = Math.round(((currentScore - 40) / 60) * 100);

  const activeProfession = PROFESSIONS.find((p) => p.id === selectedProfessionId) ?? PROFESSIONS[0];
  const stageClass = (n: number) =>
    `emp-stage ${visibleStage >= n ? 'is-visible' : ''} ${activeStage === n ? 'is-focused' : ''}`;

  return (
    <section
      ref={sectionRef}
      className="emp-flow-sec"
      aria-labelledby="emp-flow-heading"
    >
      <div className="wrap">
        <div className="emp-flow-head">
          <div className="emp-flow-head-copy">
            <h2 id="emp-flow-heading">One human capability. Hundreds of ways to create value.</h2>
            <p className="emp-flow-sub">
              Follow how a single human skill—<strong>Empathy</strong>—moves from clear identification and behavioral measurement to practice, career relevance, and real team outcomes.
            </p>
          </div>
          <div className="emp-flow-head-actions">
            <span className="count-chip">5 stages</span>
            <button
              type="button"
              className="btn ghost sm"
              onClick={replayFlow}
              aria-label="Replay the 5-stage capability flow animation"
            >
              Replay flow
            </button>
          </div>
        </div>

        {/* Interactive Stage Stepper */}
        <div className="emp-stepper" role="tablist" aria-label="Capability value flow stages">
          {STAGE_LABELS.map((label, idx) => {
            const stepNum = idx + 1;
            const active = activeStage === stepNum;
            return (
              <button
                key={label}
                type="button"
                role="tab"
                aria-selected={active}
                className={`emp-step-btn ${active ? 'is-active' : ''} ${visibleStage >= stepNum ? 'is-reached' : ''}`}
                onClick={() => setActiveStage((cur) => (cur === stepNum ? null : stepNum))}
              >
                <span className="emp-step-num tnum">0{stepNum}</span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Editorial 5-Stage Horizontal Flow Canvas */}
        <div className="emp-canvas" data-active-stage={activeStage ?? 0}>
          {/* Decorative horizontal editorial connector spine (desktop) */}
          <svg
            className="emp-spine-svg"
            viewBox="0 0 1200 28"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <line x1="60" y1="14" x2="1140" y2="14" className="emp-spine-track" />
            <line
              x1="60"
              y1="14"
              x2={60 + ((Math.min(visibleStage, 5) - 1) / 4) * 1080}
              y2="14"
              className="emp-spine-fill"
            />
            {[60, 330, 600, 870, 1140].map((cx, i) => (
              <circle
                key={cx}
                cx={cx}
                cy={14}
                r={visibleStage >= i + 1 ? 5 : 3.5}
                className={visibleStage >= i + 1 ? 'emp-spine-dot is-lit' : 'emp-spine-dot'}
              />
            ))}
          </svg>

          <div className="emp-grid">
            {/* 1. IDENTIFY */}
            <article
              className={stageClass(1)}
              onMouseEnter={() => setActiveStage(1)}
              onMouseLeave={() => setActiveStage(null)}
            >
              <div className="emp-stage-top">
                <span className="emp-stage-num tnum">01</span>
                <span className="emp-stage-label">IDENTIFY</span>
              </div>

              <div className="emp-empathy-mark" aria-hidden="true">
                <svg viewBox="0 0 96 96" className="emp-empathy-svg">
                  <circle cx="48" cy="48" r="42" className="emp-ring-outer" />
                  <circle cx="48" cy="48" r="29" className="emp-ring-inner" />
                  {/* Dual overlapping perspective arcs + human silhouette core */}
                  <path
                    d="M36 44c0-6.6 5.4-12 12-12s12 5.4 12 12c0 4.5-2.5 8.5-6.2 10.5L52 62H44l-1.8-7.5C38.5 52.5 36 48.5 36 44Z"
                    className="emp-icon-core"
                  />
                  <path d="M27 57c3.5-5.5 9.5-9 16.5-9" className="emp-icon-arc" />
                  <path d="M69 57c-3.5-5.5-9.5-9-16.5-9" className="emp-icon-arc" />
                  <circle cx="48" cy="39" r="3.2" className="emp-icon-dot" />
                </svg>
              </div>

              <h3 className="emp-cap-title">Empathy</h3>
              <p className="emp-cap-def">
                &ldquo;Understanding another person&apos;s feelings and perspective.&rdquo;
              </p>
              <div className="emp-meta-row">
                <span>Emotional Intelligence</span>
                <span className="tnum">Cap #01</span>
              </div>
            </article>

            {/* 2. MEASURE */}
            <article
              className={stageClass(2)}
              onMouseEnter={() => setActiveStage(2)}
              onMouseLeave={() => setActiveStage(null)}
            >
              <div className="emp-stage-top">
                <span className="emp-stage-num tnum">02</span>
                <span className="emp-stage-label">MEASURE</span>
              </div>

              <div className="emp-measure-panel">
                <div className="emp-score-header">
                  <div>
                    <span className="emp-mini-k">Behavioral score</span>
                    <div className="emp-score-big tnum">
                      {currentScore}
                      <span className="emp-score-denom">/100</span>
                    </div>
                  </div>
                  <span className="emp-level-badge">{currentLevel}</span>
                </div>

                <div className="emp-behaviors">
                  <div className="emp-beh-row">
                    <span>Signal recognition</span>
                    <div className="emp-bar">
                      <span style={{ width: `${Math.min(98, currentScore + 4)}%` }} />
                    </div>
                  </div>
                  <div className="emp-beh-row">
                    <span>Perspective taking</span>
                    <div className="emp-bar">
                      <span style={{ width: `${Math.min(96, currentScore)}%` }} />
                    </div>
                  </div>
                  <div className="emp-beh-row">
                    <span>Tone calibration</span>
                    <div className="emp-bar">
                      <span style={{ width: `${Math.min(94, currentScore - 3)}%` }} />
                    </div>
                  </div>
                </div>

                <div className="emp-result-foot">
                  <span>SJT · 4 live scenarios</span>
                  <Link href="/assessments/emotional-shift-calibration?start=1" className="emp-inline-link">
                    Measure yours →
                  </Link>
                </div>
              </div>
            </article>

            {/* 3. DEVELOP */}
            <article
              className={stageClass(3)}
              onMouseEnter={() => setActiveStage(3)}
              onMouseLeave={() => setActiveStage(null)}
            >
              <div className="emp-stage-top">
                <span className="emp-stage-num tnum">03</span>
                <span className="emp-stage-label">DEVELOP</span>
              </div>

              <div className="emp-growth-head">
                <span className="emp-mini-k">Toggle practice drills to see growth</span>
                <span className="emp-growth-delta tnum">+{gainedScore} pts</span>
              </div>

              <div className="emp-progress-track" role="progressbar" aria-valuenow={currentScore} aria-valuemin={0} aria-valuemax={100}>
                <div className="emp-progress-fill" style={{ width: `${Math.min(100, Math.max(18, progressPct))}%` }} />
              </div>

              <ul className="emp-practice-list">
                {PRACTICE_MODULES.map((mod) => {
                  const checked = completedPractice.includes(mod.id);
                  return (
                    <li key={mod.id}>
                      <button
                        type="button"
                        className={`emp-practice-btn ${checked ? 'is-done' : ''}`}
                        onClick={() => togglePractice(mod.id)}
                        aria-pressed={checked}
                      >
                        <span className="emp-check" aria-hidden="true">
                          {checked ? '✓' : '+'}
                        </span>
                        <span className="emp-practice-copy">
                          <strong>{mod.label}</strong>
                          <small>{mod.kind}</small>
                        </span>
                        <span className="emp-practice-gain tnum">+{mod.gain}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </article>

            {/* 4. DISCOVER OPPORTUNITIES */}
            <article
              className={stageClass(4)}
              onMouseEnter={() => setActiveStage(4)}
              onMouseLeave={() => setActiveStage(null)}
            >
              <div className="emp-stage-top">
                <span className="emp-stage-num tnum">04</span>
                <span className="emp-stage-label">DISCOVER OPPORTUNITIES</span>
              </div>

              <p className="emp-branch-hint">Select a profession to trace how Empathy creates value:</p>

              <ul className="emp-prof-list" role="listbox" aria-label="Professions powered by Empathy">
                {PROFESSIONS.map((prof) => {
                  const selected = prof.id === activeProfession.id;
                  return (
                    <li key={prof.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={selected}
                        className={`emp-prof-btn ${selected ? 'is-selected' : ''}`}
                        onClick={() => setSelectedProfessionId(prof.id)}
                      >
                        <span className="emp-prof-dot" aria-hidden="true" />
                        <span>{prof.title}</span>
                        <span className="emp-prof-arrow" aria-hidden="true">→</span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              <p className="emp-prof-note">{activeProfession.application}</p>
            </article>

            {/* 5. CREATE VALUE */}
            <article
              className={stageClass(5)}
              onMouseEnter={() => setActiveStage(5)}
              onMouseLeave={() => setActiveStage(null)}
            >
              <div className="emp-stage-top">
                <span className="emp-stage-num tnum">05</span>
                <span className="emp-stage-label">CREATE VALUE</span>
              </div>

              <div className="emp-outcomes">
                {VALUE_OUTCOMES.map((out) => {
                  const highlighted = activeProfession.outcomes.includes(out.id);
                  return (
                    <div key={out.id} className={`emp-outcome-card ${highlighted ? 'is-lit' : ''}`}>
                      <div className="emp-outcome-head">
                        <span className="emp-outcome-dot" aria-hidden="true" />
                        <strong>{out.title}</strong>
                      </div>
                      <p>{out.detail}</p>
                    </div>
                  );
                })}
              </div>

              <div className="emp-cta-foot">
                <Link href="/assessments" className="btn primary sm">
                  Build your capabilities →
                </Link>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
