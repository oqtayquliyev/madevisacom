// Admin writes for the Human Advantage data. Every change is audited and marks the record as admin-owned,
// so re-seeding from the research files never overwrites it.
import { getDb, nowIso } from '../db.ts';
import { audit } from '../audit.ts';
import { slugify } from './capabilitySeed.ts';
import { FAMILY_BY_ID, IMPORTANCE, type Importance } from './families.ts';
import { ensureHuman, invalidateHuman, recomputeRoleAttrs, seedHuman } from './store.ts';

type Ok = { ok: true; id?: string } | { ok: false; error: string };
const BASES = ['assist', 'simulate', 'relation', 'presence', 'authority', 'accountable', 'context'];
const STATUSES = ['published', 'draft', 'archived'];
const IMPS: Importance[] = ['essential', 'valuable', 'complementary'];
const t = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\r/g, '').trim().slice(0, max) : '');

export interface CapInput {
  id?: string;
  name: unknown;
  family: unknown;
  basis: unknown;
  definition: unknown;
  why: unknown;
  ai: unknown;
  human: unknown;
  industries: unknown;
  status: unknown;
}

export async function saveCapability(adminId: string, input: CapInput): Promise<Ok> {
  await ensureHuman();
  const name = t(input.name, 90);
  if (name.length < 3) return { ok: false, error: 'Give the capability a name (3–90 characters).' };
  const family = t(input.family, 60);
  if (!FAMILY_BY_ID.has(family)) return { ok: false, error: 'Pick a capability family.' };
  const basis = BASES.includes(String(input.basis)) ? String(input.basis) : 'assist';
  const status = STATUSES.includes(String(input.status)) ? String(input.status) : 'published';
  const definition = t(input.definition, 400);
  if (definition.length < 10) return { ok: false, error: 'Write a definition of at least 10 characters.' };
  const db = await getDb();
  const id = input.id ? String(input.id) : slugify(name);
  if (!/^[a-z0-9-]{2,80}$/.test(id)) return { ok: false, error: 'That name cannot be turned into an id.' };
  const exists = await db.get<{ id: string }>('SELECT id FROM hx_capabilities WHERE id = ?', [id]);
  if (!input.id && exists) return { ok: false, error: 'A capability with this name already exists. Edit it instead.' };
  const dupName = await db.get<{ id: string }>('SELECT id FROM hx_capabilities WHERE LOWER(name) = ? AND id <> ?', [name.toLowerCase(), id]);
  if (dupName) return { ok: false, error: `Another capability already has this name (${dupName.id}).` };
  const fields = [name, family, basis, definition, t(input.why, 600), t(input.ai, 600), t(input.human, 600), t(input.industries, 1200).split(/[\n,]/).map((x) => x.trim()).filter(Boolean).join('\n'), status, `${name} ${definition}`.toLowerCase(), nowIso()];
  if (exists)
    await db.run(
      "UPDATE hx_capabilities SET name = ?, family_id = ?, basis = ?, definition = ?, why_value = ?, ai_assist = ?, human_remains = ?, industries = ?, status = ?, search = ?, updated_at = ?, origin = 'admin' WHERE id = ?",
      [...fields, id],
    );
  else {
    const num = Number((await db.get<{ n: number }>('SELECT MAX(num) AS n FROM hx_capabilities'))?.n ?? 0) + 1;
    await db.run(
      "INSERT INTO hx_capabilities (name, family_id, basis, definition, why_value, ai_assist, human_remains, industries, status, search, updated_at, origin, id, num) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'admin', ?, ?)",
      [...fields, id, num],
    );
  }
  await audit(exists ? 'human.capability.updated' : 'human.capability.created', adminId, { id, status }, db);
  invalidateHuman();
  return { ok: true, id };
}

export async function saveFamily(adminId: string, id: string, input: { name: unknown; summary: unknown; why: unknown; ai: unknown; human: unknown; color: unknown }): Promise<Ok> {
  await ensureHuman();
  const name = t(input.name, 60);
  if (name.length < 3) return { ok: false, error: 'Name the family.' };
  const color = /^#[0-9a-fA-F]{6}$/.test(String(input.color)) ? String(input.color) : null;
  const db = await getDb();
  const n = await db.run('UPDATE hx_families SET name = ?, summary = ?, why = ?, ai_assist = ?, human_remains = ?, color = COALESCE(?, color), updated_at = ? WHERE id = ?', [
    name, t(input.summary, 200), t(input.why, 600), t(input.ai, 600), t(input.human, 600), color, nowIso(), id,
  ]);
  if (!n) return { ok: false, error: 'Family not found.' };
  await audit('human.family.updated', adminId, { id }, db);
  invalidateHuman();
  return { ok: true, id };
}

