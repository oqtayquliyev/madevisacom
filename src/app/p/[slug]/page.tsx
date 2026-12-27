import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getProductBySlug, seatsFor, hasUpvoted, canViewProduct, maskSeats, type SeatView } from '@/lib/tables.ts';
import { takesForProduct, MAX_REVISIONS } from '@/lib/takes.ts';
import { followupsForProduct } from '@/lib/protocol.ts';
import { currentUser, isAdmin } from '@/lib/session.ts';
import { getDb } from '@/lib/db.ts';
import { ROLES, ROLE_ORDER, STAGES, money, seatName } from '@/lib/roles.ts';
import { boardFor, companySlug, isMember, listMilestones } from '@/lib/workspace.ts';
import { TableChat } from '@/components/TableChat.tsx';
import { TaskFlow } from '@/components/TaskFlow.tsx';
import { TrustStrip } from '@/components/TrustStrip.tsx';
import { TeamPayments } from '@/components/TeamPayments.tsx';
import { Portrait } from '@/components/Portrait.tsx';
import { CompanyLogo } from '@/components/CompanyLogo.tsx';
import { CompanyNameForm } from '@/components/CompanyNameForm.tsx';
import { env } from '@/lib/env.ts';
import { getPricing, paymentsReady } from '@/lib/settings.ts';
import { checkoutFor, feesFor } from '@/lib/budget.ts';
import { nextPayment, pendingPayoneerClaim } from '@/lib/payments.ts';
import { clientCard, countryName } from '@/lib/pros.ts';
import { ClientCardView, LinkedInBadge } from '@/components/ProBits.tsx';
import { FundingPanel, SplitEditor, CancelForm } from '@/components/MoneyPanel.tsx';
import { activeInvites } from '@/lib/invites.ts';
import { claimSeatAction, closeTableAction, createInviteAction, revokeInviteAction } from '@/app/actions/tables.ts';
import { ProductTable } from '@/components/TableSpinners.tsx';
import { UpvoteButton } from '@/components/TableRow.tsx';
import { TakeView } from '@/components/TakeView.tsx';
import { AskFollowup, DecisionPanel, PassBottle } from '@/components/DecisionPanel.tsx';
import { ActionForm, SubmitButton } from '@/components/FormKit.tsx';
import { MessageThread, CreatorDisputeForm, ProposalForm, ExtendReviewForm, TipForm, SaveReviewerButton, InviteSavedForm, OwnershipPanel, ReportForm, SkipButton } from '@/components/WorkflowForms.tsx';
import { listMessages } from '@/lib/workflow.ts';
import { creatorRecord, creatorWarning, savedReviewers, logTableView, tableViews } from '@/lib/records.ts';
import { creditBalance } from '@/lib/settlement.ts';
import { proofHost, proofInstructions } from '@/lib/ownership.ts';
import { autoApproveAt } from '@/lib/takes.ts';
import { BADGE_REQUIRED_ABOVE_CENTS } from '@/lib/trust.ts';
import { listTasks, maskTask } from '@/lib/tasks.ts';
import { requestsFor } from '@/lib/requests.ts';
import { TaskBoard } from '@/components/TaskBoard.tsx';
import { BrandPanel, RequestRow, AskSeats } from '@/components/BrandPanel.tsx';
import { CopyField } from '@/components/CopyField.tsx';
import { BriefEditor } from '@/components/BriefEditor.tsx';
import { AddSeatInline } from '@/components/AddSeatInline.tsx';
import { specializationTitles } from '@/lib/humanJobs.ts';
import { Avatar, IconExternal, RewardPill, RoleBadge, SeatStatusPill, Tile, shortDate, timeLeft } from '@/components/ui.tsx';
import { SkillChips } from '@/components/human/SkillChips.tsx';
import { skillChipsFor } from '@/lib/human/store.ts';
import { getProposalHiqByRequests, verifiedTraceForUsers } from '@/lib/trace/store.ts';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  return p && p.status !== 'hidden' ? { title: p.name, description: p.tagline } : { title: 'Table not found' };
}

const STATUS_TEXT = {
  awaiting_funding: { text: 'Awaiting funding', cls: 'pill pill-warn' },
  open: { text: 'Open', cls: 'pill pill-ok' },
  closed: { text: 'Closed', cls: 'pill' },
  hidden: { text: 'Hidden by moderators', cls: 'pill pill-bad' },
} as const;

