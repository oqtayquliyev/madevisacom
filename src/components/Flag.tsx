// Small round flags, drawn inline (no image files, no external requests).
// Simplified designs are enough at 16–20px.

export type Country = 'az' | 'tr' | 'gb' | 'us' | 'de' | 'fr' | 'it' | 'es' | 'nl' | 'se' | 'pl' | 'ua' | 'ie' | 'ng' | 'in' | 'br' | 'jp' | 'ca' | 'gh' | 'eg';

function Inner({ c }: { c: Country }) {
  const h3 = (a: string, b: string, d: string) => (
    <>
      <rect width="30" height="10" fill={a} />
      <rect y="10" width="30" height="10" fill={b} />
      <rect y="20" width="30" height="10" fill={d} />
    </>
  );
  const v3 = (a: string, b: string, d: string) => (
    <>
      <rect width="10" height="30" fill={a} />
      <rect x="10" width="10" height="30" fill={b} />
      <rect x="20" width="10" height="30" fill={d} />
    </>
  );
  switch (c) {
    case 'az':
      return (
        <>
          {h3('#00B5E2', '#EF3340', '#509E2F')}
          <circle cx="14" cy="15" r="4.2" fill="#fff" />
          <circle cx="15.4" cy="15" r="3.4" fill="#EF3340" />
          <circle cx="19.6" cy="15" r="1.1" fill="#fff" />
        </>
      );
    case 'tr':
      return (
        <>
          <rect width="30" height="30" fill="#E30A17" />
          <circle cx="13" cy="15" r="6" fill="#fff" />
          <circle cx="14.8" cy="15" r="4.8" fill="#E30A17" />
          <circle cx="20" cy="15" r="1.8" fill="#fff" />
        </>
      );
    case 'gb':
      return (
        <>
          <rect width="30" height="30" fill="#012169" />
          <path d="M0 0L30 30M30 0L0 30" stroke="#fff" strokeWidth="6" />
          <path d="M0 0L30 30M30 0L0 30" stroke="#C8102E" strokeWidth="2.4" />
          <path d="M15 0v30M0 15h30" stroke="#fff" strokeWidth="10" />
          <path d="M15 0v30M0 15h30" stroke="#C8102E" strokeWidth="6" />
        </>
      );
    case 'us':
      return (
        <>
          <rect width="30" height="30" fill="#fff" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <rect key={i} y={i * 4.3} width="30" height="2.15" fill="#B22234" />
          ))}
          <rect width="15" height="16" fill="#3C3B6E" />
        </>
      );
    case 'de':
      return h3('#000', '#DD0000', '#FFCE00');
    case 'fr':
      return v3('#0055A4', '#fff', '#EF4135');
    case 'it':
      return v3('#009246', '#fff', '#CE2B37');
    case 'es':
      return (
        <>
          <rect width="30" height="30" fill="#AA151B" />
          <rect y="7.5" width="30" height="15" fill="#F1BF00" />
        </>
      );
    case 'nl':
      return h3('#AE1C28', '#fff', '#21468B');
    case 'se':
      return (
        <>
          <rect width="30" height="30" fill="#006AA7" />
          <rect x="9" width="5" height="30" fill="#FECC00" />
          <rect y="12.5" width="30" height="5" fill="#FECC00" />
        </>
      );
    case 'pl':
      return (
        <>
          <rect width="30" height="15" fill="#fff" />
          <rect y="15" width="30" height="15" fill="#DC143C" />
        </>
      );
    case 'ua':
      return (
        <>
          <rect width="30" height="15" fill="#0057B7" />
          <rect y="15" width="30" height="15" fill="#FFD700" />
        </>
      );
    case 'ie':
      return v3('#169B62', '#fff', '#FF883E');
    case 'ng':
      return v3('#008751', '#fff', '#008751');
    case 'gh':
      return (
        <>
          {h3('#CE1126', '#FCD116', '#006B3F')}
          <path d="M15 10.5l1.6 4.9-4.2-3h5.2l-4.2 3z" fill="#000" />
        </>
      );
    case 'eg':
      return (
        <>
          {h3('#CE1126', '#fff', '#000')}
          <circle cx="15" cy="15" r="2.2" fill="#C09300" />
        </>
      );
    case 'in':
      return (
        <>
          {h3('#FF9933', '#fff', '#138808')}
          <circle cx="15" cy="15" r="3.2" fill="none" stroke="#000080" strokeWidth="1.2" />
        </>
      );
    case 'br':
      return (
        <>
          <rect width="30" height="30" fill="#009C3B" />
          <path d="M15 4l12 11-12 11L3 15z" fill="#FFDF00" />
          <circle cx="15" cy="15" r="5" fill="#002776" />
        </>
      );
    case 'jp':
      return (
        <>
          <rect width="30" height="30" fill="#fff" />
          <circle cx="15" cy="15" r="7" fill="#BC002D" />
        </>
      );
    case 'ca':
      return (
        <>
          <rect width="30" height="30" fill="#fff" />
          <rect width="8" height="30" fill="#D80621" />
          <rect x="22" width="8" height="30" fill="#D80621" />
          <path d="M15 7l1.6 3.6 2.4-.6-1 4 2.2.6-4.2 3.8.1 2.6h-2.2l.1-2.6L10.8 14.6 13 14l-1-4 2.4.6z" fill="#D80621" />
        </>
      );
  }
}

export function Flag({ country, size = 18 }: { country: Country; size?: number }) {
  return (
    <svg className="flag" width={size} height={size} viewBox="0 0 30 30" role="img" aria-label={country.toUpperCase()} style={{ display: 'block' }}>
      <defs>
        <clipPath id={`fl-${country}`}>
          <circle cx="15" cy="15" r="15" />
        </clipPath>
      </defs>
      <g clipPath={`url(#fl-${country})`}>
        <Inner c={country} />
      </g>
      <circle cx="15" cy="15" r="14.4" fill="none" stroke="rgba(0,0,0,.18)" strokeWidth="1.2" />
    </svg>
  );
}
