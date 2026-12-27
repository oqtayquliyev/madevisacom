// Autopilot: decides what the platform should do on its own right now. Pure and deterministic, no I/O, so it is
// tested like the rest of src/lib. The cron route loads a snapshot, calls planActions(), and executes each action
// once, guarded by autopilot_runs.key (the same idempotency pattern as ledger_entries UNIQUE(seat_id, kind)).
//
// Also here: Opportunity Inbox matching, the Credibility currency, the Consensus Engine and the founder's
// daily Marketplace Pulse. See the playbook files 05, 07 and 08.

const HOUR = 3600_000;
const DAY = 24 * HOUR;

// ---------- Tunables (move to admin settings later) ----------

export const AUTOPILOT = {
  /** Remind the holder this long before their hold expires. */
  remindBeforeExpiryMs: 12 * HOUR,
  /** Offer an open seat to the next batch of matched reviewers after this long without a claim. */
  offerBatchEveryMs: 2 * HOUR,
  offerBatchSize: 3,
  maxOfferBatches: 5,
  /** Suggest a price raise (only if the creator pre-authorized it) after this long open. */
  raisePriceAfterMs: 12 * HOUR,
  raisePricePercent: 10,
  maxRaisePercent: 30,
  /** Approve a take quietly when it passed the checks and agrees with another seat. */
  silentApproveAfterMs: 48 * HOUR,
  /** Nudge the creator about undecided takes after this long. */
  nudgeCreatorAfterMs: 24 * HOUR,
  /** Ask whether accepted fixes shipped, then whether the metric moved. */
  askShippedAfterMs: 7 * DAY,
  askOutcomeAfterMs: 30 * DAY,
  /** Escalate a stuck table (nothing has happened) to the exception queue. */
  stuckAfterMs: 72 * HOUR,
} as const;

// ---------- Snapshot (what the cron route loads) ----------

export interface SeatSnap {
  id: string;
  productId: string;
  role: string;
  status: 'open' | 'taken' | 'submitted' | 'approved' | 'revision' | 'rejected';
  priceCents: number;
  openedAt: string;
  /** Set while taken. */
  holdExpiresAt?: string | null;
  submittedAt?: string | null;
  /** Offer batches already sent for this seat. */
  offerBatches: number;
  /** The take passed every contribution check (protocol.ts) with no open integrity signal. */
  checksClean?: boolean;
  /** At least one other seat independently flagged one of this take's issue codes. */
  agreesWithAnotherSeat?: boolean;
}

export interface TableSnap {
  id: string;
  ownerId: string;
  status: 'open' | 'closed';
  lastActivityAt: string;
  /** Creator allowed the autopilot to raise unfilled seat prices, up to maxRaisePercent. */
  autoRaise: boolean;
  raisedPercent: number;
  seats: SeatSnap[];
}

export interface FixSnap {
  id: string;
  productId: string;
  acceptedAt: string;
  shippedAt?: string | null;
  hasOutcome: boolean;
}

export interface Snapshot {
  tables: TableSnap[];
  fixes: FixSnap[];
}

export type ActionKind =
  | 'remind_claimer'
  | 'release_hold'
  | 'offer_next_batch'
  | 'raise_price'
  | 'silent_approve'
  | 'nudge_creator'
  | 'ask_shipped'
  | 'ask_outcome'
  | 'escalate';

export interface Action {
  kind: ActionKind;
  /** Idempotency key: running the same tick twice produces the same keys, so each action executes once. */
  key: string;
  productId: string;
  seatId?: string;
  fixId?: string;
  /** Extra data for the executor (e.g. the new batch number or the percent to raise). */
  data?: Record<string, number | string>;
}

const t = (iso: string | null | undefined): number => (iso ? Date.parse(iso) : NaN);

