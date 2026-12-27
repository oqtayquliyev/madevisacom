// Database access behind one small async interface, with two drivers:
//   * Postgres (Supabase) when DATABASE_URL is set — used on Vercel.
//   * SQLite (Node's built-in node:sqlite) otherwise — local development and tests.
// All SQL in this codebase is written in the common subset both understand,
// with `?` placeholders (converted to $1, $2… for Postgres).
// Server-only: never import this from a client component.
import fs from 'node:fs';
import path from 'node:path';

export interface Db {
  kind: 'postgres' | 'sqlite';
  all<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  get<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | undefined>;
  /** Executes a statement and returns the number of affected rows. */
  run(sql: string, params?: unknown[]): Promise<number>;
  tx<T>(fn: (db: Db) => Promise<T>): Promise<T>;
}

// ---------- SQLite ----------

// Minimal shape of node:sqlite's DatabaseSync (kept local so builds don't depend on its typings).
interface DatabaseSync {
  exec(sql: string): void;
  prepare(sql: string): {
    all(...params: unknown[]): Record<string, unknown>[];
    get(...params: unknown[]): Record<string, unknown> | undefined;
    run(...params: unknown[]): { changes: number | bigint };
  };
}

function sqliteAdapter(raw: DatabaseSync): Db {
  let chain: Promise<unknown> = Promise.resolve();
  const norm = (params: unknown[]) => params.map((p) => (typeof p === 'boolean' ? (p ? 1 : 0) : p === undefined ? null : p));
  const base: Omit<Db, 'tx'> = {
    kind: 'sqlite',
    async all<T>(sql: string, params: unknown[] = []) {
      return raw.prepare(sql).all(...norm(params)).map((r) => ({ ...r })) as T[];
    },
    async get<T>(sql: string, params: unknown[] = []) {
      const row = raw.prepare(sql).get(...norm(params));
      return (row ? { ...row } : undefined) as T | undefined;
    },
    async run(sql: string, params: unknown[] = []) {
      return Number(raw.prepare(sql).run(...norm(params)).changes);
    },
  };
  const db: Db = {
    ...base,
    // One connection: serialize transactions so concurrent callers cannot interleave.
    tx<T>(fn: (d: Db) => Promise<T>): Promise<T> {
      const next = chain.then(async () => {
        raw.exec('BEGIN IMMEDIATE');
        try {
          const out = await fn(db);
          raw.exec('COMMIT');
          return out;
        } catch (err) {
          raw.exec('ROLLBACK');
          throw err;
        }
      });
      chain = next.catch(() => undefined);
      return next;
    },
  };
  return db;
}

function openSqlite(file: string): DatabaseSync {
  const load = (process as unknown as { getBuiltinModule?: (id: string) => unknown }).getBuiltinModule;
  if (!load) throw new Error('Local SQLite needs Node 22.13+. In production, set DATABASE_URL.');
  const sqlite = load('node:sqlite') as { DatabaseSync: new (file: string) => DatabaseSync };
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const raw = new sqlite.DatabaseSync(file);
  raw.exec('PRAGMA foreign_keys = ON;');
  if (file !== ':memory:') raw.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
  return raw;
}

export function migrateSqlite(raw: DatabaseSync, dir = path.join(process.cwd(), 'migrations')): string[] {
  raw.exec('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)');
  const applied = new Set((raw.prepare('SELECT name FROM schema_migrations').all() as { name: string }[]).map((r) => r.name));
  const ran: string[] = [];
  // Foreign keys are off while migrating (a table rebuild drops and renames tables), then checked and switched back on.
  raw.exec('PRAGMA foreign_keys = OFF');
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    if (applied.has(file)) continue;
    raw.exec('BEGIN');
    try {
      raw.exec(fs.readFileSync(path.join(dir, file), 'utf8'));
      raw.prepare('INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)').run(file, nowIso());
      raw.exec('COMMIT');
    } catch (e) {
      raw.exec('ROLLBACK');
      throw e;
    }
    ran.push(file);
  }
  const broken = raw.prepare('PRAGMA foreign_key_check').all();
  raw.exec('PRAGMA foreign_keys = ON');
  if (broken.length) throw new Error(`Migration left ${broken.length} broken foreign key reference(s).`);
  return ran;
}

