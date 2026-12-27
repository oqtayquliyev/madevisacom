'use client';
// Interactive directory for the Capability Assessments & Development Lab (/assessments).
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { AssessmentDef, AttemptSummary } from '@/lib/human/assessments.ts';
import { LiquidTabs } from '@/components/MotionEffects.tsx';

type FilterTab = 'all' | 'validated' | 'experimental';

export function AssessmentsCatalog({
  assessments,
  initialAttempts,
}: {
  assessments: AssessmentDef[];
  initialAttempts: AttemptSummary[];
}) {
  const [tab, setTab] = useState<FilterTab>('all');
  const [attempts, setAttempts] = useState<AttemptSummary[]>(initialAttempts);

  useEffect(() => {
    let key = '';
    try {
      key = window.localStorage.getItem('wim_asmt_session') ?? '';
    } catch {
      key = '';
    }
    if (!key) return;
    fetch(`/api/human/assessments?session=${encodeURIComponent(key)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { attempts?: AttemptSummary[] } | null) => {
        if (d?.attempts?.length) setAttempts(d.attempts);
      })
      .catch(() => {});
  }, []);

  const bestBySlug = useMemo(() => {
    const map = new Map<string, { best: number; count: number; level: string }>();
    for (const a of attempts) {
      const cur = map.get(a.assessmentSlug);
      if (!cur) map.set(a.assessmentSlug, { best: a.score, count: 1, level: a.level });
      else {
        cur.count += 1;
        if (a.score > cur.best) {
          cur.best = a.score;
          cur.level = a.level;
        }
      }
    }
    return map;
  }, [attempts]);

  const filtered = useMemo(
    () => assessments.filter((a) => (tab === 'all' ? true : a.validationStatus === tab)),
    [assessments, tab],
  );

  const valCount = assessments.filter((a) => a.validationStatus === 'validated').length;
  const expCount = assessments.filter((a) => a.validationStatus === 'experimental').length;

  return (
    <div className="asmt-dir">
      <div className="asmt-dir-controls">
        <LiquidTabs<FilterTab>
          ariaLabel="Filter assessments by validation status"
          value={tab}
          onChange={setTab}
          options={[
            { id: 'all', label: 'All exercises', count: assessments.length },
            { id: 'validated', label: 'Validated instruments', count: valCount },
            { id: 'experimental', label: 'Experimental lab', count: expCount },
          ]}
        />
        {attempts.length > 0 && (
          <div className="asmt-dir-stat tnum">
            <strong>{bestBySlug.size}</strong> of {assessments.length} completed · {attempts.length} total run{attempts.length === 1 ? '' : 's'}
          </div>
        )}
      </div>

      <div className="asmt-grid">
        {filtered.map((a) => {
          const hist = bestBySlug.get(a.slug);
          return (
            <article key={a.id} className="asmt-tile m-spot">
              <div className="asmt-tile-top">
                <span className={a.validationStatus === 'validated' ? 'asmt-val' : 'asmt-exp'}>
                  {a.validationStatus === 'validated' ? 'Validated' : 'Experimental'}
                </span>
                <span className="asmt-tile-dur tnum">~{a.durationMinutes} min · {a.scenarios.length} rounds</span>
              </div>
              <h2>{a.title}</h2>
              <p>{a.summary}</p>
              <div className="asmt-tile-meth">{a.methodology}</div>
              <div className="asmt-tile-foot">
                {hist ? (
                  <span className="asmt-tile-best tnum">Best: {hist.best}/100 ({hist.level})</span>
                ) : (
                  <span className="asmt-tile-best">Not attempted yet</span>
                )}
                <Link href={`/assessments/${a.slug}`} className="btn btn-sm btn-ink">
                  {hist ? 'Practice again →' : 'Launch →'}
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
