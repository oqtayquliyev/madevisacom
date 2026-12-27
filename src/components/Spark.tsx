// A small server-rendered trend line with an end dot (madevisa-style), for outlook indexes.
export function Spark({ values, width = 120, height = 40, color = '#3b5bdb', label }: { values: number[]; width?: number; height?: number; color?: string; label?: string }) {
  const min = Math.min(...values, 95);
  const max = Math.max(...values, 105);
  const x = (i: number) => 2 + (i / Math.max(1, values.length - 1)) * (width - 6);
  const y = (v: number) => 3 + (1 - (v - min) / (max - min || 1)) * (height - 8);
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  const area = `${d} L${x(values.length - 1).toFixed(1)} ${height} L${x(0).toFixed(1)} ${height} Z`;
  const last = values[values.length - 1];
  return (
    <svg className="spark" width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label ?? `Outlook from ${values[0]} to ${last}`}>
      <path d={area} fill={color} opacity="0.08" />
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(values.length - 1)} cy={y(last)} r="3.5" fill="#fff" stroke={color} strokeWidth="2" />
    </svg>
  );
}
