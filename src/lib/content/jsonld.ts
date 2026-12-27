// Structured data (schema.org) for public pages. Pure functions.

export const siteBase = () => (process.env.APP_URL || 'https://madevisa.com').replace(/\/+$/, '');

export function breadcrumbs(items: [string, string][]) {
  const base = siteBase();
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${base}${path}` })),
  };
}

export function organization() {
  const base = siteBase();
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'MadeVisa',
    url: base,
    logo: `${base}/og-logo.png`,
    description: 'International job discovery, visa sponsorship guidance, human capabilities research, behavioral assessments, and multi-role project planning.',
  };
}

export function website() {
  const base = siteBase();
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'MadeVisa',
    url: base,
    potentialAction: { '@type': 'SearchAction', target: `${base}/jobs?q={search_term_string}`, 'query-input': 'required name=search_term_string' },
  };
}

export function articleLd(a: { slug: string; title: string; description: string; published: string; updated: string; keywords: string[]; category: string }) {
  const base = siteBase();
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: a.title,
    description: a.description,
    datePublished: a.published,
    dateModified: a.updated,
    keywords: a.keywords.join(', '),
    articleSection: a.category,
    mainEntityOfPage: `${base}/blog/${a.slug}`,
    image: `${base}/blog/${a.slug}/opengraph-image`,
    author: { '@type': 'Organization', name: 'MadeVisa', url: base },
    publisher: { '@type': 'Organization', name: 'MadeVisa', logo: { '@type': 'ImageObject', url: `${base}/og-logo.png` } },
  };
}

export function serviceLd(name: string, description: string, path: string, low?: number, high?: number) {
  const base = siteBase();
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name,
    description,
    url: `${base}${path}`,
    serviceType: name,
    areaServed: 'Worldwide',
    provider: { '@type': 'Organization', name: 'MadeVisa', url: base },
    ...(low && high ? { offers: { '@type': 'AggregateOffer', priceCurrency: 'USD', lowPrice: low, highPrice: high } } : {}),
  };
}

export const ldScript = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, '\\u003c') });
