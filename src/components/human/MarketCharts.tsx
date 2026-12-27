// Trend graphics for the role market (server-rendered SVG, no client JavaScript).
// ExposureBand: how the roles in view spread across AI exposure levels, and how many of each are growing.
// OutlookTrend: outlook index 2026–2030 (2026 = 100) for the strongest role, this view, and the whole market.

const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);

/** A smooth path through points (horizontal-tangent cubic segments). */
function smooth(pts: [number, number][]): string {
  return pts.map(([x, y], i) => (i ? `C ${(pts[i - 1][0] + x) / 2} ${pts[i - 1][1]}, ${(pts[i - 1][0] + x) / 2} ${y}, ${x} ${y}` : `M ${x} ${y}`)).join(' ');
}

export function ExposureBand({ total, growing, exposure, of }: { total: number; growing: number; exposure: { level: string; n: number; growing: number }[]; of?: string }) {
  const W = 520;
  const H = 260;
  const mid = 150;
  const xs = exposure.map((_, i) => 40 + i * ((W - 80) / Math.max(1, exposure.length - 1)));
  const half = exposure.map((e) => 8 + (pct(e.n, total) / 100) * 70);
  // Smooth band through the stage points: top edge left→right, bottom edge right→left.
  const topPts: [number, number][] = [[0, mid - half[0]], ...xs.map((x, i): [number, number] => [x, mid - half[i]]), [W, mid - half[half.length - 1]]];
  const botPts: [number, number][] = topPts.map(([x, yy]): [number, number] => [x, 2 * mid - yy]).reverse();
  const band = `${smooth(topPts)} L ${botPts[0][0]} ${botPts[0][1]} ${smooth(botPts).replace(/^M [^C]*/, '')} Z`;
  const low = exposure[0]?.n ?? 0;
  return (
    <figure className="mc">
      <figcaption className="mc-head">
        <b>
          AI exposure{of ? <span className="mc-of"> of {of}</span> : null}
        </b>
        <span className="mc-sub">Share of roles by level</span>
      </figcaption>
      <dl className="mc-kpis">
        <div>
          <dd>{total.toLocaleString('en-US')}</dd>
          <dt>Roles</dt>
        </div>
        <div>
          <dd>{pct(growing, total)}%</dd>
          <dt>Growing</dt>
        </div>
        <div>
          <dd>{pct(low, total)}%</dd>
          <dt>Low exposure</dt>
        </div>
      </dl>
      <svg viewBox={`0 0 ${W} ${H}`} className="mc-svg" role="img" aria-label="Share of roles at each AI exposure level">
        <defs>
          <linearGradient id="mc-band" x1="0" x2="1">
            <stop offset="0%" stopColor="#3ddc97" />
            <stop offset="40%" stopColor="#f5b041" />
            <stop offset="75%" stopColor="#ff7a3d" />
            <stop offset="100%" stopColor="#ef4b3c" />
          </linearGradient>
          <filter id="mc-soft" x="-10%" y="-30%" width="120%" height="160%">
            <feGaussianBlur stdDeviation="10" />
          </filter>
        </defs>
        <path d={band} fill="url(#mc-band)" opacity="0.28" filter="url(#mc-soft)" />
        <path d={band} fill="url(#mc-band)" opacity="0.85" />
        {exposure.map((e, i) => (
          <g key={e.level}>
            <line x1={xs[i]} x2={xs[i]} y1="38" y2={H - 38} stroke="#141416" strokeDasharray="3 4" opacity="0.55" />
            <g transform={`translate(${xs[i]}, 22)`}>
              <rect x="-30" y="-15" width="60" height="28" rx="14" className={i === exposure.findIndex((x) => x.n === Math.max(...exposure.map((y) => y.n))) ? 'mc-pill-on' : 'mc-pill'} />
              <text textAnchor="middle" y="4" className="mc-pill-t">
                {pct(e.n, total)}%
              </text>
            </g>
            <g transform={`translate(${xs[i]}, ${H - 22})`}>
              <rect x="-30" y="-15" width="60" height="28" rx="14" className="mc-pill" />
              <text textAnchor="middle" y="4" className="mc-pill-t">
                {pct(e.growing, e.n)}%
              </text>
            </g>
          </g>
        ))}
      </svg>
      <div className="mc-axis">
        {exposure.map((e) => (
          <span key={e.level}>{e.level}</span>
        ))}
      </div>
      <p className="mc-legend">
        <span>Top: share of roles</span>
        <span>Bottom: growing within level</span>
      </p>
    </figure>
  );
}

