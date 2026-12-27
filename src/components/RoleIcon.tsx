// Simple line icons for roles, people and products. Used instead of colored letters.
import type { ReactNode } from 'react';
import type { RoleKey } from '@/lib/roles.ts';

const P: Record<RoleKey, ReactNode> = {
  designer: <><path d="M12 19l7-7-3-3-7 7-1 4 4-1z" /><path d="M15 6l3 3" /><path d="M4 20h6" /></>,
  developer: <><path d="M8 8l-4 4 4 4" /><path d="M16 8l4 4-4 4" /><path d="M13.5 5l-3 14" /></>,
  breaker: <><path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3z" /><path d="M9.5 12l2 2 3.5-4" /></>,
  analyst: <><path d="M5 20V10" /><path d="M12 20V4" /><path d="M19 20v-7" /></>,
  strategist: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></>,
  copywriter: <><path d="M5 5h14M5 10h14M5 15h8" /><path d="M16 19l4-4" /></>,
  humanizer: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
  tester: <><path d="M9 4h6" /><rect x="7" y="7" width="10" height="13" rx="4" /><path d="M7 12H4M17 12h3M7 17H4M17 17h3M12 7v13" /></>,
  marketer: <><path d="M4 10v4h3l8 4V6L7 10H4z" /><path d="M18 9c1.2 1 1.2 5 0 6" /></>,
  investor: <><circle cx="12" cy="12" r="8" /><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.4 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1 0-2-.5-2.5-1.5M12 6.5V8m0 8v1.5" /></>,
  user: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20c0-3.6 3-6 7-6s7 2.4 7 6" /></>,
  human: <><path d="M5 21V4" /><path d="M5 5h12l-2 4 2 4H5" /></>,
};

export function RoleIcon({ role, size = 20 }: { role: RoleKey; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {P[role] ?? P.user}
    </svg>
  );
}

export function PersonIcon({ size = 20 }: { size?: number }) {
  return RoleIcon({ role: 'user', size });
}

export function BoxIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
      <path d="M4 7.5l8 4.5 8-4.5M12 12v9" />
    </svg>
  );
}

export function BriefcaseIcon({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18" />
    </svg>
  );
}
