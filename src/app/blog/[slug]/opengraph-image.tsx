// A share image per article: title, category and the headline stat, in the article's accent color.
import { ImageResponse } from 'next/og';
import { ARTICLES, articleBySlug } from '@/lib/content/articles.ts';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'MadeVisa article';

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

const clean = (s: string) => s.replace(/\{clientFee\}|\{proFee\}/g, '10%').replace(/\{proKeep\}/g, '90%');

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const a = articleBySlug((await params).slug);
  const stat = a?.heroStats?.[0];
  const accent = a?.accent ?? '#ff5a1f';
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 64, background: '#ffffff', fontFamily: 'sans-serif' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 44, height: 44, borderRadius: 22, background: '#ff5a1f' }} />
          <div style={{ fontSize: 30, fontWeight: 700, color: '#141416' }}>MadeVisa</div>
          <div style={{ marginLeft: 'auto', fontSize: 24, color: accent, border: `2px solid ${accent}`, borderRadius: 999, padding: '6px 18px' }}>{a?.category ?? 'Blog'}</div>
        </div>
        <div style={{ fontSize: 64, fontWeight: 700, color: '#141416', lineHeight: 1.08, letterSpacing: -2, maxWidth: 1050 }}>{a ? a.title : 'MadeVisa blog'}</div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 24 }}>
          {stat ? (
            <div style={{ display: 'flex', flexDirection: 'column', background: '#f6f6f7', borderRadius: 20, padding: '18px 28px', borderLeft: `8px solid ${accent}` }}>
              <div style={{ fontSize: 56, fontWeight: 700, color: accent }}>{clean(stat.value)}</div>
              <div style={{ fontSize: 24, color: '#45464d' }}>{clean(stat.label)}</div>
            </div>
          ) : null}
          <div style={{ marginLeft: 'auto', fontSize: 26, color: '#74757e' }}>One project. Every role. Paid on approval.</div>
        </div>
      </div>
    ),
    size,
  );
}
