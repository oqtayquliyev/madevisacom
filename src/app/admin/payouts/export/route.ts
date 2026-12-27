// Weekly payout batch as CSV. Admin only. Details are decrypted for this file, so every export is written to the audit log.
import { currentUser, isAdmin } from '@/lib/session.ts';
import { weeklyCsv } from '@/lib/payouts.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await currentUser();
  if (!user || !(await isAdmin(user))) return new Response('Not found', { status: 404 });
  const csv = await weeklyCsv(user.id);
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="whoismoth-payouts-${new Date().toISOString().slice(0, 10)}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
