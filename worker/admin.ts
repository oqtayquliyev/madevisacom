// /admin — the owner's dashboard, in MadeVisa's modern design (Geist, ink/brand colours, soft cards).
//
// Who can open it: only people Cloudflare Access lets through (your email + a one-time code).
// Access sits in front of /admin and adds a signed pass to every request; this page also
// checks that pass itself, so /admin stays closed even if the Access rule were ever removed.
// Settings: ACCESS_TEAM_DOMAIN and ACCESS_AUD in wrangler.jsonc.

import type { Env, RunRow } from './db';
import { blobText, runs } from './db';
import { esc, fmt, ago, BRAND_EMBLEM } from './html';
import { countryName } from './parts';
import { audIncludes, verifyRs256 } from './jwt';
import { BUILD } from './build-id';
import { handleUxApi, renderIndeedExportPage, renderUxCaseStudyPage } from './ux-case-study';

const TZ_HOURS = 4; // Baku (UTC+4, no daylight saving) — "today" means today in Baku
const DAYS = 7;

async function allowed(req: Request, env: Env): Promise<{ email: string } | string> {
  const url = new URL(req.url);
  if (env.DEV_SYNC_KEY && url.hostname === '127.0.0.1') return { email: 'local@dev' };
  const team = (env.ACCESS_TEAM_DOMAIN ?? '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  const aud = (env.ACCESS_AUD ?? '').trim();
  if (!team || !aud) return 'Cloudflare Access is not set up for /admin yet.';
  const cookieToken = (req.headers.get('Cookie') ?? '').match(/(?:^|;\s*)CF_Authorization=([^;]+)/)?.[1] ?? '';
  const token = (req.headers.get('Cf-Access-Jwt-Assertion') ?? '').trim() || cookieToken.trim();
  if (!token) {
    if (url.searchParams.get('__cf_access_message') === 'unauthorized') {
      return 'Your signed-in email is not allowed by the Cloudflare Access policy for /admin. Add your email under Zero Trust → Access → Applications → MadeVisa admin, or sign in with your owner email.';
    }
    return 'Open /admin through Cloudflare Access (sign in with your email).';
  }
  const c = await verifyRs256(token, `https://${team}/cdn-cgi/access/certs`).catch((e) => `check failed: ${e}`);
  if (typeof c === 'string') return `Access pass not accepted: ${c}`;
  if (c.iss !== `https://${team}`) return 'Access pass from another team.';
  if (!audIncludes(c, aud)) return 'Access pass for another application.';
  return { email: String(c.email ?? 'owner') };
}

type Totals = { n: number; visa: number; novisa: number; remote: number; salary: number; companies: number; countries: number; today: number; yesterday: number; week: number; visa_today: number };
type DayRow = { d: string; n: number; v: number };
type Group = { k: string | null; n: number; v: number; c?: number; t?: number };
type Newest = { id: string; title: string; company: string; country: string | null; visa: string | null; first_seen: string };

const EMPTY_TOTALS: Totals = { n: 0, visa: 0, novisa: 0, remote: 0, salary: 0, companies: 0, countries: 0, today: 0, yesterday: 0, week: 0, visa_today: 0 };

async function data(env: Env) {
  const now = Date.now();
  const local = (ms: number) => new Date(ms + TZ_HOURS * 3600_000).toISOString().slice(0, 10);
  // Start of "today" in Baku, as a UTC timestamp string comparable with first_seen.
  const todayStart = new Date(Date.parse(`${local(now)}T00:00:00Z`) - TZ_HOURS * 3600_000).toISOString();
  const yStart = new Date(Date.parse(todayStart) - 86_400_000).toISOString();
  const wStart = new Date(Date.parse(todayStart) - 6 * 86_400_000).toISOString();
  const since = new Date(Date.parse(todayStart) - (DAYS - 1) * 86_400_000).toISOString();
  const plat = "CASE WHEN instr(source, ':') > 0 THEN substr(source, 1, instr(source, ':') - 1) ELSE source END";
  const dayOf = (col: string) => `substr(datetime(${col}, '+${TZ_HOURS} hours'), 1, 10)`;
  const visaSum = "coalesce(sum(CASE WHEN visa = 'offered' THEN 1 ELSE 0 END), 0)";
  const todaySum = 'coalesce(sum(CASE WHEN first_seen >= ? THEN 1 ELSE 0 END), 0)';

  const days = (rows: DayRow[]) => {
    const m = new Map(rows.filter((r) => Boolean(r?.d)).map((r) => [r.d, { d: r.d, n: Number(r.n) || 0, v: Number(r.v) || 0 }]));
    return Array.from({ length: DAYS }, (_, i) => {
      const d = local(now - (DAYS - 1 - i) * 86_400_000);
      return m.get(d) ?? { d, n: 0, v: 0 };
    });
  };

  let dbError: string | null = null;
  let totals: Totals = EMPTY_TOTALS;
  let added: DayRow[] = days([]);
  let posted: DayRow[] = days([]);
  let platforms: Group[] = [];
  let companies: Group[] = [];
  let countries: Group[] = [];
  let newest: Newest[] = [];

  try {
    const q = <T>(sql: string, ...b: unknown[]) => env.DB.prepare(sql).bind(...b);
    const res = await env.DB.batch([
      q<Totals>(
        `SELECT count(*) n,
         coalesce(sum(CASE WHEN visa = 'offered' THEN 1 ELSE 0 END), 0) visa,
         coalesce(sum(CASE WHEN visa = 'not_offered' THEN 1 ELSE 0 END), 0) novisa,
         coalesce(sum(CASE WHEN remote = 1 THEN 1 ELSE 0 END), 0) remote,
         coalesce(sum(CASE WHEN salary IS NOT NULL THEN 1 ELSE 0 END), 0) salary,
         count(DISTINCT company) companies,
         count(DISTINCT country) countries,
         coalesce(sum(CASE WHEN first_seen >= ?1 THEN 1 ELSE 0 END), 0) today,
         coalesce(sum(CASE WHEN first_seen >= ?2 AND first_seen < ?1 THEN 1 ELSE 0 END), 0) yesterday,
         coalesce(sum(CASE WHEN first_seen >= ?3 THEN 1 ELSE 0 END), 0) week,
         coalesce(sum(CASE WHEN first_seen >= ?1 AND visa = 'offered' THEN 1 ELSE 0 END), 0) visa_today
         FROM jobs`,
        todayStart, yStart, wStart
      ),
      q<DayRow>(`SELECT ${dayOf('first_seen')} d, count(*) n, ${visaSum} v FROM jobs WHERE first_seen >= ? GROUP BY d ORDER BY d`, since),
      q<DayRow>(`SELECT ${dayOf('posted_at')} d, count(*) n, ${visaSum} v FROM jobs WHERE posted_at >= ? GROUP BY d ORDER BY d`, since),
      q<Group>(`SELECT ${plat} k, count(*) n, ${visaSum} v, count(DISTINCT company) c, ${todaySum} t FROM jobs GROUP BY k ORDER BY n DESC`, todayStart),
      q<Group>(`SELECT company k, count(*) n, ${visaSum} v, ${todaySum} t FROM jobs GROUP BY company ORDER BY n DESC LIMIT 25`, todayStart),
      q<Group>(`SELECT country k, count(*) n, ${visaSum} v, ${todaySum} t FROM jobs GROUP BY country ORDER BY n DESC LIMIT 20`, todayStart),
      q<Newest>(`SELECT id, title, company, country, visa, first_seen FROM jobs ORDER BY first_seen DESC, posted_at DESC LIMIT 12`),
    ]);
    totals = { ...EMPTY_TOTALS, ...((res[0]?.results?.[0] as Totals | undefined) ?? {}) };
    added = days((res[1]?.results as DayRow[] | undefined) ?? []);
    posted = days((res[2]?.results as DayRow[] | undefined) ?? []);
    platforms = (res[3]?.results as Group[] | undefined) ?? [];
    companies = (res[4]?.results as Group[] | undefined) ?? [];
    countries = (res[5]?.results as Group[] | undefined) ?? [];
    newest = (res[6]?.results as Newest[] | undefined) ?? [];
  } catch (err) {
    dbError = err instanceof Error ? err.message : String(err);
  }

  const [history, blob] = await Promise.all([runs(env, 20), blobText(env, 'jobs')]);
  return {
    totals,
    added,
    posted,
    platforms,
    companies,
    countries,
    newest,
    history,
    listUpdated: blob?.updated ?? null,
    dbError,
  };
}

const pct = (a: number | null | undefined, b: number | null | undefined) => {
  const num = Number(a) || 0;
  const den = Number(b) || 0;
  return den ? Math.round((num / den) * 100) : 0;
};

function bars(rows: DayRow[], label: string): string {
  const max = Math.max(1, ...rows.map((r) => Number(r.n) || 0));
  return `<div class="bars" role="img" aria-label="${esc(label)}">${rows
    .map((r) => {
      const n = Number(r.n) || 0;
      const v = Number(r.v) || 0;
      const h = Math.max(2, Math.round((n / max) * 100));
      const hv = n ? Math.round((v / n) * h) : 0;
      return `<div class="bar" title="${esc(r.d)}: ${fmt(n)} jobs, ${fmt(v)} with visa"><span class="bar-n">${n ? fmt(n) : ''}</span><div class="bar-track"><div class="bar-fill" style="height:${h}%"><div class="bar-visa" style="height:${hv ? Math.round((v / n) * 100) : 0}%"></div></div></div><span class="bar-d">${esc(r.d.slice(8))}<small>${new Date(r.d + 'T12:00:00Z').toLocaleDateString('en-GB', { month: 'short' })}</small></span></div>`;
    })
    .join('')}</div>`;
}

function table(head: string[], rows: string[][], cls = ''): string {
  return `<div class="table-wrap"><table class="${cls}"><thead><tr>${head.map((h, i) => `<th${i ? ' class="num"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${rows
    .map((r) => `<tr>${r.map((c, i) => `<td${i ? ' class="num"' : ''}>${c}</td>`).join('')}</tr>`)
    .join('')}</tbody></table></div>`;
}

const kpi = (label: string, value: string, sub = '', tone = '') =>
  `<div class="kpi ${tone}"><p class="kpi-label">${label}</p><p class="kpi-value">${value}</p>${sub ? `<p class="kpi-sub">${sub}</p>` : ''}</div>`;

const PLATFORM: Record<string, string> = {
  greenhouse: 'Greenhouse', lever: 'Lever', ashby: 'Ashby', workable: 'Workable', recruitee: 'Recruitee',
  personio: 'Personio', smartrecruiters: 'SmartRecruiters', arbeitnow: 'Arbeitnow (job board)', remotive: 'Remotive (job board)',
};

function runStatus(r: RunRow | undefined): { text: string; tone: string } {
  if (!r) return { text: 'No run yet', tone: 'warn' };
  if (!r.finished_at) return { text: 'Running now', tone: 'info' };
  const hours = (Date.now() - Date.parse(r.finished_at)) / 3600_000;
  if (hours > 30) return { text: `Last run ${ago(r.finished_at)} — overdue`, tone: 'bad' };
  if (r.sources_failed) return { text: `OK · ${r.sources_failed} feed${r.sources_failed > 1 ? 's' : ''} failed`, tone: 'warn' };
  return { text: 'All feeds OK', tone: 'good' };
}

export async function admin(req: Request, env: Env): Promise<Response> {
  try {
    const url = new URL(req.url);
    const path = url.pathname;
    const who = await allowed(req, env);
    if (typeof who === 'string') {
      if (path.startsWith('/admin/api/')) {
        return new Response(JSON.stringify({ error: who }), {
          status: 403,
          headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
        });
      }
      return page('Admin — locked', `<div class="locked card"><h1>Admin is locked</h1><p>${esc(who)}</p><p><a href="/">← Back to MadeVisa</a></p></div>`, 403);
    }

    if (path.startsWith('/admin/api/ux')) {
      const subPath = path.slice('/admin/api/ux'.length) || '/';
      return handleUxApi(req, env, subPath);
    }
    if (path === '/admin/ux-case-study/export/indeed-pdf') {
      return renderIndeedExportPage(env, '/admin/ux-case-study', false);
    }
    if (path === '/admin/ux-case-study') {
      return renderUxCaseStudyPage(env, { isAdmin: true, whoEmail: who.email });
    }

    const d = await data(env);
    const t = d.totals;
    const last = d.history[0];
    const st = runStatus(last);
    const failed = (last?.failed_list ?? '').split('\n').filter(Boolean);
    const repo = env.GITHUB_REPO ?? 'oqtayquliyev/madevisacom';

    const body = `
<header class="top"><div class="top-l"><a href="/" class="brand"><img src="${BRAND_EMBLEM}" alt="" width="36" height="36" referrerpolicy="no-referrer"><span class="brand-word">madevisa</span></a><span class="pill">Admin</span><nav class="admin-nav" aria-label="Admin sections"><a class="admin-nav-link is-active" href="/admin" aria-current="page">Overview</a><a class="admin-nav-link" href="/admin/ux-case-study">UX Case Study</a></nav></div>
<div class="top-r"><span class="who">${esc(who.email)}</span><a class="btn ghost" href="/" target="_blank" rel="noopener">View site ↗</a><a class="btn primary" href="https://github.com/${esc(repo)}/actions/workflows/daily-jobs.yml" target="_blank" rel="noopener">Run job fetch ↗</a><button type="button" class="theme-btn" data-theme-toggle aria-label="Toggle dark mode"><svg class="ico-moon" width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.35 14.9A8.5 8.5 0 0 1 9.1 3.65a.75.75 0 0 0-.96-.96A9.75 9.75 0 1 0 21.31 15.86a.75.75 0 0 0-.96-.96Z"/></svg><svg class="ico-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg></button></div></header>

<main class="wrap">
<section class="head"><div><h1>Overview</h1><p class="muted">Live numbers from the database · ${esc(new Date(Date.now() + TZ_HOURS * 3600_000).toISOString().slice(0, 16).replace('T', ' '))} Baku time</p></div>
<span class="status ${st.tone}"><span class="dot"></span>${esc(st.text)}</span></section>
${d.dbError ? `<section class="card"><p class="note">Database query notice: ${esc(d.dbError)}</p></section>` : ''}

<section class="kpis">
${kpi('Live jobs', fmt(t.n), `${t.week ? `+${fmt(t.week)} in the last 7 days` : 'posted in the last 7 days'}`)}
${kpi('New today', fmt(t.today), `${fmt(t.yesterday)} yesterday`, (t.today ?? 0) > 0 ? 'up' : '')}
${kpi('Visa sponsorship', fmt(t.visa), `${pct(t.visa, t.n)}% of live jobs · ${fmt(t.visa_today)} new today`)}
${kpi('Companies', fmt(t.companies), `${fmt(t.countries)} countries`)}
${kpi('Remote', fmt(t.remote), `${pct(t.remote, t.n)}% of live jobs`)}
${kpi('Salary shown', fmt(t.salary), `${pct(t.salary, t.n)}% of live jobs`)}
</section>

<section class="grid2">
<div class="card"><div class="card-h"><h2>New jobs added per day</h2><span class="legend"><i class="lg-all"></i>all <i class="lg-visa"></i>visa</span></div>${bars(d.added, 'New jobs added per day')}</div>
<div class="card"><div class="card-h"><h2>Jobs by day posted (live)</h2><span class="legend"><i class="lg-all"></i>all <i class="lg-visa"></i>visa</span></div>${bars(d.posted, 'Live jobs by day posted')}</div>
</section>

<section class="grid3">
<div class="card"><div class="card-h"><h2>Daily job fetch</h2><a href="https://github.com/${esc(repo)}/actions" target="_blank" rel="noopener">GitHub Actions ↗</a></div>
${last ? `<dl class="facts"><div><dt>Last run</dt><dd>${esc(last.started_at ? ago(last.started_at) : '—')}</dd></div><div><dt>Added</dt><dd>+${fmt(last.added)}</dd></div><div><dt>Removed (closed / old)</dt><dd>−${fmt(last.removed)}</dd></div><div><dt>Feeds OK / failed</dt><dd>${fmt(last.sources_ok)} / ${fmt(last.sources_failed)}</dd></div><div><dt>Site list rebuilt</dt><dd>${d.listUpdated ? esc(ago(d.listUpdated)) : '—'}</dd></div><div><dt>Schedule</dt><dd>Every 15 minutes</dd></div></dl>${last.note ? `<p class="note">${esc(last.note)}</p>` : ''}` : '<p class="muted">No run yet.</p>'}
${failed.length ? `<h3>Failed feeds (${failed.length})</h3><ul class="fails">${failed.slice(0, 6).map((f) => `<li>${esc(f)}</li>`).join('')}</ul>${failed.length > 6 ? `<details><summary class="small">Show ${failed.length - 6} more</summary><ul class="fails">${failed.slice(6).map((f) => `<li>${esc(f)}</li>`).join('')}</ul></details>` : ''}<p class="muted small">Fix or remove them in <a href="https://github.com/${esc(repo)}/edit/main/fetcher/companies.json" target="_blank" rel="noopener">companies.json ↗</a></p>` : ''}
</div>
<div class="card"><div class="card-h"><h2>Sources</h2><a href="https://github.com/${esc(repo)}/edit/main/fetcher/companies.json" target="_blank" rel="noopener">Edit companies ↗</a></div>
${table(['Platform', 'Jobs', 'Companies', 'Visa', 'Today'], d.platforms.map((p) => [esc(PLATFORM[p.k ?? ''] ?? p.k ?? '—'), fmt(p.n), fmt(p.c), fmt(p.v), p.t ? `+${fmt(p.t)}` : '—']))}</div>
<div class="card"><div class="card-h"><h2>Newest jobs</h2><a href="/" target="_blank" rel="noopener">Board ↗</a></div>
<ul class="newest">${d.newest
      .map((j) => `<li><a href="/jobs/x/x-${esc(j.id)}" target="_blank" rel="noopener">${esc(j.title)}</a><span>${esc(j.company)}${j.country ? ` · ${esc(countryName.get(j.country) ?? j.country)}` : ''}${j.visa === 'offered' ? ' · <b class="visa">visa</b>' : ''} · ${esc(j.first_seen ? ago(j.first_seen) : '—')}</span></li>`)
      .join('')}</ul></div>
</section>

<section class="grid2">
<div class="card"><div class="card-h"><h2>Top companies</h2></div>${table(['Company', 'Jobs', 'Visa', 'Today'], d.companies.map((c) => [`<a href="/?company=${encodeURIComponent(c.k ?? '')}" target="_blank" rel="noopener">${esc(c.k)}</a>`, fmt(c.n), c.v ? fmt(c.v) : '—', c.t ? `+${fmt(c.t)}` : '—']))}</div>
<div class="card"><div class="card-h"><h2>Countries</h2></div>${table(['Country', 'Jobs', 'Visa', 'Today'], d.countries.map((c) => [esc(c.k ? countryName.get(c.k) ?? c.k : 'Unclear / several'), fmt(c.n), c.v ? `${fmt(c.v)} <span class="muted">(${pct(c.v, c.n)}%)</span>` : '—', c.t ? `+${fmt(c.t)}` : '—']))}</div>
</section>

<section class="card"><div class="card-h"><h2>Run history</h2><span class="muted small">last ${d.history.length} runs</span></div>
${table(['Started (UTC)', 'Added', 'Removed', 'Live after', 'Feeds OK / failed', 'Took'], d.history.map((r) => [esc((r.started_at ?? '').slice(0, 16).replace('T', ' ') || '—'), `+${fmt(r.added)}`, `−${fmt(r.removed)}`, fmt(r.total), `${fmt(r.sources_ok)} / ${fmt(r.sources_failed)}`, r.finished_at && r.started_at ? `${Math.max(1, Math.round((Date.parse(r.finished_at) - Date.parse(r.started_at)) / 1000))} s` : 'running']))}</section>
</main>`;
    return page('Admin · MadeVisa', body);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return page('Admin — error', `<div class="locked card"><h1>Admin temporarily unavailable</h1><p>${esc(msg)}</p><p><a href="/">← Back to MadeVisa</a></p></div>`, 500);
  }
}

function page(title: string, body: string, status = 200): Response {
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow">
<title>${esc(title)}</title>
<link rel="icon" href="/favicon.ico?v=${BUILD}" sizes="any">
<link rel="icon" href="/favicon.png?v=${BUILD}" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=${BUILD}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Mono:wght@400;700&display=swap">
<script>try{if(localStorage.getItem('mv:theme')==='dark')document.documentElement.dataset.theme='dark';}catch{}</script>
<link rel="stylesheet" href="/admin.css?v=${BUILD}"></head><body>${body}<script src="/js/ui.js?v=${BUILD}" defer></script></body></html>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } }
  );
}