export default async function ProductPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const p = await getProductBySlug(slug);
  const user = await currentUser();
  const admin = await isAdmin(user);
  if (!p) notFound();
  const isOwner = user?.id === p.owner_id;
  if (p.status === 'hidden' && !isOwner && !admin) notFound();
  // Test-lab tables are only visible to admins and the sandbox accounts at the table.
  if (p.is_test && !admin && !isOwner && !(user && (await (await getDb()).get('SELECT 1 AS x FROM seats WHERE product_id = ? AND judge_id = ?', [p.id, user.id])))) notFound();
  // Private tables look like they do not exist to anyone who was not invited or seated.
  if (!(await canViewProduct(p, user, admin))) notFound();

  const db = await getDb();
  const owner = (await db.get<{ name: string; handle: string }>('SELECT name, handle FROM users WHERE id = ?', [p.owner_id]))!;
  const rawSeats = (await seatsFor([p.id])).get(p.id) ?? [];
  const seats = maskSeats(rawSeats, p, user?.id ?? null, admin, (r) => ROLES[r].name);
  const invites = isOwner ? await activeInvites(p.id) : new Map<string, string>();
  const takes = isOwner || admin ? await takesForProduct(p.id) : new Map();
  const followups = isOwner || admin ? await followupsForProduct(p.id) : new Map();
  const upvoted = await hasUpvoted(p.id, user?.id ?? null);
  const mySeat = user ? seats.find((s) => s.judge_id === user.id) : undefined;
  const funded = Boolean(p.funded_at);
  const back = `/p/${p.slug}`;
  const deadlinePassed = p.deadline_at <= new Date().toISOString();
  const top = seats.some((s) => s.is_top);
  const record = await creatorRecord(p.owner_id);
  const warning = creatorWarning(record);
  const credit = isOwner ? await creditBalance(user!.id) : 0;
  const saved = isOwner ? await savedReviewers(user!.id) : [];
  const savedIds = new Set(saved.map((r) => r.id));
  const host = proofHost(p.url);
  const hasBreaker = seats.some((s) => s.role === 'breaker');
  const proofRow = isOwner && hasBreaker && host ? await db.get<{ token: string; verified_at: string | null }>('SELECT token, verified_at FROM domain_proofs WHERE user_id = ? AND host = ?', [user!.id, host]) : undefined;
  const proof = isOwner && hasBreaker && host ? { token: proofRow?.token ?? '', host, ...proofInstructions({ host, token: proofRow?.token ?? '' }), verified: Boolean(proofRow?.verified_at) } : null;
  const disputes = isOwner ? new Map((await db.all<{ id: string; seat_id: string; status: string; stage: string; settle_until: string | null; reason: string; creator_reply: string; proposal: string; proposal_percent: number; proposal_until: string | null; owner_accepts: number | null }>(
    `SELECT d.id, d.seat_id, d.status, d.stage, d.settle_until, d.reason, d.creator_reply, d.proposal, d.proposal_percent, d.proposal_until, d.owner_accepts FROM disputes d JOIN seats s ON s.id = d.seat_id WHERE s.product_id = ? AND d.status = 'open'`, [p.id])).map((d) => [d.seat_id, d])) : new Map();
  const threads = new Map<string, Awaited<ReturnType<typeof listMessages>>>();
  if (isOwner) for (const s of seats) if (s.judge_id) threads.set(s.id, await listMessages(s.id, user!.id));
  if (!isOwner && user && mySeat) threads.set(mySeat.id, await listMessages(mySeat.id, user.id));
  // Private tables keep a log of who opened them, shown to the client.
  if (p.visibility === 'private' && user && !isOwner && !admin) await logTableView(p.id, user.id);
  const views = isOwner && p.visibility === 'private' ? await tableViews(p.id, 20) : [];
  const sequential = p.work_order === 'sequential';
  const day = (iso: string | null) => (iso ? iso.slice(0, 10) : '');

  const blocked = !user
    ? { text: 'Sign in to take a seat.', href: `/login?next=${encodeURIComponent(back)}`, cta: 'Sign in' }
    : isOwner
      ? { text: 'This is your table. Share the link so reviewers find it.' }
      : p.status === 'awaiting_funding'
        ? { text: 'Seats open once the client funds the rewards.' }
        : p.status !== 'open' || deadlinePassed
          ? { text: 'This table is closed to new reviewers.' }
          : mySeat
            ? { text: 'You already sit at this table.', href: `/seat/${mySeat.id}`, cta: 'Open your seat' }
            : null;

  const board = await boardFor(p.id, { hideNames: Boolean(p.anonymous) && !isOwner && !admin });
  const member = await isMember(p.id, user?.id ?? null, admin);
  const working = new Set(board?.workingIds ?? []);
  const STATUS_LABEL: Record<string, string> = { open: 'Open', taken: 'On it', revision: 'Revising', submitted: 'Delivered, waiting for review', approved: 'Approved', rejected: 'Rejected' };
  const proFeePct = feesFor(p.reward_pool_cents, (await getPricing()).feeTiers).proPct;
  const tableSeats = seats.map((s) => ({
    id: s.id,
    role: s.role,
    name: seatName(s),
    working: working.has(s.id),
    open: s.status === 'open',
    judgeName: s.judge_name,
    rewardCents: s.reward_cents,
    mine: Boolean(user && s.judge_id === user.id),
    top: Boolean(s.is_top),
    terms: { mode: s.mode, evidence: s.evidence_req, criteria: s.criteria, deadline: p.deadline_at, proFee: proFeePct },
  }));

  const mySeatId = mySeat?.id ?? null;
  const tasks = (await listTasks(p.id)).map((t) => {
    const m = maskTask(t, isOwner || admin || (t.seat_id !== null && t.seat_id === mySeatId));
    return { id: m.id, title: m.title, details: m.details, due: m.due_at, cents: m.reward_cents, status: m.status, seatId: m.seat_id };
  });
  const boardSeats = seats.map((s) => ({ id: s.id, role: s.role, who: s.judge_name, name: seatName(s) }));
  const company = (p.company_name ?? '').trim();
  const reqs = await requestsFor(p.id, user?.id ?? null, admin);
  const seatReqState = new Map((reqs?.mine ?? []).filter((r) => r.status === 'pending' || r.status === 'approved').map((r) => [r.seatId, r.status]));
  const pendingReqIds = isOwner && reqs?.pending.length ? reqs.pending.map((r) => r.id) : [];
  const proposalHiqMap = pendingReqIds.length ? await getProposalHiqByRequests(db, pendingReqIds) : new Map();
  const pendingReqUsers = pendingReqIds.length
    ? await db.all<{ id: string; user_id: string }>(
        `SELECT id, user_id FROM seat_requests WHERE id IN (${pendingReqIds.map(() => '?').join(',')})`,
        pendingReqIds,
      )
    : [];
  const reqUserById = new Map(pendingReqUsers.map((r) => [r.id, r.user_id]));
  const applicantTraceMap = pendingReqUsers.length
    ? await verifiedTraceForUsers(db, Array.from(new Set(pendingReqUsers.map((r) => r.user_id))))
    : new Map();
  const toDecide = seats.filter((s) => s.status === 'submitted').length;
  const stage = STAGES.find((s) => s.key === p.stage)?.label ?? p.stage;
  const e = env();
  const rules = await getPricing(e);
  const next = nextPayment(p);
  const judgeIds = seats.map((s) => s.judge_id).filter((x): x is string => Boolean(x));
  const judgeInfo = new Map(
    judgeIds.length
      ? (await db.all<{ id: string; linkedin_url: string; headline: string; country: string | null }>(`SELECT id, linkedin_url, headline, country FROM users WHERE id IN (${judgeIds.map(() => '?').join(',')})`, judgeIds)).map((r) => [r.id, r])
      : [],
  );
  const milestones = member ? await listMilestones(p.id, { includeUnpaid: isOwner || admin }) : [];
  const msOf = (seatId: string) => milestones.filter((m) => m.seatId === seatId && m.status !== 'declined');
  const taskCents = (seatId: string) => tasks.filter((t) => t.seatId === seatId).reduce((a, t) => a + (t.cents ?? 0), 0);
  const avatars = new Map(
    judgeIds.length ? (await db.all<{ id: string; avatar_id: string | null }>(`SELECT id, avatar_id FROM users WHERE id IN (${judgeIds.map(() => '?').join(',')})`, judgeIds)).map((r) => [r.id, r.avatar_id]) : [],
  );
  const client = !isOwner ? await clientCard(p.owner_id) : null;
  const pendingRewards = seats.reduce((a, s) => a + Number(s.reward_pending ?? 0), 0);
  const canAddSeat = isOwner && (p.status === 'open' || p.status === 'awaiting_funding');
  const roleSpecs = canAddSeat ? [...new Set(specializationTitles().map((x) => x.title))] : [];
  const addSeat = (label?: string) => (canAddSeat ? <AddSeatInline productId={p.id} specs={roleSpecs} paid={Number(p.paid_cents) > 0} label={label} /> : null);
  const nobodyStarted = !seats.some((s) => ['taken', 'submitted', 'revision', 'approved', 'rejected'].includes(s.status));

  return (
    <div className="wrap section">
      {sp.created && isOwner ? (
        <p className="notice notice-ok" style={{ marginBottom: 24 }}>
          {p.status === 'awaiting_funding'
            ? 'Your table is set. Fund the rewards to open the paid seats.'
            : 'Your table is open. Share the link: reviewers can take a seat right away.'}
          {sp.fill && p.status !== 'awaiting_funding' ? ` Based on past tables, ${sp.fill.slice(0, 120)}` : ''}
        </p>
      ) : null}
      {(p as typeof p & { review_status?: string }).review_status === 'pending' ? (
        <p className="notice notice-warn small" style={{ marginBottom: 20 }}>
          {isOwner ? 'MadeVisa is reviewing your project. It is public, and seats open, once it is approved (usually within a day).' : 'This project is waiting for a MadeVisa review.'}
        </p>
      ) : (p as typeof p & { review_status?: string }).review_status === 'rejected' && (isOwner || admin) ? (
        <p className="notice notice-bad small" style={{ marginBottom: 20 }}>
          This project was not approved: {(p as typeof p & { review_note?: string }).review_note}
        </p>
      ) : null}
      {warning && !isOwner ? (
        <p className="notice notice-warn small" style={{ marginBottom: 20 }}>
          Heads up: this client {warning}. See the client record on the right.
        </p>
      ) : null}
      {sequential ? <p className="notice small" style={{ marginBottom: 20 }}>This table works in order: each role starts after the one before it is approved, and reads their summary first.</p> : null}

      <header className="row row-wrap pg-head" style={{ ['--gap' as string]: '20px', alignItems: 'flex-start', marginBottom: 36 }}>
        {(isOwner || admin) && (p.logo_id || company) ? <CompanyLogo logoId={p.logo_id} name={company || p.name} color={p.brand_color} size={72} /> : <Tile name={p.name} seed={p.id} large />}
        <div className="grow" style={{ minWidth: 240 }}>
          {(isOwner || admin) && company ? (
            <Link className="label small link" href={`/c/${companySlug(company)}`}>
              {company}
            </Link>
          ) : client ? (
            <p className="label small">Client: {client.shortName}</p>
          ) : null}
          <h1 className="h2 pg-title">
            {p.name}
          </h1>
          <p className="lead" style={{ marginTop: 4 }}>
            {p.tagline}
          </p>
          <div className="tags" style={{ marginTop: 10 }}>
            <span className={STATUS_TEXT[p.status].cls}>{STATUS_TEXT[p.status].text}</span>
            {p.visibility === 'private' ? <span className="pill">Private</span> : null}
            {p.anonymous ? <span className="pill">Anonymous</span> : null}
            <span>{p.category}</span>
            <span className="sep" />
            <span>{stage}</span>
            <span className="sep" />
            <span>For {p.audience}</span>
          </div>
        </div>
        <div className="row" style={{ ['--gap' as string]: '10px', flexWrap: 'wrap' }}>
          <Link className="btn btn-ember" href={`/p/${p.slug}/workspace`}>
            {isOwner || mySeat ? 'Open workspace' : 'See the board'}
          </Link>
          {isOwner || mySeat ? (
            <>
              <Link className="btn" href={`/p/${p.slug}/workspace#chat`}>
                Table chat
              </Link>
              <Link className="btn" href={`/p/${p.slug}/workspace#meetings`}>
                Meetings
              </Link>
            </>
          ) : null}
          {p.url ? (
            <a className="btn" href={p.url} target="_blank" rel="noopener noreferrer nofollow">
              Visit <IconExternal />
            </a>
          ) : null}
          <UpvoteButton productId={p.id} count={p.upvote_count} on={upvoted} back={back} large />
        </div>
      </header>

      {member ? (
        <section aria-labelledby="chat-title" style={{ marginBottom: 32 }}>
          <div className="row spread" style={{ marginBottom: 10 }}>
            <h2 id="chat-title" className="h3">
              Table chat
            </h2>
            <Link className="link small strong" href={`/p/${p.slug}/workspace#chat`}>
              Open in workspace →
            </Link>
          </div>
          <TableChat productId={p.id} compact />
        </section>
      ) : null}

      <div style={{ marginBottom: 28 }}>
        <TrustStrip compact />
      </div>
      {(isOwner || mySeat || admin) && p.status !== 'awaiting_funding' ? (
        <div style={{ marginBottom: 32 }}>
          <TeamPayments m={{ productId: p.id, back, budget: Number(p.budget_cents), pool: Number(p.reward_pool_cents), paid: Number(p.paid_cents), seats, isOwner, isPro: Boolean(mySeat) && !isOwner }} />
        </div>
      ) : null}
      <div className="grid-main">
        <div className="stack" style={{ ['--gap' as string]: '44px' }}>
          <section id="table" aria-labelledby="table-title" style={{ scrollMarginTop: 80 }}>
            <h2 id="table-title" className="h2" style={{ marginBottom: 6 }}>
              The table
            </h2>
            <p className="muted small" style={{ marginBottom: 8 }}>
              {seats.filter((s) => s.status === 'open').length} of {seats.length} seats open · {p.status === 'open' ? timeLeft(p.deadline_at) : `deadline ${shortDate(p.deadline_at)}`}
            </p>
            {addSeat()}
            {p.approve_seats && !isOwner && p.status === 'open' && !mySeat ? (
              <div className="card card-mist stack" style={{ ['--gap' as string]: '10px', marginBottom: 14 }}>
                <p className="small">
                  <b>This client approves who sits.</b> Ask for a seat first. When the client says yes you can take it here.
                </p>
                <AskSeats
                  signedIn={Boolean(user)}
                  loginHref={`/login?next=${encodeURIComponent(back)}`}
                  applyBase={`/p/${p.slug}/apply`}
                  seats={seats.filter((x) => x.status === 'open').map((x) => ({ id: x.id, name: seatName(x), cents: x.reward_cents, status: (seatReqState.get(x.id) as 'pending' | 'approved' | undefined) ?? 'none' }))}
                />
              </div>
            ) : null}
            <ProductTable seats={tableSeats} claim={claimSeatAction} back={back} funded={funded} blocked={blocked} productName={p.name} preselect={sp.invite} centerSub={money(p.reward_pool_cents)} bottle={false} />
            <TaskFlow
              productId={p.id}
              isOwner={isOwner}
              order={p.work_order}
              seats={seats.map((x) => ({ id: x.id, name: seatName(x), person: x.judge_name, status: x.status, working: working.has(x.id), promoted: Boolean((x as typeof x & { promoted_at?: string | null }).promoted_at) }))}
            />
          </section>

          <section aria-labelledby="people-title">
            <div className="row spread" style={{ marginBottom: 14 }}>
              <h2 id="people-title" className="h2">
                Who is at the table
              </h2>
              <span className="row" style={{ ['--gap' as string]: '10px' }}>
                {addSeat('Add a seat')}
                <Link className="link small strong" href={`/p/${p.slug}/workspace`}>
                  Full board and history →
                </Link>
              </span>
            </div>
            <div className="prof-grid">
              {seats.map((s) => {
                const ms = msOf(s.id);
                const msDone = ms.filter((m) => m.status === 'approved').length;
                const msCents = ms.reduce((a, m) => a + m.amountCents, 0);
                const tc = taskCents(s.id);
                const prev = board?.seats.find((b) => b.id === s.id)?.previous ?? [];
                const isWorking = working.has(s.id);
                return (
                  <article key={s.id} className={`prof${s.judge_id ? '' : ' prof-open'}${isWorking ? ' prof-working' : ''}`} style={{ ['--c' as string]: ROLES[s.role].color }}>
                    <div className="prof-top">
                      {s.judge_name ? (
                        s.judge_handle ? (
                          <Link href={`/u/${s.judge_handle}`} className="prof-av">
                            <Portrait name={s.judge_name} size={52} src={s.judge_id && avatars.get(s.judge_id) ? `/api/uploads/${avatars.get(s.judge_id)}` : null} />
                          </Link>
                        ) : (
                          <span className="prof-av">
                            <Portrait name={s.judge_name} size={52} />
                          </span>
                        )
                      ) : (
                        <span className="prof-av prof-ghost" aria-hidden="true">
                          +
                        </span>
                      )}
                      <div className="prof-who">
                        <b>
                          {s.judge_name ?? 'Open role'}
                          {s.judge_handle && s.judge_id && judgeInfo.get(s.judge_id)?.linkedin_url ? <LinkedInBadge url={judgeInfo.get(s.judge_id)!.linkedin_url} size={14} /> : null}
                        </b>
                        <span className="prof-role">{seatName(s)}</span>
                        <SkillChips skills={skillChipsFor(seatName(s), s.human_skills)} max={3} size="xs" />
                        {s.judge_id && judgeInfo.get(s.judge_id)?.headline ? <span className="prof-head">{judgeInfo.get(s.judge_id)!.headline}</span> : null}
                      </div>
                    </div>
                    <div className="prof-status">
                      {isWorking ? <span className="prof-pill working">● Working now</span> : <span className={`prof-pill s-${s.status}`}>{STATUS_LABEL[s.status] ?? s.status}</span>}
                      {(s as typeof s & { promoted_at?: string | null }).promoted_at && s.status === 'open' ? <span className="prof-pill promoted">Promoted vacancy</span> : null}
                    </div>
                    <dl className="prof-facts">
                      <div>
                        <dt>Pay</dt>
                        <dd>{s.pricing === 'hourly' && s.hourly_rate_cents ? `${money(s.hourly_rate_cents)}/h · cap ${money(s.reward_cents)}` : `${money(s.reward_cents)} fixed`}</dd>
                      </div>
                      {member ? (
                        <div>
                          <dt>Milestones</dt>
                          <dd>{ms.length ? `${msDone}/${ms.length} done${msCents ? ` · ${money(msCents)} planned` : ''}` : 'None yet'}</dd>
                        </div>
                      ) : null}
                      {member && tc ? (
                        <div>
                          <dt>Tasks</dt>
                          <dd>{money(tc)} planned</dd>
                        </div>
                      ) : null}
                      {prev.length ? (
                        <div>
                          <dt>Before</dt>
                          <dd>{prev.map((h) => `${h.name} (${h.outcome === 'removed' ? 'replaced' : h.outcome})`).join(', ')}</dd>
                        </div>
                      ) : null}
                    </dl>
                  </article>
                );
              })}
            </div>
            {p.anonymous && !isOwner && !admin ? <p className="tiny muted" style={{ marginTop: 10 }}>The client chose to keep participant names private.</p> : null}
          </section>

          {isOwner || tasks.length ? (
            <section id="tasks" aria-labelledby="tasks-title" style={{ scrollMarginTop: 80 }}>
              <h2 id="tasks-title" className="h2" style={{ marginBottom: 6 }}>
                Tasks
              </h2>
              <p className="muted small" style={{ marginBottom: 12 }}>
                {isOwner ? 'The seats are the funded jobs. Add more tasks here whenever the work grows, hand them to a seat and set the payment now or later.' : 'More work the client has lined up at this table.'}
              </p>
              <TaskBoard productId={p.id} back={back} canManage={isOwner || admin} seats={boardSeats} tasks={tasks} mySeatId={mySeatId} />
            </section>
          ) : null}

          <section aria-labelledby="seats-title">
            <div className="row spread" style={{ marginBottom: 14 }}>
              <h2 id="seats-title" className="h2">
                {isOwner ? 'Seats and takes' : 'Who sits where'}
              </h2>
              <span className="row" style={{ ['--gap' as string]: '10px' }}>
                {isOwner && toDecide ? <span className="pill pill-ember">{toDecide} waiting for you</span> : null}
                {addSeat('Add a seat')}
              </span>
            </div>
            <p className="muted small" style={{ marginBottom: 12 }}>Open a seat to see its deliverable, milestones and the private messages between the client and the professional.</p>
            <div className="stack" style={{ ['--gap' as string]: '10px' }}>
              {seats.map((s) => (
                <details key={s.id} className={`sx${working.has(s.id) ? ' sx-working' : ''}`} open={isOwner && s.status === 'submitted'}>
                  <summary className="sx-sum">
                    <span className="sx-dot" style={{ background: ROLES[s.role].color }} aria-hidden />
                    <span className="sx-t">
                      <b>{seatName(s)}</b>
                      <span>{s.judge_name ?? 'Nobody yet'}</span>
                    </span>
                    {working.has(s.id) ? <span className="prof-pill working">● Working now</span> : <span className={`prof-pill s-${s.status}`}>{STATUS_LABEL[s.status] ?? s.status}</span>}
                    <span className="sx-pay num">{s.pricing === 'hourly' && s.hourly_rate_cents ? `${money(s.hourly_rate_cents)}/h` : money(s.reward_cents)}</span>
                  </summary>
                  <div className="sx-body">
                  <div className="sx-sec">
                    <h4>Deliverable</h4>
                    <SeatCard seat={s} funded={funded} take={takes.get(s.id)} followup={followups.get(s.id)} ownerView={isOwner || admin} canDecide={isOwner} canPass={isOwner && !top} mine={Boolean(user && s.judge_id === user.id)} />
                  </div>
                  {member ? (
                    <div className="sx-sec">
                      <h4>Milestones</h4>
                      {msOf(s.id).length ? (
                        <ul className="sx-ms">
                          {msOf(s.id).map((m) => (
                            <li key={m.id}>
                              <b>{m.title}</b>
                              <span>
                                {m.status}
                                {m.dueAt ? ` · due ${m.dueAt.slice(0, 10)}` : ''}
                                {m.amountCents ? ` · ${money(m.amountCents)}` : ''}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="tiny muted">No milestones for this role yet.</p>
                      )}
                      <Link className="link small" href={`/p/${p.slug}/workspace#milestones`}>
                        Manage milestones →
                      </Link>
                    </div>
                  ) : null}
                  {!isOwner && user && s.judge_id === user.id ? (
                    <div className="sx-sec">
                      <h4>Messages with the client</h4>
                      <MessageThread seatId={s.id} back={back} me={user.id} messages={threads.get(s.id) ?? []} />
                    </div>
                  ) : null}
                  {isOwner ? (
                    <div className="stack" style={{ ['--gap' as string]: '10px', marginTop: 10 }}>
                      {s.status === 'open' && sequential ? <SkipButton seatId={s.id} back={back} skipped={Boolean(s.skipped_at)} /> : null}
                      {s.status === 'submitted' && s.approve_ext_at ? <p className="tiny muted">You took the extra 3 days. The take approves itself on {day(autoApproveAt(s)?.toISOString() ?? null)} if you do not decide.</p> : null}
                      {s.status === 'submitted' && !s.approve_ext_at ? <ExtendReviewForm seatId={s.id} until={day(autoApproveAt(s)?.toISOString() ?? null)} /> : null}
                      {disputes.get(s.id)?.stage === 'settle' ? <CreatorDisputeForm seatId={s.id} disputeId={disputes.get(s.id).id} untilLabel={day(disputes.get(s.id).settle_until)} /> : null}
                      {disputes.get(s.id)?.stage === 'mediation' ? (
                        <ProposalForm seatId={s.id} disputeId={disputes.get(s.id).id} text={disputes.get(s.id).proposal} percent={disputes.get(s.id).proposal_percent} untilLabel={day(disputes.get(s.id).proposal_until)} mine={disputes.get(s.id).owner_accepts === null ? null : disputes.get(s.id).owner_accepts === 1} />
                      ) : null}
                      {s.status === 'approved' && s.judge_id ? (
                        <div className="row row-wrap" style={{ ['--gap' as string]: '12px' }}>
                          <TipForm seatId={s.id} back={back} />
                          <SaveReviewerButton reviewerId={s.judge_id} back={back} saved={savedIds.has(s.judge_id)} />
                        </div>
                      ) : null}
                      {s.judge_id && s.status !== 'open' ? (
                        <details>
                          <summary className="small strong" style={{ cursor: 'pointer' }}>
                            Messages with this professional ({threads.get(s.id)?.length ?? 0})
                          </summary>
                          <div style={{ marginTop: 8 }}>
                            <MessageThread seatId={s.id} back={back} me={user!.id} messages={threads.get(s.id) ?? []} />
                          </div>
                        </details>
                      ) : null}
                      {s.status === 'open' && p.status === 'open' ? <InviteSavedForm seatId={s.id} reviewers={saved.map((r) => ({ id: r.id, name: r.name, handle: r.handle }))} /> : null}
                    </div>
                  ) : null}
                  </div>
                </details>
              ))}
            </div>
          </section>

          <section aria-labelledby="about-title" className="stack" style={{ ['--gap' as string]: '18px' }}>
            <h2 id="about-title" className="h2">
              About {p.name}
            </h2>
            {p.image_id ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="pg-shot" src={`/api/uploads/${p.image_id}`} alt={`Screenshot of ${p.name}`} loading="lazy" />
            ) : null}
            <BriefEditor productId={p.id} description={p.description} question={p.question} editedAt={(p as typeof p & { brief_edited_at?: string | null }).brief_edited_at ?? null} canEdit={isOwner && p.status !== 'hidden'} />
            <Brief label="Instructions for reviewers" value={p.instructions} />
            <Brief label="Competitors and alternatives" value={p.competitors} />
            <Brief label="What testers may test" value={p.test_scope} />
          </section>
        </div>

        <aside className="stack" style={{ ['--gap' as string]: '16px' }}>
          <div className="card stack" style={{ ['--gap' as string]: '0px' }}>
            <Fact k="Seats">{seats.length}</Fact>
            <Fact k="Deadline">{shortDate(p.deadline_at)}</Fact>
            <Fact k="For the team">{`${money(p.reward_pool_cents)} ${funded ? (Number(p.paid_cents) >= Number(p.budget_cents) ? 'fully paid' : 'deposit paid') : 'not paid yet'}`}</Fact>
            <Fact k="Opened">{shortDate(p.created_at)}</Fact>
          </div>
          {client ? <ClientCardView c={client} warning={warning} /> : null}

          {isOwner ? (
            <div className="card stack" style={{ ['--gap' as string]: '12px' }}>
              <h2 className="h3">Your table</h2>
              <CompanyNameForm productId={p.id} current={company} />
              {addSeat('Add a role to this project')}
              {p.status !== 'hidden' ? (
                <FundingPanel
                  f={{
                    productId: p.id,
                    status: p.status,
                    budget: Number(p.budget_cents) || p.reward_pool_cents + p.fee_cents,
                    pool: p.reward_pool_cents,
                    fee: p.fee_cents,
                    feePercent: feesFor(p.reward_pool_cents, rules.feeTiers).clientPct,
                    paid: Number(p.paid_cents),
                    deposit: Number(p.deposit_cents),
                    next,
                    checkout: next ? (checkoutFor(next.amountCents, rules) ? { fixed: checkoutFor(next.amountCents, rules)!.fixed } : null) : null,
                    paymentsReady: paymentsReady(rules, e),
                    credit,
                    canSimulate: admin && (isOwner || Boolean(p.is_test)),
                    isAdmin: admin,
                    pendingRewards,
                    payoneerEnabled: rules.payoneerEnabled,
                    payoneerUrl: rules.payoneerUrl,
                    payoneerBlocked:
                      isOwner && rules.payoneerHomeCountry && (await db.get<{ country: string | null }>('SELECT country FROM users WHERE id = ?', [p.owner_id]))?.country === rules.payoneerHomeCountry
                        ? countryName(rules.payoneerHomeCountry)
                        : null,
                    payoneerClaim: isOwner ? await pendingPayoneerClaim(p.id) : null,
                  }}
                />
              ) : null}
              {!p.settled_at && p.status !== 'hidden' ? (
                <details>
                  <summary className="small strong" style={{ cursor: 'pointer' }}>
                    Budget and split: who gets how much
                  </summary>
                  <div style={{ marginTop: 10 }}>
                    <SplitEditor
                      productId={p.id}
                      budget={p.reward_pool_cents}
                      feeTiers={rules.feeTiers}
                      minSeatCents={e.rewards.minCents}
                      seats={seats.map((s) => ({ id: s.id, role: s.role, cents: s.reward_cents, status: s.status, who: s.judge_name, committed: s.status !== 'open' }))}
                    />
                  </div>
                </details>
              ) : null}
              {nobodyStarted && !p.settled_at && p.status !== 'hidden' ? <CancelForm productId={p.id} paid={Number(p.paid_cents)} /> : null}
              {proof ? <OwnershipPanel productId={p.id} back={back} info={proofRow ? proof : null} /> : null}
              {p.visibility === 'private' ? (
                <details>
                  <summary className="small strong" style={{ cursor: 'pointer' }}>Who has opened this private table ({views.length})</summary>
                  <ul className="small" style={{ margin: '8px 0 0', paddingLeft: 18 }}>
                    {views.length ? views.map((v, i) => <li key={i}>{v.name} (@{v.handle}) · {v.created_at.slice(0, 16).replace('T', ' ')} UTC</li>) : <li>Nobody yet.</li>}
                  </ul>
                </details>
              ) : null}
              {reqs && reqs.pending.length ? (
                <div className="stack" style={{ ['--gap' as string]: '8px' }}>
                  <span className="label small">Seat requests ({reqs.pending.length})</span>
                  <ul className="stack" style={{ ['--gap' as string]: '8px', margin: 0, padding: 0 }}>
                    {reqs.pending.map((r) => {
                      const applicantId = reqUserById.get(r.id);
                      const vTrace = applicantId ? applicantTraceMap.get(applicantId) : undefined;
                      return (
                        <RequestRow
                          key={r.id}
                          id={r.id}
                          who={r.name}
                          role={ROLES[r.role].name}
                          ago={r.at.slice(0, 16).replace('T', ' ') + ' UTC'}
                          note={r.note}
                          link={r.link}
                          imageUrl={r.imageUrl}
                          hiq={proposalHiqMap.get(r.id) ?? null}
                          verifiedTrace={vTrace ? { hciScore: vTrace.hciScore, verifiedProjects: vTrace.verifiedProjects, profession: vTrace.profession } : null}
                        />
                      );
                    })}
                  </ul>
                </div>
              ) : null}
              <BrandPanel productId={p.id} back={back} logoUrl={p.logo_id ? `/api/uploads/${p.logo_id}` : null} color={p.brand_color} approveSeats={Boolean(p.approve_seats)} />
              <Link className="btn btn-sm btn-ghost" href={`/submit?from=${p.slug}`}>Duplicate this table</Link>
              <div className="stack" style={{ ['--gap' as string]: '8px' }}>
                <span className="label small">Invite someone to a seat</span>
                {seats.filter((s) => s.status === 'open').length === 0 ? <p className="tiny muted">All seats are taken.</p> : null}
                {seats
                  .filter((s) => s.status === 'open')
                  .map((s) => {
                    const t = invites.get(s.id);
                    return (
                      <div key={s.id} className="inv-row">
                        <span className="small strong">{seatName(s)}</span>
                        {t ? (
                          <>
                            <CopyField value={`${e.appUrl}/i/${t}`} label={`Invite link for ${seatName(s)}`} />
                            <form action={revokeInviteAction}>
                              <input type="hidden" name="seatId" value={s.id} />
                              <input type="hidden" name="back" value={back} />
                              <button className="btn btn-ghost btn-sm" type="submit">Revoke</button>
                            </form>
                          </>
                        ) : (
                          <form action={createInviteAction}>
                            <input type="hidden" name="seatId" value={s.id} />
                            <input type="hidden" name="back" value={back} />
                            <button className="btn btn-sm" type="submit">Create link</button>
                          </form>
                        )}
                      </div>
                    );
                  })}
                <span className="hint">Share a link on LinkedIn or anywhere. Whoever opens it is told who invited them and to which role, then signs up and lands here.</span>
              </div>
              <Link className="btn btn-block" href={`/p/${p.slug}/report`}>
                Open the report
              </Link>
              <div>
                <span className="label small">Private report link</span>
                <CopyField value={`${e.appUrl}/p/${p.slug}/report?t=${p.report_token}`} label="Private report link" />
                <span className="hint">Anyone with this link can read the report. Share it with your team only.</span>
              </div>
              {p.status === 'open' || p.status === 'awaiting_funding' ? (
                <form action={closeTableAction}>
                  <input type="hidden" name="productId" value={p.id} />
                  <button className="btn btn-ghost btn-sm btn-danger" type="submit">
                    Close table to new reviewers
                  </button>
                </form>
              ) : null}
            </div>
          ) : null}

          {!isOwner && user ? <ReportForm kind="table" targetId={p.id} back={back} /> : null}
          <div className="card card-mist small stack" style={{ ['--gap' as string]: '8px' }}>
            <p className="strong">Sitting here means</p>
            {seats.some((x) => x.reward_cents > BADGE_REQUIRED_ABOVE_CENTS) ? <p className="small" style={{ color: 'var(--ink-2)' }}>Seats above {money(BADGE_REQUIRED_ABOVE_CENTS)} need a role badge: 3 approved takes in that role.</p> : null}
            <p style={{ color: 'var(--ink-2)' }}>Up to 48 hours to submit a structured take for your seat. Honest beats nice: creators cannot reject a take for being negative. Read the <Link className="link" href="/guidelines">reviewer rules</Link>.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Fact({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="summary-row small">
      <span className="muted">{k}</span>
      <span style={{ textAlign: 'right' }}>{children}</span>
    </div>
  );
}

function Brief({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  if (!value) return null;
  return (
    <div className={strong ? 'card card-mist' : ''}>
      <p className="small strong" style={{ marginBottom: 4 }}>
        {label}
      </p>
      <p className={`pre ${strong ? '' : 'small'}`} style={{ color: 'var(--ink-2)' }}>
        {value}
      </p>
    </div>
  );
}

function SeatCard({ seat, funded, take, followup, ownerView, canDecide, canPass, mine }: { seat: SeatView; funded: boolean; take?: import('@/lib/takes.ts').TakeRow; followup?: import('@/lib/protocol.ts').FollowupRow; ownerView: boolean; canDecide: boolean; canPass: boolean; mine: boolean }) {
  const r = ROLES[seat.role];
  return (
    <article className="seat" id={`seat-${seat.position}`}>
      <div className="seat-head">
        <RoleBadge role={seat.role} />
        <div className="grow">
          <p className="seat-name">{seatName(seat)}</p>
          <p className="tiny muted">{seat.judge_name ? `${seat.judge_name}${mine ? ' (you)' : ''}` : 'Nobody yet'}</p>
        </div>
        {seat.is_top ? <span className="pill pill-dark">Got the bottle</span> : null}
        <SeatStatusPill status={seat.status} />
      </div>
      <p className="seat-asks">{r.asks}</p>
      <div className="seat-hs">
        <span>Human skills this seat asks for</span>
        <SkillChips skills={skillChipsFor(seatName(seat), seat.human_skills)} max={8} size="xs" />
      </div>
      <div className="seat-foot">
        <RewardPill cents={seat.reward_cents} funded={funded} />
        {mine ? (
          <Link className="btn btn-sm" href={`/seat/${seat.id}`}>
            Open your seat
          </Link>
        ) : null}
      </div>
      {ownerView && take && seat.status !== 'taken' ? <TakeView take={take} role={seat.role} showFlags /> : null}
      {ownerView && seat.status === 'taken' ? <p className="tiny muted" style={{ marginTop: 10 }}>Writing their take · {seat.hold_expires_at ? timeLeft(seat.hold_expires_at) : ''}</p> : null}
      {ownerView && seat.status === 'revision' ? <p className="notice notice-warn small" style={{ marginTop: 12 }}>You asked for a revision: {seat.decision_reason}</p> : null}
      {ownerView && seat.status === 'rejected' ? <p className="notice notice-bad small" style={{ marginTop: 12 }}>Rejected: {seat.decision_reason}</p> : null}
      {ownerView && followup ? (
        <div className="card card-tight small stack" style={{ marginTop: 12, ['--gap' as string]: '6px' }}>
          <p className="strong">Follow-up question</p>
          <p className="pre" style={{ color: 'var(--ink-2)' }}>
            {followup.question}
          </p>
          <p className="pre">{followup.answer ? `“${followup.answer}”` : <span className="muted">Waiting for the reviewer’s answer.</span>}</p>
        </div>
      ) : null}
      {ownerView && seat.judge_id && seat.status !== 'taken' ? (
        <p className="small" style={{ marginTop: 10 }}>
          <Link className="link" href={`/seat/${seat.id}/receipt`}>
            Contribution Receipt
          </Link>
        </p>
      ) : null}
      {canDecide && seat.status === 'submitted' && !followup ? (
        <details style={{ marginTop: 12 }}>
          <summary className="small strong" style={{ cursor: 'pointer' }}>
            Ask a follow-up question
          </summary>
          <div style={{ marginTop: 8 }}>
            <AskFollowup seatId={seat.id} />
          </div>
        </details>
      ) : null}
      {canDecide && seat.status === 'submitted' ? (
        <div style={{ marginTop: 14 }}>
          <DecisionPanel seatId={seat.id} canRevise={(take?.version ?? 1) <= MAX_REVISIONS} />
        </div>
      ) : null}
      {canPass && seat.status === 'approved' ? (
        <div style={{ marginTop: 14 }}>
          <PassBottle seatId={seat.id} />
        </div>
      ) : null}
    </article>
  );
}
