import type { MetadataRoute } from 'next';
const appBase = () => (process.env.APP_URL || 'https://madevisa.com').replace(/\/+$/, '');

export default function robots(): MetadataRoute.Robots {
  const base = appBase();
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/settings', '/dashboard', '/inbox', '/earnings', '/seat/', '/pro/setup', '/account', '/i/', '/verify', '/reset', '/check-email', '/*/workspace', '/*/apply', '/*/report'] }],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
