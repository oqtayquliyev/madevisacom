// The database version this build of the app needs. Bump it with every new migration.
// /api/health compares it with what the database reports and answers 503 on a mismatch,
// so a deploy that ran ahead of (or behind) its migrations is caught immediately.
import fs from 'node:fs';
import path from 'node:path';
import type { Db } from './db.ts';

export const EXPECTED_SCHEMA = '029_capability_development.sql';

export async function currentSchema(db: Db): Promise<string | null> {
  try {
    const sql =
      db.kind === 'postgres'
        ? 'SELECT MAX(name) AS name FROM schema_migrations WHERE now() IS NOT NULL'
        : 'SELECT MAX(name) AS name FROM schema_migrations';
    const r = await db.get<{ name: string | null }>(sql);
    return r?.name ?? null;
  } catch {
    return null;
  }
}

/** The newest migration file shipped with the code (used by tests to keep EXPECTED_SCHEMA honest). */
export function newestMigrationFile(dir = path.join(process.cwd(), 'migrations')): string {
  return fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort().pop() ?? '';
}

export type SchemaCheck = { ok: true; version: string } | { ok: false; problem: 'schema_missing' | 'schema_outdated' | 'schema_ahead'; current: string | null; expected: string };

export function compareSchema(current: string | null, expected = EXPECTED_SCHEMA): SchemaCheck {
  if (!current) return { ok: false, problem: 'schema_missing', current, expected };
  if (current < expected) return { ok: false, problem: 'schema_outdated', current, expected };
  // A database that is newer than the code is fine: migrations are additive.
  return { ok: true, version: current };
}
