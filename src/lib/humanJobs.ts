// The Human Advantage job database (method v2: labour-market forecasting).
// Parses the industry seeds, then applies the forecast layer (humanJobsForecast.ts):
// existing titles are kept unless a genuine specialization exists, weak "new roles" are
// reclassified as absorbed, and every role gets outcome, workforce impact, exposure and evidence.
import { DATA_1 } from './humanJobsData1.ts';
import { DATA_2 } from './humanJobsData2.ts';
import { DATA_3 } from './humanJobsData3.ts';
import { DATA_4 } from './humanJobsData4.ts';
import { DATA_5 } from './humanJobsData5.ts';
import { DATA_6 } from './humanJobsData6.ts';
import { DATA_7 } from './humanJobsData7.ts';
import { DATA_8 } from './humanJobsData8.ts';
import type { IndustrySeed } from './humanJobsTypes.ts';
import { LENSES, capName } from './humanJobsFramework.ts';
import {
  OVERRIDES,
  ADDITIONS,
  DOSSIERS,
  POSTINGS,
  type Outcome,
  type Impact,
  type Exposure,
  type Growth,
  type Survival,
  type EmployerEvidence,
  type Intensity,
  type Career,
  type Conf,
  type Dossier,
  type Override,
} from './humanJobsForecast.ts';

export type { Outcome, Impact, Exposure, Growth, Survival, EmployerEvidence, Intensity, Career, Conf, Dossier };
export type RoleType = 'Existing' | 'Evolved' | 'New' | 'Reclassified';
export type Emergence = 'Already existing' | 'Emerging' | 'Speculative';
export type Horizon = '2026–2027' | '2028–2030' | '2031+';
export type Level = 'Entry' | 'Intermediate' | 'Senior' | 'Specialist' | 'Manager' | 'Executive';

export type Role = {
  id: number;
  industry: string;
  group: string;
  existing: string; // the occupation the work comes from
  title: string; // the forecast title (existing title kept unless a genuine specialization exists)
  label: string; // display name, with an arrow only for genuine specializations
  formerTitle?: string; // a v1 proposed title that was withdrawn as a superficial rename
  host?: string; // for reclassified candidates: the role that absorbs the work
  type: RoleType;
  emergence: Emergence;
  horizon: Horizon;
  level: Level;
  caps: number[];
  ai: string;
  human: string;
  verify: string;
  daily: string;
  employer: string;
  skills: string;
  // forecast
  outcome: Outcome;
  impact: Impact;
  exposure: Exposure;
  growth: Growth;
  survival: Survival;
  newDemand: boolean;
  intensity: Intensity;
  employerEvidence: EmployerEvidence;
  confidence: Conf;
  career: Career;
  note?: string;
  posting?: string;
  automation: { now: string; by2027: string; by2030: string };
  baseEvidence: string;
  dossier?: Dossier;
  entry: string;
  remote: boolean;
  freelance: boolean;
  changer: boolean;
  noDegree: boolean;
};

const SEEDS: IndustrySeed[] = [...DATA_1, ...DATA_2, ...DATA_3, ...DATA_4, ...DATA_5, ...DATA_6, ...DATA_7, ...DATA_8];
const GROUP_OF = new Map(SEEDS.map((s) => [s.name, s]));

const LEVEL: Record<string, Level> = { e: 'Entry', i: 'Intermediate', s: 'Senior', p: 'Specialist', m: 'Manager', x: 'Executive' };
const EMERGENCE: Record<string, Emergence> = { A: 'Already existing', E: 'Emerging', S: 'Speculative' };
const HORIZON: Horizon[] = ['2026–2027', '2028–2030', '2031+'];

const PHYSICAL = [46, 52, 55];
const HIGH_EXPOSURE_WORDS = /writer|editor|translator|clerk|bookkeep|paralegal|scribe|coder|proofread|analyst|assistant|representative|agent|labeler|content|copy|support|researcher|developer|designer|marketer|recruit/i;

function defaultExposure(caps: number[], name: string): Exposure {
  if (caps.some((c) => PHYSICAL.includes(c))) return 'Low';
  if (HIGH_EXPOSURE_WORDS.test(name)) return 'High';
  return 'Moderate';
}

