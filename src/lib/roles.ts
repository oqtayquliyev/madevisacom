// The seats a creator can put at their table. 3 to 5 seats per table by default; each seat
// is one role. Pure data, safe to import from client components.

export type RoleKey = 'designer' | 'copywriter' | 'analyst' | 'breaker' | 'human' | 'developer' | 'marketer' | 'investor' | 'user' | 'tester' | 'humanizer' | 'strategist';

export interface Role {
  key: RoleKey;
  name: string;
  /** The single question this seat answers. */
  asks: string;
  looksAt: string[];
  deliverable: string;
  minutes: number;
  color: string;
  /** Labels for the structured take form, phrased for this seat. */
  form: { works: string; fixes: string; suggestion: string; suggestionHint: string };
}

export const ROLES: Record<RoleKey, Role> = {
  designer: {
    key: 'designer',
    name: 'Designer',
    asks: 'Is it easy and pleasant to use?',
    looksAt: ['Visual hierarchy', 'Navigation and usability', 'Accessibility', 'Onboarding', 'Consistency', 'Friction in key flows'],
    deliverable: 'Prioritized design and usability fixes, each with a concrete example.',
    minutes: 30,
    color: '#D6408B',
    form: {
      works: 'What already works visually',
      fixes: 'Design fixes, most important first',
      suggestion: 'The one screen you would redesign first',
      suggestionHint: 'Describe the change, or link a sketch.',
    },
  },
  copywriter: {
    key: 'copywriter',
    name: 'Copywriter',
    asks: 'Do the words make me want it?',
    looksAt: ['Value proposition', 'Headline and calls to action', 'Clarity', 'Persuasive structure', 'Conversion friction', 'Tone'],
    deliverable: 'Specific copy fixes with rewritten examples and the reason for each.',
    minutes: 25,
    color: '#D99300',
    form: {
      works: 'Lines that already land',
      fixes: 'Copy that confuses or stalls, most important first',
      suggestion: 'Your rewrite of the headline (and why)',
      suggestionHint: 'Write the actual words you would ship.',
    },
  },
  strategist: {
    key: 'strategist',
    name: 'Strategist',
    asks: 'Is this the right thing, for the right people?',
    looksAt: ['Who it is really for', 'The one problem to win', 'What to cut', 'Positioning against alternatives', 'Pricing and packaging', 'Next 90 days'],
    deliverable: 'A one-page strategy read: who it is for, the wedge, what to cut and what to do next.',
    minutes: 35,
    color: '#0B7285',
    form: {
      works: 'Where the strategy is already sharp',
      fixes: 'Strategic gaps, most important first',
      suggestion: 'The one decision you would make this month',
      suggestionHint: 'Name the choice, and what you would stop doing.',
    },
  },
  analyst: {
    key: 'analyst',
    name: 'Business analyst',
    asks: 'Does the business case hold up?',
    looksAt: ['Positioning', 'Unsupported claims', 'Market assumptions', 'Competitors', 'Pricing logic', 'Risks and missing evidence'],
    deliverable: 'Assumptions to validate, risks, open questions and recommended research.',
    minutes: 40,
    color: '#3B5BDB',
    form: {
      works: 'Where the case is strong',
      fixes: 'Assumptions and risks to validate, biggest first',
      suggestion: 'The one experiment you would run this week',
      suggestionHint: 'What to test, how, and what result would change the plan.',
    },
  },
  breaker: {
    key: 'breaker',
    name: 'Security tester',
    asks: 'What breaks, and what could be abused?',
    looksAt: ['Broken links and states', 'Unexpected behaviour', 'Missing error states', 'Edge cases', 'Reliability', 'Accessibility failures'],
    deliverable: 'Reproducible issues with severity, steps, evidence and a suggested fix.',
    minutes: 35,
    color: '#2B2D31',
    form: {
      works: 'What held up under pressure',
      fixes: 'Issues found: steps to reproduce and severity, worst first',
      suggestion: 'The fix that would prevent the worst issue',
      suggestionHint: 'Only test what the creator authorized. No destructive or unauthorized testing.',
    },
  },
  human: {
    key: 'human',
    name: 'Final QA',
    asks: 'Does it hold together end to end, ready to ship?',
    looksAt: ['The whole journey start to finish', 'Fixes from earlier steps', 'Loose ends', 'Trust', 'Anything that would stop a launch', 'Go or no-go'],
    deliverable: 'A go or no-go with the remaining blockers, each with evidence.',
    minutes: 25,
    color: '#1F9D63',
    form: {
      works: 'What is ready to ship',
      fixes: 'Blockers that remain, most serious first',
      suggestion: 'Your go or no-go, and the one thing to do before launch',
      suggestionHint: 'Say it plainly: ship, or do not ship yet, and why.',
    },
  },
  developer: {
    key: 'developer',
    name: 'Developer',
    asks: 'Is it built to last?',
    looksAt: ['Performance', 'API and integration quality', 'Docs', 'Security basics', 'Developer experience', 'Technical claims'],
    deliverable: 'Technical observations with evidence, ranked by impact.',
    minutes: 35,
    color: '#6E56CF',
    form: {
      works: 'What is technically solid',
      fixes: 'Technical problems, highest impact first',
      suggestion: 'The engineering change you would make first',
      suggestionHint: 'Be specific: library, setting, endpoint or pattern.',
    },
  },
  marketer: {
    key: 'marketer',
    name: 'Marketer',
    asks: 'Can this find its people?',
    looksAt: ['Audience fit', 'Channels', 'Launch readiness', 'Shareability', 'Social proof', 'Retention hooks'],
    deliverable: 'Where the first users come from and what is missing before launch.',
    minutes: 25,
    color: '#0E91C9',
    form: {
      works: 'What will spread on its own',
      fixes: 'Gaps before launch, biggest first',
      suggestion: 'The first channel you would try, and the first post',
      suggestionHint: 'Name the channel and draft the opening line.',
    },
  },
  investor: {
    key: 'investor',
    name: 'Investor',
    asks: 'Would I back it?',
    looksAt: ['Market size', 'Moat', 'Team-product fit', 'Traction signals', 'Business model', 'Why now'],
    deliverable: 'The investment case for and against, and what evidence would change your mind.',
    minutes: 30,
    color: '#0F8F8B',
    form: {
      works: 'The strongest part of the case',
      fixes: 'Reasons I would pass, biggest first',
      suggestion: 'The milestone that would make me say yes',
      suggestionHint: 'A number, a customer, or a proof point.',
    },
  },
  user: {
    key: 'user',
    name: 'User',
    asks: 'Does it fit into my day?',
    looksAt: ['Daily workflow fit', 'Setup effort', 'Missing features', 'Compared with what I use now', 'Pricing for my situation', 'What I would tell a colleague'],
    deliverable: 'A week-in-the-life account: what you would use, what you would skip and what would make you switch.',
    minutes: 30,
    color: '#E8590C',
    form: {
      works: 'What fits my routine',
      fixes: 'What gets in my way, biggest first',
      suggestion: 'The one feature I would ask for',
      suggestionHint: 'Describe the moment you needed it.',
    },
  },
  tester: {
    key: 'tester',
    name: 'Tester',
    asks: 'Does it do what it says?',
    looksAt: ['Core flows end to end', 'Test cases and coverage', 'Cross-device and browser checks', 'Forms and validation', 'Regression risks', 'Release readiness'],
    deliverable: 'A test report: cases run, pass/fail, devices used and a go/no-go note.',
    minutes: 40,
    color: '#7048E8',
    form: {
      works: 'Flows that passed',
      fixes: 'Failed cases: device, steps and expected vs actual',
      suggestion: 'The test I would automate first',
      suggestionHint: 'Only test what the creator authorized.',
    },
  },
  humanizer: {
    key: 'humanizer',
    name: 'Humanizer',
    asks: 'Does it sound like a person wrote it?',
    looksAt: ['AI-sounding phrases', 'Rhythm and warmth', 'Brand voice', 'Emails and chat replies', 'Empty filler', 'Trust'],
    deliverable: 'Line-by-line rewrites that keep the meaning and lose the robotic tone.',
    minutes: 20,
    color: '#C2255C',
    form: {
      works: 'Lines that already sound human',
      fixes: 'Lines that read as machine-written, with your rewrite',
      suggestion: 'The one rule for the voice guide',
      suggestionHint: 'For example: never open with “I hope this finds you well”.',
    },
  },
};

