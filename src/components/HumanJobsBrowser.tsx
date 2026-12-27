'use client';
// The Human Advantage job market: a labour-market forecast database with research views,
// capability rankings, top-100 profiles, the capability framework and the method.
import { useEffect, useMemo, useRef, useState } from 'react';
import { ROLES, INDUSTRIES, GROUPS, STATS, views, lensRankings, top100, careerText, type Role } from '@/lib/humanJobs.ts';
import { CAPABILITIES, CAP_GROUPS, capName, type CapGroup } from '@/lib/humanJobsFramework.ts';
import { LAB_CASE, POSTINGS } from '@/lib/humanJobsForecast.ts';
import s from './HumanJobs.module.css';

type Tab = 'db' | 'views' | 'rank' | 'top' | 'caps' | 'method';
const TABS: [Tab, string][] = [
  ['db', 'Database'],
  ['views', 'Research views'],
  ['rank', 'Capability rankings'],
  ['top', 'Top 100'],
  ['caps', 'Capabilities'],
  ['method', 'Method & evidence'],
];
const PAGE = 40;

// ---------- filters ----------

type FKey =
  | 'group' | 'industry' | 'type' | 'outcome' | 'impact' | 'exposure' | 'growth' | 'survival' | 'newDemand'
  | 'intensity' | 'evidence' | 'confidence' | 'horizon' | 'career' | 'level' | 'capGroup' | 'cap' | 'work';

type FDef = { key: FKey; label: string; options: () => [string, string][]; test: (r: Role, v: string) => boolean };

const opts = (xs: string[]): [string, string][] => xs.map((x) => [x, x]);
const FILTERS: FDef[] = [
  { key: 'group', label: 'Sector', options: () => opts(GROUPS), test: (r, v) => r.group === v },
  { key: 'industry', label: 'Industry', options: () => INDUSTRIES.map((i) => [i.name, `${i.name} (${i.count})`]), test: (r, v) => r.industry === v },
  { key: 'type', label: 'Role type', options: () => opts(['Existing', 'Evolved', 'New', 'Reclassified']), test: (r, v) => r.type === v },
  { key: 'outcome', label: 'Outcome', options: () => opts(['Displaced', 'Compressed', 'Transformed', 'New demand']), test: (r, v) => r.outcome === v },
  { key: 'impact', label: 'Workforce impact', options: () => opts(['Likely to expand', 'Relatively stable', 'Likely to contract', 'Highly specialized', 'May disappear in some industries', 'Insufficient evidence']), test: (r, v) => r.impact === v },
  { key: 'exposure', label: 'Automation exposure', options: () => opts(['Very high', 'High', 'Moderate', 'Low']), test: (r, v) => r.exposure === v },
  { key: 'growth', label: 'Employment growth potential', options: () => opts(['High', 'Medium', 'Low']), test: (r, v) => r.growth === v },
  { key: 'survival', label: 'Role survival outlook', options: () => opts(['Title survives', 'Survives with fewer people', 'Distinct specialization emerges', 'At risk in some settings', 'New occupation', 'Speculative', 'Absorbed into existing roles']), test: (r, v) => r.survival === v },
  { key: 'newDemand', label: 'New demand creation', options: () => [['yes', 'Creates new demand'], ['no', 'No new demand']], test: (r, v) => (v === 'yes') === r.newDemand },
  { key: 'intensity', label: 'Human responsibility intensity', options: () => opts(['Very high', 'High', 'Medium', 'Low']), test: (r, v) => r.intensity === v },
  { key: 'evidence', label: 'Current employer evidence', options: () => opts(['Strong', 'Moderate', 'Weak', 'None found']), test: (r, v) => r.employerEvidence === v },
  { key: 'confidence', label: 'Forecast confidence', options: () => opts(['High', 'Medium', 'Low']), test: (r, v) => r.confidence === v },
  { key: 'horizon', label: 'Time horizon', options: () => opts(['2026–2027', '2028–2030', '2031+']), test: (r, v) => r.horizon === v },
  { key: 'career', label: 'Career implication', options: () => opts(['Enter', 'Specialize', 'Add complementary skills', 'Transition away', 'Watch, do not bet on it yet']), test: (r, v) => r.career === v },
  { key: 'level', label: 'Level', options: () => opts(['Entry', 'Intermediate', 'Specialist', 'Senior', 'Manager', 'Executive']), test: (r, v) => r.level === v },
  { key: 'capGroup', label: 'Capability family', options: () => Object.entries(CAP_GROUPS).map(([k, v]) => [k, `${k}. ${v}`]), test: (r, v) => r.caps.some((c) => CAPABILITIES[c - 1]?.group === v) },
  { key: 'cap', label: 'Human capability', options: () => CAPABILITIES.map((c) => [String(c.id), `${c.id}. ${c.name}`]), test: (r, v) => r.caps.includes(Number(v)) },
  { key: 'work', label: 'Work style', options: () => [['remote', 'Remote-friendly'], ['freelance', 'Freelance-friendly'], ['changer', 'Open to career changers'], ['noDegree', 'No degree needed']], test: (r, v) => Boolean(r[v as 'remote']) },
];

