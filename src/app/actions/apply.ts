'use server';
// Applying for a seat from the apply page: structured HIQ proposal (1 Connect).
// Tables that do not approve who sits seat the professional right away;
// tables that do approve keep the proposal waiting for the client.
import { requireUser } from '@/lib/session.ts';
import { requestSeat } from '@/lib/requests.ts';
import { claimSeat, CLAIM_MESSAGES, getProduct } from '@/lib/tables.ts';
import { getDb } from '@/lib/db.ts';
import { getProfile } from '@/lib/users.ts';
import { proGaps } from '@/lib/pros.ts';
import { hitRateLimit } from '@/lib/ratelimit.ts';
import { PROPOSAL_MAX } from '@/lib/requestLimits.ts';
import { persistProposalHiqResponses, type ProposalSubmissionMeta, type SubmittedHiqAnswer } from '@/lib/trace/store.ts';

export type ApplyResult = { ok: true; kind: 'pending' | 'seated'; href: string } | { ok: false; error: string; href?: string };

export interface ApplyHiqInput {
  intro: string;
  proposedApproach: string;
  estimatedBudgetCents?: number | null;
  deliveryDays?: number | null;
  additionalComments?: string;
  answers: SubmittedHiqAnswer[];
}

export async function applyAction(input: {
  seatId: string;
  text: string;
  link?: string;
  uploadId?: string | null;
  terms: boolean;
  hiq?: ApplyHiqInput;
}): Promise<ApplyResult> {
  const user = await requireUser('/tables');
  const seatId = String(input.seatId ?? '');
  const profile = await getProfile(user.id);
  if (profile && proGaps(profile).length) {
    return {
      ok: false,
      error: 'Finish your professional profile first (LinkedIn, title, country, experience).',
      href: `/pro/setup?seat=${encodeURIComponent(seatId)}`,
    };
  }
  const db = await getDb();
  const seat = await db.get<{ product_id: string }>('SELECT product_id FROM seats WHERE id = ?', [seatId]);
  const p = seat ? await getProduct(seat.product_id) : null;
  if (!p) return { ok: false, error: 'That seat does not exist.' };

  let combinedText = String(input.text ?? '').trim();
  const hiq = input.hiq;
  if (hiq) {
    const answered = (hiq.answers || []).filter((a) => String(a.answerText ?? '').trim().length > 0);
    if (answered.length === 0) {
      return { ok: false, error: 'Please answer the project-specific insight questions before submitting.' };
    }
    const parts = [
      hiq.intro?.trim() ? `Intro: ${hiq.intro.trim()}` : '',
      hiq.proposedApproach?.trim() ? `Approach: ${hiq.proposedApproach.trim()}` : '',
      ...answered.map((a, idx) => `Q${idx + 1}: ${a.answerText.trim()}`),
      hiq.additionalComments?.trim() ? `Notes: ${hiq.additionalComments.trim()}` : '',
    ].filter(Boolean);
    combinedText = parts.join('\n\n').slice(0, PROPOSAL_MAX);
  }

  const r = await requestSeat(user.id, seatId, {
    text: combinedText,
    link: typeof input.link === 'string' ? input.link : '',
    uploadId: input.uploadId ? String(input.uploadId) : null,
  });
  if (!r.ok) return r;

  if (hiq && hiq.answers?.length) {
    const meta: ProposalSubmissionMeta = {
      intro: String(hiq.intro ?? '').trim().slice(0, 600),
      proposedApproach: String(hiq.proposedApproach ?? '').trim().slice(0, 1400),
      estimatedBudgetCents:
        typeof hiq.estimatedBudgetCents === 'number' && Number.isFinite(hiq.estimatedBudgetCents) && hiq.estimatedBudgetCents >= 0
          ? Math.round(hiq.estimatedBudgetCents)
          : null,
      deliveryDays:
        typeof hiq.deliveryDays === 'number' && Number.isFinite(hiq.deliveryDays) && hiq.deliveryDays > 0
          ? Math.min(365, Math.round(hiq.deliveryDays))
          : null,
      additionalComments: String(hiq.additionalComments ?? '').trim().slice(0, 800),
    };
    const projectContext = [p.name, p.tagline, p.description, p.question].filter(Boolean).join('\n');
    await persistProposalHiqResponses(db, {
      requestId: r.request.id,
      productId: p.id,
      seatId,
      userId: user.id,
      projectContext,
      meta,
      answers: hiq.answers,
    });
  }

  if (p.approve_seats) return { ok: true, kind: 'pending', href: `/p/${p.slug}` };
  if (!input.terms) return { ok: false, error: 'Accept the seat terms to start.' };
  if (!(await hitRateLimit(`claim:${user.id}`, 20, 3600)).allowed) {
    return { ok: false, error: 'You are claiming seats very quickly. Finish a take first.' };
  }
  const c = await claimSeat(user.id, seatId, false, new Date(), true);
  if (!c.ok) return { ok: false, error: CLAIM_MESSAGES[c.error] };
  return { ok: true, kind: 'seated', href: `/seat/${c.seatId}?new=1` };
}
