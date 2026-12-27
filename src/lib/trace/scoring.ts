// Deterministic TRACE (Task ownership, Reasoning, Authorship, Contribution & Evidence)
// and HIQ (Human Insight Questions) scoring engine.
// Pure functions only — safe for tests, server actions, and API routes.

export const RUBRIC_VERSION = 'trace-v1.0';
export const DETERMINISTIC_MODEL_VERSION = 'trace-rubric-v1.0';

export type BehavioralScore = 0 | 1 | 2 | 3 | 4;

export const BEHAVIORAL_LABELS: Record<BehavioralScore, string> = {
  0: 'No evidence',
  1: 'Weak contribution',
  2: 'Competent',
  3: 'Strong',
  4: 'Exceptional',
};

export interface WeightedDimensionDef {
  code: string;
  name: string;
  weight: number; // percentage weight summing to 100
  description: string;
}

export const HCI_DIMENSIONS: readonly WeightedDimensionDef[] = [
  {
    code: 'independent_thinking',
    name: 'Independent thinking',
    weight: 25,
    description: 'Questions assumptions, frames the problem independently, and brings original judgment beyond the prompt.',
  },
  {
    code: 'problem_solving',
    name: 'Problem solving',
    weight: 25,
    description: 'Diagnoses root causes, evaluates constraints and trade-offs, and adapts cleanly when realities shift.',
  },
  {
    code: 'professional_craftsmanship',
    name: 'Professional craftsmanship',
    weight: 20,
    description: 'Executes with domain rigor, clean working artifacts, revision discipline, and attention to real-world edge cases.',
  },
  {
    code: 'creative_contribution',
    name: 'Creative contribution',
    weight: 15,
    description: 'Introduces non-obvious ideas, rejected alternatives with rationale, and distinctive execution choices.',
  },
  {
    code: 'accountability',
    name: 'Accountability',
    weight: 15,
    description: 'Owns outcomes, defends decisions transparently, communicates risks early, and integrates client feedback.',
  },
] as const;

export type HciDimensionCode = (typeof HCI_DIMENSIONS)[number]['code'];

export const QIS_DIMENSIONS: readonly WeightedDimensionDef[] = [
  {
    code: 'specificity',
    name: 'Specificity',
    weight: 20,
    description: 'Tied directly to the actual brief, domain, deliverable, or constraint rather than generic hiring talk.',
  },
  {
    code: 'critical_thinking',
    name: 'Critical thinking',
    weight: 25,
    description: 'Requires diagnosing trade-offs, challenging assumptions, or prioritizing under real constraints.',
  },
  {
    code: 'originality',
    name: 'Originality',
    weight: 20,
    description: 'Invites a non-formulaic viewpoint that cannot be answered with a memorized cover letter.',
  },
  {
    code: 'open_mindedness',
    name: 'Open-mindedness',
    weight: 15,
    description: 'Allows multiple valid expert paths and probes how the freelancer handles uncertainty or being wrong.',
  },
  {
    code: 'human_insight',
    name: 'Human insight',
    weight: 20,
    description: 'Surfaces lived judgment, user/stakeholder empathy, taste, and practical accountability.',
  },
] as const;

export const AHIS_DIMENSIONS: readonly WeightedDimensionDef[] = [
  {
    code: 'depth_of_reasoning',
    name: 'Depth of reasoning',
    weight: 25,
    description: 'Explains why—links causes, trade-offs, and consequences instead of repeating buzzwords.',
  },
  {
    code: 'contextual_understanding',
    name: 'Contextual understanding',
    weight: 20,
    description: 'Engages directly with the specific project brief, audience, constraints, and intended outcome.',
  },
  {
    code: 'original_thinking',
    name: 'Original thinking',
    weight: 20,
    description: 'Offers a concrete perspective, non-obvious risk, or counter-intuitive option worth exploring.',
  },
  {
    code: 'empathy_perspective',
    name: 'Empathy & perspective',
    weight: 15,
    description: 'Considers end users, stakeholders, or team realities—not just isolated technical perfection.',
  },
  {
    code: 'practical_judgment',
    name: 'Practical judgment',
    weight: 20,
    description: 'Proposes realistic next steps, validation checks, or fallback plans grounded in real delivery.',
  },
] as const;

