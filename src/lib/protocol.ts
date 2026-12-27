// The Human Contribution Protocol.
//
// WHOISMOTH does not try to detect AI text. It records what a reviewer actually did
// (accepted terms, wrote observations first, supplied evidence, declared AI use,
// answered a question about their own finding) and rewards verified contribution.
// Everything here is a signal for a human to review, never proof of misconduct, and
// a check is only shown after it has really run.
import { getDb, nowIso, type Db } from './db.ts';
import { randomId, sha256 } from './crypto.ts';
import { notify } from './notify.ts';
import { audit } from './audit.ts';
import { checklistItems, checklistComplete, normalizeChecklist } from './checklist.ts';
export { checklistItems, checklistComplete, normalizeChecklist };
import { MODES, EVIDENCE, type AiUse, type ModeKey, type EvidenceKey } from './roles.ts';
import type { ProductRow, SeatRow } from './tables.ts';
import type { TakeRow } from './takes.ts';

export const MIN_OBSERVATIONS = 40;
export const MIN_STEPS = 80;
export const FAST_SUBMIT_MS = 3 * 60_000;
/** About one in four submissions gets a follow-up question. Chosen from the seat id so it cannot be gamed by timing. */
export const FOLLOWUP_ONE_IN = 4;

// ---------- event log ----------

// Two events in the same millisecond must keep their order on the receipt, so timestamps per seat only move forward.
const lastEventMs = new Map<string, number>();

export async function logEvent(db: Db, seatId: string, kind: string, detail: string, actorId: string | null, at = new Date()): Promise<void> {
  const ms = Math.max(at.getTime(), (lastEventMs.get(seatId) ?? -1) + 1);
  lastEventMs.set(seatId, ms);
  const now = new Date(ms);
  await db.run('INSERT INTO contribution_events (id, seat_id, kind, detail, actor_id, created_at) VALUES (?, ?, ?, ?, ?, ?)', [
    randomId(),
    seatId,
    kind,
    detail.slice(0, 600),
    actorId,
    nowIso(now),
  ]);
}

/** A seat that changes hands starts with a clean record: nothing from a previous holder carries over. */
export async function resetSeatRecord(db: Db, seatId: string): Promise<void> {
  lastEventMs.delete(seatId);
  await db.run('DELETE FROM contribution_events WHERE seat_id = ?', [seatId]);
  await db.run('DELETE FROM followups WHERE seat_id = ?', [seatId]);
  await db.run('DELETE FROM integrity_signals WHERE seat_id = ?', [seatId]);
}

// ---------- terms ----------

type TermsSeat = Pick<SeatRow, 'role' | 'mode' | 'evidence_req' | 'criteria' | 'reward_cents'>;
type TermsProduct = Pick<ProductRow, 'deadline_at' | 'funded_at'>;

/** Frozen at the moment the reviewer accepts. Later edits to the table never change an accepted assignment. */
export function termsSnapshot(seat: TermsSeat, p: TermsProduct): string {
  return JSON.stringify({
    mode: seat.mode,
    evidence: seat.evidence_req,
    criteria: seat.criteria,
    rewardCents: seat.reward_cents,
    funded: Boolean(p.funded_at),
    deadline: p.deadline_at,
  });
}

export function termsSummary(seat: TermsSeat, p: TermsProduct): string {
  const reward = seat.reward_cents ? `$${(seat.reward_cents / 100).toFixed(2)} USD${p.funded_at ? '' : ' (after funding)'}` : 'free seat';
  return `${MODES[seat.mode].name}; evidence: ${EVIDENCE[seat.evidence_req].name.toLowerCase()}; ${reward}; deadline ${p.deadline_at.slice(0, 10)}`;
}

export interface ParsedTerms {
  mode: ModeKey;
  evidence: EvidenceKey;
  criteria: string;
  rewardCents: number;
  funded: boolean;
  deadline: string;
}