function automationText(x: Exposure, ai: string) {
  const a = ai.replace(/\.$/, '').toLowerCase();
  switch (x) {
    case 'Very high':
      return {
        now: `Most routine output can already be automated (${a}).`,
        by2027: 'AI likely handles the majority of routine volume, with human spot-checks.',
        by2030: 'Human work concentrates on exceptions, accountability and client contact. Far fewer people are needed per unit of output.',
      };
    case 'High':
      return {
        now: `A large share of routine tasks is automatable today (${a}).`,
        by2027: 'Most first drafts and routine cases are AI-produced. People review, decide and handle exceptions.',
        by2030: 'Routine execution is largely automated. The job re-centres on judgment, integration, client work and sign-off.',
      };
    case 'Moderate':
      return {
        now: `Some tasks are automated or assisted (${a}).`,
        by2027: 'Documentation, scheduling, analysis and drafting are increasingly automated.',
        by2030: 'The core of the work stays human. Output per person rises, so headcount follows demand for the service.',
      };
    default:
      return {
        now: `Limited. AI mainly supports paperwork and information (${a}).`,
        by2027: 'Scheduling, diagnostics and documentation are assisted by AI.',
        by2030: 'The physical, relational or licensed core stays human. Robotics affects only structured sub-tasks.',
      };
  }
}

function intensityOf(caps: number[]): Intensity {
  const hits = caps.filter((c) => (c >= 11 && c <= 20) || (c >= 31 && c <= 40) || c === 51 || c === 54).length;
  return hits >= 4 ? 'Very high' : hits === 3 ? 'High' : hits === 2 ? 'Medium' : 'Low';
}

type Base = {
  industry: string;
  group: string;
  employer: string;
  seedEvidence: string;
  existing: string;
  proposed: string;
  seedType: 'X' | 'V' | 'N';
  emergence: Emergence;
  demandN: number;
  horizonCode: number;
  level: Level;
  caps: number[];
  ai: string;
  human: string;
  verify: string;
  daily: string;
  skills: string;
  flags: string[];
};

function seeds(): Base[] {
  const out: Base[] = [];
  for (const s of SEEDS) {
    for (const line of s.rows.split('\n')) {
      const f = line.split('|').map((x) => x.trim());
      if (f.length < 10) continue;
      const [existing, proposedRaw, code, caps, ai, human, verify, daily, skills, flags] = f;
      out.push({
        industry: s.name,
        group: s.group,
        employer: s.employers,
        seedEvidence: s.evidence,
        existing,
        proposed: proposedRaw || existing,
        seedType: code[0] as 'X' | 'V' | 'N',
        emergence: EMERGENCE[code[1]],
        demandN: Number(code[2]),
        horizonCode: Number(code[3]),
        level: LEVEL[code[4]],
        caps: caps.split(',').map(Number).filter(Boolean),
        ai: ai === '—' ? 'Little direct AI execution; AI mainly supports scheduling, documentation and information' : ai,
        human,
        verify: verify === '—' ? 'Mainly the outcome for the person served' : verify,
        daily,
        skills,
        flags: flags === '—' ? [] : flags.split(','),
      });
    }
  }
  for (const a of ADDITIONS) {
    const seed = GROUP_OF.get(a.industry)!;
    const [o, i, x, e, c] = a.codes.split('');
    OVERRIDES.set(a.proposed, {
      ...OVERRIDES.get(a.proposed),
      o: ({ D: 'Displaced', C: 'Compressed', T: 'Transformed', N: 'New demand' } as const)[o as 'D'],
      i: ({ X: 'Likely to expand', S: 'Relatively stable', C: 'Likely to contract', H: 'Highly specialized', G: 'May disappear in some industries', U: 'Insufficient evidence' } as const)[i as 'X'],
      x: ({ L: 'Low', M: 'Moderate', H: 'High', V: 'Very high' } as const)[x as 'L'],
      e: ({ S: 'Strong', M: 'Moderate', W: 'Weak', N: 'None found' } as const)[e as 'S'],
      c: ({ H: 'High', M: 'Medium', L: 'Low' } as const)[c as 'H'],
      keep: a.type === 'Evolved',
      ...a.extra,
    });
    out.push({
      industry: a.industry,
      group: seed.group,
      employer: a.employer,
      seedEvidence: seed.evidence,
      existing: a.existing,
      proposed: a.proposed,
      seedType: a.type === 'Evolved' ? 'V' : a.type === 'New' ? 'N' : 'X',
      emergence: e === 'S' || e === 'M' ? (a.type === 'Existing' ? 'Already existing' : 'Emerging') : 'Speculative',
      demandN: i === 'X' ? 4 : 2,
      horizonCode: e === 'N' ? 3 : 1,
      level: a.level,
      caps: a.caps,
      ai: a.ai,
      human: a.human,
      verify: a.verify,
      daily: a.daily,
      skills: a.skills,
      flags: a.flags ? a.flags.split(',') : [],
    });
  }
  return out;
}

