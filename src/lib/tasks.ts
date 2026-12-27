// Extra tasks on a table. The seats are the funded jobs; the client can add more tasks later, give them a
// due date, hand them to one of the seats, and set or change the planned payment whenever they like.
// The planned payment is a number both people can see and agree on: it is not part of the funded pool.
import { getDb, nowIso } from './db.ts';
import { randomId } from './crypto.ts';
import { notify } from './notify.ts';
import { audit } from './audit.ts';

export const TASK_STATUSES = ['todo', 'doing', 'review', 'done'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];
export const MAX_TASKS = 40;
export const MAX_TASK_CENTS = 500_000;

export interface TaskRow {
  id: string;
  product_id: string;
  seat_id: string | null;
  title: string;
  details: string;
  due_at: string | null;
  reward_cents: number;
  status: TaskStatus;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface TaskInput {
  title?: unknown;
  details?: unknown;
  dueAt?: unknown;
  seatId?: unknown;
  rewardCents?: unknown;
  status?: unknown;
}
export type TaskResult = { ok: true; task: TaskRow } | { ok: false; error: string };

const isStatus = (v: unknown): v is TaskStatus => typeof v === 'string' && (TASK_STATUSES as readonly string[]).includes(v);

function cleanText(v: unknown, min: number, max: number): string | null {
  if (typeof v !== 'string') return min === 0 ? '' : null;
  const s = v.replace(/\r\n/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim();
  return s.length >= min && s.length <= max ? s : null;
}

/** 'YYYY-MM-DD' or '' / null. Anything else is rejected. Returns undefined when invalid. */
export function cleanDue(v: unknown, now = new Date()): string | null | undefined {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return undefined;
  const t = Date.parse(`${v}T00:00:00Z`);
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== v) return undefined;
  if (t > now.getTime() + 400 * 86_400_000 || t < now.getTime() - 3 * 86_400_000) return undefined;
  return v;
}

export function cleanCents(v: unknown): number | null {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  if (typeof n !== 'number' || !Number.isFinite(n) || !Number.isInteger(n) || n < 0 || n > MAX_TASK_CENTS) return null;
  return n;
}

export async function listTasks(productId: string): Promise<TaskRow[]> {
  const db = await getDb();
  return db.all<TaskRow>('SELECT * FROM product_tasks WHERE product_id = ? ORDER BY position ASC, created_at ASC', [productId]);
}

async function seatOk(productId: string, seatId: unknown): Promise<string | null | undefined> {
  if (seatId === null || seatId === undefined || seatId === '') return null;
  if (typeof seatId !== 'string') return undefined;
  const db = await getDb();
  const s = await db.get<{ id: string }>('SELECT id FROM seats WHERE id = ? AND product_id = ?', [seatId, productId]);
  return s ? s.id : undefined;
}

async function productFor(productId: string) {
  const db = await getDb();
  return db.get<{ id: string; owner_id: string; slug: string; name: string; status: string }>('SELECT id, owner_id, slug, name, status FROM products WHERE id = ?', [productId]);
}

async function tellAssignee(seatId: string | null, productName: string, slug: string, title: string) {
  if (!seatId) return;
  const db = await getDb();
  const s = await db.get<{ judge_id: string | null }>('SELECT judge_id FROM seats WHERE id = ?', [seatId]);
  if (s?.judge_id) await notify(s.judge_id, `A task was given to your seat at ${productName}: ${title}`, `/p/${slug}`);
}

export async function addTask(userId: string, admin: boolean, productId: string, input: TaskInput, now = new Date()): Promise<TaskResult> {
  const p = await productFor(productId);
  if (!p || p.status === 'hidden') return { ok: false, error: 'Table not found.' };
  if (p.owner_id !== userId && !admin) return { ok: false, error: 'Only the client can add tasks.' };
  const title = cleanText(input.title, 2, 80);
  if (!title) return { ok: false, error: 'Give the task a short title (2 to 80 characters).' };
  const details = cleanText(input.details, 0, 400);
  if (details === null) return { ok: false, error: 'Details can be 400 characters at most.' };
  const due = cleanDue(input.dueAt, now);
  if (due === undefined) return { ok: false, error: 'Pick a due date within the next year.' };
  const cents = input.rewardCents === undefined || input.rewardCents === '' ? 0 : cleanCents(input.rewardCents);
  if (cents === null) return { ok: false, error: 'The payment must be between $0 and $5,000.' };
  const seatId = await seatOk(productId, input.seatId);
  if (seatId === undefined) return { ok: false, error: 'That seat is not at this table.' };
  const db = await getDb();
  const count = await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM product_tasks WHERE product_id = ?', [productId]);
  if (Number(count?.n ?? 0) >= MAX_TASKS) return { ok: false, error: `A table can have ${MAX_TASKS} tasks at most.` };
  const next = await db.get<{ m: number | null }>('SELECT MAX(position) AS m FROM product_tasks WHERE product_id = ?', [productId]);
  const id = randomId();
  const at = nowIso(now);
  await db.run('INSERT INTO product_tasks (id, product_id, seat_id, title, details, due_at, reward_cents, status, position, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [
    id,
    productId,
    seatId,
    title,
    details ?? '',
    due,
    cents,
    'todo',
    Number(next?.m ?? -1) + 1,
    at,
    at,
  ]);
  await audit('task.added', userId, { productId, taskId: id, cents }, db);
  await tellAssignee(seatId, p.name, p.slug, title);
  const row = (await db.get<TaskRow>('SELECT * FROM product_tasks WHERE id = ?', [id]))!;
  return { ok: true, task: row };
}