export function parseTerms(json: string): ParsedTerms | null {
  try {
    const t = JSON.parse(json);
    return t && typeof t === 'object' && t.mode ? (t as ParsedTerms) : null;
  } catch {
    return null;
  }
}

// ---------- submission rules ----------

export interface ProtocolInput {
  observations: string;
  aiUse: AiUse;
  aiNote: string;
  evidenceUrl: string;
}

/** Returns a message when the submission breaks the seat's published rules, else null. */
export function protocolError(seat: Pick<SeatRow, 'mode' | 'evidence_req'>, i: ProtocolInput): string | null {
  if (seat.mode === 'human_only' && i.aiUse !== 'none') return 'This seat is human-only: AI-generated analysis is not allowed. Choose “I did not use AI”.';
  if (seat.mode === 'human_led' && i.aiUse === 'collab') return 'This seat is human-led: AI may only help with grammar, formatting or organization.';
  if (seat.mode === 'collab') {
    if (i.aiUse !== 'collab') return 'This seat is for human and AI collaboration. Describe what you and the AI each did.';
    if (i.aiNote.trim().length < 20) return 'Explain what the AI contributed, what you contributed and how you checked the result (20+ characters).';
  }
  if (seat.mode !== 'collab' && i.observations.trim().length < MIN_OBSERVATIONS) {
    return `Write your first observations before the assessment: what you clicked first, what you expected, what happened (${MIN_OBSERVATIONS}+ characters).`;
  }
  const needsLink = seat.evidence_req === 'link' || seat.evidence_req === 'both';
  const needsSteps = seat.evidence_req === 'steps' || seat.evidence_req === 'both';
  if (needsLink && !i.evidenceUrl) return 'This seat requires an evidence link (screenshot, recording or document).';
  if (needsSteps && i.observations.trim().length < MIN_STEPS) return `This seat requires step-by-step notes: list what you did and what happened (${MIN_STEPS}+ characters in your observations).`;
  return null;
}

// ---------- automated checks (signals, not verdicts) ----------

function words(s: string): string[] {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter((w) => w.length >= 4);
}

/** Word-set overlap (Jaccard) between two texts, 0 to 1. */
export function similarity(a: string, b: string): number {
  const x = new Set(words(a));
  const y = new Set(words(b));
  if (x.size < 8 || y.size < 8) return 0;
  let both = 0;
  for (const w of x) if (y.has(w)) both++;
  return both / (x.size + y.size - both);
}

export const SIMILAR_THRESHOLD = 0.6;

export interface CheckOutcome {
  kind: string;
  label: string;
  flagged: boolean;
  detail: string;
}