function build(): Role[] {
  const out: Role[] = [];
  const seenTitles = new Set<string>();
  let id = 1;
  for (const b of seeds()) {
    const ov: Override = OVERRIDES.get(b.proposed) ?? {};
    const hasExisting = b.existing !== '—';
    // ----- type and title -----
    let type: RoleType;
    let title: string;
    let formerTitle: string | undefined;
    if (ov.host) {
      type = 'Reclassified';
      title = b.proposed;
    } else if (ov.keep) {
      type = 'Evolved';
      title = ov.title ?? b.proposed;
    } else if (b.seedType === 'N') {
      type = 'New';
      title = ov.title ?? b.proposed;
    } else {
      type = 'Existing';
      title = ov.title ?? (hasExisting ? b.existing : b.proposed);
      if (b.proposed !== title && b.proposed !== b.existing) formerTitle = b.proposed;
    }
    const titleKey = title.toLowerCase();
    if (type !== 'Reclassified' && seenTitles.has(titleKey)) continue;
    if (type !== 'Reclassified') seenTitles.add(titleKey);
    const label = type === 'Evolved' && hasExisting ? `${b.existing} → ${title}` : title;

    // ----- forecast -----
    const exposure = ov.x ?? defaultExposure(b.caps, title);
    const outcome: Outcome = ov.o ?? (type === 'New' ? 'New demand' : 'Transformed');
    const impact: Impact =
      ov.i ??
      (type === 'New'
        ? b.emergence === 'Already existing'
          ? 'Likely to expand'
          : 'Insufficient evidence'
        : b.demandN >= 4
          ? 'Likely to expand'
          : 'Relatively stable');
    const employerEvidence: EmployerEvidence =
      ov.e ?? (type === 'Existing' ? 'Strong' : b.emergence === 'Already existing' ? 'Moderate' : b.emergence === 'Emerging' ? 'Weak' : 'None found');
    const confidence: Conf =
      ov.c ?? (employerEvidence === 'Strong' ? (exposure === 'Low' ? 'High' : 'Medium') : employerEvidence === 'Moderate' ? 'Medium' : 'Low');

    let survival: Survival;
    if (type === 'Reclassified') survival = 'Absorbed into existing roles';
    else if (type === 'Evolved') survival = 'Distinct specialization emerges';
    else if (type === 'New') survival = employerEvidence === 'None found' || (employerEvidence === 'Weak' && confidence === 'Low') ? 'Speculative' : 'New occupation';
    else if (outcome === 'Displaced' || impact === 'May disappear in some industries') survival = 'At risk in some settings';
    else if (outcome === 'Compressed') survival = 'Survives with fewer people';
    else survival = 'Title survives';

    const growth: Growth =
      impact === 'Likely to expand'
        ? 'High'
        : impact === 'Relatively stable' || impact === 'Highly specialized'
          ? 'Medium'
          : impact === 'Insufficient evidence'
            ? employerEvidence === 'Moderate' || employerEvidence === 'Strong'
              ? 'Medium'
              : 'Low'
            : 'Low';

    let career: Career;
    if (type === 'Reclassified') career = 'Add complementary skills';
    else if (outcome === 'Displaced') career = 'Transition away';
    else if (survival === 'Speculative') career = 'Watch, do not bet on it yet';
    else if (outcome === 'Compressed') career = exposure === 'Very high' && impact === 'Likely to contract' ? 'Transition away' : 'Specialize';
    else if (impact === 'Highly specialized') career = 'Specialize';
    else if (impact === 'Likely to expand') career = 'Enter';
    else if (impact === 'Insufficient evidence') career = 'Watch, do not bet on it yet';
    else career = exposure === 'High' || exposure === 'Very high' ? 'Add complementary skills' : 'Enter';

    // Emergence/horizon now follow the evidence, not the v1 guess.
    const emergence: Emergence =
      type === 'Existing' || employerEvidence === 'Strong' ? 'Already existing' : employerEvidence === 'Moderate' ? 'Emerging' : survival === 'Speculative' ? 'Speculative' : 'Emerging';
    const horizon: Horizon =
      emergence === 'Already existing' ? HORIZON[0] : emergence === 'Emerging' ? (b.horizonCode === 3 ? HORIZON[1] : employerEvidence === 'Moderate' ? HORIZON[0] : HORIZON[1]) : b.horizonCode === 3 || b.demandN <= 2 ? HORIZON[2] : HORIZON[1];

    const dossier = DOSSIERS[title] ?? (type === 'New' || type === 'Evolved' ? derivedDossier(b, title, employerEvidence, horizon, ov) : undefined);
    const role: Role = {
      id: id++,
      industry: b.industry,
      group: b.group,
      existing: b.existing,
      title,
      label,
      formerTitle,
      host: ov.host,
      type,
      emergence,
      horizon,
      level: b.level,
      caps: b.caps,
      ai: b.ai,
      human: b.human,
      verify: b.verify,
      daily: b.daily,
      employer: b.employer,
      skills: b.skills,
      outcome,
      impact,
      exposure,
      growth,
      survival,
      newDemand: outcome === 'New demand' || type === 'Evolved',
      intensity: intensityOf(b.caps),
      employerEvidence,
      confidence,
      career,
      note: ov.note,
      posting: ov.posting ? POSTINGS[ov.posting] : undefined,
      automation: automationText(exposure, b.ai),
      baseEvidence: b.seedEvidence,
      dossier,
      entry: '',
      remote: b.flags.includes('r'),
      freelance: b.flags.includes('f'),
      changer: b.flags.includes('c'),
      noDegree: b.flags.includes('d'),
    };
    role.entry = entryPath(role);
    out.push(role);
  }
  return out;
}

