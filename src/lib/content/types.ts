// Content model for the blog, comparison and role landing pages. Pure data, safe in client components.
// Text fields support a tiny inline markup: **bold**, [label](/internal-or-https-link) and fee tokens
// {clientFee} {proFee} {proKeep} that are replaced with the live fees from Admin → Pricing at render time.

export type Tone = 'info' | 'good' | 'warn';

export type Block =
  | { t: 'p'; text: string }
  | { t: 'h2'; text: string; id?: string }
  | { t: 'h3'; text: string }
  | { t: 'list'; items: string[]; ordered?: boolean }
  | { t: 'stats'; items: { value: string; label: string; note?: string }[] }
  | { t: 'bars'; title: string; unit?: string; items: { label: string; value: number; highlight?: boolean; note?: string }[]; note?: string; max?: number }
  | { t: 'donut'; title: string; items: { label: string; value: number; color: string }[]; center?: string; note?: string }
  | { t: 'compare'; title?: string; columns: string[]; rows: string[][]; highlight?: number; note?: string }
  | { t: 'prompt'; title?: string; role: string; context?: string; questions: string[]; note?: string }
  | { t: 'callout'; tone?: Tone; title: string; text: string }
  | { t: 'steps'; items: { title: string; text: string }[] }
  | { t: 'timeline'; items: { when: string; title: string; text: string }[] }
  | { t: 'split'; title?: string; left: { label: string; items: string[] }; right: { label: string; items: string[] } }
  | { t: 'feeCalc'; budget?: number }
  | { t: 'roleCards'; slugs: string[] }
  | { t: 'cta'; title: string; text: string; href: string; label: string; secondary?: { href: string; label: string } };

export type Category = 'Comparisons' | 'Hiring guides' | 'Future of work' | 'Pricing and fees' | 'For freelancers';

export interface Article {
  slug: string;
  title: string;
  /** Shorter title for <title>, under ~60 characters. */
  seoTitle: string;
  description: string;
  category: Category;
  published: string;
  updated: string;
  keywords: string[];
  /** A short line shown above the title. */
  kicker: string;
  /** Hero numbers shown as an infographic strip under the title. */
  heroStats?: { value: string; label: string }[];
  /** Accent color for the card and hero art. */
  accent: string;
  blocks: Block[];
  faq?: [string, string][];
  related?: string[];
}

export const CATEGORIES: Category[] = ['Comparisons', 'Hiring guides', 'Future of work', 'Pricing and fees', 'For freelancers'];

export const catSlug = (c: Category) => c.toLowerCase().replace(/[^a-z]+/g, '-');

/** Words in an article, for the reading time. */
export function wordCount(a: Article): number {
  const parts: string[] = [a.title, a.description];
  for (const b of a.blocks) {
    if ('text' in b && typeof b.text === 'string') parts.push(b.text);
    if (b.t === 'list') parts.push(...b.items);
    if (b.t === 'steps' || b.t === 'timeline') parts.push(...b.items.map((i) => `${i.title} ${i.text}`));
    if (b.t === 'prompt') parts.push(...b.questions);
    if (b.t === 'compare') parts.push(...b.rows.flat());
    if (b.t === 'split') parts.push(...b.left.items, ...b.right.items);
  }
  for (const [q, an] of a.faq ?? []) parts.push(q, an);
  return parts.join(' ').split(/\s+/).filter(Boolean).length;
}

export const readMinutes = (a: Article) => Math.max(3, Math.round(wordCount(a) / 220));

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/\*\*|\[|\]\([^)]*\)/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
