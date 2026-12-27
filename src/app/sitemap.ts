import type { MetadataRoute } from 'next';
import { ARTICLES } from '@/lib/content/articles.ts';
import { HIRE_ROLES } from '@/lib/content/hireRoles.ts';
import { indexableRoles, rolePath } from '@/lib/roleSeo.ts';
import { CAP_SEED_BY_ID } from '@/lib/human/capabilitySeed.ts';
import { listFutures } from '@/lib/human/store.ts';
import { listAssessments } from '@/lib/human/assessments.ts';
import { industries, liveCounts } from '@/lib/roleMarket.ts';
import { countrySlugOf, getLiveJobsList, getLiveJobsStats, jobPath } from '@/lib/madevisaJobs.ts';

const appBase = () => (process.env.APP_URL || 'https://madevisa.com').replace(/\/+$/, '');
const MAX_SITEMAP_JOBS = 5000;

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = appBase();
  const now = new Date();

  const corePages: [string, number, MetadataRoute.Sitemap[number]['changeFrequency']][] = [
    ['/', 1.0, 'daily'],
    ['/jobs', 0.95, 'hourly'],
    ['/jobs/visa-sponsorship', 0.95, 'hourly'],
    ['/human-jobs/roles', 0.9, 'weekly'],
    ['/human-jobs/capabilities', 0.85, 'weekly'],
    ['/human-jobs/future', 0.8, 'weekly'],
    ['/human-jobs/industries', 0.8, 'weekly'],
    ['/human-jobs/compare', 0.7, 'weekly'],
    ['/human-jobs/discover', 0.75, 'weekly'],
    ['/human-jobs/methodology', 0.65, 'monthly'],
    ['/assessments', 0.9, 'weekly'],
    ['/project-planner', 0.85, 'weekly'],
    ['/tables', 0.85, 'hourly'],
    ['/leaderboard', 0.75, 'daily'],
    ['/hire', 0.85, 'weekly'],
    ['/freelance-jobs', 0.85, 'daily'],
    ['/hire-freelancers', 0.85, 'weekly'],
    ['/compare', 0.8, 'monthly'],
    ['/blog', 0.8, 'weekly'],
    ['/pros', 0.7, 'daily'],
    ['/how-it-works', 0.7, 'monthly'],
    ['/pricing', 0.7, 'monthly'],
    ['/terms', 0.2, 'yearly'],
    ['/privacy', 0.2, 'yearly'],
    ['/refunds', 0.2, 'yearly'],
    ['/contact', 0.3, 'yearly'],
  ];

  const entries: MetadataRoute.Sitemap = [
    ...corePages.map(([p, priority, changeFrequency]) => ({
      url: `${base}${p}`,
      lastModified: now,
      changeFrequency,
      priority,
    })),
    ...ARTICLES.map((a) => ({
      url: `${base}/blog/${a.slug}`,
      lastModified: new Date(`${a.updated}T12:00:00Z`),
      changeFrequency: 'monthly' as const,
      priority: a.category === 'Comparisons' ? 0.8 : 0.7,
    })),
    ...HIRE_ROLES.map((r) => ({
      url: `${base}/hire/${r.slug}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    // Automatically index ALL 1,000+ Role Market detail pages via clean deterministic slugs.
    ...indexableRoles().map((r) => ({
      url: `${base}${rolePath(r)}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.75,
    })),
    // Automatically index ALL Human Capability pages.
    ...[...CAP_SEED_BY_ID.keys()].map((id) => ({
      url: `${base}/human-jobs/capabilities/${id}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.65,
    })),
  ];

  // Dynamic DB-backed and live-feed sections — wrapped individually so a cold DB never breaks sitemap.xml.
  const [futuresRes, assessmentsRes, industriesRes, statsRes, jobsRes] = await Promise.allSettled([
    listFutures(),
    listAssessments(),
    liveCounts().then((c) => industries(c)),
    getLiveJobsStats(),
    getLiveJobsList(),
  ]);

  if (futuresRes.status === 'fulfilled') {
    for (const f of futuresRes.value) {
      entries.push({
        url: `${base}/human-jobs/future/${f.id}`,
        lastModified: now,
        changeFrequency: 'weekly',
        priority: 0.65,
      });
    }
  }

  if (assessmentsRes.status === 'fulfilled') {
    for (const a of assessmentsRes.value) {
      entries.push({
        url: `${base}/assessments/${a.slug}`,
        lastModified: now,
        changeFrequency: 'weekly',
        priority: 0.75,
      });
    }
  }

  if (industriesRes.status === 'fulfilled') {
    for (const i of industriesRes.value) {
      entries.push({
        url: `${base}/human-jobs?industry=${encodeURIComponent(i.slug)}`,
        lastModified: now,
        changeFrequency: 'weekly',
        priority: 0.6,
      });
    }
  }

  if (statsRes.status === 'fulfilled') {
    const seenCountries = new Set<string>();
    for (const [code] of statsRes.value.byCountry) {
      const slug = countrySlugOf(code);
      if (!slug || seenCountries.has(slug)) continue;
      seenCountries.add(slug);
      entries.push({
        url: `${base}/jobs/in/${slug}`,
        lastModified: now,
        changeFrequency: 'daily',
        priority: 0.85,
      });
    }
  }

  if (jobsRes.status === 'fulfilled') {
    const newest = [...jobsRes.value.jobs]
      .sort((a, b) => (b[7] ?? 0) - (a[7] ?? 0))
      .slice(0, MAX_SITEMAP_JOBS);
    for (const r of newest) {
      const path = jobPath({ id: r[0], title: r[1], company: r[2] });
      const lastMod = r[7] ? new Date(r[7] * 1000) : now;
      entries.push({
        url: `${base}${path}`,
        lastModified: lastMod,
        changeFrequency: 'daily',
        priority: 0.7,
      });
    }
  }

  // Deduplicate cleanly by URL so Google never receives duplicate <loc> entries.
  const deduped = new Map<string, MetadataRoute.Sitemap[number]>();
  for (const e of entries) {
    if (!deduped.has(e.url)) deduped.set(e.url, e);
  }
  return [...deduped.values()];
}
