import { ROLES, type Role } from './humanJobs.ts';

export function roleSlugText(s: string): string {
  return (s ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72)
    .replace(/-+$/, '');
}

/** Deterministic, clean, SEO-friendly URL slug for every single role in ROLES. */
export function roleSlug(r: Pick<Role, 'id' | 'title'>): string {
  const base = roleSlugText(r.title) || 'role';
  return `${base}-${r.id}`;
}

export function rolePath(r: Pick<Role, 'id' | 'title'>): string {
  return `/human-jobs/roles/${roleSlug(r)}`;
}

const byId = new Map<number, Role>(ROLES.map((r) => [r.id, r]));

export function findRoleBySlug(slug: string): Role | undefined {
  const m = slug.match(/-(\d+)$/) ?? slug.match(/^(\d+)$/);
  if (m) {
    const id = Number(m[1]);
    const found = byId.get(id);
    if (found) return found;
  }
  const normalized = roleSlugText(slug);
  return ROLES.find((r) => roleSlugText(r.title) === normalized);
}

export function indexableRoles(): Role[] {
  return ROLES.filter((r) => r.type !== 'Reclassified');
}
