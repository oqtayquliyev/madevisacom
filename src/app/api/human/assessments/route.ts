// GET /api/human/assessments — list published behavioral assessments + caller's recent attempt history & certificates
// POST /api/human/assessments — score & persist an interactive assessment attempt with improvement delta & performance telemetry
import { currentUser } from '@/lib/session.ts';
import { hitRateLimit } from '@/lib/ratelimit.ts';
import {
  ASSESSMENT_BY_SLUG,
  FORMAT_LABELS,
  listAssessmentAttempts,
  listAssessments,
  recordAssessmentAttempt,
} from '@/lib/human/assessments.ts';
import { listCertificates } from '@/lib/human/development.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const u = new URL(req.url);
  const slug = (u.searchParams.get('slug') ?? '').trim();
  const sessionKey = (u.searchParams.get('session') ?? '').trim().slice(0, 64);

  try {
    const [user, assessments] = await Promise.all([currentUser(), listAssessments()]);
    const [attempts, certificates] = await Promise.all([
      listAssessmentAttempts({
        userId: user?.id ?? null,
        sessionKey,
        assessmentSlug: slug || undefined,
        limit: 40,
      }),
      listCertificates({
        userId: user?.id ?? null,
        sessionKey,
        limit: 20,
      }),
    ]);

    return Response.json({
      assessments: assessments.map((a) => ({
        id: a.id,
        slug: a.slug,
        title: a.title,
        summary: a.summary,
        methodology: a.methodology,
        validationStatus: a.validationStatus,
        durationMinutes: a.durationMinutes,
        familyId: a.familyId,
        version: a.version ?? 'v2.0',
        format: a.format ?? 'sjt',
        formatLabel: FORMAT_LABELS[a.format ?? 'sjt'],
        difficultyTier: a.difficultyTier ?? 2,
        difficultyLabel: a.difficultyLabel ?? 'Developing',
        timerSecondsPerRound: a.timerSecondsPerRound ?? null,
        feedbackMode: a.feedbackMode ?? 'immediate',
        ruleShiftRound: a.ruleShiftRound ?? null,
        capabilityIds: a.capabilityIds,
        scenarioCount: a.scenarios.length,
      })),
      attempts,
      certificates,
    });
  } catch (err) {
    console.error('[api/human/assessments] GET error:', err instanceof Error ? err.message : err);
    return Response.json({ error: 'Could not load capability assessments.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const slug = typeof body.slug === 'string' ? body.slug.trim().slice(0, 80) : '';
  const sessionKey = typeof body.sessionKey === 'string' ? body.sessionKey.trim().slice(0, 64) : 'anon';
  const durationSeconds = typeof body.durationSeconds === 'number' ? body.durationSeconds : 90;
  const rawAnswers = body.answers;

  if (!slug || !rawAnswers || typeof rawAnswers !== 'object' || Array.isArray(rawAnswers)) {
    return Response.json({ error: 'Assessment slug and scenario answers are required.' }, { status: 400 });
  }

  const answers: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawAnswers as Record<string, unknown>)) {
    if (typeof k === 'string' && typeof v === 'string') {
      answers[k.slice(0, 32)] = v.slice(0, 16);
    }
  }

  try {
    const user = await currentUser();
    const rlKey = user ? `asmt_submit:${user.id}` : `asmt_submit:${sessionKey || 'anon'}`;
    if (!(await hitRateLimit(rlKey, 60, 3600)).allowed) {
      return Response.json({ error: 'Too many submissions right now. Try again shortly.' }, { status: 429 });
    }

    const result = await recordAssessmentAttempt({
      assessmentSlug: slug,
      userId: user?.id ?? null,
      sessionKey,
      answers,
      durationSeconds,
    });
    if (!result) return Response.json({ error: 'Assessment not found.' }, { status: 404 });

    const def = ASSESSMENT_BY_SLUG.get(slug);
    const enrichedDebrief = result.debrief.map((d) => {
      const sc = def?.scenarios.find((s) => s.id === d.scenarioId);
      const chosen = sc?.options.find((o) => o.id === d.chosenId);
      const best = sc
        ? [...sc.options].sort(
            (a, b) =>
              Object.values(b.scores).reduce((x, y) => x + y, 0) -
              Object.values(a.scores).reduce((x, y) => x + y, 0),
          )[0]
        : undefined;
      return {
        ...d,
        chosenLabel: chosen?.label ?? '',
        bestLabel: best?.label ?? '',
        bestRationale: best?.rationale ?? '',
      };
    });

    const history = await listAssessmentAttempts({
      userId: user?.id ?? null,
      sessionKey,
      assessmentSlug: slug,
      limit: 12,
    });

    return Response.json({
      ok: true,
      attempt: result.attempt,
      attemptId: result.attempt.id,
      score: result.attempt.score,
      level: result.attempt.level,
      levelNum: result.attempt.levelNum,
      accuracyPct: result.attempt.accuracyPct,
      consistencyPct: result.attempt.consistencyPct,
      adaptabilityPct: result.attempt.adaptabilityPct,
      dimensionScores: result.attempt.dimensionScores,
      recommendations: result.attempt.recommendations,
      strongestAreas: result.strongestAreas,
      growthAreas: result.growthAreas,
      previousScore: result.previousScore,
      delta: result.delta,
      certificateEligible: result.certificateEligible,
      debrief: enrichedDebrief,
      history,
    });
  } catch (err) {
    console.error('[api/human/assessments] POST error:', err instanceof Error ? err.message : err);
    return Response.json({ error: 'Could not record assessment attempt.' }, { status: 500 });
  }
}