/** Everything the platform should do by itself at `now`. Deterministic: same snapshot and time, same actions. */
export function planActions(s: Snapshot, now: Date): Action[] {
  const n = now.getTime();
  const out: Action[] = [];

  for (const table of s.tables) {
    if (table.status !== 'open') continue;
    const undecided: SeatSnap[] = [];

    for (const seat of table.seats) {
      const base = { productId: table.id, seatId: seat.id };

      if (seat.status === 'taken' && seat.holdExpiresAt) {
        const exp = t(seat.holdExpiresAt);
        if (n >= exp) out.push({ ...base, kind: 'release_hold', key: `release:${seat.id}:${seat.holdExpiresAt}` });
        else if (exp - n <= AUTOPILOT.remindBeforeExpiryMs) out.push({ ...base, kind: 'remind_claimer', key: `remind:${seat.id}:${seat.holdExpiresAt}` });
      }

      if (seat.status === 'open') {
        const openFor = n - t(seat.openedAt);
        const due = Math.min(AUTOPILOT.maxOfferBatches, Math.floor(openFor / AUTOPILOT.offerBatchEveryMs) + 1);
        if (due > seat.offerBatches) {
          out.push({ ...base, kind: 'offer_next_batch', key: `offer:${seat.id}:${due}`, data: { batch: due, size: AUTOPILOT.offerBatchSize } });
        }
      }

      if (seat.status === 'submitted' && seat.submittedAt) {
        const waited = n - t(seat.submittedAt);
        if (seat.checksClean && seat.agreesWithAnotherSeat && waited >= AUTOPILOT.silentApproveAfterMs) {
          out.push({ ...base, kind: 'silent_approve', key: `silent:${seat.id}:${seat.submittedAt}` });
        } else {
          undecided.push(seat);
        }
      }
    }

    // One price raise per tick per table, for seats open longer than the threshold, within the creator's cap.
    const stale = table.seats.filter((x) => x.status === 'open' && n - t(x.openedAt) >= AUTOPILOT.raisePriceAfterMs);
    if (table.autoRaise && stale.length && table.raisedPercent + AUTOPILOT.raisePricePercent <= AUTOPILOT.maxRaisePercent) {
      const step = table.raisedPercent + AUTOPILOT.raisePricePercent;
      out.push({ kind: 'raise_price', key: `raise:${table.id}:${step}`, productId: table.id, data: { toPercent: step, seats: stale.length } });
    }

    // One nudge per creator per day, about the oldest undecided take.
    const oldest = undecided.sort((a, b) => t(a.submittedAt) - t(b.submittedAt))[0];
    if (oldest && n - t(oldest.submittedAt) >= AUTOPILOT.nudgeCreatorAfterMs) {
      const day = now.toISOString().slice(0, 10);
      out.push({ kind: 'nudge_creator', key: `nudge:${table.id}:${day}`, productId: table.id, seatId: oldest.id, data: { waiting: undecided.length } });
    }

    if (n - t(table.lastActivityAt) >= AUTOPILOT.stuckAfterMs) {
      const day = now.toISOString().slice(0, 10);
      out.push({ kind: 'escalate', key: `stuck:${table.id}:${day}`, productId: table.id, data: { reason: 'no activity for 72h' } });
    }
  }

  for (const fix of s.fixes) {
    if (!fix.shippedAt && n - t(fix.acceptedAt) >= AUTOPILOT.askShippedAfterMs) {
      out.push({ kind: 'ask_shipped', key: `shipped?:${fix.id}`, productId: fix.productId, fixId: fix.id });
    }
    if (fix.shippedAt && !fix.hasOutcome && n - t(fix.shippedAt) >= AUTOPILOT.askOutcomeAfterMs) {
      out.push({ kind: 'ask_outcome', key: `outcome?:${fix.id}`, productId: fix.productId, fixId: fix.id });
    }
  }

  return out;
}

// ---------- Opportunity Inbox matching ----------

export interface ReviewerProfile {
  id: string;
  /** Credibility per role (see credibilityGain). */
  credibility: Record<string, number>;
  /** Approved-take share in this product category, 0-1, or null when unknown. */
  categoryApproval: Record<string, number>;
  /** Lowest seat price this reviewer accepts. */
  floorCents: number;
  /** UTC offset in hours, used to prefer people who are awake. */
  utcOffset: number;
  /** Seats currently held; the trust ladder's maxHolds still applies at claim time. */
  holds: number;
  maxHolds: number;
  /** Tables of this creator this reviewer already sat at (variety and collusion guard). */
  priorTablesWithOwner: number;
}

export interface SeatForMatch {
  role: string;
  category: string;
  priceCents: number;
}

