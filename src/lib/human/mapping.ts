// Derives the weighted role ↔ capability relationships and the role attributes used for filtering and matching,
// from the existing role research records (src/lib/humanJobs.ts). Pure functions: no database access.
//
// Three sources of a relationship, in decreasing evidence strength:
//  1. research  – the role's human strengths in the research record (the 55-item framework), mapped to taxonomy records.
//                 First two strengths are essential, the next two highly valuable; secondary mappings complementary.
//  2. industry  – industry-specific capabilities whose wording overlaps with the role's described responsibilities.
//  3. text      – cross-industry capabilities whose wording strongly overlaps with what the professional owns or checks.
// Admin-curated mappings (source "admin") are stored separately and never overwritten by a re-seed.
import type { Role } from '../humanJobs.ts';
import { CAPABILITY_SEED, CAP_SEED_BY_ID, capIdForName } from './capabilitySeed.ts';
import { FAMILIES, IMPORTANCE, type FamilyCode, type Importance } from './families.ts';

const L = (names: string[]) =>
  names.map((n) => {
    const id = capIdForName(n);
    if (!id) throw new Error(`Legacy mapping: capability not found: ${n}`);
    return id;
  });

/** Legacy framework capability (1–55) → taxonomy records, most specific first. */
export const LEGACY_MAP: Record<number, string[]> = {
  1: L(['Empathy', 'Demonstrating genuine care']),
  2: L(['Compassion']),
  3: L(['Emotional intelligence', 'Reading emotional signals']),
  4: L(['Maintaining human connection', 'Building interpersonal rapport']),
  5: L(['Active listening']),
  6: L(['Building trust']),
  7: L(['Maintaining long-term relationships', 'Managing client relationships']),
  8: L(['Conflict resolution', 'Mediation']),
  9: L(['Providing emotional reassurance', 'Supporting people during uncertainty']),
  10: L(['Recognizing unspoken needs']),
  11: L(['Independent decision making', 'Complex judgment']),
  12: L(['Ethical reasoning', 'Moral responsibility']),
  13: L(['Ethical reasoning', 'Maintaining ethical standards']),
  14: L(['Accepting professional accountability', 'Answering for decisions']),
  15: L(['Taking ownership of outcomes']),
  16: L(['Taking responsibility for difficult decisions', 'Providing professional sign off']),
  17: L(['Maintaining professional integrity']),
  18: L(['Escalating serious risks', 'Evaluating unintended consequences']),
  19: L(['Challenging unsupported conclusions', 'Challenging assumptions']),
  20: L(['Deciding when not to act', 'Knowing when to escalate a problem']),
  21: L(['Contextual understanding']),
  22: L(['Situational awareness']),
  23: L(['Cultural intelligence', 'Navigating cultural differences']),
  24: L(['Interpreting social context', 'Understanding hidden motivations']),
  25: L(['Interpreting ambiguous situations']),
  26: L(['Making sense of complex real world situations']),
  27: L(['Recognizing exceptional cases', 'Recognizing when rules should not be applied mechanically']),
  28: L(['Making sense of complex real world situations', 'Recognizing hidden dependencies']),
  29: L(['Connecting information across disciplines']),
  30: L(['Evaluating unintended consequences', 'Understanding human consequences']),
  31: L(['Independent verification']),
  32: L(['Fact checking']),
  33: L(['Maintaining professional standards', 'Identifying subtle errors']),
  34: L(['Identifying subtle errors', 'Detecting inconsistencies']),
  35: L(['Assessing authenticity']),
  36: L(['Supervising high risk activities', 'Managing physical safety']),
  37: L(['Making defensible decisions', 'Exercising professional discretion']),
  38: L(['Investigative reasoning', 'Conducting independent inspections']),
  39: L(['Overseeing automated decisions', 'Maintaining meaningful human control']),
  40: L(['Validating real world outcomes']),
  41: L(['Original creative direction']),
  42: L(['Aesthetic judgment', 'Taste and discernment']),
  43: L(['Negotiation']),
  44: L(['Persuasion', 'Influencing without authority']),
  45: L(['Leadership', 'Team motivation']),
  46: L(['Physical dexterity', 'Handling unpredictable physical environments']),
  47: L(['Adapting to unfamiliar situations', 'Recovering from unexpected events']),
  48: L(['Improvisation', 'Improvising under unexpected conditions']),
  49: L(['Building community belonging', 'Understanding community needs']),
  50: L(['Making decisions with incomplete information', 'Managing uncertainty']),
  51: L(['Accepting liability where legally applicable', 'Providing accountable professional approval']),
  52: L(['Providing hands on assistance', 'Providing comforting physical presence']),
  53: L(['Representing lived experience', 'Sharing first hand experience']),
  54: L(['Preserving evidence integrity', 'Documenting defensible findings']),
  55: L(['Making physical quality judgments', 'Manual troubleshooting']),
};

