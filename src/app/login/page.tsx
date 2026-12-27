import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { currentUser, safeNext } from '@/lib/session.ts';
import { loginAction } from '@/app/actions/auth.ts';
import { ActionForm, SubmitButton } from '@/components/FormKit.tsx';
import { IntentChoice, nextForSide } from '@/components/IntentChoice.tsx';
import { AuthCard, AuthSwitch, GoogleButton } from '@/components/AuthCard.tsx';

export const metadata: Metadata = { title: 'Sign in' };
export const dynamic = 'force-dynamic';

const ERRORS: Record<string, string> = {
  google_off: 'Google sign-in is not switched on yet. Use email for now.',
  google_state: 'The Google sign-in expired. Try again.',
  google_failed: 'Google did not confirm the sign-in. Try again.',
  google_unverified: 'Your Google account’s email is not verified, so we cannot link it.',
  banned: 'This account has been suspended.',
  slow: 'Too many attempts. Wait a few minutes.',
};

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; error?: string; as?: string }> }) {
  const sp = await searchParams;
  const as = sp.as === 'pro' || sp.as === 'client' ? sp.as : '';
  const next = nextForSide(as, safeNext(sp.next));
  if (await currentUser()) redirect(next);
  return (
    <AuthCard title="Welcome back" sub="Sign in to your projects and seats.">
      <IntentChoice base="/login" as={as} next={next} />
      {sp.error && ERRORS[sp.error] ? (
        <p className="notice notice-bad small" style={{ marginBottom: 16 }}>
          {ERRORS[sp.error]}
        </p>
      ) : null}
      <GoogleButton next={next} label="Continue with Google" />
      <div className="divider">or with email</div>
      <ActionForm action={loginAction}>
        <input type="hidden" name="next" value={next} />
        <label className="field">
          <span className="label">Email</span>
          <input className="input" type="email" name="email" autoComplete="email" maxLength={254} required />
        </label>
        <label className="field">
          <span className="label" style={{ display: 'flex', justifyContent: 'space-between' }}>
            Password
            <Link href="/forgot" className="small muted" style={{ fontWeight: 500 }}>
              Forgot it?
            </Link>
          </span>
          <input className="input" type="password" name="password" autoComplete="current-password" maxLength={200} required />
        </label>
        <div style={{ marginTop: 20 }}>
          <SubmitButton className="btn btn-ember btn-block btn-lg" pendingText="Signing in…">
            Sign in
          </SubmitButton>
        </div>
      </ActionForm>
      <AuthSwitch>
        New here?{' '}
        <Link className="link" href={`/signup${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`}>
          Create an account
        </Link>
      </AuthSwitch>
    </AuthCard>
  );
}