function derivedDossier(b: Base, title: string, ev: EmployerEvidence, horizon: Horizon, ov: Override): Dossier {
  return {
    problem: `Organisations need someone to own: ${b.human.toLowerCase()}.`,
    whyNow: `AI and automation now do much of the execution (${b.ai.toLowerCase()}), which creates new checking and accountability work: ${b.verify.toLowerCase()}.`,
    who: b.employer,
    whyPay: 'Errors in this area carry regulatory, financial, safety or reputational cost.',
    whyNotAbsorbed:
      ev === 'Strong' || ev === 'Moderate'
        ? 'Large employers are creating dedicated roles. Smaller ones absorb the work into existing jobs.'
        : 'Unproven. Existing staff may well absorb this work, and there is no evidence yet of separate hiring.',
    tasks: b.daily,
    hiring: ev === 'Strong' ? 'Active hiring.' : ev === 'Moderate' ? 'Some hiring, concentrated in large or regulated employers.' : 'No meaningful hiring observed.',
    evidence: ov.posting ? POSTINGS[ov.posting] : ev === 'None found' ? 'No current employer evidence found. This is a projection.' : b.seedEvidence,
    when: horizon,
    pathway: b.existing !== '—' ? b.existing : `Adjacent roles in ${b.industry.toLowerCase()}`,
  };
}

