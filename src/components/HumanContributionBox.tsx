// Replaces generic expandable "Human skills" on project cards with a clean,
// transparent TRACE Human Contribution indicator.
// STRICT INTEGRITY RULE: Never fabricates verification scores. Shows real
// verified TRACE scores only when backed by verified database records; for open
// or unverified projects, displays the TRACE evaluation dimensions instead.

import type { VerifiedTraceSummary } from '@/lib/trace/store.ts';
import { HCI_DIMENSIONS } from '@/lib/trace/scoring.ts';

export function HumanContributionBox({
  trace,
  compact = false,
}: {
  trace?: VerifiedTraceSummary | null;
  compact?: boolean;
}) {
  if (trace && trace.verified && trace.hciScore !== null) {
    return (
      <div className="hc-box" aria-label="Verified Human Contribution">
        <div className="hc-head">
          <span className="hc-label">Human Contribution · TRACE verified</span>
          <span className="hc-score">
            HCI {trace.hciScore}
            <small>/100</small>
          </span>
        </div>
        {trace.topDimensions.length > 0 ? (
          <div className="hc-dims">
            {trace.topDimensions.slice(0, 3).map((d) => (
              <span key={d.name} className="hc-dim">
                {d.name}
                <b>{d.score}/4</b>
              </span>
            ))}
          </div>
        ) : null}
        <span className="hc-meta">
          {trace.verifiedProjects} verified project{trace.verifiedProjects === 1 ? '' : 's'}
          {trace.evidenceConfidence != null ? ` · ${trace.evidenceConfidence}% evidence confidence` : ''}
        </span>
      </div>
    );
  }

  const dims = HCI_DIMENSIONS.slice(0, compact ? 3 : 5);
  return (
    <div className="hc-box" aria-label="TRACE Human Contribution criteria">
      <div className="hc-head">
        <span className="hc-label">Human Contribution</span>
        <span className="hc-meta">TRACE · HIQ proposals</span>
      </div>
      <div className="hc-dims">
        {dims.map((d) => (
          <span key={d.code} className="hc-dim">
            {d.name}
            <b>{d.weight}%</b>
          </span>
        ))}
      </div>
    </div>
  );
}
