import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { currentUser } from '@/lib/session.ts';
import { getInvite, acceptInvite } from '@/lib/invites.ts';
import { ROLES, ROLE_ORDER, money } from '@/lib/roles.ts';

export const metadata: Metadata = { title: 'You are invited', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const inv = await getInvite(token);
  if (!inv) notFound();
  const user = await currentUser();
  if (user) {
    await acceptInvite(token, user.id);
    redirect(`/p/${inv.slug}?invite=${encodeURIComponent(inv.seatId)}`);
  }
  const role = ROLES[inv.role];
  const next = encodeURIComponent(`/i/${token}`);
  return (
    <div className="wrap wrap-narrow section">
      <div className="card inv-card" style={{ ['--c' as string]: role.color }}>
        <p className="eyebrow">You are invited</p>
        <h1 className="h1" style={{ fontSize: 'clamp(1.7rem, 5vw, 2.4rem)', marginTop: 8 }}>
          {inv.inviterName} invited you to sit as {role.name}
        </h1>
        <p className="lead" style={{ marginTop: 10 }}>
          The table is <b>{inv.productName}</b>
          {inv.productTagline ? ` — ${inv.productTagline}` : ''}.
        </p>
        <div className="inv-meta">
          <span className="pj-kind">{ROLE_ORDER[inv.role].step}</span>
          <b>{money(inv.rewardCents)}</b>
          <span className="muted small">{role.asks}</span>
        </div>
        {!inv.seatOpen ? <p className="notice small">This seat has been taken, but you can still look at the table once you are in.</p> : null}
        <div className="row row-wrap" style={{ marginTop: 20, ['--gap' as string]: '12px' }}>
          <Link className="btn btn-ember btn-lg" href={`/signup?next=${next}`}>
            Sign up and continue
          </Link>
          <Link className="btn btn-ghost" href={`/login?next=${next}`}>
            I have an account
          </Link>
        </div>
      </div>
    </div>
  );
}