export function OutlookTrend({ trend, of }: { trend: { label: string; values: number[] }[]; of?: string }) {
  // Hide a line that duplicates another (e.g. "This view" when nothing is filtered).
  const lines = trend.filter((t, i) => !trend.slice(0, i).some((o) => o.values.join() === t.values.join()));
  const W = 560;
  const H = 410;
  const L = 44;
  const R = 156;
  const T = 24;
  const B = 34;
  const all = lines.flatMap((l) => l.values);
  const lo = Math.floor(Math.min(95, ...all) / 10) * 10;
  const hi = Math.ceil(Math.max(105, ...all) / 10) * 10;
  const x = (i: number) => L + i * ((W - L - R) / 4);
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const path = (vs: number[]) => vs.map((v, i) => (i ? `C ${(x(i - 1) + x(i)) / 2} ${y(vs[i - 1])}, ${(x(i - 1) + x(i)) / 2} ${y(v)}, ${x(i)} ${y(v)}` : `M ${x(0)} ${y(v)}`)).join(' ');
  const ticks = Array.from({ length: 5 }, (_, i) => lo + ((hi - lo) / 4) * i);
  const lead = lines[0];
  const mark = 2; // 2028
  // Keep end labels from overlapping.
  const ends = lines.map((l, i) => ({ i, y: y(l.values[4]) })).sort((a, b) => a.y - b.y);
  for (let k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 34) ends[k].y = ends[k - 1].y + 34;
  const endY = new Map(ends.map((e) => [e.i, e.y]));
  return (
    <figure className="mc">
      <figcaption className="mc-head">
        <b>
          Outlook trend{of ? <span className="mc-of"> of {of}</span> : null}
        </b>
        <span className="mc-sub">Index, 2026 = 100</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="mc-svg" role="img" aria-label={`Outlook index 2026 to 2030: ${lines.map((l) => `${l.label} ${l.values[4]}`).join(', ')}`}>
        <defs>
          <linearGradient id="mc-lead" x1="0" x2="1">
            <stop offset="0%" stopColor="#c7e36b" />
            <stop offset="45%" stopColor="#f5b041" />
            <stop offset="100%" stopColor="#ff5a2a" />
          </linearGradient>
          <filter id="mc-glow" x="-10%" y="-40%" width="120%" height="180%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R + 20} y1={y(t)} y2={y(t)} stroke="#ececf0" />
            <text x={L - 10} y={y(t) + 4} textAnchor="end" className="mc-tick">
              {Math.round(t)}
            </text>
          </g>
        ))}
        {[2026, 2027, 2028, 2029, 2030].map((yr, i) => (
          <text key={yr} x={x(i)} y={H - 10} textAnchor="middle" className="mc-tick">
            {yr}
          </text>
        ))}
        {lines
          .slice(1)
          .reverse()
          .map((l) => (
            <path key={l.label} d={path(l.values)} fill="none" stroke="#b9c3c3" strokeWidth="2.5" />
          ))}
        {lead ? (
          <>
            <path d={path(lead.values)} fill="none" stroke="#ff7a3d" strokeWidth="10" opacity="0.18" filter="url(#mc-glow)" />
            <path d={path(lead.values)} fill="none" stroke="url(#mc-lead)" strokeWidth="3" />
            <line x1={x(mark)} x2={x(mark)} y1={T - 6} y2={H - B} stroke="#141416" strokeDasharray="3 4" />
            <path d={`M ${x(mark) - 6} ${T - 12} L ${x(mark) + 6} ${T - 12} L ${x(mark)} ${T - 2} Z`} fill="#141416" />
            <circle cx={x(mark)} cy={y(lead.values[mark])} r="8" fill="#fff" stroke="#ff7a3d" strokeWidth="3" />
            <g transform={`translate(${x(mark) - 54}, ${y(lead.values[mark]) - 58})`}>
              <rect width="108" height="34" rx="17" fill="#141416" />
              <text x="16" y="22" className="mc-tip">
                {lead.values[mark]}
              </text>
              <text x="52" y="22" className="mc-tip-d">
                +{lead.values[mark] - lead.values[0]}%
              </text>
            </g>
          </>
        ) : null}
        {lines.map((l, i) => (
          <g key={`e${l.label}`} transform={`translate(${W - R + 26}, ${endY.get(i)! - 15})`}>
            <rect width={R - 30} height="30" rx="15" className={i === 0 ? 'mc-end-on' : 'mc-end'} />
            <text x={(R - 30) / 2} y="20" textAnchor="middle" className={i === 0 ? 'mc-end-t-on' : 'mc-end-t'}>
              {l.label.length > 17 ? `${l.label.slice(0, 16)}…` : l.label}
            </text>
          </g>
        ))}
      </svg>
    </figure>
  );
}