export type QisTier =
  | 'generic'
  | 'basic_professional'
  | 'contextual'
  | 'critical_thinking'
  | 'original_thought_provoking';

export const QIS_TIER_LABELS: Record<QisTier, string> = {
  generic: 'Generic',
  basic_professional: 'Basic professional',
  contextual: 'Contextual',
  critical_thinking: 'Critical thinking',
  original_thought_provoking: 'Original & thought-provoking',
};

export type ComplexityTier = 'lightweight' | 'standard' | 'comprehensive';

export type EvidenceKind =
  | 'brief_interpretation'
  | 'proposed_approach'
  | 'decisions_reasoning'
  | 'work_iteration'
  | 'working_files'
  | 'rejected_alternatives'
  | 'final_deliverable'
  | 'defense_response'
  | 'client_feedback';

export const EVIDENCE_KIND_META: Record<EvidenceKind, { label: string; prompt: string; minTier: ComplexityTier }> = {
  brief_interpretation: {
    label: 'Brief interpretation',
    prompt: 'What is the real underlying problem, constraint, or assumption in the client brief?',
    minTier: 'lightweight',
  },
  proposed_approach: {
    label: 'Proposed approach',
    prompt: 'Outline your concrete plan, key steps, and what you will validate first.',
    minTier: 'lightweight',
  },
  decisions_reasoning: {
    label: 'Key decisions & reasoning',
    prompt: 'Document the important judgment calls you made and why you chose them.',
    minTier: 'standard',
  },
  work_iteration: {
    label: 'Meaningful work iterations',
    prompt: 'Show how the work evolved across drafts or checkpoints and what changed.',
    minTier: 'standard',
  },
  working_files: {
    label: 'Working files & revision history',
    prompt: 'Link or attach source files, commits, Figma history, or working drafts.',
    minTier: 'standard',
  },
  rejected_alternatives: {
    label: 'Rejected alternatives',
    prompt: 'Which plausible directions did you explore and explicitly set aside—and why?',
    minTier: 'comprehensive',
  },
  final_deliverable: {
    label: 'Final deliverable',
    prompt: 'Link or attach the completed work ready for client review.',
    minTier: 'lightweight',
  },
  defense_response: {
    label: 'Decision defense & edge cases',
    prompt: 'Explain how your work holds up under an unexpected constraint or client pushback.',
    minTier: 'comprehensive',
  },
  client_feedback: {
    label: 'Client feedback',
    prompt: 'Outcome notes or client review reflecting real-world performance.',
    minTier: 'standard',
  },
};

export const REQUIRED_EVIDENCE_BY_TIER: Record<ComplexityTier, readonly EvidenceKind[]> = {
  lightweight: ['brief_interpretation', 'proposed_approach', 'final_deliverable'],
  standard: [
    'brief_interpretation',
    'proposed_approach',
    'decisions_reasoning',
    'work_iteration',
    'final_deliverable',
  ],
  comprehensive: [
    'brief_interpretation',
    'proposed_approach',
    'decisions_reasoning',
    'work_iteration',
    'working_files',
    'rejected_alternatives',
    'final_deliverable',
    'defense_response',
  ],
};

export function clampBehavioralScore(score: number): BehavioralScore {
  if (!Number.isFinite(score)) return 0;
  const rounded = Math.round(score);
  if (rounded <= 0) return 0;
  if (rounded >= 4) return 4;
  return rounded as BehavioralScore;
}

export interface DimensionScoreInput {
  code: string;
  weight: number;
  score: number;
  hasEvidence?: boolean;
}

