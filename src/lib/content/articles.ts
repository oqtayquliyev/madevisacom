import { ARTICLES_1 } from './articles1.ts';
import { ARTICLES_2 } from './articles2.ts';
import type { Article } from './types.ts';

export const ARTICLES: Article[] = [...ARTICLES_1, ...ARTICLES_2].sort((a, b) => b.updated.localeCompare(a.updated));

export const articleBySlug = (slug: string) => ARTICLES.find((a) => a.slug === slug);

/** Related articles: the listed ones first, then the same category. */
export function relatedTo(a: Article, n = 3): Article[] {
  const listed = (a.related ?? []).map(articleBySlug).filter((x): x is Article => Boolean(x));
  const same = ARTICLES.filter((x) => x.slug !== a.slug && x.category === a.category && !listed.includes(x));
  return [...listed, ...same].slice(0, n);
}
