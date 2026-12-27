'use client';
import { PayTrust, CheckoutOverlay } from './PayTrust.tsx';
// Publish a project in three steps: 1 the team (templates, any number of roles, each with its own pay, requirements and
// instructions, the working order, optional HR organiser) → 2 the project → 3 review and publish.
// The team budget is the sum of the roles. Every role is paid; big budgets start with a deposit.
import { useActionState, useEffect, useMemo, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { lensFor, CATEGORIES, DEFAULT_MODE, ROLES, STAGES, defaultEvidence, money, type RoleKey } from '@/lib/roles.ts';
import { createTableAction } from '@/app/actions/tables.ts';
import { shrinkImage } from './ImagePicker.tsx';
import { floorFor } from '@/lib/pricing.ts';
import { MIN_BUDGET_CENTS, MIN_SEATS, depositFor, feesFor, splitBudget, type FeeTier, type Tier } from '@/lib/budget.ts';
import { COUNTRIES } from '@/lib/countries.ts';
import { LEAD_ROLE, POPULAR_TEMPLATES, TEAM_TEMPLATES, type TeamTemplate } from '@/lib/teamTemplates.ts';
import { RoundTableSvg } from './RoundTable.tsx';
import { MiniTable } from './MiniTable.tsx';
import { RoleSearch } from './RoleSearch.tsx';
import { IChevronDown, IHr, IPlus, ISearch } from './Icons.tsx';
import { CapSearch } from './human/CapSearch.tsx';

const MAX_SKILLS = 8;

const STEP_NAMES = ['Team', 'Project', 'Review'];
const MAX_BYTES = 5 * 1024 * 1024;
const BRIEF_MAX = 280;

interface Draft {
  name: string;
  tagline: string;
  url: string;
  imageId: string | null;
  description: string;
  category: string;
  audience: string;
  stage: string;
  question: string;
  instructions: string;
  competitors: string;
  testScope: string;
  deadlineDays: number;
  visibility: 'public' | 'private';
  anonymous: boolean;
  clientCountry: string;
}

interface TeamRole {
  uid: string;
  title: string;
  role: RoleKey;
  /** true when the title is one of the core roles (sent without a label). */
  core: boolean;
  pricing: 'fixed' | 'hourly';
  price: string;
  rate: string;
  hours: string;
  requirements: string;
  responsibilities: string;
  hr?: boolean;
  /** Human skills for this seat: auto-added from the role, plus any the client activates. */
  skills: { id: string; name: string; auto?: boolean }[];
  suggested: { id: string; name: string }[];
  loaded: boolean;
  owns?: string;
  reviews?: string;
  after?: string;
}

function Publish() {
  const { pending } = useFormStatus();
  return (
    <button className="btn btn-ink btn-lg" type="submit" disabled={pending}>
      {pending ? 'Publishing…' : 'Publish project'}
    </button>
  );
}

export interface WizardInitial {
  draft: Partial<Draft>;
  roles: RoleKey[];
  cents: number[];
  specials?: {
    label: string;
    role: RoleKey;
    cents?: number;
    requirements?: string;
    responsibilities?: string;
    skills?: { id: string; name: string }[];
  }[];
  workOrder: 'parallel' | 'sequential';
  budgetCents?: number;
}

export interface WizardRules {
  maxSeats: number;
  presets: number[];
  tiers: Tier[];
  hasCustom: boolean;
  depositAboveCents: number;
  depositPercent: number;
}

let uidN = 0;
const uid = () => `r${Date.now().toString(36)}${(uidN++).toString(36)}`;
const coreKeyOf = (title: string) => (Object.keys(ROLES) as RoleKey[]).find((k) => ROLES[k].name.toLowerCase() === title.toLowerCase());

function makeRole(title: string, cents = 0, responsibilities = '', hr = false): TeamRole {
  const core = coreKeyOf(title);
  return { uid: uid(), title, role: core ?? lensFor(title), core: Boolean(core), pricing: 'fixed', price: cents ? String(cents / 100) : '', rate: '', hours: '', requirements: '', responsibilities, hr, skills: [], suggested: [], loaded: false };
}

/** Requirements and instructions travel in the seat's criteria (shown to the professional as "Approved when"). */
function criteriaOf(r: TeamRole): string {
  const parts = [];
  if (r.requirements.trim()) parts.push(`Requirements: ${r.requirements.trim()}`);
  if (r.responsibilities.trim()) parts.push(`Responsibilities: ${r.responsibilities.trim()}`);
  return parts.join('\n').slice(0, 600);
}

export function SubmitWizard({ minCents, feeTiers, minHourlyCents, rules, country, initial, specs = [], preRole }: { minCents: number; feeTiers: FeeTier[]; minHourlyCents: number; rules: WizardRules; country: string; initial?: WizardInitial; specs?: string[]; preRole?: string }) {
  const MAX = rules.maxSeats;
  const titles = useMemo(() => {
    const core = (Object.keys(ROLES) as RoleKey[]).map((k) => ROLES[k].name);
    const seen = new Set<string>();
    return [...core, ...specs].filter((t) => (seen.has(t.toLowerCase()) ? false : (seen.add(t.toLowerCase()), true))).sort((a, b) => a.localeCompare(b));
  }, [specs]);

  const [team, setTeam] = useState<TeamRole[]>(() => {
    const out: TeamRole[] = [];
    if (initial) {
      initial.roles.forEach((k, i) => out.push(makeRole(ROLES[k].name, initial.cents[i] ?? 0)));
      (initial.specials ?? []).forEach((s) => {
        const base = makeRole(s.label, s.cents ?? 0, s.responsibilities ?? '');
        out.push({
          ...base,
          role: s.role,
          requirements: s.requirements ?? '',
          skills: s.skills?.length ? s.skills.map((sk) => ({ ...sk, auto: true })) : [],
          loaded: Boolean(s.skills?.length),
        });
      });
    }
    if (preRole) out.push(makeRole(preRole));
    return out;
  });
  const [template, setTemplate] = useState<string>('own');
  const [tplQ, setTplQ] = useState('');
  const [leadNote, setLeadNote] = useState(false);
  const [sequential, setSequential] = useState<boolean>(initial?.workOrder === 'sequential');
  const STEP_KEYS = ['team', 'project', 'review'];
  const [step, setStepRaw] = useState(0);
  const setStep = (v: number | ((s: number) => number)) => {
    const n = typeof v === 'function' ? v(step) : v;
    if (n === step) return;
    const u = new URL(window.location.href);
    u.searchParams.set('step', STEP_KEYS[n]);
    window.history.pushState({ step: n }, '', u.toString());
    window.scrollTo({ top: 0 });
    setStepRaw(n);
  };
  // Each step has its own address (?step=team|project|review); Back/Forward move between steps.
  useEffect(() => {
    const u = new URL(window.location.href);
    if (!u.searchParams.get('step')) {
      u.searchParams.set('step', 'team');
      window.history.replaceState({ step: 0 }, '', u.toString());
    }
    const onPop = () => {
      const k = new URL(window.location.href).searchParams.get('step');
      setStepRaw(Math.max(0, STEP_KEYS.indexOf(k ?? 'team')));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [payFull, setPayFull] = useState(false);
  const [totalDraft, setTotalDraft] = useState('');
  const [spin, setSpin] = useState({ rot: 0, lit: null as number | null });
  const [problem, setProblem] = useState<string | null>(null);
  const [openBrief, setOpenBrief] = useState<string | null>(null);
  const [idem] = useState(() => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID().replace(/-/g, '') : String(Math.random()).slice(2) + Date.now()));
  const [shot, setShot] = useState<{ url: string; name: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [d, setD] = useState<Draft>({
    name: '', tagline: '', url: '', imageId: null, description: '', category: '', audience: '', stage: '',
    question: '', instructions: '', competitors: '', testScope: '', deadlineDays: 7, visibility: 'public', anonymous: false, clientCountry: country,
    ...(initial?.draft ?? {}),
  });
  const [state, action] = useActionState(createTableAction, {});
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const patch = (id: string, p: Partial<TeamRole>) => setTeam((t) => t.map((r) => (r.uid === id ? { ...r, ...p } : r)));

  const [openSkills, setOpenSkills] = useState<string | null>(null);
  // Each new role gets its human skills: the essential ones are added automatically, the rest are suggestions.
  useEffect(() => {
    for (const r of team.filter((x) => !x.loaded)) {
      patch(r.uid, { loaded: true });
      fetch(`/api/human/suggest?title=${encodeURIComponent(r.title)}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((j: { auto: { id: string; name: string }[]; suggested: { id: string; name: string }[]; owns?: string; reviews?: string; after?: string } | null) => {
          if (!j) return;
          setTeam((t) =>
            t.map((x) =>
              x.uid === r.uid ? { ...x, skills: x.skills.length ? x.skills : j.auto.map((a) => ({ ...a, auto: true })), suggested: j.suggested, owns: j.owns, reviews: j.reviews, after: j.after } : x,
            ),
          );
        })
        .catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [team]);
  const addSkill = (id: string, s: { id: string; name: string }) => setTeam((t) => t.map((r) => (r.uid === id && r.skills.length < MAX_SKILLS && !r.skills.some((k) => k.id === s.id) ? { ...r, skills: [...r.skills, s] } : r)));
  const dropSkill = (id: string, skill: string) => setTeam((t) => t.map((r) => (r.uid === id ? { ...r, skills: r.skills.filter((k) => k.id !== skill) } : r)));

  const centsOf = (r: TeamRole) => (r.pricing === 'hourly' ? Math.round(Math.round((Number(r.rate) || 0) * 100) * (Number(r.hours) || 0)) : Math.round((Number(r.price) || 0) * 100));
  const cents = team.map(centsOf);
  const budget = cents.reduce((a, b) => a + b, 0);
  const { feeCents: fee, totalCents: total, feePercent } = splitBudget(budget, feeTiers);
  const proFeePercent = feesFor(budget, feeTiers).proPct;
  const deposit = depositFor(total, { depositAboveCents: rules.depositAboveCents, depositPercent: rules.depositPercent, tiers: rules.tiers, custom: rules.hasCustom ? { url: 'x', productId: 'x' } : null });
  const hasHr = team.some((r) => r.hr);
  // Budget first: share a total across the roles, in proportion to what each role has now (evenly if nothing is set).
  const spread = (raw = totalDraft) => {
    const want = Math.round((Number(raw.replace(/[^0-9.]/g, '')) || 0) * 100);
    if (!want || !team.length) return;
    const weights = team.map((r) => centsOf(r) || 1);
    const sum = weights.reduce((a, b) => a + b, 0);
    let left = Math.floor(want / 100);
    const parts = weights.map((w, i) => {
      if (i === weights.length - 1) return left;
      const v = Math.max(1, Math.floor(((want / 100) * w) / sum));
      left -= v;
      return v;
    });
    setTeam((t) => t.map((r, i) => (r.pricing === 'hourly' ? { ...r, hours: String(Math.max(1, Math.round(parts[i] / (Number(r.rate) || 40)))) } : { ...r, price: String(parts[i]) })));
  };
  // The bottle on the preview: flexible order spins to a random seat; in order it steps round the table clockwise.
  useEffect(() => {
    if (step !== 0 || team.length < 1) return;
    const n = team.length;
    const t = setInterval(() => {
      setSpin((cur) => {
        const from = cur.lit ?? -1;
        const to = sequential ? (from + 1) % n : Math.floor(Math.random() * n);
        const base = cur.rot - (((cur.rot % 360) + 360) % 360);
        let rot = base + (360 / n) * to;
        if (rot <= cur.rot) rot += 360;
        if (!sequential) rot += 720;
        return { rot, lit: to };
      });
    }, sequential ? 2600 : 4200);
    return () => clearInterval(t);
  }, [step, team.length, sequential]);
  const hasBreaker = team.some((r) => r.role === 'breaker');

  const addRole = (title: string, c = 0, resp = '') => {
    if (team.length >= MAX) return setProblem(`A project can have up to ${MAX} roles.`);
    if (team.some((r) => r.title.toLowerCase() === title.toLowerCase())) return;
    setProblem(null);
    setTeam((t) => [...t, makeRole(title, c, resp)]);
  };
  const applyTemplate = (key: string) => {
    setTemplate(key);
    if (key === 'own') return setTeam((t) => t.filter((r) => r.hr));
    const tp = TEAM_TEMPLATES.find((x) => x.key === key)!;
    setSequential(tp.sequential);
    setTeam((t) => {
      const lead = t.filter((r) => r.hr);
      return [...lead, ...tp.roles.filter((r) => !lead.some((l) => l.title === r.title)).map((r) => makeRole(r.title, r.cents, r.responsibilities))];
    });
  };
  const toggleHr = () => {
    const on = team.some((r) => r.hr);
    setTeam((t) => (on ? t.filter((r) => !r.hr) : [makeRole(LEAD_ROLE.title, LEAD_ROLE.cents, LEAD_ROLE.responsibilities, true), ...t.filter((r) => r.title !== LEAD_ROLE.title)]));
    if (!on) setLeadNote(true);
  };
  const tplMatches = TEAM_TEMPLATES.filter((t) => !tplQ.trim() || `${t.name} ${t.roles.map((r) => r.title).join(' ')}`.toLowerCase().includes(tplQ.trim().toLowerCase()));
  const tplCard = (t: TeamTemplate, big = false) => (
    <button key={t.key} type="button" role="radio" aria-checked={template === t.key} className={`tb-tpl${big ? ' tb-tpl-big' : ''}${template === t.key ? ' on' : ''}`} onClick={() => applyTemplate(t.key)}>
      <MiniTable seats={t.roles.map((r) => ({ name: r.title, open: true }))} size={big ? 84 : 64} prices={false} />
      <span className="tb-tpl-t">
        <b>{t.name}</b>
        <span>{t.roles.map((r) => r.title).join(' · ')}</span>
        <i>
          {t.roles.length} roles · {t.sequential ? 'In order' : 'Flexible'}
        </i>
      </span>
    </button>
  );
  const move = (i: number, dir: -1 | 1) =>
    setTeam((t) => {
      const j = i + dir;
      if (j < 0 || j >= t.length) return t;
      const c = [...t];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });

  const upload = async (f: File | undefined) => {
    if (!f) return;
    setProblem(null);
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(f.type)) return setProblem('Upload a PNG, JPG, WebP or GIF.');
    if (f.size > MAX_BYTES) return setProblem('That file is over 5 MB.');
    setUploading(true);
    try {
      const blob = await shrinkImage(f);
      const fd = new FormData();
      fd.append('file', blob, f.name);
      const res = await fetch('/api/uploads', { method: 'POST', body: fd });
      const j = (await res.json().catch(() => ({}))) as { id?: string; url?: string; error?: string };
      if (!res.ok || !j.id) setProblem(j.error ?? 'Upload failed. Try again.');
      else {
        set('imageId', j.id);
        setShot({ url: j.url!, name: f.name });
      }
    } catch {
      setProblem('Upload failed. Try again.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const check = (s: number): string | null => {
    if (s === 0) {
      if (team.length < MIN_SEATS) return `Add at least ${MIN_SEATS} roles (${team.length} so far).`;
      if (team.length > MAX) return `Up to ${MAX} roles.`;
      for (let i = 0; i < team.length; i++) {
        const r = team[i];
        if (cents[i] < minCents) return `${r.title}: set a price of at least ${money(minCents)}.`;
        if (r.pricing === 'hourly') {
          if (minHourlyCents > 0 && Math.round((Number(r.rate) || 0) * 100) < minHourlyCents) return `${r.title}: at least ${money(minHourlyCents)} an hour.`;
        } else if (minHourlyCents > 0 && cents[i] < floorFor(r.role, minHourlyCents)) return `${r.title}: at least ${money(floorFor(r.role, minHourlyCents))} for this role.`;
      }
      if (budget < MIN_BUDGET_CENTS) return `The minimum budget is ${money(MIN_BUDGET_CENTS)}.`;
    }
    if (s === 1) {
      if (!d.name.trim()) return 'Add a project title.';
      if (d.description.trim().length < 20) return 'Describe the project in a few sentences (20 characters or more).';
      if (d.url.trim()) {
        try {
          const u = new URL(/^https?:\/\//i.test(d.url.trim()) ? d.url.trim() : `https://${d.url.trim()}`);
          if (!u.hostname.includes('.')) return 'That link does not look right. Paste the full address, like https://example.com.';
        } catch {
          return 'That link does not look right. Paste the full address, like https://example.com.';
        }
      }
      if (hasBreaker && !d.url.trim()) return 'Security testing needs a link to the product (it must be on your own domain).';
    }
    return null;
  };

  const next = () => {
    if (uploading) return;
    const p = check(step);
    setProblem(p);
    if (!p) setStep((s) => Math.min(2, s + 1));
  };

  const payload = JSON.stringify({
    ...d,
    url: d.url.trim(),
    imageId: d.imageId,
    payFull,
    workOrder: sequential ? 'sequential' : 'parallel',
    keepOrder: true,
    budgetCents: budget,
    seats: team.map((r, i) => ({
      role: r.role,
      label: r.core ? '' : r.title,
      rewardCents: cents[i],
      mode: DEFAULT_MODE,
      evidence: defaultEvidence(r.role),
      criteria: criteriaOf(r),
      humanSkills: r.skills.map((k) => k.id),
      ...(r.pricing === 'hourly' ? { pricing: 'hourly', hourlyRateCents: Math.round((Number(r.rate) || 0) * 100), maxHours: Number(r.hours) || 0 } : {}),
    })),
  });

  const summary = (
    <div className="tb-sum">
      <span>
        <b>{team.length}</b> roles
      </span>
      <span>
        Team <b>{money(budget)}</b>
      </span>
      <span>
        Fee {feePercent}% <b>{money(fee)}</b>
      </span>
      <span className="tb-sum-total">
        You pay <b>{money(total)}</b>
      </span>
    </div>
  );

  return (
    <div className="tb">
      <ol className="tb-steps" aria-label="Progress">
        {STEP_NAMES.map((n, i) => (
          <li key={n} aria-current={i === step ? 'step' : undefined} className={i < step ? 'done' : ''}>
            <span>{i + 1}</span>
            {n}
          </li>
        ))}
      </ol>

      {step === 0 ? (
        <div className="tb-cols">
        <div className="tb-body">
          <h1 className="tb-h">Build your team</h1>

          <section className="tb-block">
            <h2 className="tb-label">Popular templates</h2>
            <div className="tb-popular" role="radiogroup" aria-label="Popular templates">
              {POPULAR_TEMPLATES.map((t) => tplCard(t, true))}
            </div>
            <div className="tb-tpl-bar">
              <h2 className="tb-label">All templates</h2>
              <label className="tb-tpl-search">
                <ISearch size={16} />
                <input value={tplQ} onChange={(e) => setTplQ(e.target.value)} placeholder="Search templates" aria-label="Search templates" />
              </label>
            </div>
            <div className="tb-slider" role="radiogroup" aria-label="Templates">
              <button type="button" role="radio" aria-checked={template === 'own'} className={`tb-tpl tb-own${template === 'own' ? ' on' : ''}`} onClick={() => applyTemplate('own')}>
                <span className="tb-own-ico">
                  <IPlus size={22} />
                </span>
                <span className="tb-tpl-t">
                  <b>Create your own table</b>
                  <span>Pick every role yourself</span>
                </span>
              </button>
              {tplMatches.map((t) => tplCard(t))}
              {!tplMatches.length ? <p className="tb-hint" style={{ alignSelf: 'center' }}>No template matches. Create your own table.</p> : null}
            </div>
          </section>

          <section className="tb-block">
            <div className="tb-row-head">
              <h2 className="tb-label">Roles</h2>
              <div className="seg" role="radiogroup" aria-label="Working order">
                <button type="button" role="radio" aria-checked={!sequential} onClick={() => setSequential(false)}>
                  Flexible order
                </button>
                <button type="button" role="radio" aria-checked={sequential} onClick={() => setSequential(true)}>
                  In order
                </button>
              </div>
            </div>
            <p className="tb-hint">{sequential ? 'Each role starts after the one above it is approved.' : 'Professionals join and start in any order.'}</p>
            <div className="tb-total">
              <label>
                <span>Total budget</span>
                <span className="tb-money tb-money-lg">
                  <span aria-hidden="true">$</span>
                  <input
                    inputMode="decimal"
                    value={totalDraft}
                    placeholder={budget ? String(budget / 100) : 'Min 25'}
                    onChange={(e) => setTotalDraft(e.target.value.replace(/[^0-9.]/g, '').slice(0, 9))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        spread();
                      }
                    }}
                    aria-label="Total budget in dollars"
                  />
                </span>
              </label>
              <button type="button" className="btn btn-sm" onClick={() => spread()} disabled={!team.length || !totalDraft}>
                Spread across roles
              </button>
              <i>Then adjust any role. Now: {money(budget)}</i>
            </div>
            <RoleSearch titles={titles} onAdd={(t) => addRole(t)} exclude={team.map((r) => r.title)} disabled={team.length >= MAX} />

            {team.length ? (
              <ol className="tb-roles">
                {team.map((r, i) => {
                  const briefOpen = openBrief === r.uid;
                  return (
                    <li key={r.uid} className="tb-role">
                      <div className="tb-role-top">
                        <span className="tb-n">{i + 1}</span>
                        <span className="tb-role-t">
                          <b>{r.title}</b>
                          {r.hr ? <i>Picks the roles and organises the team</i> : null}
                        </span>
                        <div className="seg seg-sm" role="radiogroup" aria-label={`${r.title} pay type`}>
                          <button type="button" role="radio" aria-checked={r.pricing === 'fixed'} onClick={() => patch(r.uid, { pricing: 'fixed' })}>
                            Fixed
                          </button>
                          <button type="button" role="radio" aria-checked={r.pricing === 'hourly'} onClick={() => patch(r.uid, { pricing: 'hourly', rate: r.rate || '40', hours: r.hours || String(Math.max(1, Math.round((centsOf(r) || 4000) / 4000))) })}>
                            Hourly
                          </button>
                        </div>
                        {r.pricing === 'fixed' ? (
                          <label className="tb-money">
                            <span aria-hidden="true">$</span>
                            <input inputMode="decimal" value={r.price} placeholder="0" onChange={(e) => patch(r.uid, { price: e.target.value.replace(/[^0-9.]/g, '').slice(0, 9) })} aria-label={`${r.title} price in dollars`} />
                          </label>
                        ) : (
                          <span className="tb-hourly">
                            <label className="tb-money">
                              <span aria-hidden="true">$</span>
                              <input inputMode="decimal" value={r.rate} onChange={(e) => patch(r.uid, { rate: e.target.value.replace(/[^0-9.]/g, '').slice(0, 7) })} aria-label={`${r.title} hourly rate`} />
                              <em>/h</em>
                            </label>
                            <label className="tb-money tb-hours">
                              <input inputMode="decimal" value={r.hours} onChange={(e) => patch(r.uid, { hours: e.target.value.replace(/[^0-9.]/g, '').slice(0, 5) })} aria-label={`${r.title} maximum hours`} />
                              <em>h max</em>
                            </label>
                          </span>
                        )}
                        <span className="tb-role-actions">
                          <button type="button" className="tb-icon" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${r.title} up`}>
                            ↑
                          </button>
                          <button type="button" className="tb-icon" onClick={() => move(i, 1)} disabled={i === team.length - 1} aria-label={`Move ${r.title} down`}>
                            ↓
                          </button>
                          <button type="button" className="tb-icon" onClick={() => setTeam((t) => t.filter((x) => x.uid !== r.uid))} aria-label={`Remove ${r.title}`}>
                            ×
                          </button>
                        </span>
                      </div>
                      <div className="tb-hs">
                        <span className="tb-hs-k" title="Human capabilities this seat asks for. Shown to professionals next to the role.">Human skills</span>
                        <ul className="tb-hs-list">
                          {r.skills.map((k) => (
                            <li key={k.id} className={k.auto ? 'auto' : ''} title={k.auto ? 'Added automatically for this role' : 'Added by you'}>
                              {k.name}
                              <button type="button" onClick={() => dropSkill(r.uid, k.id)} aria-label={`Remove ${k.name}`}>
                                ×
                              </button>
                            </li>
                          ))}
                          {!r.skills.length ? <li className="tb-hs-none">{r.loaded ? 'None yet' : 'Loading…'}</li> : null}
                        </ul>
                        <button type="button" className={`tb-hs-add${openSkills === r.uid ? ' on' : ''}`} onClick={() => setOpenSkills(openSkills === r.uid ? null : r.uid)} aria-expanded={openSkills === r.uid}>
                          {openSkills === r.uid ? 'Done' : 'Add'} <IChevronDown size={14} />
                        </button>
                      </div>
                      {openSkills === r.uid ? (
                        <div className="tb-hs-panel">
                          {r.suggested.filter((x) => !r.skills.some((k) => k.id === x.id)).length ? (
                            <div className="tb-hs-sugg">
                              <span>Often needed for {r.title}</span>
                              {r.suggested
                                .filter((x) => !r.skills.some((k) => k.id === x.id))
                                .map((x) => (
                                  <button key={x.id} type="button" onClick={() => addSkill(r.uid, x)} disabled={r.skills.length >= MAX_SKILLS}>
                                    + {x.name}
                                  </button>
                                ))}
                            </div>
                          ) : null}
                          <CapSearch placeholder="Search 570+ human capabilities" exclude={r.skills.map((k) => k.id)} disabled={r.skills.length >= MAX_SKILLS} onPick={(c) => addSkill(r.uid, { id: c.id, name: c.name })} />
                          <p className="tb-hint" style={{ margin: 0 }}>
                            Up to {MAX_SKILLS}. Professionals see these next to the role, so they know what judgment, care or responsibility the seat needs, not just the job title.
                          </p>
                        </div>
                      ) : null}
                      <button type="button" className={`tb-brief-toggle${briefOpen ? ' on' : ''}`} onClick={() => setOpenBrief(briefOpen ? null : r.uid)} aria-expanded={briefOpen}>
                        {r.requirements || r.responsibilities ? 'Edit brief' : 'Contribution, requirements and instructions'}
                        <IChevronDown size={15} />
                        {!briefOpen && (r.requirements || r.responsibilities) ? <span className="tb-brief-peek">{r.responsibilities || r.requirements}</span> : null}
                      </button>
                      {briefOpen ? (
                        <div className="tb-brief">
                          {r.owns || r.reviews ? (
                            <dl className="tb-contrib">
                              {r.owns ? (
                                <div>
                                  <dt>Main responsibility</dt>
                                  <dd>{r.owns}</dd>
                                </div>
                              ) : null}
                              <div>
                                <dt>Expected deliverable</dt>
                                <dd>{ROLES[r.role].deliverable}</dd>
                              </div>
                              {r.reviews ? (
                                <div>
                                  <dt>Review responsibility</dt>
                                  <dd>{r.reviews}</dd>
                                </div>
                              ) : null}
                              {r.after && team.length > 1 ? (
                                <div>
                                  <dt>Works with the team</dt>
                                  <dd>{r.after}</dd>
                                </div>
                              ) : null}
                            </dl>
                          ) : null}
                          <label className="field">
                            <span className="label">Requirements</span>
                            <textarea className="textarea" rows={2} maxLength={BRIEF_MAX} value={r.requirements} placeholder="Skills, tools, experience, language…" onChange={(e) => patch(r.uid, { requirements: e.target.value })} />
                          </label>
                          <label className="field">
                            <span className="label">Responsibilities and instructions</span>
                            <textarea className="textarea" rows={2} maxLength={BRIEF_MAX} value={r.responsibilities} placeholder="What this person delivers and how" onChange={(e) => patch(r.uid, { responsibilities: e.target.value })} />
                          </label>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="tb-empty">Pick a template or search for roles. You can add more roles later.</p>
            )}
          </section>

          <button type="button" className={`tb-hr${hasHr ? ' on' : ''}`} onClick={toggleHr} aria-pressed={hasHr}>
            <IHr size={22} />
            <span>
              <b>Let a Project Manager build the team</b>
              <i>They plan the work, pick the right roles and organise everyone for you</i>
            </span>
            <em>{hasHr ? 'Added' : 'Add'}</em>
          </button>
          {leadNote ? (
            <div className="tb-modal" role="dialog" aria-modal="true" aria-labelledby="lead-t" onClick={() => setLeadNote(false)}>
              <div className="tb-modal-box" onClick={(e) => e.stopPropagation()}>
                <span className="tb-modal-ico">
                  <IHr size={26} />
                </span>
                <h3 id="lead-t">Project Manager added first</h3>
                <p>The Project Manager starts before everyone else. They read your brief, choose and adjust the other roles, invite professionals, set the order and keep the team on schedule.</p>
                <p className="muted">You can still add or remove roles yourself at any time.</p>
                <button type="button" className="btn btn-ink" onClick={() => setLeadNote(false)} autoFocus>
                  Got it
                </button>
              </div>
            </div>
          ) : null}

          {summary}
          {deposit ? (
            <p className="tb-hint">
              You pay <b className="hl">{money(deposit)}</b> today to open the project; it is held for the professionals. The rest is due when the work is done, or pay in full at the last step.
            </p>
          ) : null}
        </div>
        <aside className="tb-live" aria-label="Your table">
          <div className="tb-live-in">
            <p className="tb-live-k">Your table</p>
            {team.length ? (
              <RoundTableSvg
                seats={team.map((r, i) => ({ id: r.uid, role: r.role, name: r.title, open: true, judgeName: null, rewardCents: cents[i] }))}
                rotation={spin.rot}
                lit={spin.lit !== null && spin.lit < team.length ? spin.lit : null}
                label="Preview of your table"
                centerSub={money(budget)}
                moth={false}
                bottle
              />
            ) : null}
            {team.length ? (
              <p className="tb-live-cap">{sequential ? 'In order: the bottle moves seat by seat.' : 'Flexible: anyone can start, the bottle picks at random.'}</p>
            ) : (
              <div className="tb-live-empty">
                <MiniTable seats={[]} size={180} />
                <p>Seats appear here as you add roles.</p>
              </div>
            )}
            <div className="tb-live-sum">
              <span>
                <b>{team.length}</b> seats
              </span>
              <span>
                Team <b className="hl">{money(budget)}</b>
              </span>
            </div>
          </div>
        </aside>
        </div>
      ) : null}

      {step === 1 ? (
        <fieldset className="tb-body tb-narrow" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="tb-h">About the project</legend>
          <Text label="Project title" value={d.name} onChange={(v) => set('name', v)} max={60} placeholder="Onboarding redesign for a budgeting app" />
          <Area label="Description" value={d.description} onChange={(v) => set('description', v)} max={1500} rows={5} placeholder="What needs to be done, what you have already, and what good looks like." />
          <div className="field">
            <span className="label">Visibility</span>
            <div className="seg" role="radiogroup" aria-label="Visibility">
              <button type="button" role="radio" aria-checked={d.visibility === 'public'} onClick={() => set('visibility', 'public')}>
                Public
              </button>
              <button type="button" role="radio" aria-checked={d.visibility === 'private'} onClick={() => set('visibility', 'private')}>
                Invite only
              </button>
            </div>
            <label className="check-row" style={{ marginTop: 10 }}>
              <input type="checkbox" checked={d.anonymous} onChange={(e) => set('anonymous', e.target.checked)} />
              <span>Hide team names from others</span>
            </label>
          </div>
          <details className="tb-more">
            <summary>
              <span className="tb-more-ico" aria-hidden="true">
                <IPlus size={16} />
              </span>
              <span className="tb-more-t">
                <b>More details</b>
                <i>Link, image, category, stage, audience, goal, deadline and instructions. All optional, and they help the right people find you.</i>
              </span>
              <IChevronDown size={18} />
            </summary>
            <div className="tb-more-body">
              <div className="tb-two">
                <label className="field">
                  <span className="label">Link (optional)</span>
                  <input className="input" inputMode="url" value={d.url} maxLength={300} placeholder="https://" onChange={(e) => set('url', e.target.value)} />
                </label>
                <div className="field">
                  <span className="label">Image (optional)</span>
                  {shot ? (
                    <div className="up-prev">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={shot.url} alt="Uploaded image" />
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => (setShot(null), set('imageId', null))}>
                        Remove
                      </button>
                    </div>
                  ) : (
                    <input ref={fileRef} className="input" type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => upload(e.target.files?.[0])} disabled={uploading} aria-label="Image" />
                  )}
                  {uploading ? <span className="hint">Uploading…</span> : null}
                </div>
              </div>
              <div className="tb-two">
                <label className="field">
                  <span className="label">Category</span>
                  <select className="select" value={d.category} onChange={(e) => set('category', e.target.value)}>
                    <option value="">Choose…</option>
                    {CATEGORIES.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span className="label">Stage</span>
                  <select className="select" value={d.stage} onChange={(e) => set('stage', e.target.value)}>
                    <option value="">Choose…</option>
                    {STAGES.map((st) => (
                      <option key={st.key} value={st.key}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <Text label="Who is it for?" value={d.audience} onChange={(v) => set('audience', v)} max={140} placeholder="Small teams that share a budget" />
              <Area label="Main goal" value={d.question} onChange={(v) => set('question', v)} max={240} rows={2} />
              <Area label="Instructions for the team" value={d.instructions} onChange={(v) => set('instructions', v)} max={1500} rows={3} />
              <label className="field">
                <span className="label">Deadline</span>
                <select className="select" value={d.deadlineDays} onChange={(e) => set('deadlineDays', Number(e.target.value))} style={{ maxWidth: 220 }}>
                  {[3, 5, 7, 10, 14, 21, 30].map((n) => (
                    <option key={n} value={n}>
                      {n} days
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </details>
        </fieldset>
      ) : null}

      {step === 2 ? (
        <div className="tb-body tb-narrow">
          <h1 className="tb-h">Review and publish</h1>
          <div className="tb-review">
            <div>
              <b className="tb-review-title">{d.name}</b>
              <p className="small" style={{ marginTop: 6 }}>
                {d.category || 'Other'} · {sequential ? 'In order' : 'Flexible order'} · {d.visibility === 'private' ? 'Invite only' : 'Public'}
              </p>
            </div>
            <ol className="tb-review-roles">
              {team.map((r, i) => (
                <li key={r.uid}>
                  <span>
                    {i + 1}. {r.title}
                    {r.skills.length ? <em className="tb-review-hs">{r.skills.map((k) => k.name).join(' · ')}</em> : null}
                  </span>
                  <b>
                    {money(cents[i])}
                    {r.pricing === 'hourly' ? ` (${money(Math.round((Number(r.rate) || 0) * 100))}/h)` : ''}
                  </b>
                </li>
              ))}
            </ol>
          </div>
          <div className="tb-totals">
            <div>
              <span>Team budget</span>
              <b>{money(budget)}</b>
            </div>
            <div>
              <span>Service fee ({feePercent}%)</span>
              <b>{money(fee)}</b>
            </div>
            <div className="tb-totals-main">
              <span>Total</span>
              <b>{money(total)}</b>
            </div>
          </div>
          {deposit ? (
            <div className="tb-pay">
              <div className={`tb-pay-opt${!payFull ? ' on' : ''}`} role="radio" aria-checked={!payFull} tabIndex={0} onClick={() => setPayFull(false)} onKeyDown={(e) => e.key === 'Enter' && setPayFull(false)}>
                <span className="tb-pay-k">Pay today</span>
                <b>{money(deposit)}</b>
                <i>The rest, {money(total - deposit)}, is due when the work is done. Today’s payment is already held for the professionals.</i>
              </div>
              <div className={`tb-pay-opt${payFull ? ' on' : ''}`} role="radio" aria-checked={payFull} tabIndex={0} onClick={() => setPayFull(true)} onKeyDown={(e) => e.key === 'Enter' && setPayFull(true)}>
                <span className="tb-pay-k">I want to pay in full now</span>
                <b>{money(total)}</b>
                <i>Everything is held for the team. Nothing left to pay later.</i>
              </div>
            </div>
          ) : (
            <p className="tb-hint">You pay {money(total)} today. It is held for the professionals.</p>
          )}
          <p className="tb-hint">
            Held until you approve each role. Professionals keep {100 - proFeePercent}%. Unfilled roles are refunded. You can add roles later.
          </p>
          <PayTrust />
          <label className="field">
            <span className="label">Your country</span>
            <select className="select" value={d.clientCountry} onChange={(e) => set('clientCountry', e.target.value)} style={{ maxWidth: 320 }}>
              <option value="">Prefer not to say</option>
              {COUNTRIES.map(([c, n]) => (
                <option key={c} value={c}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        </div>
      ) : null}

      {problem ? (
        <p className="notice notice-bad small" role="alert" style={{ marginTop: 18 }}>
          {problem}
        </p>
      ) : null}
      {state.error ? (
        <p className="notice notice-bad small" role="alert" style={{ marginTop: 18 }}>
          {state.error}
        </p>
      ) : null}

      <div className="tb-nav">
        {step > 0 ? (
          <button className="btn" type="button" onClick={() => (setProblem(null), setStep((s) => s - 1))}>
            Back
          </button>
        ) : (
          <span />
        )}
        {step < 2 ? (
          <button className="btn btn-ink" type="button" onClick={next} disabled={uploading}>
            Continue
          </button>
        ) : (
          <form action={action}>
            <input type="hidden" name="payload" value={payload} />
            <input type="hidden" name="idem" value={idem} />
            <Publish />
            <CheckoutOverlay amount={money(payFull || !deposit ? total : deposit)} />
          </form>
        )}
      </div>
    </div>
  );
}

function Text({ label, value, onChange, max, placeholder }: { label: string; value: string; onChange: (v: string) => void; max: number; placeholder?: string }) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      <input className="input" value={value} maxLength={max} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function Area({ label, value, onChange, max, rows = 4, placeholder }: { label: string; value: string; onChange: (v: string) => void; max: number; rows?: number; placeholder?: string }) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      <textarea className="textarea" rows={rows} value={value} maxLength={max} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} style={{ minHeight: rows * 26 }} />
    </label>
  );
}
