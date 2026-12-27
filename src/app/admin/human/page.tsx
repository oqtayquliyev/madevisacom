import Link from 'next/link';
import { ActionForm, SubmitButton } from '@/components/FormKit.tsx';
import { adminCounts, allSources, ensureHuman, hxIndex, listFutures, roleBrief, roleCaps, searchRoles } from '@/lib/human/store.ts';
import { BASIS, IMPORTANCE } from '@/lib/human/families.ts';
import { CLASS_LABEL } from '@/lib/human/mapping.ts';
import { FUTURE_CLASS, HORIZONS } from '@/lib/human/futureSeed.ts';
import { FUTURE_FIELDS } from '@/lib/human/admin.ts';
import { getDb } from '@/lib/db.ts';
import {
  deleteRoleCapAction,
  reseedAction,
  saveCapabilityAction,
  saveFamilyAction,
  saveFutureAction,
  saveRoleCapAction,
  saveRoleMetaAction,
  saveSourceAction,
} from '@/app/actions/human.ts';

export const dynamic = 'force-dynamic';

const TABS = [
  ['overview', 'Overview'],
  ['caps', 'Capabilities'],
  ['roles', 'Roles and mappings'],
  ['futures', 'Future professions'],
  ['sources', 'Evidence sources'],
] as const;
const FIELD_LABEL: Record<string, string> = {
  why: 'Why the role could emerge', problem: 'New economic problem creating demand', hirers: 'Who would hire', work: 'What the professional would do', aiDoes: 'What AI and automation would perform',
  humanOwns: 'Human responsibilities that remain', whyPay: 'Why the organisation would pay', skills: 'Required skills', entry: 'Career entry path', evidence: 'Evidence supporting the prediction',
  uncertainties: 'Major uncertainties', alternative: 'Alternative outcome if demand never materialises',
};

function Field({ label, name, value, rows, hint }: { label: string; name: string; value?: string; rows?: number; hint?: string }) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      {rows ? <textarea className="textarea" name={name} defaultValue={value ?? ''} rows={rows} /> : <input className="input" name={name} defaultValue={value ?? ''} />}
      {hint ? <span className="tiny muted">{hint}</span> : null}
    </label>
  );
}
function Select({ label, name, value, opts }: { label: string; name: string; value?: string; opts: [string, string][] }) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      <select className="input" name={name} defaultValue={value}>
        {opts.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}
const STATUS: [string, string][] = [
  ['published', 'Published'],
  ['draft', 'Draft (hidden)'],
  ['archived', 'Archived'],
];