/** Runs the objective checks on a submission, records each as an event, and opens a signal for every flagged one. */
export async function runChecks(
  db: Db,
  seat: SeatRow,
  take: { content_hash: string | null; works: string; fixes: string; suggestion: string; observations: string },
  p: ProductRow,
  firstSubmission: boolean,
  lowEffort: boolean,
  now: Date,
): Promise<CheckOutcome[]> {
  const out: CheckOutcome[] = [];
  const dup = take.content_hash
    ? await db.get('SELECT 1 AS x FROM takes WHERE content_hash = ? AND seat_id <> ? AND LENGTH(fixes) > 0', [take.content_hash, seat.id])
    : undefined;
  out.push({ kind: 'duplicate_content', label: 'Findings are not identical to another submission', flagged: Boolean(dup), detail: dup ? 'The same findings appear in another submission.' : 'No identical submission found.' });
  out.push({ kind: 'low_effort', label: 'Findings are specific enough', flagged: lowEffort, detail: lowEffort ? 'Very short, or fewer than two separate findings.' : 'Enough detail and separate findings.' });
  if (firstSubmission && seat.claimed_at) {
    const took = now.getTime() - new Date(seat.claimed_at).getTime();
    out.push({ kind: 'fast_submission', label: 'Time spent on the seat is plausible', flagged: took < FAST_SUBMIT_MS, detail: took < FAST_SUBMIT_MS ? `Submitted ${Math.max(1, Math.round(took / 1000))} seconds after taking the seat.` : 'More than three minutes between taking the seat and submitting.' });
  }
  // Two reviewers at the same table who wrote nearly the same thing are a stronger signal than a repeat elsewhere.
  const mine = `${take.works} ${take.fixes} ${take.suggestion}`;
  const peers = await db.all<{ works: string; fixes: string; suggestion: string }>(
    'SELECT t.works, t.fixes, t.suggestion FROM takes t JOIN seats s ON s.id = t.seat_id WHERE s.product_id = ? AND t.seat_id <> ? AND LENGTH(t.fixes) > 0',
    [p.id, seat.id],
  );
  const peerHit = peers.some((o) => similarity(mine, `${o.works} ${o.fixes} ${o.suggestion}`) >= SIMILAR_THRESHOLD);
  out.push({ kind: 'similar_in_table', label: 'Findings differ from the other reviewers at this table', flagged: peerHit, detail: peerHit ? 'The wording overlaps heavily with another reviewer at this table.' : 'No heavy overlap with the other reviewers here.' });
  const host = (() => {
    try {
      return new URL(p.url).hostname.replace(/^www\./, '').split('.')[0];
    } catch {
      return '';
    }
  })();
  const names = new Set([...words(p.name), ...words(host)]);
  const body = new Set(words(`${take.works} ${take.fixes} ${take.suggestion} ${take.observations}`));
  const related = names.size === 0 || [...names].some((n) => body.has(n)) || (body.size > 0 && [...words(p.description)].filter((w) => body.has(w)).length >= 3);
  out.push({ kind: 'unrelated_to_product', label: 'Findings refer to this product', flagged: !related, detail: related ? 'The take refers to the product or its description.' : 'The take never mentions the product name or its described features.' });

  for (const c of out) {
    await logEvent(db, seat.id, `check:${c.kind}`, `${c.flagged ? 'signal' : 'pass'}: ${c.detail}`, null, now);
    if (c.flagged) {
      await db.run(
        "INSERT INTO integrity_signals (id, seat_id, kind, detail, status, created_at) VALUES (?, ?, ?, ?, 'open', ?) ON CONFLICT (seat_id, kind) DO NOTHING",
        [randomId(), seat.id, c.kind, c.detail, nowIso(now)],
      );
    }
  }
  return out;
}

// ---------- follow-up questions ----------

export interface FollowupRow {
  id: string;
  seat_id: string;
  question: string;
  source: 'system' | 'creator';
  answer: string | null;
  asked_at: string;
  answered_at: string | null;
}

function firstFix(fixes: string): string {
  const line = fixes
    .split('\n')
    .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .find(Boolean);
  return (line ?? '').slice(0, 160);
}

export function wantsFollowup(seatId: string): boolean {
  return parseInt(sha256(seatId).slice(0, 8), 16) % FOLLOWUP_ONE_IN === 0;
}

/** Queues a question about the reviewer's own first finding. Grounded in the submission, never generic. */
export async function queueFollowup(db: Db, seat: SeatRow, fixes: string, now: Date): Promise<boolean> {
  const f = firstFix(fixes);
  if (!f || !wantsFollowup(seat.id)) return false;
  const q = `You wrote: “${f}”. What did you expect to happen at that point, and which of your notes or evidence supports it?`;
  const n = await db.run('INSERT INTO followups (id, seat_id, question, source, asked_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (seat_id) DO NOTHING', [randomId(), seat.id, q, 'system', nowIso(now)]);
  if (n && seat.judge_id) {
    await logEvent(db, seat.id, 'followup_asked', 'Automatic question about the first finding', null, now);
    await notify(seat.judge_id, 'You have a short question about your take.', `/seat/${seat.id}`, db);
  }
  return n > 0;
}

