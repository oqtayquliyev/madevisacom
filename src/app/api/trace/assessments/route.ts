import { NextResponse } from 'next/server';
import { currentUser, isAdmin } from '@/lib/session.ts';
import { getDb } from '@/lib/db.ts';
import { hitRateLimit } from '@/lib/ratelimit.ts';
import { EVIDENCE_KIND_META, type EvidenceKind } from '@/lib/trace/scoring.ts';
import { addTraceEvidenceRecord, getOrCreateSeatAssessment, getSeatTraceAssessment } from '@/lib/trace/store.ts';

async function authorizeSeat(seatId: string, userId: string, admin: boolean) {
  const db = await getDb();
  const row = await db.get<{ id: string; product_id: string; judge_id: string | null; owner_id: string }>(
    'SELECT s.id, s.product_id, s.judge_id, p.owner_id FROM seats s JOIN products p ON p.id = s.product_id WHERE s.id = ?',
    [seatId],
  );
  if (!row) return { ok: false as const, status: 404, error: 'Seat not found.' };
  const isContributor = Boolean(row.judge_id && row.judge_id === userId);
  const isOwner = row.owner_id === userId;
  if (!isContributor && !isOwner && !admin) {
    return { ok: false as const, status: 403, error: 'Not authorized for this seat assessment.' };
  }
  return { ok: true as const, db, seat: row, isContributor, isOwner };
}

export async function GET(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const admin = await isAdmin(user);
  const seatId = (new URL(req.url).searchParams.get('seatId') || '').trim();
  if (!seatId) return NextResponse.json({ error: 'seatId is required.' }, { status: 400 });

  const auth = await authorizeSeat(seatId, user.id, admin);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const assessment = auth.seat.judge_id
    ? await getOrCreateSeatAssessment(auth.db, seatId, auth.seat.judge_id)
    : await getSeatTraceAssessment(auth.db, seatId);

  return NextResponse.json({ assessment });
}

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const admin = await isAdmin(user);

  const rl = await hitRateLimit(`trace-ev:${user.id}`, 40, 3600);
  if (!rl.allowed) return NextResponse.json({ error: 'Too many evidence submissions. Please wait.' }, { status: 429 });

  const body = (await req.json().catch(() => ({}))) as {
    seatId?: string;
    kind?: string;
    title?: string;
    content?: string;
    artifactUrl?: string;
  };
  const seatId = String(body.seatId ?? '').trim();
  const kind = String(body.kind ?? '').trim() as EvidenceKind;
  if (!seatId || !(kind in EVIDENCE_KIND_META)) {
    return NextResponse.json({ error: 'Valid seatId and evidence kind are required.' }, { status: 400 });
  }

  const auth = await authorizeSeat(seatId, user.id, admin);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!auth.seat.judge_id) {
    return NextResponse.json({ error: 'Seat must be claimed before logging TRACE evidence.' }, { status: 400 });
  }
  if (kind === 'client_feedback' && !auth.isOwner && !admin) {
    return NextResponse.json({ error: 'Only the client or an admin can log client feedback.' }, { status: 403 });
  }
  if (kind !== 'client_feedback' && !auth.isContributor && !admin) {
    return NextResponse.json({ error: 'Only the seated contributor can log work evidence.' }, { status: 403 });
  }

  const assessment = await getOrCreateSeatAssessment(auth.db, seatId, auth.seat.judge_id);
  if (!assessment) return NextResponse.json({ error: 'Could not initialize assessment.' }, { status: 500 });

  const saved = await addTraceEvidenceRecord(auth.db, {
    assessmentId: assessment.id,
    userId: user.id,
    kind,
    title: String(body.title ?? ''),
    content: String(body.content ?? ''),
    artifactUrl: String(body.artifactUrl ?? ''),
  });
  if (!saved.ok) return NextResponse.json({ error: saved.error }, { status: 400 });
  return NextResponse.json({ assessment: saved.assessment }, { status: 201 });
}
