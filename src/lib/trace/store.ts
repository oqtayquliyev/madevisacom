// TRACE & HIQ Database Store
// Strictly compatible with both Neon PostgreSQL and local SQLite via src/lib/db.ts.
// Uses standard ANSI SQL conflict clauses and portable expressions.

import { getDb, nowIso, type Db } from '../db.ts';
import { randomId } from '../crypto.ts';
import {
  calculateHCI,
  complexityTierForBudget,
  computeReviewerAgreement,
  HCI_DIMENSIONS,
  matchProfessionSlug,
  RUBRIC_VERSION,
  validateWeightsSum,
  type ComplexityTier,
  type EvidenceKind,
  type QisTier,
} from './scoring.ts';
import {
  DEFAULT_DIMENSION_RUBRIC,
  defaultDimensionsForFramework,
  SEED_FRAMEWORKS,
} from './seed.ts';
import {
  evaluateAnswerAHIS,
  evaluateTraceEvidence,
  generateContextualQuestions,
  sanitizeUntrustedText,
  scoreQuestionDeterministic,
  scoreQuestionQIS,
} from './evaluator.ts';

// ---------------------------------------------------------------------------
// Idempotent Seeding (9 professions + dimensions + competencies + HIQ bank)
// ---------------------------------------------------------------------------

let seededPromise: Promise<void> | null = null;

export async function ensureTraceSeeded(db?: Db): Promise<void> {
  const d = db ?? (await getDb());
  // Check quickly if frameworks already exist (supports fresh test DBs safely).
  const countRow = await d.get<{ n: number }>('SELECT COUNT(*) AS n FROM trace_frameworks');
  if (countRow && Number(countRow.n) >= SEED_FRAMEWORKS.length) return;

  const doSeed = async () => {
    const now = nowIso();
    for (const fw of SEED_FRAMEWORKS) {
      const fwId = `fw_${fw.slug}`;
      await d.run(
        `INSERT INTO trace_frameworks (id, slug, profession, description, rubric_version, active, origin, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 1, 'seed', ?, ?)
         ON CONFLICT (slug) DO NOTHING`,
        [fwId, fw.slug, fw.profession, fw.description, RUBRIC_VERSION, now, now],
      );

      const storedFw = await d.get<{ id: string }>('SELECT id FROM trace_frameworks WHERE slug = ?', [fw.slug]);
      const realFwId = storedFw?.id ?? fwId;

      for (const dim of defaultDimensionsForFramework(fw)) {
        await d.run(
          `INSERT INTO trace_dimensions (id, framework_id, code, name, weight, description, rubric_json, position, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT (framework_id, code) DO NOTHING`,
          [
            `dim_${fw.slug}_${dim.code}`,
            realFwId,
            dim.code,
            dim.name,
            dim.weight,
            dim.description,
            JSON.stringify(dim.rubric),
            dim.position,
            now,
          ],
        );
      }

      const existingComps = await d.get<{ n: number }>(
        'SELECT COUNT(*) AS n FROM profession_competencies WHERE framework_id = ?',
        [realFwId],
      );
      if (!existingComps || Number(existingComps.n) === 0) {
        for (let i = 0; i < fw.competencies.length; i++) {
          const c = fw.competencies[i];
          await d.run(
            `INSERT INTO profession_competencies (id, framework_id, name, description, assessment_questions_json, behavioral_indicators_json, scoring_rubric_json, position, active, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
             ON CONFLICT (id) DO NOTHING`,
            [
              `comp_${fw.slug}_${i}`,
              realFwId,
              c.name,
              c.description,
              JSON.stringify(c.assessmentQuestions),
              JSON.stringify(c.behavioralIndicators),
              JSON.stringify(c.scoringRubric),
              i,
              now,
            ],
          );
        }
      }

      const existingQs = await d.get<{ n: number }>(
        "SELECT COUNT(*) AS n FROM human_insight_questions WHERE framework_id = ? AND origin = 'seed'",
        [realFwId],
      );
      if (!existingQs || Number(existingQs.n) === 0) {
        for (let i = 0; i < fw.questions.length; i++) {
          const q = fw.questions[i];
          const qId = `hiq_${fw.slug}_${i}`;
          const qEval = scoreQuestionDeterministic(q.questionText, `${fw.profession} ${q.skill} ${q.contextualRelevance}`);
          await d.run(
            `INSERT INTO human_insight_questions (
              id, framework_id, product_id, seat_id, question_text, category, skill,
              assessment_dimensions_json, qis_score, qis_tier, difficulty,
              behavioral_indicators_json, strong_example, weak_example, contextual_relevance,
              origin, active, times_asked, effectiveness_score, created_by, created_at, updated_at
            ) VALUES (?, ?, NULL, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'seed', 1, 0, NULL, NULL, ?, ?)
            ON CONFLICT (id) DO NOTHING`,
            [
              qId,
              realFwId,
              q.questionText,
              fw.profession,
              q.skill,
              JSON.stringify(q.assessmentDimensions),
              qEval.qis_score,
              qEval.tier,
              q.difficulty,
              JSON.stringify(q.behavioralIndicators),
              q.strongExample,
              q.weakExample,
              q.contextualRelevance,
              now,
              now,
            ],
          );
          await d.run(
            `INSERT INTO question_evaluations (
              id, question_id, specificity, critical_thinking, originality, open_mindedness, human_insight,
              qis_score, tier, rationale, rubric_version, model_version, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT (id) DO NOTHING`,
            [
              `qeval_${fw.slug}_${i}`,
              qId,
              qEval.specificity,
              qEval.critical_thinking,
              qEval.originality,
              qEval.open_mindedness,
              qEval.human_insight,
              qEval.qis_score,
              qEval.tier,
              qEval.rationale,
              qEval.rubric_version,
              qEval.model_version,
              now,
            ],
          );
        }
      }
    }
  };

  if (db) {
    await doSeed();
    return;
  }
  if (!seededPromise) {
    seededPromise = doSeed().finally(() => {
      seededPromise = null;
    });
  }
  await seededPromise;
}

// ---------------------------------------------------------------------------
// Audit Logging Helper
// ---------------------------------------------------------------------------