export async function askFollowup(ownerId: string, seatId: string, question: string, now = new Date()): Promise<{ ok: true } | { ok: false; error: string }> {
  const q = question.trim();
  if (q.length < 15 || q.length > 300) return { ok: false, error: 'Ask one specific question about their submission (15–300 characters).' };
  return (await getDb()).tx(async (db) => {
    const seat = await db.get<SeatRow>('SELECT * FROM seats WHERE id = ?', [seatId]);
    const p = seat ? await db.get<ProductRow>('SELECT * FROM products WHERE id = ?', [seat.product_id]) : undefined;
    if (!seat || !p || p.owner_id !== ownerId) return { ok: false as const, error: 'Not found.' };
    if (seat.status !== 'submitted' || !seat.judge_id) return { ok: false as const, error: 'You can ask a follow-up while a take is waiting for your decision.' };
    const n = await db.run('INSERT INTO followups (id, seat_id, question, source, asked_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (seat_id) DO NOTHING', [randomId(), seatId, q, 'creator', nowIso(now)]);
    if (!n) return { ok: false as const, error: 'A follow-up question is already open on this take.' };
    await logEvent(db, seatId, 'followup_asked', 'Question from the creator', ownerId, now);
    await notify(seat.judge_id, `${p.name} has a question about your take.`, `/seat/${seatId}`, db);
    return { ok: true as const };
  });
}

export async function answerFollowup(judgeId: string, seatId: string, answer: string, now = new Date()): Promise<{ ok: true } | { ok: false; error: string }> {
  const a = answer.trim();
  if (a.length < 20 || a.length > 1500) return { ok: false, error: 'Answer in your own words (20–1500 characters).' };
  return (await getDb()).tx(async (db) => {
    const seat = await db.get<SeatRow>('SELECT * FROM seats WHERE id = ?', [seatId]);
    if (!seat || seat.judge_id !== judgeId) return { ok: false as const, error: 'Not found.' };
    const p = await db.get<ProductRow>('SELECT * FROM products WHERE id = ?', [seat.product_id]);
    const n = await db.run('UPDATE followups SET answer = ?, answered_at = ? WHERE seat_id = ? AND answer IS NULL', [a.slice(0, 1500), nowIso(now), seatId]);
    if (!n) return { ok: false as const, error: 'There is no open question on this take.' };
    await logEvent(db, seatId, 'followup_answered', 'Reviewer answered in their own words', judgeId, now);
    if (p) await notify(p.owner_id, `The reviewer answered your question about ${p.name}.`, `/p/${p.slug}#seat-${seat.position}`, db);
    return { ok: true as const };
  });
}

export async function followupsForProduct(productId: string): Promise<Map<string, FollowupRow>> {
  const db = await getDb();
  const rows = await db.all<FollowupRow>('SELECT f.* FROM followups f JOIN seats s ON s.id = f.seat_id WHERE s.product_id = ?', [productId]);
  return new Map(rows.map((r) => [r.seat_id, r]));
}

export async function getFollowup(seatId: string): Promise<FollowupRow | null> {
  const db = await getDb();
  return (await db.get<FollowupRow>('SELECT * FROM followups WHERE seat_id = ?', [seatId])) ?? null;
}

// ---------- quality rubric (separate from contribution) ----------

export interface Ratings {
  relevance: number | null;
  specific: number | null;
  actionable: number | null;
  evidence: number | null;
}

export function parseRating(v: unknown): number | null | undefined {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : undefined;
}

/** The creator rates the work against the published criteria. It never asks whether they agreed with the opinion. */
export async function saveRatings(db: Db, seatId: string, r: Ratings): Promise<void> {
  await db.run('UPDATE takes SET q_relevance = ?, q_specific = ?, q_actionable = ?, q_evidence = ? WHERE seat_id = ?', [r.relevance, r.specific, r.actionable, r.evidence, seatId]);
}

// ---------- the contribution checks shown on the receipt ----------

export type CheckState = 'met' | 'unmet' | 'pending' | 'n/a';
export interface ContributionCheck {
  key: string;
  label: string;
  state: CheckState;
  detail: string;
}

