import type { Metadata } from 'next';
import { resetAction } from '@/app/actions/auth.ts';
import { ActionForm, SubmitButton } from '@/components/FormKit.tsx';
import { AuthCard } from '@/components/AuthCard.tsx';

export const metadata: Metadata = { title: 'Choose a new password', robots: { index: false } };

export default async function Reset({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <AuthCard title="Choose a new password" sub="This signs you out everywhere else.">
      <ActionForm action={resetAction}>
        <input type="hidden" name="token" value={token ?? ''} />
        <label className="field">
          <span className="label">New password</span>
          <input className="input" type="password" name="password" autoComplete="new-password" minLength={10} maxLength={200} required />
          <span className="hint">At least 10 characters.</span>
        </label>
        <div style={{ marginTop: 20 }}>
          <SubmitButton className="btn btn-ember btn-block" pendingText="Saving…">
            Save and sign in
          </SubmitButton>
        </div>
      </ActionForm>
    </AuthCard>
  );
}
