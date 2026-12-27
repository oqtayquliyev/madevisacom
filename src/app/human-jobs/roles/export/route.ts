// GET /human-jobs/roles/export?… — the filtered role list as CSV (same filters as the Role Market page, up to 2,000 rows).
import { searchRoles } from '@/lib/human/store.ts';
import { parseRoleFilters } from '@/lib/human/params.ts';
import { CLASS_LABEL, OUTLOOK_LABEL, TIMELINE_LABEL } from '@/lib/human/mapping.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const cell = (v: unknown) => {
  const s = String(v ?? '');
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s; // no formula injection when opened in a spreadsheet
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export async function GET(req: Request) {
  const sp = Object.fromEntries(new URL(req.url).searchParams.entries());
  const f = parseRoleFilters(sp);
  const rows: string[] = ['id,title,industry,level,classification,timeline,outlook,ai_exposure,employer_evidence,confidence,remote,freelance,human_capabilities'];
  for (let page = 1; page <= 40; page++) {
    const r = await searchRoles({ ...f, page, size: 50 });
    for (const x of r.items)
      rows.push(
        [x.id, x.title, x.industry, x.level, CLASS_LABEL[x.classification], TIMELINE_LABEL[x.timeline], OUTLOOK_LABEL[x.outlook], x.exposure, x.evidence, x.confidence, Number(x.remote) ? 'yes' : 'no', Number(x.freelance) ? 'yes' : 'no', x.caps.map((c) => `${c.name} (${c.importance})`).join('; ')]
          .map(cell)
          .join(','),
      );
    if (page * 50 >= r.total) break;
  }
  return new Response(rows.join('\n'), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="whoismoth-role-market.csv"' },
  });
}
