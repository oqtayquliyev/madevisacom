// Shared data for the public, indexable landing pages (freelance jobs, hiring, role market).
import { remoteRoles, outlook, change, liveCounts, slugOf } from './roleMarket.ts';

export type DemandRole = { title: string; industry: string; slug: string; growth: number; openSeats: number; pros: number; horizon: string };

/** The fastest-growing remote roles (2026 → 2030 outlook), with live open seats and professionals per role. */
export async function demandedRoles(limit = 24): Promise<DemandRole[]> {
  const live = await liveCounts();
  const seen = new Set<string>();
  return remoteRoles()
    .map((r) => ({
      title: r.title,
      industry: r.industry,
      slug: slugOf(r.industry),
      growth: change(outlook(r)),
      openSeats: live.seats.get(r.title.toLowerCase()) ?? 0,
      pros: live.pros.get(r.title.toLowerCase()) ?? 0,
      horizon: r.horizon,
    }))
    .sort((a, b) => b.growth - a.growth || b.openSeats - a.openSeats)
    .filter((r) => (seen.has(r.title.toLowerCase()) ? false : (seen.add(r.title.toLowerCase()), true)))
    .slice(0, limit);
}

export function faqJsonLd(items: [string, string][]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  };
}