export interface WeightedScoreBreakdown {
  total: number; // 0 to 100 rounded integer
  exactTotal: number;
  dimensions: Array<{
    code: string;
    weight: number;
    behavioralScore: BehavioralScore;
    weightedPoints: number;
  }>;
}

/**
 * Core deterministic formula:
 *   SCORE = SUM(weight * dimension_score / 4)
 * Enforces the TRACE rule: never award points without supporting evidence
 * (when `hasEvidence === false`, score is forced to 0).
 */
export function calculateWeightedScore(items: readonly DimensionScoreInput[]): WeightedScoreBreakdown {
  let exact = 0;
  const dimensions = items.map((item) => {
    const safeWeight = Math.max(0, Math.min(100, Number(item.weight) || 0));
    const behavioralScore: BehavioralScore = item.hasEvidence === false ? 0 : clampBehavioralScore(item.score);
    const weightedPoints = Number(((safeWeight * behavioralScore) / 4).toFixed(2));
    exact += weightedPoints;
    return {
      code: item.code,
      weight: safeWeight,
      behavioralScore,
      weightedPoints,
    };
  });
  const clampedExact = Math.max(0, Math.min(100, Number(exact.toFixed(2))));
  return {
    total: Math.round(clampedExact),
    exactTotal: clampedExact,
    dimensions,
  };
}

export interface HciInputScores {
  independent_thinking: number;
  problem_solving: number;
  professional_craftsmanship: number;
  creative_contribution: number;
  accountability: number;
}

export function calculateHCI(
  scores: HciInputScores,
  options?: {
    weights?: Partial<Record<keyof HciInputScores, number>>;
    evidenceByDimension?: Partial<Record<keyof HciInputScores, boolean>>;
  },
): WeightedScoreBreakdown {
  return calculateWeightedScore(
    HCI_DIMENSIONS.map((d) => {
      const code = d.code as keyof HciInputScores;
      const weight = options?.weights?.[code] ?? d.weight;
      const hasEvidence = options?.evidenceByDimension?.[code] ?? true;
      return {
        code,
        weight,
        score: scores[code] ?? 0,
        hasEvidence,
      };
    }),
  );
}

export interface QisInputScores {
  specificity: number;
  critical_thinking: number;
  originality: number;
  open_mindedness: number;
  human_insight: number;
}

export function classifyQIS(qisScore: number): QisTier {
  const s = Math.max(0, Math.min(100, Math.round(qisScore)));
  if (s < 35) return 'generic';
  if (s < 55) return 'basic_professional';
  if (s < 72) return 'contextual';
  if (s < 86) return 'critical_thinking';
  return 'original_thought_provoking';
}

export function calculateQIS(scores: QisInputScores): WeightedScoreBreakdown & { tier: QisTier } {
  const breakdown = calculateWeightedScore(
    QIS_DIMENSIONS.map((d) => ({
      code: d.code,
      weight: d.weight,
      score: scores[d.code as keyof QisInputScores] ?? 0,
    })),
  );
  return {
    ...breakdown,
    tier: classifyQIS(breakdown.total),
  };
}

export interface AhisInputScores {
  depth_of_reasoning: number;
  contextual_understanding: number;
  original_thinking: number;
  empathy_perspective: number;
  practical_judgment: number;
}

export function calculateAHIS(
  scores: AhisInputScores,
  hasSupportingSubstance = true,
): WeightedScoreBreakdown {
  return calculateWeightedScore(
    AHIS_DIMENSIONS.map((d) => ({
      code: d.code,
      weight: d.weight,
      score: scores[d.code as keyof AhisInputScores] ?? 0,
      hasEvidence: hasSupportingSubstance,
    })),
  );
}

/**
 * Scales assessment complexity to project value and profession so small projects
 * are never burdened with excessive paperwork.
 */