// ---------- Postgres (Supabase) ----------

const g = globalThis as unknown as { __wmDb?: Promise<Db>; __wmDbRoot?: import('postgres').Sql };

type Sql = import('postgres').Sql;
type TxSql = import('postgres').TransactionSql;

export function toPg(sql: string): string {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
}

// Every Postgres query has a hard time limit. Without one, a single dead connection (for example a socket left
// behind when Vercel paused a function mid-query, or a query waiting on a lock) makes every later request on that
// instance wait until Vercel kills it with a 504. On timeout we cancel the query; if it still hasn't settled shortly
// after, the connection is dead, so the whole pool is closed and the next request opens fresh connections.
//   WM_DB_TIMEOUT_MS  per-query limit in ms (default 4000; 0 disables, which the build scripts use)
// A read (SELECT) outside a transaction that hits a dead connection is retried once on a fresh pool, so the person
// never sees it. Writes are never retried automatically.
export class DbTimeoutError extends Error {
  constructor(ms: number, text: string) {
    super(`Database query took longer than ${ms} ms: ${text.replace(/\s+/g, ' ').slice(0, 80)}`);
    this.name = 'DbTimeoutError';
  }
}

function limitMs(): number {
  const v = Number(process.env.WM_DB_TIMEOUT_MS ?? 4000);
  return Number.isFinite(v) && v >= 0 ? v : 4000;
}

function resetPool(root: Sql, why: string) {
  if (g.__wmDbRoot !== root) return; // already replaced
  console.error(`[db] closing the connection pool and reconnecting: ${why}`);
  g.__wmDb = undefined;
  g.__wmDbRoot = undefined;
  root.end({ timeout: 0 }).catch(() => undefined);
}

function guard<T>(q: Promise<T> & { cancel?: () => void }, ms: number, text: string, root: Sql): Promise<T> {
  if (!ms) return q;
  let settled = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const done = q.finally(() => {
    settled = true;
    if (timer) clearTimeout(timer);
  });
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      try {
        q.cancel?.();
      } catch {
        /* ignore */
      }
      // A query this slow almost always sits on a dead socket (a paused function's). Start over with fresh connections.
      if (!settled) resetPool(root, `query timed out after ${ms} ms: ${text.replace(/\s+/g, ' ').slice(0, 60)}`);
      reject(new DbTimeoutError(ms, text));
    }, ms);
  });
  done.catch(() => undefined);
  return Promise.race([done, timeout]);
}

const CONN_ERRORS = new Set(['CONNECTION_ENDED', 'CONNECTION_CLOSED', 'CONNECTION_DESTROYED', 'CONNECT_TIMEOUT', 'ECONNRESET', 'EPIPE', 'ETIMEDOUT', '57P01', '08006', '08003']);
const isRead = (text: string) => /^\s*(select|with)\b/i.test(text) && !/\b(insert|update|delete|for\s+update)\b/i.test(text);
const retryable = (err: unknown) =>
  err instanceof DbTimeoutError || CONN_ERRORS.has(String((err as { code?: unknown })?.code ?? '')) || /write after end|connection.*(closed|ended|terminated)/i.test(String((err as Error)?.message ?? ''));

type Rows = import('postgres').RowList<Record<string, unknown>[]>;

