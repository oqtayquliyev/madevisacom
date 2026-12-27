// The searchable list of open projects (/tables), laid out like Upwork's Find Work: search, two tabs, one row of
// categories, and compact job cards. Shows the example projects while nothing real is listed.
import Link from 'next/link';
import { listTables } from '@/lib/tables.ts';
import { CATEGORIES, isRole, type RoleKey } from '@/lib/roles.ts';
import { clientFacts, jobFromTable } from '@/lib/jobView.ts';
import { getDb } from '@/lib/db.ts';
import { verifiedTraceForProducts } from '@/lib/trace/store.ts';
import { DEMO_PROJECTS } from '@/lib/demoProjects.ts';
import { JobCard } from './JobCard.tsx';
import { ISearch } from './Icons.tsx';

export async function TableBrowser({ sp, basePath, myRoles = [], userId }: { sp: Record<string, string | undefined>; basePath: '/' | '/tables'; userId?: string | null; myRoles?: RoleKey[]; heading?: string }) {
  const sort = sp.sort === 'new' ? 'new' : 'top';
  const category = CATEGORIES.includes(sp.cat as never) ? sp.cat : undefined;
  const q = sp.q?.trim().slice(0, 60) || undefined;
  const role = isRole(sp.role) ? sp.role : undefined;
  const minCents = sp.min && /^\d{1,5}$/.test(sp.min) ? Number(sp.min) * 100 : undefined;
  const endsInDays = sp.ends && /^\d{1,3}$/.test(sp.ends) ? Number(sp.ends) : undefined;
  const mine = sp.mine === '1' && myRoles.length > 0;
  const anyTables = (await listTables({ limit: 1 })).length > 0;
  let tables = await listTables({ sort, category, q, limit: 40, role, minCents, endsInDays });
  if (mine) tables = tables.filter((t) => t.seats.some((s) => s.status === 'open' && myRoles.includes(s.role)));
  const facts = await clientFacts(tables.map((t) => t.product.owner_id));
  const traceMap = tables.length ? await verifiedTraceForProducts(await getDb(), tables.map((t) => t.product.id)) : new Map();
  const href = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { sort: sort === 'new' ? 'new' : undefined, cat: category, q, role, min: minCents ? String(minCents / 100) : undefined, ends: endsInDays ? String(endsInDays) : undefined, mine: mine ? '1' : undefined, ...over };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  const filtered = Boolean(q || category || role || minCents || endsInDays || mine);

  return (
    <section aria-label="Projects">
      <form action={basePath} method="get" className="fw-search" role="search">
        {sort === 'new' ? <input type="hidden" name="sort" value="new" /> : null}
        {category ? <input type="hidden" name="cat" value={category} /> : null}
        <ISearch size={18} />
        <input name="q" defaultValue={q ?? ''} maxLength={60} placeholder="Search projects, roles or skills" aria-label="Search projects" />
        {filtered ? (
          <Link className="fw-clear" href={basePath}>
            Clear
          </Link>
        ) : null}
      </form>
      <nav className="tabs fw-tabs" aria-label="Sort">
        <Link className="tab" aria-current={sort === 'top' ? 'page' : undefined} href={href({ sort: undefined })}>
          Best matches
        </Link>
        <Link className="tab" aria-current={sort === 'new' ? 'page' : undefined} href={href({ sort: 'new' })}>
          Most recent
        </Link>
        {myRoles.length ? (
          <Link className="tab" aria-current={mine ? 'page' : undefined} href={href({ mine: mine ? undefined : '1' })}>
            My roles
          </Link>
        ) : null}
      </nav>
      <nav className="fw-cats" aria-label="Categories">
        <Link className="chip" aria-current={!category ? 'page' : undefined} href={href({ cat: undefined })}>
          All
        </Link>
        {CATEGORIES.map((c) => (
          <Link key={c} className="chip" aria-current={category === c ? 'page' : undefined} href={href({ cat: category === c ? undefined : c })}>
            {c}
          </Link>
        ))}
      </nav>
      {tables.length ? (
        <div className="jc-list">
          {tables.map((t) => (
            <JobCard key={t.product.id} job={jobFromTable(t, facts.get(t.product.owner_id), Date.now(), traceMap.get(t.product.id))} locked={userId === null} />
          ))}
        </div>
      ) : !anyTables ? (
        <div className="jc-list">
          {DEMO_PROJECTS.map((j) => (
            <JobCard key={j.id} job={j} applyHref="/pro/setup" />
          ))}
        </div>
      ) : (
        <div className="empty">
          <h3 className="h3">No projects match</h3>
          <p className="small" style={{ marginTop: 12 }}>
            <Link className="btn btn-sm" href={basePath}>
              Clear search
            </Link>
          </p>
        </div>
      )}
    </section>
  );
}
