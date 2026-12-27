import type { Metadata } from 'next';
import Link from 'next/link';
import { HxSlow } from '@/components/human/HxSlow.tsx';
import { HxIcon } from '@/components/human/HxIcon.tsx';
import { ComparePicker } from '@/components/human/ComparePicker.tsx';
import { budget, hxIndex, roleBrief, roleCaps, searchRoles } from '@/lib/human/store.ts';
import { list } from '@/lib/human/params.ts';
import { IMPORTANCE, type Importance } from '@/lib/human/families.ts';
import { OUTLOOK_LABEL } from '@/lib/human/mapping.ts';

export const metadata: Metadata = { title: 'Compare roles and capabilities', alternates: { canonical: '/human-jobs/compare' } };
export const dynamic = 'force-dynamic';

const RANK: Record<Importance, number> = { essential: 3, valuable: 2, complementary: 1 };

export default async function ComparePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const idx = await budget('compare', hxIndex());
  if (!idx) return <HxSlow active="roles" href="/human-jobs/compare" />;
  const ids = list(sp.roles, 4).map(Number).filter((n) => Number.isInteger(n) && n > 0);
  const capIds = list(sp.caps, 8).filter((c) => idx.caps.get(c)?.status === 'published');
  const loaded = await budget('compare roles', Promise.all(ids.map(async (id) => ({ brief: await roleBrief(id), caps: await roleCaps(id) }))));
  if (!loaded) return <HxSlow active="roles" href={`/human-jobs/compare?roles=${ids.join(',')}`} />;
  const roles = loaded.filter((r) => r.brief && r.brief.status === 'published');

  // capability → importance per role
  const matrix = new Map<string, (Importance | null)[]>();
  roles.forEach((r, i) => {
    for (const c of r.caps) {
      const row = matrix.get(c.capability_id) ?? roles.map(() => null);
      row[i] = c.importance;
      matrix.set(c.capability_id, row);
    }
  });
  const rows = [...matrix.entries()]
    .map(([id, imps]) => ({ id, name: idx.caps.get(id)!.name, imps, shared: imps.filter(Boolean).length, w: imps.reduce((a, x) => a + (x ? RANK[x] : 0), 0) }))
    .sort((a, b) => b.shared - a.shared || b.w - a.w || a.name.localeCompare(b.name));
  const shared = rows.filter((r) => r.shared === roles.length && roles.length > 1);
  const [a, b] = roles;
  const transfer = a && b ? rows.filter((r) => r.imps[0] && r.imps[1]) : [];
  const gap = a && b ? rows.filter((r) => !r.imps[0] && r.imps[1] && r.imps[1] !== 'complementary') : [];
  const less = a && b ? rows.filter((r) => r.imps[0] && !r.imps[1] && r.imps[0] !== 'complementary') : [];

  // capability comparison: roles needing each, and all together
  const capCmp = capIds.length >= 2 ? await Promise.all(capIds.map(async (c) => ({ id: c, cap: idx.caps.get(c)!, n: (await searchRoles({ caps: [c], size: 6 })).total }))) : [];
  const together = capIds.length >= 2 ? await searchRoles({ caps: capIds, size: 8 }) : null;
  const anyOf = capIds.length >= 2 ? await searchRoles({ caps: capIds, capMode: 'any', size: 6 }) : null;

  return (
    <>
      <div className="ha">
        <header>
          <p className="ha-eyebrow">Capability overlap</p>
          <h1 className="ha-h2" style={{ fontSize: 'clamp(1.6rem, 3vw, 2.1rem)' }}>
            {capCmp.length ? 'Compare capabilities' : 'Compare roles by human capability'}
          </h1>
          <p className="ha-lead" style={{ fontSize: '0.98rem' }}>
            {capCmp.length ? 'How these capabilities differ, and which roles need them together.' : 'Shared capabilities show what transfers between professions; gaps show what to build for a move.'}
          </p>
        </header>

        {capCmp.length ? (
          <>
            <div className="ha-scroll">
              <table className="ha-matrix">
                <thead>
                  <tr>
                    <th>Capability</th>
                    <th>Family</th>
                    <th>Why people stay involved</th>
                    <th>Roles</th>
                  </tr>
                </thead>
                <tbody>
                  {capCmp.map((c) => {
                    const f = idx.families.find((x) => x.id === c.cap.family_id)!;
                    return (
                      <tr key={c.id}>
                        <td>
                          <Link className="ha-link" href={`/human-jobs/capabilities/${c.id}`}>
                            {c.cap.name}
                          </Link>
                        </td>
                        <td>{f.name}</td>
                        <td>{c.cap.basis.replace(/^\w/, (x) => x.toUpperCase())}</td>
                        <td>{c.n}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="ha-two">
              <section className="ha-box">
                <h3 className="ha-h3">Roles that need all {capIds.length} together · {together!.total}</h3>
                {together!.items.length ? (
                  <ul className="ha-mini-roles">
                    {together!.items.map((r) => (
                      <li key={r.id}>
                        <Link href={`/human-jobs?role=${r.id}`}>
                          <b>{r.title}</b>
                          <span>{r.industry}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="ha-muted">No role needs every one of these. That combination may point to a specialised or future role.</p>
                )}
              </section>
              <section className="ha-box">
                <h3 className="ha-h3">Roles that need any of them · {anyOf!.total}</h3>
                <ul className="ha-mini-roles">
                  {anyOf!.items.map((r) => (
                    <li key={r.id}>
                      <Link href={`/human-jobs?role=${r.id}`}>
                        <b>{r.title}</b>
                        <span>{r.industry}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link className="ha-link" href={`/human-jobs/roles?c=${capIds.join(',')}&mode=any`}>
                  See all in the role market
                </Link>
              </section>
            </div>
          </>
        ) : null}

        {!capCmp.length ? (
          <>
            <ComparePicker ids={roles.map((r) => r.brief!.id)} />
            {!roles.length ? <div className="ha-empty">Add two to four roles to compare their human capabilities. You can also tick “Compare” on any role in the <Link className="ha-link" href="/human-jobs/roles">role market</Link>.</div> : null}
            {roles.length ? (
              <div className="ha-scroll">
                <table className="ha-matrix">
                  <thead>
                    <tr>
                      <th>Capability</th>
                      {roles.map((r, i) => (
                        <th key={r.brief!.id} className="c">
                          <Link href={`/human-jobs?role=${r.brief!.id}`}>{r.brief!.title}</Link>
                          <div className="ha-muted" style={{ fontWeight: 400, fontSize: '0.74rem' }}>
                            {r.brief!.industry} · {OUTLOOK_LABEL[r.brief!.outlook]}
                          </div>
                          <Link className="ha-muted" style={{ fontSize: '0.72rem' }} href={`/human-jobs/compare?roles=${roles.filter((_, j) => j !== i).map((x) => x.brief!.id).join(',')}`}>
                            Remove
                          </Link>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <Link href={`/human-jobs/capabilities/${r.id}`}>{r.name}</Link>
                        </td>
                        {r.imps.map((imp, i) => (
                          <td key={i} className="c" title={imp ? IMPORTANCE[imp].label : 'Not needed'}>
                            {imp ? <span className={`ha-dot ${imp}`} aria-label={IMPORTANCE[imp].label} /> : <span aria-label="Not needed">·</span>}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
            {roles.length ? (
              <p className="ha-muted" style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                <span><span className="ha-dot essential" /> Essential</span>
                <span><span className="ha-dot valuable" /> Highly valuable</span>
                <span><span className="ha-dot complementary" /> Complementary</span>
                {roles.length > 1 ? <span>· {shared.length} capabilit{shared.length === 1 ? 'y is' : 'ies are'} shared by all</span> : null}
              </p>
            ) : null}
            {a && b ? (
              <section>
                <h2 className="ha-h2" style={{ marginBottom: 10 }}>
                  <HxIcon name="route" /> Career transition: {a.brief!.title} → {b.brief!.title}
                </h2>
                <div className="ha-transit">
                  <div>
                    <h3 className="ha-h3">Less central after the move</h3>
                    <div className="ha-taglist" style={{ marginTop: 8 }}>
                      {less.slice(0, 8).map((r) => <span key={r.id} className="ha-pill">{r.name}</span>)}
                      {!less.length ? <span className="ha-muted">Nothing major.</span> : null}
                    </div>
                  </div>
                  <div className="mid">
                    <h3 className="ha-h3">Transferable capabilities · {transfer.length}</h3>
                    <div className="ha-taglist" style={{ marginTop: 8 }}>
                      {transfer.map((r) => <span key={r.id} className="ha-pill ember">{r.name}</span>)}
                      {!transfer.length ? <span className="ha-muted">No direct overlap: this would be a larger change.</span> : null}
                    </div>
                  </div>
                  <div>
                    <h3 className="ha-h3">To develop for {b.brief!.title}</h3>
                    <div className="ha-taglist" style={{ marginTop: 8 }}>
                      {gap.slice(0, 8).map((r) => (
                        <Link key={r.id} href={`/human-jobs/capabilities/${r.id}`} className="ha-tag">
                          {r.name}
                        </Link>
                      ))}
                      {!gap.length ? <span className="ha-muted">You already have the core.</span> : null}
                    </div>
                  </div>
                </div>
                <p className="ha-muted" style={{ marginTop: 8 }}>
                  Based on capability mappings only. A real move also depends on qualifications, licences and experience listed on each role page.
                </p>
              </section>
            ) : null}
          </>
        ) : null}
      </div>
    </>
  );
}