function entryPath(r: Role): string {
  const parts: string[] = [];
  if (r.type === 'Reclassified') return `Not a separate job. Build this capability inside ${r.host}.`;
  if (r.type === 'Existing') parts.push(`Qualify through the standard route (${r.skills}), then build working fluency with the AI tools now used in the job.`);
  else if (r.level === 'Entry') parts.push(`Start through an entry job or apprenticeship; build ${r.skills.toLowerCase()}.`);
  else if (r.level === 'Manager' || r.level === 'Executive') parts.push(`Leadership track from senior roles in ${r.industry.toLowerCase()}, with a record of running an accountable programme.`);
  else parts.push(`Move across from ${r.existing !== '—' ? r.existing : 'adjacent roles'} with ${r.skills}.`);
  if (r.noDegree) parts.push('No degree required: a certificate, licence or portfolio is enough.');
  if (r.changer) parts.push('Open to career changers with domain knowledge.');
  if (r.freelance) parts.push('Can be done as a freelancer or consultant.');
  return parts.join(' ');
}

export const ROLES: Role[] = build();

export const INDUSTRIES = SEEDS.map((s) => ({ name: s.name, group: s.group, count: ROLES.filter((r) => r.industry === s.name).length }));
export const GROUPS = [...new Set(SEEDS.map((s) => s.group))];

// ---------- research views (Part 10) ----------

const EXPO_N: Record<Exposure, number> = { Low: 0, Moderate: 1, High: 2, 'Very high': 3 };
const EVID_N: Record<EmployerEvidence, number> = { Strong: 3, Moderate: 2, Weak: 1, 'None found': 0 };
const GROW_N: Record<Growth, number> = { High: 2, Medium: 1, Low: 0 };
const INT_N: Record<Intensity, number> = { 'Very high': 3, High: 2, Medium: 1, Low: 0 };
const AI_DRIVEN = /AI|data-?cent|automation|autonom|robot|electrif|deepfake|algorithm|digital|LLM|model/i;

export type View = { key: string; name: string; intro: string; roles: Role[] };

export function views(): View[] {
  const live = ROLES.filter((r) => r.type !== 'Reclassified');
  return [
    {
      key: 'reduce',
      name: 'Jobs AI is likely to reduce',
      intro: 'Occupations where automation is likely to cut the number of people needed. Displaced roles come first, then compressed ones ordered by exposure. A surviving title does not mean surviving headcount.',
      roles: live
        .filter((r) => r.outcome === 'Displaced' || r.outcome === 'Compressed' || r.impact === 'Likely to contract' || r.impact === 'May disappear in some industries')
        .sort((a, b) => (a.outcome === 'Displaced' ? 0 : 1) - (b.outcome === 'Displaced' ? 0 : 1) || EXPO_N[b.exposure] - EXPO_N[a.exposure] || a.title.localeCompare(b.title)),
    },
    {
      key: 'survive',
      name: 'Jobs that will change but survive',
      intro: 'Existing professions whose title and headcount hold up while their responsibilities shift towards judgment, integration, exceptions and accountability. Ordered by how exposed their tasks are, which tells you how much the work itself changes.',
      roles: live
        .filter((r) => (r.type === 'Existing' || r.type === 'Evolved') && r.outcome === 'Transformed' && r.impact !== 'Likely to contract')
        .sort((a, b) => EXPO_N[b.exposure] - EXPO_N[a.exposure] || GROW_N[b.growth] - GROW_N[a.growth] || a.title.localeCompare(b.title)),
    },
    {
      key: 'grow',
      name: 'Jobs that will grow because of AI',
      intro: 'Occupations where AI adoption, its infrastructure or its risks create employment demand. Roles with strong observed evidence are listed first. Lower rows are projections.',
      roles: live
        .filter((r) => r.impact === 'Likely to expand' && (r.type !== 'Existing' || AI_DRIVEN.test(`${r.note ?? ''} ${r.title}`)))
        .sort((a, b) => EVID_N[b.employerEvidence] - EVID_N[a.employerEvidence] || a.title.localeCompare(b.title)),
    },
    {
      key: 'notyet',
      name: 'Jobs that do not exist yet',
      intro: 'Candidate occupations that new problems could create. None of them is established. Rows with some observed evidence come first. "None found" means a pure projection.',
      roles: live
        .filter((r) => r.type === 'New' && r.employerEvidence !== 'Strong' && (r.survival === 'Speculative' || r.impact === 'Insufficient evidence' || r.employerEvidence !== 'Moderate'))
        .sort((a, b) => EVID_N[b.employerEvidence] - EVID_N[a.employerEvidence] || a.title.localeCompare(b.title)),
    },
    {
      key: 'reclassified',
      name: 'Challenged candidates (absorbed)',
      intro: 'Version-1 "new roles" that failed the test of whether existing employees would absorb the work. They stay visible so the reasoning can be checked. They are not forecast as separate jobs.',
      roles: ROLES.filter((r) => r.type === 'Reclassified').sort((a, b) => a.title.localeCompare(b.title)),
    },
  ];
}

