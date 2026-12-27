import { currentUser } from '@/lib/session.ts';
import { exportAccount } from '@/lib/records.ts';
import { hitRateLimit } from '@/lib/ratelimit.ts';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await currentUser();
  if (!user) return new Response('Sign in first.', { status: 401 });
  if (!(await hitRateLimit(`export:${user.id}`, 5, 3600)).allowed) return new Response('Too many downloads. Try again later.', { status: 429 });
  const data = await exportAccount(user.id);
  if (!data) return new Response('Not found.', { status: 404 });
  return new Response(JSON.stringify(data, null, 2), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'content-disposition': 'attachment; filename="whoismoth-my-data.json"', 'cache-control': 'no-store' },
  });
}
