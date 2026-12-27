// Account area layout (Contra-style): a narrow left sidebar with grey outlined icons, content on the right.
// On phones the sidebar is hidden; the account menu in the header covers the same links.
import Link from 'next/link';
import type { ReactNode } from 'react';
import { currentUser } from '@/lib/session.ts';
import { getMode } from '@/lib/mode.ts';
import { unreadCount } from '@/lib/notify.ts';
import { connectsFor } from '@/lib/connects.ts';
import { Avatar } from './ui.tsx';
import { IBolt, IBriefcase, IGrid, IMessage, IPlus, ISearch, ISettings, IUser, IWallet } from './Icons.tsx';

export type ShellPage = 'dashboard' | 'connects' | 'work' | 'messages' | 'profile' | 'payments' | 'settings';

export async function AppShell({ active, children }: { active: ShellPage; children: ReactNode }) {
  const user = await currentUser();
  if (!user) return <>{children}</>;
  const client = (await getMode()) === 'creator';
  const [unread, connects] = await Promise.all([unreadCount(user.id), client ? null : connectsFor(user.id)]);
  const item = (key: ShellPage, href: string, label: string, icon: ReactNode, extra?: ReactNode) => (
    <Link href={href} className="as-link" aria-current={active === key ? 'page' : undefined}>
      {icon}
      <span>{label}</span>
      {extra}
    </Link>
  );
  return (
    <div className="as">
      <aside className="as-side" aria-label="Account">
        <div className="as-me">
          <Avatar name={user.name} seed={user.handle} size={28} src={user.avatar_id ? `/api/uploads/${user.avatar_id}` : null} />
          <span>{user.name}</span>
        </div>
        {client ? (
          <Link href="/submit" className="btn btn-ink as-cta">
            <IPlus size={16} /> Post a project
          </Link>
        ) : (
          <Link href="/tables" className="btn btn-ink as-cta">
            <ISearch size={16} /> Find work
          </Link>
        )}
        <nav className="as-nav">
          {item('dashboard', '/dashboard', 'Dashboard', <IGrid />)}
          {item('work', client ? '/dashboard?tab=tables#work' : '/dashboard?tab=seats#work', client ? 'My projects' : 'My seats', <IBriefcase />)}
          {item('messages', '/inbox', 'Messages', <IMessage />, unread ? <em className="as-badge">{unread > 9 ? '9+' : unread}</em> : null)}
          {item('profile', `/u/${user.handle}`, 'Profile', <IUser />)}
        </nav>
        <p className="as-sec">Payments</p>
        <nav className="as-nav">
          {item('payments', '/earnings', client ? 'Payments' : 'Earnings', <IWallet />)}
          {connects ? item('connects', '/dashboard#connects', 'Connects', <IBolt />, <em>{connects.left}</em>) : null}
          {item('settings', '/settings', 'Settings', <ISettings />)}
        </nav>
      </aside>
      <div className="as-main">{children}</div>
    </div>
  );
}
