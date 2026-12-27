'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  CAPABILITY_LEVELS,
  FORMAT_LABELS,
  type AssessmentDef,
  type AssessmentOption,
  type AttemptSummary,
} from '@/lib/human/assessmentTypes.ts';
import type { CertificateRecord } from '@/lib/human/development.ts';

interface Props {
  assessment: AssessmentDef;
  initialHistory: AttemptSummary[];
  autoStart?: boolean;
  defaultHolderName?: string;
  nextAssessment?: { slug: string; title: string } | null;
}

interface ScoredResult {
  attemptId: string;
  score: number;
  level: string;
  levelNum: number;
  accuracyPct: number;
  consistencyPct: number;
  adaptabilityPct: number;
  strongestAreas: string[];
  growthAreas: string[];
  dimensionScores: Record<string, number>;
  recommendations: string[];
  debrief: {
    scenarioId: string;
    chosenId: string;
    chosenLabel: string;
    rationale: string;
    bestLabel: string;
    bestRationale: string;
    roundPct: number;
  }[];
  previousScore: number | null;
  delta: number | null;
  certificateEligible?: boolean;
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

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function deterministicShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let state = hashSeed(seedStr) || 1;
  for (let i = arr.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function AssessmentRunner({
  assessment,
  initialHistory,
  autoStart = false,
  defaultHolderName = '',
  nextAssessment = null,
}: Props) {
  const [phase, setPhase] = useState<'intro' | 'active' | 'result'>(autoStart ? 'active' : 'intro');
  const [idx, setIdx] = useState(0);
  const [attemptNonce, setAttemptNonce] = useState(1);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [lockedRound, setLockedRound] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScoredResult | null>(null);
  const [history, setHistory] = useState<AttemptSummary[]>(initialHistory);
  const [sessionKey, setSessionKey] = useState('anon');

  // Timing state
  const startedAtRef = useRef<number>(Date.now());
  const [elapsedSec, setElapsedSec] = useState(0);
  const [roundRemaining, setRoundRemaining] = useState<number | null>(assessment.timerSecondsPerRound ?? null);
  const [finalDurationSec, setFinalDurationSec] = useState(0);

  // Certificate issuance state
  const [holderName, setHolderName] = useState(defaultHolderName);
  const [issuingCert, setIssuingCert] = useState(false);
  const [certError, setCertError] = useState<string | null>(null);
  const [issuedCert, setIssuedCert] = useState<CertificateRecord | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const format = assessment.format ?? 'sjt';
  const formatLabel = FORMAT_LABELS[format];
  const feedbackMode = assessment.feedbackMode ?? 'immediate';

  // Hydrate guest session history
  useEffect(() => {
    const sk = getOrCreateSessionKey();
    setSessionKey(sk);
    if (sk !== 'anon') {
      fetch(`/api/human/assessments?slug=${encodeURIComponent(assessment.slug)}&session=${encodeURIComponent(sk)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.attempts && Array.isArray(data.attempts)) {
            setHistory(data.attempts);
          }
        })
        .catch(() => {});
    }
  }, [assessment.slug]);

  // Live elapsed timer + optional per-round countdown during active test
  useEffect(() => {
    if (phase !== 'active') return;
    const interval = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAtRef.current) / 1000));
      if (assessment.timerSecondsPerRound && !lockedRound) {
        setRoundRemaining((prev) => (prev === null ? null : Math.max(0, prev - 1)));
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [phase, assessment.timerSecondsPerRound, lockedRound]);

  // Reset per-round countdown when advancing rounds
  useEffect(() => {
    if (phase === 'active') {
      setRoundRemaining(assessment.timerSecondsPerRound ?? null);
    }
  }, [idx, phase, assessment.timerSecondsPerRound]);

  const scenario = assessment.scenarios[idx];
  const total = assessment.scenarios.length;

  // Shuffled options for current round so answer positions are never predictable
  const shuffledOptions: AssessmentOption[] = useMemo(() => {
    if (!scenario) return [];
    return deterministicShuffle(scenario.options, `${assessment.slug}:${scenario.id}:${attemptNonce}:${sessionKey}`);
  }, [assessment.slug, scenario, attemptNonce, sessionKey]);

  // Live Trust Meter for Trust & Cooperation Game format
  const liveTrustIndex = useMemo(() => {
    if (format !== 'trust-game') return null;
    let trust = 62;
    for (const sc of assessment.scenarios) {
      const picked = answers[sc.id];
      if (!picked) continue;
      const opt = sc.options.find((o) => o.id === picked);
      if (!opt) continue;
      const totalPts = Object.values(opt.scores).reduce((a, b) => a + b, 0);
      const maxPts = Math.max(...sc.options.map((o) => Object.values(o.scores).reduce((a, b) => a + b, 0)));
      const ratio = maxPts > 0 ? totalPts / maxPts : 0.5;
      trust += Math.round((ratio - 0.5) * 18);
    }
    return Math.max(15, Math.min(98, trust));
  }, [format, assessment.scenarios, answers]);

  function startTest() {
    startedAtRef.current = Date.now();
    setAttemptNonce((n) => n + 1);
    setElapsedSec(0);
    setAnswers({});
    setLockedRound(null);
    setIdx(0);
    setError(null);
    setResult(null);
    setIssuedCert(null);
    setCertError(null);
    setRoundRemaining(assessment.timerSecondsPerRound ?? null);
    setPhase('active');
  }

  function pickOption(scenarioId: string, optionId: string) {
    if (lockedRound === scenarioId) return;
    setAnswers((prev) => ({ ...prev, [scenarioId]: optionId }));
  }

  async function submitAttempt(finalAnswers: Record<string, string>) {
    setSubmitting(true);
    setError(null);
    const durationSeconds = Math.max(5, Math.round((Date.now() - startedAtRef.current) / 1000));
    setFinalDurationSec(durationSeconds);
    try {
      const res = await fetch('/api/human/assessments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: assessment.slug,
          sessionKey,
          durationSeconds,
          answers: finalAnswers,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? 'Could not score assessment.');
        return;
      }
      setResult(data as ScoredResult);
      if (Array.isArray(data.history)) {
        setHistory(data.history);
      }
      setPhase('result');
    } catch {
      setError('Network error while recording attempt. Please retry.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleNextStep() {
    if (!scenario) return;
    const chosenId = answers[scenario.id];
    if (!chosenId) return;

    // Immediate feedback step: lock once to show calibration rationale before advancing
    if (feedbackMode === 'immediate' && lockedRound !== scenario.id) {
      setLockedRound(scenario.id);
      return;
    }

    setLockedRound(null);
    if (idx + 1 < total) {
      setIdx((i) => i + 1);
    } else {
      await submitAttempt(answers);
    }
  }

  async function handleIssueCertificate(e: React.FormEvent) {
    e.preventDefault();
    if (!result) return;
    setIssuingCert(true);
    setCertError(null);
    try {
      const res = await fetch('/api/human/certificates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attemptId: result.attemptId,
          holderName: holderName.trim(),
          sessionKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCertError(data?.error ?? 'Could not generate certificate.');
        return;
      }
      setIssuedCert(data.certificate as CertificateRecord);
    } catch {
      setCertError('Network error while issuing certificate.');
    } finally {
      setIssuingCert(false);
    }
  }

  function copyVerificationLink(code: string) {
    if (typeof window === 'undefined') return;
    const url = `${window.location.origin}/certificates/${code}`;
    navigator.clipboard?.writeText(url).then(() => {
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2200);
    });
  }

  const chosenOptionObj = scenario ? scenario.options.find((o) => o.id === answers[scenario.id]) : null;
  const isRuleShiftActive = Boolean(assessment.ruleShiftRound && idx + 1 >= assessment.ruleShiftRound);

  return (
    <div className="asmt-runner">
      {/* COMPACT BRIEFING (Only shown if user opens URL without ?start=1) */}
      {phase === 'intro' && (
        <div className="asmt-stage asmt-brief-stage">
          <div className="asmt-brief-head">
            <div>
              <h2>{assessment.title}</h2>
              <p>{assessment.summary}</p>
            </div>
            <div className="asmt-brief-chips">
              <span className="count-chip tnum">{total} Rounds</span>
              <span className="count-chip tnum">~{assessment.durationMinutes} min</span>
              <span className="count-chip">L{assessment.difficultyTier ?? 2} · {assessment.difficultyLabel ?? 'Developing'}</span>
            </div>
          </div>

          <div className="asmt-intro-grid">
            <div>
              <h3>What you will navigate</h3>
              <p>{assessment.howItWorks}</p>
            </div>
            <div>
              <h3>Dimensions measured</h3>
              <ul className="asmt-dim-list">
                {assessment.dimensions.map((d) => (
                  <li key={d.key}>
                    <strong>{d.label}:</strong> {d.description}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="asmt-intro-foot">
            <span className="asmt-format-note">
              Format: <strong>{formatLabel}</strong> · Feedback: <strong>{feedbackMode === 'immediate' ? 'Immediate calibration' : 'End-of-test debrief'}</strong>
              {assessment.timerSecondsPerRound ? ` · ${assessment.timerSecondsPerRound}s target pace/round` : ''}
            </span>
            <button type="button" className="btn btn-orange btn-lg" onClick={startTest}>
              Start interactive challenge →
            </button>
          </div>
        </div>
      )}

      {/* ACTIVE IMMERSIVE TEST STAGE */}
      {phase === 'active' && scenario && (
        <div className="asmt-stage asmt-live-stage">
          {/* Top HUD */}
          <div className="asmt-hud">
            <div className="asmt-hud-left">
              <span className="asmt-hud-format">{formatLabel}</span>
              <span className="asmt-hud-round tnum">
                Round {idx + 1} / {total}
              </span>
            </div>
            <div className="asmt-hud-right tnum">
              {liveTrustIndex !== null && (
                <span className="asmt-trust-pill">
                  Trust Index: <strong>{liveTrustIndex}%</strong>
                </span>
              )}
              {roundRemaining !== null && (
                <span className={`asmt-timer-pill ${roundRemaining <= 10 ? 'is-urgent' : ''}`}>
                  Pace: <strong>{roundRemaining}s</strong>
                </span>
              )}
              <span className="asmt-clock-pill">Elapsed {formatClock(elapsedSec)}</span>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="asmt-prog-bar" role="progressbar" aria-valuenow={idx + 1} aria-valuemin={1} aria-valuemax={total}>
            <span style={{ width: `${((idx + (lockedRound ? 1 : 0.4)) / total) * 100}%` }} />
          </div>

          {/* Format-Specific Live Banners */}
          {isRuleShiftActive && format === 'timed-flexibility' && (
            <div className="asmt-shift-banner" role="status">
              <strong>Rule shift active:</strong> Prior optimization assumptions no longer apply. Re-evaluate constraints from first principles before answering.
            </div>
          )}

          {format === 'verification' && (
            <div className="asmt-dossier-tag">
              Evidence audit mode · Separate primary verifiable facts from confident narrative claims.
            </div>
          )}

          {/* Scenario Context & Prompt */}
          <div className="asmt-context-box">
            <p>{scenario.context}</p>
          </div>

          <h2 className="asmt-prompt">{scenario.prompt}</h2>

          {/* Shuffled Options */}
          <div className="asmt-options" role="radiogroup" aria-label="Choose your response">
            {shuffledOptions.map((opt, oIdx) => {
              const selected = answers[scenario.id] === opt.id;
              const locked = lockedRound === scenario.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={locked}
                  className={`asmt-opt ${selected ? 'is-selected' : ''} ${locked && !selected ? 'is-dimmed' : ''}`}
                  onClick={() => pickOption(scenario.id, opt.id)}
                >
                  <span className="asmt-opt-key tnum">{String.fromCharCode(65 + oIdx)}</span>
                  <span className="asmt-opt-txt">{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Immediate Calibration Banner */}
          {lockedRound === scenario.id && chosenOptionObj && (
            <div className="asmt-cal-feedback" role="status">
              <strong>Behavioral calibration</strong>
              <p>{chosenOptionObj.rationale}</p>
            </div>
          )}

          {error && <p className="asmt-err">{error}</p>}

          <div className="asmt-nav-row">
            <button
              type="button"
              className="btn btn-sm"
              disabled={idx === 0 || Boolean(lockedRound)}
              onClick={() => setIdx((i) => Math.max(0, i - 1))}
            >
              ← Previous
            </button>
            <button
              type="button"
              className="btn btn-orange"
              disabled={!answers[scenario.id] || submitting}
              onClick={handleNextStep}
            >
              {submitting
                ? 'Scoring performance…'
                : feedbackMode === 'immediate' && lockedRound !== scenario.id
                  ? 'Lock decision'
                  : idx + 1 < total
                    ? 'Next round →'
                    : 'Complete & view report →'}
            </button>
          </div>
        </div>
      )}

      {/* FINAL PERFORMANCE REPORT & CERTIFICATE ISSUER */}
      {phase === 'result' && result && (
        <div className="asmt-result">
          {/* Score Hero */}
          <div className="asmt-score-hero">
            <div className="asmt-score-main">
              <div className="asmt-score-line">
                <strong className="tnum">{result.score}</strong>
                <span className="asmt-score-denom">/100</span>
                <span className="asmt-level-chip">
                  Level {result.levelNum} · {result.level}
                </span>
              </div>
              <p className="asmt-score-sub">
                {CAPABILITY_LEVELS[Math.max(0, Math.min(4, result.levelNum - 1))]?.summary}
                {result.delta !== null && (
                  <strong className={`asmt-delta tnum ${result.delta >= 0 ? 'up' : 'dn'}`}>
                    {' '}({result.delta >= 0 ? `+${result.delta}` : result.delta} pts vs previous attempt)
                  </strong>
                )}
              </p>
            </div>
            <div className="asmt-score-actions">
              <button type="button" className="btn btn-sm" onClick={startTest}>
                Retake (shuffled)
              </button>
              {nextAssessment && (
                <Link href={`/assessments/${nextAssessment.slug}?start=1`} className="btn btn-orange btn-sm">
                  Next challenge →
                </Link>
              )}
              <Link href="/assessments" className="btn btn-ink btn-sm">
                Dashboard
              </Link>
            </div>
          </div>

          {/* Performance Telemetry Metrics */}
          <div className="asmt-telemetry-strip tnum">
            <div>
              <span>Time taken</span>
              <strong>{formatClock(finalDurationSec || elapsedSec)}</strong>
            </div>
            <div>
              <span>Accuracy</span>
              <strong>{result.accuracyPct}%</strong>
            </div>
            <div>
              <span>Decision consistency</span>
              <strong>{result.consistencyPct}%</strong>
            </div>
            <div>
              <span>Adaptability</span>
              <strong>{result.adaptabilityPct}%</strong>
            </div>
          </div>

          {/* Strongest & Growth Areas */}
          <div className="asmt-sg-grid">
            <div className="asmt-sg-card is-strong">
              <h3>Strongest areas</h3>
              <ul>
                {result.strongestAreas.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
            <div className="asmt-sg-card is-growth">
              <h3>Priority growth areas</h3>
              <ul>
                {result.growthAreas.map((g) => (
                  <li key={g}>{g}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Dimension Bars */}
          <div className="asmt-dims-panel">
            <h3>Behavioral dimension breakdown</h3>
            <div className="asmt-dim-bars">
              {assessment.dimensions.map((d) => {
                const val = result.dimensionScores[d.key] ?? 0;
                return (
                  <div key={d.key} className="asmt-dim-bar">
                    <div className="asmt-dim-bar-top">
                      <strong>{d.label}</strong>
                      <span className="tnum">{val}/100</span>
                    </div>
                    <div className="asmt-bar-track">
                      <span style={{ width: `${val}%` }} />
                    </div>
                    <p>{d.description}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Verifiable Digital Certificate Issuer */}
          <div className="asmt-cert-box">
            <div className="asmt-cert-head">
              <div>
                <h3>Verifiable Certificate of Assessment Completion</h3>
                <p>
                  {result.score >= 60
                    ? 'You met the Level 2+ threshold (60/100+). Issue a permanent verification code and shareable link.'
                    : 'Reach 60/100 or higher on a retake to unlock a verifiable completion certificate.'}
                </p>
              </div>
              <span className="count-chip tnum">{assessment.version ?? 'v2.0'}</span>
            </div>

            {issuedCert ? (
              <div className="asmt-cert-issued">
                <div className="asmt-cert-issued-info">
                  <strong className="tnum">{issuedCert.certCode}</strong>
                  <span>
                    Issued to <strong>{issuedCert.holderName}</strong> · {issuedCert.capabilityName} · Level {issuedCert.levelNum} ({issuedCert.achievedLevel})
                  </span>
                </div>
                <div className="asmt-cert-issued-btns">
                  <Link href={`/certificates/${issuedCert.certCode}`} className="btn btn-orange btn-sm">
                    Open certificate →
                  </Link>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => copyVerificationLink(issuedCert.certCode)}
                  >
                    {copiedUrl ? 'Link copied ✓' : 'Copy verify URL'}
                  </button>
                  <a
                    href={`https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=${encodeURIComponent(
                      `MadeVisa: ${issuedCert.capabilityName} (Level ${issuedCert.levelNum} ${issuedCert.achievedLevel})`,
                    )}&organizationName=MadeVisa&certId=${encodeURIComponent(issuedCert.certCode)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-ink btn-sm"
                  >
                    Add to LinkedIn
                  </a>
                </div>
              </div>
            ) : result.score >= 60 ? (
              <form className="asmt-cert-form" onSubmit={handleIssueCertificate}>
                <input
                  type="text"
                  className="cdev-input"
                  value={holderName}
                  onChange={(e) => setHolderName(e.target.value)}
                  placeholder="Enter your full name as it should appear on the certificate"
                  required
                  minLength={2}
                  maxLength={80}
                />
                <button type="submit" className="btn btn-orange" disabled={issuingCert}>
                  {issuingCert ? 'Generating…' : 'Generate verifiable certificate'}
                </button>
              </form>
            ) : null}

            {certError && <p className="asmt-err">{certError}</p>}
            <p className="asmt-cert-disclaimer">
              MadeVisa certificates verify observed performance on a specific MadeVisa behavioral assessment version; they are not an academic degree or externally accredited regulatory license.
            </p>
          </div>

          {/* Deliberate Practice Drills */}
          <div className="asmt-recs-panel">
            <h3>Deliberate practice drills for your lowest dimensions</h3>
            <ul>
              {result.recommendations.map((rec, i) => (
                <li key={i}>{rec}</li>
              ))}
            </ul>
          </div>

          {/* Scenario-by-Scenario Debrief */}
          <div className="asmt-debrief">
            <h3>Round-by-round debrief</h3>
            {result.debrief.map((d, i) => (
              <div key={d.scenarioId} className="asmt-debrief-item">
                <div className="asmt-debrief-top">
                  <strong>Round {i + 1}</strong>
                  <span className="count-chip tnum">{d.roundPct}% match</span>
                </div>
                <p className="asmt-debrief-choice">
                  <strong>Your response:</strong> {d.chosenLabel}
                </p>
                <p className="asmt-debrief-why">{d.rationale}</p>
                {d.bestLabel && d.bestLabel !== d.chosenLabel && (
                  <p className="asmt-debrief-best">
                    <strong>Highest-scoring behavioral anchor:</strong> {d.bestLabel} — {d.bestRationale}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Attempt History */}
      {history.length > 0 && (
        <section className="asmt-history">
          <div className="cdev-panel-head">
            <h3>Your attempt history</h3>
            <span className="count-chip tnum">{history.length} Recorded</span>
          </div>
          <div className="asmt-hist-list tnum">
            {history.map((h) => (
              <div key={h.id} className="asmt-hist-row">
                <strong>{h.score}/100</strong>
                <span>L{h.levelNum} · {h.level}</span>
                <span>Acc {h.accuracyPct}% · Con {h.consistencyPct}%</span>
                <span>{Math.max(1, Math.round(h.durationSeconds / 60))}m</span>
                <span>{new Date(h.createdAt).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
