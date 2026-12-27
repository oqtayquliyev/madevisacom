'use client';
// Explore Capabilities: families on the left, capability cards in the middle (searched and paged on the server),
// your selection and live matching on the right. State lives in the URL (?c=&f=&q=&p=) so any view can be shared.
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HxIcon } from './HxIcon.tsx';
import { SuggestBox } from './SuggestBox.tsx';

export interface FamilyLite {
  id: string;
  name: string;
  icon: string;
  color: string;
  count: number;
  summary: string;
  why: string;
}
export interface CapLite {
  id: string;
  name: string;
  definition: string;
  family: string;
  familyName: string;
  color: string;
  icon: string;
  basisLabel: string;
  roles: number;
  essential: number;
  industries: string[];
}
interface MatchLite {
  total: number;
  results: { id: number; title: string; industry: string; strengthLabel: string; strength: string; summary: string }[];
  futures: { id: string; title: string; horizon: string }[];
}

const qs = (o: Record<string, string>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(o)) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : '';
};

export function CapabilityExplorer({ families, initial, total }: { families: FamilyLite[]; initial: { f: string; q: string; page: number; selected: CapLite[] }; total: number }) {
  const [family, setFamily] = useState(initial.f);
  const [q, setQ] = useState(initial.q);
  const [query, setQuery] = useState(initial.q);
  const [page, setPage] = useState(initial.page);
  const [items, setItems] = useState<CapLite[] | null>(null);
  const [count, setCount] = useState(0);
  const [err, setErr] = useState('');
  const [sel, setSel] = useState<CapLite[]>(initial.selected);
  const [match, setMatch] = useState<MatchLite | null>(null);
  const [matching, setMatching] = useState(false);
  const [drawer, setDrawer] = useState<'' | 'fam' | 'sel'>('');
  const size = 24;
  const selIds = useMemo(() => sel.map((s) => s.id), [sel]);
  const fam = families.find((f) => f.id === family);
  const topRef = useRef<HTMLDivElement>(null);

  // search box → query after a short pause
  useEffect(() => {
    const t = setTimeout(() => {
      if (q !== query) {
        setQuery(q);
        setPage(1);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [q, query]);

  // load cards
  useEffect(() => {
    let live = true;
    setItems(null);
    setErr('');
    fetch(`/api/human/capabilities${qs({ family, q: query, page: String(page), size: String(size) })}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((j: { items: CapLite[]; total: number }) => {
        if (!live) return;
        setItems(j.items);
        setCount(j.total);
      })
      .catch(() => live && setErr('Could not load capabilities. Check your connection and try again.'));
    return () => {
      live = false;
    };
  }, [family, query, page]);

  // live matching for the selection
  useEffect(() => {
    if (!selIds.length) {
      setMatch(null);
      return;
    }
    let live = true;
    setMatching(true);
    const t = setTimeout(() => {
      fetch(`/api/human/match${qs({ c: selIds.join(','), limit: '5' })}`)
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
        .then((j: MatchLite) => live && setMatch(j))
        .catch(() => live && setMatch(null))
        .finally(() => live && setMatching(false));
    }, 200);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [selIds]);

  // URL state
  useEffect(() => {
    const url = `/human-jobs/capabilities${qs({ c: selIds.join(','), f: family, q: query, p: page > 1 ? String(page) : '' })}`;
    window.history.replaceState(null, '', url);
  }, [selIds, family, query, page]);

  const toggle = useCallback((c: CapLite) => setSel((s) => (s.some((x) => x.id === c.id) ? s.filter((x) => x.id !== c.id) : s.length >= 15 ? s : [...s, c])), []);
  const pickFamily = (id: string) => {
    setFamily(id);
    setPage(1);
    setDrawer('');
    topRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  const pages = Math.max(1, Math.ceil(count / size));
  const selByFam = (id: string) => sel.filter((s) => s.family === id).length;
  const cParam = selIds.join(',');

  const famList = (
    <ul className="ha-famlist">
      <li>
        <button type="button" aria-pressed={!family} onClick={() => pickFamily('')}>
          <span className="ha-fico" style={{ ['--fc' as string]: '#141416' }}>
            <HxIcon name="layers" size={14} />
          </span>
          <span>All families</span>
          <em>{total}</em>
        </button>
      </li>
      {families.map((f) => (
        <li key={f.id}>
          <button type="button" aria-pressed={family === f.id} onClick={() => pickFamily(f.id)} title={f.summary}>
            <span className="ha-fico" style={{ ['--fc' as string]: f.color }}>
              <HxIcon name={f.icon} size={14} />
            </span>
            <span>{f.name}</span>
            {selByFam(f.id) ? <b className="ha-fam-sel" aria-label={`${selByFam(f.id)} selected`}>{selByFam(f.id)}</b> : <em>{f.count}</em>}
          </button>
        </li>
      ))}
    </ul>
  );

  const selPanel = (
    <div className="ha-sel" aria-live="polite">
      <div className="ha-sel-top">
        <h2 style={{ margin: 0 }}>Your selection</h2>
        {sel.length ? (
          <button type="button" className="ha-link" style={{ border: 0, background: 'none', cursor: 'pointer', fontSize: '0.8rem' }} onClick={() => setSel([])}>
            Clear
          </button>
        ) : null}
      </div>
      {sel.length ? (
        <ul className="ha-sel-list">
          {sel.map((s) => (
            <li key={s.id}>
              {s.name}
              <button type="button" onClick={() => toggle(s)} aria-label={`Remove ${s.name}`}>
                <HxIcon name="x" size={12} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="ha-sel-empty">Select the capabilities you have or want to build. Combinations matter: roles that need several of them together rank first.</p>
      )}
      <div className="ha-sel-count">
        <div>
          <b>{sel.length}</b>
          <span>selected</span>
        </div>
        <div>
          <b>{sel.length ? (matching && !match ? '…' : (match?.total ?? 0)) : '–'}</b>
          <span>matching roles</span>
        </div>
        <div>
          <b>{sel.length ? (match?.futures.length ?? 0) : '–'}</b>
          <span>future jobs</span>
        </div>
      </div>
      {match?.results.length ? (
        <>
          <p className="ha-muted" style={{ margin: '0 0 8px' }}>
            Best matches now
          </p>
          <ul className="ha-minis">
            {match.results.map((r) => (
              <li key={r.id}>
                <Link href={`/human-jobs?role=${r.id}`}>
                  <b>{r.title}</b>
                  <span>
                    {r.strengthLabel} · {r.summary}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : sel.length && !matching ? (
        <p className="ha-sel-empty">No role in the database relies on this exact selection yet. Try removing one capability or adding a related one.</p>
      ) : null}
      <div className="ha-sel-actions">
        <Link className={`btn btn-ink${sel.length ? '' : ' disabled'}`} aria-disabled={!sel.length} href={sel.length ? `/human-jobs/discover?c=${cParam}&step=4` : '#'} onClick={(e) => !sel.length && e.preventDefault()}>
          See matching professions <HxIcon name="arrowRight" size={15} />
        </Link>
        <Link className="btn" aria-disabled={!sel.length} href={sel.length ? `/human-jobs/roles?c=${cParam}` : '#'} onClick={(e) => !sel.length && e.preventDefault()}>
          Filter the role market
        </Link>
        <Link className="btn" aria-disabled={sel.length < 2} href={sel.length >= 2 ? `/human-jobs/compare?caps=${cParam}` : '#'} onClick={(e) => sel.length < 2 && e.preventDefault()}>
          Compare capabilities
        </Link>
      </div>
    </div>
  );

  return (
    <div className="ha-ex">
      <aside className="ha-panel ha-side ha-side-panel" aria-label="Capability families">
        <h2>Families</h2>
        {famList}
      </aside>

      <section ref={topRef} aria-label="Capabilities" style={{ scrollMarginTop: 80 }}>
        <div className="ha-main-head">
          <SuggestBox
            value={q}
            onChange={setQ}
            onSubmit={setQ}
            kinds={['capability', 'family']}
            per={8}
            placeholder="Search 570+ capabilities, e.g. negotiation, triage, provenance"
            ariaLabel="Search capabilities"
          />
          <div className="ha-main-bar">
            <span className="ha-count">
              <b>{items ? count : '…'}</b> {fam ? `in ${fam.name}` : 'capabilities'}
              {query ? ` matching “${query}”` : ''}
            </span>
            <button type="button" className="btn btn-sm ha-drawer-btn" onClick={() => setDrawer('fam')}>
              <HxIcon name="sliders" size={15} /> Families
            </button>
          </div>
          {fam ? (
            <div className="ha-famintro">
              <span className="ha-fico" style={{ ['--fc' as string]: fam.color }}>
                <HxIcon name={fam.icon} size={16} />
              </span>
              <div>
                <b>{fam.name}</b>
                <p>{fam.why}</p>
              </div>
            </div>
          ) : null}
        </div>
        {err ? <p className="ha-error">{err}</p> : null}
        {!items && !err ? (
          <div className="ha-cards">
            {Array.from({ length: 9 }, (_, i) => (
              <div key={i} className="ha-skel" />
            ))}
          </div>
        ) : null}
        {items && !items.length ? <div className="ha-empty">No capability matches. Try a shorter word or another family.</div> : null}
        {items?.length ? (
          <div className="ha-cards">
            {items.map((c) => {
              const on = selIds.includes(c.id);
              return (
                <article key={c.id} className={`ha-cap${on ? ' on' : ''}`} style={{ ['--fc' as string]: c.color }}>
                  <div className="ha-cap-top">
                    <span className="ha-fico" style={{ width: 26, height: 26, borderRadius: 8 }} title={c.familyName}>
                      <HxIcon name={c.icon} size={13} />
                    </span>
                    <b>
                      <Link href={`/human-jobs/capabilities/${c.id}`}>{c.name}</Link>
                    </b>
                    <button type="button" className="ha-tog" aria-pressed={on} aria-label={on ? `Remove ${c.name}` : `Select ${c.name}`} onClick={() => toggle(c)} disabled={!on && sel.length >= 15}>
                      <HxIcon name={on ? 'check' : 'plus'} size={15} />
                    </button>
                  </div>
                  <p>{c.definition}</p>
                  <div className="ha-cap-meta">
                    <span title="Roles in the database where this capability matters">
                      <HxIcon name="briefcase" /> {c.roles ? `${c.roles} roles` : 'No mapped roles yet'}
                    </span>
                    <span title="How human involvement creates value">
                      <HxIcon name="bot" /> {c.basisLabel}
                    </span>
                    {c.industries.length ? <span title={c.industries.join(', ')}>{c.industries[0]}{c.industries.length > 1 ? ` +${c.industries.length - 1}` : ''}</span> : <span>All industries</span>}
                  </div>
                </article>
              );
            })}
          </div>
        ) : null}
        {items && pages > 1 ? (
          <nav className="ha-pager" aria-label="Pages">
            <button type="button" className="btn btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </button>
            <span>
              Page {page} of {pages}
            </span>
            <button type="button" className="btn btn-sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
              Next
            </button>
          </nav>
        ) : null}
        <div className="ha-mobile-bar">
          <span>
            <b>{sel.length}</b> selected{sel.length && match ? ` · ${match.total} roles` : ''}
          </span>
          <button type="button" className="btn btn-sm" onClick={() => setDrawer('sel')}>
            View selection
          </button>
        </div>
      </section>

      <aside className="ha-panel ha-sel-panel" aria-label="Your selection">
        {selPanel}
      </aside>

      {drawer ? (
        <div className="ha-drawer" role="dialog" aria-modal="true" aria-label={drawer === 'fam' ? 'Families' : 'Your selection'} onClick={() => setDrawer('')}>
          <div className="ha-drawer-box" onClick={(e) => e.stopPropagation()}>
            <div className="ha-drawer-head">
              <b>{drawer === 'fam' ? 'Capability families' : 'Your selection'}</b>
              <button type="button" className="ha-close" onClick={() => setDrawer('')} aria-label="Close" autoFocus>
                <HxIcon name="x" size={16} />
              </button>
            </div>
            {drawer === 'fam' ? famList : selPanel}
          </div>
        </div>
      ) : null}
    </div>
  );
}
