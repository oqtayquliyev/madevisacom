'use server';

import { revalidatePath } from 'next/cache';
import { isAdmin, requireAdmin, requireUser } from '@/lib/session.ts';
import { getDb } from '@/lib/db.ts';
import { hitRateLimit } from '@/lib/ratelimit.ts';
import { EVIDENCE_KIND_META, type EvidenceKind } from '@/lib/trace/scoring.ts';
import {
  addFrameworkCompetency,
  addQuestionToBank,
  addTraceEvidenceRecord,
  createProfessionFramework,
  getOrCreateSeatAssessment,
  overrideAnswerEvaluation,
  submitHumanTraceReview,
  toggleQuestionActive,
  updateFrameworkWeights,
} from '@/lib/trace/store.ts';

export async function addSeatTraceEvidenceAction(formData: FormData): Promise<void> {
  const user = await requireUser('/dashboard');
  const admin = await isAdmin(user);
  const seatId = String(formData.get('seatId') ?? '').trim();
  const kind = String(formData.get('kind') ?? '').trim() as EvidenceKind;
  const title = String(formData.get('title') ?? '').trim();
  const content = String(formData.get('content') ?? '').trim();
  const artifactUrl = String(formData.get('artifactUrl') ?? '').trim();

  if (!seatId || !(kind in EVIDENCE_KIND_META)) return;
  if (!(await hitRateLimit(`trace-ev:${user.id}`, 40, 3600)).allowed) return;

  const db = await getDb();
  const seat = await db.get<{ id: string; judge_id: string | null; owner_id: string }>(
    'SELECT s.id, s.judge_id, p.owner_id FROM seats s JOIN products p ON p.id = s.product_id WHERE s.id = ?',
    [seatId],
  );
  if (!seat || !seat.judge_id) return;
  const isContributor = seat.judge_id === user.id;
  const isOwner = seat.owner_id === user.id;
  if (kind === 'client_feedback' && !isOwner && !admin) return;
  if (kind !== 'client_feedback' && !isContributor && !admin) return;

  const assessment = await getOrCreateSeatAssessment(db, seatId, seat.judge_id);
  if (!assessment) return;

  await addTraceEvidenceRecord(db, {
    assessmentId: assessment.id,
    userId: user.id,
    kind,
    title,
    content,
    artifactUrl,
  });
  revalidatePath(`/seat/${seatId}`);
  revalidatePath(`/seat/${seatId}/receipt`);
}

export async function createFrameworkAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const db = await getDb();
  await createProfessionFramework(db, admin.id, {
    profession: String(formData.get('profession') ?? ''),
    description: String(formData.get('description') ?? ''),
  });
  revalidatePath('/admin/trace');
}

export async function updateFrameworkWeightsAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const db = await getDb();
  const frameworkId = String(formData.get('frameworkId') ?? '');
  const weights: Record<string, number> = {
    independent_thinking: Number(formData.get('independent_thinking') ?? 25),
    problem_solving: Number(formData.get('problem_solving') ?? 25),
    professional_craftsmanship: Number(formData.get('professional_craftsmanship') ?? 20),
    creative_contribution: Number(formData.get('creative_contribution') ?? 15),
    accountability: Number(formData.get('accountability') ?? 15),
  };
  await updateFrameworkWeights(db, admin.id, frameworkId, weights, String(formData.get('reason') ?? 'Admin updated rubric weights'));
  revalidatePath('/admin/trace');
}

export async function addCompetencyAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const db = await getDb();
  const questions = String(formData.get('assessmentQuestions') ?? '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
  const indicators = String(formData.get('behavioralIndicators') ?? '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
  await addFrameworkCompetency(db, admin.id, {
    frameworkId: String(formData.get('frameworkId') ?? ''),
    name: String(formData.get('name') ?? ''),
    description: String(formData.get('description') ?? ''),
    assessmentQuestions: questions,
    behavioralIndicators: indicators,
  });
  revalidatePath('/admin/trace');
}

export async function addQuestionAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const db = await getDb();
  const diffRaw = String(formData.get('difficulty') ?? 'medium');
  const difficulty = diffRaw === 'foundational' || diffRaw === 'advanced' ? diffRaw : 'medium';
  await addQuestionToBank(db, admin.id, {
    frameworkId: String(formData.get('frameworkId') ?? '') || null,
    category: String(formData.get('category') ?? 'General'),
    skill: String(formData.get('skill') ?? 'Judgment'),
    questionText: String(formData.get('questionText') ?? ''),
    difficulty,
    strongExample: String(formData.get('strongExample') ?? ''),
    weakExample: String(formData.get('weakExample') ?? ''),
    contextualRelevance: String(formData.get('contextualRelevance') ?? ''),
  });
  revalidatePath('/admin/trace');
}

export async function toggleQuestionAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const db = await getDb();
  const questionId = String(formData.get('questionId') ?? '');
  const active = String(formData.get('active') ?? '1') === '1';
  await toggleQuestionActive(db, admin.id, questionId, active);
  revalidatePath('/admin/trace');
}

export async function submitTraceReviewAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const db = await getDb();
  const decRaw = String(formData.get('decision') ?? 'confirmed');
  const decision =
    decRaw === 'adjusted' || decRaw === 'flagged' || decRaw === 'reassessed' ? decRaw : 'confirmed';
  const skillRaw = formData.get('humanSkillScore');
  await submitHumanTraceReview(db, admin.id, {
    assessmentId: String(formData.get('assessmentId') ?? ''),
    scores: {
      independent_thinking: Number(formData.get('independent_thinking') ?? 0),
      problem_solving: Number(formData.get('problem_solving') ?? 0),
      professional_craftsmanship: Number(formData.get('professional_craftsmanship') ?? 0),
      creative_contribution: Number(formData.get('creative_contribution') ?? 0),
      accountability: Number(formData.get('accountability') ?? 0),
    },
    humanSkillScore: skillRaw !== null && String(skillRaw).trim() !== '' ? Number(skillRaw) : undefined,
    decision,
    notes: String(formData.get('notes') ?? ''),
  });
  revalidatePath('/admin/trace');
}

export async function overrideAnswerEvalAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const db = await getDb();
  const decRaw = String(formData.get('decision') ?? 'confirmed');
  const decision =
    decRaw === 'adjusted' || decRaw === 'flagged' || decRaw === 'reassessed' ? decRaw : 'confirmed';
  await overrideAnswerEvaluation(db, admin.id, {
    evaluationId: String(formData.get('evaluationId') ?? ''),
    finalAhis: Number(formData.get('finalAhis') ?? 0),
    decision,
    notes: String(formData.get('notes') ?? ''),
  });
  revalidatePath('/admin/trace');
}