/** The client may change anything. The person seated at the task's seat may only move it between to do, doing and review. */
export async function updateTask(userId: string, admin: boolean, taskId: string, patch: TaskInput, now = new Date()): Promise<TaskResult> {
  const db = await getDb();
  const t = await db.get<TaskRow>('SELECT * FROM product_tasks WHERE id = ?', [taskId]);
  if (!t) return { ok: false, error: 'Task not found.' };
  const p = await productFor(t.product_id);
  if (!p || p.status === 'hidden') return { ok: false, error: 'Table not found.' };
  const owner = p.owner_id === userId || admin;
  let assignee = false;
  if (!owner && t.seat_id) {
    const s = await db.get<{ judge_id: string | null }>('SELECT judge_id FROM seats WHERE id = ?', [t.seat_id]);
    assignee = Boolean(s?.judge_id && s.judge_id === userId);
  }
  if (!owner && !assignee) return { ok: false, error: 'Only the client or the person on this task can change it.' };

  const next = { ...t };
  if (patch.status !== undefined) {
    if (!isStatus(patch.status)) return { ok: false, error: 'Unknown status.' };
    if (!owner && patch.status === 'done') return { ok: false, error: 'Only the client can mark a task done.' };
    next.status = patch.status;
  }
  if (owner) {
    if (patch.title !== undefined) {
      const v = cleanText(patch.title, 2, 80);
      if (!v) return { ok: false, error: 'Give the task a short title (2 to 80 characters).' };
      next.title = v;
    }
    if (patch.details !== undefined) {
      const v = cleanText(patch.details, 0, 400);
      if (v === null) return { ok: false, error: 'Details can be 400 characters at most.' };
      next.details = v;
    }
    if (patch.dueAt !== undefined) {
      const v = cleanDue(patch.dueAt, now);
      if (v === undefined) return { ok: false, error: 'Pick a due date within the next year.' };
      next.due_at = v;
    }
    if (patch.rewardCents !== undefined) {
      const v = patch.rewardCents === '' ? 0 : cleanCents(patch.rewardCents);
      if (v === null) return { ok: false, error: 'The payment must be between $0 and $5,000.' };
      next.reward_cents = v;
    }
    if (patch.seatId !== undefined) {
      const v = await seatOk(t.product_id, patch.seatId);
      if (v === undefined) return { ok: false, error: 'That seat is not at this table.' };
      next.seat_id = v;
    }
  }
  await db.run('UPDATE product_tasks SET title = ?, details = ?, due_at = ?, reward_cents = ?, seat_id = ?, status = ?, updated_at = ? WHERE id = ?', [
    next.title,
    next.details,
    next.due_at,
    next.reward_cents,
    next.seat_id,
    next.status,
    nowIso(now),
    taskId,
  ]);
  if (next.seat_id !== t.seat_id) await tellAssignee(next.seat_id, p.name, p.slug, next.title);
  if (next.reward_cents !== t.reward_cents && next.seat_id) {
    const s = await db.get<{ judge_id: string | null }>('SELECT judge_id FROM seats WHERE id = ?', [next.seat_id]);
    if (s?.judge_id) await notify(s.judge_id, `The planned payment for “${next.title}” at ${p.name} changed.`, `/p/${p.slug}`);
  }
  await audit('task.updated', userId, { productId: t.product_id, taskId }, db);
  return { ok: true, task: (await db.get<TaskRow>('SELECT * FROM product_tasks WHERE id = ?', [taskId]))! };
}

