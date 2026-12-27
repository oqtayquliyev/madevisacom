'use client';
// Role Market filters. The URL is the single source of truth: every change replaces the query string and the
// server renders the matching page of roles. Filters combine (AND across groups, OR within a group).
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { createContext, useContext, useEffect, useMemo, useState, useTransition, type ReactNode } from 'react';
import { HxIcon } from './HxIcon.tsx';
import { SuggestBox } from './SuggestBox.tsx';
import { pageHref } from './graphLinks.ts';
import { CapSearch } from './CapSearch.tsx';

type Opt = { v: string; label: string; n?: number };
export interface FilterOptions {
  families: Opt[];
  industries: Opt[];
  capNames: Record<string, string>;
}

const GROUPS: { key: string; title: string; opts: Opt[]; single?: boolean }[] = [
  { key: 'out', title: 'Workforce outlook', opts: [
    { v: 'growing', label: 'Growing' }, { v: 'stable', label: 'Stable' }, { v: 'shrinking', label: 'Shrinking' },
    { v: 'specialized', label: 'Highly specialized' }, { v: 'displaced', label: 'Potentially displaced' }, { v: 'unclear', label: 'Insufficient evidence' },
  ] },
  { key: 'ai', title: 'AI impact', opts: [
    { v: 'low', label: 'Low automation exposure' }, { v: 'medium', label: 'Medium automation exposure' }, { v: 'high', label: 'High automation exposure' },
    { v: 'automation', label: 'High task automation' }, { v: 'accountability', label: 'High human accountability' }, { v: 'physical', label: 'Significant physical intervention' },
  ] },
  { key: 'cls', title: 'Role classification', opts: [
    { v: 'existing', label: 'Existing role' }, { v: 'evolved', label: 'Evolved role' }, { v: 'new', label: 'New role' }, { v: 'emerging', label: 'Emerging role' }, { v: 'speculative', label: 'Speculative future role' },
  ] },
  { key: 'tl', title: 'Future timeline', opts: [
    { v: 'now', label: 'Already happening' }, { v: '2026-2027', label: '2026–2027' }, { v: '2028-2030', label: '2028–2030' }, { v: '2031-2035', label: '2031–2035' }, { v: '2036+', label: '2036 and beyond' },
  ] },
  { key: 'lvl', title: 'Experience level', opts: ['Entry', 'Intermediate', 'Senior', 'Specialist', 'Manager', 'Executive'].map((v) => ({ v, label: v })) },
  { key: 'edu', title: 'Education requirements', opts: [{ v: 'nodegree', label: 'No degree required' }, { v: 'degree', label: 'Degree or licence typical' }] },
  { key: 'ev', title: 'Evidence strength', opts: ['Strong', 'Moderate', 'Weak', 'None found'].map((v) => ({ v, label: v })) },
  { key: 'conf', title: 'Forecast confidence', opts: ['High', 'Medium', 'Low'].map((v) => ({ v, label: v })) },
];
const IMP: Opt[] = [{ v: 'essential', label: 'Essential' }, { v: 'valuable', label: 'Highly valuable' }, { v: 'complementary', label: 'Complementary' }];

function useQuery() {
  const sp = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const [pending, start] = useTransition();
  const [local, setLocal] = useState(() => new URLSearchParams(sp.toString()));
  useEffect(() => setLocal(new URLSearchParams(sp.toString())), [sp]);
  const push = (n: URLSearchParams) => {
    n.delete('page');
    setLocal(n);
    start(() => router.replace(`${path}${n.toString() ? `?${n}` : ''}`, { scroll: false }));
  };
  const get = (k: string) => (local.get(k) ?? '').split(',').filter(Boolean);
  const set = (k: string, vals: string[]) => {
    const n = new URLSearchParams(local.toString());
    if (vals.length) n.set(k, vals.join(','));
    else n.delete(k);
    push(n);
  };
  const toggle = (k: string, v: string) => set(k, get(k).includes(v) ? get(k).filter((x) => x !== v) : [...get(k), v]);
  const flag = (k: string) => local.get(k) === '1';
  const setFlag = (k: string, on: boolean) => {
    const n = new URLSearchParams(local.toString());
    if (on) n.set(k, '1');
    else n.delete(k);
    push(n);
  };
  const setOne = (k: string, v: string) => {
    const n = new URLSearchParams(local.toString());
    if (v) n.set(k, v);
    else n.delete(k);
    push(n);
  };
  const clear = () => push(new URLSearchParams());
  return { local, get, set, toggle, flag, setFlag, setOne, clear, pending };
}

