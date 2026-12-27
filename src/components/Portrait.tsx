// Portraits for every seat. Each person gets a deterministic illustrated face
// (same name, same face). If public/people/<first-last>.jpg exists, that photo
// is drawn over the illustration, so dropping photos in is all it takes.

import { Flag, type Country } from './Flag.tsx';

const SKIN = ['#F6D5BC', '#EBB994', '#D39A6E', '#A8693F', '#7A4A2B'];
const HAIR = ['#25190F', '#4A2F1B', '#7B5B35', '#C8A95E', '#A9A9AE', '#101010', '#8A3B1F'];
const SHIRT = ['#3B5BDB', '#D6408B', '#2F9E6A', '#E8590C', '#2B2D31', '#7048E8', '#0E91C9', '#D99300', '#6B7A8F'];
const BG = ['#FDE8E0', '#E3ECFF', '#E1F5EA', '#FFF1CC', '#EEE6FB', '#DDF1F8', '#F1F2F5'];

/** Where a person's photo lives: public/people/<first-last>.jpg (accents and punctuation stripped). */
export function photoFor(name: string): string {
  const slug = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `/people/${slug}.jpg`;
}

function hash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619) >>> 0;
  return h;
}
const pick = <T,>(arr: readonly T[], n: number) => arr[n % arr.length];

/** The portrait drawn in a 100×120 box. Wrap it in an <svg viewBox="0 0 100 120">. */
export function PortraitArt({ seed }: { seed: string }) {
  const h = hash(seed);
  const skin = pick(SKIN, h);
  const hair = pick(HAIR, h >>> 3);
  const shirt = pick(SHIRT, h >>> 6);
  const bg = pick(BG, h >>> 9);
  const style = (h >>> 12) % 5; // 0 short, 1 long, 2 bald, 3 curly, 4 bun
  const glasses = (h >>> 15) % 3 === 0;
  const beard = style !== 1 && style !== 4 && (h >>> 17) % 3 === 0;
  const smile = (h >>> 19) % 2;
  return (
    <>
      <rect width="100" height="120" fill={bg} />
      {style === 1 ? <path d="M24 56c-2-30 12-42 26-42s28 12 26 42c0 20 4 34 6 40H18c2-6 6-20 6-40z" fill={hair} /> : null}
      {style === 4 ? <circle cx="50" cy="16" r="10" fill={hair} /> : null}
      <path d="M8 120c0-26 20-36 42-36s42 10 42 36z" fill={shirt} />
      <path d="M40 84l10 14 10-14z" fill="#fff" opacity=".85" />
      <rect x="42" y="68" width="16" height="20" rx="6" fill={skin} />
      <ellipse cx="28.5" cy="54" rx="3.6" ry="6" fill={skin} />
      <ellipse cx="71.5" cy="54" rx="3.6" ry="6" fill={skin} />
      <ellipse cx="50" cy="52" rx="22" ry="26" fill={skin} />
      {style === 0 ? <path d="M27 50c-2-22 10-32 23-32s26 10 23 32c-4-10-10-16-23-16S31 40 27 50z" fill={hair} /> : null}
      {style === 1 ? <path d="M27 52c-2-22 10-34 23-34s26 12 23 34c-3-12-10-20-23-20S30 40 27 52z" fill={hair} /> : null}
      {style === 3 ? [30, 40, 50, 60, 70].map((cx, i) => <circle key={cx} cx={cx} cy={i % 2 ? 26 : 30} r="11" fill={hair} />) : null}
      {style === 4 ? <path d="M28 48c0-18 10-28 22-28s22 10 22 28c-4-9-10-13-22-13S32 39 28 48z" fill={hair} /> : null}
      {style === 2 ? <path d="M30 40c4-14 36-14 40 0" fill="none" stroke={hair} strokeWidth="3" opacity=".35" strokeLinecap="round" /> : null}
      {beard ? <path d="M29 56c0 22 9 30 21 30s21-8 21-30c-3 10-10 14-21 14S32 66 29 56z" fill={hair} opacity=".9" /> : null}
      <circle cx="41" cy="52" r="2.4" fill="#2a1d14" />
      <circle cx="59" cy="52" r="2.4" fill="#2a1d14" />
      {glasses ? (
        <g fill="none" stroke="#1b1a21" strokeWidth="2">
          <circle cx="41" cy="52" r="8" />
          <circle cx="59" cy="52" r="8" />
          <path d="M49 52h2" />
        </g>
      ) : null}
      <path d={smile ? 'M41 66q9 8 18 0' : 'M42 66q8 5 16 0'} fill="none" stroke={beard ? '#fff' : '#7a3a2a'} strokeWidth="2.4" strokeLinecap="round" />
    </>
  );
}

/** Round portrait for HTML: the illustration, with the photo on top when public/people has one. */
/** `src` is an uploaded profile photo (it replaces the illustration). */
export function Portrait({ name, size = 32, rounded = true, photo = false, flag, src }: { name: string; size?: number; rounded?: boolean; photo?: boolean; flag?: Country; src?: string | null }) {
  const avatar = (
    <span
      role="img"
      aria-label={name}
      style={{ width: size, height: size, borderRadius: rounded ? '50%' : 10, flexShrink: 0, display: 'block', overflow: 'hidden', position: 'relative' }}
    >
      <svg width={size} height={size} viewBox="0 6 100 100" style={{ display: 'block' }} aria-hidden="true">
        <PortraitArt seed={name} />
      </svg>
      {photo || src ? <span style={{ position: 'absolute', inset: 0, backgroundImage: `url(${src ?? photoFor(name)})`, backgroundSize: 'cover', backgroundPosition: 'center 20%' }} /> : null}
    </span>
  );
  if (!flag) return avatar;
  const fs = Math.max(12, Math.round(size * 0.36));
  return (
    <span style={{ position: 'relative', display: 'inline-block', width: size, height: size, flexShrink: 0 }}>
      {avatar}
      <span style={{ position: 'absolute', top: -Math.round(fs * 0.25), left: -Math.round(fs * 0.25), borderRadius: '50%', boxShadow: '0 0 0 2px #fff', lineHeight: 0 }}>
        <Flag country={flag} size={fs} />
      </span>
    </span>
  );
}