/** 0-100. Returns 0 for anyone ineligible (price below their floor, no free hold slot). */
export function matchScore(r: ReviewerProfile, seat: SeatForMatch, now: Date): number {
  if (seat.priceCents < r.floorCents) return 0;
  if (r.holds >= r.maxHolds) return 0;
  const cred = r.credibility[seat.role] ?? 0;
  const roleFit = Math.min(1, cred / 25); // saturates at Lamplighter
  const cat = r.categoryApproval[seat.category];
  const catFit = cat === undefined ? 0.5 : cat;
  const localHour = (((now.getUTCHours() + r.utcOffset) % 24) + 24) % 24;
  const awake = localHour >= 8 && localHour < 23 ? 1 : 0.3;
  const novelty = r.priorTablesWithOwner === 0 ? 1 : r.priorTablesWithOwner === 1 ? 0.7 : 0.3;
  const headroom = 1 - r.holds / Math.max(1, r.maxHolds) / 2;
  const score = 100 * (0.4 * roleFit + 0.25 * catFit + 0.15 * awake + 0.1 * novelty + 0.1 * headroom);
  return Math.round(score);
}

/** The next batch to offer: best scores first, skipping people already offered. Ties broken by id for determinism. */
export function pickBatch(candidates: ReviewerProfile[], seat: SeatForMatch, alreadyOffered: ReadonlySet<string>, size: number, now: Date) {
  return candidates
    .filter((c) => !alreadyOffered.has(c.id))
    .map((c) => ({ id: c.id, score: matchScore(c, seat, now) }))
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
    .slice(0, size);
}

// ---------- Credibility (the spendable reputation, playbook 05) ----------

export const CREDIBILITY_LEVELS = [
  { min: 0, name: 'Larva' },
  { min: 3, name: 'Moth' },
  { min: 10, name: 'Night flyer' },
  { min: 25, name: 'Lamplighter' },
  { min: 60, name: 'Luna moth' },
] as const;

export const HALF_LIFE_DAYS = 180;

/**
 * Points for one approved take.
 * agreement: share of this take's issue codes that another independent seat also flagged (0-1).
 * outcome: confirmed relative lift of the shipped fix (e.g. 0.18 for +18%), null when not measured yet.
 * source: how the outcome was confirmed; creator reports are capped lower than re-tests or analytics.
 */
export function credibilityGain(agreement: number, outcome: number | null, source: 'creator' | 'retest' | 'analytics' = 'creator'): number {
  const a = clamp(agreement, 0, 1);
  const agreementFactor = 0.6 + 0.8 * a; // 0.6 - 1.4
  let outcomeFactor = 1;
  if (outcome !== null && outcome > 0) {
    const cap = source === 'creator' ? 1.5 : 2.0;
    outcomeFactor = Math.min(cap, 1 + outcome * 2.5); // +20% lift -> 1.5
  }
  return round2(agreementFactor * outcomeFactor);
}

/** Sum of events with exponential decay (half-life 180 days), so power reflects recent skill. */
export function credibilityAt(events: { points: number; at: string }[], now: Date): number {
  const n = now.getTime();
  let total = 0;
  for (const e of events) {
    const ageDays = Math.max(0, (n - Date.parse(e.at)) / DAY);
    total += e.points * Math.pow(0.5, ageDays / HALF_LIFE_DAYS);
  }
  return round2(total);
}

export function credibilityLevel(points: number): string {
  let name: string = CREDIBILITY_LEVELS[0].name;
  for (const l of CREDIBILITY_LEVELS) if (points >= l.min) name = l.name;
  return name;
}

// ---------- Consensus Engine (playbook 07, F1) ----------

export interface Finding {
  seatId: string;
  code: string;
  text: string;
  /** 1 opinion, 2 observed, 3 replicated, 4 verified. */
  evidenceLevel: 1 | 2 | 3 | 4;
  effort: 'S' | 'M' | 'L';
  /** The seat holder's credibility in their role; 0 for newcomers. */
  credibility: number;
}

export interface RankedIssue {
  code: string;
  seats: number;
  priority: number;
  evidenceLevel: number;
  effort: 'S' | 'M' | 'L';
  examples: string[];
}

const EFFORT_COST = { S: 1, M: 2, L: 4 } as const;

/**
 * Groups findings by issue code across independent seats and ranks them.
 * priority = consensus (credibility-weighted seat count) x impact prior x evidence / effort.
 * Two seats naming the same code is evidence level 3 (replicated) even if each alone was lower.
 */
