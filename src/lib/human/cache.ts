// Shared cache for the Human Advantage pages. The research data changes only when an admin edits it (every admin
// action clears the "hx" tag), so heavy results are kept across requests and server instances. Pages and API
// routes use these; the store itself stays cache-free (tests and scripts call it directly).
import { unstable_cache } from 'next/cache';
import { graphView, searchAll, type GKind } from './graph.ts';
import { industryList, marketFacets, searchRoles, SEED_VERSION, type RoleFilters } from './store.ts';

const opts = { revalidate: 3600, tags: ['hx'] };
// A new data version (a deploy with updated research) gets fresh cache entries.
const v = SEED_VERSION;

export const cachedGraph = unstable_cache(
  async (kind: GKind, id: string, branch: string, page: number) => graphView(kind, id, branch || undefined, page),
  ['hx-graph-v1', v],
  opts,
);
export const cachedSearch = unstable_cache(async (q: string, kinds: string, per: number) => searchAll(q, kinds ? (kinds.split(',') as GKind[]) : undefined, per), ['hx-search-v1', v], opts);
export const cachedRoles = unstable_cache(async (f: string) => searchRoles(JSON.parse(f) as RoleFilters), ['hx-roles-v1', v], opts);
export const cachedFacets = unstable_cache(async (f: string) => marketFacets(JSON.parse(f) as RoleFilters), ['hx-facets-v1', v], opts);
export const cachedIndustries = unstable_cache(async () => industryList(), ['hx-industries-v1', v], opts);
