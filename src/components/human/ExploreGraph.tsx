'use client';
// The interactive explorer infographic. The focus is the glowing orb on the left; its branches sit in the middle;
// the chosen branch fans out into items on the right. Every item can be opened in place: it flies into the orb and
// becomes the new focus with branches of its own, so the whole global job market dataset can be walked without
// leaving the page. Supports expandable fullscreen mode, live market statistics, and opening a detailed interactive table.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { GHit, GItem, GKind, GTone, GView } from '@/lib/human/graph.ts';
import type { GlobalMarketOverview } from '@/lib/human/projectIntelligence.ts';
import { HxIcon } from './HxIcon.tsx';
import { pageHref } from './graphLinks.ts';
import { SuggestBox } from './SuggestBox.tsx';
import { ExposureBand, OutlookTrend } from './MarketCharts.tsx';
import { InfographicTableModal } from './InfographicTableModal.tsx';

type Step = { kind: GKind; id: string; title: string; branch?: string; page?: number };
type Anim = 'drill' | 'back' | 'branch' | 'page' | 'none';

const W = 1000;
const H = 560;
const ORB = { x: 150, y: H / 2 };
const TONE: Record<GTone, string> = { up: '#3ddc97', flat: '#f5b041', down: '#ff6b6b', spec: '#a78bfa' };
// The orb takes the colour of the focus: green growing, amber stable, red declining, violet forecast.
const ORB_STOPS: Record<GTone, [string, string, string]> = {
  up: ['#d4ffe9', '#2fcf88', '#0b4f33'],
  flat: ['#fff0c7', '#f5a623', '#6b3d05'],
  down: ['#ffd0c8', '#ff5a4a', '#6a120c'],
  spec: ['#ece4ff', '#9b7bf7', '#34206f'],
};
const TONE_WORD: Record<GTone, string> = { up: 'Growing', flat: 'Stable', down: 'Declining', spec: 'Forecast' };

export { pageHref };

const apiUrl = (kind: GKind, id: string, branch?: string, page?: number) => {
  const q = new URLSearchParams({ x: id ? `${kind}.${id}` : kind });
  if (branch) q.set('b', branch);
  if (page && page > 1) q.set('p', String(page));
  return `/api/human/graph?${q}`;
};

function pageList(page: number, pages: number): (number | '…')[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const set = new Set([1, pages, page - 1, page, page + 1].filter((p) => p >= 1 && p <= pages));
  const out: (number | '…')[] = [];
  [...set].sort((a, b) => a - b).forEach((p, i, arr) => {
    if (i && p - arr[i - 1] > 1) out.push('…');
    out.push(p);
  });
  return out;
}

