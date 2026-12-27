import type { Metadata } from 'next';
import Link from 'next/link';
import { ARTICLES } from '@/lib/content/articles.ts';
import { CATEGORIES, catSlug, readMinutes, type Article } from '@/lib/content/types.ts';
import { liveFees, feeText } from '@/lib/content/fees.ts';
import { breadcrumbs, ldScript, siteBase } from '@/lib/content/jsonld.ts';

export const metadata: Metadata = {
  title: 'Blog: hiring, freelance fees and the future of work',
  description: 'Guides and comparisons for hiring in the AI era: MadeVisa vs Upwork, Toptal and Fiverr, freelance platform fees, brief templates and the new roles teams hire for in 2026–2027.',
  alternates: { canonical: '/blog', types: { 'application/rss+xml': '/blog/rss.xml' } },
  openGraph: { title: 'MadeVisa blog', description: 'Hiring guides, platform comparisons and the future of work.', type: 'website' },
};
export const revalidate = 3600;

export default async function BlogIndex({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const c = (await searchParams).c;
  const fees = await liveFees();
  const active = CATEGORIES.find((x) => catSlug(x) === c);
  const list = active ? ARTICLES.filter((a) => a.category === active) : ARTICLES;
  const [featured, ...rest] = list;
  const base = siteBase();
  const itemList = { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: ARTICLES.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: `${base}/blog/${a.slug}`, name: a.title })) };
  return (
    <div className="wrap section bl">
      <script type="application/ld+json" dangerouslySetInnerHTML={ldScript([itemList, breadcrumbs([['Home', '/'], ['Blog', '/blog']])])} />
      <header className="bl-head">
        <p className="db-kicker">The MadeVisa blog</p>
        <h1>Hire better in the AI era</h1>
        <p className="seo-lead">Honest platform comparisons, fee breakdowns, brief templates and the new roles teams are hiring for. Every guide comes with something you can use: a calculator, a checklist or a brief to copy.</p>
        <nav className="bl-cats" aria-label="Categories">
          <Link href="/blog" className={!active ? 'on' : ''}>
            All
          </Link>
          {CATEGORIES.map((x) => (
            <Link key={x} href={`/blog?c=${catSlug(x)}`} className={active === x ? 'on' : ''}>
              {x}
            </Link>
          ))}
        </nav>
      </header>
      {featured ? <Card a={featured} featured fees={fees} /> : <p className="muted">No articles in this category yet.</p>}
      <div className="bl-grid">
        {rest.map((a) => (
          <Card key={a.slug} a={a} fees={fees} />
        ))}
      </div>
      <aside className="ib-cta">
        <div>
          <b>Compare the platforms in one place</b>
          <p>Fees, features and an interactive calculator for Upwork, Fiverr, Toptal and MadeVisa.</p>
        </div>
        <div className="ib-cta-btns">
          <Link className="btn btn-ink btn-lg" href="/compare">
            Open the comparison
          </Link>
        </div>
      </aside>
    </div>
  );
}

function Card({ a, featured, fees }: { a: Article; featured?: boolean; fees: { clientPct: number; proPct: number } }) {
  const stat = a.heroStats?.[0];
  return (
    <Link href={`/blog/${a.slug}`} className={`bl-card${featured ? ' bl-feat' : ''}`} style={{ ['--a' as string]: a.accent }}>
      <span className="bl-art" aria-hidden="true">
        {stat ? (
          <>
            <b>{feeText(stat.value, fees)}</b>
            <i>{feeText(stat.label, fees)}</i>
          </>
        ) : null}
        <svg viewBox="0 0 120 40" preserveAspectRatio="none">
          <path d="M0 32 C20 28 30 12 50 18 S80 34 100 10 L120 6 L120 40 L0 40Z" fill="currentColor" opacity=".14" />
          <path d="M0 32 C20 28 30 12 50 18 S80 34 100 10 L120 6" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </span>
      <span className="bl-body">
        <span className="bl-meta">
          {a.category} · {readMinutes(a)} min read
        </span>
        <b className="bl-t">{a.title}</b>
        <span className="bl-d">{feeText(a.description, fees)}</span>
      </span>
    </Link>
  );
}
