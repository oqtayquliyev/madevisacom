// Everything the daily job does, in one place so it can be tested. Each step is independent: one failing
// does not stop the others, and every step is safe to run twice.
import { getDb, nowIso } from './db.ts';
import { autoApproveStale, advanceDisputes } from './takes.ts';
import { extendEmptyTables, settleExpiredTables } from './settlement.ts';
import { runReminders } from './workflow.ts';
import { checkCreatorHealth } from './records.ts';
import { purgeStaleUploads } from './uploads.ts';
import { purgeOldKeys } from './idempotency.ts';
import { logError } from './errors.ts';

export async function runDaily(now = new Date()): Promise<Record<string, unknown>> {
  const out: Record<string, unknown> = {};
  const step = async (name: string, fn: () => Promise<unknown>) => {
    try {
      out[name] = await fn();
    } catch (err) {
      out[name] = 'failed';
      await logError(err, `cron:${name}`);
    }
  };
  // Order matters: lapsed holds free their seats before the empty-table check; extension before settlement.
  await step('reminders', () => runReminders(now));
  await step('autoApproved', () => autoApproveStale(now));
  await step('disputes', () => advanceDisputes(now));
  await step('extended', () => extendEmptyTables(now));
  await step('settled', () => settleExpiredTables(now));
  await step('creatorsWarned', () => checkCreatorHealth(now));
  await step('housekeeping', async () => {
    const db = await getDb();
    const iso = nowIso(now);
    await db.run('DELETE FROM sessions WHERE expires_at <= ?', [iso]);
    await db.run('DELETE FROM email_tokens WHERE expires_at <= ?', [iso]);
    await db.run('DELETE FROM rate_limits WHERE window_start < ?', [Math.floor(now.getTime() / 1000) - 86_400]);
    await db.run('DELETE FROM match_alert_log WHERE created_at < ?', [nowIso(new Date(now.getTime() - 60 * 86_400_000))]);
    return { uploads: await purgeStaleUploads(now), keys: await purgeOldKeys(now) };
  });
  return out;
}
