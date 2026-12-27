import Link from 'next/link';
import { unstable_rethrow } from 'next/navigation';
import { currentUser, isAdmin } from '@/lib/session.ts';
import { unreadCount } from '@/lib/notify.ts';
import { logoutAction } from '@/app/actions/auth.ts';
import { setModeAction } from '@/app/actions/account.ts';
import { getMode, registeredSide } from '@/lib/mode.ts';
import { connectsFor } from '@/lib/connects.ts';
import { MothMark, Wordmark } from './Brand.tsx';
import { MenuCloser } from './MenuCloser.tsx';
import { HeaderSearch } from './HeaderSearch.tsx';
import { Avatar } from './ui.tsx';
import { IArrowUpRight, IBell, IBolt, IBriefcase, IChevronDown, IChevronRight, IFlask, IGrid, ILogout, IMenu, IMessage, IPlus, ISearch, ISettings, IShield, ISwap, ITable, IUser, IUsers, IWallet } from './Icons.tsx';

// Header and account menu. Navigation follows the mode the person is using:
// Client → find talent, my projects, post a project. Professional → find work, my seats, connects.
export async function Header() {
  // The header is on every page, so a slow or failed lookup here must never take the page down with it:
  // each one falls back (signed-out look, no badge) and the page itself still loads.
  const soft = <T,>(p: Promise<T>, fallback: T): Promise<T> =>
    p.catch((err) => {
      unstable_rethrow(err); // Next.js's own signals (dynamic rendering, redirects) must pass through
      console.error('[header] lookup failed:', err instanceof Error ? err.message : err);
      return fallback;
    });
  const user = await soft(currentUser(), null);
  const mode = await getMode();
  const client = mode === 'creator';
  const side = await registeredSide(); // already falls back on its own
  const [unread, admin, connects] = user
    ? await Promise.all([soft(unreadCount(user.id), 0), isAdmin(user), soft<Awaited<ReturnType<typeof connectsFor>> | null>(connectsFor(user.id), null)])
    : [0, false, null];
  const photo = user?.avatar_id ? `/api/uploads/${user.avatar_id}` : null;

  type Item = { href: string; label: string; icon: React.ReactNode; hint?: string; section?: string };
  type Group = { label: string; href?: string; items?: Item[] };
  const payments: Item[] = [
    { href: '/earnings#overview', label: client ? 'Payments overview' : 'Earnings overview', icon: <IGrid />, hint: client ? 'Spent, held and refunds' : 'Earned, clearing and payable' },
    { href: '/earnings#transactions', label: 'Transactions', icon: <IWallet /> },
    ...(client ? [{ href: '/refunds', label: 'Refunds', icon: <ISwap /> }] : [{ href: '/earnings#payouts', label: 'Withdraw earnings', icon: <IArrowUpRight /> }, { href: '/settings#payout', label: 'Payout method', icon: <ISettings /> }]),
    { href: '/settings#tax', label: 'Tax information', icon: <IShield />, section: 'Taxes' },
    { href: '/pricing', label: 'Fees and pricing', icon: <IBolt /> },
  ];
  const jobsMenu: Item[] = [
    { href: '/jobs', label: 'Jobs abroad', icon: <ISearch />, hint: 'Direct employer openings worldwide' },
    { href: '/jobs/visa-sponsorship', label: 'Visa sponsorship jobs', icon: <IBolt />, hint: 'Roles paired with work visa routes' },
    { href: '/tables', label: 'Open projects', icon: <ITable />, hint: 'Live multi-role project tables' },
    { href: '/tables/promoted', label: 'Promoted vacancies', icon: <IArrowUpRight />, hint: 'Roles clients want filled first' },
  ];
  const capabilitiesMenu: Item[] = [
    { href: '/human-jobs/capabilities', label: 'Human capabilities', icon: <IGrid />, hint: 'Research index across 15 families' },
    { href: '/assessments', label: 'Assessments', icon: <IBolt />, hint: '33 behavioral judgment tests' },
    { href: '/human-jobs/compare', label: 'Compare capabilities', icon: <ISwap />, hint: 'Side-by-side capability overlap' },
    { href: '/human-jobs/methodology', label: 'Methodology', icon: <IShield />, hint: 'Evidence tiers & TRACE scoring' },
  ];
  const rolesMenu: Item[] = [
    { href: '/human-jobs/roles', label: 'All 1,000+ roles', icon: <ISearch />, hint: 'Search AI exposure & 2030 outlook' },
    { href: '/human-jobs/industries', label: 'By industry', icon: <IBriefcase />, hint: 'Compare 100+ industries' },
    { href: '/human-jobs/future', label: 'Future roles', icon: <IArrowUpRight />, hint: 'Emerging & resilient professions' },
    { href: '/human-jobs/discover', label: 'Discover fit', icon: <IUsers />, hint: 'Match capabilities to roles' },
  ];
  const plannerMenu: Item[] = [
    { href: '/project-planner', label: 'Project planner', icon: <ITable />, hint: '220+ structured team templates' },
    { href: user ? '/submit' : '/signup?as=client', label: 'Post a project', icon: <IPlus />, hint: 'Launch a multi-role hiring table' },
    { href: '/pros', label: 'Find talent', icon: <IUsers />, hint: 'Browse verified specialists' },
    { href: '/hire', label: 'Hire by role', icon: <IBriefcase />, hint: 'Role briefs & scope guides' },
  ];
  const moreMenu: Item[] = [
    { href: '/how-it-works', label: 'How it works', icon: <ITable />, hint: 'Platform & relocation workflow' },
    { href: '/pricing', label: 'Pricing & fees', icon: <IWallet /> },
    { href: '/leaderboard', label: 'Leaderboard', icon: <IBolt /> },
    { href: '/blog', label: 'Research & blog', icon: <IMessage /> },
    { href: '/compare', label: 'Compare platforms', icon: <ISwap /> },
  ];

  const groups: Group[] = !user
    ? [
        { label: 'Jobs', items: jobsMenu },
        { label: 'Capabilities', items: capabilitiesMenu },
        { label: 'Role market', items: rolesMenu },
        { label: 'Planner', items: plannerMenu },
        { label: 'More', items: moreMenu },
      ]
    : client
      ? [
          { label: 'Jobs', items: jobsMenu },
          {
            label: 'Hire',
            items: [
              ...plannerMenu,
              { href: '/dashboard?tab=tables', label: 'My projects', icon: <IBriefcase />, section: 'Workspace' },
            ],
          },
          { label: 'Capabilities', items: capabilitiesMenu },
          { label: 'Role market', items: rolesMenu },
          { label: 'Payments', items: payments },
        ]
      : [
          {
            label: 'Work',
            items: [
              ...jobsMenu,
              { href: '/dashboard?tab=seats', label: 'My seats', icon: <IBriefcase />, section: 'Workspace' },
              { href: '/dashboard#connects', label: `Connects${connects ? ` · ${connects.left} left` : ''}`, icon: <IBolt /> },
            ],
          },
          { label: 'Capabilities', items: capabilitiesMenu },
          { label: 'Role market', items: rolesMenu },
          { label: 'Planner', items: plannerMenu },
          { label: 'Payments', items: payments },
        ];
  const navAll = groups.flatMap((g) => (g.items ? g.items.filter((i) => !i.section) : [{ href: g.href!, label: g.label, icon: <IChevronRight /> }])).filter((x, i, a) => a.findIndex((y) => y.href === x.href) === i);
  // Phones: the account menu lists the main links once; money and settings links are already in its own group.
  const nav = navAll.filter((x) => !/^\/(earnings|settings|inbox|refunds)/.test(x.href));

  return (
    <header className="header">
      <MenuCloser />
      <div className="wrap header-in">
        <Link href="/" className="brand" aria-label="MadeVisa home">
          <MothMark size={28} />
          <Wordmark />
        </Link>
        <nav className="hnav" aria-label="Main">
          {groups.map((g) =>
            g.items ? (
              <div key={g.label} className="hdd">
                <button type="button" className="hnav-link hdd-btn" aria-haspopup="true">
                  {g.label}
                  <IChevronDown size={15} />
                </button>
                <div className="hdd-panel">
                  {g.items.map((it) => (
                    <div key={it.href + it.label}>
                      {it.section ? <p className="hdd-sec">{it.section}</p> : null}
                      <Link href={it.href} className="hdd-item">
                        {it.icon}
                        <span>
                          <b>{it.label}</b>
                          {it.hint ? <i>{it.hint}</i> : null}
                        </span>
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <Link key={g.label} className="hnav-link" href={g.href!}>
                {g.label}
              </Link>
            ),
          )}
        </nav>
        <div className="hright">
          <HeaderSearch defaultScope={user && client ? 'pros' : 'projects'} />
          <Link href={user && client ? '/pros' : '/tables'} className="hicon mobile-only-flex" aria-label="Search">
            <ISearch size={20} />
          </Link>
          {user ? (
            <>
              {client ? (
                <Link className="btn btn-ink btn-sm hide-sm" href="/submit">
                  <IPlus size={16} /> Post a project
                </Link>
              ) : null}
              <Link href="/inbox" className="hicon" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}>
                <IBell size={20} />
                {unread ? <span className="dot">{unread > 9 ? '9+' : unread}</span> : null}
              </Link>
              <details className="menu">
                <summary aria-label="Account menu">
                  <Avatar name={user.name} seed={user.handle} size={34} src={photo} />
                </summary>
                <div className="menu-panel">
                  <div className="mp-head">
                    <Avatar name={user.name} seed={user.handle} size={40} src={photo} />
                    <span>
                      <b>{user.name}</b>
                      <i>{client ? 'Client' : 'Professional'}</i>
                    </span>
                  </div>
                  <form action={setModeAction} className="mp-switch" aria-label="Use MadeVisa as">
                    <input type="hidden" name="back" value="/dashboard" />
                    {(side === 'client'
                      ? ([['creator', 'Client'], ['contributor', 'Professional']] as const)
                      : ([['contributor', 'Professional'], ['creator', 'Client']] as const)
                    ).map(([v, label]) => (
                      <button key={v} type="submit" name="mode" value={v} aria-pressed={v === mode}>
                        {label}
                      </button>
                    ))}
                  </form>
                  <div className="mp-group mobile-only">
                    {nav.map((n) => (
                      <Link key={n.href} href={n.href}>
                        {n.icon}
                        {n.label}
                      </Link>
                    ))}
                    {client ? (
                      <Link href="/submit">
                        <IPlus />
                        Post a project
                      </Link>
                    ) : null}
                  </div>
                  <div className="mp-group">
                    <Link href="/dashboard">
                      <IGrid />
                      Dashboard
                    </Link>
                    <Link href={`/u/${user.handle}`}>
                      <IUser />
                      Profile
                    </Link>
                    <Link href="/inbox">
                      <IMessage />
                      Messages
                      {unread ? <em>{unread}</em> : null}
                    </Link>
                    <Link href="/earnings">
                      <IWallet />
                      Payments
                    </Link>
                    {!client && connects ? (
                      <Link href="/dashboard#connects">
                        <IBolt />
                        Connects
                        <em>{connects.left}</em>
                      </Link>
                    ) : null}
                    <Link href="/settings">
                      <ISettings />
                      Settings
                    </Link>
                  </div>
                  {admin ? (
                    <div className="mp-group">
                      <Link href="/admin">
                        <IShield />
                        Admin
                      </Link>
                      <Link href="/admin/lab">
                        <IFlask />
                        Test lab
                      </Link>
                    </div>
                  ) : null}
                  <form action={logoutAction} className="mp-group">
                    <button type="submit">
                      <ILogout />
                      Sign out
                    </button>
                  </form>
                </div>
              </details>
            </>
          ) : (
            <>
              <Link className="btn btn-ghost btn-sm" href="/login">
                Log in
              </Link>
              <Link className="btn btn-ink btn-sm" href="/signup">
                Sign up
              </Link>
              <details className="menu mobile-only-flex">
                <summary aria-label="Menu" className="hicon">
                  <IMenu size={20} />
                </summary>
                <div className="menu-panel">
                  <div className="mp-group">
                    {nav.map((n) => (
                      <Link key={n.href} href={n.href}>
                        {n.icon}
                        {n.label}
                      </Link>
                    ))}
                  </div>
                </div>
              </details>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
