'use client';
import { ActionForm, SubmitButton } from './FormKit.tsx';
import { begin2faAction, confirm2faAction, deleteAccountAction, requestRefundAction, bugReportAction } from '@/app/actions/workflow.ts';

export function TwoFactorForms({ enabled }: { enabled: boolean }) {
  if (enabled) return <p className="notice notice-ok small">Two-factor authentication is on. Payouts need a code from your authenticator app.</p>;
  return (
    <div className="stack">
      <ActionForm action={(prev, _fd) => begin2faAction(prev)} className="stack">
        <p className="small muted">Use an authenticator app (1Password, Authy, Google Authenticator). Admins must have this on to send or approve payouts.</p>
        <SubmitButton className="btn btn-sm" pendingText="Working…">
          Start setup
        </SubmitButton>
      </ActionForm>
      <ActionForm action={confirm2faAction} className="stack">
        <label className="field">
          <span className="label small">Then enter the 6-digit code to finish</span>
          <input className="input" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={8} style={{ width: 160 }} />
        </label>
        <SubmitButton className="btn btn-sm" pendingText="Checking…">
          Turn on
        </SubmitButton>
      </ActionForm>
    </div>
  );
}

export function DeleteAccountForm() {
  return (
    <ActionForm action={deleteAccountAction} className="stack">
      <p className="small muted">This removes your name, email and payout details and signs you out. Money owed to you must be paid out first, and open seats finished or given up. Your approved takes stay on tables, without your name.</p>
      <label className="field">
        <span className="label small">Type “delete my account” to confirm</span>
        <input className="input" name="confirm" autoComplete="off" />
      </label>
      <SubmitButton className="btn btn-sm btn-danger" pendingText="Deleting…">
        Delete my account
      </SubmitButton>
    </ActionForm>
  );
}

export function RefundRequestForm({ maxLabel }: { maxLabel: string }) {
  return (
    <ActionForm action={requestRefundAction} className="stack">
      <p className="small muted">Credit can pay for your next table. If you would rather have the cash back (up to {maxLabel}), ask here. An admin refunds it to your original payment method.</p>
      <div className="row row-wrap" style={{ ['--gap' as string]: '10px' }}>
        <label className="field" style={{ margin: 0 }}>
          <span className="label tiny">Amount ($)</span>
          <input className="input" name="amount" inputMode="decimal" style={{ width: 110 }} />
        </label>
        <label className="field grow" style={{ margin: 0 }}>
          <span className="label tiny">Note (optional)</span>
          <input className="input" name="note" maxLength={300} />
        </label>
      </div>
      <SubmitButton className="btn btn-sm" pendingText="Sending…">
        Request cash refund
      </SubmitButton>
    </ActionForm>
  );
}

export function BugForm({ page }: { page: string }) {
  return (
    <ActionForm action={bugReportAction} className="card stack">
      <input type="hidden" name="page" value={page} />
      <label className="field">
        <span className="label">What went wrong?</span>
        <textarea className="textarea" name="detail" maxLength={1500} style={{ minHeight: 140 }} placeholder="What you did, what you expected, what happened instead." />
        <span className="hint">Please do not include passwords. We read every report.</span>
      </label>
      <SubmitButton pendingText="Sending…">Send report</SubmitButton>
    </ActionForm>
  );
}
