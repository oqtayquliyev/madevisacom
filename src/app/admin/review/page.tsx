import type { Metadata } from 'next';
import Link from 'next/link';
import { requireAdmin } from '@/lib/session.ts';
import { pendingReviews } from '@/lib/review.ts';
import { env } from '@/lib/env.ts';
import { ReviewButtons } from '@/components/ReviewButtons.tsx';

export const metadata: Metadata = { title: 'Review queue' };
export const dynamic = 'force-dynamic';

export default async function ReviewQueue() {
  await requireAdmin();
  const items = await pendingReviews();
  return (
    <div className="stack" style={{ ['--gap' as string]: '14px' }}>
      <h1 className="h2">Review queue</h1>
      <p className="small muted">
        New projects and new professional profiles wait here before they are public.{' '}
        {env().reviewRequired ? 'Review is on (REVIEW_REQUIRED).' : 'Review is OFF (REVIEW_REQUIRED=false): new items go live straight away.'} Reject anything that asks for payment or contact outside MadeVisa, misleads, or breaks the rules. The person sees your note.
      </p>
      {items.length === 0 ? <p className="notice notice-ok small">Nothing waiting.</p> : null}
      <ul className="stack" style={{ ['--gap' as string]: '10px', listStyle: 'none', padding: 0 }}>
        {items.map((it) => (
          <li key={`${it.kind}-${it.id}`} className="card stack" style={{ ['--gap' as string]: '8px' }}>
            <div className="row spread row-wrap">
              <span className="pill">{it.kind === 'table' ? 'Project' : 'Professional'}</span>
              <span className="tiny muted">{it.at.slice(0, 16).replace('T', ' ')} UTC</span>
            </div>
            <Link className="strong" href={it.href} target="_blank">
              {it.title}
            </Link>
            <p className="small muted" style={{ margin: 0 }}>
              {it.sub}
            </p>
            {it.kind === 'table' ? <p className="tiny muted" style={{ margin: 0 }}>Client: {it.owner}</p> : null}
            <ReviewButtons kind={it.kind} id={it.id} />
          </li>
        ))}
      </ul>
    </div>
  );
}