export interface SignalRow {
  id: string;
  seat_id: string;
  kind: string;
  detail: string;
  status: 'open' | 'dismissed' | 'confirmed';
  review_note: string;
  created_at: string;
  reviewed_at: string | null;
}

type CheckTake = Pick<TakeRow, 'observations' | 'evidence_url' | 'ai_use' | 'ai_note'>;

export function contributionChecks(seat: Pick<SeatRow, 'mode' | 'evidence_req' | 'terms_accepted_at' | 'submitted_at'>, take: CheckTake | null, followup: FollowupRow | null, signals: Pick<SignalRow, 'status'>[]): ContributionCheck[] {
  const submitted = Boolean(seat.submitted_at && take);
  const checks: ContributionCheck[] = [];
  checks.push({ key: 'terms', label: 'Accepted the seat terms before starting', state: seat.terms_accepted_at ? 'met' : 'unmet', detail: seat.terms_accepted_at ? `Accepted ${seat.terms_accepted_at.slice(0, 16).replace('T', ' ')} UTC` : 'No acceptance on record.' });

  if (seat.mode === 'collab') {
    checks.push({ key: 'observations', label: 'Observations recorded before the assessment', state: 'n/a', detail: 'Not required in collaboration mode.' });
  } else {
    const ok = Boolean(take && take.observations.trim().length >= MIN_OBSERVATIONS);
    checks.push({ key: 'observations', label: 'Observations recorded before the assessment', state: ok ? 'met' : submitted ? 'unmet' : 'pending', detail: ok ? 'First observations written separately from the findings.' : 'Not yet.' });
  }

  if (seat.evidence_req === 'none') {
    checks.push({ key: 'evidence', label: 'Evidence', state: 'n/a', detail: 'This seat needs structured answers only.' });
  } else {
    const link = Boolean(take?.evidence_url);
    const steps = Boolean(take && take.observations.trim().length >= MIN_STEPS);
    const ok = (seat.evidence_req === 'link' && link) || (seat.evidence_req === 'steps' && steps) || (seat.evidence_req === 'both' && link && steps);
    checks.push({ key: 'evidence', label: `Required evidence: ${EVIDENCE[seat.evidence_req].name.toLowerCase()}`, state: ok ? 'met' : submitted ? 'unmet' : 'pending', detail: ok ? 'Supplied.' : 'Not yet supplied.' });
  }

  const aiOk = take
    ? seat.mode === 'human_only'
      ? take.ai_use === 'none'
      : seat.mode === 'human_led'
        ? take.ai_use !== 'collab'
        : take.ai_use === 'collab' && take.ai_note.trim().length >= 20
    : false;
  checks.push({ key: 'ai', label: 'AI use declared and within the seat’s mode', state: aiOk ? 'met' : submitted ? 'unmet' : 'pending', detail: take ? `Declared: ${take.ai_use === 'none' ? 'no AI' : take.ai_use === 'editing' ? 'AI for editing only' : 'human and AI collaboration'}.` : 'Declared on submission.' });

  if (!followup) checks.push({ key: 'followup', label: 'Explained a finding when asked', state: 'n/a', detail: 'No follow-up question was asked on this submission.' });
  else checks.push({ key: 'followup', label: 'Explained a finding when asked', state: followup.answered_at ? 'met' : 'pending', detail: followup.answered_at ? 'Answered in their own words.' : 'Question sent, waiting for the answer.' });

  const confirmed = signals.filter((s) => s.status === 'confirmed').length;
  const open = signals.filter((s) => s.status === 'open').length;
  checks.push({
    key: 'integrity',
    label: 'No confirmed integrity violation',
    state: confirmed ? 'unmet' : submitted ? 'met' : 'pending',
    detail: confirmed ? 'A moderator confirmed a violation.' : open ? `${open} automated signal${open === 1 ? ' is' : 's are'} waiting for a moderator. A signal is not a finding.` : submitted ? 'Nothing flagged, or every signal was dismissed.' : 'Checked on submission.',
  });
  return checks;
}