type Q = ReturnType<typeof useQuery>;
function FGroup({ q, k, title, opts }: { q: Q; k: string; title: string; opts: Opt[] }) {
  const n = q.get(k).length;
  return (
    <details className="ha-fgroup" open={n > 0 || undefined}>
      <summary>
        {title}
        <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
          {n ? <em>{n}</em> : null}
          <HxIcon name="chevronDown" size={15} />
        </span>
      </summary>
      <div className="ha-fopts">
        {opts.map((o) => (
          <label key={o.v} className="ha-fopt">
            <input type="checkbox" checked={q.get(k).includes(o.v)} onChange={() => q.toggle(k, o.v)} />
            <span>{o.label}</span>
            {o.n !== undefined ? <em>{o.n}</em> : null}
          </label>
        ))}
      </div>
    </details>
  );
}

export function RoleFilterPanel({ options, signedIn, saved, nav }: { options: FilterOptions; signedIn: boolean; saved: string | null; nav?: ReactNode }) {
  const q = useQuery();
  const router = useRouter();
  const [text, setText] = useState(q.local.get('q') ?? '');
  useEffect(() => {
    const t = setTimeout(() => {
      if ((q.local.get('q') ?? '') !== text.trim()) q.setOne('q', text.trim());
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);
  // Keep the box in step when the search is cleared elsewhere (e.g. its chip).
  const urlQ = q.local.get('q') ?? '';
  useEffect(() => {
    if (urlQ !== text.trim()) setText(urlQ);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlQ]);
  const nFilters = [...q.local.entries()].filter(([k]) => !['page', 'sort', 'mode', 'q'].includes(k)).reduce((a, [k, v]) => a + (k === 'remote' || k === 'free' ? 1 : v.split(',').filter(Boolean).length), 0);
  const [open, setOpen] = useState(false);
  const [names, setNames] = useState(options.capNames);
  const [msg, setMsg] = useState('');
  const caps = q.get('c');
  const save = async () => {
    setMsg('Saving…');
    const r = await fetch('/api/human/profile', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ filters: q.local.toString() }) }).catch(() => null);
    setMsg(r && r.ok ? 'Filters saved.' : 'Could not save.');
  };
  return (
    <div className="mk-rail-f" role="search" aria-label="Filter roles">
      {nav}
      <SuggestBox
        value={text}
        onChange={setText}
        onSubmit={(t) => setText(t)}
        placeholder="Search roles or skills"
        ariaLabel="Search roles, capabilities or industries"
        per={4}
        onPick={(h) => {
          // A capability, family or industry narrows the market; a role or future job opens its page.
          if (h.kind === 'capability') {
            setNames((n) => ({ ...n, [h.id]: h.label }));
            q.set('c', [...new Set([...caps, h.id])]);
          } else if (h.kind === 'family') q.set('fam', [...new Set([...q.get('fam'), h.id])]);
          else if (h.kind === 'industry') q.set('ind', [...new Set([...q.get('ind'), h.id])]);
          else router.push(pageHref(h.kind, h.id));
        }}
      />
      <div className="mk-fhead">
        <button type="button" className="mk-ftoggle" onClick={() => setOpen(!open)} aria-expanded={open}>
          <HxIcon name="sliders" size={15} /> Filters {nFilters ? <em>{nFilters}</em> : null}
          <HxIcon name="chevronDown" size={14} className="mk-ftoggle-i" />
        </button>
        {nFilters ? (
          <button type="button" className="mk-clear" onClick={() => {
            setText('');
            q.clear();
          }}>
            Clear
          </button>
        ) : null}
      </div>
      <div className={`mk-filters${open ? ' open' : ''}`}>
        <div className="ha-filters">
          <details className="ha-fgroup" open>
            <summary>
              Human capabilities
              <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                {caps.length ? <em>{caps.length}</em> : null}
                <HxIcon name="chevronDown" size={15} />
              </span>
            </summary>
            <div className="ha-fopts" style={{ maxHeight: 'none', gap: 8 }}>
              <CapSearch
                placeholder="Add a capability"
                exclude={caps}
                disabled={caps.length >= 12}
                onPick={(c) => {
                  setNames((n) => ({ ...n, [c.id]: c.name }));
                  q.set('c', [...caps, c.id]);
                }}
              />
              {caps.length ? (
                <ul className="ha-sel-list" style={{ margin: 0 }}>
                  {caps.map((c) => (
                    <li key={c}>
                      {names[c] ?? c}
                      <button type="button" onClick={() => q.set('c', caps.filter((x) => x !== c))} aria-label={`Remove ${names[c] ?? c}`}>
                        <HxIcon name="x" size={12} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              {caps.length > 1 ? (
                <div className="ha-seg" role="group" aria-label="Combination">
                  <button type="button" aria-pressed={q.local.get('mode') !== 'any'} onClick={() => q.setOne('mode', '')}>
                    All together
                  </button>
                  <button type="button" aria-pressed={q.local.get('mode') === 'any'} onClick={() => q.setOne('mode', 'any')}>
                    Any of them
                  </button>
                </div>
              ) : null}
              <p className="ha-muted" style={{ margin: '4px 0 0', fontSize: '0.78rem' }}>
                Importance in the role
              </p>
              {IMP.map((o) => (
                <label key={o.v} className="ha-fopt">
                  <input type="checkbox" checked={q.get('imp').includes(o.v)} onChange={() => q.toggle('imp', o.v)} />
                  <span>{o.label}</span>
                </label>
              ))}
            </div>
          </details>
          <FGroup q={q} k="fam" title="Capability family" opts={options.families} />
          {GROUPS.slice(0, 4).map((g) => (
            <FGroup q={q} key={g.key} k={g.key} title={g.title} opts={g.opts} />
          ))}
          <FGroup q={q} k="ind" title="Industry" opts={options.industries} />
          <FGroup q={q} k={GROUPS[4].key} title={GROUPS[4].title} opts={GROUPS[4].opts} />
          <details className="ha-fgroup" open={q.flag('remote') || q.flag('free') || undefined}>
            <summary>
              Working arrangement
              <HxIcon name="chevronDown" size={15} />
            </summary>
            <div className="ha-fopts">
              <label className="ha-fopt">
                <input type="checkbox" checked={q.flag('remote')} onChange={(e) => q.setFlag('remote', e.target.checked)} />
                <span>Remote suitable</span>
              </label>
              <label className="ha-fopt">
                <input type="checkbox" checked={q.flag('free')} onChange={(e) => q.setFlag('free', e.target.checked)} />
                <span>Freelance suitable</span>
              </label>
            </div>
          </details>
          {GROUPS.slice(5).map((g) => (
            <FGroup q={q} key={g.key} k={g.key} title={g.title} opts={g.opts} />
          ))}
          <div style={{ display: 'grid', gap: 8, paddingTop: 12 }}>
            {signedIn ? (
              <>
                <button type="button" className="btn btn-sm" onClick={save} disabled={!q.local.toString()}>
                  <HxIcon name="bookmark" size={14} /> Save these filters
                </button>
                {saved ? (
                  <Link className="btn btn-sm btn-ghost" href={`/human-jobs/roles?${saved}`}>
                    Load my saved filters
                  </Link>
                ) : null}
                {msg ? (
                  <span className="ha-muted" role="status">
                    {msg}
                  </span>
                ) : null}
              </>
            ) : null}
            <a className="btn btn-sm btn-ghost" href={`/human-jobs/roles/export${q.local.toString() ? `?${q.local}` : ''}`}>
              <HxIcon name="download" size={14} /> Export results (CSV)
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ActiveFilters({ labels, total }: { labels: Record<string, Record<string, string>>; total: number }) {
  const q = useQuery();
  const chips: { k: string; v: string; label: string }[] = [];
  for (const [k, v] of q.local.entries()) {
    if (['page', 'sort', 'q', 'mode'].includes(k)) continue;
    if (k === 'remote' || k === 'free') chips.push({ k, v: '1', label: k === 'remote' ? 'Remote suitable' : 'Freelance suitable' });
    else for (const x of v.split(',').filter(Boolean)) chips.push({ k, v: x, label: labels[k]?.[x] ?? x });
  }
  if (q.local.get('q')) chips.unshift({ k: 'q', v: q.local.get('q')!, label: `“${q.local.get('q')}”` });
  const n = chips.length;
  return (
    <div style={{ display: 'grid', gap: 10, marginBottom: 12 }}>
      <div className="ha-dbbar">
        <span className="ha-count" aria-live="polite">
          <b>{total.toLocaleString('en-US')}</b> role{total === 1 ? '' : 's'}
          {n ? ` · ${n} filter${n === 1 ? '' : 's'}` : ''}
          {q.pending ? ' · updating…' : ''}
        </span>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.86rem', color: 'var(--muted)' }}>
          Sort
          <select value={q.local.get('sort') ?? 'relevance'} onChange={(e) => q.setOne('sort', e.target.value === 'relevance' ? '' : e.target.value)}>
            <option value="relevance">Best capability match</option>
            <option value="growth">Fastest growing</option>
            <option value="exposure">Lowest AI exposure</option>
            <option value="evidence">Strongest evidence</option>
            <option value="title">A–Z</option>
          </select>
        </label>
      </div>
      {chips.length ? (
        <div className="ha-active" aria-label="Active filters">
          {chips.map((c) => (
            <button
              key={`${c.k}:${c.v}`}
              type="button"
              onClick={() => (c.k === 'remote' || c.k === 'free' ? q.setFlag(c.k, false) : c.k === 'q' ? q.setOne('q', '') : q.toggle(c.k, c.v))}
              aria-label={`Remove filter ${c.label}`}
            >
              {c.label} <HxIcon name="x" size={12} />
            </button>
          ))}
          <button type="button" className="ha-clear" onClick={() => q.clear()}>
            Clear all
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function Pager({ page, pages }: { page: number; pages: number }) {
  const sp = useSearchParams();
  if (pages <= 1) return null;
  const href = (p: number) => {
    const n = new URLSearchParams(sp.toString());
    if (p > 1) n.set('page', String(p));
    else n.delete('page');
    return `/human-jobs/roles${n.toString() ? `?${n}` : ''}`;
  };
  return (
    <nav className="ha-pager" aria-label="Pages">
      {page > 1 ? (
        <Link className="btn btn-sm" href={href(page - 1)}>
          Previous
        </Link>
      ) : null}
      <span>
        Page {page} of {pages}
      </span>
      {page < pages ? (
        <Link className="btn btn-sm" href={href(page + 1)}>
          Next
        </Link>
      ) : null}
    </nav>
  );
}

// ---------- compare selection ----------

const Ctx = createContext<{ ids: number[]; toggle: (id: number) => void; clear: () => void } | null>(null);

export function CompareProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<number[]>([]);
  const v = useMemo(() => ({ ids, toggle: (id: number) => setIds((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= 4 ? s : [...s, id])), clear: () => setIds([]) }), [ids]);
  return (
    <Ctx.Provider value={v}>
      {children}
      {ids.length ? (
        <div className="ha-compare-bar" role="region" aria-label="Compare">
          <span>
            {ids.length} role{ids.length === 1 ? '' : 's'} selected{ids.length < 2 ? ' · pick at least 2' : ''}
          </span>
          <span style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-sm btn-ghost" style={{ color: '#fff' }} onClick={v.clear}>
              Clear
            </button>
            {ids.length >= 2 ? (
              <Link className="btn btn-sm" href={`/human-jobs/compare?roles=${ids.join(',')}`}>
                Compare capabilities
              </Link>
            ) : null}
          </span>
        </div>
      ) : null}
    </Ctx.Provider>
  );
}

export function CompareBox({ id, title }: { id: number; title: string }) {
  const c = useContext(Ctx);
  if (!c) return null;
  return (
    <label className="ha-cmp-box">
      <input type="checkbox" checked={c.ids.includes(id)} onChange={() => c.toggle(id)} disabled={!c.ids.includes(id) && c.ids.length >= 4} aria-label={`Compare ${title}`} />
      Compare
    </label>
  );
}
