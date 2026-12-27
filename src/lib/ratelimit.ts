// Fixed-window rate limiter stored in the database so it works across
// serverless instances. Bucket keys are keyed hashes, never raw IP addresses.
import { getDb } from './db.ts';

export interface RateResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export async function hitRateLimit(bucket: string, limit: number, windowSeconds: number, now = Date.now()): Promise<RateResult> {
  const db = await getDb();
  const windowStart = Math.floor(now / 1000 / windowSeconds) * windowSeconds;
  const row = await db.get<{ count: number }>(
    `INSERT INTO rate_limits (bucket, window_start, count) VALUES (?, ?, 1)
     ON CONFLICT (bucket, window_start) DO UPDATE SET count = rate_limits.count + 1
     RETURNING count`,
    [bucket, windowStart],
  );
  const count = Number(row?.count ?? 1);
  // Opportunistic cleanup of old windows.
  if (Math.random() < 0.02) await db.run('DELETE FROM rate_limits WHERE window_start < ?', [windowStart - 86_400]);
  const allowed = count <= limit;
  return {
    allowed,
    remaining: Math.max(0, limit - count),
    retryAfterSeconds: allowed ? 0 : windowStart + windowSeconds - Math.floor(now / 1000),
  };
}
