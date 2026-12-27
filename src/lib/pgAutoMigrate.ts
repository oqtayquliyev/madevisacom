// Runtime self-healing for additive PostgreSQL migrations (026 -> 028).
// In Cloudflare Workers / Vercel deployments where predeploy did not run `npm run db:migrate`
// (for example, when DATABASE_URL is absent in the build environment or Hyperdrive is used only at runtime),
// this applies the missing purely additive migrations once under a Postgres advisory lock.
import type { Db } from './db.ts';
import { EXPECTED_SCHEMA, currentSchema } from './schema.ts';

export interface AdditiveMigration {
  name: string;
  sql: string;
}

export const ADDITIVE_PG_MIGRATIONS: readonly AdditiveMigration[] = [
  {
    name: '026_trace_hiq.sql',
    sql: `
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
`,
  },
  {
    name: '027_project_intelligence.sql',
    sql: `
CREATE TABLE IF NOT EXISTS hx_project_blueprints (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Software development',
  summary TEXT NOT NULL DEFAULT '',
  work_order TEXT NOT NULL DEFAULT 'sequential' CHECK (work_order IN ('parallel', 'sequential')),
  objectives_json TEXT NOT NULL DEFAULT '[]',
  outcomes_json TEXT NOT NULL DEFAULT '[]',
  roles_json TEXT NOT NULL DEFAULT '[]',
  edges_json TEXT NOT NULL DEFAULT '[]',
  recommended_additions_json TEXT NOT NULL DEFAULT '[]',
  keywords TEXT NOT NULL DEFAULT '',
  origin TEXT NOT NULL DEFAULT 'seed' CHECK (origin IN ('seed', 'admin')),
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft', 'archived')),
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS hx_project_blueprints_status ON hx_project_blueprints(status, category);

CREATE TABLE IF NOT EXISTS hx_project_plans (
  id TEXT PRIMARY KEY,
  owner_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  blueprint_slug TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  project_type TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Software development',
  objectives_json TEXT NOT NULL DEFAULT '[]',
  outcomes_json TEXT NOT NULL DEFAULT '[]',
  brief TEXT NOT NULL DEFAULT '',
  work_order TEXT NOT NULL DEFAULT 'sequential' CHECK (work_order IN ('parallel', 'sequential')),
  roles_json TEXT NOT NULL DEFAULT '[]',
  edges_json TEXT NOT NULL DEFAULT '[]',
  product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS hx_project_plans_owner ON hx_project_plans(owner_id, updated_at);
CREATE INDEX IF NOT EXISTS hx_project_plans_product ON hx_project_plans(product_id);

CREATE TABLE IF NOT EXISTS hx_role_invites (
  id TEXT PRIMARY KEY,
  plan_id TEXT NOT NULL REFERENCES hx_project_plans(id) ON DELETE CASCADE,
  role_uid TEXT NOT NULL,
  role_title TEXT NOT NULL,
  pro_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  inviter_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'accepted', 'declined')),
  created_at TEXT NOT NULL,
  UNIQUE (plan_id, role_uid, pro_user_id)
);
CREATE INDEX IF NOT EXISTS hx_role_invites_plan ON hx_role_invites(plan_id);
CREATE INDEX IF NOT EXISTS hx_role_invites_pro ON hx_role_invites(pro_user_id);

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'hx_project_blueprints',
    'hx_project_plans',
    'hx_role_invites'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
      EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
    END IF;
  END LOOP;
END $$;
`,
  },
  {
    name: '028_master_evolution.sql',
    sql: `
ALTER TABLE hx_capabilities ADD COLUMN IF NOT EXISTS indicators TEXT NOT NULL DEFAULT '';
ALTER TABLE hx_capabilities ADD COLUMN IF NOT EXISTS related_caps TEXT NOT NULL DEFAULT '';
ALTER TABLE hx_capabilities ADD COLUMN IF NOT EXISTS ai_exposure TEXT NOT NULL DEFAULT 'Low';
ALTER TABLE hx_capabilities ADD COLUMN IF NOT EXISTS assessment_methods TEXT NOT NULL DEFAULT '';
ALTER TABLE hx_capabilities ADD COLUMN IF NOT EXISTS development_methods TEXT NOT NULL DEFAULT '';
ALTER TABLE hx_capabilities ADD COLUMN IF NOT EXISTS importance_tier TEXT NOT NULL DEFAULT 'essential';

ALTER TABLE hx_project_blueprints ADD COLUMN IF NOT EXISTS phases_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE hx_project_blueprints ADD COLUMN IF NOT EXISTS typical_budget_cents INTEGER NOT NULL DEFAULT 0;
ALTER TABLE hx_project_blueprints ADD COLUMN IF NOT EXISTS typical_weeks INTEGER NOT NULL DEFAULT 6;

ALTER TABLE hx_project_plans ADD COLUMN IF NOT EXISTS phases_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE hx_project_plans ADD COLUMN IF NOT EXISTS constraints TEXT NOT NULL DEFAULT '';
ALTER TABLE hx_project_plans ADD COLUMN IF NOT EXISTS target_budget_cents INTEGER NOT NULL DEFAULT 0;
ALTER TABLE hx_project_plans ADD COLUMN IF NOT EXISTS deadline TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS hx_assessments (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  family_id TEXT NOT NULL REFERENCES hx_families(id),
  instrument_type TEXT NOT NULL CHECK (instrument_type IN ('validated', 'experimental')),
  methodology TEXT NOT NULL,
  duration_min INTEGER NOT NULL DEFAULT 5,
  summary TEXT NOT NULL DEFAULT '',
  measures_text TEXT NOT NULL DEFAULT '',
  how_it_works TEXT NOT NULL DEFAULT '',
  capability_ids TEXT NOT NULL DEFAULT '',
  scenarios_json TEXT NOT NULL DEFAULT '[]',
  development_json TEXT NOT NULL DEFAULT '[]',
  published INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS hx_assessments_family ON hx_assessments(family_id, published);

CREATE TABLE IF NOT EXISTS hx_assessment_attempts (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  session_key TEXT NOT NULL DEFAULT '',
  assessment_id TEXT NOT NULL REFERENCES hx_assessments(id) ON DELETE CASCADE,
  score INTEGER NOT NULL DEFAULT 0,
  level_label TEXT NOT NULL DEFAULT '',
  answers_json TEXT NOT NULL DEFAULT '[]',
  dimensions_json TEXT NOT NULL DEFAULT '[]',
  recommendations_json TEXT NOT NULL DEFAULT '[]',
  duration_sec INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS hx_attempts_user ON hx_assessment_attempts(user_id, created_at);
CREATE INDEX IF NOT EXISTS hx_attempts_session ON hx_assessment_attempts(session_key, created_at);
CREATE INDEX IF NOT EXISTS hx_attempts_assessment ON hx_assessment_attempts(assessment_id, created_at);

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['hx_assessments', 'hx_assessment_attempts']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
      EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
    END IF;
  END LOOP;
END $$;
`,
  },
  {
    name: '029_capability_development.sql',
    sql: `
ALTER TABLE hx_assessment_attempts ADD COLUMN IF NOT EXISTS assessment_version TEXT NOT NULL DEFAULT 'v2.0';
ALTER TABLE hx_assessment_attempts ADD COLUMN IF NOT EXISTS difficulty TEXT NOT NULL DEFAULT 'standard';
ALTER TABLE hx_assessment_attempts ADD COLUMN IF NOT EXISTS accuracy_pct INTEGER NOT NULL DEFAULT 0;
ALTER TABLE hx_assessment_attempts ADD COLUMN IF NOT EXISTS consistency_pct INTEGER NOT NULL DEFAULT 0;
ALTER TABLE hx_assessment_attempts ADD COLUMN IF NOT EXISTS adaptability_pct INTEGER NOT NULL DEFAULT 0;
ALTER TABLE hx_assessment_attempts ADD COLUMN IF NOT EXISTS level_num INTEGER NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS hx_dev_paths (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  session_key TEXT NOT NULL DEFAULT '',
  current_role_id INTEGER REFERENCES hx_roles(id) ON DELETE SET NULL,
  current_role_title TEXT NOT NULL DEFAULT '',
  target_role_id INTEGER REFERENCES hx_roles(id) ON DELETE SET NULL,
  target_role_title TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS hx_dev_paths_user ON hx_dev_paths(user_id, updated_at);
CREATE INDEX IF NOT EXISTS hx_dev_paths_session ON hx_dev_paths(session_key, updated_at);

CREATE TABLE IF NOT EXISTS hx_certificates (
  id TEXT PRIMARY KEY,
  cert_code TEXT NOT NULL UNIQUE,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  session_key TEXT NOT NULL DEFAULT '',
  holder_name TEXT NOT NULL,
  capability_id TEXT NOT NULL DEFAULT '',
  capability_name TEXT NOT NULL,
  assessment_slug TEXT NOT NULL,
  assessment_title TEXT NOT NULL,
  assessment_version TEXT NOT NULL DEFAULT 'v2.0',
  methodology TEXT NOT NULL DEFAULT '',
  achieved_level TEXT NOT NULL,
  level_num INTEGER NOT NULL DEFAULT 1,
  score INTEGER NOT NULL DEFAULT 0,
  attempt_id TEXT REFERENCES hx_assessment_attempts(id) ON DELETE SET NULL,
  issued_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS hx_certificates_user ON hx_certificates(user_id, issued_at);
CREATE INDEX IF NOT EXISTS hx_certificates_session ON hx_certificates(session_key, issued_at);
CREATE INDEX IF NOT EXISTS hx_certificates_code ON hx_certificates(cert_code);

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['hx_dev_paths', 'hx_certificates']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
      EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
    END IF;
  END LOOP;
END $$;
`,
  },
];