export const ROLE_KEYS = Object.keys(ROLES) as RoleKey[];
export const DEFAULT_TABLE: RoleKey[] = ['analyst', 'copywriter', 'designer', 'breaker', 'human'];

/**
 * The order a table works in, from nothing to a finished, tested product:
 * plan → position → write → design → build → humanize → break → test → money check → real user.
 * A lower rank starts earlier. The bottle always points at the earliest step that still needs a person.
 */
export const ROLE_ORDER: Record<RoleKey, { rank: number; step: string }> = {
  strategist: { rank: 5, step: 'Strategy' },
  analyst: { rank: 10, step: 'Plan' },
  marketer: { rank: 20, step: 'Position' },
  copywriter: { rank: 30, step: 'Write' },
  designer: { rank: 40, step: 'Design' },
  developer: { rank: 50, step: 'Build' },
  humanizer: { rank: 55, step: 'Humanize' },
  breaker: { rank: 60, step: 'Break it' },
  tester: { rank: 70, step: 'Test (QA)' },
  investor: { rank: 80, step: 'Money check' },
  user: { rank: 90, step: 'User review' },
  human: { rank: 95, step: 'Final QA' },
};

/** Stable sort of anything with a role into working order. */
export function inWorkingOrder<T extends { role: RoleKey }>(items: readonly T[]): T[] {
  return items
    .map((it, i) => ({ it, i }))
    .sort((a, b) => ROLE_ORDER[a.it.role].rank - ROLE_ORDER[b.it.role].rank || a.i - b.i)
    .map((x) => x.it);
}
/** Seats per table: at least 3; the admin sets the maximum (5 by default). See budget.ts. */