export function consensus(findings: Finding[], impactPrior: Record<string, number> = {}): RankedIssue[] {
  const groups = new Map<string, Finding[]>();
  for (const f of findings) {
    const g = groups.get(f.code) ?? [];
    // one vote per seat per code
    if (!g.some((x) => x.seatId === f.seatId)) g.push(f);
    groups.set(f.code, g);
  }
  const ranked: RankedIssue[] = [];
  for (const [code, g] of groups) {
    const weight = g.reduce((s, f) => s + 1 + Math.min(1, f.credibility / 60), 0); // 1-2 per seat
    const maxLevel = Math.max(...g.map((f) => f.evidenceLevel));
    const level = g.length >= 2 ? Math.max(3, maxLevel) : maxLevel;
    const effort = medianEffort(g.map((f) => f.effort));
    const impact = impactPrior[code] ?? 1;
    const priority = round2((weight * impact * (level / 2)) / EFFORT_COST[effort]);
    ranked.push({ code, seats: g.length, priority, evidenceLevel: level, effort, examples: g.map((f) => f.text).filter(Boolean).slice(0, 3) });
  }
  return ranked.sort((a, b) => b.priority - a.priority || b.seats - a.seats || a.code.localeCompare(b.code));
}

export type Verdict = 'ship' | 'fix' | 'rethink';

/** One decision for the top of the report, from the ranked issues and the seats' 1-10 scores. */
export function verdictFor(issues: RankedIssue[], scores: number[]): { verdict: Verdict; confidence: number } {
  const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 5;
  const spread = scores.length ? Math.max(...scores) - Math.min(...scores) : 10;
  const replicated = issues.filter((i) => i.seats >= 2).length;
  const severeBlocker = issues.some((i) => i.seats >= 3 && i.evidenceLevel >= 3);
  let verdict: Verdict = 'fix';
  if (avg >= 7.5 && !severeBlocker && replicated <= 1) verdict = 'ship';
  else if (avg < 4.5 || (severeBlocker && avg < 6)) verdict = 'rethink';
  // agreement between seats raises confidence; a wide score spread lowers it
  const confidence = clamp(Math.round(55 + replicated * 8 + scores.length * 3 - spread * 4), 30, 95);
  return { verdict, confidence };
}

// ---------- Marketplace Pulse (the founder's daily email) ----------

export interface PulseStats {
  seatsOpened24h: number;
  seatsClaimed24h: number;
  /** Minutes from open to claim for seats claimed in the last 7 days. */
  claimMinutes7d: number[];
  takesSubmitted24h: number;
  takesDecided24h: number;
  disputesOpen: number;
  escalations: number;
  revenueCents7d: number;
  revenueCentsPrev7d: number;
}

export function marketplacePulse(p: PulseStats): { headline: string; flags: string[]; p50ClaimMinutes: number | null } {
  const flags: string[] = [];
  const p50 = median(p.claimMinutes7d);
  const fill = p.seatsOpened24h ? p.seatsClaimed24h / p.seatsOpened24h : null;
  if (p50 !== null && p50 > 24 * 60) flags.push(`Liquidity: median time-to-claim is ${Math.round(p50 / 60)} h (target < 0.5 h).`);
  if (fill !== null && fill < 0.5) flags.push(`Only ${Math.round(fill * 100)}% of seats opened in 24 h were claimed.`);
  if (p.takesSubmitted24h > 0 && p.takesDecided24h / p.takesSubmitted24h < 0.5) flags.push('Creators are falling behind on decisions; check Silent Consent coverage.');
  if (p.disputesOpen > 5) flags.push(`${p.disputesOpen} disputes open.`);
  if (p.escalations > 0) flags.push(`${p.escalations} item(s) in the exception queue.`);
  const growth = p.revenueCentsPrev7d ? (p.revenueCents7d - p.revenueCentsPrev7d) / p.revenueCentsPrev7d : null;
  if (growth !== null && growth < -0.2) flags.push(`Revenue down ${Math.round(-growth * 100)}% week over week.`);
  const headline = flags.length ? `${flags.length} thing(s) need you today` : 'All clear: the marketplace ran itself';
  return { headline, flags, p50ClaimMinutes: p50 };
}

// ---------- helpers ----------

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}
function round2(v: number): number {
  return Math.round(v * 100) / 100;
}
function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
function medianEffort(xs: ('S' | 'M' | 'L')[]): 'S' | 'M' | 'L' {
  const order = ['S', 'M', 'L'] as const;
  const idx = xs.map((x) => order.indexOf(x)).sort((a, b) => a - b);
  return order[idx[Math.floor((idx.length - 1) / 2)]];
}
