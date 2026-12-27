'use client';
// The Human Advantage menu for the right-hand column. It lives in the section's layout, so it stays put while
// pages and filters change; the highlighted item follows the address.
import { usePathname, useSearchParams } from 'next/navigation';
import { HxRailNav, type HxNavKey } from './HxNav.tsx';

export function activeFor(path: string, sp: URLSearchParams): HxNavKey | null {
  const p = path.replace(/\/+$/, '');
  if (p === '/human-jobs') {
    if (sp.get('view') === 'research') return 'rankings';
    if (sp.get('role')) return 'roles';
    if (sp.get('industry')) return 'industries';
    return 'roles'; // the old Overview is part of Role Market now
  }
  if (p.startsWith('/human-jobs/roles') || p.startsWith('/human-jobs/compare')) return 'roles';
  if (p.startsWith('/human-jobs/capabilities')) return 'capabilities';
  if (p.startsWith('/human-jobs/discover')) return 'discover';
  if (p.startsWith('/human-jobs/future')) return 'future';
  if (p.startsWith('/human-jobs/industries')) return 'industries';
  if (p.startsWith('/human-jobs/methodology')) return 'methodology';
  return null;
}

export function HxShellNav() {
  const path = usePathname();
  const sp = useSearchParams();
  return <HxRailNav active={activeFor(path, new URLSearchParams(sp.toString()))} />;
}