export function isRole(v: unknown): v is RoleKey {
  return typeof v === 'string' && (ROLE_KEYS as string[]).includes(v);
}

export const CATEGORIES = [
  'Software development',
  'Web and mobile apps',
  'AI and machine learning',
  'Design and creative',
  'Video and animation',
  'Writing and content',
  'Marketing',
  'Sales and business development',
  'Data and analytics',
  'Finance and accounting',
  'Legal',
  'HR and recruiting',
  'Customer support',
  'Education and training',
  'Health',
  'E-commerce',
  'Games',
  'Research',
  'Translation',
  'Admin support',
  'Engineering and architecture',
  'Music and audio',
  'Other',
] as const;

/** Categories used before the list above; old projects keep them and they still validate. */
export const LEGACY_CATEGORIES = ['AI', 'Developer tools', 'Design tools', 'Productivity', 'Sales', 'Finance', 'Education', 'Consumer'] as const;

export const STAGES = [
  { key: 'idea', label: 'Idea' },
  { key: 'prototype', label: 'Prototype' },
  { key: 'beta', label: 'Beta' },
  { key: 'launched', label: 'Launched' },
] as const;
export type StageKey = (typeof STAGES)[number]['key'];

// ---------- Moth ranks (XP) ----------

export const RANKS = [
  { min: 0, name: 'Larva' },
  { min: 30, name: 'Moth' },
  { min: 100, name: 'Night flyer' },
  { min: 250, name: 'Lamplighter' },
  { min: 600, name: 'Luna moth' },
] as const;

export function rankFor(xp: number): { name: string; next: { name: string; at: number } | null } {
  let idx = 0;
  RANKS.forEach((r, i) => {
    if (xp >= r.min) idx = i;
  });
  const next = RANKS[idx + 1];
  return { name: RANKS[idx].name, next: next ? { name: next.name, at: next.min } : null };
}