export function checkSummary(checks: ContributionCheck[]): { met: number; total: number } {
  const applicable = checks.filter((c) => c.state !== 'n/a');
  return { met: applicable.filter((c) => c.state === 'met').length, total: applicable.length };
}

// ---------- receipt ----------

export interface EventRow {
  id: string;
  kind: string;
  detail: string;
  actor_id: string | null;
  created_at: string;
}

export interface Receipt {
  seat: SeatRow;
  product: ProductRow;
  judge: { id: string; name: string; handle: string } | null;
  take: TakeRow | null;
  terms: ParsedTerms | null;
  events: EventRow[];
  followup: FollowupRow | null;
  signals: SignalRow[];
  checks: ContributionCheck[];
  revisions: number;
  payment: { label: string; detail: string };
  dispute: { status: string; resolution_note: string } | null;
}

export const EVENT_LABELS: Record<string, string> = {
  claimed: 'Took the seat',
  terms_accepted: 'Accepted the terms',
  draft_saved: 'Saved a draft',
  submitted: 'Submitted the take',
  followup_asked: 'Follow-up question sent',
  followup_answered: 'Follow-up answered',
  approved: 'Approved',
  revision_requested: 'Revision requested',
  rejected: 'Rejected',
  appealed: 'Appealed',
  dispute_resolved: 'Appeal decided',
  signal_dismissed: 'Moderator dismissed a signal',
  signal_confirmed: 'Moderator confirmed a violation',
};

export async function receiptFor(seatId: string): Promise<Receipt | null> {
  const db = await getDb();
  const seat = await db.get<SeatRow>('SELECT * FROM seats WHERE id = ?', [seatId]);
  if (!seat) return null;
  const product = await db.get<ProductRow>('SELECT * FROM products WHERE id = ?', [seat.product_id]);
  if (!product) return null;
  const judge = seat.judge_id ? await db.get<{ id: string; name: string; handle: string }>('SELECT id, name, handle FROM users WHERE id = ?', [seat.judge_id]) : undefined;
  const take = (await db.get<TakeRow>('SELECT * FROM takes WHERE seat_id = ?', [seatId])) ?? null;
  const events = await db.all<EventRow>('SELECT id, kind, detail, actor_id, created_at FROM contribution_events WHERE seat_id = ? ORDER BY created_at, id', [seatId]);
  const followup = await getFollowup(seatId);
  const signals = await db.all<SignalRow>('SELECT id, seat_id, kind, detail, status, review_note, created_at, reviewed_at FROM integrity_signals WHERE seat_id = ? ORDER BY created_at', [seatId]);
  const dispute = (await db.get<{ status: string; resolution_note: string }>('SELECT status, resolution_note FROM disputes WHERE seat_id = ?', [seatId])) ?? null;
  const credited = await db.get<{ created_at: string }>("SELECT created_at FROM ledger_entries WHERE seat_id = ? AND kind = 'reward'", [seatId]);
  const checks = contributionChecks(seat, take, followup, signals);
  const revisions = events.filter((e) => e.kind === 'revision_requested').length;
  let payment: Receipt['payment'];
  if (!seat.reward_cents) payment = { label: 'No reward', detail: 'This was a free seat.' };
  else if (credited) payment = { label: 'Payable', detail: `$${(seat.reward_cents / 100).toFixed(2)} USD credited to the reviewer’s payable balance on ${credited.created_at.slice(0, 10)}. Payouts are recorded separately on the earnings page.` };
  else if (!product.funded_at) payment = { label: 'Awaiting funding', detail: 'The table has not been funded, so no reward is held for this seat yet.' };
  else if (seat.status === 'approved') payment = { label: 'Payable', detail: 'Approved. The reward is on the reviewer’s balance.' };
  else if (seat.status === 'rejected') payment = { label: 'Not payable', detail: 'Rejected. The reviewer can appeal to an administrator.' };
  else payment = { label: 'Pending approval', detail: `$${(seat.reward_cents / 100).toFixed(2)} USD is reserved and is released when the take is approved.` };
  return { seat, product, judge: judge ?? null, take, terms: parseTerms(seat.terms_snapshot), events, followup, signals, checks, revisions, payment, dispute };
}