export function ExploreGraph({
  initial,
  start,
  sync = false,
  variant = 'default',
  liveStats,
  showCharts = true,
}: {
  initial: GView | null;
  start: { kind: GKind; id: string; branch?: string; page?: number };
  sync?: boolean;
  variant?: 'default' | 'landing';
  liveStats?: GlobalMarketOverview;
  showCharts?: boolean;
}) {
  const [view, setView] = useState<GView | null>(initial);
  const [trail, setTrail] = useState<Step[]>(() => [{ ...start, title: initial?.focus.title ?? 'Global Job Market', branch: initial?.branch, page: initial?.page }]);
  const [busy, setBusy] = useState<string | null>(initial ? null : 'start');
  const [error, setError] = useState('');
  const [anim, setAnim] = useState<Anim>('none');
  const [gen, setGen] = useState(0);
  const [from, setFrom] = useState({ x: 0, y: 0 });
  const [expanded, setExpanded] = useState(false);
  const [tableOpen, setTableOpen] = useState(false);
  const cache = useRef(new Map<string, GView>());
  const latest = useRef(0);

  const load = useCallback(async (kind: GKind, id: string, branch?: string, page?: number): Promise<GView | null> => {
    const url = apiUrl(kind, id, branch, page);
    const hit = cache.current.get(url);
    if (hit) return hit;
    const ticket = ++latest.current;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const r = await fetch(url);
        if (ticket !== latest.current) return null; // a newer click won
        if (r.ok) {
          const v = (await r.json()) as GView;
          cache.current.set(url, v);
          return v;
        }
        if (r.status === 404) {
          setError('That item is no longer available.');
          return null;
        }
      } catch {
        /* retry once */
      }
    }
    if (ticket === latest.current) setError('Could not load this view. Try again in a moment.');
    return null;
  }, []);

  if (initial && !cache.current.size) cache.current.set(apiUrl(start.kind, start.id, start.branch, start.page), initial);

  // No server data (slow database): fetch on the client.
  useEffect(() => {
    if (initial) return;
    let live = true;
    load(start.kind, start.id, start.branch, start.page).then((v) => {
      if (!live || !v) return setBusy(null);
      setView(v);
      setTrail([{ ...start, title: v.focus.title, branch: v.branch, page: v.page }]);
      setBusy(null);
      setAnim('drill');
      setGen((g) => g + 1);
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Escape exits fullscreen expanded mode.
  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !tableOpen) setExpanded(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [expanded, tableOpen]);

  // Keep the address in step (no navigation, no reload), so the view can be shared or bookmarked.
  useEffect(() => {
    if (!sync || !view) return;
    try {
      const u = new URL(window.location.href);
      const f = view.focus;
      if (f.kind === 'market' && !f.id) u.searchParams.delete('x');
      else u.searchParams.set('x', f.id ? `${f.kind}.${f.id}` : f.kind);
      if (view.branch && view.branch !== view.branches.find((b) => b.count)?.key) u.searchParams.set('b', view.branch);
      else u.searchParams.delete('b');
      if (view.page > 1) u.searchParams.set('p', String(view.page));
      else u.searchParams.delete('p');
      window.history.replaceState(window.history.state, '', u.toString());
    } catch {
      /* ignore */
    }
  }, [sync, view]);

  const show = (v: GView, a: Anim) => {
    setView(v);
    setAnim(a);
    setGen((g) => g + 1);
    setBusy(null);
    setError('');
  };

  const nodes = view?.branches ?? [];
  const items = view?.items ?? [];
  const ny = (i: number) => (nodes.length <= 1 ? H / 2 : 92 + i * ((H - 184) / (nodes.length - 1)));
  const selIndex = Math.max(0, nodes.findIndex((n) => n.key === view?.branch));
  const nodeY = ny(selIndex);
  const iy = (i: number) => (items.length === 1 ? H / 2 : 58 + i * ((H - 104) / Math.max(1, items.length - 1)));
  const ix = (i: number) => 640 + Math.sin((items.length === 1 ? 0.5 : i / Math.max(1, items.length - 1)) * Math.PI) * 90;

  async function drill(it: GItem, i: number) {
    if (busy) return;
    setBusy(`i${i}`);
    setFrom({ x: ix(i) - ORB.x, y: iy(i) - ORB.y });
    const v = await load(it.kind, it.id);
    if (!v) return setBusy(null);
    setTrail((t) => [...t, { kind: it.kind, id: it.id, title: v.focus.title, branch: v.branch, page: v.page }]);
    show(v, 'drill');
  }
  /** From the search bar or detailed table: open any role, capability, industry, family or future job as the new focus. */
  async function jump(h: GHit) {
    if (busy) return;
    setBusy('jump');
    setFrom({ x: 420, y: -260 });
    const v = await load(h.kind, h.id);
    if (!v) return setBusy(null);
    setTrail((t) => [...t, { kind: h.kind, id: h.id, title: v.focus.title, branch: v.branch, page: v.page }]);
    show(v, 'drill');
  }
  async function back(index: number) {
    if (busy || index >= trail.length - 1) return;
    const s = trail[index];
    setBusy('back');
    const v = await load(s.kind, s.id, s.branch, s.page);
    if (!v) return setBusy(null);
    setTrail((t) => t.slice(0, index + 1));
    show(v, 'back');
  }
  async function branch(key: string) {
    if (busy || !view || key === view.branch) return;
    setBusy(`b${key}`);
    const v = await load(view.focus.kind, view.focus.id, key, 1);
    if (!v) return setBusy(null);
    setTrail((t) => t.map((s, i) => (i === t.length - 1 ? { ...s, branch: v.branch, page: 1 } : s)));
    show(v, 'branch');
  }
  async function goPage(p: number) {
    if (busy || !view || p === view.page) return;
    setBusy(`p${p}`);
    const v = await load(view.focus.kind, view.focus.id, view.branch, p);
    if (!v) return setBusy(null);
    setTrail((t) => t.map((s, i) => (i === t.length - 1 ? { ...s, page: v.page } : s)));
    show(v, 'page');
  }

  const onItem = (e: React.MouseEvent, it: GItem, i: number) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return; // open the full page in a new tab
    e.preventDefault();
    void drill(it, i);
  };

  const search =
    variant === 'landing' ? null : (
      <SuggestBox size="lg" onPick={jump} placeholder="Search any role, capability, industry or future job" ariaLabel="Search the explorer" per={4} className="gx-search" />
    );

  if (!view) {
    return (
      <div className={`gx-wrap${variant === 'landing' ? ' gx-landing' : ''}`}>
        {search}
        <section className="mr gx gx-empty" aria-busy={Boolean(busy)}>
          <div className="gx-wait">{error || 'Loading global job market graph…'}</div>
        </section>
      </div>
    );
  }

  const f = view.focus;
  const [o1, o2, o3] = ORB_STOPS[f.tone];
  const glow = TONE[f.tone];
  const style = { ['--fx' as string]: `${from.x}px`, ['--fy' as string]: `${from.y}px`, ['--glow' as string]: glow } as React.CSSProperties;
  const displayTitle = variant === 'landing' && f.kind === 'market' && !f.id ? 'Global Job Market' : f.title;
  const displayEyebrow = variant === 'landing' && f.kind === 'market' && !f.id ? 'Live global market graph · 2026–2030' : f.eyebrow;

  return (
    <div className={`gx-wrap${variant === 'landing' ? ' gx-landing' : ''}${expanded ? ' gx-expanded' : ''}`}>
      {search}
      <div className="gx-shell-inner">
        <section className={`mr gx gx-${anim} gx-t-${f.tone}${busy ? ' gx-busy' : ''}`} aria-label={`${displayTitle}: interactive market graph`} aria-busy={Boolean(busy)} style={style}>
          <div className="gx-bar">
            <nav className="gx-trail" aria-label="Graph navigation trail">
              {trail.map((s, i) =>
                i < trail.length - 1 ? (
                  <span key={`${s.kind}${s.id}${i}`}>
                    <button type="button" onClick={() => back(i)}>
                      {variant === 'landing' && i === 0 && s.kind === 'market' && !s.id ? 'Global Job Market' : s.title}
                    </button>
                    <HxIcon name="chevronRight" size={12} />
                  </span>
                ) : (
                  <span key={`${s.kind}${s.id}${i}`} aria-current="location">
                    {displayTitle}
                  </span>
                ),
              )}
            </nav>
            <div className="gx-actions">
              <button type="button" className="gx-act-btn" onClick={() => setTableOpen(true)}>
                <HxIcon name="layers" size={13} /> Open table
              </button>
              <button
                type="button"
                className="gx-act-btn"
                onClick={() => setExpanded((v) => !v)}
                aria-pressed={expanded}
                aria-label={expanded ? 'Collapse full-screen graph' : 'Expand graph to full screen'}
              >
                {expanded ? 'Collapse' : 'Expand'}
              </button>
              <a className="gx-open" href={f.href}>
                Details <HxIcon name="arrowRight" size={13} />
              </a>
            </div>
          </div>

          {liveStats ? (
            <dl className="gx-live-strip" aria-label="Live global job market statistics">
              <div>
                <dd>{liveStats.totalRoles.toLocaleString('en-US')}</dd>
                <dt>Professions</dt>
              </div>
              <div>
                <dd>{liveStats.industriesCount}</dd>
                <dt>Industries</dt>
              </div>
              <div>
                <dd>{liveStats.capabilitiesCount.toLocaleString('en-US')}</dd>
                <dt>Human capabilities</dt>
              </div>
              <div>
                <dd className="up">{liveStats.growingPct}%</dd>
                <dt>Growing to 2030</dt>
              </div>
              <div>
                <dd>{liveStats.futureRolesCount}</dd>
                <dt>Future roles</dt>
              </div>
              <div>
                <dd>{liveStats.openSeatsCount.toLocaleString('en-US')}</dd>
                <dt>Open roles now</dt>
              </div>
            </dl>
          ) : null}

          <header className="gx-head" key={`t${gen}`}>
            <h2 className="gx-h">{displayTitle}</h2>
            <p className="gx-facts">
              <span className={`gx-badge ${f.tone}`}>{TONE_WORD[f.tone]}</span>
              {f.facts.filter((x) => x !== TONE_WORD[f.tone]).map((x) => (
                <span key={x}>{x}</span>
              ))}
            </p>
          </header>

          <div className="gx-stage">
            <svg className="mr-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${displayTitle}, ${f.total} ${f.unit}`}>
              <defs>
                <radialGradient id="gx-orb" cx="40%" cy="35%" r="70%">
                  <stop offset="0%" stopColor={o1} />
                  <stop offset="45%" stopColor={o2} />
                  <stop offset="100%" stopColor={o3} />
                </radialGradient>
                <radialGradient id="gx-halo" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={glow} stopOpacity="0.3" />
                  <stop offset="100%" stopColor={glow} stopOpacity="0" />
                </radialGradient>
              </defs>
              <g key={`c${gen}`} className="gx-core">
                <circle cx={ORB.x} cy={ORB.y} r="150" fill="url(#gx-halo)" className="gx-halo" />
                <circle cx={ORB.x} cy={ORB.y} r="118" fill="none" stroke="rgba(255,255,255,0.06)" />
                {nodes.map((n, i) => (
                  <path
                    key={n.key}
                    pathLength={1}
                    className="gx-trunk"
                    style={{ animationDelay: `${0.12 + i * 0.05}s` }}
                    d={`M 205 ${ORB.y} C 260 ${ORB.y}, 270 ${ny(i)}, 330 ${ny(i)}`}
                    fill="none"
                    stroke={n.key === view.branch ? glow : 'rgba(255,255,255,0.18)'}
                    strokeOpacity={n.key === view.branch ? 0.9 : 1}
                    strokeWidth={n.key === view.branch ? 1.8 : 1}
                  />
                ))}
                <g className="gx-orbg">
                  <circle cx={ORB.x} cy={ORB.y} r="44" fill="url(#gx-orb)" className="mr-orb gx-orb" />
                  <circle cx={ORB.x} cy={ORB.y} r="52" fill="none" stroke={glow} strokeOpacity="0.5" strokeDasharray="2 5" className="gx-ring" />
                </g>
                <text x={ORB.x} y={ORB.y + 86} textAnchor="middle" className="mr-total">
                  {f.total.toLocaleString('en-US')}
                </text>
                <text x={ORB.x} y={ORB.y + 106} textAnchor="middle" className="mr-total-k">
                  {f.unit}
                </text>
              </g>
              <g key={`r${gen}`} className="gx-roots">
                {items.map((it, i) => (
                  <path
                    key={i}
                    pathLength={1}
                    className="gx-root"
                    style={{ animationDelay: `${0.2 + i * 0.025}s` }}
                    d={`M 486 ${nodeY} C 560 ${nodeY}, ${ix(i) - 90} ${iy(i)}, ${ix(i) - 6} ${iy(i)}`}
                    fill="none"
                    stroke={TONE[it.tone]}
                    strokeOpacity={0.3 + it.level * 0.14}
                    strokeWidth={0.7 + it.level * 0.45}
                  />
                ))}
                {items.map((it, i) => (
                  <a
                    key={`i${i}`}
                    href={pageHref(it.kind, it.id)}
                    className={`mr-item gx-item${busy === `i${i}` ? ' gx-picked' : ''}`}
                    style={{ animationDelay: `${0.28 + i * 0.03}s` }}
                    onClick={(e) => onItem(e, it, i)}
                    aria-label={`${it.label}, ${it.meta}. Explore`}
                  >
                    <circle cx={ix(i)} cy={iy(i)} r="3.6" fill={TONE[it.tone]} className="gx-dot" />
                    <text x={ix(i) + 12} y={iy(i) - 2} className="mr-item-t">
                      {it.label.length > 34 ? `${it.label.slice(0, 33)}…` : it.label}
                    </text>
                    <text x={ix(i) + 12} y={iy(i) + 12} className="mr-item-m">
                      {it.meta.length > 30 ? `${it.meta.slice(0, 29)}…` : it.meta}
                    </text>
                    {[0, 1, 2].map((k) => (
                      <rect key={k} x={ix(i) + 12 + Math.min(30, it.meta.length) * 6.2 + 8 + k * 9} y={iy(i) + 5} width="7" height="6" rx="1.5" fill={k < it.level ? TONE[it.tone] : 'rgba(255,255,255,0.14)'} />
                    ))}
                  </a>
                ))}
              </g>
            </svg>

            <div className="mr-nodes" key={`n${gen}`}>
              {nodes.map((n, i) => (
                <button
                  key={n.key}
                  type="button"
                  className={`mr-node gx-node${n.key === view.branch ? ' on' : ''}${busy === `b${n.key}` ? ' gx-picked' : ''}`}
                  style={{ top: `${(ny(i) / H) * 100}%`, animationDelay: `${0.1 + i * 0.05}s` }}
                  onClick={() => branch(n.key)}
                  disabled={!n.count}
                  aria-pressed={n.key === view.branch}
                >
                  <HxIcon name={n.icon} size={14} />
                  <b>{n.count.toLocaleString('en-US')}</b>
                  <span>{n.label}</span>
                </button>
              ))}
            </div>

            {view.pages > 1 ? (
              <nav className="gx-pager" aria-label="Pages">
                <button type="button" onClick={() => goPage(view.page - 1)} disabled={view.page <= 1} aria-label="Previous page">
                  <HxIcon name="chevronRight" size={13} className="gx-flip" />
                </button>
                {pageList(view.page, view.pages).map((p, i) =>
                  p === '…' ? (
                    <span key={`e${i}`}>…</span>
                  ) : (
                    <button key={p} type="button" onClick={() => goPage(p)} aria-current={p === view.page ? 'page' : undefined}>
                      {p}
                    </button>
                  ),
                )}
                <button type="button" onClick={() => goPage(view.page + 1)} disabled={view.page >= view.pages} aria-label="Next page">
                  <HxIcon name="chevronRight" size={13} />
                </button>
              </nav>
            ) : null}
          </div>

          {error ? (
            <p className="gx-err" role="alert">
              {error}
            </p>
          ) : null}

          {/* phones: the same data as a list */}
          <ul className="mr-list" key={`l${gen}`}>
            {items.map((it, i) => (
              <li key={i}>
                <a href={pageHref(it.kind, it.id)} onClick={(e) => onItem(e, it, i)}>
                  <b>{it.label}</b>
                  <span>{it.meta}</span>
                  <i className={it.tone} />
                </a>
              </li>
            ))}
          </ul>
        </section>

        {showCharts && view.stats && view.stats.total ? (
          <div className="mk-charts gx-charts" key={`s${f.kind}${f.id}`}>
            <ExposureBand total={view.stats.total} growing={view.stats.growing} exposure={view.stats.exposure} of={view.stats.expoOf} />
            <OutlookTrend trend={view.stats.trend} of={view.stats.trendOf} />
          </div>
        ) : null}
      </div>

      <InfographicTableModal
        open={tableOpen}
        focusKind={f.kind}
        focusId={f.id}
        focusTitle={displayTitle}
        onClose={() => setTableOpen(false)}
        onSelectRole={(rid, title) => {
          void jump({ kind: 'role', id: String(rid), label: title, meta: 'Role' });
        }}
      />
    </div>
  );
}
