import { ROLES, money, type RoleKey } from '@/lib/roles.ts';
import { BoxIcon, PersonIcon, RoleIcon } from './RoleIcon.tsx';
import type { SeatStatus, SeatView } from '@/lib/tables.ts';

const PALETTE = ['#FF5A1F', '#3B5BDB', '#1F9D63', '#D6408B', '#6E56CF', '#0E91C9', '#D99300', '#0F8F8B', '#2B2D31'];

export function colorFor(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

export function Avatar({ name, seed, size = 32, src }: { name: string; seed?: string; size?: number; src?: string | null }) {
  if (src)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img className="avatar avatar-img" src={src} alt={name} width={size} height={size} style={{ width: size, height: size }} />
    );
  return (
    <span className="avatar" style={{ width: size, height: size }} role="img" aria-label={name}>
      <PersonIcon size={Math.round(size * 0.58)} />
    </span>
  );
}

export function Tile({ name, seed, large = false }: { name: string; seed: string; large?: boolean }) {
  return (
    <span className={`tile${large ? ' tile-lg' : ''}`} data-seed={seed} role="img" aria-label={name}>
      <BoxIcon size={large ? 44 : 26} />
    </span>
  );
}

export function RoleBadge({ role, size = 34 }: { role: RoleKey; size?: number }) {
  const r = ROLES[role];
  return (
    <span className="seat-badge" data-role={r.key} style={{ background: r.color, width: size, height: size }} aria-hidden="true">
      <RoleIcon role={role} size={Math.round(size * 0.55)} />
    </span>
  );
}

export function RoleTag({ role }: { role: RoleKey }) {
  return (
    <span className="row" style={{ ['--gap' as string]: '6px', display: 'inline-flex' }}>
      <span className="role-dot" style={{ background: ROLES[role].color }} />
      {ROLES[role].name}
    </span>
  );
}

/** Five little bars, one per seat, filled when someone sits there. */
export function SeatBar({ seats }: { seats: Pick<SeatView, 'role' | 'status'>[] }) {
  const filled = seats.filter((s) => s.status !== 'open').length;
  return (
    <span className="seatbar" title={`${filled} of ${seats.length} seats taken`}>
      {seats.map((s, i) => (
        <span key={i} className={`s${s.status !== 'open' ? ' full' : ''}`} data-role={s.role} style={{ color: ROLES[s.role].color }} />
      ))}
      <span className="sr-only">{`${filled} of ${seats.length} seats taken`}</span>
    </span>
  );
}

const STATUS: Record<SeatStatus, { label: string; cls: string }> = {
  open: { label: 'Open seat', cls: 'pill' },
  taken: { label: 'Seated', cls: 'pill pill-warn' },
  submitted: { label: 'Take submitted', cls: 'pill pill-ember' },
  revision: { label: 'Revising', cls: 'pill pill-warn' },
  approved: { label: 'Approved', cls: 'pill pill-ok' },
  rejected: { label: 'Rejected', cls: 'pill pill-bad' },
};

export function SeatStatusPill({ status }: { status: SeatStatus }) {
  return <span className={STATUS[status].cls}>{STATUS[status].label}</span>;
}

export function RewardPill({ cents, funded }: { cents: number; funded: boolean }) {
  if (cents <= 0) return <span className="pill">Free · XP only</span>;
  return <span className={`pill ${funded ? 'pill-ok' : 'pill-warn'}`}>{money(cents)}{funded ? ' funded' : ' · awaiting funding'}</span>;
}

export function timeLeft(iso: string, now = Date.now()): string {
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return 'ended';
  const h = Math.floor(ms / 3_600_000);
  if (h < 1) return `${Math.max(1, Math.floor(ms / 60_000))}m left`;
  if (h < 48) return `${h}h left`;
  return `${Math.floor(h / 24)}d left`;
}

export function shortDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function ago(iso: string, now = Date.now()): string {
  const m = Math.floor((now - new Date(iso).getTime()) / 60_000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return d < 30 ? `${d}d ago` : shortDate(iso);
}

// ---------- icons (stroke, 1.8) ----------

type IconProps = { size?: number };
const base = (size: number) => ({ width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true });

export const IconUp = ({ size = 16 }: IconProps) => (
  <svg {...base(size)}>
    <path d="M12 4 4.5 13.5h4.7V20h5.6v-6.5h4.7z" />
  </svg>
);
export const IconChair = ({ size = 16 }: IconProps) => (
  <svg {...base(size)}>
    <path d="M7 3v11h10v7M7 14v7M7 10h8" />
  </svg>
);
/** Bold room icon: a round table with chairs around it. */
export const IconRoom = ({ size = 20 }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="5.2" fill="currentColor" />
    <circle cx="12" cy="3.6" r="2.6" fill="currentColor" />
    <circle cx="20.2" cy="9.6" r="2.6" fill="currentColor" />
    <circle cx="17.1" cy="19.4" r="2.6" fill="currentColor" />
    <circle cx="6.9" cy="19.4" r="2.6" fill="currentColor" />
    <circle cx="3.8" cy="9.6" r="2.6" fill="currentColor" />
  </svg>
);
export const IconSearch = ({ size = 16 }: IconProps) => (
  <svg {...base(size)}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m20 20-4.2-4.2" />
  </svg>
);
export const IconBell = ({ size = 20 }: IconProps) => (
  <svg {...base(size)}>
    <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15zM10 20.5a2.2 2.2 0 0 0 4 0" />
  </svg>
);
export const IconBottle = ({ size = 16 }: IconProps) => (
  <svg {...base(size)}>
    <path d="M10 2.5h4M10.5 2.5v4.2L8 10v10.5h8V10l-2.5-3.3V2.5" />
  </svg>
);
export const IconExternal = ({ size = 15 }: IconProps) => (
  <svg {...base(size)}>
    <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
  </svg>
);
export const IconGoogle = ({ size = 18 }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);
