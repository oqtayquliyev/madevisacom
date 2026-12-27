import Link from 'next/link';
import type { Metadata } from 'next';
import { AuthCard } from '@/components/AuthCard.tsx';

export const metadata: Metadata = { title: 'Check your email' };

export default function CheckEmail() {
  return (
    <AuthCard title="Check your email" sub="We sent you a link to confirm your address. It works once and expires in 48 hours.">
      <p className="small" style={{ color: 'var(--ink-2)' }}>
        Nothing arrived after a few minutes? Check spam, or{' '}
        <Link className="link" href="/login">
          sign in
        </Link>{' '}
        and we will send a fresh link.
      </p>
    </AuthCard>
  );
}
