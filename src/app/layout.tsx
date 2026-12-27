import type { Metadata, Viewport } from 'next';
import './globals.css';
import './v3.css';
import './human.css';
import './content.css';
import './motion.css';
import './madevisa-jobs.css';
import { organization, website, ldScript } from '@/lib/content/jsonld.ts';
import { Header } from '@/components/Header.tsx';
import { NavProgress } from '@/components/NavProgress.tsx';
import { Suspense } from 'react';
import { Footer } from '@/components/Footer.tsx';
import { LabBanner } from '@/components/LabBanner.tsx';
import { MotionProvider } from '@/components/MotionEffects.tsx';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || 'http://localhost:3000'),
  title: { default: 'MadeVisa · Jobs abroad, visa sponsorship, human capabilities & project teams.', template: '%s · MadeVisa' },
  description:
    'MadeVisa connects global job seekers with live employer careers pages and visa sponsorship routes, while helping people measure human capabilities through behavioral assessments and plan multi-role projects.',
  applicationName: 'MadeVisa',
  keywords: ['jobs abroad', 'visa sponsorship jobs', 'human capabilities', 'future of work', 'behavioral assessments', 'workforce intelligence', 'project planner', 'AI era roles'],
  alternates: { types: { 'application/rss+xml': '/blog/rss.xml' } },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon.png', type: 'image/png' },
    ],
    shortcut: '/favicon.png',
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    type: 'website',
    siteName: 'MadeVisa',
    title: 'MadeVisa · Jobs abroad, human capabilities & better teams.',
    description: 'Explore live jobs abroad with visa sponsorship, measure and develop human capabilities, explore 1,000+ professions, and build capable project teams.',
    images: [{ url: '/og-logo.png', alt: 'MadeVisa' }],
  },
  twitter: { card: 'summary_large_image', images: ['/og-logo.png'] },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
};

export const viewport: Viewport = { themeColor: '#ffffff', colorScheme: 'light' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,500;12..96,600;12..96,700;12..96,800&family=JetBrains+Mono:wght@400;500;600&display=swap"
        />
        <script type="application/ld+json" dangerouslySetInnerHTML={ldScript([organization(), website()])} />
      </head>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <LabBanner />
        <Suspense>
          <NavProgress />
        </Suspense>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <MotionProvider />
      </body>
    </html>
  );
}