type Sort = 'relevance' | 'growth' | 'exposure' | 'name' | 'industry';
const GROW_N = { High: 2, Medium: 1, Low: 0 } as const;
const EXPO_N = { 'Very high': 3, High: 2, Moderate: 1, Low: 0 } as const;

// ---------- small pieces ----------

const impactClass = (r: Role) =>
  r.impact === 'Likely to expand' ? s.good : r.impact === 'Likely to contract' || r.impact === 'May disappear in some industries' ? s.bad : r.impact === 'Insufficient evidence' ? s.warn : s.neutral;

const LEVEL3 = { exposure: { Low: 1, Moderate: 2, High: 3, 'Very high': 3 }, evidence: { 'None found': 0, Weak: 1, Moderate: 2, Strong: 3 }, growth: { Low: 1, Medium: 2, High: 3 } } as const;

/** Three small bars: 0–3 filled. `tone` colours the filled bars. */
function Meter({ label, value, n, tone }: { label: string; value: string; n: number; tone: 'good' | 'bad' | 'warn' | 'ink' }) {
  return (
    <span className={s.meter} title={`${label}: ${value}`}>
      <span className={s.meterL}>{label}</span>
      <span className={s.bars} aria-label={`${label}: ${value}`}>
        {[1, 2, 3].map((k) => (
          <i key={k} className={k <= n ? s[`on_${tone}`] : ''} />
        ))}
      </span>
      <span className={s.meterV}>{value}</span>
    </span>
  );
}

function Trend({ r }: { r: Role }) {
  const up = r.impact === 'Likely to expand';
  const down = r.impact === 'Likely to contract' || r.impact === 'May disappear in some industries';
  const flat = r.impact === 'Relatively stable' || r.impact === 'Highly specialized';
  const cls = up ? s.good : down ? s.bad : flat ? s.neutral : s.warn;
  return (
    <span className={`${s.trend} ${cls}`} title={r.impact}>
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        {up ? <path d="M4 17L10 11l4 4 6-7M15 8h5v5" /> : down ? <path d="M4 7l6 6 4-4 6 7M15 16h5v-5" /> : flat ? <path d="M4 12h15M15 8l4 4-4 4" /> : <path d="M9 9a3 3 0 1 1 4 2.8c-.7.4-1 1-1 1.7V15M12 18.5v.5" />}
      </svg>
      {r.impact}
    </span>
  );
}

function TypeBadge({ r }: { r: Role }) {
  if (r.type === 'New') return <span className={`${s.badge} ${r.survival === 'Speculative' ? s.tSpec : s.tNew}`}>{r.survival === 'Speculative' ? 'SPECULATIVE' : '✦ NEW'}</span>;
  if (r.type === 'Evolved') return <span className={`${s.badge} ${s.tEvolved}`}>↗ EVOLVED</span>;
  if (r.type === 'Reclassified') return <span className={`${s.badge} ${s.tSpec}`}>ABSORBED</span>;
  return <span className={`${s.badge} ${s.tExisting}`}>EXISTING</span>;
}

