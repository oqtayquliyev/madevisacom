// Money over time: this period as a 2px ink line, the previous period as a grey dashed line.
// Server-rendered SVG; each bucket has a hover target that shows its values.
import { money } from '@/lib/roles.ts';

export function MoneyChart({ current, previous, labels, title }: { current: number[]; previous: number[]; labels: string[]; title: string }) {
  const W = 1000;
  const H = 240;
  const pad = { t: 12, r: 8, b: 28, l: 8 };
  const n = current.length;
  const max = Math.max(100, ...current, ...previous);
  const x = (i: number) => pad.l + (n === 1 ? 0 : (i / (n - 1)) * (W - pad.l - pad.r));
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const path = (vals: number[]) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  const total = current.reduce((a, b) => a + b, 0);
  const step = n > 1 ? (W - pad.l - pad.r) / (n - 1) : W;

  return (
    <figure className="mc">
      <figcaption className="mc-head">
        <span>{title}</span>
        <span className="mc-legend">
          <i className="mc-key" /> This period <i className="mc-key mc-key-prev" /> Previous period
        </span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`${title}: ${money(total)} in this period`}>
        {[0.5, 1].map((f) => (
          <line key={f} x1={pad.l} x2={W - pad.r} y1={y(max * f)} y2={y(max * f)} className="mc-grid" />
        ))}
        <line x1={pad.l} x2={W - pad.r} y1={y(0)} y2={y(0)} className="mc-base" />
        <path d={path(previous)} className="mc-prev" vectorEffect="non-scaling-stroke" />
        <path d={path(current)} className="mc-line" vectorEffect="non-scaling-stroke" />
        {current.map((v, i) => (
          <g key={i} className="mc-hit">
            <rect x={x(i) - step / 2} y={0} width={step} height={H - pad.b} fill="transparent" />
            <line x1={x(i)} x2={x(i)} y1={pad.t} y2={y(0)} className="mc-cross" vectorEffect="non-scaling-stroke" />
            <title>{`${labels[i]}: ${money(v)} (previous ${money(previous[i] ?? 0)})`}</title>
          </g>
        ))}
      </svg>
      <div className="mc-axis" aria-hidden="true">
        <span>{labels[0]}</span>
        <span>Today</span>
      </div>
    </figure>
  );
}