function pgAdapter(sql: Sql | TxSql, root: Sql): Db {
  const inTx = sql !== root;
  // No parameters → simple protocol, which also allows multi-statement migrations.
  const once = (text: string, params: unknown[]) =>
    guard(
      (params.length ? sql.unsafe(toPg(text), params.map((p) => (p === undefined ? null : p)) as never[]) : sql.unsafe(text)) as never,
      limitMs(),
      text,
      root,
    ) as Promise<Rows>;
  const exec = async (text: string, params: unknown[]): Promise<Rows> => {
    try {
      return await once(text, params);
    } catch (err) {
      if (inTx || !limitMs() || !isRead(text) || !retryable(err)) throw err;
      resetPool(root, `retrying a read on fresh connections (${(err as Error).message.slice(0, 80)})`);
      const fresh = (await getDb()) as Db & { __once?: (t: string, p: unknown[]) => Promise<Rows> };
      if (!fresh.__once) throw err;
      return fresh.__once(text, params);
    }
  };
  const db: Db & { __once: typeof once } = {
    kind: 'postgres',
    __once: once,
    async all<T>(text: string, params: unknown[] = []) {
      return (await exec(text, params)) as unknown as T[];
    },
    async get<T>(text: string, params: unknown[] = []) {
      const rows = await exec(text, params);
      return rows[0] as T | undefined;
    },
    async run(text: string, params: unknown[] = []) {
      const res = await exec(text, params);
      return res.count;
    },
    async tx<T>(fn: (d: Db) => Promise<T>): Promise<T> {
      const ms = limitMs();
      const p = root.begin((t) => fn(pgAdapter(t, root))) as Promise<T>;
      if (!ms) return p;
      // A transaction left open holds its locks and blocks every page touching those tables. If one runs far too
      // long, close the pool: the server then rolls the transaction back and releases the locks.
      let timer: ReturnType<typeof setTimeout> | undefined;
      const limit = ms * 5;
      return Promise.race([
        p.finally(() => timer && clearTimeout(timer)),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => {
            resetPool(root, `transaction ran longer than ${limit} ms`);
            reject(new DbTimeoutError(limit, 'transaction'));
          }, limit);
        }),
      ]);
    },
  };
  return db;
}

async function openPostgres(url: string, perRequest = false, viaHyperdrive = false): Promise<Db> {
  const { default: postgres } = await import('postgres');
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
  const options: Record<string, unknown> = {
    // Hyperdrive makes the encrypted connection to Supabase itself; the Worker talks to Hyperdrive without TLS.
    ssl: local || viaHyperdrive ? false : 'require',
    ...(viaHyperdrive ? { fetch_types: false } : {}),
    prepare: false, // required by Supabase's transaction pooler (port 6543)
    max: perRequest ? 2 : 5,
    idle_timeout: 10, // drop idle sockets quickly: a paused function's sockets are often dead when it wakes up
    max_lifetime: 60 * 5,
    connect_timeout: 5,
    // Counts and sums come back as int8/numeric; parse them as JS numbers.
    types: {
      bigint: { to: 20, from: [20, 1700], serialize: (x: number) => String(x), parse: (x: string) => Number(x) },
    },
  };
  const sql = postgres(url, options as never) as unknown as Sql;
  if (!perRequest) g.__wmDbRoot = sql;
  const db = pgAdapter(sql, sql);
  const { ensurePostgresSchema } = await import('./pgAutoMigrate.ts');
  await ensurePostgresSchema(db);
  return db;
}

// ---------- Cloudflare Workers (optional fallback) ----------
// On Node.js / Cloud Run / Vercel deployments, getDb() uses Postgres (DATABASE_URL) or local SQLite (data/madevisa.db).
const inWorker = typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers';

async function workerDb(): Promise<Db> {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) throw new Error('No database configured. Set DATABASE_URL in your environment variables.');
  return openPostgres(url, true, false);
}

// ---------- Singleton ----------


export function getDb(): Promise<Db> {
  if (inWorker) return workerDb();
  if (!g.__wmDb) {
    const url = process.env.DATABASE_URL?.trim();
    g.__wmDb = url
      ? openPostgres(url)
      : Promise.resolve().then(() => {
          const raw = openSqlite(process.env.DATABASE_PATH || path.join(process.cwd(), 'data', 'madevisa.db'));
          migrateSqlite(raw);
          return sqliteAdapter(raw);
        });
    g.__wmDb.catch(() => {
      g.__wmDb = undefined; // retry on the next request
    });
  }
  return g.__wmDb;
}

/** Test helper: a fresh, migrated in-memory SQLite database installed as the singleton. */
export function useTestDb(): Db {
  const raw = openSqlite(':memory:');
  migrateSqlite(raw);
  const db = sqliteAdapter(raw);
  g.__wmDb = Promise.resolve(db);
  return db;
}

export function nowIso(date = new Date()): string {
  return date.toISOString();
}
