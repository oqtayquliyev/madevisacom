import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { getProductBySlug, seatsFor, canViewProduct } from '@/lib/tables.ts';
import { currentUser, isAdmin } from '@/lib/session.ts';
import { money, seatName } from '@/lib/roles.ts';
import { clientFacts } from '@/lib/jobView.ts';
import { clientCard, countryName } from '@/lib/pros.ts';
import { connectsFor } from '@/lib/connects.ts';
import { getDb } from '@/lib/db.ts';
import { timeLeft } from '@/components/ui.tsx';
import { seatColor } from '@/components/MiniTable.tsx';
import { IPin, IStar, IVerified } from '@/components/Icons.tsx';
import { ApplyForm, type SeatHiqPack } from '@/components/ApplyForm.tsx';
import { SkillHover } from '@/components/human/SkillChips.tsx';
import { skillChipsFor } from '@/lib/human/store.ts';
import { getOrGenerateQuestionsForSeat } from '@/lib/trace/store.ts';
import { QIS_TIER_LABELS } from '@/lib/trace/scoring.ts';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  return { title: p ? `Apply · ${p.name}` : 'Apply' };
}

/** The application page: the project on top, contextual Human Insight Questions below, Connects next to submit. */
export default async function ApplyPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ seat?: string }> }) {
  const { slug } = await params;
  const { seat: wanted } = await searchParams;
  const p = await getProductBySlug(slug);
  if (!p || p.status === 'hidden') notFound();
  const user = await currentUser();
  const here = `/p/${slug}/apply${wanted ? `?seat=${encodeURIComponent(wanted)}` : ''}`;
  if (!user) redirect(`/login?next=${encodeURIComponent(here)}`);
  if (!(await canViewProduct(p, user, await isAdmin(user)))) notFound();
  if (user.id === p.owner_id) redirect(`/p/${slug}`);

  const db = await getDb();
  const seats = (await seatsFor([p.id])).get(p.id) ?? [];
  const open = seats.filter((s) => s.status === 'open' && !s.skipped_at);
  const [facts, card, connects] = await Promise.all([clientFacts([p.owner_id]), clientCard(p.owner_id), connectsFor(user.id)]);
  const c = facts.get(p.owner_id);
  const seated = await db.get<{ id: string }>("SELECT id FROM seats WHERE product_id = ? AND judge_id = ? AND status <> 'open'", [p.id, user.id]);
  const sent = await db.get<{ seat_id: string; status: string }>("SELECT seat_id, status FROM seat_requests WHERE product_id = ? AND user_id = ? AND note <> '' ORDER BY created_at DESC", [p.id, user.id]);
  const closed = p.status !== 'open' || p.deadline_at <= new Date().toISOString();
  const budget = seats.reduce((a, s) => a + s.reward_cents, 0);

  // Preload contextual Human Insight Questions for each open seat
  const hiqBySeat: Record<string, SeatHiqPack> = {};
  if (!seated && !sent && !closed && open.length) {
    const projectBrief = [p.tagline, p.description, p.question].filter(Boolean).join('\n');
    for (const s of open) {
      const pack = await getOrGenerateQuestionsForSeat(db, {
        productId: p.id,
        seatId: s.id,
        projectTitle: p.name,
        projectBrief,
        roleTitle: seatName(s),
        deliverable: s.criteria || p.question || p.tagline,
        budgetCents: Number(s.reward_cents),
      });
      hiqBySeat[s.id] = {
        profession: pack.framework.profession,
        complexityTier: pack.complexityTier,
        questions: pack.questions.map((q) => ({
          id: q.id,
          questionText: q.question_text,
          skill: q.skill,
          qisScore: q.qis_score,
          qisTierLabel: QIS_TIER_LABELS[q.qis_tier] ?? 'Contextual',
          contextualRelevance: q.contextual_relevance,
        })),
      };
    }
  }

  return (
    <div className="wrap section ap">
      <Link className="link small" href={`/p/${slug}`}>
        ← Back to the project
      </Link>

      <section className="ap-job">
        <div className="ap-job-main">
          <p className="ap-kicker">
            {p.category} · {p.work_order === 'sequential' ? 'In order' : 'Flexible order'} · {p.status === 'open' ? timeLeft(p.deadline_at) : 'Closed'}
          </p>
          <h1 className="ap-title">{p.name}</h1>
          <p className="ap-desc pre">{p.description || p.tagline}</p>
          {p.question ? (
            <div className="ap-q">
              <b>The client’s main question</b>
              <p>{p.question}</p>
            </div>
          ) : null}
          <ul className="ap-roles">
            {seats.map((s) => {
              const name = seatName(s);
              return (
                <li key={s.id} className={s.status === 'open' ? 'open' : 'filled'}>
                  <SkillHover skills={skillChipsFor(name, s.human_skills)} title={name}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                      <i style={{ background: seatColor({ name }) }} />
                      <span>{name}</span>
                      <b>{s.pricing === 'hourly' && s.hourly_rate_cents ? `${money(s.hourly_rate_cents)}/h` : money(s.reward_cents)}</b>
                      <em>{s.status === 'open' ? 'Open' : 'Filled'}</em>
                    </span>
                  </SkillHover>
                </li>
              );
            })}
          </ul>
        </div>
        <aside className="ap-job-side">
          <div>
            <span>Budget</span>
            <b>{money(budget)}</b>
          </div>
          <div className="ap-client">
            <b>About the client</b>
            {card ? <span>{card.shortName}</span> : null}
            <span>{c?.paymentVerified ? <><IVerified size={14} /> Payment verified</> : 'Payment unverified'}</span>
            {c?.rating != null ? (
              <span>
                <IStar size={14} /> {c.rating.toFixed(1)}
              </span>
            ) : null}
            {c?.hireRate != null ? <span className={c.hireRate >= 0.6 ? 'good' : 'bad'}>{Math.round(c.hireRate * 100)}% hire rate</span> : null}
            {c?.spentCents ? <span>{money(c.spentCents)} spent</span> : null}
            {c?.country ? (
              <span>
                <IPin size={14} /> {countryName(c.country)}
              </span>
            ) : null}
          </div>
        </aside>
      </section>

      {seated ? (
        <p className="notice notice-ok">
          You already have a seat here. <Link className="link" href={`/seat/${seated.id}`}>Open your seat</Link>
        </p>
      ) : sent ? (
        <p className="notice">
          You applied to this project{sent.status === 'pending' ? '. The client is reviewing your proposal.' : sent.status === 'approved' ? ' and the client said yes. Take the seat on the project page.' : '.'}{' '}
          <Link className="link" href={`/p/${slug}`}>Go to the project</Link>
        </p>
      ) : closed ? (
        <p className="notice">This project is not taking applications.</p>
      ) : !open.length ? (
        <p className="notice">All roles are filled.</p>
      ) : (
        <ApplyForm
          seats={open.map((s) => ({
            id: s.id,
            name: seatName(s),
            pay: s.pricing === 'hourly' && s.hourly_rate_cents ? `${money(s.hourly_rate_cents)}/h · cap ${money(s.reward_cents)}` : `${money(s.reward_cents)} fixed`,
            defaultBudgetDollars: Math.round(Number(s.reward_cents) / 100),
          }))}
          initialSeat={open.some((s) => s.id === wanted) ? wanted! : open[0].id}
          hiqBySeat={hiqBySeat}
          connects={{ left: connects.left, total: connects.total, resets: new Date(connects.resetsAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) }}
          needsApproval={Boolean(p.approve_seats)}
        />
      )}
    </div>
  );
}
