import type { Metadata } from 'next';
import Link from 'next/link';
import { currentUser } from '@/lib/session.ts';
import { getProfile } from '@/lib/users.ts';
import { proGaps, isPro } from '@/lib/pros.ts';
import { getMode } from '@/lib/mode.ts';
import { connectsFor } from '@/lib/connects.ts';
import { promotedVacancies } from '@/lib/workspace.ts';
import { money } from '@/lib/roles.ts';
import { TableBrowser } from '@/components/TableBrowser.tsx';
import { IntentModal } from '@/components/IntentModal.tsx';
import { Avatar } from '@/components/ui.tsx';
import { specializationTitles } from '@/lib/humanJobs.ts';
import { SkillHover } from '@/components/human/SkillChips.tsx';
import { skillChipsFor } from '@/lib/human/store.ts';

export const metadata: Metadata = {
  title: 'Find remote freelance work: open projects and seats',
  description: 'Browse funded remote projects and their open roles. Each seat has its own brief and pay, and the money is held until the work is approved.',
  alternates: { canonical: '/tables' },
};
export const dynamic = 'force-dynamic';

/** Every open project. New accounts land here first; a popup asks whether they publish or work. */
export default async function TablesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const user = await currentUser();
  const profile = user ? await getProfile(user.id) : null;
  const undecided = Boolean(profile && profile.account_type === '' && !profile.skills.length);
  const pro = profile ? isPro(profile) : false;
  const gaps = profile && pro ? proGaps(profile) : [];
  const client = (await getMode()) === 'creator';
  const [connects, promoted] = await Promise.all([user ? connectsFor(user.id) : null, promotedVacancies(6)]);
  const resets = connects ? new Date(connects.resetsAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '';

  return (
    <>
      <div className="wrap section fw">
        <div className="fw-main">
          <h1 className="fw-title">Find work</h1>
          <p className="fw-lead">Projects that need your expertise and your judgment. Each role lists its pay, its brief and the human skills it asks for.</p>
          <TableBrowser sp={sp} basePath="/tables" userId={user?.id ?? null} myRoles={profile?.skills ?? []} />
        </div>
        <aside className="fw-side">
          {user && profile ? (
            <div className="fw-box">
              <Link href={`/u/${profile.handle}`} className="fw-me">
                <Avatar name={profile.name} seed={profile.handle} size={44} />
                <span>
                  <b>{profile.name}</b>
                  <i>{profile.headline || (client ? 'Client' : 'Professional')}</i>
                </span>
              </Link>
              {gaps.length ? (
                <Link className="fw-link" href="/pro/setup?next=%2Ftables">
                  Complete your profile
                </Link>
              ) : null}
            </div>
          ) : (
            <div className="fw-box">
              <b>New here?</b>
              <Link className="btn btn-ink btn-sm" href="/signup?as=pro" style={{ marginTop: 10 }}>
                Join as a professional
              </Link>
            </div>
          )}
          {connects ? (
            <div className="fw-box" id="connects">
              <b className="fw-big">Connects: {connects.left}</b>
              <span className="fw-sub">
                of {connects.total} this month · refill {resets}
              </span>
              <span className="fw-meter">
                <i style={{ width: `${(connects.left / connects.total) * 100}%` }} />
              </span>
              <span className="fw-sub">Each application uses 1 Connect.</span>
            </div>
          ) : null}
          {promoted.length ? (
            <div className="fw-box">
              <b>Promoted vacancies</b>
              <ul className="fw-promo">
                {promoted.map((v) => (
                  <li key={v.seatId}>
                    <SkillHover skills={skillChipsFor(v.role)} title={v.role} className="hsk-hover-block" align="right" linkChips={false}>
                      <Link href={`/p/${v.slug}#table`}>
                        <span>
                          <b>{v.role}</b>
                          <i>{v.product}</i>
                        </span>
                        <em>{v.hourlyCents ? `${money(v.hourlyCents)}/h` : money(v.cents)}</em>
                      </Link>
                    </SkillHover>
                  </li>
                ))}
              </ul>
              <Link className="fw-link" href="/tables/promoted">
                See all promoted vacancies
              </Link>
            </div>
          ) : null}
          <div className="fw-box">
            <b>Need a team?</b>
            <Link className="btn btn-sm" href="/submit" style={{ marginTop: 10 }}>
              Publish a project
            </Link>
          </div>
        </aside>
      </div>
      {undecided && profile ? <IntentModal name={profile.name} initialSide={sp.as === 'pro' || sp.as === 'client' ? sp.as : undefined} specs={specializationTitles().map((x) => x.title)} /> : null}
    </>
  );
}
