// Takes (structured reviews), the creator's decision on each, appeals, XP and
// the reward ledger. Seat lifecycle:
//   open → taken → submitted → approved | revision → submitted … | rejected → (appeal) → approved | rejected
// Money only moves on approval, and only for funded tables.
import { getDb, nowIso, type Db } from './db.ts';
import { billedCents, historyEnd, settleTimeOnApproval } from './workspace.ts';
import { randomId, sha256 } from './crypto.ts';
import { ROLES, XP, type RoleKey, seatName } from './roles.ts';
import { notify } from './notify.ts';
import { audit } from './audit.ts';
import { cleanUrl, getProduct, AUTO_APPROVE_MS, AUTO_APPROVE_EXT_MS, type SeatRow } from './tables.ts';
import { clearingDaysFor, maybeAwardBadge } from './trust.ts';
import { coveredRewards, feesFor, proNet } from './budget.ts';
import { checklistComplete, checklistItems, logEvent, normalizeChecklist, protocolError, queueFollowup, runChecks, saveRatings, type Ratings } from './protocol.ts';

export const MAX_REVISIONS = 2;
/** A rejected reviewer has this long to appeal. After that the seat's reward returns to the creator as credit. */
export const APPEAL_WINDOW_MS = 7 * 86_400_000;
/** Creator and reviewer get this long to settle a dispute between themselves before mediation. */
export const SETTLE_MS = 5 * 86_400_000;
/** After a mediation proposal both sides have this long to accept. */
export const PROPOSAL_MS = 2 * 86_400_000;

export interface TakeRow {
  id: string;
  seat_id: string;
  judge_id: string;
  headline: string;
  works: string;
  fixes: string;
  suggestion: string;
  score: number | null;
  basis: 'tested' | 'opinion' | 'mixed';
  evidence_url: string;
  evidence_image_id: string | null;
  checklist: string;
  coi_declared: number;
  content_hash: string | null;
  flags: string;
  version: number;
  observations: string;
  ai_use: 'none' | 'editing' | 'collab';
  ai_note: string;
  q_relevance: number | null;
  q_specific: number | null;
  q_actionable: number | null;
  q_evidence: number | null;
  created_at: string;
  updated_at: string;
}

export interface TakeInput {
  checklist?: unknown;
  evidenceImageId?: unknown;
  headline: unknown;
  works: unknown;
  fixes: unknown;
  suggestion: unknown;
  score: unknown;
  basis: unknown;
  evidenceUrl: unknown;
  coi: unknown;
  observations?: unknown;
  aiUse?: unknown;
  aiNote?: unknown;
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\r\n/g, '\n').trim().slice(0, max) : '');

/** Splits the fixes textarea into items: one per line, list markers removed. */
export function fixItems(fixes: string): string[] {
  return fixes
    .split('\n')
    .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .filter(Boolean);
}

