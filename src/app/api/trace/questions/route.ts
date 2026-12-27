import { NextResponse } from 'next/server';
import { currentUser, isAdmin } from '@/lib/session.ts';
import { getDb } from '@/lib/db.ts';
import { canViewProduct, getProduct } from '@/lib/tables.ts';
import { seatName } from '@/lib/roles.ts';
import { hitRateLimit } from '@/lib/ratelimit.ts';
import { addQuestionToBank, getOrGenerateQuestionsForSeat } from '@/lib/trace/store.ts';

export async function GET(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });

  const rl = await hitRateLimit(`trace-q:${user.id}`, 40, 3600);
  if (!rl.allowed) return NextResponse.json({ error: 'Too many requests. Please wait a moment.' }, { status: 429 });

  const { searchParams } = new URL(req.url);
  const seatId = (searchParams.get('seatId') || '').trim();
  if (!seatId) return NextResponse.json({ error: 'seatId is required.' }, { status: 400 });

  const db = await getDb();
  const seat = await db.get<{
    id: string;
    product_id: string;
    role: string;
    role_label: string;
    reward_cents: number;
    criteria: string;
  }>('SELECT id, product_id, role, role_label, reward_cents, criteria FROM seats WHERE id = ?', [seatId]);
  if (!seat) return NextResponse.json({ error: 'Seat not found.' }, { status: 404 });

  const p = await getProduct(seat.product_id);
  if (!p || !(await canViewProduct(p, user, await isAdmin(user)))) {
    return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
  }

  const res = await getOrGenerateQuestionsForSeat(db, {
    productId: p.id,
    seatId: seat.id,
    projectTitle: p.name,
    projectBrief: [p.tagline, p.description, p.question].filter(Boolean).join('\n'),
    roleTitle: seatName(seat as Parameters<typeof seatName>[0]),
    deliverable: seat.criteria || p.question || p.tagline,
    budgetCents: Number(seat.reward_cents),
  });

  return NextResponse.json({
    profession: res.framework.profession,
    complexityTier: res.complexityTier,
    questions: res.questions.map((q) => ({
      id: q.id,
      questionText: q.question_text,
      skill: q.skill,
      category: q.category,
      qisScore: q.qis_score,
      qisTier: q.qis_tier,
      difficulty: q.difficulty,
      contextualRelevance: q.contextual_relevance,
      assessmentDimensions: q.assessment_dimensions,
    })),
  });
}

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user || !(await isAdmin(user))) {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const db = await getDb();
  const result = await addQuestionToBank(db, user.id, {
    frameworkId: typeof body.frameworkId === 'string' ? body.frameworkId : null,
    category: String(body.category ?? 'General'),
    skill: String(body.skill ?? 'Judgment'),
    questionText: String(body.questionText ?? ''),
    difficulty: body.difficulty === 'foundational' || body.difficulty === 'advanced' ? body.difficulty : 'medium',
    strongExample: typeof body.strongExample === 'string' ? body.strongExample : '',
    weakExample: typeof body.weakExample === 'string' ? body.weakExample : '',
    contextualRelevance: typeof body.contextualRelevance === 'string' ? body.contextualRelevance : '',
  });
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ question: result.question }, { status: 201 });
}