const g = globalThis as unknown as { __wmPgSchemaVersion?: string };

export function resetPgSchemaCache() {
  g.__wmPgSchemaVersion = undefined;
}

/**
 * Checks whether a Postgres database is lagging behind EXPECTED_SCHEMA on additive
 * migrations (026–028) and applies them safely inside an advisory-locked transaction.
 * Safe for Cloudflare Workers isolates: never shares a request's DB socket across requests.
 */
export async function ensurePostgresSchema(db: Db): Promise<string | null> {
  if (db.kind !== 'postgres') return EXPECTED_SCHEMA;
  if (process.env.WM_SKIP_AUTO_MIGRATE === '1') return currentSchema(db);
  if (g.__wmPgSchemaVersion && g.__wmPgSchemaVersion >= EXPECTED_SCHEMA) {
    return g.__wmPgSchemaVersion;
  }

  let current: string | null = null;
  try {
    current = await currentSchema(db);
    if (!current) return null;
    if (current >= EXPECTED_SCHEMA) {
      g.__wmPgSchemaVersion = current;
      return current;
    }
    // Only auto-apply when the base schema through 025_human_advantage.sql is already present.
    if (current < '025_human_advantage.sql') return current;

    await db.tx(async (t) => {
      await t.run("SET LOCAL lock_timeout = '5s'");
      await t.run("SET LOCAL statement_timeout = '25s'");
      await t.run('SELECT pg_advisory_xact_lock(4207312)');
      const rows = await t.all<{ name: string }>('SELECT name FROM schema_migrations');
      const applied = new Set(rows.map((r) => r.name));
      const now = new Date().toISOString();
      for (const m of ADDITIVE_PG_MIGRATIONS) {
        if (applied.has(m.name)) continue;
        await t.run(m.sql);
        await t.run(
          'INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?) ON CONFLICT (name) DO NOTHING',
          [m.name, now],
        );
      }
    });

    g.__wmPgSchemaVersion = EXPECTED_SCHEMA;
    console.log(`[db] auto-applied additive Postgres migrations up to ${EXPECTED_SCHEMA}`);
    return EXPECTED_SCHEMA;
  } catch (err) {
    console.error(`[db] runtime Postgres auto-migration skipped: ${err instanceof Error ? err.message : String(err)}`);
    return current;
  }
}
