// One industry in the role market: roles, growth outlook, and live seats and professionals.
import Link from 'next/link';
import { GROUP_COLOR, change, type IndustryCard as Ind } from '@/lib/roleMarket.ts';
import { ROLES as CORE, lensFor } from '@/lib/roles.ts';
import { Spark } from '@/components/Spark.tsx';

const pct = (n: number) => `${n > 0 ? '+' : ''}${n}%`;

export function IndustryCard({ i }: { i: Ind }) {
  const c = GROUP_COLOR[i.group] ?? '#3b5bdb';
  const ch = change(i.series);
  return (
    <Link href={`/human-jobs?industry=${i.slug}`} className="rm-card">
      <div className="rm-card-top">
        <span className="rm-logo" style={{ background: `color-mix(in srgb, ${c} 12%, #fff)`, color: c }}>
          {i.name[0]}
        </span>
        <span className="rm-card-id">
          <b>{i.name}</b>
          <span className="rm-roles-row">
            <em style={{ color: c }}>{i.group}</em>
            {i.roles.slice(0, 2).map((r) => (
              <span key={r.id} className="rm-mini-chip">
                <i style={{ background: CORE[lensFor(r.title)].color }} />
                {r.title}
              </span>
            ))}
            {i.roles.length > 2 ? <span className="rm-more">+{i.roles.length - 2}</span> : null}
          </span>
        </span>
      </div>
      <div className="rm-card-mid">
        <div>
          <span className="rm-k">Remote roles</span>
          <span className="rm-big">
            <b>{i.roles.length}</b>
            <em className={i.expanding ? 'up' : 'flat'}>{i.expanding ? `↑ ${i.expanding} growing` : 'stable'}</em>
          </span>
        </div>
        <span className="rm-spark">
          <Spark values={i.series} color={c} />
          <i>
            2026–30 <b className={ch > 0 ? 'up' : ch < 0 ? 'down' : ''}>{pct(ch)}</b>
          </i>
        </span>
      </div>
      <div className="rm-card-foot">
        <span>{i.openSeats ? `${i.openSeats} open seat${i.openSeats === 1 ? '' : 's'}` : 'No open seats yet'}</span>
        <span>{i.pros ? `${i.pros} professional${i.pros === 1 ? '' : 's'}` : 'Be the first professional'}</span>
      </div>
    </Link>
  );
}

