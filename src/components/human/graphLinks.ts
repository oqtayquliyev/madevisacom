// Where each kind of explorer item has its own full page (used by the explorer and the search boxes).
import type { GKind } from '@/lib/human/graph.ts';

export function pageHref(kind: GKind, id: string): string {
  switch (kind) {
    case 'role':
      return `/human-jobs?role=${encodeURIComponent(id)}`;
    case 'industry':
      return `/human-jobs/roles?ind=${encodeURIComponent(id)}`;
    case 'capability':
      return `/human-jobs/capabilities/${encodeURIComponent(id)}`;
    case 'family':
      return `/human-jobs/capabilities?f=${encodeURIComponent(id)}`;
    case 'future':
      return `/human-jobs/future/${encodeURIComponent(id)}`;
    default:
      return `/human-jobs/roles${id ? `?${id}` : ''}`;
  }
}
