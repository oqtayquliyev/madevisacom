// The two ways in, shown on sign-up and sign-in. The choice travels with the sign-in (in `next`) and opens the
// welcome popup with that side already selected. People can switch later in Settings.
import Link from 'next/link';
import { IBriefcase, IUser } from './Icons.tsx';
import { MothMark } from './Brand.tsx';

export function IntentChoice({ base, as, next }: { base: '/signup' | '/login'; as: '' | 'pro' | 'client'; next: string }) {
  const href = (side: 'pro' | 'client') => `${base}?as=${side}${next && !next.startsWith('/tables?start=1') && next !== '/' ? `&next=${encodeURIComponent(next)}` : ''}`;
  return (
    <div className="ic" role="radiogroup" aria-label="What brings you here?">
      <Link href={href('pro')} role="radio" aria-checked={as === 'pro'} className={`ic-opt${as === 'pro' ? ' on' : ''}`} scroll={false}>
        <span className="ic-ico">
          <IUser size={24} />
          <MothMark size={18} />
        </span>
        <b>I’m a professional</b>
        <span>Find projects and get paid for approved work.</span>
      </Link>
      <Link href={href('client')} role="radio" aria-checked={as === 'client'} className={`ic-opt${as === 'client' ? ' on' : ''}`} scroll={false}>
        <span className="ic-ico">
          <IBriefcase size={24} />
          <MothMark size={18} />
        </span>
        <b>I’m a client / company</b>
        <span>Publish a project and build your team.</span>
      </Link>
      <p className="ic-note">You can switch any time.</p>
    </div>
  );
}

/** Where to go after authenticating when the person picked a side and gave no other destination. */
export function nextForSide(as: string, next: string): string {
  if ((as === 'pro' || as === 'client') && (next === '/' || next.startsWith('/tables?start=1'))) return `/tables?start=1&as=${as}`;
  return next;
}