// ---------- moderation of signals ----------

export interface SignalListRow extends SignalRow {
  product_name: string;
  product_slug: string;
  role: string;
  judge_name: string | null;
}

export async function listSignals(status: 'open' | 'dismissed' | 'confirmed' = 'open', limit = 100): Promise<SignalListRow[]> {
  const db = await getDb();
  return db.all<SignalListRow>(
    `SELECT g.id, g.seat_id, g.kind, g.detail, g.status, g.review_note, g.created_at, g.reviewed_at, p.name AS product_name, p.slug AS product_slug, s.role, u.name AS judge_name
     FROM integrity_signals g JOIN seats s ON s.id = g.seat_id JOIN products p ON p.id = s.product_id LEFT JOIN users u ON u.id = s.judge_id
     WHERE g.status = ? ORDER BY g.created_at DESC LIMIT ?`,
    [status, limit],
  );
}

export async function reviewSignal(adminId: string, signalId: string, outcome: 'dismiss' | 'confirm', note: string, now = new Date()): Promise<{ ok: true } | { ok: false; error: string }> {
  const n = note.trim();
  if (n.length < 10) return { ok: false, error: 'Record the reason for your decision (10+ characters).' };
  return (await getDb()).tx(async (db) => {
    const g = await db.get<{ id: string; seat_id: string; status: string; kind: string }>('SELECT id, seat_id, status, kind FROM integrity_signals WHERE id = ?', [signalId]);
    if (!g || g.status !== 'open') return { ok: false as const, error: 'This signal is not open.' };
    const status = outcome === 'confirm' ? 'confirmed' : 'dismissed';
    await db.run('UPDATE integrity_signals SET status = ?, reviewed_by = ?, review_note = ?, reviewed_at = ? WHERE id = ?', [status, adminId, n.slice(0, 500), nowIso(now), signalId]);
    await logEvent(db, g.seat_id, outcome === 'confirm' ? 'signal_confirmed' : 'signal_dismissed', `${g.kind}: ${n}`.slice(0, 300), adminId, now);
    await audit('signal.reviewed', adminId, { signalId, seatId: g.seat_id, outcome, kind: g.kind }, db);
    return { ok: true as const };
  });
}

// ---------- profile statistics ----------

export interface ContributionStats {
  submitted: number;
  confirmedViolations: number;
  rated: number;
  avg: { relevance: number | null; specific: number | null; actionable: number | null; evidence: number | null };
}

export async function contributionStats(userId: string): Promise<ContributionStats> {
  const db = await getDb();
  const sub = await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM seats WHERE judge_id = ? AND status IN ('submitted','revision','approved','rejected')", [userId]);
  const bad = await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM integrity_signals g JOIN seats s ON s.id = g.seat_id WHERE s.judge_id = ? AND g.status = 'confirmed'", [userId]);
  const q = await db.get<{ n: number; a: number | null; b: number | null; c: number | null; d: number | null }>(
    'SELECT COUNT(q_relevance) AS n, AVG(q_relevance) AS a, AVG(q_specific) AS b, AVG(q_actionable) AS c, AVG(q_evidence) AS d FROM takes WHERE judge_id = ?',
    [userId],
  );
  const num = (v: number | null | undefined) => (v === null || v === undefined ? null : Math.round(Number(v) * 10) / 10);
  return { submitted: Number(sub?.n ?? 0), confirmedViolations: Number(bad?.n ?? 0), rated: Number(q?.n ?? 0), avg: { relevance: num(q?.a), specific: num(q?.b), actionable: num(q?.c), evidence: num(q?.d) } };
}
