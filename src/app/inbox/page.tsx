import Link from 'next/link';
import type { Metadata } from 'next';
import { requireUser } from '@/lib/session.ts';
import { listNotifications } from '@/lib/notify.ts';
import { AutoMarkRead } from '@/components/AutoMarkRead.tsx';
import { ago } from '@/components/ui.tsx';
import { AppShell } from '@/components/AppShell.tsx';

export const metadata: Metadata = { title: 'Inbox' };
export const dynamic = 'force-dynamic';

export default async function Inbox() {
  const user = await requireUser('/inbox');
  const items = await listNotifications(user.id);
  const unread = items.some((n) => !n.read_at);
  return (
    <AppShell active="messages">
    <div className="wrap wrap-narrow section">
      <div className="row spread" style={{ marginBottom: 16 }}>
        <h1 className="h2">Messages</h1>
        <AutoMarkRead when={unread} />
      </div>
      {items.length ? (
        items.map((n) => (
          <Link key={n.id} href={n.href} className="trow" style={{ gridTemplateColumns: '10px minmax(0,1fr) auto', padding: '14px 12px' }}>
            <span className="role-dot" style={{ background: n.read_at ? 'transparent' : 'var(--ember)' }} aria-label={n.read_at ? undefined : 'Unread'} />
            <span className={n.read_at ? '' : 'strong'}>{n.text}</span>
            <span className="tiny muted">{ago(n.created_at)}</span>
          </Link>
        ))
      ) : (
        <div className="empty">
          <h3 className="h3">Nothing here yet</h3>
          <p className="small">You will hear when someone takes a seat at your table, or when your take is decided.</p>
        </div>
      )}
    </div>
    </AppShell>
  );
}