function normalizeForHash(t: { works: string; fixes: string; suggestion: string }): string {
  return `${t.works}\n${t.fixes}\n${t.suggestion}`.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function lowEffort(t: { works: string; fixes: string; suggestion: string }): boolean {
  const total = (t.works + t.fixes + t.suggestion).replace(/\s+/g, ' ').length;
  return total < 300 || fixItems(t.fixes).length < 2;
}

export type SaveResult = { ok: true; submitted: boolean; flags: string[] } | { ok: false; error: string };

export async function saveTake(userId: string, seatId: string, input: TakeInput, submit: boolean, now = new Date()): Promise<SaveResult> {
  const t = {
    headline: str(input.headline, 140),
    works: str(input.works, 2000),
    fixes: str(input.fixes, 4000),
    suggestion: str(input.suggestion, 2000),
  };
  const score = input.score === '' || input.score === undefined || input.score === null ? null : Number(input.score);
  if (score !== null && (!Number.isInteger(score) || score < 1 || score > 10)) return { ok: false, error: 'Score must be a whole number from 1 to 10.' };
  const basis = input.basis === 'tested' || input.basis === 'mixed' ? input.basis : 'opinion';
  const evidenceRaw = str(input.evidenceUrl, 300);
  const evidence = evidenceRaw ? cleanUrl(evidenceRaw) : '';
  if (evidence === null) return { ok: false, error: 'The evidence link is not a valid URL.' };
  const observations = str(input.observations, 3000);
  const aiUse = input.aiUse === 'editing' || input.aiUse === 'collab' ? input.aiUse : 'none';
  const aiNote = str(input.aiNote, 800);
  const coi = input.coi === true || input.coi === 'on' || input.coi === '1' || input.coi === 'true';

  if (submit) {
    if (t.headline.length < 5) return { ok: false, error: 'Add a one-line verdict (at least 5 characters).' };
    if (fixItems(t.fixes).length < 1 || t.fixes.length < 40) return { ok: false, error: 'List at least one specific thing to fix (40+ characters).' };
    if (score === null) return { ok: false, error: 'Give an overall score from 1 to 10.' };
    if (!coi) return { ok: false, error: 'Confirm the conflict-of-interest statement before submitting.' };
    if (basis !== 'opinion' && !evidence && t.fixes.length < 120) {
      return { ok: false, error: 'You marked this as tested. Add an evidence link or describe what you tested in more detail.' };
    }
  }

  return (await getDb()).tx(async (db) => {
    const seat = await db.get<SeatRow>('SELECT * FROM seats WHERE id = ?', [seatId]);
    if (!seat || seat.judge_id !== userId) return { ok: false as const, error: 'This is not your seat.' };
    if (seat.status !== 'taken' && seat.status !== 'revision') return { ok: false as const, error: 'This take can no longer be edited.' };
    const p = await getProduct(seat.product_id, db);
    if (!p || (p.status !== 'open' && p.status !== 'closed')) return { ok: false as const, error: 'This table is not accepting takes.' };
    let imageId: string | null = null;
    if (typeof input.evidenceImageId === 'string' && input.evidenceImageId) {
      const up = await db.get<{ id: string; attached: number }>('SELECT id, attached FROM uploads WHERE id = ? AND owner_id = ?', [input.evidenceImageId, userId]);
      const already = await db.get('SELECT 1 AS x FROM takes WHERE evidence_image_id = ? AND seat_id <> ?', [input.evidenceImageId, seatId]);
      if (!up || already) return { ok: false as const, error: 'That screenshot is no longer available. Upload it again.' };
      imageId = up.id;
    }
    const items = checklistItems(seat.criteria);
    const checklist = normalizeChecklist(input.checklist, items.length);
    if (submit) {
      const rule = protocolError(seat, { observations, aiUse, aiNote, evidenceUrl: evidence || (imageId ? 'uploaded-image' : '') });
      if (rule) return { ok: false as const, error: rule };
      if (!checklistComplete(seat.criteria, checklist)) return { ok: false as const, error: 'Tick every item in the definition of done before submitting, or message the creator if one cannot be met.' };
    }

    const hash = sha256(normalizeForHash(t));
    const flags: string[] = [];
    const isLow = lowEffort(t);
    if (submit) {
      const dup = await db.get('SELECT 1 AS x FROM takes WHERE content_hash = ? AND seat_id <> ? AND LENGTH(fixes) > 0', [hash, seatId]);
      if (dup) flags.push('duplicate');
      if (isLow) flags.push('low_effort');
    }
    const existing = await db.get<{ id: string; version: number }>('SELECT id, version FROM takes WHERE seat_id = ?', [seatId]);
    const version = (existing?.version ?? 0) + (submit ? 1 : 0);
    if (existing) {
      await db.run(
        `UPDATE takes SET headline = ?, works = ?, fixes = ?, suggestion = ?, score = ?, basis = ?, evidence_url = ?, coi_declared = ?,
         content_hash = ?, flags = ?, version = ?, observations = ?, ai_use = ?, ai_note = ?, evidence_image_id = ?, checklist = ?, updated_at = ? WHERE id = ?`,
        [t.headline, t.works, t.fixes, t.suggestion, score, basis, evidence, coi ? 1 : 0, hash, flags.join(','), version, observations, aiUse, aiNote, imageId, checklist, nowIso(now), existing.id],
      );
    } else {
      await db.run(
        `INSERT INTO takes (id, seat_id, judge_id, headline, works, fixes, suggestion, score, basis, evidence_url, coi_declared, content_hash, flags, version, observations, ai_use, ai_note, evidence_image_id, checklist, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [randomId(), seatId, userId, t.headline, t.works, t.fixes, t.suggestion, score, basis, evidence, coi ? 1 : 0, hash, flags.join(','), version, observations, aiUse, aiNote, imageId, checklist, nowIso(now), nowIso(now)],
      );
    }
    if (imageId) await db.run('UPDATE uploads SET attached = 1 WHERE id = ?', [imageId]);
    if (!submit) {
      await logEvent(db, seatId, 'draft_saved', observations.length >= 40 ? (t.fixes ? 'Draft with observations and findings' : 'Draft with observations only') : 'Draft saved', userId, now);
    }
    if (submit) {
      const firstSubmission = !seat.submitted_at;
      const saved = await db.get<TakeRow>('SELECT * FROM takes WHERE seat_id = ?', [seatId]);
      await logEvent(db, seatId, 'submitted', `Version ${version}; AI use declared: ${aiUse}`, userId, now);
      if (saved) {
        await runChecks(db, seat, saved, p, firstSubmission, isLow, now);
        await queueFollowup(db, seat, t.fixes, now);
      }
      await db.run("UPDATE seats SET status = 'submitted', submitted_at = ?, hold_expires_at = NULL WHERE id = ?", [nowIso(now), seatId]);
      await notify(p.owner_id, `A ${seatName(seat).toLowerCase()} take on ${p.name} is ready for you.`, `/p/${p.slug}#seat-${seat.position}`, db, { email: 'work delivered for review' });
    }
    return { ok: true as const, submitted: submit, flags };
  });
}

export async function getTake(seatId: string): Promise<TakeRow | null> {
  const db = await getDb();
  return (await db.get<TakeRow>('SELECT * FROM takes WHERE seat_id = ?', [seatId])) ?? null;
}

export async function takesForProduct(productId: string): Promise<Map<string, TakeRow>> {
  const db = await getDb();
  const rows = await db.all<TakeRow>('SELECT t.* FROM takes t JOIN seats s ON s.id = t.seat_id WHERE s.product_id = ?', [productId]);
  return new Map(rows.map((r) => [r.seat_id, r]));
}

// ---------- XP + ledger ----------

async function awardXp(db: Db, userId: string, role: RoleKey, kind: string, points: number, refId: string, now: Date): Promise<void> {
  await db.run(
    `INSERT INTO xp_events (id, user_id, role, kind, points, ref_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (user_id, kind, ref_id) DO NOTHING`,
    [randomId(), userId, role, kind, points, refId, nowIso(now)],
  );
}

/** A free seat is worth half the XP of a paid one, and one creator can only hand out XP to the same reviewer three times a week. */
export const FREE_SEAT_XP = Math.floor(XP.approvedTake / 2);
export const WEEKLY_XP_CAP_PER_CREATOR = 3;
async function xpForApproval(db: Db, seat: SeatRow, ownerId: string, now: Date): Promise<number> {
  const recent = await db.get<{ n: number }>(
    `SELECT COUNT(*) AS n FROM xp_events x JOIN seats s ON s.id = x.ref_id JOIN products p ON p.id = s.product_id
     WHERE x.user_id = ? AND x.kind = 'approved' AND p.owner_id = ? AND x.created_at >= ?`,
    [seat.judge_id, ownerId, nowIso(new Date(now.getTime() - 7 * 86_400_000))],
  );
  if (Number(recent?.n ?? 0) >= WEEKLY_XP_CAP_PER_CREATOR) return 0;
  return seat.reward_cents > 0 ? XP.approvedTake : FREE_SEAT_XP;
}

/** Rewards already credited (or reserved) to reviewers at a table. */
export async function committedRewards(db: Db, productId: string): Promise<number> {
  const r = await db.get<{ total: number }>(
    "SELECT COALESCE(SUM(l.amount_cents), 0) AS total FROM ledger_entries l JOIN seats s ON s.id = l.seat_id WHERE s.product_id = ? AND l.kind = 'reward'",
    [productId],
  );
  return Number(r?.total ?? 0);
}

/** Credits a reward to the professional, minus the WhoIsMoth professional fee. Returns when it clears and the net amount. */
async function creditReward(db: Db, seat: SeatRow, p: { name: string; owner_id: string; reward_pool_cents: number }, pay: number, percent: number, now: Date): Promise<string> {
  const days = await clearingDaysFor(seat.judge_id!, p.owner_id, now, db);
  const clearsOn = nowIso(new Date(now.getTime() + days * 86_400_000));
  const { getPricing } = await import('./settings.ts');
  const feePct = feesFor(Number(p.reward_pool_cents), (await getPricing(undefined, db)).feeTiers).proPct;
  const net = proNet(pay, feePct);
  const memo = `${seatName(seat)} seat · ${p.name}${percent < 100 ? ` (${percent}% by mediation)` : ''}${feePct ? ` · ${(pay / 100).toFixed(2)} minus ${feePct}% WhoIsMoth fee` : ''}`;
  await db.run(
    `INSERT INTO ledger_entries (id, user_id, kind, amount_cents, seat_id, memo, created_at, available_at) VALUES (?, ?, 'reward', ?, ?, ?, ?, ?)
     ON CONFLICT (seat_id, kind) DO NOTHING`,
    [randomId(), seat.judge_id, net, seat.id, memo, nowIso(now), clearsOn],
  );
  return clearsOn;
}

/** Credits a reward that was waiting for the client's balance. */
export async function creditPendingReward(db: Db, seatId: string, now = new Date()): Promise<void> {
  const seat = await db.get<SeatRow>('SELECT * FROM seats WHERE id = ?', [seatId]);
  if (!seat || !seat.judge_id || !seat.reward_pending) return;
  const p = await getProduct(seat.product_id, db);
  if (!p) return;
  const pay = Number(seat.reward_pending);
  const clearsOn = await creditReward(db, seat, p, pay, pay < seat.reward_cents ? Math.round((pay / seat.reward_cents) * 100) : 100, now);
  await db.run('UPDATE seats SET reward_pending = 0 WHERE id = ?', [seatId]);
  await notify(seat.judge_id, `The client paid the balance at ${p.name}. ${(pay / 100).toFixed(2)} USD (before the WhoIsMoth fee) is in clearing and becomes payable on ${clearsOn.slice(0, 10)}.`, `/seat/${seatId}`, db, { email: 'the client paid the balance' });
}

/**
 * Approves a seat: XP for the judge and, on funded tables, a reward that enters clearing.
 * `percent` < 100 is used for mediated partial payments. Idempotent via unique keys.
 */
export async function approveSeat(db: Db, seat: SeatRow, actorId: string | null, now: Date, reason: string | null = null, percent = 100): Promise<void> {
  const p = await getProduct(seat.product_id, db);
  await db.run("UPDATE seats SET status = 'approved', decided_at = ?, decision_reason = ? WHERE id = ?", [nowIso(now), reason, seat.id]);
  if (!seat.judge_id || !p) return;
  await logEvent(db, seat.id, 'approved', reason ?? 'Approved by the creator', actorId, now);
  const xp = await xpForApproval(db, seat, p.owner_id, now);
  if (xp > 0) await awardXp(db, seat.judge_id, seat.role, 'approved', xp, seat.id, now);
  if (seat.via_spin && xp > 0) await awardXp(db, seat.judge_id, seat.role, 'spin', XP.spinBonus, seat.id, now);
  // Hourly seats pay the time logged at the seat's rate, capped at the seat budget; fixed seats pay the price.
  const due = await billedCents(db, seat);
  const pay = Math.round((due * Math.min(100, Math.max(0, percent))) / 100);
  await settleTimeOnApproval(db, seat.id, now);
  await historyEnd(db, seat.id, seat.judge_id, 'approved', now);
  let clearsOn: string | null = null;
  let pending = false;
  if (pay > 0 && p.funded_at) {
    // The reward is credited only when the money received so far covers it. With a deposit, approvals beyond it wait
    // (reward_pending) until the client pays the balance; releasePendingRewards() credits them then.
    const covered = coveredRewards(Number(p.paid_cents ?? 0), Number(p.budget_cents) || p.reward_pool_cents + p.fee_cents, p.reward_pool_cents);
    if ((await committedRewards(db, p.id)) + pay <= covered) {
      clearsOn = await creditReward(db, seat, p, pay, percent, now);
    } else {
      pending = true;
      await db.run('UPDATE seats SET reward_pending = ? WHERE id = ?', [pay, seat.id]);
      await notify(p.owner_id, `You approved a take at ${p.name}. Pay the remaining balance so the reward reaches the reviewer.`, `/p/${p.slug}#pay`, db);
    }
  }
  // Rewards the creator no longer owes (a partial payment) go back to them as credit.
  if (p.funded_at && seat.reward_cents > pay) {
    await db.run(
      `INSERT INTO credit_entries (id, user_id, amount_cents, kind, product_id, seat_id, memo, created_at) VALUES (?, ?, ?, 'partial', ?, ?, ?, ?)
       ON CONFLICT (kind, seat_id) DO NOTHING`,
      [randomId(), p.owner_id, seat.reward_cents - pay, p.id, seat.id, `Part of the ${seatName(seat)} seat reward not paid · ${p.name}`, nowIso(now)],
    );
  }
  const earnedBadge = await maybeAwardBadge(seat.judge_id, seat.role, now, db);
  const paid = pending
    ? ` ${(pay / 100).toFixed(2)} USD is reserved for you and is credited as soon as the client pays the balance.`
    : pay > 0 && p.funded_at ? ` ${(pay / 100).toFixed(2)} USD is in clearing and becomes payable on ${(clearsOn ?? '').slice(0, 10)}.` : '';
  await notify(seat.judge_id, `Your take on ${p.name} was approved.${paid}`, `/seat/${seat.id}`, db, { email: 'your work was approved' });
  if (earnedBadge) await notify(seat.judge_id, `You earned the ${seatName(seat)} badge. Seats above $${(5000 / 100).toFixed(0)} in this role are now open to you.`, '/earnings', db);
  await audit('take.approved', actorId, { seatId: seat.id, productId: p.id, rewardCents: pay }, db);
}

/**
 * Takes back a seat's reward: while it is still in clearing this simply voids it (a reversal),
 * after that it is a clawback an admin does on purpose. Returns the cents reversed.
 */
export async function reverseReward(db: Db, seatId: string, memo: string, now: Date, opts: { onlyUncleared?: boolean } = {}): Promise<number> {
  const r = await db.get<{ user_id: string; amount_cents: number; available_at: string | null }>("SELECT user_id, amount_cents, available_at FROM ledger_entries WHERE seat_id = ? AND kind = 'reward'", [seatId]);
  if (!r) return 0;
  if (opts.onlyUncleared && !(r.available_at && r.available_at > nowIso(now))) return 0;
  const amount = Number(r.amount_cents);
  const n = await db.run(
    "INSERT INTO ledger_entries (id, user_id, kind, amount_cents, seat_id, memo, created_at, available_at) VALUES (?, ?, 'reversal', ?, ?, ?, ?, ?) ON CONFLICT (seat_id, kind) DO NOTHING",
    [randomId(), r.user_id, -amount, seatId, memo.slice(0, 200), nowIso(now), r.available_at],
  );
  return n ? amount : 0;
}

/** Admin clawback of an already-cleared reward, for fraud. The balance may go negative; payouts check the balance first. */
export async function clawback(adminId: string, seatId: string, reason: string, now = new Date()): Promise<{ ok: true; cents: number } | { ok: false; error: string }> {
  if (reason.trim().length < 10) return { ok: false, error: 'Write the reason for the clawback (10+ characters).' };
  return (await getDb()).tx(async (db) => {
    const cents = await reverseReward(db, seatId, `Clawback: ${reason.trim()}`, now);
    if (!cents) return { ok: false as const, error: 'Nothing to claw back for that seat.' };
    const seat = await db.get<{ judge_id: string | null }>('SELECT judge_id FROM seats WHERE id = ?', [seatId]);
    if (seat?.judge_id) await notify(seat.judge_id, `A reward of ${(cents / 100).toFixed(2)} USD was reversed. Reason: ${reason.trim().slice(0, 150)}`, '/earnings', db);
    await audit('reward.clawback', adminId, { seatId, cents, reason: reason.trim().slice(0, 200) }, db);
    return { ok: true as const, cents };
  });
}

export const REJECT_REASONS = {
  off_topic: 'Does not review this product or answer the seat’s question',
  no_specifics: 'No specific, actionable findings',
  copied: 'Copied or duplicated content',
  not_tested: 'Claims testing that was not done',
  abusive: 'Abusive or hateful content',
} as const;
export type RejectReason = keyof typeof REJECT_REASONS;

export type Decision = { kind: 'approve'; ratings?: Ratings } | { kind: 'revision'; note: string } | { kind: 'reject'; reason: RejectReason; note: string };

export async function decideTake(ownerId: string, seatId: string, d: Decision, now = new Date()): Promise<{ ok: true } | { ok: false; error: string }> {
  if (d.kind === 'revision' && d.note.trim().length < 15) return { ok: false, error: 'Tell the reviewer what is missing (at least 15 characters).' };
  if (d.kind === 'reject' && !(d.reason in REJECT_REASONS)) return { ok: false, error: 'Pick one of the published rejection reasons.' };
  if (d.kind === 'reject' && d.note.trim().length < 15) return { ok: false, error: 'Explain the rejection (at least 15 characters). The reviewer can appeal.' };
  return (await getDb()).tx(async (db) => {
    const seat = await db.get<SeatRow>('SELECT * FROM seats WHERE id = ?', [seatId]);
    const p = seat ? await getProduct(seat.product_id, db) : null;
    if (!seat || !p || p.owner_id !== ownerId) return { ok: false as const, error: 'Not found.' };
    if (seat.status !== 'submitted') return { ok: false as const, error: 'This take is not waiting for a decision.' };
    const take = await db.get<{ version: number }>('SELECT version FROM takes WHERE seat_id = ?', [seatId]);
    if (d.kind === 'approve') {
      if (d.ratings) await saveRatings(db, seatId, d.ratings);
      await approveSeat(db, seat, ownerId, now);
    } else if (d.kind === 'revision') {
      if ((take?.version ?? 1) > MAX_REVISIONS) return { ok: false as const, error: `This take has already been revised ${MAX_REVISIONS} times. Approve or reject it.` };
      await db.run("UPDATE seats SET status = 'revision', decided_at = ?, decision_reason = ? WHERE id = ?", [nowIso(now), d.note.trim().slice(0, 600), seatId]);
      await logEvent(db, seatId, 'revision_requested', d.note.trim().slice(0, 300), ownerId, now);
      if (seat.judge_id) await notify(seat.judge_id, `${p.name} asked for a revision of your take.`, `/seat/${seatId}`, db);
    } else {
      const text = `${REJECT_REASONS[d.reason]}: ${d.note.trim().slice(0, 600)}`;
      await db.run("UPDATE seats SET status = 'rejected', decided_at = ?, decision_reason = ? WHERE id = ?", [nowIso(now), text, seatId]);
      await logEvent(db, seatId, 'rejected', text.slice(0, 300), ownerId, now);
      if (seat.judge_id) await historyEnd(db, seatId, seat.judge_id, 'rejected', now, text);
      if (seat.judge_id) await notify(seat.judge_id, `Your take on ${p.name} was rejected. You can appeal.`, `/seat/${seatId}`, db);
      await audit('take.rejected', ownerId, { seatId, reason: d.reason }, db);
    }
    return { ok: true as const };
  });
}

/** When a submitted take approves itself: 5 days after submission, plus one 3-day extension the creator may ask for. */
export function autoApproveAt(seat: Pick<SeatRow, 'submitted_at' | 'approve_ext_at'>): Date | null {
  if (!seat.submitted_at) return null;
  return new Date(new Date(seat.submitted_at).getTime() + AUTO_APPROVE_MS + (seat.approve_ext_at ? AUTO_APPROVE_EXT_MS : 0));
}

/** Creators who never decide do not block reviewers: submissions approve themselves after 5 days (8 with an extension). */
export async function autoApproveStale(now = new Date()): Promise<number> {
  const db = await getDb();
  const rows = await db.all<SeatRow>("SELECT * FROM seats WHERE status = 'submitted' AND submitted_at <= ?", [nowIso(new Date(now.getTime() - AUTO_APPROVE_MS))]);
  let done = 0;
  for (const s of rows) {
    const due = autoApproveAt(s);
    if (!due || due > now) continue;
    await db.tx(async (t) => {
      const fresh = await t.get<SeatRow>("SELECT * FROM seats WHERE id = ? AND status = 'submitted'", [s.id]);
      if (fresh) {
        await approveSeat(t, fresh, null, now, 'Approved automatically: the creator did not decide in time.');
        done++;
      }
    });
  }
  return done;
}

/** The creator asks for three more days to decide. Once per take. */
export async function extendReview(ownerId: string, seatId: string, now = new Date()): Promise<{ ok: true; until: string } | { ok: false; error: string }> {
  return (await getDb()).tx(async (db) => {
    const seat = await db.get<SeatRow>('SELECT * FROM seats WHERE id = ?', [seatId]);
    const p = seat ? await getProduct(seat.product_id, db) : null;
    if (!seat || !p || p.owner_id !== ownerId) return { ok: false as const, error: 'Not found.' };
    if (seat.status !== 'submitted') return { ok: false as const, error: 'This take is not waiting for a decision.' };
    if (seat.approve_ext_at) return { ok: false as const, error: 'You already used the one extension for this take.' };
    await db.run('UPDATE seats SET approve_ext_at = ? WHERE id = ?', [nowIso(now), seatId]);
    await logEvent(db, seatId, 'review_extended', 'The creator took three more days to decide', ownerId, now);
    if (seat.judge_id) await notify(seat.judge_id, `${p.name}: the creator asked for three more days to review your take.`, `/seat/${seatId}`, db);
    return { ok: true as const, until: nowIso(autoApproveAt({ ...seat, approve_ext_at: nowIso(now) })!) };
  });
}

/** "Pass the bottle": the creator names one approved take the best at the table. Once per table. */
export async function passBottle(ownerId: string, seatId: string, now = new Date()): Promise<{ ok: true } | { ok: false; error: string }> {
  return (await getDb()).tx(async (db) => {
    const seat = await db.get<SeatRow>('SELECT * FROM seats WHERE id = ?', [seatId]);
    const p = seat ? await getProduct(seat.product_id, db) : null;
    if (!seat || !p || p.owner_id !== ownerId) return { ok: false as const, error: 'Not found.' };
    if (seat.status !== 'approved' || !seat.judge_id) return { ok: false as const, error: 'Approve this take first.' };
    const already = await db.get('SELECT 1 AS x FROM seats WHERE product_id = ? AND is_top = 1', [p.id]);
    if (already) return { ok: false as const, error: 'You already passed the bottle at this table.' };
    await db.run('UPDATE seats SET is_top = 1 WHERE id = ?', [seatId]);
    await awardXp(db, seat.judge_id, seat.role, 'top', XP.topTake, seat.id, now);
    await notify(seat.judge_id, `${p.name} passed you the bottle: your take was the best at the table. +${XP.topTake} XP`, `/p/${p.slug}`, db);
    return { ok: true as const };
  });
}

// ---------- appeals: settle -> mediation -> final ----------

export async function appeal(judgeId: string, seatId: string, reason: string, now = new Date()): Promise<{ ok: true } | { ok: false; error: string }> {
  const r = reason.trim();
  if (r.length < 20) return { ok: false, error: 'Explain why the rejection does not match the published requirements (20+ characters).' };
  return (await getDb()).tx(async (db) => {
    const seat = await db.get<SeatRow>('SELECT * FROM seats WHERE id = ?', [seatId]);
    if (!seat || seat.judge_id !== judgeId) return { ok: false as const, error: 'Not found.' };
    if (seat.status !== 'rejected') return { ok: false as const, error: 'Only rejected takes can be appealed.' };
    if (seat.decided_at && new Date(seat.decided_at).getTime() + APPEAL_WINDOW_MS < now.getTime()) return { ok: false as const, error: 'The 7-day appeal window has closed.' };
    const n = await db.run(
      "INSERT INTO disputes (id, seat_id, judge_id, reason, status, created_at, stage, settle_until) VALUES (?, ?, ?, ?, 'open', ?, 'settle', ?) ON CONFLICT (seat_id) DO NOTHING",
      [randomId(), seatId, judgeId, r.slice(0, 1500), nowIso(now), nowIso(new Date(now.getTime() + SETTLE_MS))],
    );
    if (!n) return { ok: false as const, error: 'You already appealed this decision.' };
    const p = await getProduct(seat.product_id, db);
    if (p) await notify(p.owner_id, `${p.name}: a reviewer appealed your rejection. You have 5 days to settle it with them before mediation.`, `/p/${p.slug}#seat-${seat.position}`, db);
    await logEvent(db, seatId, 'appealed', r.slice(0, 300), judgeId, now);
    await audit('dispute.opened', judgeId, { seatId }, db);
    return { ok: true as const };
  });
}

interface DisputeRow {
  id: string;
  seat_id: string;
  judge_id: string;
  status: 'open' | 'upheld' | 'overturned';
  stage: 'settle' | 'mediation' | 'final';
  settle_until: string | null;
  creator_reply: string;
  proposal: string;
  proposal_until: string | null;
  proposal_percent: number;
  judge_accepts: number | null;
  owner_accepts: number | null;
}

async function closeDispute(db: Db, d: DisputeRow, outcome: 'overturn' | 'uphold', by: string | null, note: string, now: Date, percent = 100): Promise<void> {
  await db.run('UPDATE disputes SET status = ?, resolution_note = ?, resolved_by = ?, resolved_at = ? WHERE id = ?', [outcome === 'overturn' ? 'overturned' : 'upheld', note.trim().slice(0, 1000), by, nowIso(now), d.id]);
  const seat = await db.get<SeatRow>('SELECT * FROM seats WHERE id = ?', [d.seat_id]);
  if (outcome === 'overturn' && seat && seat.status === 'rejected') {
    await approveSeat(db, seat, by, now, percent < 100 ? `Settled at ${percent}% of the reward.` : 'Approved on appeal.', percent);
  } else {
    await notify(d.judge_id, 'Your appeal was reviewed and the rejection stands.', `/seat/${d.seat_id}`, db);
    if (seat) await creditRejected(db, seat, now);
  }
  await logEvent(db, d.seat_id, 'dispute_resolved', `${outcome === 'overturn' ? 'Rejection overturned' : 'Rejection upheld'}: ${note.trim()}`.slice(0, 300), by, now);
}

/** A rejected seat's reward is not owed to the reviewer: it goes back to the creator as platform credit. */
export async function creditRejected(db: Db, seat: SeatRow, now: Date): Promise<void> {
  const p = await getProduct(seat.product_id, db);
  if (!p || !p.funded_at || seat.reward_cents <= 0) return;
  await db.run(
    `INSERT INTO credit_entries (id, user_id, amount_cents, kind, product_id, seat_id, memo, created_at) VALUES (?, ?, ?, 'rejected', ?, ?, ?, ?)
     ON CONFLICT (kind, seat_id) DO NOTHING`,
    [randomId(), p.owner_id, seat.reward_cents, p.id, seat.id, `Rejected ${seatName(seat)} seat · ${p.name}`, nowIso(now)],
  );
}

/** Creator's side of the settle stage: reverse the rejection now, or answer the reviewer. */
export async function creatorRespond(ownerId: string, disputeId: string, action: 'accept' | 'reply', text: string, now = new Date()): Promise<{ ok: true } | { ok: false; error: string }> {
  return (await getDb()).tx(async (db) => {
    const d = await db.get<DisputeRow>('SELECT * FROM disputes WHERE id = ?', [disputeId]);
    const seat = d ? await db.get<SeatRow>('SELECT * FROM seats WHERE id = ?', [d.seat_id]) : undefined;
    const p = seat ? await getProduct(seat.product_id, db) : null;
    if (!d || !seat || !p || p.owner_id !== ownerId) return { ok: false as const, error: 'Not found.' };
    if (d.status !== 'open') return { ok: false as const, error: 'This dispute is closed.' };
    if (action === 'accept') {
      await closeDispute(db, d, 'overturn', ownerId, 'The creator reversed the rejection.', now);
      return { ok: true as const };
    }
    if (text.trim().length < 10) return { ok: false as const, error: 'Write your reply (10+ characters).' };
    await db.run('UPDATE disputes SET creator_reply = ? WHERE id = ?', [text.trim().slice(0, 1000), disputeId]);
    await notify(d.judge_id, `${p.name}: the creator replied to your appeal.`, `/seat/${d.seat_id}`, db);
    return { ok: true as const };
  });
}

/** Admin proposes a way out: approve in full, pay a share, or keep the rejection. Both sides get 2 days to accept. */
export async function proposeMediation(adminId: string, disputeId: string, kind: 'approve' | 'partial' | 'uphold', percent: number, note: string, now = new Date()): Promise<{ ok: true } | { ok: false; error: string }> {
  if (note.trim().length < 10) return { ok: false, error: 'Explain the proposal (10+ characters).' };
  const pct = kind === 'approve' ? 100 : kind === 'uphold' ? 0 : Math.round(percent);
  if (kind === 'partial' && (!Number.isInteger(pct) || pct < 10 || pct > 90)) return { ok: false, error: 'A partial payment is between 10% and 90%.' };
  return (await getDb()).tx(async (db) => {
    const d = await db.get<DisputeRow>('SELECT * FROM disputes WHERE id = ?', [disputeId]);
    if (!d || d.status !== 'open') return { ok: false as const, error: 'This dispute is not open.' };
    if (d.stage === 'final') return { ok: false as const, error: 'This dispute is already at the final stage. Decide it.' };
    await db.run(
      "UPDATE disputes SET stage = 'mediation', proposal = ?, proposal_percent = ?, proposal_until = ?, proposal_by = ?, judge_accepts = NULL, owner_accepts = NULL WHERE id = ?",
      [`${kind}: ${note.trim().slice(0, 600)}`, pct, nowIso(new Date(now.getTime() + PROPOSAL_MS)), adminId, disputeId],
    );
    const seat = await db.get<SeatRow>('SELECT * FROM seats WHERE id = ?', [d.seat_id]);
    const p = seat ? await getProduct(seat.product_id, db) : null;
    const text = `Mediation proposal for ${p?.name ?? 'your table'}: ${kind === 'uphold' ? 'keep the rejection' : kind === 'approve' ? 'approve the take in full' : `pay ${pct}% of the reward`}. You have 2 days to answer.`;
    await notify(d.judge_id, text, `/seat/${d.seat_id}`, db);
    if (p) await notify(p.owner_id, text, `/p/${p.slug}#seat-${seat!.position}`, db);
    await audit('dispute.proposal', adminId, { disputeId, kind, pct }, db);
    return { ok: true as const };
  });
}

/** Either side answers the proposal. Both accepting applies it; any decline sends the dispute to a final decision. */
export async function respondToProposal(userId: string, disputeId: string, accept: boolean, now = new Date()): Promise<{ ok: true; applied: boolean } | { ok: false; error: string }> {
  return (await getDb()).tx(async (db) => {
    const d = await db.get<DisputeRow>('SELECT * FROM disputes WHERE id = ?', [disputeId]);
    const seat = d ? await db.get<SeatRow>('SELECT * FROM seats WHERE id = ?', [d.seat_id]) : undefined;
    const p = seat ? await getProduct(seat.product_id, db) : null;
    if (!d || !seat || !p || d.status !== 'open' || d.stage !== 'mediation' || !d.proposal) return { ok: false as const, error: 'There is no proposal to answer.' };
    const side = userId === d.judge_id ? 'judge' : userId === p.owner_id ? 'owner' : null;
    if (!side) return { ok: false as const, error: 'Not found.' };
    if (d.proposal_until && d.proposal_until <= nowIso(now)) return { ok: false as const, error: 'The proposal expired. An admin will decide.' };
    if (!accept) {
      await db.run("UPDATE disputes SET stage = 'final', judge_accepts = ?, owner_accepts = ? WHERE id = ?", [side === 'judge' ? 0 : d.judge_accepts, side === 'owner' ? 0 : d.owner_accepts, disputeId]);
      return { ok: true as const, applied: false };
    }
    const judgeOk = side === 'judge' ? 1 : d.judge_accepts;
    const ownerOk = side === 'owner' ? 1 : d.owner_accepts;
    await db.run('UPDATE disputes SET judge_accepts = ?, owner_accepts = ? WHERE id = ?', [judgeOk, ownerOk, disputeId]);
    if (judgeOk === 1 && ownerOk === 1) {
      const pct = Number(d.proposal_percent);
      await closeDispute(db, d, pct > 0 ? 'overturn' : 'uphold', d.id ? null : null, `Agreed in mediation: ${d.proposal}`, now, pct || 100);
      return { ok: true as const, applied: true };
    }
    return { ok: true as const, applied: false };
  });
}

/** Daily: settle windows that ran out go to mediation; proposals nobody answered go to a final decision. */
export async function advanceDisputes(now = new Date()): Promise<{ toMediation: number; toFinal: number }> {
  const db = await getDb();
  const settle = await db.all<DisputeRow>("SELECT * FROM disputes WHERE status = 'open' AND stage = 'settle' AND settle_until <= ?", [nowIso(now)]);
  for (const d of settle) {
    await db.run("UPDATE disputes SET stage = 'mediation' WHERE id = ? AND stage = 'settle'", [d.id]);
    await notify(d.judge_id, 'Your appeal moved to mediation: an admin will propose a way forward.', `/seat/${d.seat_id}`, db);
  }
  const stale = await db.all<DisputeRow>("SELECT * FROM disputes WHERE status = 'open' AND stage = 'mediation' AND proposal_until IS NOT NULL AND proposal_until <= ?", [nowIso(now)]);
  for (const d of stale) {
    await db.run("UPDATE disputes SET stage = 'final' WHERE id = ? AND stage = 'mediation'", [d.id]);
    await notify(d.judge_id, 'The mediation proposal was not accepted by both sides. An admin will make the final decision.', `/seat/${d.seat_id}`, db);
  }
  return { toMediation: settle.length, toFinal: stale.length };
}

/** Admin's final decision (allowed at any stage). */
export async function resolveDispute(adminId: string, disputeId: string, outcome: 'overturn' | 'uphold', note: string, now = new Date()): Promise<{ ok: true } | { ok: false; error: string }> {
  return (await getDb()).tx(async (db) => {
    const d = await db.get<DisputeRow>('SELECT * FROM disputes WHERE id = ?', [disputeId]);
    if (!d || d.status !== 'open') return { ok: false as const, error: 'This dispute is not open.' };
    await closeDispute(db, d, outcome, adminId, note, now);
    await audit('dispute.resolved', adminId, { disputeId, outcome }, db);
    return { ok: true as const };
  });
}

// ---------- earnings ----------

export interface Balances {
  /** Work submitted on funded seats, not yet decided. */
  pendingCents: number;
  /** Approved, but still inside the clearing window. */
  clearingCents: number;
  /** Cleared and payable now (never below zero). */
  availableCents: number;
  earnedCents: number;
  paidCents: number;
  /** The next date money leaves clearing, if any. */
  nextClearsAt: string | null;
}

export async function balances(userId: string, now = new Date(), tx?: Db): Promise<Balances> {
  const db = tx ?? (await getDb());
  const iso = nowIso(now);
  const sums = await db.all<{ kind: string; total: number }>('SELECT kind, SUM(amount_cents) AS total FROM ledger_entries WHERE user_id = ? GROUP BY kind', [userId]);
  const by = (k: string) => Number(sums.find((s) => s.kind === k)?.total ?? 0);
  const pending = await db.get<{ total: number }>(
    `SELECT SUM(s.reward_cents) AS total FROM seats s JOIN products p ON p.id = s.product_id
     WHERE s.judge_id = ? AND s.status IN ('submitted', 'revision') AND p.funded_at IS NOT NULL`,
    [userId],
  );
  // Rewards that have not cleared yet, net of any reversal on the same seats.
  const held = await db.all<{ seat_id: string; amount_cents: number; available_at: string }>(
    "SELECT seat_id, amount_cents, available_at FROM ledger_entries WHERE user_id = ? AND kind = 'reward' AND available_at > ? ORDER BY available_at",
    [userId, iso],
  );
  let clearing = 0;
  for (const h of held) {
    const rev = await db.get<{ total: number }>("SELECT SUM(amount_cents) AS total FROM ledger_entries WHERE seat_id = ? AND kind = 'reversal'", [h.seat_id]);
    clearing += Number(h.amount_cents) + Number(rev?.total ?? 0);
  }
  const total = by('reward') + by('reversal') + by('payout') + by('payout_return');
  return {
    pendingCents: Number(pending?.total ?? 0),
    clearingCents: clearing,
    availableCents: Math.max(0, total - clearing),
    earnedCents: by('reward') + by('reversal'),
    paidCents: 0 - (by('payout') + by('payout_return')) || 0,
    nextClearsAt: held.find((h) => true)?.available_at ?? null,
  };
}

export interface LedgerRow {
  id: string;
  kind: string;
  amount_cents: number;
  memo: string;
  seat_id: string | null;
  payout_id: string | null;
  created_at: string;
  available_at: string | null;
}

export async function ledgerFor(userId: string, limit = 100): Promise<LedgerRow[]> {
  const db = await getDb();
  return db.all<LedgerRow>('SELECT id, kind, amount_cents, memo, seat_id, payout_id, created_at, available_at FROM ledger_entries WHERE user_id = ? ORDER BY created_at DESC LIMIT ?', [userId, limit]);
}

export async function recordPayout(adminId: string, userId: string, amountCents: number, method: string, reference: string, note: string, now = new Date()): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  if (!Number.isInteger(amountCents) || amountCents <= 0) return { ok: false, error: 'Enter an amount greater than zero.' };
  const m = method.trim().slice(0, 40);
  if (!m) return { ok: false, error: 'Enter the payout method.' };
  const b = await balances(userId, now);
  if (amountCents > b.availableCents) return { ok: false, error: `The payable balance is only ${(b.availableCents / 100).toFixed(2)} USD.` };
  return (await getDb()).tx(async (db) => {
    const id = randomId();
    await db.run("INSERT INTO payouts (id, user_id, amount_cents, method, reference, status, note, created_by, created_at) VALUES (?, ?, ?, ?, ?, 'sent', ?, ?, ?)", [
      id,
      userId,
      amountCents,
      m,
      reference.trim().slice(0, 120),
      note.trim().slice(0, 500),
      adminId,
      nowIso(now),
    ]);
    await db.run("INSERT INTO ledger_entries (id, user_id, kind, amount_cents, payout_id, memo, created_at) VALUES (?, ?, 'payout', ?, ?, ?, ?)", [
      randomId(),
      userId,
      -amountCents,
      id,
      `Payout via ${m}`,
      nowIso(now),
    ]);
    await notify(userId, `A payout of ${(amountCents / 100).toFixed(2)} USD was sent via ${m}.`, '/earnings', db);
    await audit('payout.recorded', adminId, { payoutId: id, userId, amountCents }, db);
    return { ok: true as const, id };
  });
}

/** A payout that bounced: the money returns to the payable balance. */
export async function markPayoutFailed(adminId: string, payoutId: string, now = new Date()): Promise<boolean> {
  return (await getDb()).tx(async (db) => {
    const p = await db.get<{ user_id: string; amount_cents: number }>("SELECT user_id, amount_cents FROM payouts WHERE id = ? AND status = 'sent'", [payoutId]);
    if (!p) return false;
    await db.run("UPDATE payouts SET status = 'failed' WHERE id = ?", [payoutId]);
    await db.run(
      "INSERT INTO ledger_entries (id, user_id, kind, amount_cents, payout_id, memo, created_at) VALUES (?, ?, 'payout_return', ?, ?, 'Payout failed, returned to balance', ?) ON CONFLICT (payout_id, kind) DO NOTHING",
      [randomId(), p.user_id, Number(p.amount_cents), payoutId, nowIso(now)],
    );
    await audit('payout.failed', adminId, { payoutId }, db);
    return true;
  });
}

// ---------- reputation ----------

export interface RoleRep {
  role: RoleKey;
  xp: number;
  approved: number;
  rejected: number;
  submitted: number;
  top: number;
}

export async function reputation(userId: string): Promise<{ xp: number; byRole: RoleRep[]; approvalRate: number | null; completed: number; tops: number }> {
  const db = await getDb();
  const xpRows = await db.all<{ role: RoleKey; xp: number }>('SELECT role, SUM(points) AS xp FROM xp_events WHERE user_id = ? GROUP BY role', [userId]);
  const seatRows = await db.all<{ role: RoleKey; status: string; is_top: number; n: number }>(
    "SELECT role, status, is_top, COUNT(*) AS n FROM seats WHERE judge_id = ? AND status IN ('submitted','revision','approved','rejected') GROUP BY role, status, is_top",
    [userId],
  );
  const roles = new Map<RoleKey, RoleRep>();
  const get = (r: RoleKey) => roles.get(r) ?? (roles.set(r, { role: r, xp: 0, approved: 0, rejected: 0, submitted: 0, top: 0 }), roles.get(r)!);
  for (const x of xpRows) get(x.role).xp += Number(x.xp);
  for (const s of seatRows) {
    const rep = get(s.role);
    const n = Number(s.n);
    rep.submitted += n;
    if (s.status === 'approved') rep.approved += n;
    if (s.status === 'rejected') rep.rejected += n;
    if (Number(s.is_top)) rep.top += n;
  }
  const byRole = [...roles.values()].sort((a, b) => b.xp - a.xp);
  const approved = byRole.reduce((a, r) => a + r.approved, 0);
  const rejected = byRole.reduce((a, r) => a + r.rejected, 0);
  return {
    xp: byRole.reduce((a, r) => a + r.xp, 0),
    byRole,
    approvalRate: approved + rejected ? approved / (approved + rejected) : null,
    completed: approved,
    tops: byRole.reduce((a, r) => a + r.top, 0),
  };
}

export async function leaderboard(sinceIso: string | null, limit = 10, role: RoleKey | null = null): Promise<{ id: string; name: string; handle: string; xp: number; topRole: RoleKey | null }[]> {
  const db = await getDb();
  const params: unknown[] = [];
  if (sinceIso) params.push(sinceIso);
  if (role) params.push(role);
  params.push(limit);
  const rows = await db.all<{ id: string; name: string; handle: string; xp: number }>(
    `SELECT u.id, u.name, u.handle, SUM(x.points) AS xp FROM xp_events x JOIN users u ON u.id = x.user_id
     WHERE u.banned_at IS NULL AND u.deleted_at IS NULL${sinceIso ? ' AND x.created_at >= ?' : ''}${role ? ' AND x.role = ?' : ''} GROUP BY u.id, u.name, u.handle ORDER BY xp DESC LIMIT ?`,
    params,
  );
  const out = [];
  for (const r of rows) {
    const top = role ? { role } : await db.get<{ role: RoleKey }>('SELECT role FROM xp_events WHERE user_id = ? GROUP BY role ORDER BY SUM(points) DESC LIMIT 1', [r.id]);
    out.push({ ...r, xp: Number(r.xp), topRole: top?.role ?? null });
  }
  return out;
}
