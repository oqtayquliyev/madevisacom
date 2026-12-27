import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getProductBySlug, canViewProduct } from '@/lib/tables.ts';
import { currentUser, isAdmin } from '@/lib/session.ts';
import { getDb } from '@/lib/db.ts';
import { seatName, type RoleKey } from '@/lib/roles.ts';
import { boardFor, isMember, timeFor, listMilestones, listMeetings, companySlug } from '@/lib/workspace.ts';
import { specializationTitles } from '@/lib/humanJobs.ts';
import { listTasks, maskTask } from '@/lib/tasks.ts';
import { TaskBoard } from '@/components/TaskBoard.tsx';
import { Workspace } from '@/components/Workspace.tsx';
import { CompanyLogo } from '@/components/CompanyLogo.tsx';
import { getPricing, paymentsReady } from '@/lib/settings.ts';
import { feesFor } from '@/lib/budget.ts';
import { env } from '@/lib/env.ts';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  return { title: p && p.status !== 'hidden' ? `${p.name} · workspace` : 'Workspace' };
}

export default async function WorkspacePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) notFound();
  const user = await currentUser();
  const admin = await isAdmin(user);
  const isOwner = user?.id === p.owner_id;
  if (p.status === 'hidden' && !isOwner && !admin) notFound();
  if (!(await canViewProduct(p, user, admin))) notFound();
  const member = await isMember(p.id, user?.id ?? null, admin);
  const board = (await boardFor(p.id, { hideNames: Boolean(p.anonymous) && !isOwner && !admin }))!;
  const db = await getDb();
  const seatRow = user
    ? await db.get<{ id: string; role: RoleKey; role_label: string; pricing: 'fixed' | 'hourly'; hourly_rate_cents: number | null; reward_cents: number; status: string }>(
        'SELECT id, role, role_label, pricing, hourly_rate_cents, reward_cents, status FROM seats WHERE product_id = ? AND judge_id = ?',
        [p.id, user.id],
      )
    : undefined;
  const mySeat = seatRow ? { id: seatRow.id, name: seatName(seatRow), pricing: seatRow.pricing, rateCents: seatRow.hourly_rate_cents, capCents: seatRow.reward_cents, status: seatRow.status } : null;
  const tasks = member
    ? (await listTasks(p.id)).map((t) => {
        const m = maskTask(t, isOwner || admin || (t.seat_id !== null && t.seat_id === mySeat?.id));
        return { id: m.id, title: m.title, details: m.details, due: m.due_at, cents: m.reward_cents, status: m.status, seatId: m.seat_id };
      })
    : [];
  const company = p.company_name?.trim() ?? '';
  const rules = await getPricing();
  return (
    <div className="wrap section">
      <nav className="small muted" style={{ marginBottom: 12 }}>
        <Link className="link" href={`/p/${p.slug}`}>← Back to the table</Link>
        {company ? (
          <>
            {' · '}
            <Link className="link" href={`/c/${companySlug(company)}`}>{company}</Link>
          </>
        ) : null}
      </nav>
      <header className="row row-wrap" style={{ ['--gap' as string]: '16px', alignItems: 'center', marginBottom: 20 }}>
        <CompanyLogo logoId={p.logo_id} name={company || p.name} color={p.brand_color} size={56} />
        <div className="grow" style={{ minWidth: 220 }}>
          <p className="label small" style={{ margin: 0 }}>{company || 'Workspace'}</p>
          <h1 className="h2" style={{ margin: 0 }}>{p.name}</h1>
          <p className="muted small" style={{ margin: 0 }}>
            {board.seats.length} roles · {board.mothName ? `${board.mothName} is the moth (working now)` : 'nobody is working right now'}
          </p>
        </div>
      </header>
      {!user ? (
        <p className="notice small" style={{ marginBottom: 16 }}>
          <Link className="link" href={`/login?next=${encodeURIComponent(`/p/${p.slug}/workspace`)}`}>Sign in</Link> to see the chat, meetings, milestones and time if you are at this table.
        </p>
      ) : !member ? (
        <p className="notice small" style={{ marginBottom: 16 }}>This is the public board. The chat, meetings, milestones and time logs are private to the client and the people at the table.</p>
      ) : null}
      <Workspace
        productId={p.id}
        productName={p.name}
        me={{ id: user?.id ?? '', name: user?.name ?? '', handle: user?.handle ?? '' }}
        isOwner={isOwner}
        canEditRoles={isOwner && p.status === 'awaiting_funding' && !p.paid_cents}
        canAddRoles={isOwner && (p.status === 'awaiting_funding' || p.status === 'open')}
        paidProject={Number(p.paid_cents) > 0}
        member={member}
        board={board}
        mySeat={mySeat}
        time={member && user ? await timeFor(p.id, user.id, isOwner || admin) : []}
        milestones={member ? await listMilestones(p.id, { includeUnpaid: isOwner || admin }) : []}
        tableHref={`/p/${p.slug}`}
        pay={{ feePct: feesFor(p.reward_pool_cents, rules.feeTiers).clientPct, ready: paymentsReady(rules, env()), admin: admin && (isOwner || Boolean(p.is_test)), open: p.status === 'open' }}
        meetings={member ? await listMeetings(p.id) : []}
        specs={isOwner ? specializationTitles().map((x) => x.title) : []}
      />
      {member ? (
        <section style={{ marginTop: 40 }}>
          <h2 className="h3" style={{ marginBottom: 10 }}>Tasks</h2>
          <TaskBoard productId={p.id} back={`/p/${p.slug}/workspace`} canManage={isOwner || admin} seats={board.seats.map((x) => ({ id: x.id, role: x.lens, who: x.current?.name ?? null, name: x.name }))} tasks={tasks} mySeatId={mySeat?.id ?? null} />
        </section>
      ) : null}
    </div>
  );
}
