-- TRACE Human Contribution & Intelligent Proposal System (HIQ) for PostgreSQL / Neon / Supabase
-- Additive migration: preserves all existing tables and records.

CREATE TABLE IF NOT EXISTS trace_frameworks (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  profession TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  rubric_version TEXT NOT NULL DEFAULT 'trace-v1.0',
  active INTEGER NOT NULL DEFAULT 1,
  origin TEXT NOT NULL DEFAULT 'seed' CHECK (origin IN ('seed', 'admin')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS trace_frameworks_active ON trace_frameworks(active, profession);

CREATE TABLE IF NOT EXISTS trace_dimensions (
  id TEXT PRIMARY KEY,
  framework_id TEXT NOT NULL REFERENCES trace_frameworks(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  weight INTEGER NOT NULL CHECK (weight >= 0 AND weight <= 100),
  description TEXT NOT NULL DEFAULT '',
  rubric_json TEXT NOT NULL DEFAULT '{}',
  position INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  UNIQUE (framework_id, code)
);
CREATE INDEX IF NOT EXISTS trace_dimensions_fw ON trace_dimensions(framework_id, position);

CREATE TABLE IF NOT EXISTS profession_competencies (
  id TEXT PRIMARY KEY,
  framework_id TEXT NOT NULL REFERENCES trace_frameworks(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  assessment_questions_json TEXT NOT NULL DEFAULT '[]',
  behavioral_indicators_json TEXT NOT NULL DEFAULT '[]',
  scoring_rubric_json TEXT NOT NULL DEFAULT '{}',
  position INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS profession_competencies_fw ON profession_competencies(framework_id, active);

CREATE TABLE IF NOT EXISTS trace_assessments (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  seat_id TEXT REFERENCES seats(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  framework_id TEXT NOT NULL REFERENCES trace_frameworks(id),
  complexity_tier TEXT NOT NULL DEFAULT 'standard' CHECK (complexity_tier IN ('lightweight', 'standard', 'comprehensive')),
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'preliminary', 'insufficient_evidence', 'verified', 'flagged', 'disputed')),
  human_skill_score INTEGER CHECK (human_skill_score IS NULL OR (human_skill_score >= 0 AND human_skill_score <= 100)),
  human_contribution_score INTEGER CHECK (human_contribution_score IS NULL OR (human_contribution_score >= 0 AND human_contribution_score <= 100)),
  evidence_confidence INTEGER NOT NULL DEFAULT 0 CHECK (evidence_confidence >= 0 AND evidence_confidence <= 100),
  original_hci INTEGER CHECK (original_hci IS NULL OR (original_hci >= 0 AND original_hci <= 100)),
  final_hci INTEGER CHECK (final_hci IS NULL OR (final_hci >= 0 AND final_hci <= 100)),
  rubric_version TEXT NOT NULL DEFAULT 'trace-v1.0',
  model_version TEXT NOT NULL DEFAULT 'trace-rubric-v1.0',
  summary TEXT NOT NULL DEFAULT '',
  verified_claims_json TEXT NOT NULL DEFAULT '[]',
  unsupported_claims_json TEXT NOT NULL DEFAULT '[]',
  flagged_reason TEXT NOT NULL DEFAULT '',
  reviewer_id TEXT REFERENCES users(id),
  verified_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (seat_id, user_id)
);
CREATE INDEX IF NOT EXISTS trace_assessments_user ON trace_assessments(user_id, status);
CREATE INDEX IF NOT EXISTS trace_assessments_product ON trace_assessments(product_id, status);
CREATE INDEX IF NOT EXISTS trace_assessments_framework ON trace_assessments(framework_id, status);

CREATE TABLE IF NOT EXISTS trace_evidence (
  id TEXT PRIMARY KEY,
  assessment_id TEXT NOT NULL REFERENCES trace_assessments(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN (
    'brief_interpretation',
    'proposed_approach',
    'decisions_reasoning',
    'work_iteration',
    'working_files',
    'rejected_alternatives',
    'final_deliverable',
    'defense_response',
    'client_feedback'
  )),
  title TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL,
  artifact_url TEXT NOT NULL DEFAULT '',
  upload_id TEXT REFERENCES uploads(id),
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS trace_evidence_assessment ON trace_evidence(assessment_id, kind);

CREATE TABLE IF NOT EXISTS trace_assessment_scores (
  id TEXT PRIMARY KEY,
  assessment_id TEXT NOT NULL REFERENCES trace_assessments(id) ON DELETE CASCADE,
  dimension_code TEXT NOT NULL,
  dimension_name TEXT NOT NULL,
  weight_snapshot INTEGER NOT NULL CHECK (weight_snapshot >= 0 AND weight_snapshot <= 100),
  behavioral_score INTEGER NOT NULL CHECK (behavioral_score >= 0 AND behavioral_score <= 4),
  weighted_points REAL NOT NULL DEFAULT 0,
  evidence_refs_json TEXT NOT NULL DEFAULT '[]',
  rationale TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'preliminary' CHECK (source IN ('preliminary', 'human_reviewer', 'final')),
  rubric_version TEXT NOT NULL DEFAULT 'trace-v1.0',
  created_at TEXT NOT NULL,
  UNIQUE (assessment_id, dimension_code, source)
);
CREATE INDEX IF NOT EXISTS trace_assessment_scores_a ON trace_assessment_scores(assessment_id, source);

CREATE TABLE IF NOT EXISTS human_insight_questions (
  id TEXT PRIMARY KEY,
  framework_id TEXT REFERENCES trace_frameworks(id) ON DELETE SET NULL,
  product_id TEXT REFERENCES products(id) ON DELETE CASCADE,
  seat_id TEXT REFERENCES seats(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  category TEXT NOT NULL,
  skill TEXT NOT NULL DEFAULT '',
  assessment_dimensions_json TEXT NOT NULL DEFAULT '[]',
  qis_score INTEGER NOT NULL DEFAULT 0 CHECK (qis_score >= 0 AND qis_score <= 100),
  qis_tier TEXT NOT NULL DEFAULT 'contextual' CHECK (qis_tier IN ('generic', 'basic_professional', 'contextual', 'critical_thinking', 'original_thought_provoking')),
  difficulty TEXT NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('foundational', 'medium', 'advanced')),
  behavioral_indicators_json TEXT NOT NULL DEFAULT '[]',
  strong_example TEXT NOT NULL DEFAULT '',
  weak_example TEXT NOT NULL DEFAULT '',
  contextual_relevance TEXT NOT NULL DEFAULT '',
  origin TEXT NOT NULL DEFAULT 'seed' CHECK (origin IN ('seed', 'generated', 'admin', 'followup')),
  active INTEGER NOT NULL DEFAULT 1,
  times_asked INTEGER NOT NULL DEFAULT 0,
  effectiveness_score REAL,
  created_by TEXT REFERENCES users(id),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS hiq_category_active ON human_insight_questions(category, active, qis_score);
CREATE INDEX IF NOT EXISTS hiq_product_seat ON human_insight_questions(product_id, seat_id);

CREATE TABLE IF NOT EXISTS question_evaluations (
  id TEXT PRIMARY KEY,
  question_id TEXT NOT NULL REFERENCES human_insight_questions(id) ON DELETE CASCADE,
  specificity INTEGER NOT NULL CHECK (specificity >= 0 AND specificity <= 4),
  critical_thinking INTEGER NOT NULL CHECK (critical_thinking >= 0 AND critical_thinking <= 4),
  originality INTEGER NOT NULL CHECK (originality >= 0 AND originality <= 4),
  open_mindedness INTEGER NOT NULL CHECK (open_mindedness >= 0 AND open_mindedness <= 4),
  human_insight INTEGER NOT NULL CHECK (human_insight >= 0 AND human_insight <= 4),
  qis_score INTEGER NOT NULL CHECK (qis_score >= 0 AND qis_score <= 100),
  tier TEXT NOT NULL CHECK (tier IN ('generic', 'basic_professional', 'contextual', 'critical_thinking', 'original_thought_provoking')),
  rationale TEXT NOT NULL DEFAULT '',
  rubric_version TEXT NOT NULL DEFAULT 'trace-v1.0',
  model_version TEXT NOT NULL DEFAULT 'trace-rubric-v1.0',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS question_evaluations_q ON question_evaluations(question_id, created_at);

CREATE TABLE IF NOT EXISTS proposal_question_responses (
  id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL REFERENCES seat_requests(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  seat_id TEXT NOT NULL REFERENCES seats(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES human_insight_questions(id) ON DELETE CASCADE,
  question_text_snapshot TEXT NOT NULL,
  question_qis_snapshot INTEGER NOT NULL DEFAULT 0,
  answer_text TEXT NOT NULL,
  proposal_meta_json TEXT NOT NULL DEFAULT '{}',
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (request_id, question_id)
);
CREATE INDEX IF NOT EXISTS pqr_request ON proposal_question_responses(request_id, position);
CREATE INDEX IF NOT EXISTS pqr_user ON proposal_question_responses(user_id, created_at);

CREATE TABLE IF NOT EXISTS answer_evaluations (
  id TEXT PRIMARY KEY,
  response_id TEXT NOT NULL REFERENCES proposal_question_responses(id) ON DELETE CASCADE,
  request_id TEXT NOT NULL REFERENCES seat_requests(id) ON DELETE CASCADE,
  depth_of_reasoning INTEGER NOT NULL CHECK (depth_of_reasoning >= 0 AND depth_of_reasoning <= 4),
  contextual_understanding INTEGER NOT NULL CHECK (contextual_understanding >= 0 AND contextual_understanding <= 4),
  original_thinking INTEGER NOT NULL CHECK (original_thinking >= 0 AND original_thinking <= 4),
  empathy_perspective INTEGER NOT NULL CHECK (empathy_perspective >= 0 AND empathy_perspective <= 4),
  practical_judgment INTEGER NOT NULL CHECK (practical_judgment >= 0 AND practical_judgment <= 4),
  original_ahis INTEGER NOT NULL CHECK (original_ahis >= 0 AND original_ahis <= 100),
  final_ahis INTEGER NOT NULL CHECK (final_ahis >= 0 AND final_ahis <= 100),
  status TEXT NOT NULL DEFAULT 'preliminary' CHECK (status IN ('preliminary', 'insufficient_evidence', 'reviewed', 'overridden', 'flagged')),
  is_generic INTEGER NOT NULL DEFAULT 0,
  explanation_json TEXT NOT NULL DEFAULT '{}',
  unsupported_claims_json TEXT NOT NULL DEFAULT '[]',
  rubric_version TEXT NOT NULL DEFAULT 'trace-v1.0',
  model_version TEXT NOT NULL DEFAULT 'trace-rubric-v1.0',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS answer_evaluations_response ON answer_evaluations(response_id);
CREATE INDEX IF NOT EXISTS answer_evaluations_request ON answer_evaluations(request_id, status);

CREATE TABLE IF NOT EXISTS adaptive_followups (
  id TEXT PRIMARY KEY,
  response_id TEXT NOT NULL REFERENCES proposal_question_responses(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES human_insight_questions(id) ON DELETE CASCADE,
  attempt_number INTEGER NOT NULL CHECK (attempt_number IN (1, 2)),
  trigger_reason TEXT NOT NULL DEFAULT '',
  followup_question TEXT NOT NULL,
  answer_text TEXT NOT NULL DEFAULT '',
  ahis_after INTEGER CHECK (ahis_after IS NULL OR (ahis_after >= 0 AND ahis_after <= 100)),
  answered_at TEXT,
  created_at TEXT NOT NULL,
  UNIQUE (response_id, attempt_number)
);
CREATE INDEX IF NOT EXISTS adaptive_followups_resp ON adaptive_followups(response_id, attempt_number);

CREATE TABLE IF NOT EXISTS reviewer_assessments (
  id TEXT PRIMARY KEY,
  target_kind TEXT NOT NULL CHECK (target_kind IN ('trace_assessment', 'answer_evaluation')),
  target_id TEXT NOT NULL,
  reviewer_id TEXT NOT NULL REFERENCES users(id),
  scores_json TEXT NOT NULL DEFAULT '{}',
  overall_score INTEGER NOT NULL CHECK (overall_score >= 0 AND overall_score <= 100),
  ai_score_snapshot INTEGER,
  agreement_delta INTEGER,
  decision TEXT NOT NULL CHECK (decision IN ('confirmed', 'adjusted', 'flagged', 'reassessed')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS reviewer_assessments_target ON reviewer_assessments(target_kind, target_id, created_at);

CREATE TABLE IF NOT EXISTS assessment_audit_logs (
  id TEXT PRIMARY KEY,
  entity_kind TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  action TEXT NOT NULL,
  actor_id TEXT REFERENCES users(id),
  before_json TEXT NOT NULL DEFAULT '{}',
  after_json TEXT NOT NULL DEFAULT '{}',
  reason TEXT NOT NULL DEFAULT '',
  rubric_version TEXT NOT NULL DEFAULT 'trace-v1.0',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS assessment_audit_entity ON assessment_audit_logs(entity_kind, entity_id, created_at);
CREATE INDEX IF NOT EXISTS assessment_audit_time ON assessment_audit_logs(created_at);

-- Row level security: the app connects as the service role; nothing is exposed to anon or authenticated clients.
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'trace_frameworks',
    'trace_dimensions',
    'profession_competencies',
    'trace_assessments',
    'trace_evidence',
    'trace_assessment_scores',
    'human_insight_questions',
    'question_evaluations',
    'proposal_question_responses',
    'answer_evaluations',
    'adaptive_followups',
    'reviewer_assessments',
    'assessment_audit_logs'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
      EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
    END IF;
  END LOOP;
END $$;
