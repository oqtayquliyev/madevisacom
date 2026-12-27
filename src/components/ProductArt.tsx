// Product pictures for the landing list: a small illustrated screen per product, so
// every row has a real-looking image instead of a letter. If public/products/<id>.jpg
// exists (pass `photo`), that picture is shown instead.

export type ArtKind = 'deck' | 'checkout' | 'emails' | 'app' | 'store' | 'fitness';

const BG: Record<ArtKind, string> = {
  deck: '#1f3a2e',
  checkout: '#f3e3d0',
  emails: '#e6ecff',
  app: '#efe6ff',
  store: '#e3f4ea',
  fitness: '#ffe9e2',
};

function Art({ kind }: { kind: ArtKind }) {
  switch (kind) {
    case 'deck':
      return (
        <>
          <rect x="14" y="22" width="92" height="62" rx="6" fill="#fff" />
          <rect x="22" y="30" width="46" height="7" rx="3" fill="#1f3a2e" />
          <rect x="22" y="41" width="30" height="4" rx="2" fill="#9db5a8" />
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={26 + i * 14} y={78 - [14, 22, 18, 32, 40][i]} width="9" height={[14, 22, 18, 32, 40][i]} rx="2" fill={i === 4 ? '#ff5a1f' : '#6aa388'} />
          ))}
          <rect x="30" y="92" width="60" height="6" rx="3" fill="#ffffff" opacity=".35" />
          <circle cx="94" cy="34" r="6" fill="#ffc247" />
        </>
      );
    case 'checkout':
      return (
        <>
          <rect x="34" y="10" width="52" height="100" rx="9" fill="#2b2d31" />
          <rect x="38" y="18" width="44" height="84" rx="5" fill="#fff" />
          <path d="M48 32h24l-2 20c0 5-4 8-10 8s-10-3-10-8z" fill="#8a5a3c" />
          <rect x="46" y="28" width="28" height="5" rx="2" fill="#5b3a25" />
          <path d="M74 38c6 0 6 10 0 10" fill="none" stroke="#8a5a3c" strokeWidth="3" />
          <rect x="44" y="66" width="32" height="5" rx="2.5" fill="#d8d8de" />
          <rect x="44" y="75" width="22" height="5" rx="2.5" fill="#d8d8de" />
          <rect x="43" y="86" width="34" height="11" rx="5.5" fill="#ff5a1f" />
        </>
      );
    case 'emails':
      return (
        <>
          <rect x="22" y="22" width="76" height="52" rx="7" fill="#fff" transform="rotate(-6 60 48)" />
          <rect x="22" y="30" width="76" height="52" rx="7" fill="#fff" stroke="#c9d4fb" strokeWidth="2" />
          <path d="M24 34l36 26 36-26" fill="none" stroke="#3b5bdb" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="30" y="68" width="40" height="5" rx="2.5" fill="#c9d4fb" />
          <circle cx="92" cy="30" r="10" fill="#ff5a1f" />
          <text x="92" y="35" textAnchor="middle" fontSize="13" fontWeight="800" fill="#fff">
            5
          </text>
          <rect x="30" y="92" width="60" height="8" rx="4" fill="#3b5bdb" opacity=".25" />
        </>
      );
    case 'app':
      return (
        <>
          <rect x="16" y="16" width="88" height="88" rx="14" fill="#fff" />
          <rect x="26" y="26" width="38" height="7" rx="3" fill="#7048e8" />
          {Array.from({ length: 21 }).map((_, i) => (
            <rect key={i} x={26 + (i % 7) * 11} y={44 + Math.floor(i / 7) * 14} width="9" height="9" rx="3" fill={i % 5 === 4 ? '#e6e0f7' : i > 15 ? '#e6e0f7' : '#7048e8'} opacity={i % 5 === 4 ? 1 : 0.5 + ((i * 7) % 5) / 10} />
          ))}
          <rect x="26" y="88" width="68" height="8" rx="4" fill="#efe6ff" />
          <rect x="26" y="88" width="44" height="8" rx="4" fill="#ff5a1f" />
        </>
      );
    case 'store':
      return (
        <>
          <rect x="12" y="20" width="96" height="80" rx="8" fill="#fff" />
          <rect x="12" y="20" width="96" height="12" rx="8" fill="#1f9d63" />
          {[0, 1, 2, 3].map((i) => (
            <g key={i} transform={`translate(${20 + (i % 2) * 46} ${40 + Math.floor(i / 2) * 31})`}>
              <rect width="40" height="26" rx="5" fill="#e3f4ea" />
              <path d={['M20 21v-9m0 3c-6 0-8-5-7-9 5 0 7 3 7 6m0 0c0-4 3-8 8-7 1 5-3 8-8 7', 'M12 21c0-8 4-14 8-14s8 6 8 14z', 'M14 20l6-14 6 14z', 'M20 6c8 0 10 10 0 16-10-6-8-16 0-16z'][i]} fill={['none', '#2f9e6a', '#ffb85c', '#e8590c'][i]} stroke={i === 0 ? '#1f9d63' : 'none'} strokeWidth="2.5" strokeLinecap="round" />
            </g>
          ))}
        </>
      );
    case 'fitness':
      return (
        <>
          <rect x="30" y="10" width="60" height="100" rx="11" fill="#2b2d31" />
          <rect x="34" y="18" width="52" height="84" rx="7" fill="#fff" />
          <circle cx="60" cy="52" r="20" fill="none" stroke="#ffd9cc" strokeWidth="9" />
          <circle cx="60" cy="52" r="20" fill="none" stroke="#ff5a1f" strokeWidth="9" strokeDasharray="88 126" strokeLinecap="round" transform="rotate(-90 60 52)" />
          <text x="60" y="57" textAnchor="middle" fontSize="14" fontWeight="800" fill="#1b1a21">
            72%
          </text>
          <rect x="42" y="80" width="36" height="5" rx="2.5" fill="#e4e6eb" />
          <rect x="42" y="90" width="26" height="5" rx="2.5" fill="#e4e6eb" />
        </>
      );
  }
}

export function ProductArt({ kind, size = 84, photo }: { kind: ArtKind; size?: number; photo?: string }) {
  return (
    <span className="pa" style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 120 120" width={size} height={size} style={{ display: 'block' }}>
        <rect width="120" height="120" fill={BG[kind]} />
        <Art kind={kind} />
      </svg>
      {photo ? <span className="pa-photo" style={{ backgroundImage: `url(${photo})` }} /> : null}
    </span>
  );
}
