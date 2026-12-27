import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ARTICLES, articleBySlug, relatedTo } from '@/lib/content/articles.ts';
import { readMinutes, slugify } from '@/lib/content/types.ts';
import { liveFees, feeText } from '@/lib/content/fees.ts';
import { articleLd, breadcrumbs, ldScript } from '@/lib/content/jsonld.ts';
import { faqJsonLd } from '@/lib/seo.ts';
import { Blocks } from '@/components/content/Blocks.tsx';
import { ReadingProgress } from '@/components/content/ReadingProgress.tsx';
import { Faq } from '@/components/SeoBits.tsx';

export const revalidate = 3600;
export const dynamicParams = false;

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = articleBySlug((await params).slug);
  if (!a) return {};
  const fees = await liveFees();
  const description = feeText(a.description, fees);
  return {
    title: a.seoTitle,
    description,
    keywords: a.keywords,
    alternates: { canonical: `/blog/${a.slug}` },
    openGraph: { type: 'article', title: a.title, description, publishedTime: a.published, modifiedTime: a.updated, section: a.category, tags: a.keywords },
    twitter: { card: 'summary_large_image', title: a.title, description },
  };
}

const fmtDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const a = articleBySlug((await params).slug);
  if (!a) notFound();
  const fees = await liveFees();
  const f = (s: string) => feeText(s, fees);
  const toc = a.blocks.flatMap((b) => (b.t === 'h2' ? [{ id: b.id ?? slugify(b.text), text: f(b.text) }] : []));
  const faq = (a.faq ?? []).map(([q, an]) => [f(q), f(an)] as [string, string]);
  const related = relatedTo(a);
  const ld = [articleLd({ ...a, description: f(a.description) }), breadcrumbs([['Home', '/'], ['Blog', '/blog'], [a.title, `/blog/${a.slug}`]]), ...(faq.length ? [faqJsonLd(faq)] : [])];
  return (
    <article className="ar" style={{ ['--a' as string]: a.accent }}>
      <ReadingProgress />
      <script type="application/ld+json" dangerouslySetInnerHTML={ldScript(ld)} />
      <header className="ar-hero">
        <div className="wrap">
          <nav className="ar-crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link> / <Link href="/blog">Blog</Link> / <span>{a.category}</span>
          </nav>
          <p className="ar-kicker">{a.kicker}</p>
          <h1>{a.title}</h1>
          <p className="ar-desc">{f(a.description)}</p>
          <p className="ar-meta">
            By the MadeVisa team · Updated <time dateTime={a.updated}>{fmtDate(a.updated)}</time> · {readMinutes(a)} min read
          </p>
          {a.heroStats ? (
            <dl className="ar-stats">
              {a.heroStats.map((s) => (
                <div key={s.label}>
                  <dd>{f(s.value)}</dd>
                  <dt>{f(s.label)}</dt>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      </header>
      <div className="wrap ar-layout">
        <div className="ar-body">
          <Blocks blocks={a.blocks} fees={fees} />
          {faq.length ? (
            <section className="ar-faq">
              <h2 id="faq">Frequently asked questions</h2>
              <Faq items={faq} />
            </section>
          ) : null}
        </div>
        <aside className="ar-aside">
          {toc.length ? (
            <nav className="ar-toc" aria-label="On this page">
              <p>On this page</p>
              <ol>
                {toc.map((t) => (
                  <li key={t.id}>
                    <a href={`#${t.id}`}>{t.text}</a>
                  </li>
                ))}
                {faq.length ? (
                  <li>
                    <a href="#faq">FAQ</a>
                  </li>
                ) : null}
              </ol>
            </nav>
          ) : null}
          <div className="ar-side-cta">
            <b>One project. Every role.</b>
            <p>
              Publish free, set a budget per role, pay once. {fees.clientPct}% client fee, {100 - fees.proPct}% to professionals.
            </p>
            <Link href="/submit" className="btn btn-ink">
              Publish a project
            </Link>
          </div>
        </aside>
      </div>
      {related.length ? (
        <section className="wrap ar-related" aria-labelledby="rel-t">
          <h2 id="rel-t">Keep reading</h2>
          <div className="bl-grid">
            {related.map((r) => (
              <Link key={r.slug} href={`/blog/${r.slug}`} className="bl-card" style={{ ['--a' as string]: r.accent }}>
                <span className="bl-body">
                  <span className="bl-meta">
                    {r.category} · {readMinutes(r)} min read
                  </span>
                  <b className="bl-t">{r.title}</b>
                  <span className="bl-d">{f(r.description)}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}