export async function logAssessmentAudit(
  db: Db,
  input: {
    entityKind: string;
    entityId: string;
    action: string;
    actorId: string | null;
    before?: unknown;
    after?: unknown;
    reason?: string;
    rubricVersion?: string;
  },
): Promise<void> {
  await db.run(
    `INSERT INTO assessment_audit_logs (id, entity_kind, entity_id, action, actor_id, before_json, after_json, reason, rubric_version, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      randomId(),
      input.entityKind,
      input.entityId,
      input.action,
      input.actorId,
      JSON.stringify(input.before ?? {}),
      JSON.stringify(input.after ?? {}),
      sanitizeUntrustedText(input.reason || '', 400),
      input.rubricVersion ?? RUBRIC_VERSION,
      nowIso(),
    ],
  );
}

// ---------------------------------------------------------------------------
// Frameworks, Dimensions & Competencies
// ---------------------------------------------------------------------------

export interface FrameworkWithDetails {
  id: string;
  slug: string;
  profession: string;
  description: string;
  rubric_version: string;
  active: number;
  origin: string;
  dimensions: Array<{
    id: string;
    code: string;
    name: string;
    weight: number;
    description: string;
    rubric: Record<string, string>;
    position: number;
  }>;
  competencies: Array<{
    id: string;
    name: string;
    description: string;
    assessment_questions: string[];
    behavioral_indicators: string[];
    scoring_rubric: Record<string, string>;
    active: number;
  }>;
}

function safeJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function listFrameworks(db?: Db): Promise<FrameworkWithDetails[]> {
  const d = db ?? (await getDb());
  await ensureTraceSeeded(d);
  const fws = await d.all<{
    id: string;
    slug: string;
    profession: string;
    description: string;
    rubric_version: string;
    active: number;
    origin: string;
  }>('SELECT id, slug, profession, description, rubric_version, active, origin FROM trace_frameworks ORDER BY profession ASC');

  const dims = await d.all<{
    id: string;
    framework_id: string;
    code: string;
    name: string;
    weight: number;
    description: string;
    rubric_json: string;
    position: number;
  }>('SELECT id, framework_id, code, name, weight, description, rubric_json, position FROM trace_dimensions ORDER BY position ASC');

  const comps = await d.all<{
    id: string;
    framework_id: string;
    name: string;
    description: string;
    assessment_questions_json: string;
    behavioral_indicators_json: string;
    scoring_rubric_json: string;
    active: number;
  }>('SELECT id, framework_id, name, description, assessment_questions_json, behavioral_indicators_json, scoring_rubric_json, active FROM profession_competencies ORDER BY position ASC');

  return fws.map((fw) => ({
    ...fw,
    dimensions: dims
      .filter((x) => x.framework_id === fw.id)
      .map((x) => ({
        id: x.id,
        code: x.code,
        name: x.name,
        weight: Number(x.weight),
        description: x.description,
        rubric: safeJson(x.rubric_json, {}),
        position: Number(x.position),
      })),
    competencies: comps
      .filter((c) => c.framework_id === fw.id)
      .map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description,
        assessment_questions: safeJson(c.assessment_questions_json, []),
        behavioral_indicators: safeJson(c.behavioral_indicators_json, []),
        scoring_rubric: safeJson(c.scoring_rubric_json, {}),
        active: Number(c.active),
      })),
  }));
}

export async function getFrameworkForRole(db: Db, roleAndBriefText: string): Promise<FrameworkWithDetails> {
  await ensureTraceSeeded(db);
  const slug = matchProfessionSlug(roleAndBriefText);
  const all = await listFrameworks(db);
  return all.find((f) => f.slug === slug && f.active === 1) ?? all[0];
}

export async function createProfessionFramework(
  db: Db,
  actorId: string,
  input: { profession: string; description: string },
): Promise<{ ok: true; id: string; slug: string } | { ok: false; error: string }> {
  const profession = sanitizeUntrustedText(input.profession, 80);
  if (profession.length < 2) return { ok: false, error: 'Profession name must be at least 2 characters.' };
  const slug = profession
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  if (!slug) return { ok: false, error: 'Invalid profession name.' };

  const exists = await db.get<{ id: string }>('SELECT id FROM trace_frameworks WHERE slug = ?', [slug]);
  if (exists) return { ok: false, error: 'A profession framework with that slug already exists.' };

  const id = randomId();
  const now = nowIso();
  await db.run(
    `INSERT INTO trace_frameworks (id, slug, profession, description, rubric_version, active, origin, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 1, 'admin', ?, ?)`,
    [id, slug, profession, sanitizeUntrustedText(input.description, 400), RUBRIC_VERSION, now, now],
  );

  for (let i = 0; i < HCI_DIMENSIONS.length; i++) {
    const dim = HCI_DIMENSIONS[i];
    await db.run(
      `INSERT INTO trace_dimensions (id, framework_id, code, name, weight, description, rubric_json, position, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [randomId(), id, dim.code, dim.name, dim.weight, dim.description, JSON.stringify(DEFAULT_DIMENSION_RUBRIC), i, now],
    );
  }

  await logAssessmentAudit(db, {
    entityKind: 'trace_framework',
    entityId: id,
    action: 'framework_created',
    actorId,
    after: { slug, profession },
    reason: 'Admin added custom profession framework',
  });
  return { ok: true, id, slug };
}

/**
 * Updates future dimension weights on a framework.
 * Historical `trace_assessments` and `trace_assessment_scores` remain 100% immutable
 * because each historical score stores `weight_snapshot` and `rubric_version`.
 */
export async function updateFrameworkWeights(
  db: Db,
  actorId: string,
  frameworkId: string,
  weights: Record<string, number>,
  reason = 'Admin rubric weight update',
): Promise<{ ok: true } | { ok: false; error: string }> {
  const existing = await db.all<{ id: string; code: string; weight: number }>(
    'SELECT id, code, weight FROM trace_dimensions WHERE framework_id = ?',
    [frameworkId],
  );
  if (!existing.length) return { ok: false, error: 'Framework not found.' };

  const nextWeights = existing.map((d) => ({
    ...d,
    next: Number.isFinite(weights[d.code]) ? Math.round(weights[d.code]) : Number(d.weight),
  }));
  if (nextWeights.some((d) => d.next < 0 || d.next > 100)) {
    return { ok: false, error: 'Each dimension weight must be between 0 and 100.' };
  }
  if (!validateWeightsSum(nextWeights.map((d) => d.next))) {
    return { ok: false, error: 'Dimension weights must sum to exactly 100%.' };
  }

  const now = nowIso();
  const nextVersion = `trace-v1.${Date.now().toString().slice(-4)}`;
  const before = Object.fromEntries(existing.map((d) => [d.code, Number(d.weight)]));
  const after = Object.fromEntries(nextWeights.map((d) => [d.code, d.next]));

  for (const d of nextWeights) {
    await db.run('UPDATE trace_dimensions SET weight = ?, updated_at = ? WHERE id = ?', [d.next, now, d.id]);
  }
  await db.run('UPDATE trace_frameworks SET rubric_version = ?, updated_at = ? WHERE id = ?', [nextVersion, now, frameworkId]);

  await logAssessmentAudit(db, {
    entityKind: 'trace_framework',
    entityId: frameworkId,
    action: 'weights_updated',
    actorId,
    before,
    after,
    reason,
    rubricVersion: nextVersion,
  });
  return { ok: true };
}

