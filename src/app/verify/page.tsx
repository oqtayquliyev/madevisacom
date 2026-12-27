import type { Metadata } from 'next';
import { verifyAction } from '@/app/actions/auth.ts';
import { ActionForm, SubmitButton } from '@/components/FormKit.tsx';
import { AuthCard } from '@/components/AuthCard.tsx';

export const metadata: Metadata = { title: 'Confirm your email', robots: { index: false } };

// Confirmation needs a click (a POST), so link scanners that prefetch emails cannot use up the token.
export default async function Verify({ searchParams }: { searchParams: Promise<{ token?: string; next?: string }> }) {
  const { token, next } = await searchParams;
  return (
    <AuthCard title="Confirm your email">
      <ActionForm action={verifyAction}>
        <input type="hidden" name="token" value={token ?? ''} />
        <input type="hidden" name="next" value={next ?? '/'} />
        <SubmitButton className="btn btn-ember btn-block btn-lg" pendingText="Confirming…">
          Confirm and sign in
        </SubmitButton>
      </ActionForm>
    </AuthCard>
  );
}