export function complexityTierForBudget(budgetCents: number, professionSlug?: string): ComplexityTier {
  const dollars = Math.max(0, Math.round((budgetCents || 0) / 100));
  const highRigour = professionSlug === 'software-development' || professionSlug === 'product-management' || professionSlug === 'business-consulting';
  if (dollars >= 2500 || (highRigour && dollars >= 1500)) return 'comprehensive';
  if (dollars >= 400 || (highRigour && dollars >= 250)) return 'standard';
  return 'lightweight';
}

/**
 * Evidence Confidence (0–100) measures completeness and reliability of supporting
 * artifacts — kept strictly separate from Human Skill Score and HCI.
 */
export function calculateEvidenceConfidence(input: {
  tier: ComplexityTier;
  presentKinds: readonly EvidenceKind[];
  hasWorkingArtifacts: boolean;
  hasClientFeedback: boolean;
  substantiveItemCount: number;
}): number {
  const required = REQUIRED_EVIDENCE_BY_TIER[input.tier];
  const uniqueKinds = new Set(input.presentKinds);
  const coveredRequired = required.filter((k) => uniqueKinds.has(k)).length;
  const coverageRatio = required.length > 0 ? coveredRequired / required.length : 0;

  let score = Math.round(coverageRatio * 65);
  if (input.hasWorkingArtifacts) score += 15;
  if (input.hasClientFeedback) score += 10;
  if (input.substantiveItemCount >= required.length) score += 10;
  else if (input.substantiveItemCount >= Math.max(1, Math.ceil(required.length / 2))) score += 5;

  return Math.max(0, Math.min(100, score));
}

export function computeReviewerAgreement(aiScore: number | null | undefined, humanScore: number): number | null {
  if (aiScore == null || !Number.isFinite(aiScore)) return null;
  return Math.round(humanScore - aiScore);
}

export function validateWeightsSum(weights: readonly number[]): boolean {
  const sum = weights.reduce((acc, w) => acc + (Number.isFinite(w) ? w : 0), 0);
  return Math.round(sum) === 100;
}

const PROFESSION_MATCHERS: Array<{ slug: string; patterns: RegExp }> = [
  { slug: 'ui-ux-design', patterns: /\b(ui\/?ux|ux|ui\b|product design|interaction design|figma|wireframe|prototype|usability|design system)\b/i },
  { slug: 'graphic-design', patterns: /\b(graphic|brand|logo|identity|illustration|packaging|typography|poster|visual design|art direction)\b/i },
  { slug: 'software-development', patterns: /\b(software|engineer|developer|frontend|backend|full[- ]?stack|react|next\.?js|typescript|python|api|devops|mobile app|ios|android|code|web dev)\b/i },
  { slug: 'copywriting', patterns: /\b(copywrit|writer|writing|content|editorial|landing page copy|ux writing|technical writ|script|newsletter|ghostwrit|blog)\b/i },
  { slug: 'marketing', patterns: /\b(marketing|growth|seo|paid ads|performance|campaign|social media|go-to-market|gtm|email marketing|demand gen|positioning)\b/i },
  { slug: 'product-management', patterns: /\b(product manag|roadmap|prd|discovery|pm\b|product strat|prioritiz|sprint|product owner)\b/i },
  { slug: 'photography', patterns: /\b(photo|photographer|portrait|product shoot|still life|lighting|retouch|editorial shoot)\b/i },
  { slug: 'video-production', patterns: /\b(video|film|editor|editing|motion|cinema|documentary|commercial|color grad|sound design|youtube|reels)\b/i },
  { slug: 'business-consulting', patterns: /\b(consult|strategy|operations|finance|pricing|audit|advisory|market entry|business model|m&a|revops)\b/i },
];

export function matchProfessionSlug(text: string): string {
  const hay = (text || '').trim();
  if (!hay) return 'software-development';
  for (const m of PROFESSION_MATCHERS) {
    if (m.patterns.test(hay)) return m.slug;
  }
  return 'software-development';
}