// ---------- text overlap ----------

const STOP = new Set(
  'the and for with from into that this their they them your other about over under after before when where which while what whose than then also only more most such each every both same very real work works working role roles job jobs make making made using used able need needs based across between within without through people person professional ensure ensuring provide providing manage managing management handle handling support supporting understanding understand recognizing recognize taking take responsibility responsible decision decisions'.split(
    ' ',
  ),
);
const stem = (w: string) => w.replace(/(ings|ing|ies|ied|es|ed|s)$/, (m) => (m === 'ies' || m === 'ied' ? 'y' : ''));
export function tokens(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/[^a-z]+/)
      .filter((w) => w.length >= 4 && !STOP.has(w))
      .map(stem)
      .filter((w) => w.length >= 4),
  );
}
const CAP_TOKENS = new Map(CAPABILITY_SEED.map((c) => [c.id, tokens(c.name)]));

function overlap(a: Set<string>, b: Set<string>): string[] {
  const out: string[] = [];
  for (const t of a) if (b.has(t)) out.push(t);
  return out;
}

// ---------- role classification ----------

export type RoleClass = 'existing' | 'evolved' | 'new' | 'emerging' | 'speculative';
export type Outlook = 'growing' | 'stable' | 'shrinking' | 'specialized' | 'displaced' | 'unclear';
export type Timeline = 'now' | '2026-2027' | '2028-2030' | '2031-2035' | '2036+';

export const OUTLOOK_LABEL: Record<Outlook, string> = {
  growing: 'Growing',
  stable: 'Stable',
  shrinking: 'Shrinking',
  specialized: 'Highly specialized',
  displaced: 'Potentially displaced',
  unclear: 'Insufficient evidence',
};
export const CLASS_LABEL: Record<RoleClass, string> = { existing: 'Existing role', evolved: 'Evolved role', new: 'New role', emerging: 'Emerging role', speculative: 'Speculative future role' };
export const TIMELINE_LABEL: Record<Timeline, string> = { now: 'Already happening', '2026-2027': '2026–2027', '2028-2030': '2028–2030', '2031-2035': '2031–2035', '2036+': '2036 and beyond' };

export function classify(r: Role): RoleClass {
  if (r.type === 'Existing') return 'existing';
  if (r.type === 'Evolved') return 'evolved';
  if (r.survival === 'Speculative') return 'speculative';
  if (r.emergence === 'Emerging') return 'emerging';
  return 'new';
}
export function outlookOf(r: Role): Outlook {
  if (r.outcome === 'Displaced' || r.impact === 'May disappear in some industries') return 'displaced';
  switch (r.impact) {
    case 'Likely to expand':
      return 'growing';
    case 'Highly specialized':
      return 'specialized';
    case 'Likely to contract':
      return 'shrinking';
    case 'Insufficient evidence':
      return 'unclear';
    default:
      return 'stable';
  }
}
export function timelineOf(r: Role): Timeline {
  if (r.emergence === 'Already existing') return 'now';
  return r.horizon === '2026–2027' ? '2026-2027' : r.horizon === '2028–2030' ? '2028-2030' : '2031-2035';
}
/** Numeric outlook used for ranking: growing roles rank a little higher, all else equal. */
export const OUTLOOK_N: Record<Outlook, number> = { growing: 2, specialized: 1, stable: 0, unclear: -0.5, shrinking: -1, displaced: -2 };
export const EXPO_N: Record<string, number> = { Low: 0, Moderate: 1, High: 2, 'Very high': 3 };
export const EVID_N: Record<string, number> = { 'None found': 0, Weak: 1, Moderate: 2, Strong: 3 };

// ---------- relationships ----------

export interface RoleCapLink {
  capabilityId: string;
  importance: Importance;
  source: 'research' | 'industry' | 'text';
  evidence: 'Research record' | 'Responsibilities match' | 'Text match';
  explanation: string;
}

const lc = (s: string) => s.replace(/\.$/, '').replace(/^\w/, (c) => c.toLowerCase());

