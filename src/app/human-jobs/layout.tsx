// One frame for every Human Advantage page: content on the left, the section menu on the right (always there),
// and under the menu whatever filters the current page has (the @rail slot; most pages have none).
import { Suspense } from 'react';
import { HxRailNav } from '@/components/human/HxNav.tsx';
import { HxShellNav } from '@/components/human/HxShellNav.tsx';

export default function HumanJobsLayout({ children, rail }: { children: React.ReactNode; rail: React.ReactNode }) {
  return (
    <div className="wrap mk hx-shell">
      <div className="mk-main">{children}</div>
      <aside className="mk-rail" aria-label="Human Advantage menu and filters">
        <Suspense fallback={<HxRailNav active={null} />}>
          <HxShellNav />
        </Suspense>
        {rail}
      </aside>
    </div>
  );
}
