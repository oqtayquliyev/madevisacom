// The MadeVisa moth, drawn to the light: flies over the table, lands next to whoever is working.
// Pure SVG + CSS (wings flap, body bobs). Movement between spots is a CSS transition on left/top,
// so callers just move it. Respects prefers-reduced-motion (globals.css).

export function MothSvg({ size = 34, tone = 'ember' }: { size?: number; tone?: 'ember' | 'night' | 'light' }) {
  const wing = tone === 'night' ? '#3a2f4a' : tone === 'light' ? '#fff3e6' : '#ff7a3d';
  const wing2 = tone === 'night' ? '#5a4a6e' : tone === 'light' ? '#ffd9bd' : '#ffb07a';
  const body = tone === 'light' ? '#6b3f1c' : '#2a1d14';
  return (
    <svg className="moth-svg" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <g className="moth-wing moth-wing-l">
        <path d="M19 19C16.5 12.5 11.5 8.4 6.6 9c-2.2.3-2.8 2.8-1.5 5.3 2 3.8 6.9 6.8 13.9 6.5z" fill={wing} />
        <path d="M18.8 21.6c-3.8.3-7.2 2.3-8.2 5.3-.6 1.8.7 3.2 2.5 2.6 2.5-.9 4.7-3.8 5.7-7.9z" fill={wing2} />
        <circle cx="10.5" cy="13.5" r="1.6" fill={body} opacity=".35" />
      </g>
      <g className="moth-wing moth-wing-r">
        <path d="M21 19c2.5-6.5 7.5-10.6 12.4-10 2.2.3 2.8 2.8 1.5 5.3-2 3.8-6.9 6.8-13.9 6.5z" fill={wing} />
        <path d="M21.2 21.6c3.8.3 7.2 2.3 8.2 5.3.6 1.8-.7 3.2-2.5 2.6-2.5-.9-4.7-3.8-5.7-7.9z" fill={wing2} />
        <circle cx="29.5" cy="13.5" r="1.6" fill={body} opacity=".35" />
      </g>
      <rect x="18.6" y="13.5" width="2.8" height="15" rx="1.4" fill={body} />
      <path d="M19.4 14c-.5-2.6-2-4.6-4-5.6M20.6 14c.5-2.6 2-4.6 4-5.6" stroke={body} strokeWidth="1.2" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** A moth placed at (x%, y%) of its positioned parent. Change x/y and it flies there. */
export function MothFlyer({ x, y, size = 34, landed = false, className = '', tone }: { x: number; y: number; size?: number; landed?: boolean; className?: string; tone?: 'ember' | 'night' | 'light' }) {
  return (
    <span className={`moth-fly${landed ? ' landed' : ''} ${className}`} style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2 }} aria-hidden="true">
      <span className="moth-bob">
        <MothSvg size={size} tone={tone} />
      </span>
    </span>
  );
}

/** A moth that circles a table forever (for round tables that do not drive it themselves). */
export function MothOrbit({ size = 30, radius = 44, seconds = 14 }: { size?: number; radius?: number; seconds?: number }) {
  return (
    <span className="moth-orbit" style={{ ['--r' as string]: `${radius}%`, ['--t' as string]: `${seconds}s` }} aria-hidden="true">
      <span className="moth-orbit-arm">
        <span className="moth-orbit-moth" style={{ width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2 }}>
          <span className="moth-bob">
            <MothSvg size={size} />
          </span>
        </span>
      </span>
    </span>
  );
}
