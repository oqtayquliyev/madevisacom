import { NextResponse } from 'next/server';
import { currentUser, isAdmin } from '@/lib/session.ts';
import { getDb } from '@/lib/db.ts';
import { canViewProduct, getProduct } from '@/lib/tables.ts';
import { hitRateLimit } from '@/lib/ratelimit.ts';
import { generateAdaptiveFollowup } from '@/lib/trace/evaluator.ts';

/**
 * Interactive adaptive follow-up probe during proposal drafting.
 * Strictly capped at 2 follow-ups per original question.
 * Never trusts or persists client-supplied scores.
 */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });

  const rl = await hitRateLimit(`trace-fu:${user.id}`, 30, 3600);
  if (!rl.allowed) return NextResponse.json({ error: 'Too many follow-up checks. Try again shortly.' }, { status: 429 });

  const body = (await req.json().catch(() => ({}))) as {
    seatId?: string;
    questionId?: string;
    answerText?: string;
    attemptNumber?: number;
    priorFollowupAnswers?: string[];
  };

  const seatId = String(body.seatId ?? '').trim();
  const questionId = String(body.questionId ?? '').trim();
  const answerText = String(body.answerText ?? '').trim();
  const attemptNumber = Math.max(1, Math.min(3, Math.round(Number(body.attemptNumber ?? 1))));

  if (!seatId || !questionId || !answerText) {
    return NextResponse.json({ error: 'seatId, questionId, and answerText are required.' }, { status: 400 });
  }
  if (attemptNumber > 2) {
    return NextResponse.json({
      shouldFollowup: false,
      triggerReason: 'Maximum of 2 follow-up questions per original question reached.',
      followupQuestion: '',
      guidance: 'Your response is ready to submit with your proposal.',
    });
  }

  const db = await getDb();
  const seat = await db.get<{ id: string; product_id: string }>('SELECT id, product_id FROM seats WHERE id = ?', [seatId]);
  if (!seat) return NextResponse.json({ error: 'Seat not found.' }, { status: 404 });

  const p = await getProduct(seat.product_id);
  if (!p || !(await canViewProduct(p, user, await isAdmin(user)))) {
    return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
  }

  const qRow = await db.get<{ id: string; question_text: string }>(
    'SELECT id, question_text FROM human_insight_questions WHERE id = ?',
    [questionId],
  );
  if (!qRow) return NextResponse.json({ error: 'Question not found.' }, { status: 404 });

  const projectContext = [p.name, p.tagline, p.description, p.question].filter(Boolean).join('\n');
  const prior = Array.isArray(body.priorFollowupAnswers)
    ? body.priorFollowupAnswers.filter((x): x is string => typeof x === 'string').slice(0, 2)
    : [];

  const result = await generateAdaptiveFollowup({
    questionText: qRow.question_text,
    answerText,
    projectContext,
    attemptNumber,
    priorFollowupAnswers: prior,
  });

  return NextResponse.json({
    shouldFollowup: result.shouldFollowup,
    attemptNumber,
    triggerReason: result.triggerReason,
    followupQuestion: result.followupQuestion,
    preliminaryNotice: result.evaluation.explanation.preliminary_notice,
    guidance: result.shouldFollowup
      ? result.evaluation.explanation.gaps[0] || 'Adding one concrete trade-off or project example strengthens your answer.'
      : result.evaluation.explanation.summary,
  });
}
