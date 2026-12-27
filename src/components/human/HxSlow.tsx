// Shown instead of hanging when the database does not answer within the page's time budget. The section layout
// keeps the menu on the right; this fills the content area and retries by itself a few times.
import Link from 'next/link';
import type { HxNavKey } from './HxNav.tsx';
import { HxIcon } from './HxIcon.tsx';
import { AutoRetry } from './AutoRetry.tsx';

export function HxSlow({ href }: { active?: HxNavKey; href: string; rail?: boolean }) {
  return (
    <div className="ha-empty" role="status" style={{ display: 'grid', gap: 12, justifyItems: 'center', padding: 40 }}>
      <HxIcon name="clock" size={28} />
      <b style={{ color: 'var(--ink)' }}>Still loading…</b>
      <AutoRetry />
      <span style={{ display: 'flex', gap: 8 }}>
        <a className="btn btn-ink btn-sm" href={href}>
          Try again
        </a>
        <Link className="btn btn-sm" href="/human-jobs">
          Overview
        </Link>
      </span>
    </div>
  );
}
