// Client-safe shared types, formats, and 5-level progression ladder for Capability Assessments.
// Zero Node/DB imports so client components can import cleanly without bundling server code.

export type ValidationStatus = 'validated' | 'experimental';

export type AssessmentFormat =
  | 'sjt'
  | 'timed-flexibility'
  | 'trust-game'
  | 'verification'
  | 'creative-constraint'
  | 'leadership-sim'
  | 'ethical-dilemma'
  | 'communication';

export const FORMAT_LABELS: Record<AssessmentFormat, string> = {
  sjt: 'Situational Judgment',
  'timed-flexibility': 'Timed Flexibility',
  'trust-game': 'Trust & Cooperation Game',
  verification: 'Evidence Verification',
  'creative-constraint': 'Constraint Innovation',
  'leadership-sim': 'Leadership Simulation',
  'ethical-dilemma': 'Ethical Trade-off Lab',
  communication: 'Communication Challenge',
};

export interface CapabilityLevelDef {
  level: 1 | 2 | 3 | 4 | 5;
  label: string;
  minScore: number;
  summary: string;
}

export const CAPABILITY_LEVELS: readonly CapabilityLevelDef[] = [
  { level: 1, label: 'Foundation', minScore: 0, summary: 'Recognizes core signals and basic human principles.' },
  { level: 2, label: 'Developing', minScore: 50, summary: 'Applies structured judgment in predictable scenarios.' },
  { level: 3, label: 'Independent', minScore: 65, summary: 'Handles nuanced trade-offs reliably without supervision.' },
  { level: 4, label: 'Advanced', minScore: 78, summary: 'Calibrates decisions accurately under ambiguity and pressure.' },
  { level: 5, label: 'Professional Mastery', minScore: 90, summary: 'Consistently demonstrates high-stakes expertise and elevates teams.' },
];

export function levelForScore(score: number): CapabilityLevelDef {
  if (score >= 90) return CAPABILITY_LEVELS[4];
  if (score >= 78) return CAPABILITY_LEVELS[3];
  if (score >= 65) return CAPABILITY_LEVELS[2];
  if (score >= 50) return CAPABILITY_LEVELS[1];
  return CAPABILITY_LEVELS[0];
}

export interface AssessmentOption {
  id: string;
  label: string;
  rationale: string;
  scores: Record<string, number>;
}

export interface AssessmentScenario {
  id: string;
  prompt: string;
  context: string;
  options: AssessmentOption[];
}

export interface AssessmentDimension {
  key: string;
  label: string;
  description: string;
  practiceDrill: string;
}

export interface AssessmentDef {
  id: string;
  slug: string;
  title: string;
  summary: string;
  whatItMeasures: string;
  howItWorks: string;
  methodology: string;
  validationStatus: ValidationStatus;
  durationMinutes: number;
  familyId: string;
  version?: string;
  format?: AssessmentFormat;
  difficultyTier?: 1 | 2 | 3 | 4 | 5;
  difficultyLabel?: string;
  timerSecondsPerRound?: number;
  feedbackMode?: 'immediate' | 'delayed';
  ruleShiftRound?: number;
  capabilityIds: string[];
  relatedRoles: string[];
  dimensions: AssessmentDimension[];
  scenarios: AssessmentScenario[];
}

export interface AttemptSummary {
  id: string;
  assessmentSlug: string;
  assessmentVersion: string;
  difficulty: string;
  score: number;
  level: string;
  levelNum: number;
  accuracyPct: number;
  consistencyPct: number;
  adaptabilityPct: number;
  dimensionScores: Record<string, number>;
  recommendations: string[];
  durationSeconds: number;
  createdAt: string;
}