export const XP = {
  approvedTake: 10,
  topTake: 25,
  spinBonus: 5,
} as const;

// ---------- Perspectives, contribution modes, evidence ----------

export type PerspectiveKey = 'experience' | 'clarity' | 'function' | 'business' | 'human';

/** The five categories of judgment. Roles are how a perspective is filled; they are not registration types. */
export const PERSPECTIVES: Record<PerspectiveKey, { name: string; asks: string; color: string }> = {
  experience: { name: 'Experience', asks: 'How does it feel and function for the people using it?', color: '#D6408B' },
  clarity: { name: 'Clarity and communication', asks: 'Do people understand the value, believe it and know what to do next?', color: '#D99300' },
  function: { name: 'Function and reliability', asks: 'Does it work reliably under the conditions it claims to support?', color: '#2B2D31' },
  business: { name: 'Business and market', asks: 'Does it make sense commercially?', color: '#3B5BDB' },
  human: { name: 'Human reality', asks: 'Does it fit what people actually need, expect and do?', color: '#1F9D63' },
};

export const PERSPECTIVE_OF: Record<RoleKey, PerspectiveKey> = {
  designer: 'experience',
  copywriter: 'clarity',
  humanizer: 'clarity',
  marketer: 'clarity',
  developer: 'function',
  tester: 'function',
  breaker: 'function',
  strategist: 'business',
  analyst: 'business',
  investor: 'business',
  human: 'human',
  user: 'human',
};

/** "What do you want to find out?" → the seats we suggest. Creators can change every seat afterwards. */
export const GOALS: { key: string; label: string; roles: RoleKey[] }[] = [
  { key: 'confusion', label: 'Understand what confuses people', roles: ['designer', 'copywriter', 'user', 'tester', 'human'] },
  { key: 'technical', label: 'Find technical problems', roles: ['tester', 'breaker', 'developer', 'designer', 'user'] },
  { key: 'conversion', label: 'Improve conversion', roles: ['analyst', 'marketer', 'copywriter', 'designer', 'user'] },
  { key: 'business', label: 'Challenge business assumptions', roles: ['strategist', 'analyst', 'marketer', 'investor', 'user'] },
  { key: 'audience', label: 'Hear from the target audience', roles: ['marketer', 'copywriter', 'designer', 'user', 'human'] },
  { key: 'ai', label: 'Assess AI-generated outputs', roles: ['marketer', 'copywriter', 'humanizer', 'tester', 'user'] },
  { key: 'balanced', label: 'A bit of everything', roles: ['analyst', 'copywriter', 'designer', 'breaker', 'human'] },
];

export type ModeKey = 'human_only' | 'human_led' | 'collab';

export const MODES: Record<ModeKey, { name: string; short: string; rule: string; useWhen: string }> = {
  human_only: {
    name: 'Human-only judgment',
    short: 'No AI',
    rule: 'You do the work and write your own conclusions. AI-generated analysis or answers are not allowed for the core submission.',
    useWhen: 'The task needs independent human observation or judgment.',
  },
  human_led: {
    name: 'Human-led, AI-assisted',
    short: 'AI for editing only',
    rule: 'You do the work and form your own conclusions. AI may help with grammar, formatting or organization, but must not replace the evaluation itself. You disclose any AI help.',
    useWhen: 'Recommended default for general product reviews.',
  },
  collab: {
    name: 'Human and AI collaboration',
    short: 'AI allowed',
    rule: 'AI use is allowed or required. You disclose what you and the AI each contributed and explain how you checked the result.',
    useWhen: 'AI product evaluation, prompt testing, benchmarking, human-versus-AI comparisons.',
  },
};
export const MODE_KEYS = Object.keys(MODES) as ModeKey[];
export const DEFAULT_MODE: ModeKey = 'human_led';
export function isMode(v: unknown): v is ModeKey {
  return typeof v === 'string' && (MODE_KEYS as string[]).includes(v);
}

