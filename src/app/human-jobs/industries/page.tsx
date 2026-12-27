import type { Metadata } from 'next';
import Link from 'next/link';
import { SuggestBox } from '@/components/human/SuggestBox.tsx';
import { IndustryCard } from '@/components/human/IndustryCard.tsx';
import { GROUP_COLOR, change, industries, liveCounts, outlook, remoteRoles } from '@/lib/roleMarket.ts';
import { budget, industryComparison } from '@/lib/human/store.ts';
import { Spark } from '@/components/Spark.tsx';
import { ROLES as CORE, lensFor } from '@/lib/roles.ts';

export const metadata: Metadata = {
  title: 'Industry outlook · Most in-demand remote jobs 2026–2027',
  description: 'Compare industries by human responsibility, interpersonal intensity, physical intervention, automation exposure and employment outlook, then explore their roles.',
  alternates: { canonical: '/human-jobs/industries' },
};
export const dynamic = 'force-dynamic';

const pct = (n: number) => `${n > 0 ? '+' : ''}${n}%`;
const COLS = [
  { k: 'acc', label: 'Human responsibility', hint: 'Average weight of accountability, judgment and consequence capabilities across roles (0–3).' },
  { k: 'inter', label: 'Interpersonal intensity', hint: 'Average weight of emotional, trust and communication capabilities (0–3).' },
  { k: 'phys', label: 'Physical intervention', hint: 'Average weight of hands-on, physical capabilities (0–3).' },
  { k: 'expo', label: 'High AI exposure', hint: 'Share of roles with high or very high exposure of their tasks to automation.' },
  { k: 'grow', label: 'Growing outlook', hint: 'Share of roles forecast to grow or specialise, minus share forecast to contract.' },
] as const;

