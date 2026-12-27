import Link from 'next/link';
import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/session.ts';

export const metadata: Metadata = { title: 'Admin', robots: { index: false } };
export const dynamic = 'force-dynamic';

const LINKS = [
  ['/admin', 'Overview'],
  ['/admin/review', 'Review queue'],
  ['/admin/lab', 'Test lab'],
  ['/admin/pricing', 'Pricing'],
  ['/admin/gumroad', 'Gumroad setup'],
  ['/admin/tables', 'Tables'],
  ['/admin/users', 'Users'],
  ['/admin/disputes', 'Disputes & flags'],
  ['/admin/signals', 'Integrity signals'],
  ['/admin/payouts', 'Payouts'],
  ['/admin/payments', 'Payments & refunds'],
  ['/admin/reports', 'Reports'],
  ['/admin/errors', 'Errors'],
  ['/admin/human', 'Human Advantage'],
  ['/admin/trace', 'TRACE & HIQ'],
  ['/admin/audit', 'Audit log'],
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="wrap section">
      <nav className="tabs" aria-label="Admin" style={{ marginBottom: 24 }}>
        {LINKS.map(([href, label]) => (
          <Link key={href} className="tab" href={href}>
            {label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