// Capability lenses, now restricted to roles that survive as real work.
export function lensRankings() {
  const live = ROLES.filter((r) => r.type !== 'Reclassified' && r.survival !== 'Speculative');
  return LENSES.map((l) => ({
    key: l.key,
    name: l.name,
    why: l.why + ' Restricted to roles forecast to survive. Ranked by capability overlap, then employment outlook. A high human capability does not guarantee high demand.',
    roles: live
      .map((r) => ({ r, s: r.caps.filter((c) => l.caps.includes(c)).length }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s || GROW_N[b.r.growth] - GROW_N[a.r.growth] || EVID_N[b.r.employerEvidence] - EVID_N[a.r.employerEvidence])
      .slice(0, 50)
      .map((x) => ({ role: x.r, reason: `${x.r.caps.filter((c) => l.caps.includes(c)).map(capName).join(', ')}. Outlook: ${x.r.impact.toLowerCase()}.` })),
  }));
}

// The strongest opportunities: growing or stable, evidenced, responsibility-heavy.
export function top100(): Role[] {
  return ROLES.filter((r) => r.type !== 'Reclassified' && r.survival !== 'Speculative' && r.outcome !== 'Displaced' && r.impact !== 'Likely to contract')
    .map((r) => ({ r, s: GROW_N[r.growth] * 4 + EVID_N[r.employerEvidence] * 2 + INT_N[r.intensity] + (r.newDemand ? 1 : 0) }))
    .sort((a, b) => b.s - a.s || a.r.id - b.r.id)
    .slice(0, 100)
    .map((x) => x.r);
}

export function careerText(r: Role): string {
  switch (r.career) {
    case 'Enter':
      return 'A good field to enter now. Demand is expected to hold or grow, and the human core of the job is durable.';
    case 'Specialize':
      return 'Stay, but specialise. Generalist seats shrink, while specialists in complex cases, regulated work or client relationships remain in demand.';
    case 'Add complementary skills':
      return r.type === 'Reclassified'
        ? `Learn this as a skill inside ${r.host}. Do not plan a career around it as a separate job title.`
        : 'Keep the profession, but add the skills that move with it: AI tool fluency, verification habits, and domain or client depth.';
    case 'Transition away':
      return 'Plan a move. The routine core of this work is being automated faster than new responsibilities appear. Build adjacent skills and move towards roles that review, specialise or serve clients directly.';
    default:
      return 'Watch this space, but do not stake a career on the title yet. Build the underlying skills in an existing role that gives you the same exposure.';
  }
}

export const STATS = {
  roles: ROLES.length,
  industries: SEEDS.length,
  existing: ROLES.filter((r) => r.type === 'Existing').length,
  evolved: ROLES.filter((r) => r.type === 'Evolved').length,
  newRoles: ROLES.filter((r) => r.type === 'New').length,
  reclassified: ROLES.filter((r) => r.type === 'Reclassified').length,
  renamed: ROLES.filter((r) => r.formerTitle).length,
  contracting: ROLES.filter((r) => r.outcome === 'Displaced' || r.outcome === 'Compressed').length,
  expanding: ROLES.filter((r) => r.impact === 'Likely to expand').length,
};

// Titles for pickers elsewhere in the product: real, surviving work that can be done remotely
// (WhoIsMoth projects are online, so on-site and physical jobs are left out). "Add your own" still accepts anything.
export function specializationTitles(): { title: string; industry: string; group: string }[] {
  const seen = new Set<string>();
  const out: { title: string; industry: string; group: string }[] = [];
  for (const r of ROLES) {
    if (r.type === 'Reclassified' || r.survival === 'Speculative' || !r.remote) continue;
    const key = r.title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ title: r.title, industry: r.industry, group: r.group });
  }
  return out.sort((a, b) => a.title.localeCompare(b.title));
}
