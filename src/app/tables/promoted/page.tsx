import type { Metadata } from 'next';
import Link from 'next/link';
import { promotedVacancies } from '@/lib/workspace.ts';
import { money } from '@/lib/roles.ts';
import { seatColor } from '@/components/MiniTable.tsx';
import { IArrowUpRight } from '@/components/Icons.tsx';

export const metadata: Metadata = { title: 'Promoted vacancies' };
export const dynamic = 'force-dynamic';

/** Open roles that clients promoted (by hand or with the bottle): the seats they want filled first. */
export default async function PromotedPage() {
  const list = await promotedVacancies(60);
  return (
    <div className="wrap section">
      <p className="db-kicker">Find work</p>
      <h1 className="h2">Promoted vacancies</h1>
      <p className="muted" style={{ marginTop: 6, maxWidth: 620 }}>
        Roles clients want filled first. Each one is a seat on a funded project; applying uses 1 Connect.
      </p>
      {list.length ? (
        <ul className="pv-grid">
          {list.map((v) => (
            <li key={v.seatId} className="pv" style={{ ['--c' as string]: seatColor({ name: v.role }) }}>
              <span className="pv-flag">
                <IArrowUpRight size={14} /> Promoted
              </span>
              <b className="pv-role">{v.role}</b>
              <Link className="pv-proj" href={`/p/${v.slug}`}>
                {v.product}
              </Link>
              <span className="pv-pay">{v.hourlyCents ? `${money(v.hourlyCents)}/h · cap ${money(v.cents)}` : `${money(v.cents)} fixed`}</span>
              <Link className="btn btn-ink btn-sm" href={`/p/${v.slug}/apply?seat=${v.seatId}`} target="_blank" rel="noopener">
                Apply
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="pf-empty" style={{ marginTop: 24 }}>
          <b>No promoted vacancies right now</b>
          <Link className="btn btn-ink btn-sm" href="/tables">
            Browse all projects
          </Link>
        </div>
      )}
    </div>
  );
}