export type EvidenceKey = 'none' | 'link' | 'steps' | 'both';
export const EVIDENCE: Record<EvidenceKey, { name: string; detail: string }> = {
  none: { name: 'Structured answers only', detail: 'No attachment needed. Your observations and findings are the evidence.' },
  link: { name: 'A link', detail: 'A screenshot, recording, document or page that shows what you saw.' },
  steps: { name: 'Step-by-step notes', detail: 'What you did, in order, and what happened at each step.' },
  both: { name: 'A link and step-by-step notes', detail: 'Both of the above.' },
};
export const EVIDENCE_KEYS = Object.keys(EVIDENCE) as EvidenceKey[];
export function isEvidence(v: unknown): v is EvidenceKey {
  return typeof v === 'string' && (EVIDENCE_KEYS as string[]).includes(v);
}

/** Proportional defaults: only hands-on seats need more than their own structured answers. */
export function defaultEvidence(role: RoleKey): EvidenceKey {
  if (role === 'breaker' || role === 'tester') return 'both';
  if (role === 'developer') return 'link';
  return 'none';
}

export type AiUse = 'none' | 'editing' | 'collab';
export const AI_USE: Record<AiUse, string> = {
  none: 'I did not use AI for this take',
  editing: 'I used AI only for grammar, formatting or organization',
  collab: 'I worked with AI and describe our roles below',
};

export function money(cents: number): string {
  const v = cents / 100;
  return `$${v.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: Number.isInteger(v) ? 0 : 2 })}`;
}

/** The eight roles shown first when picking roles; everything else sits behind "Show more roles". */
export const MAIN_ROLES: RoleKey[] = ['designer', 'developer', 'breaker', 'analyst', 'strategist', 'copywriter', 'humanizer', 'tester'];

// ---------- specialised roles ----------
// A seat has a lens (one of the roles above, which drives its take form, order and colour) and an optional
// specialised title: any occupation from the role market (/human-jobs) or one the client or professional types.

/** The name shown for a seat: its specialised title when it has one, otherwise the lens name. */
export function seatName(s: { role: RoleKey; role_label?: string | null }): string {
  return (s.role_label && s.role_label.trim()) || ROLES[s.role].name;
}

/** Cleans a typed specialised role title. */
export function cleanRoleLabel(v: unknown): string | null {
  if (v === undefined || v === null || v === '') return '';
  if (typeof v !== 'string') return null;
  const s = v.replace(/\s+/g, ' ').trim();
  if (s.length > 70) return null;
  if (/[<>{}]|https?:|www\./i.test(s)) return null;
  return s;
}

const LENS_RULES: [RegExp, RoleKey][] = [
  [/humaniz|tone of voice|voice editor/i, 'humanizer'],
  [/final qa|go.?live|launch readiness/i, 'human'],
  [/\b(qa|quality|tester|testing|evaluation|validat|inspect|verif|audit(or)?|reviewer|assurance)\b/i, 'tester'],
  [/secur|red team|penetration|fraud|forensic|safety|threat|incident|risk/i, 'breaker'],
  [/develop|engineer|software|devops|programm|architect(?!ure)|data scien|machine learning|\bml\b|technician|integrat/i, 'developer'],
  [/design|ux|ui\b|creative|art director|illustrat|photograph|visual|fashion|interior/i, 'designer'],
  [/writ|copy|editor|content|journal|translat|proofread|transcreat|story/i, 'copywriter'],
  [/market|seo|growth|sales|social media|brand|\bpr\b|community|advertis|media buy/i, 'marketer'],
  [/invest|portfolio|venture|banker|underwrit|actuar|valuat/i, 'investor'],
  [/analy|research|account|financ|econom|data|controller|planner|surveyor/i, 'analyst'],
  [/nurse|teacher|tutor|care|patient|customer|user|coach|therap|social work|counsel/i, 'user'],
];

/** The lens a specialised title works through, guessed from its words. The client can change it. */
export function lensFor(title: string): RoleKey {
  for (const [re, key] of LENS_RULES) if (re.test(title)) return key;
  return 'strategist';
}