function Tags({ r }: { r: Role }) {
  const exposureTone = r.exposure === 'Very high' || r.exposure === 'High' ? 'bad' : r.exposure === 'Moderate' ? 'warn' : 'good';
  return (
    <span className={s.vis}>
      <span className={`${s.tag} ${r.outcome === 'Displaced' || r.outcome === 'Compressed' ? s.bad : r.outcome === 'New demand' ? s.good : s.neutral}`}>{r.outcome}</span>
      <Trend r={r} />
      <Meter label="Exposure" value={r.exposure} n={LEVEL3.exposure[r.exposure]} tone={exposureTone} />
      <Meter label="Evidence" value={r.employerEvidence} n={LEVEL3.evidence[r.employerEvidence]} tone="ink" />
      <Meter label="Growth" value={r.growth} n={LEVEL3.growth[r.growth]} tone={r.growth === 'High' ? 'good' : r.growth === 'Medium' ? 'warn' : 'bad'} />
    </span>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className={s.sec}>
      <h4>{title}</h4>
      <div>{children}</div>
    </section>
  );
}

function Detail({ r }: { r: Role }) {
  return (
    <div className={s.detail}>
      {r.type === 'Reclassified' && (
        <p className={s.callout}>
          <b>Reclassified.</b> This was a candidate "new role" in version 1. The work is real, but existing employees are expected to absorb it, so it is not forecast as a separate job. It belongs to: <b>{r.host}</b>.
        </p>
      )}
      {r.formerTitle && (
        <p className={s.callout}>
          Version 1 called this <i>“{r.formerTitle}”</i>. That was a rename, not a new occupation, so the established title <b>{r.title}</b> is kept and the change is described below.
        </p>
      )}
      <div className={s.secGrid}>
        <Section title="Current work">{r.daily}</Section>
        <Section title="Automation exposure">
          <b>{r.exposure}.</b> Now: {r.automation.now}
          <br />
          By 2027: {r.automation.by2027}
          <br />
          By 2030: {r.automation.by2030}
        </Section>
        <Section title="Remaining human responsibilities">
          {r.human}. Needs independent checking: {r.verify}.
        </Section>
        <Section title="Workforce impact">
          <b>{r.impact}</b> · outcome: <b>{r.outcome}</b> · growth potential: {r.growth}.
          <span className={s.small}>Task automation ({r.exposure.toLowerCase()} exposure) and job numbers are judged separately. Many automatable tasks do not mean job loss when demand for the service grows.</span>
        </Section>
        <Section title="New value creation">
          {r.formerTitle ? `Responsibilities growing inside the role: ${r.human.toLowerCase()}.` : r.newDemand ? `New service or demand: ${r.human.toLowerCase()}.` : `Value shifts towards: ${r.human.toLowerCase()}.`}
        </Section>
        <Section title="Employer demand">
          {r.employer}. {r.dossier ? `Why they pay: ${r.dossier.whyPay}` : ''}
        </Section>
        <Section title="Future occupation">
          <b>{r.survival}</b>. {r.note}
        </Section>
        <Section title="Evidence">
          {r.posting && (
            <span className={s.observed}>
              <b>Observed:</b> {r.posting}
            </span>
          )}
          <span className={s.small}>
            <b>Background sources:</b> {r.baseEvidence}. Employer evidence rating: {r.employerEvidence}.
          </span>
        </Section>
        <Section title="Forecast confidence">
          <b>{r.confidence}</b>. Horizon: {r.horizon}. Responsibility intensity: {r.intensity}.
        </Section>
        <Section title="Hire or join">
          {r.type === 'Reclassified' ? (
            <>This is a skill inside {r.host}, not a separate role.</>
          ) : (
            <>
              <a className={s.act} href={`/pros?spec=${encodeURIComponent(r.title)}`}>Find {r.title} professionals →</a>
              <a className={s.act} href={`/submit?role=${encodeURIComponent(r.title)}`}>Add this role to a project →</a>
            </>
          )}
        </Section>
        <Section title="Career implications">
          <b>{r.career}.</b> {careerText(r)}
          <span className={s.small}>Entry path: {r.entry}</span>
        </Section>
      </div>
      {r.dossier && (r.type === 'New' || r.type === 'Evolved') && (
        <div className={s.dossier}>
          <h4>New-demand test</h4>
          <dl className={s.dl}>
            {(
              [
                ['1. What new problem creates the demand?', r.dossier.problem],
                ['2. Why is this bigger now?', r.dossier.whyNow],
                ['3. Who has the problem?', r.dossier.who],
                ['4. Why would they pay?', r.dossier.whyPay],
                ['5. Why can existing staff not absorb it?', r.dossier.whyNotAbsorbed],
                ['6. Tasks', r.dossier.tasks],
                ['7. Hiring environment', r.dossier.hiring],
                ['8. Current employer evidence', r.dossier.evidence],
                ['9. When could it be established?', r.dossier.when],
                ['10. Transition pathway', r.dossier.pathway],
              ] as [string, string][]
            ).map(([k, v]) => (
              <div key={k} className={s.dlRow}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      <p className={s.meta}>
        {r.industry} · {r.level} · capabilities: {r.caps.map(capName).join(', ')} · skills: {r.skills}
        {[r.remote && 'remote-friendly', r.freelance && 'freelance-friendly', r.changer && 'career changers', r.noDegree && 'no degree'].filter(Boolean).length > 0 &&
          ' · ' + [r.remote && 'remote-friendly', r.freelance && 'freelance-friendly', r.changer && 'career changers', r.noDegree && 'no degree'].filter(Boolean).join(', ')}
      </p>
    </div>
  );
}

function RoleItem({ r, rank, reason }: { r: Role; rank?: number; reason?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <li className={s.item}>
      <button type="button" className={s.itemHead} onClick={() => setOpen(!open)} aria-expanded={open}>
        {rank !== undefined && <span className={s.rank}>{rank}</span>}
        <span className={s.itemMain}>
          <span className={s.itemTitle}>
            {r.label} <TypeBadge r={r} />
          </span>
          <span className={s.itemSub}>
            {r.industry} · {r.type === 'Reclassified' ? `absorbed into ${r.host}` : r.human}
          </span>
          {reason && <span className={s.reason}>{reason}</span>}
          <Tags r={r} />
        </span>
        <span className={s.chev} aria-hidden>
          {open ? '−' : '+'}
        </span>
      </button>
      {open && <Detail r={r} />}
    </li>
  );
}

function csv(roles: Role[]) {
  const cols: [string, (r: Role) => unknown][] = [
    ['industry', (r) => r.industry], ['title', (r) => r.label], ['type', (r) => r.type], ['outcome', (r) => r.outcome], ['workforce_impact', (r) => r.impact],
    ['automation_exposure', (r) => r.exposure], ['growth_potential', (r) => r.growth], ['survival', (r) => r.survival], ['new_demand', (r) => r.newDemand],
    ['responsibility_intensity', (r) => r.intensity], ['employer_evidence', (r) => r.employerEvidence], ['confidence', (r) => r.confidence], ['horizon', (r) => r.horizon],
    ['career', (r) => r.career], ['absorbed_into', (r) => r.host ?? ''], ['former_v1_title', (r) => r.formerTitle ?? ''], ['ai_automates', (r) => r.ai],
    ['human_responsibility', (r) => r.human], ['verification', (r) => r.verify], ['current_work', (r) => r.daily], ['employers', (r) => r.employer], ['note', (r) => r.note ?? ''],
    ['observed_postings', (r) => r.posting ?? ''], ['capabilities', (r) => r.caps.map(capName).join('; ')],
  ];
  const esc = (v: unknown) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = [cols.map((c) => c[0]).join(','), ...roles.map((r) => cols.map((c) => esc(c[1](r))).join(','))];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = 'human-advantage-forecast.csv';
  a.click();
  URL.revokeObjectURL(a.href);
}

// ---------- database ----------

function Database() {
  const [q, setQ] = useState('');
  const [f, setF] = useState<Partial<Record<FKey, string>>>({});
  const [sort, setSort] = useState<Sort>('relevance');
  const [open, setOpen] = useState(false);
  const [fq, setFq] = useState('');
  const [shown, setShown] = useState(PAGE);
  const fqRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    try {
      const v = new URLSearchParams(window.location.search).get('q');
      if (v) setQ(v.slice(0, 80));
    } catch {
      /* ignore */
    }
  }, []);
  useEffect(() => {
    if (open) fqRef.current?.focus();
  }, [open]);

  const set = (k: FKey, v: string) => {
    setF((p) => {
      const n = { ...p, [k]: v || undefined };
      if (k === 'group') delete n.industry;
      if (k === 'capGroup') delete n.cap;
      return n;
    });
    setShown(PAGE);
  };

  const list = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const out = ROLES.filter((r) => {
      for (const d of FILTERS) {
        const v = f[d.key];
        if (v && !d.test(r, v)) return false;
      }
      if (!words.length) return true;
      const hay = `${r.label} ${r.existing} ${r.formerTitle ?? ''} ${r.host ?? ''} ${r.industry} ${r.ai} ${r.human} ${r.daily} ${r.skills} ${r.employer} ${r.note ?? ''}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
    const by: Record<Sort, (a: Role, b: Role) => number> = {
      relevance: (a, b) => {
        const t = q.trim().toLowerCase();
        if (!t) return a.id - b.id;
        const rank = (r: Role) => {
          const l = r.title.toLowerCase();
          return l === t ? 0 : l.startsWith(t) ? 1 : r.label.toLowerCase().includes(t) ? 2 : 3;
        };
        return rank(a) - rank(b) || a.id - b.id;
      },
      growth: (a, b) => GROW_N[b.growth] - GROW_N[a.growth] || a.title.localeCompare(b.title),
      exposure: (a, b) => EXPO_N[b.exposure] - EXPO_N[a.exposure] || a.title.localeCompare(b.title),
      name: (a, b) => a.title.localeCompare(b.title),
      industry: (a, b) => a.industry.localeCompare(b.industry) || a.id - b.id,
    };
    return [...out].sort(by[sort]);
  }, [q, f, sort]);

  // Filter search: show only filters whose label or options match; narrow options accordingly.
  const fqt = fq.trim().toLowerCase();
  const visibleFilters = FILTERS.map((d) => {
    let options = d.options();
    if (d.key === 'industry' && f.group) options = options.filter(([v]) => INDUSTRIES.find((i) => i.name === v)?.group === f.group);
    if (d.key === 'cap' && f.capGroup) options = options.filter(([v]) => CAPABILITIES[Number(v) - 1]?.group === f.capGroup);
    if (!fqt || d.label.toLowerCase().includes(fqt)) return { d, options };
    const hit = options.filter(([, t]) => t.toLowerCase().includes(fqt));
    return hit.length ? { d, options: hit } : null;
  }).filter((x): x is { d: FDef; options: [string, string][] } => x !== null);

  const active = Object.entries(f).filter(([, v]) => v) as [FKey, string][];
  const labelOf = (k: FKey, v: string) => {
    const d = FILTERS.find((x) => x.key === k)!;
    return `${d.label}: ${d.options().find(([o]) => o === v)?.[1] ?? v}`;
  };
  const counts = useMemo(() => {
    const c = { contract: 0, expand: 0, newRole: 0 };
    for (const r of list) {
      if (r.outcome === 'Displaced' || r.outcome === 'Compressed') c.contract++;
      if (r.impact === 'Likely to expand') c.expand++;
      if (r.type === 'New' || r.type === 'Evolved') c.newRole++;
    }
    return c;
  }, [list]);

  return (
    <div>
      <div className={s.searchRow}>
        <label className={s.bigSearch}>
          <span className={s.srOnly}>Search roles</span>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
            <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M20 20l-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            placeholder="Search 520 roles: nurse, audit, contract, robot, deepfake, electrician…"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setShown(PAGE);
            }}
          />
        </label>
        <button type="button" className={`${s.filterBtn} ${open ? s.filterBtnOn : ''}`} onClick={() => setOpen(!open)} aria-expanded={open}>
          Filters{active.length ? ` (${active.length})` : ''}
        </button>
      </div>

      {open && (
        <div className={s.filterPanel}>
          <div className={s.filterSearch}>
            <input ref={fqRef} type="search" placeholder="Search filters and options, e.g. contract, expand, evidence, nursing…" value={fq} onChange={(e) => setFq(e.target.value)} />
            {active.length > 0 && (
              <button type="button" className={s.linkBtn} onClick={() => setF({})}>
                Clear all
              </button>
            )}
          </div>
          {visibleFilters.length === 0 ? (
            <p className={s.empty}>No filter or option matches “{fq}”.</p>
          ) : (
            <div className={s.filterGrid}>
              {visibleFilters.map(({ d, options }) => (
                <label key={d.key} className={s.field}>
                  <span>{d.label}</span>
                  <select className={s.select} value={f[d.key] ?? ''} onChange={(e) => set(d.key, e.target.value)}>
                    <option value="">All</option>
                    {options.map(([v, t]) => (
                      <option key={v} value={v}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      {active.length > 0 && (
        <div className={s.chips}>
          {active.map(([k, v]) => (
            <button key={k} type="button" className={s.chip} onClick={() => set(k, '')} aria-label={`Remove ${labelOf(k, v)}`}>
              {labelOf(k, v)} ×
            </button>
          ))}
        </div>
      )}

      <div className={s.resultsBar}>
        <p className={s.count}>
          <b>{list.length}</b> roles · {counts.expand} expanding · {counts.contract} displaced or compressed · {counts.newRole} new or evolved
        </p>
        <div className={s.barRight}>
          <label className={s.inline}>
            Sort
            <select className={s.select} value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              <option value="relevance">Relevance</option>
              <option value="growth">Growth potential</option>
              <option value="exposure">Automation exposure</option>
              <option value="name">Name</option>
              <option value="industry">Industry</option>
            </select>
          </label>
          <button type="button" className={s.btn} onClick={() => csv(list)}>
            Export CSV
          </button>
        </div>
      </div>
      {list.length === 0 ? (
        <p className={s.empty}>No roles match. Remove a filter or change the search.</p>
      ) : (
        <ul className={s.list}>
          {list.slice(0, shown).map((r) => (
            <RoleItem key={r.id} r={r} />
          ))}
        </ul>
      )}
      {shown < list.length && (
        <button type="button" className={`${s.btn} ${s.more}`} onClick={() => setShown(shown + PAGE)}>
          Show {Math.min(PAGE, list.length - shown)} more of {list.length - shown}
        </button>
      )}
    </div>
  );
}

function Views() {
  const all = useMemo(() => views(), []);
  const [key, setKey] = useState(all[0].key);
  const [shown, setShown] = useState(60);
  const cur = all.find((v) => v.key === key) ?? all[0];
  const observed = cur.roles.filter((r) => r.employerEvidence === 'Strong' || r.employerEvidence === 'Moderate').length;
  return (
    <div>
      <div className={s.pills} role="tablist" aria-label="Research view">
        {all.map((v, i) => (
          <button key={v.key} type="button" role="tab" aria-selected={v.key === key} className={`${s.pill} ${v.key === key ? s.pillOn : ''}`} onClick={() => { setKey(v.key); setShown(60); }}>
            {i < 4 ? `${i + 1}. ` : ''}{v.name} ({v.roles.length})
          </button>
        ))}
      </div>
      <h3 className={s.h3}>{cur.name}</h3>
      <p className={s.note}>{cur.intro}</p>
      <p className={s.split}>
        <span className={s.good}>{observed} backed by observed evidence (strong or moderate)</span>
        <span className={s.warn}>{cur.roles.length - observed} projections (weak or no evidence)</span>
      </p>
      <ul className={s.list}>
        {cur.roles.slice(0, shown).map((r, i) => (
          <RoleItem key={r.id} r={r} rank={i + 1} reason={r.note} />
        ))}
      </ul>
      {shown < cur.roles.length && (
        <button type="button" className={`${s.btn} ${s.more}`} onClick={() => setShown(shown + 60)}>
          Show more ({cur.roles.length - shown})
        </button>
      )}
    </div>
  );
}

function Rankings() {
  const all = useMemo(() => lensRankings(), []);
  const [key, setKey] = useState(all[0].key);
  const cur = all.find((r) => r.key === key) ?? all[0];
  return (
    <div>
      <div className={s.pills} role="tablist" aria-label="Ranking">
        {all.map((r) => (
          <button key={r.key} type="button" role="tab" aria-selected={r.key === key} className={`${s.pill} ${r.key === key ? s.pillOn : ''}`} onClick={() => setKey(r.key)}>
            {r.name}
          </button>
        ))}
      </div>
      <h3 className={s.h3}>Top 50: {cur.name}</h3>
      <p className={s.note}>{cur.why}</p>
      <ul className={s.list}>
        {cur.roles.map((x, i) => (
          <RoleItem key={x.role.id} r={x.role} rank={i + 1} reason={x.reason} />
        ))}
      </ul>
    </div>
  );
}

function Top() {
  const list = useMemo(() => top100(), []);
  return (
    <div>
      <p className={s.note}>
        The 100 strongest opportunities to prepare for now. Roles are ranked by employment growth potential, then employer evidence, then how much human responsibility they carry. Contracting, absorbed and speculative roles are excluded. Open any role for its forecast, evidence and career implications.
      </p>
      <ul className={s.list}>
        {list.map((r, i) => (
          <RoleItem key={r.id} r={r} rank={i + 1} />
        ))}
      </ul>
    </div>
  );
}

function Capabilities() {
  return (
    <div>
      <p className={s.note}>
        AI can simulate many of these capabilities. What matters for jobs is whether a human must exercise them with real responsibility, consequences or trust. A capability alone does not create demand, and the forecast fields judge demand separately.
      </p>
      {(Object.keys(CAP_GROUPS) as CapGroup[]).map((g) => (
        <section key={g} className={s.capGroup}>
          <h3 className={s.h3}>
            {g}. {CAP_GROUPS[g]}
          </h3>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Capability</th>
                  <th>What AI can do, and where it struggles</th>
                  <th>What the human exercises</th>
                  <th>Roles</th>
                </tr>
              </thead>
              <tbody>
                {CAPABILITIES.filter((c) => c.group === g).map((c) => (
                  <tr key={c.id}>
                    <td>{c.id}</td>
                    <td><b>{c.name}</b></td>
                    <td>{c.ai}</td>
                    <td>{c.human}</td>
                    <td>{ROLES.filter((r) => r.caps.includes(c.id) && r.type !== 'Reclassified').length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}

function Method() {
  const sources: [string, string, string][] = [
    ['ILO, Generative AI and Jobs: a refined global index of occupational exposure', '2025 · global', 'Clerical support work is the most exposed group. Most exposed jobs are more likely to be transformed than eliminated. Used for the direction of exposure levels.'],
    ['Eloundou, Manning, Mishkin & Rock, "GPTs are GPTs"', '2023 (Science 2024) · US', 'Task-level exposure of US occupations to LLMs. Higher-wage, writing and programming tasks are most exposed.'],
    ['Anthropic Economic Index', '2025 · global usage data', 'Observed AI use concentrates in software and writing tasks, with augmentation more common than automation.'],
    ['OECD Employment Outlook 2023', 'OECD countries', 'AI exposure, job quality and the need for human oversight.'],
    ['WEF Future of Jobs Report 2025', 'Jan 2025 · employer survey', 'Expected fastest-growing and declining roles to 2030: clerical decline, care, trades and AI specialist growth. These are employer expectations, not observed outcomes.'],
    ['US BLS Employment Projections 2023–33 / O*NET', 'US', 'Projected declines (tellers, secretaries, bookkeeping clerks, customer service, underwriters, dental lab technicians) and growth (home health aides, nurse practitioners, solar installers, electricians).'],
    ['EU AI Act (Reg. 2024/1689)', 'EU · 2025–2027 phase-in', 'Human oversight (Art. 14), AI literacy (Art. 4), deployer and incident duties. These drive governance, audit and oversight demand.'],
    ['IEA, Energy and AI', '2025 · global', 'Data-centre electricity demand is projected to roughly double by 2030, which drives electricians, technicians, commissioning and interconnection work.'],
    ['Hui, Reshef & Zhou (2024)', 'Online freelance markets', 'Observed fall in writing and image-related freelance jobs and earnings after ChatGPT and image generators launched.'],
    ['ABA Formal Opinion 512', 'US · Jul 2024', 'Lawyers remain responsible for verifying AI output.'],
    ['ASCP vacancy surveys / CLIA', 'US', 'Chronic shortage of laboratory professionals. Lab directors and scientists hold validation and QC responsibility.'],
    ['US job-postings index (search snapshot)', '8 Nov 2026 · US', 'Observed postings for governance, red-teaming, evaluation, forward-deployed, remote-assistance, AI-assurance, lab-automation, clinical-AI, AI-trainer and synthetic-media work. Counts are keyword matches, not title counts.'],
  ];
  return (
    <div className={s.method}>
      <h3 className={s.h3}>How this version forecasts</h3>
      <ul className={s.bullets}>
        <li><b>Four outcomes.</b> <i>Displaced</i>: most valuable tasks are automated and jobs contract sharply. <i>Compressed</i>: the profession remains, but with fewer people. <i>Transformed</i>: same profession, different core responsibilities. <i>New demand</i>: new problems create new work.</li>
        <li><b>No "AI" in job titles.</b> Version 1 renamed {STATS.renamed} existing jobs (for example "AI-Assisted Software Engineer"). They now keep their established titles and show how the work changes. The withdrawn name is recorded on each role.</li>
        <li><b>Arrows only for real specializations.</b> Only {STATS.evolved} evolved roles remain, each with separate employer demand (for example Model Validator → Model Risk Manager (AI), Laboratory Scientist → Laboratory Automation Validation Specialist).</li>
        <li><b>The absorption test.</b> {STATS.reclassified} candidate "new roles" were reclassified because existing employees would absorb the work. They stay visible under Research views → Challenged candidates.</li>
        <li><b>Task automation is not job elimination.</b> Automation exposure and workforce impact are separate fields. Radiologists have high task exposure and growing demand. Bank tellers keep human tasks but are contracting.</li>
        <li><b>High human responsibility is not high demand.</b> Responsibility intensity and growth potential are scored separately.</li>
        <li><b>No invented percentages.</b> Exposure uses four qualitative levels anchored to the research below. Where evidence conflicts (translators, truck drivers), the role says so and confidence is lowered.</li>
      </ul>

      <h3 className={s.h3}>{LAB_CASE.title}</h3>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <tbody>
            {LAB_CASE.steps.map(([qq, a]) => (
              <tr key={qq}>
                <td style={{ width: '32%' }}><b>{qq}</b></td>
                <td>{a}</td>
              </tr>
            ))}
            <tr>
              <td><b>Observed evidence</b></td>
              <td>{POSTINGS.labAutomation}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3 className={s.h3}>Observed employer evidence (job postings)</h3>
      <p>Checked on 8 November 2026 against a US job-postings index. These postings confirm that work is being hired for. They do not measure the size of the market.</p>
      <ul className={s.bullets}>
        {Object.entries(POSTINGS).map(([k, v]) => (
          <li key={k}>{v}</li>
        ))}
      </ul>

      <h3 className={s.h3}>Sources and what they establish</h3>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr>
              <th>Source</th>
              <th>Date / geography</th>
              <th>What it establishes</th>
            </tr>
          </thead>
          <tbody>
            {sources.map(([a, b, c]) => (
              <tr key={a}>
                <td><b>{a}</b></td>
                <td>{b}</td>
                <td>{c}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className={s.h3}>Limits</h3>
      <p>
        Workforce impact, exposure and growth are qualitative expert judgments informed by the sources above, mostly from a US/EU/UK viewpoint. Only the postings snapshot is current market observation, and it is US-only. Projections are labelled as such and should be re-checked as evidence changes.
      </p>
    </div>
  );
}

export function HumanJobsBrowser() {
  const [tab, setTab] = useState<Tab>('db');
  return (
    <div className={s.root}>
      <header className={s.hero}>
        <p className={s.eyebrow}>Research volume 2 · labour-market forecast</p>
        <h1 className={s.h1}>What work will exist, who will pay for it, and how many people it needs</h1>
        <p className={s.lede}>
          {STATS.roles} roles across {STATS.industries} industries, each classified as displaced, compressed, transformed or new demand. Each has a workforce-impact forecast, automation exposure and the evidence behind it. Real titles are kept and weak "new jobs" are challenged.
        </p>
        <div className={s.stats}>
          <div><b>{STATS.expanding}</b><span>likely to expand</span></div>
          <div><b>{STATS.contracting}</b><span>displaced or compressed</span></div>
          <div><b>{STATS.existing}</b><span>existing titles kept</span></div>
          <div><b>{STATS.evolved}</b><span>genuine specializations</span></div>
          <div><b>{STATS.newRoles}</b><span>new-demand candidates</span></div>
          <div><b>{STATS.reclassified}</b><span>reclassified as absorbed</span></div>
        </div>
      </header>
      <nav className={s.tabs} role="tablist" aria-label="Sections">
        {TABS.map(([k, t]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={`${s.tab} ${tab === k ? s.tabOn : ''}`} onClick={() => setTab(k)}>
            {t}
          </button>
        ))}
      </nav>
      {tab === 'db' && <Database />}
      {tab === 'views' && <Views />}
      {tab === 'rank' && <Rankings />}
      {tab === 'top' && <Top />}
      {tab === 'caps' && <Capabilities />}
      {tab === 'method' && <Method />}
    </div>
  );
}