export async function addFrameworkCompetency(
  db: Db,
  actorId: string,
  input: {
    frameworkId: string;
    name: string;
    description: string;
    assessmentQuestions: string[];
    behavioralIndicators: string[];
  },
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const name = sanitizeUntrustedText(input.name, 100);
  if (name.length < 2) return { ok: false, error: 'Competency name is required.' };
  const fw = await db.get<{ id: string }>('SELECT id FROM trace_frameworks WHERE id = ?', [input.frameworkId]);
  if (!fw) return { ok: false, error: 'Framework not found.' };

  const count = await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM profession_competencies WHERE framework_id = ?', [input.frameworkId]);
  const id = randomId();
  await db.run(
    `INSERT INTO profession_competencies (id, framework_id, name, description, assessment_questions_json, behavioral_indicators_json, scoring_rubric_json, position, active, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
    [
      id,
      input.frameworkId,
      name,
      sanitizeUntrustedText(input.description, 400),
      JSON.stringify(input.assessmentQuestions.map((q) => sanitizeUntrustedText(q, 240)).filter(Boolean)),
      JSON.stringify(input.behavioralIndicators.map((b) => sanitizeUntrustedText(b, 200)).filter(Boolean)),
      JSON.stringify(DEFAULT_DIMENSION_RUBRIC),
      Number(count?.n ?? 0),
      nowIso(),
    ],
  );
  await logAssessmentAudit(db, {
    entityKind: 'profession_competency',
    entityId: id,
    action: 'competency_created',
    actorId,
    after: { frameworkId: input.frameworkId, name },
  });
  return { ok: true, id };
}

// ---------------------------------------------------------------------------
// Question Bank & Contextual HIQ Selection
// ---------------------------------------------------------------------------

export interface HiqQuestionItem {
  id: string;
  framework_id: string | null;
  product_id: string | null;
  seat_id: string | null;
  question_text: string;
  category: string;
  skill: string;
  assessment_dimensions: string[];
  qis_score: number;
  qis_tier: QisTier;
  difficulty: string;
  behavioral_indicators: string[];
  strong_example: string;
  weak_example: string;
  contextual_relevance: string;
  origin: string;
  active: number;
  times_asked: number;
  effectiveness_score: number | null;
}

function hydrateQuestion(r: Record<string, unknown>): HiqQuestionItem {
  return {
    id: String(r.id),
    framework_id: r.framework_id ? String(r.framework_id) : null,
    product_id: r.product_id ? String(r.product_id) : null,
    seat_id: r.seat_id ? String(r.seat_id) : null,
    question_text: String(r.question_text),
    category: String(r.category),
    skill: String(r.skill ?? ''),
    assessment_dimensions: safeJson<string[]>(String(r.assessment_dimensions_json ?? '[]'), []),
    qis_score: Number(r.qis_score ?? 0),
    qis_tier: String(r.qis_tier ?? 'contextual') as QisTier,
    difficulty: String(r.difficulty ?? 'medium'),
    behavioral_indicators: safeJson<string[]>(String(r.behavioral_indicators_json ?? '[]'), []),
    strong_example: String(r.strong_example ?? ''),
    weak_example: String(r.weak_example ?? ''),
    contextual_relevance: String(r.contextual_relevance ?? ''),
    origin: String(r.origin ?? 'seed'),
    active: Number(r.active ?? 1),
    times_asked: Number(r.times_asked ?? 0),
    effectiveness_score: r.effectiveness_score != null ? Number(r.effectiveness_score) : null,
  };
}

export async function listQuestionBank(
  db: Db,
  opts?: { category?: string; activeOnly?: boolean; limit?: number },
): Promise<HiqQuestionItem[]> {
  await ensureTraceSeeded(db);
  const clauses: string[] = [];
  const params: unknown[] = [];
  if (opts?.category) {
    clauses.push('category = ?');
    params.push(opts.category);
  }
  if (opts?.activeOnly) {
    clauses.push('active = 1');
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const limit = Math.max(1, Math.min(200, opts?.limit ?? 100));
  params.push(limit);
  const rows = await db.all<Record<string, unknown>>(
    `SELECT * FROM human_insight_questions ${where} ORDER BY qis_score DESC, times_asked ASC, created_at DESC LIMIT ?`,
    params,
  );
  return rows.map(hydrateQuestion);
}

export async function addQuestionToBank(
  db: Db,
  actorId: string | null,
  input: {
    frameworkId?: string | null;
    category: string;
    skill: string;
    questionText: string;
    difficulty?: 'foundational' | 'medium' | 'advanced';
    strongExample?: string;
    weakExample?: string;
    contextualRelevance?: string;
    assessmentDimensions?: string[];
    behavioralIndicators?: string[];
  },
): Promise<{ ok: true; question: HiqQuestionItem } | { ok: false; error: string }> {
  const text = sanitizeUntrustedText(input.questionText, 400);
  if (text.length < 12) return { ok: false, error: 'Question must be at least 12 characters.' };
  const qEval = await scoreQuestionQIS(text, `${input.category} ${input.skill} ${input.contextualRelevance || ''}`);
  const id = randomId();
  const now = nowIso();
  await db.run(
    `INSERT INTO human_insight_questions (
      id, framework_id, product_id, seat_id, question_text, category, skill,
      assessment_dimensions_json, qis_score, qis_tier, difficulty,
      behavioral_indicators_json, strong_example, weak_example, contextual_relevance,
      origin, active, times_asked, effectiveness_score, created_by, created_at, updated_at
    ) VALUES (?, ?, NULL, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'admin', 1, 0, NULL, ?, ?, ?)`,
    [
      id,
      input.frameworkId ?? null,
      text,
      sanitizeUntrustedText(input.category || 'General', 80),
      sanitizeUntrustedText(input.skill || 'Judgment', 80),
      JSON.stringify(input.assessmentDimensions?.length ? input.assessmentDimensions : ['depth_of_reasoning', 'contextual_understanding', 'practical_judgment']),
      qEval.qis_score,
      qEval.tier,
      input.difficulty ?? 'medium',
      JSON.stringify(input.behavioralIndicators ?? []),
      sanitizeUntrustedText(input.strongExample || '', 400),
      sanitizeUntrustedText(input.weakExample || '', 400),
      sanitizeUntrustedText(input.contextualRelevance || '', 300),
      actorId,
      now,
      now,
    ],
  );
  await db.run(
    `INSERT INTO question_evaluations (
      id, question_id, specificity, critical_thinking, originality, open_mindedness, human_insight,
      qis_score, tier, rationale, rubric_version, model_version, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      randomId(),
      id,
      qEval.specificity,
      qEval.critical_thinking,
      qEval.originality,
      qEval.open_mindedness,
      qEval.human_insight,
      qEval.qis_score,
      qEval.tier,
      qEval.rationale,
      qEval.rubric_version,
      qEval.model_version,
      now,
    ],
  );
  await logAssessmentAudit(db, {
    entityKind: 'human_insight_question',
    entityId: id,
    action: 'question_created',
    actorId,
    after: { qis_score: qEval.qis_score, tier: qEval.tier, category: input.category },
  });
  const saved = await db.get<Record<string, unknown>>('SELECT * FROM human_insight_questions WHERE id = ?', [id]);
  return { ok: true, question: hydrateQuestion(saved!) };
}

export async function toggleQuestionActive(
  db: Db,
  actorId: string,
  questionId: string,
  active: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const existing = await db.get<{ id: string; active: number }>('SELECT id, active FROM human_insight_questions WHERE id = ?', [questionId]);
  if (!existing) return { ok: false, error: 'Question not found.' };
  await db.run('UPDATE human_insight_questions SET active = ?, updated_at = ? WHERE id = ?', [active ? 1 : 0, nowIso(), questionId]);
  await logAssessmentAudit(db, {
    entityKind: 'human_insight_question',
    entityId: questionId,
    action: active ? 'question_activated' : 'question_deactivated',
    actorId,
    before: { active: existing.active },
    after: { active: active ? 1 : 0 },
  });
  return { ok: true };
}

/**
 * Selects or generates 3 to 5 contextual Human Insight Questions for a project seat.
 * - Reuses existing contextual questions already created for this seat so the set stays stable.
 * - Combines project-contextualized questions with high-QIS profession bank questions
 *   prioritizing least-asked questions to avoid excessive repetition.
 */