export async function saveRoleMeta(adminId: string, roleId: number, input: { status: unknown; classification: unknown }): Promise<Ok> {
  await ensureHuman();
  const db = await getDb();
  const status = STATUSES.includes(String(input.status)) ? String(input.status) : 'published';
  const cls = ['existing', 'evolved', 'new', 'emerging', 'speculative'].includes(String(input.classification)) ? String(input.classification) : null;
  const n = await db.run('UPDATE hx_roles SET status = ?, classification_override = ?, updated_at = ? WHERE id = ?', [status, cls, nowIso(), roleId]);
  if (!n) return { ok: false, error: 'Role not found.' };
  await audit('human.role.updated', adminId, { roleId, status, classification: cls }, db);
  invalidateHuman();
  return { ok: true };
}

/** Add or change a role ↔ capability link (curated: never overwritten by a re-seed). */
export async function saveRoleCap(adminId: string, roleId: number, input: { capability: unknown; importance: unknown; explanation: unknown; evidence: unknown }): Promise<Ok> {
  await ensureHuman();
  const db = await getDb();
  const cap = t(input.capability, 80).toLowerCase();
  if (!(await db.get('SELECT id FROM hx_capabilities WHERE id = ?', [cap]))) return { ok: false, error: 'Unknown capability id. Use the id shown in the capability list.' };
  if (!(await db.get('SELECT id FROM hx_roles WHERE id = ?', [roleId]))) return { ok: false, error: 'Role not found.' };
  const imp = IMPS.includes(input.importance as Importance) ? (input.importance as Importance) : 'valuable';
  const explanation = t(input.explanation, 400);
  if (explanation.length < 10) return { ok: false, error: 'Explain why this capability matters in the role (10+ characters).' };
  await db.run(
    `INSERT INTO hx_role_caps (role_id, capability_id, importance, weight, source, evidence, explanation, updated_at) VALUES (?, ?, ?, ?, 'admin', ?, ?, ?)
     ON CONFLICT (role_id, capability_id) DO UPDATE SET importance = excluded.importance, weight = excluded.weight, source = 'admin', evidence = excluded.evidence, explanation = excluded.explanation, updated_at = excluded.updated_at`,
    [roleId, cap, imp, IMPORTANCE[imp].weight, t(input.evidence, 120) || 'Editor review', explanation, nowIso()],
  );
  await recomputeRoleAttrs(db, roleId);
  await audit('human.mapping.saved', adminId, { roleId, capability: cap, importance: imp }, db);
  invalidateHuman();
  return { ok: true };
}

export async function deleteRoleCap(adminId: string, roleId: number, cap: string): Promise<Ok> {
  const db = await getDb();
  await db.run('DELETE FROM hx_role_caps WHERE role_id = ? AND capability_id = ?', [roleId, cap]);
  await recomputeRoleAttrs(db, roleId);
  await audit('human.mapping.deleted', adminId, { roleId, capability: cap }, db);
  invalidateHuman();
  return { ok: true };
}

const PROFILE_KEYS = ['why', 'problem', 'hirers', 'work', 'aiDoes', 'humanOwns', 'whyPay', 'skills', 'entry', 'evidence', 'uncertainties', 'alternative'] as const;
export const FUTURE_FIELDS = PROFILE_KEYS;