export async function deleteTask(userId: string, admin: boolean, taskId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const db = await getDb();
  const t = await db.get<TaskRow>('SELECT * FROM product_tasks WHERE id = ?', [taskId]);
  if (!t) return { ok: false, error: 'Task not found.' };
  const p = await productFor(t.product_id);
  if (!p || (p.owner_id !== userId && !admin)) return { ok: false, error: 'Only the client can remove tasks.' };
  await db.run('DELETE FROM product_tasks WHERE id = ?', [taskId]);
  await audit('task.deleted', userId, { productId: t.product_id, taskId }, db);
  return { ok: true };
}

/** What a viewer may see of a task. The planned payment is for the client and the person on the task only. */
export function maskTask(t: TaskRow, canSeeMoney: boolean): TaskRow {
  return canSeeMoney ? t : { ...t, reward_cents: 0 };
}

// ---------- brand ----------
export interface BrandInput {
  logoId?: unknown;
  color?: unknown;
  approveSeats?: unknown;
}

export const BRAND_COLOR = /^#[0-9a-fA-F]{6}$/;

export async function setBrand(userId: string, admin: boolean, productId: string, input: BrandInput): Promise<{ ok: true } | { ok: false; error: string }> {
  const db = await getDb();
  const p = await db.get<{ owner_id: string; logo_id: string | null; brand_color: string; approve_seats: number }>('SELECT owner_id, logo_id, brand_color, approve_seats FROM products WHERE id = ?', [productId]);
  if (!p) return { ok: false, error: 'Table not found.' };
  if (p.owner_id !== userId && !admin) return { ok: false, error: 'Only the client can change the brand.' };
  let logo = p.logo_id;
  if (input.logoId !== undefined) {
    if (input.logoId === null || input.logoId === '') logo = null;
    else if (typeof input.logoId !== 'string') return { ok: false, error: 'That logo is not available. Upload it again.' };
    else if (input.logoId !== p.logo_id) {
      const up = await db.get<{ id: string }>("SELECT id FROM uploads WHERE id = ? AND owner_id = ? AND (attached = 0 OR purpose = 'logo')", [input.logoId, p.owner_id]);
      if (!up) return { ok: false, error: 'That logo is no longer available. Upload it again.' };
      await db.run('UPDATE uploads SET attached = 1 WHERE id = ?', [up.id]);
      logo = up.id;
    }
  }
  let color = p.brand_color;
  if (input.color !== undefined) {
    if (input.color === '' || input.color === null) color = '';
    else if (typeof input.color === 'string' && BRAND_COLOR.test(input.color)) color = input.color.toLowerCase();
    else return { ok: false, error: 'Pick a colour.' };
  }
  const approve = input.approveSeats === undefined ? p.approve_seats : input.approveSeats ? 1 : 0;
  await db.run('UPDATE products SET logo_id = ?, brand_color = ?, approve_seats = ?, updated_at = ? WHERE id = ?', [logo, color, approve, nowIso(), productId]);
  await audit('table.brand', userId, { productId }, db);
  return { ok: true };
}
