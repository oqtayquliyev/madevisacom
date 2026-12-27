// The capability → role matching engine. Pure and deterministic; the store feeds it candidates from the database.
//
// What the ranking measures (shown to users on /human-jobs/methodology):
//  1. How central each selected capability is to the role (essential 3, highly valuable 2, complementary 1).
//  2. Combination: the share of your selected capabilities the role needs together. A role that needs four of your
//     six capabilities ranks above one that needs only one of them strongly, even if that one is essential.
//  3. Centrality: how much of the role's essential core your selection covers.
//  4. Related strength: a small credit when the role relies on a different capability from the same family.
//  5. Working environment and career preferences you chose (boosts and penalties, never hard filters).
//  6. Employment outlook, employer evidence and automation exposure (small adjustments).
// It is a relevance ranking for exploring careers. It is not a psychological assessment or a prediction of success.
import { IMPORTANCE, type FamilyCode, type Importance } from './families.ts';
import { EVID_N, EXPO_N, OUTLOOK_N, type Outlook, type RoleAttrs } from './mapping.ts';

export interface CandidateLink {
  capabilityId: string;
  importance: Importance;
  explanation: string;
}

export interface Candidate extends RoleAttrs {
  id: number | string;
  grp: string;
  level: string;
  outlook: Outlook | null; // null for future roles
  exposure: string | null;
  evidence: string | null;
  remote: boolean;
  freelance: boolean;
  changer: boolean;
  links: CandidateLink[]; // links to the selected capabilities only
  familyMax: Partial<Record<FamilyCode, number>>; // strongest weight the role has in each selected family
  essentialTotal: number; // sum of weights of all the role's essential capabilities
}

export const ENVIRONMENTS = [
  { key: 'people', label: 'Working directly with people' },
  { key: 'physical', label: 'Working with physical systems' },
  { key: 'research', label: 'Working in research and investigation' },
  { key: 'independent', label: 'Working independently' },
  { key: 'leading', label: 'Leading teams' },
  { key: 'responsibility', label: 'Working in high responsibility environments' },
  { key: 'creative', label: 'Working creatively' },
  { key: 'unpredictable', label: 'Working in unpredictable situations' },
  { key: 'communities', label: 'Working with communities' },
  { key: 'technical', label: 'Working in technical environments' },
] as const;
export type EnvKey = (typeof ENVIRONMENTS)[number]['key'];

/** Career preferences that the data can actually support. Working hours and hybrid arrangements are not recorded yet. */
export const PREFERENCES = [
  { key: 'remote', label: 'Remote' },
  { key: 'onsite', label: 'On site' },
  { key: 'freelance', label: 'Freelance friendly' },
  { key: 'entry', label: 'Entry level' },
  { key: 'experienced', label: 'Experienced professional' },
  { key: 'transition', label: 'Career transition' },
  { key: 'responsibility', label: 'High responsibility' },
  { key: 'interpersonal', label: 'High interpersonal interaction' },
  { key: 'physical', label: 'High physical involvement' },
] as const;
export type PrefKey = (typeof PREFERENCES)[number]['key'];

const TECH_GROUPS = new Set(['Technology', 'Industry', 'AI-native', 'Trades', 'Built environment', 'Mobility']);

function envFit(c: Candidate, e: EnvKey): boolean {
  switch (e) {
    case 'people':
      return c.interpersonal >= 2;
    case 'physical':
      return c.physical >= 2;
    case 'research':
      return c.investigative >= 2;
    case 'independent':
      return c.freelance || c.remote;
    case 'leading':
      return c.leadership >= 2 || c.level === 'Manager' || c.level === 'Executive';
    case 'responsibility':
      return c.accountability >= 2;
    case 'creative':
      return c.creative >= 2;
    case 'unpredictable':
      return c.adaptive >= 2;
    case 'communities':
      return c.community >= 1;
    case 'technical':
      return TECH_GROUPS.has(c.grp);
  }
}

/** true = matches, false = conflicts, null = neutral. */
function prefFit(c: Candidate, p: PrefKey): boolean | null {
  switch (p) {
    case 'remote':
      return c.remote;
    case 'onsite':
      return c.remote ? null : true;
    case 'freelance':
      return c.freelance;
    case 'entry':
      return c.level === 'Entry' || c.level === 'Intermediate';
    case 'experienced':
      return ['Senior', 'Specialist', 'Manager', 'Executive'].includes(c.level);
    case 'transition':
      return c.changer ? true : null;
    case 'responsibility':
      return c.accountability >= 2;
    case 'interpersonal':
      return c.interpersonal >= 2;
    case 'physical':
      return c.physical >= 2;
  }
}

export type Strength = 'strong' | 'good' | 'partial';
export const STRENGTH_LABEL: Record<Strength, string> = { strong: 'Strong match', good: 'Good match', partial: 'Partial match' };

export interface MatchResult {
  id: number | string;
  score: number;
  strength: Strength;
  direct: { capabilityId: string; importance: Importance; explanation: string }[];
  related: { capabilityId: string; family: FamilyCode }[]; // selected capabilities covered only through a related capability in the same family
  missing: string[]; // selected capabilities this role does not rely on
  essentialHits: number;
  envHits: EnvKey[];
  prefHits: PrefKey[];
  prefMisses: PrefKey[];
  summary: string; // "Needs 4 of your 6 capabilities, 2 of them essential"
}

