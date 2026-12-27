// Sub-navigation for the Human Advantage Explorer. One row, scrolls sideways on phones.
import Link from 'next/link';
import { HxIcon } from './HxIcon.tsx';

export const HX_NAV = [
  { key: 'roles', href: '/human-jobs/roles', label: 'Role Market', icon: 'layers' },
  { key: 'capabilities', href: '/human-jobs/capabilities', label: 'Explore Capabilities', icon: 'heart' },
  { key: 'discover', href: '/human-jobs/discover', label: 'Discover Your Fit', icon: 'user' },
  { key: 'future', href: '/human-jobs/future', label: 'Future Jobs', icon: 'telescope' },
  { key: 'industries', href: '/human-jobs/industries', label: 'Industry Outlook', icon: 'barChart' },
  { key: 'rankings', href: '/human-jobs?view=research', label: 'Rankings', icon: 'trophy' },
  { key: 'methodology', href: '/human-jobs/methodology', label: 'Methodology', icon: 'book' },
] as const;
export type HxNavKey = (typeof HX_NAV)[number]['key'];

export function HxNav({ active }: { active: HxNavKey }) {
  return (
    <nav className="ha-nav" aria-label="Human Advantage Explorer">
      <div className="wrap ha-nav-in">
        {HX_NAV.map((n) => (
          <Link key={n.key} href={n.href} className="ha-nav-a" aria-current={n.key === active ? 'page' : undefined}>
            <HxIcon name={n.icon} size={16} />
            {n.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

/** The same sections as a vertical list, for the right-hand rail. */
export function HxRailNav({ active }: { active: HxNavKey | null }) {
  return (
    <nav className="mk-nav" aria-label="Human Advantage Explorer">
      {HX_NAV.map((n) => (
        <Link key={n.key} href={n.href} className="mk-nav-a" aria-current={n.key === active ? 'page' : undefined}>
          <span className="mk-nav-i">
            <HxIcon name={n.icon} size={15} />
          </span>
          {n.label}
        </Link>
      ))}
    </nav>
  );
}