export default async function AdminHuman({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  await ensureHuman();
  const tab = sp.tab ?? 'overview';
  const idx = await hxIndex();
  const fams: [string, string][] = idx.families.map((f) => [f.id, f.name]);
  const top = ['cap'].includes(tab) ? 'caps' : ['role'].includes(tab) ? 'roles' : ['future'].includes(tab) ? 'futures' : tab;
  return (
    <div className="stack" style={{ ['--gap' as string]: '22px' }}>
      <div className="row spread row-wrap">
        <h1 className="h2">Human Advantage data</h1>
        <Link className="link small" href="/human-jobs">
          Open the explorer
        </Link>
      </div>
      <nav className="tabs" aria-label="Human Advantage admin">
        {TABS.map(([k, l]) => (
          <Link key={k} className="tab" href={`/admin/human?tab=${k}`} aria-current={top === k ? 'page' : undefined}>
            {l}
          </Link>
        ))}
      </nav>
      {sp.created ? <p className="notice notice-ok">Created.</p> : null}
      {tab === 'overview' ? <Overview fams={idx.families} /> : null}
      {tab === 'caps' ? <Caps q={sp.q ?? ''} status={sp.status ?? ''} family={sp.family ?? ''} fams={fams} /> : null}
      {tab === 'cap' && sp.id ? <CapEdit id={sp.id} fams={fams} /> : null}
      {tab === 'roles' ? <Roles q={sp.q ?? ''} page={Number(sp.page) || 1} /> : null}
      {tab === 'role' && sp.id ? <RoleEdit id={Number(sp.id)} /> : null}
      {tab === 'futures' ? <Futures /> : null}
      {tab === 'future' ? <FutureEdit id={sp.id} /> : null}
      {tab === 'sources' ? <Sources /> : null}
    </div>
  );
}

async function Overview({ fams }: { fams: Awaited<ReturnType<typeof hxIndex>>['families'] }) {
  const c = await adminCounts();
  return (
    <>
      <div className="grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 10 }}>
        {[
          ['Capabilities', c.capabilities],
          ['Unpublished', c.drafts],
          ['Not linked to a role', c.unmapped],
          ['Roles', c.roles],
          ['Role ↔ capability links', c.links],
          ['Curated by editors', c.curated],
          ['Future professions', c.futures],
          ['Sources', c.sources],
        ].map(([k, v]) => (
          <div key={String(k)} className="card card-tight">
            <p className="tiny muted">{k}</p>
            <p className="h3">{Number(v).toLocaleString('en-US')}</p>
          </div>
        ))}
      </div>
      <ActionForm action={reseedAction} className="card stack">
        <h2 className="h3">Refresh from the research files</h2>
        <p className="small muted">Re-reads the role research and seed taxonomy. Records edited here (capabilities, curated mappings, role status, future professions, sources) are kept.</p>
        <div>
          <SubmitButton className="btn" pendingText="Refreshing…">
            Refresh research data
          </SubmitButton>
        </div>
      </ActionForm>
      <section className="stack">
        <h2 className="h3">Capability families</h2>
        {fams.map((f) => (
          <details key={f.id} className="card">
            <summary className="strong" style={{ cursor: 'pointer' }}>
              {f.name} · {f.count} capabilities
            </summary>
            <ActionForm action={saveFamilyAction} className="stack" >
              <input type="hidden" name="id" value={f.id} />
              <Field label="Name" name="name" value={f.name} />
              <Field label="Colour (hex)" name="color" value={f.color} />
              <Field label="Summary" name="summary" value={f.summary} rows={2} />
              <Field label="Why it creates human value" name="why" value={f.why} rows={3} />
              <Field label="Where AI can assist" name="ai" value={f.ai_assist} rows={2} />
              <Field label="Where human involvement remains important" name="human" value={f.human_remains} rows={2} />
              <div>
                <SubmitButton className="btn btn-ink btn-sm">Save family</SubmitButton>
              </div>
            </ActionForm>
          </details>
        ))}
      </section>
    </>
  );
}

function CapForm({ c, fams }: { c?: { id: string; name: string; family_id: string; basis: string; definition: string; why_value: string; ai_assist: string; human_remains: string; industries: string; status: string }; fams: [string, string][] }) {
  return (
    <ActionForm action={saveCapabilityAction} className="card stack">
      <h2 className="h3">{c ? `Edit ${c.name}` : 'New capability'}</h2>
      {c ? <input type="hidden" name="id" value={c.id} /> : null}
      <Field label="Name" name="name" value={c?.name} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
        <Select label="Family" name="family" value={c?.family_id} opts={fams} />
        <Select label="Why people stay involved" name="basis" value={c?.basis} opts={Object.entries(BASIS).map(([k, b]) => [k, b.label])} />
        <Select label="Publication status" name="status" value={c?.status ?? 'published'} opts={STATUS} />
      </div>
      <Field label="Definition" name="definition" value={c?.definition} rows={2} />
      <Field label="Why it creates human value (optional; the family text is used when empty)" name="why" value={c?.why_value} rows={2} />
      <Field label="Where AI can assist (optional)" name="ai" value={c?.ai_assist} rows={2} />
      <Field label="Where human involvement remains important (optional)" name="human" value={c?.human_remains} rows={2} />
      <Field label="Industry-specific to (one per line, role-market industry names; empty = cross-industry)" name="industries" value={c?.industries} rows={2} />
      <div>
        <SubmitButton className="btn btn-ink">Save capability</SubmitButton>
      </div>
    </ActionForm>
  );
}

async function Caps({ q, status, family, fams }: { q: string; status: string; family: string; fams: [string, string][] }) {
  const db = await getDb();
  const where = ['1 = 1'];
  const params: unknown[] = [];
  if (q) {
    where.push('(search LIKE ? OR id LIKE ?)');
    params.push(`%${q.toLowerCase()}%`, `%${q.toLowerCase()}%`);
  }
  if (status) {
    where.push('status = ?');
    params.push(status);
  }
  if (family) {
    where.push('family_id = ?');
    params.push(family);
  }
  const rows = await db.all<{ id: string; name: string; family_id: string; status: string; origin: string; n: number }>(
    `SELECT c.id, c.name, c.family_id, c.status, c.origin, (SELECT COUNT(*) FROM hx_role_caps rc WHERE rc.capability_id = c.id) AS n FROM hx_capabilities c WHERE ${where.join(' AND ')} ORDER BY c.num LIMIT 200`,
    params,
  );
  return (
    <>
      <form className="row row-wrap" style={{ ['--gap' as string]: '8px' }} action="/admin/human" method="get">
        <input type="hidden" name="tab" value="caps" />
        <input className="input" name="q" defaultValue={q} placeholder="Search name, definition or id" style={{ maxWidth: 280 }} />
        <select className="input" name="family" defaultValue={family} style={{ maxWidth: 240 }}>
          <option value="">All families</option>
          {fams.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <select className="input" name="status" defaultValue={status} style={{ maxWidth: 160 }}>
          <option value="">Any status</option>
          {STATUS.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <button className="btn btn-sm" type="submit">
          Filter
        </button>
      </form>
      <p className="small muted">{rows.length === 200 ? 'First 200 results' : `${rows.length} capabilities`}</p>
      <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
        <table className="ha-matrix">
          <thead>
            <tr>
              <th>Capability</th>
              <th>Id</th>
              <th>Family</th>
              <th>Roles</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link className="link" href={`/admin/human?tab=cap&id=${r.id}`}>
                    {r.name}
                  </Link>
                  {r.origin === 'admin' ? <span className="tiny muted"> · edited</span> : null}
                </td>
                <td className="tiny muted">{r.id}</td>
                <td className="small">{fams.find((f) => f[0] === r.family_id)?.[1]}</td>
                <td>{Number(r.n)}</td>
                <td className="small">{r.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <CapForm fams={fams} />
    </>
  );
}

async function CapEdit({ id, fams }: { id: string; fams: [string, string][] }) {
  const db = await getDb();
  const c = await db.get<{ id: string; name: string; family_id: string; basis: string; definition: string; why_value: string; ai_assist: string; human_remains: string; industries: string; status: string }>(
    'SELECT id, name, family_id, basis, definition, why_value, ai_assist, human_remains, industries, status FROM hx_capabilities WHERE id = ?',
    [id],
  );
  if (!c) return <p className="notice notice-bad">Capability not found.</p>;
  return (
    <>
      <p className="small">
        <Link className="link" href="/admin/human?tab=caps">
          ← All capabilities
        </Link>{' '}
        · <Link className="link" href={`/human-jobs/capabilities/${id}`}>Public page</Link> · <Link className="link" href={`/human-jobs/roles?c=${id}`}>Roles that need it</Link>
      </p>
      <CapForm c={c} fams={fams} />
    </>
  );
}

async function Roles({ q, page }: { q: string; page: number }) {
  const r = await searchRoles({ q, page, size: 40, sort: 'title' });
  const db = await getDb();
  const hidden = await db.all<{ id: number; title: string; status: string }>("SELECT id, title, status FROM hx_roles WHERE status <> 'published' ORDER BY title");
  return (
    <>
      <form className="row" style={{ ['--gap' as string]: '8px' }} action="/admin/human" method="get">
        <input type="hidden" name="tab" value="roles" />
        <input className="input" name="q" defaultValue={q} placeholder="Search roles" style={{ maxWidth: 320 }} />
        <button className="btn btn-sm" type="submit">
          Search
        </button>
      </form>
      <p className="small muted">
        {r.total} published roles · page {r.page}
      </p>
      <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
        <table className="ha-matrix">
          <tbody>
            {r.items.map((x) => (
              <tr key={x.id}>
                <td>
                  <Link className="link" href={`/admin/human?tab=role&id=${x.id}`}>
                    {x.title}
                  </Link>
                </td>
                <td className="small">{x.industry}</td>
                <td className="small">{CLASS_LABEL[x.classification]}</td>
                <td className="small">{x.caps.length} capabilities</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="row" style={{ ['--gap' as string]: '8px' }}>
        {r.page > 1 ? (
          <Link className="btn btn-sm" href={`/admin/human?tab=roles&q=${encodeURIComponent(q)}&page=${r.page - 1}`}>
            Previous
          </Link>
        ) : null}
        {r.page * r.size < r.total ? (
          <Link className="btn btn-sm" href={`/admin/human?tab=roles&q=${encodeURIComponent(q)}&page=${r.page + 1}`}>
            Next
          </Link>
        ) : null}
      </div>
      {hidden.length ? (
        <section className="card stack">
          <h2 className="h3">Unpublished roles</h2>
          {hidden.map((h) => (
            <Link key={h.id} className="link small" href={`/admin/human?tab=role&id=${h.id}`}>
              {h.title} ({h.status})
            </Link>
          ))}
        </section>
      ) : null}
    </>
  );
}

async function RoleEdit({ id }: { id: number }) {
  const [b, caps] = await Promise.all([roleBrief(id), roleCaps(id)]);
  if (!b) return <p className="notice notice-bad">Role not found.</p>;
  const db = await getDb();
  const all = await db.all<{ capability_id: string; importance: string; explanation: string; source: string; evidence: string }>('SELECT capability_id, importance, explanation, source, evidence FROM hx_role_caps WHERE role_id = ? ORDER BY weight DESC', [id]);
  const ov = await db.get<{ classification_override: string | null }>('SELECT classification_override FROM hx_roles WHERE id = ?', [id]);
  const idx = await hxIndex();
  return (
    <>
      <p className="small">
        <Link className="link" href="/admin/human?tab=roles">
          ← All roles
        </Link>{' '}
        · <Link className="link" href={`/human-jobs?role=${id}`}>Public page</Link>
      </p>
      <ActionForm action={saveRoleMetaAction} className="card stack">
        <h2 className="h3">
          {b.title} · {b.industry}
        </h2>
        <input type="hidden" name="roleId" value={id} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
          <Select label="Publication status" name="status" value={b.status} opts={STATUS} />
          <Select label="Role classification" name="classification" value={ov?.classification_override ?? ''} opts={[['', `From research (${CLASS_LABEL[b.classification]})`], ...Object.entries(CLASS_LABEL)]} />
        </div>
        <div>
          <SubmitButton className="btn btn-ink btn-sm">Save role</SubmitButton>
        </div>
      </ActionForm>
      <section className="card stack">
        <h2 className="h3">Capability mappings ({caps.length})</h2>
        <p className="small muted">Derived mappings come from the research record. Editing one makes it curated, so a data refresh keeps it.</p>
        {all.map((l) => (
          <div key={l.capability_id} className="card card-tight stack" style={{ ['--gap' as string]: '8px' }}>
            <ActionForm action={saveRoleCapAction} className="stack">
              <input type="hidden" name="roleId" value={id} />
              <input type="hidden" name="capability" value={l.capability_id} />
              <div className="row spread row-wrap">
                <b>{idx.caps.get(l.capability_id)?.name ?? l.capability_id}</b>
                <span className="tiny muted">
                  {l.source === 'admin' ? 'Curated' : `Derived (${l.evidence})`}
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: 10 }}>
                <Select label="Importance" name="importance" value={l.importance} opts={Object.entries(IMPORTANCE).map(([k, v]) => [k, v.label])} />
                <Field label="Evidence" name="evidence" value={l.source === 'admin' ? l.evidence : 'Editor review'} />
              </div>
              <Field label="Why it matters in this role" name="explanation" value={l.explanation} rows={2} />
              <div>
                <SubmitButton className="btn btn-sm">Save mapping</SubmitButton>
              </div>
            </ActionForm>
            <ActionForm action={deleteRoleCapAction}>
              <input type="hidden" name="roleId" value={id} />
              <input type="hidden" name="capability" value={l.capability_id} />
              <SubmitButton className="btn btn-ghost btn-sm">Remove mapping</SubmitButton>
            </ActionForm>
          </div>
        ))}
      </section>
      <ActionForm action={saveRoleCapAction} className="card stack">
        <h2 className="h3">Add a capability to this role</h2>
        <input type="hidden" name="roleId" value={id} />
        <Field label="Capability id" name="capability" hint="Find ids in the Capabilities tab, e.g. building-trust" />
        <Select label="Importance" name="importance" value="valuable" opts={Object.entries(IMPORTANCE).map(([k, v]) => [k, v.label])} />
        <Field label="Evidence" name="evidence" value="Editor review" />
        <Field label="Why it matters in this role" name="explanation" rows={2} />
        <div>
          <SubmitButton className="btn btn-ink btn-sm">Add mapping</SubmitButton>
        </div>
      </ActionForm>
    </>
  );
}

async function Futures() {
  const list = await listFutures({ includeDrafts: true });
  return (
    <>
      <div className="row spread">
        <p className="small muted">{list.length} future professions (drafts included)</p>
        <Link className="btn btn-ink btn-sm" href="/admin/human?tab=future">
          New future profession
        </Link>
      </div>
      <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
        <table className="ha-matrix">
          <tbody>
            {list.map((f) => (
              <tr key={f.id}>
                <td>
                  <Link className="link" href={`/admin/human?tab=future&id=${f.id}`}>
                    {f.title}
                  </Link>
                </td>
                <td className="small">{FUTURE_CLASS[f.classification as keyof typeof FUTURE_CLASS]?.label}</td>
                <td className="small">{HORIZONS.find((h) => h.key === f.horizon)?.label}</td>
                <td className="small">{f.confidence}</td>
                <td className="small">{f.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

async function FutureEdit({ id }: { id?: string }) {
  const f = id ? (await listFutures({ includeDrafts: true })).find((x) => x.id === id) : undefined;
  if (id && !f) return <p className="notice notice-bad">Not found.</p>;
  const p = (f?.profile ?? {}) as unknown as Record<string, string>;
  return (
    <ActionForm action={saveFutureAction} className="card stack">
      <p className="small">
        <Link className="link" href="/admin/human?tab=futures">
          ← All future professions
        </Link>
        {f ? (
          <>
            {' '}
            · <Link className="link" href={`/human-jobs/future/${f.id}`}>Public page</Link>
          </>
        ) : null}
      </p>
      <h2 className="h3">{f ? f.title : 'New future profession'}</h2>
      {f ? <input type="hidden" name="id" value={f.id} /> : null}
      <Field label="Proposed job title" name="title" value={f?.title} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
        <Field label="Industry" name="industry" value={f?.industry} />
        <Field label="Theme" name="theme" value={f?.theme} />
        <Select label="Classification" name="classification" value={f?.classification ?? 'speculative'} opts={Object.entries(FUTURE_CLASS).map(([k, v]) => [k, v.label])} />
        <Select label="Earliest plausible window" name="horizon" value={f?.horizon ?? '2031-2035'} opts={HORIZONS.map((h) => [h.key, h.label])} />
        <Select label="Forecast confidence" name="confidence" value={f?.confidence ?? 'Low'} opts={[['High', 'High'], ['Medium', 'Medium'], ['Low', 'Low']]} />
        <Select label="Publication status" name="status" value={f?.status ?? 'draft'} opts={STATUS} />
      </div>
      {FUTURE_FIELDS.map((k) => (
        <Field key={k} label={FIELD_LABEL[k]} name={k} value={p[k]} rows={2} />
      ))}
      <Field label="Capabilities (one per line: capability-id:essential|valuable|complementary)" name="caps" value={f?.caps.map((c) => `${c.id}:${c.importance}`).join('\n')} rows={5} />
      <Field label="Source ids (one per line)" name="sources" value={f?.sources.join('\n')} rows={3} hint="See the Evidence sources tab." />
      <p className="tiny muted">Publishing requires every field. Salary, money and percentage figures are rejected: future profiles never publish demand or pay numbers.</p>
      <div>
        <SubmitButton className="btn btn-ink">Save</SubmitButton>
      </div>
    </ActionForm>
  );
}

async function Sources() {
  const list = await allSources();
  const form = (s?: (typeof list)[number]) => (
    <ActionForm action={saveSourceAction} className="stack">
      {s ? <input type="hidden" name="id" value={s.id} /> : null}
      <Field label="Title" name="title" value={s?.title} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10 }}>
        <Field label="Publisher" name="publisher" value={s?.publisher} />
        <Field label="Published (YYYY-MM)" name="published" value={s?.published} />
        <Field label="Geography" name="geography" value={s?.geography} />
        <Field label="Evidence type" name="type" value={s?.evidence_type} />
        <Select label="Confidence" name="confidence" value={s?.confidence ?? 'Medium'} opts={[['High', 'High'], ['Medium', 'Medium'], ['Low', 'Low']]} />
        <Field label="Last reviewed (YYYY-MM-DD)" name="reviewed" value={s?.reviewed_at} />
      </div>
      <Field label="Link (https://)" name="url" value={s?.url} />
      <Field label="Note" name="note" value={s?.note} rows={2} />
      <div>
        <SubmitButton className="btn btn-sm btn-ink">{s ? 'Save source' : 'Add source'}</SubmitButton>
      </div>
    </ActionForm>
  );
  return (
    <>
      {list.map((s) => (
        <details key={s.id} className="card">
          <summary style={{ cursor: 'pointer' }}>
            <b>{s.title}</b> <span className="tiny muted">· {s.id} · reviewed {s.reviewed_at}</span>
          </summary>
          <div style={{ marginTop: 12 }}>{form(s)}</div>
        </details>
      ))}
      <section className="card stack">
        <h2 className="h3">Add a source</h2>
        {form()}
      </section>
    </>
  );
}