export function deriveRoleCaps(r: Role): RoleCapLink[] {
  const out = new Map<string, RoleCapLink>();
  const rank: Record<Importance, number> = { essential: 3, valuable: 2, complementary: 1 };
  const put = (l: RoleCapLink) => {
    const prev = out.get(l.capabilityId);
    if (!prev || rank[l.importance] > rank[prev.importance]) out.set(l.capabilityId, l);
  };
  r.caps.forEach((legacy, k) => {
    const ids = LEGACY_MAP[legacy] ?? [];
    ids.forEach((id, j) => {
      const importance: Importance = j === 0 ? (k < 2 ? 'essential' : 'valuable') : 'complementary';
      put({
        capabilityId: id,
        importance,
        source: 'research',
        evidence: 'Research record',
        explanation:
          importance === 'essential'
            ? `Central to what this professional owns: ${lc(r.human)}.`
            : importance === 'valuable'
              ? /^mainly the outcome/i.test(r.verify)
                ? 'Makes a clear difference to the outcome for the person served.'
                : `Makes a clear difference when checking ${lc(r.verify)}.`
              : `Part of the same strength as ${CAP_SEED_BY_ID.get(ids[0])?.name.toLowerCase() ?? 'a core capability'} in this role.`,
      });
    });
  });
  const roleText = tokens(`${r.title} ${r.human} ${r.verify} ${r.daily} ${r.skills}`);
  const ownText = tokens(`${r.human} ${r.verify}`);
  // Industry-specific capabilities that match the role's described work.
  const ind = CAPABILITY_SEED.filter((c) => c.industries.includes(r.industry))
    .map((c) => ({ c, hit: overlap(CAP_TOKENS.get(c.id)!, roleText) }))
    .filter((x) => x.hit.length > 0)
    .sort((a, b) => b.hit.length - a.hit.length || a.c.num - b.c.num)
    .slice(0, 4);
  ind.forEach((x, i) =>
    put({
      capabilityId: x.c.id,
      importance: i < 2 ? 'valuable' : 'complementary',
      source: 'industry',
      evidence: 'Responsibilities match',
      explanation: `Specific to ${r.industry.toLowerCase()}: the role's work includes ${x.hit.join(', ')}.`,
    }),
  );
  // Cross-industry capabilities with strong overlap with what the professional owns or checks.
  const core = CAPABILITY_SEED.filter((c) => !c.industries.length && !out.has(c.id))
    .map((c) => ({ c, hit: overlap(CAP_TOKENS.get(c.id)!, ownText) }))
    .filter((x) => x.hit.length >= 2)
    .sort((a, b) => b.hit.length - a.hit.length || a.c.num - b.c.num)
    .slice(0, 2);
  for (const x of core)
    put({ capabilityId: x.c.id, importance: 'complementary', source: 'text', evidence: 'Text match', explanation: `Matches what the professional owns or checks (${x.hit.join(', ')}).` });
  return [...out.values()];
}

// ---------- role attributes from its capability profile ----------

export interface RoleAttrs {
  interpersonal: number; // 0–3
  physical: number;
  accountability: number;
  creative: number;
  investigative: number;
  leadership: number;
  community: number;
  adaptive: number;
}

const ATTR_FAMS: Record<keyof RoleAttrs, FamilyCode[]> = {
  interpersonal: ['E', 'T', 'C'],
  physical: ['P'],
  accountability: ['A', 'J', 'K'],
  creative: ['R'],
  investigative: ['V'],
  leadership: ['L', 'H'],
  community: ['S'],
  adaptive: ['D', 'K'],
};

export function familyWeights(links: { capabilityId: string; importance: Importance }[], family: (id: string) => FamilyCode | undefined): Map<FamilyCode, number> {
  const m = new Map<FamilyCode, number>();
  for (const l of links) {
    const f = family(l.capabilityId);
    if (f) m.set(f, (m.get(f) ?? 0) + IMPORTANCE[l.importance].weight);
  }
  return m;
}

export function attrsOf(links: { capabilityId: string; importance: Importance }[], family: (id: string) => FamilyCode | undefined): RoleAttrs {
  const w = familyWeights(links, family);
  const level = (n: number) => (n >= 6 ? 3 : n >= 3 ? 2 : n >= 1 ? 1 : 0);
  const out = {} as RoleAttrs;
  for (const k of Object.keys(ATTR_FAMS) as (keyof RoleAttrs)[]) out[k] = level(ATTR_FAMS[k].reduce((a, f) => a + (w.get(f) ?? 0), 0));
  return out;
}

export const seedFamily = (id: string) => CAP_SEED_BY_ID.get(id)?.family;
export const FAMILY_CODES = FAMILIES.map((f) => f.code);
