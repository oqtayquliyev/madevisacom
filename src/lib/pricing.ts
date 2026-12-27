// Fair-price guidance. A seat's suggested price comes from the time the role usually takes and an
// hourly floor, so reviewers are not asked to work for pennies. Pure functions, safe in client components.
import { ROLES, type RoleKey } from './roles.ts';

export const DEFAULT_MIN_HOURLY_CENTS = 1200;

/** Lowest price that pays the role's usual time at the hourly floor, rounded up to a whole dollar. */
export function floorFor(role: RoleKey, hourlyCents = DEFAULT_MIN_HOURLY_CENTS): number {
  return Math.ceil(((ROLES[role].minutes / 60) * hourlyCents) / 100) * 100;
}

/** What we suggest asking: 1.5x the floor, rounded to a whole dollar. */
export function suggestedFor(role: RoleKey, hourlyCents = DEFAULT_MIN_HOURLY_CENTS): number {
  return Math.ceil((floorFor(role, hourlyCents) * 1.5) / 100) * 100;
}

export function dollars(cents: number): string {
  return `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;
}