export async function saveFuture(adminId: string, input: Record<string, unknown> & { id?: string }): Promise<Ok> {
  await ensureHuman();
  const title = t(input.title, 100);
  if (title.length < 4) return { ok: false, error: 'Give the profession a title.' };
  const cls = ['existing', 'evolved', 'emerging', 'new', 'speculative'].includes(String(input.classification)) ? String(input.classification) : 'speculative';
  const horizon = ['2027-2028', '2029-2030', '2031-2035', '2036-2040', '2041+'].includes(String(input.horizon)) ? String(input.horizon) : '2031-2035';
  const conf = ['High', 'Medium', 'Low'].includes(String(input.confidence)) ? String(input.confidence) : 'Low';
  const status = STATUSES.includes(String(input.status)) ? String(input.status) : 'draft';
  const profile: Record<string, string> = {};
  for (const k of PROFILE_KEYS) profile[k] = t(input[k], 1200);
  if (status === 'published' && PROFILE_KEYS.some((k) => profile[k].length < 10)) return { ok: false, error: 'Fill in every profile field before publishing (evidence, uncertainties and the alternative outcome included).' };
  if (/\$\s?\d|\d+\s?%/.test(Object.values(profile).join(' '))) return { ok: false, error: 'Remove salary, money or percentage figures: future profiles do not publish demand or pay numbers.' };
  const id = input.id ? String(input.id) : slugify(title);
  const db = await getDb();
  const exists = await db.get('SELECT id FROM hx_future_roles WHERE id = ?', [id]);
  if (!input.id && exists) return { ok: false, error: 'A future profession with this title exists.' };
  const sources = t(input.sources, 400).split(/[\n,]/).map((x) => x.trim()).filter(Boolean).join('\n');
  const vals = [title, t(input.industry, 80), t(input.theme, 80), cls, horizon, conf, JSON.stringify(profile), sources, status, nowIso().slice(0, 10), nowIso()];
  if (exists) await db.run('UPDATE hx_future_roles SET title = ?, industry = ?, theme = ?, classification = ?, horizon = ?, confidence = ?, profile = ?, sources = ?, status = ?, reviewed_at = ?, updated_at = ? WHERE id = ?', [...vals, id]);
  else await db.run('INSERT INTO hx_future_roles (title, industry, theme, classification, horizon, confidence, profile, sources, status, reviewed_at, updated_at, id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [...vals, id]);
  // Capabilities: "id:importance" per line.
  const caps = t(input.caps, 2000).split('\n').map((l) => l.trim()).filter(Boolean);
  if (caps.length) {
    await db.run('DELETE FROM hx_future_caps WHERE future_id = ?', [id]);
    for (const l of caps.slice(0, 20)) {
      const [cid, imp] = l.split(':').map((x) => x.trim());
      const importance = IMPS.includes(imp as Importance) ? (imp as Importance) : 'valuable';
      if (await db.get('SELECT id FROM hx_capabilities WHERE id = ?', [cid]))
        await db.run('INSERT INTO hx_future_caps (future_id, capability_id, importance, weight) VALUES (?, ?, ?, ?) ON CONFLICT (future_id, capability_id) DO NOTHING', [id, cid, importance, IMPORTANCE[importance].weight]);
    }
  }
  await audit(exists ? 'human.future.updated' : 'human.future.created', adminId, { id, status }, db);
  invalidateHuman();
  return { ok: true, id };
}

export async function saveSource(adminId: string, input: Record<string, unknown> & { id?: string }): Promise<Ok> {
  await ensureHuman();
  const title = t(input.title, 300);
  if (title.length < 4) return { ok: false, error: 'Give the source a title.' };
  const url = t(input.url, 400);
  if (url && !/^(https:\/\/|\/)/.test(url)) return { ok: false, error: 'Links must start with https://.' };
  const id = input.id ? String(input.id) : slugify(title).slice(0, 60);
  const db = await getDb();
  const exists = await db.get('SELECT id FROM hx_sources WHERE id = ?', [id]);
  const vals = [title, t(input.publisher, 200), t(input.published, 20), t(input.geography, 120), t(input.type, 60), url, t(input.note, 600), ['High', 'Medium', 'Low'].includes(String(input.confidence)) ? String(input.confidence) : 'Medium', t(input.reviewed, 10) || nowIso().slice(0, 10), nowIso()];
  if (exists) await db.run('UPDATE hx_sources SET title = ?, publisher = ?, published = ?, geography = ?, evidence_type = ?, url = ?, note = ?, confidence = ?, reviewed_at = ?, updated_at = ? WHERE id = ?', [...vals, id]);
  else await db.run('INSERT INTO hx_sources (title, publisher, published, geography, evidence_type, url, note, confidence, reviewed_at, updated_at, id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [...vals, id]);
  await audit(exists ? 'human.source.updated' : 'human.source.created', adminId, { id }, db);
  return { ok: true, id };
}

export async function reseed(adminId: string): Promise<Ok> {
  const db = await getDb();
  await db.run("DELETE FROM hx_meta WHERE key = 'seed'");
  invalidateHuman(true);
  await seedHuman();
  await audit('human.reseeded', adminId, {}, db);
  return { ok: true };
}
