// "Edit profile" for everyone. Professionals edit their full profile on /pro/setup; clients edit theirs here:
// photo, name, handle, company, about and country, plus the switch between client and professional.
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/session.ts';
import { getProfile } from '@/lib/users.ts';
import { getMode } from '@/lib/mode.ts';
import { COUNTRIES } from '@/lib/countries.ts';
import { AppShell } from '@/components/AppShell.tsx';
import { AvatarForm, SideSwitch } from '@/components/SettingsExtras.tsx';
import { ActionForm, SubmitButton } from '@/components/FormKit.tsx';
import { profileAction } from '@/app/actions/account.ts';

export const metadata: Metadata = { title: 'Edit profile', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function EditProfile() {
  const user = await requireUser('/profile/edit');
  if ((await getMode()) !== 'creator') redirect('/pro/setup');
  const p = (await getProfile(user.id))!;
  return (
    <AppShell active="profile">
      <div className="wrap wrap-narrow section pro-setup">
        <h1 className="h2">Edit profile</h1>
        <p className="lead" style={{ marginTop: 8 }}>
          How professionals see you.{' '}
          <Link className="link" href={`/u/${p.handle}`}>
            See your profile
          </Link>
        </p>
        <div className="pe-top">
          <section className="card stack pe-photo" id="photo">
            <h2 className="ps-h">Profile photo</h2>
            <AvatarForm name={p.name} avatarId={p.avatar_id} />
          </section>
          <section className="card stack pe-side" id="side">
            <h2 className="ps-h">Professional or client</h2>
            <SideSwitch current={p.account_type} />
          </section>
        </div>
        <ActionForm action={profileAction} className="card stack ps-card">
          <h2 className="ps-h">Client profile</h2>
          <label className="field">
            <span className="label">Name</span>
            <input className="input" name="name" defaultValue={p.name} maxLength={60} autoComplete="name" />
            <span className="hint">
              Professionals see you as {p.name.split(' ')[0]} {p.name.split(' ')[1]?.[0] ? `${p.name.split(' ')[1][0]}.` : ''}
            </span>
          </label>
          <label className="field">
            <span className="label">Handle</span>
            <input className="input" name="handle" defaultValue={p.handle} maxLength={24} />
            <span className="hint">Your profile lives at /u/{p.handle}</span>
          </label>
          <label className="field">
            <span className="label">Company or team (private)</span>
            <input className="input" name="company" defaultValue={p.company} maxLength={80} placeholder="e.g. Northwind Studio" />
            <span className="hint">Used on receipts. Professionals do not see it.</span>
          </label>
          <label className="field">
            <span className="label">About you or your team</span>
            <textarea className="textarea" name="bio" defaultValue={p.bio} maxLength={280} style={{ minHeight: 100 }} placeholder="What you build and the kind of people you like to hire." />
          </label>
          <label className="field">
            <span className="label">Country</span>
            <select className="select" name="country" defaultValue={p.country ?? ''}>
              <option value="">Not set</option>
              {COUNTRIES.map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <div>
            <SubmitButton pendingText="Saving…">Save</SubmitButton>
          </div>
        </ActionForm>
      </div>
    </AppShell>
  );
}