export interface MatchInput {
  caps: string[];
  family: (capabilityId: string) => FamilyCode | undefined;
  env?: EnvKey[];
  prefs?: PrefKey[];
}

export function scoreCandidate(c: Candidate, input: MatchInput): MatchResult {
  const n = Math.max(1, input.caps.length);
  const byCap = new Map(c.links.map((l) => [l.capabilityId, l]));
  const direct: MatchResult['direct'] = [];
  const related: MatchResult['related'] = [];
  const missing: string[] = [];
  let raw = 0;
  let essentialW = 0;
  for (const id of input.caps) {
    const l = byCap.get(id);
    if (l) {
      const w = IMPORTANCE[l.importance].weight;
      raw += w;
      if (l.importance === 'essential') essentialW += w;
      direct.push({ capabilityId: id, importance: l.importance, explanation: l.explanation });
      continue;
    }
    const f = input.family(id);
    const fw = f ? (c.familyMax[f] ?? 0) : 0;
    if (f && fw > 0) {
      raw += 0.35 * Math.min(fw, 3) / 3;
      related.push({ capabilityId: id, family: f });
    } else missing.push(id);
  }
  const effective = (direct.length + 0.35 * related.length) / n;
  const combo = 0.35 + 0.65 * effective;
  const centrality = c.essentialTotal ? Math.min(1, essentialW / c.essentialTotal) : 0;
  const envHits = (input.env ?? []).filter((e) => envFit(c, e));
  const envMult = 1 + 0.12 * envHits.length - 0.05 * ((input.env?.length ?? 0) - envHits.length);
  const prefHits: PrefKey[] = [];
  const prefMisses: PrefKey[] = [];
  for (const p of input.prefs ?? []) {
    const f = prefFit(c, p);
    if (f === true) prefHits.push(p);
    else if (f === false) prefMisses.push(p);
  }
  const prefMult = Math.pow(1.15, prefHits.length) * Math.pow(0.75, prefMisses.length);
  const outlookMult = c.outlook ? 1 + 0.05 * OUTLOOK_N[c.outlook] : 1;
  const evidMult = c.evidence ? 0.9 + 0.04 * (EVID_N[c.evidence] ?? 1) : 0.94;
  const expoMult = c.exposure ? 1 - 0.03 * (EXPO_N[c.exposure] ?? 1) : 1;
  const score = raw * combo * (1 + 0.25 * centrality) * Math.max(0.6, envMult) * prefMult * outlookMult * evidMult * expoMult;

  const essentialHits = direct.filter((d) => d.importance === 'essential').length;
  const need = n === 1 ? 1 : Math.max(2, Math.ceil(n * 0.5));
  const strength: Strength = direct.length >= need && essentialHits >= 1 ? 'strong' : direct.length >= Math.max(1, Math.round(n / 3)) ? 'good' : 'partial';
  const summary =
    n === 1
      ? direct.length
        ? `${IMPORTANCE[direct[0].importance].label} in this role`
        : 'Related strength in the same family'
      : `Needs ${direct.length} of your ${n} capabilities${essentialHits ? `, ${essentialHits} of them essential` : ''}${related.length ? `, plus ${related.length} related` : ''}`;
  return { id: c.id, score: Math.round(score * 1000) / 1000, strength, direct, related, missing, essentialHits, envHits, prefHits, prefMisses, summary };
}

export function rank(cands: Candidate[], input: MatchInput): MatchResult[] {
  if (!input.caps.length) return [];
  return cands
    .map((c) => scoreCandidate(c, input))
    .filter((r) => r.direct.length > 0)
    .sort((a, b) => b.score - a.score || b.direct.length - a.direct.length || String(a.id).localeCompare(String(b.id)));
}

/** Capabilities that recur as essential or valuable across several of the best matches but were not selected: what to develop next.
 *  Ranked by how many of the matches rely on it, then by weight; cross-industry capabilities first when `general` says so. */
export function toDevelop(
  top: { links: { capabilityId: string; importance: Importance }[] }[],
  selected: string[],
  limit = 6,
  general: (id: string) => boolean = () => true,
): { capabilityId: string; count: number }[] {
  const have = new Set(selected);
  const m = new Map<string, { roles: number; w: number }>();
  for (const r of top)
    for (const l of r.links) {
      if (have.has(l.capabilityId) || l.importance === 'complementary') continue;
      const cur = m.get(l.capabilityId) ?? { roles: 0, w: 0 };
      m.set(l.capabilityId, { roles: cur.roles + 1, w: cur.w + IMPORTANCE[l.importance].weight });
    }
  const score = (id: string, x: { roles: number; w: number }) => x.roles * 10 + x.w + (general(id) ? 5 : 0);
  return [...m.entries()]
    .sort((a, b) => score(b[0], b[1]) - score(a[0], a[1]) || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([capabilityId, x]) => ({ capabilityId, count: x.roles }));
}