export default async function IndustriesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const [live0, cmp0] = await Promise.all([budget('live counts', liveCounts(), 2500), budget('industry comparison', industryComparison(), 6000)]);
  const live = live0 ?? { seats: new Map<string, number>(), pros: new Map<string, number>() };
  const cmp = cmp0 ?? [];
  const all = industries(live);
  const q = sp.q?.trim().toLowerCase().slice(0, 60) ?? '';
  const group = sp.group && Object.keys(GROUP_COLOR).includes(sp.group) ? sp.group : '';
  const sort = sp.sort === 'growth' ? 'growth' : sp.sort === 'seats' ? 'seats' : 'roles';
  const by = (COLS.find((c) => c.k === sp.by)?.k ?? 'acc') as (typeof COLS)[number]['k'];
  const groups = [...new Set(cmp.map((i) => i.grp))];
  const rows = cmp
    .filter((r) => !group || r.grp === group)
    .map((r) => ({ ...r, expo: r.high_expo / r.n, grow: (r.growing - r.shrinking) / r.n }))
    .sort((a, b) => (b[by] as number) - (a[by] as number) || a.industry.localeCompare(b.industry));
  const cards = all
    .filter((i) => (!group || i.group === group) && (!q || i.name.toLowerCase().includes(q) || i.roles.some((r) => r.title.toLowerCase().includes(q))))
    .sort((a, b) => (sort === 'growth' ? change(b.series) - change(a.series) : sort === 'seats' ? b.openSeats - a.openSeats || b.roles.length - a.roles.length : b.roles.length - a.roles.length));
  const hot = [...remoteRoles()].sort((a, b) => change(outlook(b)) - change(outlook(a))).slice(0, 8);
  const href = (o: Record<string, string>) => {
    const p = new URLSearchParams({ ...(q ? { q } : {}), ...(group ? { group } : {}), ...(sort !== 'roles' ? { sort } : {}), ...(by !== 'acc' ? { by } : {}), ...o });
    for (const [k, v] of [...p.entries()]) if (!v) p.delete(k);
    return `/human-jobs/industries${p.toString() ? `?${p}` : ''}`;
  };
  const bar = (v: number, max: number, color: string) => (
    <span className="ha-bar" style={{ ['--fc' as string]: color }}>
      <i style={{ width: `${Math.max(0, Math.min(1, v / max)) * 100}%` }} />
    </span>
  );
  return (
    <>
      <div className="ha">
        <header>
          <p className="ha-eyebrow">Explore by industry</p>
          <h1 className="ha-h2" style={{ fontSize: 'clamp(1.6rem, 3vw, 2.1rem)' }}>
            Industry outlook
          </h1>
          <p className="ha-lead" style={{ fontSize: '0.98rem' }}>
            Compare {cmp.length} industries by the kind of human involvement their roles need, how exposed their tasks are to automation, and their employment outlook.
          </p>
        </header>

        <section className="rm-hot" aria-label="Fastest growing roles">
          <h2>Fastest-growing remote roles</h2>
          <div className="rm-hot-row">
            {hot.map((r) => {
              const s = outlook(r);
              return (
                <Link key={r.id} href={`/human-jobs?role=${r.id}`} className="rm-hot-card" style={{ ['--c' as string]: CORE[lensFor(r.title)].color }}>
                  <span className="rm-hot-t">{r.title}</span>
                  <Spark values={s} width={110} height={34} color={CORE[lensFor(r.title)].color} />
                  <b className="up">{pct(change(s))}</b>
                </Link>
              );
            })}
          </div>
        </section>

        <nav className="rm-groups" aria-label="Sectors">
          <Link className="chip" aria-current={!group ? 'page' : undefined} href={href({ group: '' })}>
            All sectors
          </Link>
          {groups.map((g) => (
            <Link key={g} className="chip" aria-current={group === g ? 'page' : undefined} href={href({ group: g })}>
              <i className="rm-dot" style={{ background: GROUP_COLOR[g] }} />
              {g}
            </Link>
          ))}
        </nav>

        <section>
          <div className="ha-sec-head">
            <div>
              <h2 className="ha-h2">Industry comparison</h2>
              <p>Sort by any column. Values summarise the capability mappings of every researched role in the industry, including on-site roles. They are indices, not measured scores.</p>
            </div>
          </div>
          <div className="ha-scroll" style={{ maxHeight: 520, overflowY: 'auto' }}>
            <table className="ha-matrix">
              <thead>
                <tr>
                  <th>Industry</th>
                  <th>Roles</th>
                  {COLS.map((c) => (
                    <th key={c.k} title={c.hint}>
                      <Link href={href({ by: c.k })} aria-current={by === c.k ? 'true' : undefined} style={by === c.k ? { textDecoration: 'underline', textUnderlineOffset: 3 } : undefined}>
                        {c.label}
                        {by === c.k ? ' ↓' : ''}
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const color = GROUP_COLOR[r.grp] ?? '#495057';
                  return (
                    <tr key={r.industry_slug}>
                      <td>
                        <Link href={`/human-jobs?industry=${r.industry_slug}`} style={{ fontWeight: 500 }}>
                          {r.industry}
                        </Link>
                        <div className="ha-muted" style={{ fontSize: '0.74rem' }}>{r.grp}</div>
                      </td>
                      <td>{r.n}</td>
                      <td title={r.acc.toFixed(1)}>{bar(r.acc, 3, '#1F9D63')}</td>
                      <td title={r.inter.toFixed(1)}>{bar(r.inter, 3, '#D6336C')}</td>
                      <td title={r.phys.toFixed(1)}>{bar(r.phys, 3, '#C2255C')}</td>
                      <td>{Math.round(r.expo * 100)}%</td>
                      <td className={r.grow > 0 ? 'up' : r.grow < 0 ? 'down' : ''}>{r.grow > 0 ? '+' : ''}{Math.round(r.grow * 100)}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="ha-muted" style={{ marginTop: 8 }}>
            Interpersonal and physical figures go from 0 (not part of the roles’ core) to 3 (central). Use them to compare industries, not as a measure of any single job. <Link className="ha-link" href="/human-jobs/methodology#industry">How these are calculated</Link>
          </p>
        </section>

        <section>
          <div className="ha-sec-head">
            <div>
              <h2 className="ha-h2">Remote roles by industry</h2>
              <p>Pick an industry to see its roles, how each is changing, and the human capabilities that matter most.</p>
            </div>
          </div>
          <form className="rm-bar" action="/human-jobs/industries" method="get" role="search">
            <SuggestBox name="q" defaultValue={q} kinds={['industry', 'role']} per={6} placeholder="Search industries or roles" ariaLabel="Search industries" className="rm-search-sg" />
            {group ? <input type="hidden" name="group" value={group} /> : null}
            <label className="rm-sort">
              <span>Sort</span>
              <select name="sort" defaultValue={sort}>
                <option value="roles">Most roles</option>
                <option value="growth">Fastest growing</option>
                <option value="seats">Most open seats</option>
              </select>
            </label>
            <button className="btn btn-sm" type="submit">
              Apply
            </button>
          </form>
          <div className="rm-grid" style={{ marginTop: 14 }}>
            {cards.map((i) => (
              <IndustryCard key={i.slug} i={i} />
            ))}
          </div>
          {!cards.length ? <div className="empty">No industry matches.</div> : null}
        </section>
      </div>
    </>
  );
}
