import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { currentUser, safeNext } from '@/lib/session.ts';
import { signupAction } from '@/app/actions/auth.ts';
import { ActionForm, SubmitButton } from '@/components/FormKit.tsx';
import { Turnstile } from '@/components/Turnstile.tsx';
import { env } from '@/lib/env.ts';
import { IntentChoice, nextForSide } from '@/components/IntentChoice.tsx';
import { AuthCard, AuthSwitch, GoogleButton } from '@/components/AuthCard.tsx';

export const metadata: Metadata = { title: 'Create your account' };
export const dynamic = 'force-dynamic';

export default async function Signup({ searchParams }: { searchParams: Promise<{ next?: string; as?: string }> }) {
  const sp = await searchParams;
  const as = sp.as === 'pro' || sp.as === 'client' ? sp.as : '';
  const next = nextForSide(as, safeNext(sp.next));
  if (await currentUser()) redirect(next);
  return (
    <AuthCard title="Create your account" sub="One account to hire a team or join one.">
      <IntentChoice base="/signup" as={as} next={next} />
      <GoogleButton next={next} label="Sign up with Google" />
      <div className="divider">or with email</div>
      <ActionForm action={signupAction}>
        <input type="hidden" name="next" value={next} />
        <label className="field">
          <span className="label">Name</span>
          <input className="input" name="name" autoComplete="name" maxLength={60} required />
        </label>
        <label className="field">
          <span className="label">Email</span>
          <input className="input" type="email" name="email" autoComplete="email" maxLength={254} required />
        </label>
        <label className="field">
          <span className="label">Password</span>
          <input className="input" type="password" name="password" autoComplete="new-password" minLength={10} maxLength={200} required />
          <span className="hint">At least 10 characters.</span>
        </label>
        <Turnstile siteKey={env().turnstile?.siteKey ?? null} />
        <div style={{ marginTop: 20 }}>
          <SubmitButton className="btn btn-ember btn-block btn-lg" pendingText="Creating…">
            Create account
          </SubmitButton>
        </div>
        <p className="tiny muted" style={{ marginTop: 12 }}>
          By signing up you agree to the <Link className="link" href="/terms">Terms</Link> and <Link className="link" href="/guidelines">reviewer rules</Link>.
        </p>
      </ActionForm>
      <AuthSwitch>
        Already have an account?{' '}
        <Link className="link" href={`/login?next=${encodeURIComponent(next)}`}>
          Sign in
        </Link>
      </AuthSwitch>
    </AuthCard>
  );
}