export async function getOrGenerateQuestionsForSeat(
  db: Db,
  input: {
    productId: string;
    seatId: string;
    projectTitle: string;
    projectBrief: string;
    roleTitle: string;
    deliverable: string;
    budgetCents: number;
  },
): Promise<{ framework: FrameworkWithDetails; complexityTier: ComplexityTier; questions: HiqQuestionItem[] }> {
  await ensureTraceSeeded(db);
  const framework = await getFrameworkForRole(db, `${input.roleTitle} ${input.projectTitle} ${input.projectBrief}`);
  const complexityTier = complexityTierForBudget(input.budgetCents, framework.slug);
  const targetCount = complexityTier === 'comprehensive' ? 4 : 3;

  // Check if contextual questions already exist for this seat
  const existingSeatQs = await db.all<Record<string, unknown>>(
    'SELECT * FROM human_insight_questions WHERE seat_id = ? AND active = 1 ORDER BY created_at ASC LIMIT 5',
    [input.seatId],
  );

  const selected: HiqQuestionItem[] = existingSeatQs.map(hydrateQuestion);

  // Generate 2 contextualized project-specific questions if none exist yet for this seat
  if (selected.length === 0) {
    const bankRows = await db.all<Record<string, unknown>>(
      `SELECT * FROM human_insight_questions
       WHERE framework_id = ? AND seat_id IS NULL AND active = 1
       ORDER BY times_asked ASC, qis_score DESC LIMIT 5`,
      [framework.id],
    );
    const bankQuestions = bankRows.map(hydrateQuestion);

    const drafts = await generateContextualQuestions({
      projectTitle: input.projectTitle,
      projectBrief: input.projectBrief,
      roleTitle: input.roleTitle,
      deliverable: input.deliverable,
      profession: framework.profession,
      complexityTier,
      existingQuestionTexts: bankQuestions.map((b) => b.question_text),
      count: 2,
    });

    const now = nowIso();
    for (const draft of drafts) {
      const qEval = await scoreQuestionQIS(draft.questionText, `${input.projectTitle} ${input.roleTitle} ${input.deliverable}`);
      const qId = randomId();
      await db.run(
        `INSERT INTO human_insight_questions (
          id, framework_id, product_id, seat_id, question_text, category, skill,
          assessment_dimensions_json, qis_score, qis_tier, difficulty,
          behavioral_indicators_json, strong_example, weak_example, contextual_relevance,
          origin, active, times_asked, effectiveness_score, created_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', '', '', ?, 'generated', 1, 0, NULL, NULL, ?, ?)`,
        [
          qId,
          framework.id,
          input.productId,
          input.seatId,
          draft.questionText,
          framework.profession,
          draft.skill,
          JSON.stringify(draft.assessmentDimensions),
          qEval.qis_score,
          qEval.tier,
          draft.difficulty,
          draft.contextualRelevance,
          now,
          now,
        ],
      );
      await db.run(
        `INSERT INTO question_evaluations (
          id, question_id, specificity, critical_thinking, originality, open_mindedness, human_insight,
          qis_score, tier, rationale, rubric_version, model_version, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          randomId(),
          qId,
          qEval.specificity,
          qEval.critical_thinking,
          qEval.originality,
          qEval.open_mindedness,
          qEval.human_insight,
          qEval.qis_score,
          qEval.tier,
          qEval.rationale,
          qEval.rubric_version,
          qEval.model_version,
          now,
        ],
      );
      const saved = await db.get<Record<string, unknown>>('SELECT * FROM human_insight_questions WHERE id = ?', [qId]);
      if (saved) selected.push(hydrateQuestion(saved));
    }

    // Fill remaining slots (up to targetCount, 3–4 total) from high-QIS least-repeated bank questions
    for (const bq of bankQuestions) {
      if (selected.length >= targetCount) break;
      if (!selected.some((s) => s.id === bq.id)) selected.push(bq);
    }
  } else if (selected.length < targetCount) {
    const bankRows = await db.all<Record<string, unknown>>(
      `SELECT * FROM human_insight_questions
       WHERE framework_id = ? AND seat_id IS NULL AND active = 1
       ORDER BY times_asked ASC, qis_score DESC LIMIT 5`,
      [framework.id],
    );
    for (const row of bankRows) {
      if (selected.length >= targetCount) break;
      const bq = hydrateQuestion(row);
      if (!selected.some((s) => s.id === bq.id)) selected.push(bq);
    }
  }

  return { framework, complexityTier, questions: selected.slice(0, 5) };
}

// ---------------------------------------------------------------------------
// Proposal HIQ Responses, Evaluations & Adaptive Follow-ups
// ---------------------------------------------------------------------------

export interface ProposalSubmissionMeta {
  intro: string;
  proposedApproach: string;
  estimatedBudgetCents: number | null;
  deliveryDays: number | null;
  additionalComments: string;
}

export interface SubmittedHiqAnswer {
  questionId: string;
  answerText: string;
  followups?: Array<{
    attemptNumber: 1 | 2;
    triggerReason: string;
    followupQuestion: string;
    answerText: string;
  }>;
}

export async function persistProposalHiqResponses(
  db: Db,
  input: {
    requestId: string;
    productId: string;
    seatId: string;
    userId: string;
    projectContext: string;
    meta: ProposalSubmissionMeta;
    answers: SubmittedHiqAnswer[];
  },
): Promise<{ avgAhis: number | null; responseCount: number }> {
  if (!input.answers.length) return { avgAhis: null, responseCount: 0 };
  const now = nowIso();
  const scores: number[] = [];

  for (let i = 0; i < input.answers.length; i++) {
    const item = input.answers[i];
    const cleanAnswer = sanitizeUntrustedText(item.answerText, 2400);
    if (!cleanAnswer) continue;

    const qRow = await db.get<{ id: string; question_text: string; qis_score: number }>(
      'SELECT id, question_text, qis_score FROM human_insight_questions WHERE id = ?',
      [item.questionId],
    );
    if (!qRow) continue;

    const cleanFollowups = (item.followups || [])
      .filter((f) => (f.attemptNumber === 1 || f.attemptNumber === 2) && f.followupQuestion.trim())
      .slice(0, 2);

    // Server-side evaluation only — frontend can NEVER submit or manipulate scores.
    const evalRes = await evaluateAnswerAHIS({
      questionText: qRow.question_text,
      answerText: cleanAnswer,
      projectContext: input.projectContext,
      followupAnswers: cleanFollowups.map((f) => f.answerText).filter(Boolean),
    });

    const respId = randomId();
    await db.run(
      `INSERT INTO proposal_question_responses (
        id, request_id, product_id, seat_id, user_id, question_id,
        question_text_snapshot, question_qis_snapshot, answer_text, proposal_meta_json, position, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (request_id, question_id) DO UPDATE SET
        answer_text = excluded.answer_text,
        proposal_meta_json = excluded.proposal_meta_json,
        updated_at = excluded.updated_at`,
      [
        respId,
        input.requestId,
        input.productId,
        input.seatId,
        input.userId,
        qRow.id,
        qRow.question_text,
        Number(qRow.qis_score),
        cleanAnswer,
        JSON.stringify(i === 0 ? input.meta : {}),
        i,
        now,
        now,
      ],
    );

    const savedResp = await db.get<{ id: string }>(
      'SELECT id FROM proposal_question_responses WHERE request_id = ? AND question_id = ?',
      [input.requestId, qRow.id],
    );
    const actualRespId = savedResp?.id ?? respId;

    await db.run(
      `INSERT INTO answer_evaluations (
        id, response_id, request_id,
        depth_of_reasoning, contextual_understanding, original_thinking, empathy_perspective, practical_judgment,
        original_ahis, final_ahis, status, is_generic, explanation_json, unsupported_claims_json,
        rubric_version, model_version, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        randomId(),
        actualRespId,
        input.requestId,
        evalRes.depth_of_reasoning,
        evalRes.contextual_understanding,
        evalRes.original_thinking,
        evalRes.empathy_perspective,
        evalRes.practical_judgment,
        evalRes.ahis_score,
        evalRes.ahis_score,
        evalRes.status,
        evalRes.is_generic ? 1 : 0,
        JSON.stringify(evalRes.explanation),
        JSON.stringify(evalRes.unsupported_claims),
        evalRes.rubric_version,
        evalRes.model_version,
        now,
        now,
      ],
    );

    for (const fu of cleanFollowups) {
      await db.run(
        `INSERT INTO adaptive_followups (
          id, response_id, question_id, attempt_number, trigger_reason, followup_question, answer_text, ahis_after, answered_at, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT (response_id, attempt_number) DO UPDATE SET
          answer_text = excluded.answer_text,
          ahis_after = excluded.ahis_after,
          answered_at = excluded.answered_at`,
        [
          randomId(),
          actualRespId,
          qRow.id,
          fu.attemptNumber,
          sanitizeUntrustedText(fu.triggerReason, 200),
          sanitizeUntrustedText(fu.followupQuestion, 280),
          sanitizeUntrustedText(fu.answerText, 1600),
          evalRes.ahis_score,
          fu.answerText.trim() ? now : null,
          now,
        ],
      );
    }

    // Update usage counter & running effectiveness score on the question bank item
    await db.run(
      `UPDATE human_insight_questions
       SET times_asked = times_asked + 1,
           effectiveness_score = COALESCE(ROUND((COALESCE(effectiveness_score, ?) * times_asked + ?) / (times_asked + 1), 1), ?),
           updated_at = ?
       WHERE id = ?`,
      [evalRes.ahis_score, evalRes.ahis_score, evalRes.ahis_score, now, qRow.id],
    );

    scores.push(evalRes.ahis_score);
  }

  return {
    avgAhis: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
    responseCount: scores.length,
  };
}

export interface ProposalHiqView {
  requestId: string;
  meta: ProposalSubmissionMeta | null;
  avgAhis: number | null;
  items: Array<{
    responseId: string;
    questionId: string;
    questionText: string;
    questionQis: number;
    answerText: string;
    ahisScore: number | null;
    originalAhis: number | null;
    status: string;
    isGeneric: boolean;
    modelVersion: string;
    dimensions: {
      depth_of_reasoning: number;
      contextual_understanding: number;
      original_thinking: number;
      empathy_perspective: number;
      practical_judgment: number;
    } | null;
    explanation: {
      summary?: string;
      preliminary_notice?: string;
      strengths?: string[];
      gaps?: string[];
    };
    followups: Array<{
      attemptNumber: number;
      triggerReason: string;
      followupQuestion: string;
      answerText: string;
    }>;
  }>;
}

export async function getProposalHiqByRequests(
  db: Db,
  requestIds: string[],
): Promise<Map<string, ProposalHiqView>> {
  const result = new Map<string, ProposalHiqView>();
  if (!requestIds.length) return result;

  const placeholders = requestIds.map(() => '?').join(', ');
  const responses = await db.all<{
    id: string;
    request_id: string;
    question_id: string;
    question_text_snapshot: string;
    question_qis_snapshot: number;
    answer_text: string;
    proposal_meta_json: string;
    position: number;
  }>(
    `SELECT id, request_id, question_id, question_text_snapshot, question_qis_snapshot, answer_text, proposal_meta_json, position
     FROM proposal_question_responses
     WHERE request_id IN (${placeholders})
     ORDER BY position ASC, created_at ASC`,
    requestIds,
  );
  if (!responses.length) return result;

  const evals = await db.all<{
    response_id: string;
    depth_of_reasoning: number;
    contextual_understanding: number;
    original_thinking: number;
    empathy_perspective: number;
    practical_judgment: number;
    original_ahis: number;
    final_ahis: number;
    status: string;
    is_generic: number;
    explanation_json: string;
    model_version: string;
  }>(
    `SELECT response_id, depth_of_reasoning, contextual_understanding, original_thinking, empathy_perspective, practical_judgment,
            original_ahis, final_ahis, status, is_generic, explanation_json, model_version
     FROM answer_evaluations
     WHERE request_id IN (${placeholders})
     ORDER BY created_at DESC`,
    requestIds,
  );
  const evalByResp = new Map<string, (typeof evals)[number]>();
  for (const ev of evals) {
    if (!evalByResp.has(ev.response_id)) evalByResp.set(ev.response_id, ev);
  }

  const respIds = responses.map((r) => r.id);
  const fPlaceholders = respIds.map(() => '?').join(', ');
  const followups = await db.all<{
    response_id: string;
    attempt_number: number;
    trigger_reason: string;
    followup_question: string;
    answer_text: string;
  }>(
    `SELECT response_id, attempt_number, trigger_reason, followup_question, answer_text
     FROM adaptive_followups
     WHERE response_id IN (${fPlaceholders})
     ORDER BY attempt_number ASC`,
    respIds,
  );

  for (const r of responses) {
    let view = result.get(r.request_id);
    if (!view) {
      view = { requestId: r.request_id, meta: null, avgAhis: null, items: [] };
      result.set(r.request_id, view);
    }
    const parsedMeta = safeJson<Partial<ProposalSubmissionMeta>>(r.proposal_meta_json, {});
    if (!view.meta && (parsedMeta.intro || parsedMeta.proposedApproach || parsedMeta.estimatedBudgetCents != null)) {
      view.meta = {
        intro: parsedMeta.intro ?? '',
        proposedApproach: parsedMeta.proposedApproach ?? '',
        estimatedBudgetCents: parsedMeta.estimatedBudgetCents ?? null,
        deliveryDays: parsedMeta.deliveryDays ?? null,
        additionalComments: parsedMeta.additionalComments ?? '',
      };
    }
    const ev = evalByResp.get(r.id);
    view.items.push({
      responseId: r.id,
      questionId: r.question_id,
      questionText: r.question_text_snapshot,
      questionQis: Number(r.question_qis_snapshot),
      answerText: r.answer_text,
      ahisScore: ev ? Number(ev.final_ahis) : null,
      originalAhis: ev ? Number(ev.original_ahis) : null,
      status: ev?.status ?? 'preliminary',
      isGeneric: ev ? Number(ev.is_generic) === 1 : false,
      modelVersion: ev?.model_version ?? 'trace-rubric-v1.0',
      dimensions: ev
        ? {
            depth_of_reasoning: Number(ev.depth_of_reasoning),
            contextual_understanding: Number(ev.contextual_understanding),
            original_thinking: Number(ev.original_thinking),
            empathy_perspective: Number(ev.empathy_perspective),
            practical_judgment: Number(ev.practical_judgment),
          }
        : null,
      explanation: safeJson(ev?.explanation_json, {}),
      followups: followups
        .filter((f) => f.response_id === r.id)
        .map((f) => ({
          attemptNumber: Number(f.attempt_number),
          triggerReason: f.trigger_reason,
          followupQuestion: f.followup_question,
          answerText: f.answer_text,
        })),
    });
  }

  for (const view of result.values()) {
    const scored = view.items.map((i) => i.ahisScore).filter((s): s is number => s != null);
    view.avgAhis = scored.length ? Math.round(scored.reduce((a, b) => a + b, 0) / scored.length) : null;
  }

  return result;
}

// ---------------------------------------------------------------------------
// Progressive Project TRACE Evidence & Assessments
// ---------------------------------------------------------------------------

export interface TraceAssessmentFull {
  id: string;
  product_id: string;
  seat_id: string | null;
  user_id: string;
  framework_id: string;
  profession: string;
  complexity_tier: ComplexityTier;
  status: string;
  human_skill_score: number | null;
  human_contribution_score: number | null;
  evidence_confidence: number;
  original_hci: number | null;
  final_hci: number | null;
  rubric_version: string;
  model_version: string;
  summary: string;
  verified_claims: string[];
  unsupported_claims: string[];
  flagged_reason: string;
  verified_at: string | null;
  updated_at: string;
  evidence: Array<{
    id: string;
    kind: EvidenceKind;
    title: string;
    content: string;
    artifact_url: string;
    created_at: string;
  }>;
  scores: Array<{
    dimension_code: string;
    dimension_name: string;
    weight_snapshot: number;
    behavioral_score: number;
    weighted_points: number;
    rationale: string;
    source: string;
  }>;
}

export async function getOrCreateSeatAssessment(
  db: Db,
  seatId: string,
  userId: string,
): Promise<TraceAssessmentFull | null> {
  await ensureTraceSeeded(db);
  const seat = await db.get<{
    id: string;
    product_id: string;
    role: string;
    role_label: string;
    reward_cents: number;
    name: string;
    description: string;
    tagline: string;
  }>(
    `SELECT s.id, s.product_id, s.role, s.role_label, s.reward_cents, p.name, p.description, p.tagline
     FROM seats s JOIN products p ON p.id = s.product_id
     WHERE s.id = ?`,
    [seatId],
  );
  if (!seat) return null;

  let row = await db.get<{ id: string }>(
    'SELECT id FROM trace_assessments WHERE seat_id = ? AND user_id = ?',
    [seatId, userId],
  );

  if (!row) {
    const roleText = seat.role_label || seat.role;
    const fw = await getFrameworkForRole(db, `${roleText} ${seat.name} ${seat.description || seat.tagline}`);
    const tier = complexityTierForBudget(Number(seat.reward_cents), fw.slug);
    const id = randomId();
    const now = nowIso();
    await db.run(
      `INSERT INTO trace_assessments (
        id, product_id, seat_id, user_id, framework_id, complexity_tier, status,
        evidence_confidence, rubric_version, model_version, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'in_progress', 0, ?, 'trace-rubric-v1.0', ?, ?)
      ON CONFLICT (seat_id, user_id) DO NOTHING`,
      [id, seat.product_id, seatId, userId, fw.id, tier, fw.rubric_version, now, now],
    );
    row = await db.get<{ id: string }>(
      'SELECT id FROM trace_assessments WHERE seat_id = ? AND user_id = ?',
      [seatId, userId],
    );
  }
  if (!row) return null;
  return getTraceAssessmentById(db, row.id);
}

export async function getTraceAssessmentById(db: Db, assessmentId: string): Promise<TraceAssessmentFull | null> {
  const row = await db.get<Record<string, unknown>>(
    `SELECT a.*, f.profession
     FROM trace_assessments a
     JOIN trace_frameworks f ON f.id = a.framework_id
     WHERE a.id = ?`,
    [assessmentId],
  );
  if (!row) return null;

  const evidence = await db.all<{
    id: string;
    kind: EvidenceKind;
    title: string;
    content: string;
    artifact_url: string;
    created_at: string;
  }>('SELECT id, kind, title, content, artifact_url, created_at FROM trace_evidence WHERE assessment_id = ? ORDER BY created_at ASC', [
    assessmentId,
  ]);

  const scores = await db.all<{
    dimension_code: string;
    dimension_name: string;
    weight_snapshot: number;
    behavioral_score: number;
    weighted_points: number;
    rationale: string;
    source: string;
  }>(
    `SELECT dimension_code, dimension_name, weight_snapshot, behavioral_score, weighted_points, rationale, source
     FROM trace_assessment_scores
     WHERE assessment_id = ?
     ORDER BY CASE source WHEN 'final' THEN 0 WHEN 'human_reviewer' THEN 1 ELSE 2 END, weight_snapshot DESC`,
    [assessmentId],
  );

  // Deduplicate by dimension_code keeping highest-priority source (final > human_reviewer > preliminary)
  const dedupedScores: typeof scores = [];
  const seen = new Set<string>();
  for (const s of scores) {
    if (!seen.has(s.dimension_code)) {
      seen.add(s.dimension_code);
      dedupedScores.push({
        ...s,
        weight_snapshot: Number(s.weight_snapshot),
        behavioral_score: Number(s.behavioral_score),
        weighted_points: Number(s.weighted_points),
      });
    }
  }

  return {
    id: String(row.id),
    product_id: String(row.product_id),
    seat_id: row.seat_id ? String(row.seat_id) : null,
    user_id: String(row.user_id),
    framework_id: String(row.framework_id),
    profession: String(row.profession),
    complexity_tier: String(row.complexity_tier) as ComplexityTier,
    status: String(row.status),
    human_skill_score: row.human_skill_score != null ? Number(row.human_skill_score) : null,
    human_contribution_score: row.human_contribution_score != null ? Number(row.human_contribution_score) : null,
    evidence_confidence: Number(row.evidence_confidence ?? 0),
    original_hci: row.original_hci != null ? Number(row.original_hci) : null,
    final_hci: row.final_hci != null ? Number(row.final_hci) : null,
    rubric_version: String(row.rubric_version ?? RUBRIC_VERSION),
    model_version: String(row.model_version ?? 'trace-rubric-v1.0'),
    summary: String(row.summary ?? ''),
    verified_claims: safeJson<string[]>(String(row.verified_claims_json ?? '[]'), []),
    unsupported_claims: safeJson<string[]>(String(row.unsupported_claims_json ?? '[]'), []),
    flagged_reason: String(row.flagged_reason ?? ''),
    verified_at: row.verified_at ? String(row.verified_at) : null,
    updated_at: String(row.updated_at),
    evidence,
    scores: dedupedScores,
  };
}

export async function getSeatTraceAssessment(db: Db, seatId: string): Promise<TraceAssessmentFull | null> {
  const row = await db.get<{ id: string }>(
    'SELECT id FROM trace_assessments WHERE seat_id = ? ORDER BY updated_at DESC LIMIT 1',
    [seatId],
  );
  if (!row) return null;
  return getTraceAssessmentById(db, row.id);
}

export async function addTraceEvidenceRecord(
  db: Db,
  input: {
    assessmentId: string;
    userId: string;
    kind: EvidenceKind;
    title: string;
    content: string;
    artifactUrl?: string;
  },
): Promise<{ ok: true; assessment: TraceAssessmentFull } | { ok: false; error: string }> {
  const content = sanitizeUntrustedText(input.content, 3000);
  const artifactUrl = sanitizeUntrustedText(input.artifactUrl || '', 400);
  if (content.length < 10 && !artifactUrl) {
    return { ok: false, error: 'Provide concrete notes (at least 10 characters) or an artifact link.' };
  }
  if (artifactUrl && !/^https?:\/\//i.test(artifactUrl)) {
    return { ok: false, error: 'Artifact link must start with http:// or https://.' };
  }

  const assessment = await getTraceAssessmentById(db, input.assessmentId);
  if (!assessment) return { ok: false, error: 'Assessment not found.' };

  const now = nowIso();
  await db.run(
    `INSERT INTO trace_evidence (id, assessment_id, user_id, kind, title, content, artifact_url, upload_id, metadata_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, NULL, '{}', ?)`,
    [
      randomId(),
      input.assessmentId,
      input.userId,
      input.kind,
      sanitizeUntrustedText(input.title || input.kind.replace(/_/g, ' '), 120),
      content,
      artifactUrl,
      now,
    ],
  );

  // Run preliminary server-side TRACE evaluation using the framework's current dimension weights
  const refreshed = await getTraceAssessmentById(db, input.assessmentId);
  const dims = await db.all<{ code: string; name: string; weight: number }>(
    'SELECT code, name, weight FROM trace_dimensions WHERE framework_id = ? ORDER BY position ASC',
    [assessment.framework_id],
  );

  const evalRes = await evaluateTraceEvidence({
    profession: assessment.profession,
    complexityTier: assessment.complexity_tier,
    dimensionWeights: dims.map((d) => ({ code: d.code, name: d.name, weight: Number(d.weight) })),
    evidence: (refreshed?.evidence ?? []).map((e) => ({
      id: e.id,
      kind: e.kind,
      title: e.title,
      content: e.content,
      artifactUrl: e.artifact_url,
    })),
  });

  // Preserve verified status if already human-verified, otherwise mark preliminary / insufficient_evidence
  const nextStatus = assessment.status === 'verified' ? 'verified' : evalRes.status;
  await db.run(
    `UPDATE trace_assessments
     SET human_skill_score = ?,
         human_contribution_score = CASE WHEN status = 'verified' THEN human_contribution_score ELSE ? END,
         evidence_confidence = ?,
         original_hci = COALESCE(original_hci, ?),
         final_hci = CASE WHEN status = 'verified' THEN final_hci ELSE ? END,
         status = ?,
         model_version = ?,
         summary = ?,
         verified_claims_json = ?,
         unsupported_claims_json = ?,
         updated_at = ?
     WHERE id = ?`,
    [
      evalRes.human_skill_score,
      evalRes.human_contribution_score,
      evalRes.evidence_confidence,
      evalRes.human_contribution_score,
      evalRes.human_contribution_score,
      nextStatus,
      evalRes.model_version,
      evalRes.summary,
      JSON.stringify(evalRes.verified_claims),
      JSON.stringify(evalRes.unsupported_claims),
      now,
      input.assessmentId,
    ],
  );

  for (const ds of evalRes.dimension_scores) {
    await db.run(
      `INSERT INTO trace_assessment_scores (
        id, assessment_id, dimension_code, dimension_name, weight_snapshot, behavioral_score,
        weighted_points, evidence_refs_json, rationale, source, rubric_version, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'preliminary', ?, ?)
      ON CONFLICT (assessment_id, dimension_code, source) DO UPDATE SET
        behavioral_score = excluded.behavioral_score,
        weighted_points = excluded.weighted_points,
        evidence_refs_json = excluded.evidence_refs_json,
        rationale = excluded.rationale`,
      [
        randomId(),
        input.assessmentId,
        ds.code,
        ds.name,
        ds.weight,
        ds.behavioral_score,
        ds.weighted_points,
        JSON.stringify(ds.evidence_refs),
        ds.rationale,
        evalRes.rubric_version,
        now,
      ],
    );
  }

  const finalView = await getTraceAssessmentById(db, input.assessmentId);
  return { ok: true, assessment: finalView! };
}

// ---------------------------------------------------------------------------
// Verified TRACE Summaries for Project Cards & Profiles (NEVER fabricated)
// ---------------------------------------------------------------------------

export interface VerifiedTraceSummary {
  verified: boolean;
  hciScore: number | null;
  humanSkillScore: number | null;
  evidenceConfidence: number | null;
  verifiedProjects: number;
  profession: string;
  topDimensions: Array<{ name: string; score: number; weight: number }>;
}

export async function verifiedTraceForProducts(
  db: Db,
  productIds: string[],
): Promise<Map<string, VerifiedTraceSummary>> {
  const map = new Map<string, VerifiedTraceSummary>();
  if (!productIds.length) return map;

  const placeholders = productIds.map(() => '?').join(', ');
  let rows: {
    id: string;
    product_id: string;
    user_id: string;
    final_hci: number | null;
    human_skill_score: number | null;
    evidence_confidence: number;
    profession: string;
  }[];
  try {
    rows = await db.all(
      `SELECT a.id, a.product_id, a.user_id, a.final_hci, a.human_skill_score, a.evidence_confidence, f.profession
       FROM trace_assessments a
       JOIN trace_frameworks f ON f.id = a.framework_id
       WHERE a.product_id IN (${placeholders}) AND a.status = 'verified' AND a.final_hci IS NOT NULL
       ORDER BY a.verified_at DESC`,
      productIds,
    );
  } catch {
    return map;
  }
  if (!rows.length) return map;

  const assessmentIds = rows.map((r) => r.id);
  const aPlaceholders = assessmentIds.map(() => '?').join(', ');
  const dimRows = await db.all<{
    assessment_id: string;
    dimension_name: string;
    behavioral_score: number;
    weight_snapshot: number;
    source: string;
  }>(
    `SELECT assessment_id, dimension_name, behavioral_score, weight_snapshot, source
     FROM trace_assessment_scores
     WHERE assessment_id IN (${aPlaceholders})
     ORDER BY CASE source WHEN 'final' THEN 0 WHEN 'human_reviewer' THEN 1 ELSE 2 END, behavioral_score DESC, weight_snapshot DESC`,
    assessmentIds,
  );

  // Count total verified projects per user
  const userIds = Array.from(new Set(rows.map((r) => r.user_id)));
  const uPlaceholders = userIds.map(() => '?').join(', ');
  const userCounts = await db.all<{ user_id: string; n: number }>(
    `SELECT user_id, COUNT(*) AS n FROM trace_assessments WHERE user_id IN (${uPlaceholders}) AND status = 'verified' GROUP BY user_id`,
    userIds,
  );
  const countByUser = new Map(userCounts.map((u) => [u.user_id, Number(u.n)]));

  for (const r of rows) {
    if (map.has(r.product_id)) continue;
    const seen = new Set<string>();
    const topDims: Array<{ name: string; score: number; weight: number }> = [];
    for (const d of dimRows) {
      if (d.assessment_id !== r.id) continue;
      if (seen.has(d.dimension_name)) continue;
      seen.add(d.dimension_name);
      topDims.push({
        name: d.dimension_name,
        score: Number(d.behavioral_score),
        weight: Number(d.weight_snapshot),
      });
      if (topDims.length >= 3) break;
    }
    map.set(r.product_id, {
      verified: true,
      hciScore: r.final_hci != null ? Number(r.final_hci) : null,
      humanSkillScore: r.human_skill_score != null ? Number(r.human_skill_score) : null,
      evidenceConfidence: Number(r.evidence_confidence),
      verifiedProjects: countByUser.get(r.user_id) ?? 1,
      profession: r.profession,
      topDimensions: topDims,
    });
  }

  return map;
}

export async function verifiedTraceForUsers(
  db: Db,
  userIds: string[],
): Promise<Map<string, VerifiedTraceSummary>> {
  const map = new Map<string, VerifiedTraceSummary>();
  if (!userIds.length) return map;

  const placeholders = userIds.map(() => '?').join(', ');
  const rows = await db.all<{
    user_id: string;
    avg_hci: number;
    avg_skill: number;
    avg_conf: number;
    verified_projects: number;
    latest_id: string;
    profession: string;
  }>(
    `SELECT a.user_id,
            ROUND(AVG(a.final_hci)) AS avg_hci,
            ROUND(AVG(COALESCE(a.human_skill_score, a.final_hci))) AS avg_skill,
            ROUND(AVG(a.evidence_confidence)) AS avg_conf,
            COUNT(*) AS verified_projects,
            MAX(a.id) AS latest_id,
            MAX(f.profession) AS profession
     FROM trace_assessments a
     JOIN trace_frameworks f ON f.id = a.framework_id
     WHERE a.user_id IN (${placeholders}) AND a.status = 'verified' AND a.final_hci IS NOT NULL
     GROUP BY a.user_id`,
    userIds,
  );

  for (const r of rows) {
    map.set(r.user_id, {
      verified: true,
      hciScore: Number(r.avg_hci),
      humanSkillScore: Number(r.avg_skill),
      evidenceConfidence: Number(r.avg_conf),
      verifiedProjects: Number(r.verified_projects),
      profession: r.profession,
      topDimensions: [],
    });
  }
  return map;
}

// ---------------------------------------------------------------------------
// Human Reviewer Calibration, Overrides, Flagging & Audit Trail
// ---------------------------------------------------------------------------

export async function submitHumanTraceReview(
  db: Db,
  reviewerId: string,
  input: {
    assessmentId: string;
    scores: {
      independent_thinking: number;
      problem_solving: number;
      professional_craftsmanship: number;
      creative_contribution: number;
      accountability: number;
    };
    humanSkillScore?: number;
    decision: 'confirmed' | 'adjusted' | 'flagged' | 'reassessed';
    notes: string;
  },
): Promise<{ ok: true; finalHci: number; agreementDelta: number | null } | { ok: false; error: string }> {
  const assessment = await getTraceAssessmentById(db, input.assessmentId);
  if (!assessment) return { ok: false, error: 'Assessment not found.' };

  // Use the assessment's historical weight snapshot if present (preserves immutability),
  // otherwise use current framework weights.
  const weightMap: Record<string, number> = {};
  const dimMeta = new Map<string, { name: string; weight: number }>();
  if (assessment.scores.length) {
    for (const s of assessment.scores) {
      weightMap[s.dimension_code] = s.weight_snapshot;
      dimMeta.set(s.dimension_code, { name: s.dimension_name, weight: s.weight_snapshot });
    }
  } else {
    const dims = await db.all<{ code: string; name: string; weight: number }>(
      'SELECT code, name, weight FROM trace_dimensions WHERE framework_id = ?',
      [assessment.framework_id],
    );
    for (const d of dims) {
      weightMap[d.code] = Number(d.weight);
      dimMeta.set(d.code, { name: d.name, weight: Number(d.weight) });
    }
  }

  const calc = calculateHCI(input.scores, {
    weights: weightMap as Record<keyof typeof input.scores, number>,
  });
  const aiSnap = assessment.original_hci;
  const delta = computeReviewerAgreement(aiSnap, calc.total);
  const now = nowIso();
  const nextStatus = input.decision === 'flagged' ? 'flagged' : 'verified';
  const nextSkill =
    input.humanSkillScore != null && Number.isFinite(input.humanSkillScore)
      ? Math.max(0, Math.min(100, Math.round(input.humanSkillScore)))
      : assessment.human_skill_score ?? calc.total;

  await db.run(
    `INSERT INTO reviewer_assessments (
      id, target_kind, target_id, reviewer_id, scores_json, overall_score, ai_score_snapshot, agreement_delta, decision, notes, created_at
    ) VALUES (?, 'trace_assessment', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      randomId(),
      assessment.id,
      reviewerId,
      JSON.stringify(input.scores),
      calc.total,
      aiSnap,
      delta,
      input.decision,
      sanitizeUntrustedText(input.notes, 600),
      now,
    ],
  );

  await db.run(
    `UPDATE trace_assessments
     SET human_contribution_score = ?,
         human_skill_score = ?,
         final_hci = ?,
         status = ?,
         flagged_reason = ?,
         reviewer_id = ?,
         verified_at = CASE WHEN ? = 'verified' THEN ? ELSE verified_at END,
         updated_at = ?
     WHERE id = ?`,
    [
      calc.total,
      nextSkill,
      calc.total,
      nextStatus,
      input.decision === 'flagged' ? sanitizeUntrustedText(input.notes, 300) : '',
      reviewerId,
      nextStatus,
      now,
      now,
      assessment.id,
    ],
  );

  for (const d of calc.dimensions) {
    const meta = dimMeta.get(d.code) ?? { name: d.code, weight: d.weight };
    await db.run(
      `INSERT INTO trace_assessment_scores (
        id, assessment_id, dimension_code, dimension_name, weight_snapshot, behavioral_score,
        weighted_points, evidence_refs_json, rationale, source, rubric_version, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, '[]', ?, 'final', ?, ?)
      ON CONFLICT (assessment_id, dimension_code, source) DO UPDATE SET
        behavioral_score = excluded.behavioral_score,
        weighted_points = excluded.weighted_points,
        rationale = excluded.rationale`,
      [
        randomId(),
        assessment.id,
        d.code,
        meta.name,
        meta.weight,
        d.behavioralScore,
        d.weightedPoints,
        sanitizeUntrustedText(input.notes || `Human reviewer (${input.decision})`, 240),
        assessment.rubric_version,
        now,
      ],
    );
  }

  await logAssessmentAudit(db, {
    entityKind: 'trace_assessment',
    entityId: assessment.id,
    action: `reviewer_${input.decision}`,
    actorId: reviewerId,
    before: { status: assessment.status, final_hci: assessment.final_hci, original_hci: assessment.original_hci },
    after: { status: nextStatus, final_hci: calc.total, agreement_delta: delta },
    reason: input.notes,
    rubricVersion: assessment.rubric_version,
  });

  return { ok: true, finalHci: calc.total, agreementDelta: delta };
}

export async function overrideAnswerEvaluation(
  db: Db,
  reviewerId: string,
  input: {
    evaluationId: string;
    finalAhis: number;
    decision: 'confirmed' | 'adjusted' | 'flagged' | 'reassessed';
    notes: string;
  },
): Promise<{ ok: true } | { ok: false; error: string }> {
  const existing = await db.get<{ id: string; original_ahis: number; final_ahis: number; status: string }>(
    'SELECT id, original_ahis, final_ahis, status FROM answer_evaluations WHERE id = ?',
    [input.evaluationId],
  );
  if (!existing) return { ok: false, error: 'Answer evaluation not found.' };

  const clamped = Math.max(0, Math.min(100, Math.round(input.finalAhis)));
  const delta = computeReviewerAgreement(Number(existing.original_ahis), clamped);
  const now = nowIso();
  const nextStatus = input.decision === 'flagged' ? 'flagged' : input.decision === 'confirmed' ? 'reviewed' : 'overridden';

  await db.run(
    `INSERT INTO reviewer_assessments (
      id, target_kind, target_id, reviewer_id, scores_json, overall_score, ai_score_snapshot, agreement_delta, decision, notes, created_at
    ) VALUES (?, 'answer_evaluation', ?, ?, '{}', ?, ?, ?, ?, ?, ?)`,
    [randomId(), existing.id, reviewerId, clamped, Number(existing.original_ahis), delta, input.decision, sanitizeUntrustedText(input.notes, 500), now],
  );

  await db.run(
    'UPDATE answer_evaluations SET final_ahis = ?, status = ?, updated_at = ? WHERE id = ?',
    [clamped, nextStatus, now, existing.id],
  );

  await logAssessmentAudit(db, {
    entityKind: 'answer_evaluation',
    entityId: existing.id,
    action: `answer_${input.decision}`,
    actorId: reviewerId,
    before: { final_ahis: Number(existing.final_ahis), status: existing.status },
    after: { final_ahis: clamped, status: nextStatus, agreement_delta: delta },
    reason: input.notes,
  });
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Admin Analytics & Inspection Queries
// ---------------------------------------------------------------------------

export async function getTraceAdminAnalytics(db: Db) {
  await ensureTraceSeeded(db);

  const avgHciByProfession = await db.all<{ profession: string; avg_hci: number; verified_count: number; total_count: number }>(
    `SELECT f.profession,
            COALESCE(ROUND(AVG(CASE WHEN a.final_hci IS NOT NULL THEN a.final_hci END)), 0) AS avg_hci,
            SUM(CASE WHEN a.status = 'verified' THEN 1 ELSE 0 END) AS verified_count,
            COUNT(a.id) AS total_count
     FROM trace_frameworks f
     LEFT JOIN trace_assessments a ON a.framework_id = f.id
     GROUP BY f.id, f.profession
     ORDER BY verified_count DESC, f.profession ASC`,
  );

  const ahisStats = await db.get<{
    avg_ahis: number | null;
    total_answers: number;
    generic_count: number;
    flagged_count: number;
  }>(
    `SELECT ROUND(AVG(final_ahis)) AS avg_ahis,
            COUNT(*) AS total_answers,
            SUM(CASE WHEN is_generic = 1 THEN 1 ELSE 0 END) AS generic_count,
            SUM(CASE WHEN status = 'flagged' THEN 1 ELSE 0 END) AS flagged_count
     FROM answer_evaluations`,
  );

  const effectiveQuestions = await db.all<{
    id: string;
    question_text: string;
    category: string;
    qis_score: number;
    qis_tier: string;
    times_asked: number;
    effectiveness_score: number | null;
  }>(
    `SELECT id, question_text, category, qis_score, qis_tier, times_asked, effectiveness_score
     FROM human_insight_questions
     WHERE active = 1
     ORDER BY COALESCE(effectiveness_score, qis_score) DESC, times_asked DESC
     LIMIT 10`,
  );

  const qisDistribution = await db.all<{ qis_tier: string; n: number }>(
    'SELECT qis_tier, COUNT(*) AS n FROM human_insight_questions GROUP BY qis_tier',
  );

  const completionRow = await db.get<{ total: number; completed: number; flagged: number }>(
    `SELECT COUNT(*) AS total,
            SUM(CASE WHEN status IN ('preliminary', 'verified') THEN 1 ELSE 0 END) AS completed,
            SUM(CASE WHEN status IN ('flagged', 'disputed') THEN 1 ELSE 0 END) AS flagged
     FROM trace_assessments`,
  );

  const agreementRow = await db.get<{ reviews: number; avg_abs_delta: number | null; within_ten: number }>(
    `SELECT COUNT(*) AS reviews,
            ROUND(AVG(ABS(COALESCE(agreement_delta, 0)))) AS avg_abs_delta,
            SUM(CASE WHEN ABS(COALESCE(agreement_delta, 0)) <= 10 THEN 1 ELSE 0 END) AS within_ten
     FROM reviewer_assessments
     WHERE ai_score_snapshot IS NOT NULL`,
  );

  const satisfactionRows = await db.all<{ avg_hci: number; avg_rating: number; paired: number }>(
    `SELECT COALESCE(ROUND(AVG(a.final_hci)), 0) AS avg_hci,
            COALESCE(ROUND(AVG((r.brief_clear + r.fair) / 2.0), 2), 0) AS avg_rating,
            COUNT(*) AS paired
     FROM trace_assessments a
     JOIN creator_ratings r ON r.seat_id = a.seat_id
     WHERE a.final_hci IS NOT NULL`,
  );

  const anomalies = await db.all<{
    id: string;
    kind: string;
    score: number;
    status: string;
    reason: string;
    created_at: string;
  }>(
    `SELECT id, 'trace_assessment' AS kind, COALESCE(final_hci, 0) AS score, status, flagged_reason AS reason, updated_at AS created_at
     FROM trace_assessments
     WHERE status IN ('flagged', 'disputed') OR (evidence_confidence < 30 AND COALESCE(final_hci, 0) > 75)
     ORDER BY updated_at DESC
     LIMIT 15`,
  );

  const recentAssessments = await db.all<{
    id: string;
    product_title: string;
    seat_role: string;
    user_handle: string;
    profession: string;
    complexity_tier: string;
    status: string;
    human_skill_score: number | null;
    original_hci: number | null;
    final_hci: number | null;
    evidence_confidence: number;
    evidence_count: number;
    updated_at: string;
  }>(
    `SELECT a.id, p.name AS product_title, COALESCE(NULLIF(s.role_label, ''), s.role, 'Contributor') AS seat_role,
            u.handle AS user_handle, f.profession, a.complexity_tier, a.status,
            a.human_skill_score, a.original_hci, a.final_hci, a.evidence_confidence,
            (SELECT COUNT(*) FROM trace_evidence e WHERE e.assessment_id = a.id) AS evidence_count,
            a.updated_at
     FROM trace_assessments a
     JOIN products p ON p.id = a.product_id
     LEFT JOIN seats s ON s.id = a.seat_id
     JOIN users u ON u.id = a.user_id
     JOIN trace_frameworks f ON f.id = a.framework_id
     ORDER BY a.updated_at DESC
     LIMIT 40`,
  );

  const recentAnswerEvals = await db.all<{
    id: string;
    user_handle: string;
    question_text: string;
    answer_text: string;
    original_ahis: number;
    final_ahis: number;
    status: string;
    is_generic: number;
    model_version: string;
    created_at: string;
  }>(
    `SELECT ae.id, u.handle AS user_handle, r.question_text_snapshot AS question_text, r.answer_text,
            ae.original_ahis, ae.final_ahis, ae.status, ae.is_generic, ae.model_version, ae.created_at
     FROM answer_evaluations ae
     JOIN proposal_question_responses r ON r.id = ae.response_id
     JOIN users u ON u.id = r.user_id
     ORDER BY ae.created_at DESC
     LIMIT 30`,
  );

  const auditLogs = await db.all<{
    id: string;
    entity_kind: string;
    entity_id: string;
    action: string;
    actor_handle: string | null;
    reason: string;
    rubric_version: string;
    created_at: string;
  }>(
    `SELECT l.id, l.entity_kind, l.entity_id, l.action, u.handle AS actor_handle, l.reason, l.rubric_version, l.created_at
     FROM assessment_audit_logs l
     LEFT JOIN users u ON u.id = l.actor_id
     ORDER BY l.created_at DESC
     LIMIT 40`,
  );

  return {
    avgHciByProfession,
    ahisStats: {
      avgAhis: ahisStats?.avg_ahis != null ? Number(ahisStats.avg_ahis) : null,
      totalAnswers: Number(ahisStats?.total_answers ?? 0),
      genericCount: Number(ahisStats?.generic_count ?? 0),
      flaggedCount: Number(ahisStats?.flagged_count ?? 0),
    },
    effectiveQuestions,
    qisDistribution,
    completion: {
      total: Number(completionRow?.total ?? 0),
      completed: Number(completionRow?.completed ?? 0),
      flagged: Number(completionRow?.flagged ?? 0),
      ratePct:
        completionRow && Number(completionRow.total) > 0
          ? Math.round((Number(completionRow.completed) / Number(completionRow.total)) * 100)
          : 0,
    },
    reviewerAgreement: {
      reviews: Number(agreementRow?.reviews ?? 0),
      avgAbsDelta: agreementRow?.avg_abs_delta != null ? Number(agreementRow.avg_abs_delta) : null,
      agreementRatePct:
        agreementRow && Number(agreementRow.reviews) > 0
          ? Math.round((Number(agreementRow.within_ten) / Number(agreementRow.reviews)) * 100)
          : null,
    },
    clientSatisfaction: satisfactionRows[0] ?? { avg_hci: 0, avg_rating: 0, paired: 0 },
    anomalies,
    recentAssessments,
    recentAnswerEvals,
    auditLogs,
  };
}
