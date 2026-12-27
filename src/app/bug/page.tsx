import type { Metadata } from 'next';
import { BugForm } from '@/components/AccountForms.tsx';

export const metadata: Metadata = { title: 'Report a bug' };

export default async function Bug({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page } = await searchParams;
  return (
    <div className="wrap wrap-narrow section stack">
      <h1 className="h2">Report a bug</h1>
      <p className="muted">Something broken or confusing? Tell us what happened. If you saw an error code (a “Digest”), include it.</p>
      <BugForm page={(page ?? '').slice(0, 200)} />
    </div>
  );
}
