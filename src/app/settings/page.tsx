import type { Metadata } from 'next';
import { requireUser } from '@/lib/session.ts';
import { getProfile } from '@/lib/users.ts';
import { profileAction, passwordAction } from '@/app/actions/account.ts';
import { ActionForm, SubmitButton } from '@/components/FormKit.tsx';
import { TwoFactorForms, DeleteAccountForm } from '@/components/AccountForms.tsx';
import { trustFor, badgesFor, LEVELS } from '@/lib/trust.ts';
import { isAdmin } from '@/lib/session.ts';
import { COUNTRIES } from '@/lib/countries.ts';
import { taxInfo } from '@/lib/tax.ts';
import { TaxForm } from '@/components/SettingsExtras.tsx';
import { ROLES } from '@/lib/roles.ts';
import { AppShell } from '@/components/AppShell.tsx';
import { getMode } from '@/lib/mode.ts';
import { PayoutFields } from '@/components/PayoutFields.tsx';

export const metadata: Metadata = { title: 'Settings' };
export const dynamic = 'force-dynamic';

export default async function Settings({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const { welcome } = await searchParams;
  const user = await requireUser('/settings');
  const p = (await getProfile(user.id))!;
  const trust = await trustFor(user.id);
  const badges = await badgesFor(user.id);
  const admin = await isAdmin(user);
  const taxRecord = await taxInfo(user.id);
  const client = (await getMode()) === 'creator';
  const save = <SubmitButton pendingText="Saving…">Save</SubmitButton>;

  const level = (
    <section className="card card-mist small stack" style={{ ['--gap' as string]: '4px' }}>
      <p className="strong">Your level: {trust.label}</p>
      <p className="muted">
        {LEVELS[trust.level].blurb} You can hold {trust.limits.maxHolds} seats at once; money clears in {trust.limits.clearingDays} days.
      </p>
      {trust.next ? <p className="muted">For {trust.next.label}: {trust.next.needs.join('; ')}.</p> : null}
      {badges.length ? <p>Role badges: {badges.map((b) => ROLES[b as keyof typeof ROLES]?.name ?? b).join(', ')}</p> : null}
    </section>
  );
  const payouts = (
    <ActionForm action={profileAction} className="card stack" id="payout">
      <h2 className="h3">Payouts</h2>
      <PayoutFields method={p.payout_method ?? ''} saved={p.payout_details} />
      <label className="field">
        <span className="label">Legal name (for tax records)</span>
        <input className="input" name="legalName" defaultValue={p.legal_name ?? ''} maxLength={120} autoComplete="name" />
        <span className="hint">Needed before your first payout. Only the team sees it.</span>
      </label>
      <div style={{ marginTop: 16 }}>{save}</div>
    </ActionForm>
  );
  const notifications = (
    <ActionForm action={profileAction} className="card stack" id="notifications">
      <h2 className="h3">Notifications</h2>
      <input type="hidden" name="_notifyEmail" value="1" />
      {client ? null : (
        <label className="check">
          <input type="hidden" name="_matchAlerts" value="1" />
          <input type="checkbox" name="matchAlerts" defaultChecked={Boolean(p.match_alerts)} />
          <span>Email me when a new project matches my roles (at most one a day)</span>
        </label>
      )}
      <label className="check">
        <input type="checkbox" name="notifyEmail" defaultChecked={Boolean(p.notify_email)} />
        <span>{client ? 'Email me about my projects: applications, submissions and payments' : 'Email me about my seats: approvals, milestones and payments'}</span>
      </label>
      <p className="hint">The in-app inbox is always on.</p>
      <div style={{ marginTop: 12 }}>{save}</div>
    </ActionForm>
  );
  const password = (
    <ActionForm action={passwordAction} className="card stack">
      <h2 className="h3">{p.has_password ? 'Change password' : 'Add a password'}</h2>
      <p className="small muted">
        Signed in with {p.has_google ? 'Google' : ''}
        {p.has_google && p.has_password ? ' and ' : ''}
        {p.has_password ? 'email and password' : ''} as {p.email}.
      </p>
      {p.has_password ? (
        <label className="field">
          <span className="label">Current password</span>
          <input className="input" type="password" name="current" autoComplete="current-password" maxLength={200} />
        </label>
      ) : null}
      <label className="field">
        <span className="label">New password</span>
        <input className="input" type="password" name="next" autoComplete="new-password" minLength={10} maxLength={200} />
        <span className="hint">At least 10 characters.</span>
      </label>
      <div style={{ marginTop: 16 }}>
        <SubmitButton className="btn" pendingText="Saving…">
          Save password
        </SubmitButton>
      </div>
    </ActionForm>
  );
  const security = (
    <section className="card stack" id="security">
      <h2 className="h3">Two-factor authentication</h2>
      <TwoFactorForms enabled={p.totp_enabled} />
      {admin && !p.totp_enabled ? <p className="notice notice-warn small">You are an admin: turn this on before you handle payouts.</p> : null}
    </section>
  );
  const data = (
    <section className="card stack" id="data">
      <h2 className="h3">Your data</h2>
      <p className="small muted">Download everything we hold about you as a file, or delete your account.</p>
      <a className="btn btn-sm" href="/account/export" style={{ alignSelf: 'flex-start' }}>
        Download my data (JSON)
      </a>
      <DeleteAccountForm />
    </section>
  );
  const privacy = (
    <section className="card card-mist small stack" style={{ ['--gap' as string]: '6px' }}>
      <p className="strong">Privacy</p>
      <p style={{ color: 'var(--ink-2)' }}>
        {client
          ? 'Professionals see your first name and last initial, your country and your hiring record. Your company, email and payment details stay private.'
          : 'Your name, title, roles, portfolio and approved work show on your public profile. Work contents are visible only to you, the client, people they share the report with, and admins.'}
      </p>
    </section>
  );
  const tax = (
    <section className="card stack" id="tax">
      <h2 className="h3">Tax information</h2>
      <TaxForm info={taxRecord} countries={COUNTRIES as unknown as [string, string][]} />
    </section>
  );

  // Photo, name, title, roles and portfolio moved to Edit profile; Settings keeps the account itself.
  const profileCard = (
    <section className="card stack st-profile" id="profile">
      <h2 className="h3">Your profile</h2>
      <p className="small muted">Photo, name, handle, {client ? 'company and about' : 'title, roles, human strengths, portfolio and rates'} are edited in one place.</p>
      <div className="row" style={{ ['--gap' as string]: '8px' }}>
        <a className="btn btn-ink btn-sm" href={client ? '/profile/edit' : '/pro/setup'}>
          Edit profile
        </a>
        <a className="btn btn-sm" href={`/u/${p.handle}`}>
          View profile
        </a>
      </div>
    </section>
  );

  return (
    <AppShell active="settings">
      <div className="wrap wrap-narrow section">
        <h1 className="h2">Settings</h1>
        <p className="muted small" style={{ marginTop: 4 }}>
          {client ? 'Account, notifications and security for your client side.' : 'Account, payouts, tax and security. Your profile itself is edited on Edit profile.'}
        </p>
        {welcome ? <p className="notice notice-ember">Welcome to MadeVisa.</p> : null}
        <div className="st-cols">
          {client ? (
            <>
              <div className="st-col">
                {profileCard}
                {notifications}
                {privacy}
              </div>
              <div className="st-col">
                {password}
                {security}
                {data}
              </div>
            </>
          ) : (
            <>
              <div className="st-col">
                {profileCard}
                {payouts}
                {level}
                {notifications}
                {data}
                {privacy}
              </div>
              <div className="st-col">
                {tax}
                {password}
                {security}
              </div>
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}
