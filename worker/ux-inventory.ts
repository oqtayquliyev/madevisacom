// Verified Product Inventory & Live D1 Metrics collector for the Admin UX Case Study & Evidence Center.
// Every fact in PRODUCT_INVENTORY is directly audited from the MadeVisa codebase.
// Every metric in collectLiveMetrics() is queried directly from Cloudflare D1 with source + date range.
// Missing/untracked items are explicitly labeled as unavailable — never invented.

import type { Env } from './db';
import { blobText, runs } from './db';
import { countryName } from './parts';
import { visaGuides } from '../content/visa/index';

export type VerificationTag = 'verified' | 'inferred' | 'missing';
export type SectionStatus = 'analyzed' | 'evidence_available' | 'needs_review' | 'missing_evidence' | 'ready';

export type SearchMechanism = {
  aspect: string;
  status: VerificationTag;
  implementation: string;
  codeRef: string;
  indeedRelevance: string;
};

export type JourneyStage = {
  id: string;
  step: number;
  label: string;
  route: string;
  status: VerificationTag;
  userGoal: string;
  actualUi: string;
  frictionPoint: string;
  codeRef: string;
};

export type DesignTokenSpecimen = {
  name: string;
  token: string;
  lightValue: string;
  darkValue: string;
  usage: string;
};

export type ComponentAudit = {
  name: string;
  category: string;
  status: VerificationTag;
  implementation: string;
  states: string;
  inconsistencyNote: string;
  codeRef: string;
};

export type BreakpointAudit = {
  viewport: string;
  width: string;
  layoutChanges: string;
  navigationBehavior: string;
  filterAndCards: string;
};

export type LiveMetrics = {
  collectedAt: string;
  dataSource: string;
  dateRange: {
    earliestPosted: string | null;
    latestPosted: string | null;
    windowLabel: string;
  };
  totals: {
    liveJobs: number;
    visaJobs: number;
    notVisaJobs: number;
    visaUnstated: number;
    remoteJobs: number;
    salaryShown: number;
    companies: number;
    countries: number;
    new24h: number;
    new7d: number;
    visaGuideCount: number;
    runsRecorded: number;
    lastRunAt: string | null;
    listUpdatedAt: string | null;
  };
  percentages: {
    visaRate: number;
    remoteRate: number;
    salaryRate: number;
  };
  topCountries: { code: string; name: string; total: number; visa: number }[];
  topCompanies: { name: string; total: number; visa: number }[];
  platforms: { key: string; label: string; total: number; companies: number; visa: number }[];
  byArrangement: { label: string; total: number }[];
  perDay: { date: string; total: number; visa: number }[];
  unavailableMetrics: {
    metric: string;
    status: 'Unavailable';
    reason: string;
    recommendedSource: string;
  }[];
  dbNotice: string | null;
};

const PLATFORM_LABELS: Record<string, string> = {
  greenhouse: 'Greenhouse ATS',
  lever: 'Lever ATS',
  ashby: 'Ashby ATS',
  smartrecruiters: 'SmartRecruiters',
  workable: 'Workable',
  arbeitnow: 'Arbeitnow',
  remotive: 'Remotive',
  jobicy: 'Jobicy',
};

export const PRODUCT_INVENTORY = {
  productName: 'MadeVisa',
  domain: 'madevisa.com',
  architecturePipeline: [
    {
      step: '01',
      id: 'career-pages',
      title: 'Company Career Pages',
      status: 'verified',
      tier: 'LIVE PRODUCT + PREVIOUS SCALE',
      summary: 'Direct employer ATS endpoints (Greenhouse, Lever, Ashby, SmartRecruiters, Workable, Arbeitnow, Remotive, Jobicy) rather than scraped middlemen.',
      detail: 'Earlier full-platform crawl reached 3,000+ company career pages; current lightweight production pipeline curates high-signal international ATS feeds.',
      codeRef: 'fetcher/companies.json',
    },
    {
      step: '02',
      id: 'acquisition',
      title: 'Data Acquisition',
      status: 'verified',
      tier: 'LIVE PRODUCT',
      summary: 'Automated GitHub Actions ingestion pipeline running every 15 minutes with feed-level health tracking and failure isolation.',
      detail: 'Logs added, removed, and failed feed counts per run into the D1 runs table for transparent operational monitoring.',
      codeRef: 'fetcher/run.ts, .github/workflows/daily-jobs.yml',
    },
    {
      step: '03',
      id: 'processing',
      title: 'Job Processing',
      status: 'verified',
      tier: 'LIVE PRODUCT',
      summary: 'Normalizes ISO-2 countries, cities, work modes (remote/hybrid/onsite), explicit visa sponsorship signals, salary extraction, and HTML sanitization.',
      detail: 'Strict HTML sanitization strips unsafe scripts while preserving clean readable formatting for job descriptions.',
      codeRef: 'fetcher/run.ts, sanitize-html',
    },
    {
      step: '04',
      id: 'database',
      title: 'Database (Cloudflare D1)',
      status: 'verified',
      tier: 'LIVE PRODUCT',
      summary: 'Edge SQLite database storing indexed jobs, pre-built JSON blobs, sync run history, and persistent admin UX case study tables.',
      detail: 'Pre-chunked blobs keep reads far inside Cloudflare free-tier limits while enabling sub-50ms edge responses.',
      codeRef: 'schema.sql, worker/db.ts, worker/sync.ts',
    },
    {
      step: '05',
      id: 'search-filtering',
      title: 'Search & Filtering',
      status: 'verified',
      tier: 'LIVE PRODUCT',
      summary: 'Instant 120ms debounced client-side multi-word diacritic-normalized search across title, company, city, country, remote flag, and visa route.',
      detail: 'Idle background prefetch of ~250KB compressed /api/jobs.json cached 10 minutes in localStorage with URL-synced history.replaceState.',
      codeRef: 'client/board.ts',
    },
    {
      step: '06',
      id: 'job-discovery',
      title: 'Job Discovery',
      status: 'verified',
      tier: 'LIVE PRODUCT',
      summary: 'Direct-to-jobs board, notched freshness cards, Visa Strip layout, 21 country work-visa guides, Job Market velocity, and country SEO pages.',
      detail: 'Programmatic /jobs/in/:slug and /jobs/in/:slug/visa-sponsorship pages with XML sitemaps and JSON-LD JobPosting graphs.',
      codeRef: 'worker/pages/jobs.ts, worker/seo.ts',
    },
    {
      step: '07',
      id: 'candidate-experience',
      title: 'Candidate Experience',
      status: 'verified',
      tier: 'LIVE PRODUCT',
      summary: 'High-focus job detail pages, 100% browser-local PDF/DOCX CV skill matching (zero server upload), and direct 1-click apply on employer ATS.',
      detail: 'Zero-account public architecture removes sign-up friction; earlier version also explored candidate accounts, alerts, and saved searches.',
      codeRef: 'worker/pages/job.ts, client/cv.ts, lib/cv/*',
    },
  ],
  productTiers: {
    live: [
      { title: 'Direct-to-Jobs Board & Notched Cards', desc: 'Instant SSR first paint with 3h/2d circular freshness notches, NEW/VISA/REMOTE tags, and full-card clickability.' },
      { title: 'Client-Side Multi-Facet Search', desc: '120ms debounced diacritic-tolerant search combined with Country, Freshness (24h–14d), Visa, Remote, and Salary filters.' },
      { title: 'Visa Sponsorship Strip & 21 Country Guides', desc: 'Maps sponsored jobs directly to national work-visa routes, validity windows, and PR pathways.' },
      { title: '100% Browser-Local CV Matcher', desc: 'Reads PDF, DOCX, ODT, and RTF resumes in-browser via pdf.js + fflate to score job skill fit with zero server uploads.' },
      { title: 'Job Market Intelligence & Country SEO', desc: 'Calm solid hiring velocity infographics plus programmatic /jobs/in/:slug SEO pages and XML sitemaps.' },
    ],
    previous: [
      { title: '3,000+ Company Career Page Aggregator', desc: 'Earlier full-scale MadeVisa crawler architecture aggregating direct postings across 3,000+ international employer career portals.' },
      { title: 'Candidate Accounts, Profiles & Email Alerts', desc: 'Previous platform iteration with organic candidate signups (300+), saved jobs, personalized notifications, and visa plans (routes now 301-redirect to /).' },
      { title: 'Employer Intelligence & Company Scores', desc: 'Earlier company sponsorship scorecards and employer insights (/company-scores, /ghostgood) consolidated into /job-market.' },
      { title: 'Paid Membership & Sponsorship Plans', desc: 'Validated early willingness to pay (2 paying customers) before simplifying into a fast, zero-paywall public discovery utility.' },
    ],
    planned: [
      { title: 'Structured Typeahead Autocomplete', desc: 'Instant role, company, skill, and country suggestions under the search bar to reduce zero-result queries.' },
      { title: 'Relevance Ranking & Hybrid Work-Mode Facet', desc: 'Switch between Newest and Relevance on active keyword queries plus dedicated On-site / Hybrid / Remote segmentation.' },
      { title: 'Dismissible Filter Chips & 1-Click Empty Recovery', desc: 'Inline removable active filters and instant "Expand to 14 days" recovery when narrow filters return zero jobs.' },
      { title: 'Cookieless Conversion & Funnel Telemetry', desc: 'Privacy-preserving outbound Apply CTR, filter engagement, and CV-match completion analytics in D1.' },
    ],
  },
  stack: {
    runtime: 'Cloudflare Workers (TypeScript SSR + Edge Cache)',
    database: 'Cloudflare D1 (SQLite — tables: jobs, blobs, runs, plus admin ux_* tables)',
    frontend: 'Server-rendered HTML + modular vanilla TypeScript bundles via esbuild (board.ts, cv.ts, ui.ts, ux-admin.ts)',
    styling: 'Custom CSS design tokens (public/retro.css for public site, public/admin.css for admin)',
    ingestion: 'Automated GitHub Actions job cycle every 15 minutes (fetcher/run.ts -> POST /api/sync)',
    auth: 'Zero candidate accounts/registration; Admin routes (/admin/*) protected by Cloudflare Access RS256 JWT verification',
    seo: 'Dynamic XML sitemap index (sitemap-pages, sitemap-countries, sitemap-jobs) + JSON-LD JobPosting/ItemList/FAQPage/BreadcrumbList',
  },
  routes: [
    { path: '/', name: 'Home & Live Job Board', type: 'Public SSR + Client Filter', codeRef: 'worker/pages/jobs.ts, client/board.ts' },
    { path: '/jobs/visa-sponsorship', name: 'Visa Sponsorship Jobs Hub', type: 'Public SSR + Visa Strip Cards', codeRef: 'worker/pages/jobs.ts' },
    { path: '/jobs/in/:slug', name: 'Country-Specific SEO Job Board', type: 'Programmatic SEO + Filtered Board', codeRef: 'worker/seo.ts, worker/pages/jobs.ts' },
    { path: '/jobs/in/:slug/visa-sponsorship', name: 'Country Visa Sponsorship SEO Page', type: 'Programmatic SEO + Visa Strip', codeRef: 'worker/seo.ts, worker/pages/jobs.ts' },
    { path: '/jobs/:slug/:id', name: 'Job Description & Direct Apply Page', type: 'Public SSR + Client CV Match', codeRef: 'worker/pages/job.ts, client/cv.ts' },
    { path: '/destinations', name: 'Work Visas Hub (21 Countries)', type: 'Public SSR + Infographics', codeRef: 'worker/pages/destinations.ts' },
    { path: '/destinations/:slug', name: 'Country Work Visa Guide', type: 'Public SSR + Visa Route Cards', codeRef: 'worker/pages/destinations.ts, content/visa/*' },
    { path: '/job-market', name: 'Job Market Analytics & Hiring Velocity', type: 'Public SSR + Data Visualizations', codeRef: 'worker/pages/market.ts' },
    { path: '/cv-match', name: 'Local In-Browser CV Matcher', type: 'Client-side PDF/DOCX/ODT Parser', codeRef: 'worker/pages/misc.ts, client/cv.ts, lib/cv/*' },
    { path: '/book', name: 'Relocation Book Landing Page', type: 'Public Content Page', codeRef: 'worker/pages/misc.ts' },
    { path: '/admin', name: 'Admin Operational Overview', type: 'Protected (Cloudflare Access)', codeRef: 'worker/admin.ts' },
    { path: '/admin/ux-case-study', name: 'UX Case Study & Design Evidence Center', type: 'Protected (Cloudflare Access)', codeRef: 'worker/ux-case-study.ts, client/ux-admin.ts' },
  ],
  searchAndFiltering: [
    {
      aspect: 'Job search input behavior',
      status: 'verified',
      implementation: 'Live text input (#f-q) with 120ms debounce, NFKD Unicode diacritic normalization, and case-insensitive multi-word AND matching across job title, company, city, country name, remote flag, and country visa route name.',
      codeRef: 'client/board.ts:41,97-149,329-348',
      indeedRelevance: 'Directly demonstrates sub-150ms perceived search latency and diacritic-tolerant international query parsing.',
    },
    {
      aspect: 'Search suggestions & autocomplete',
      status: 'missing',
      implementation: 'Not currently implemented. Users type free-form keywords without typeahead suggestions, recent searches, or synonym expansion.',
      codeRef: 'worker/pages/jobs.ts (input#f-q)',
      indeedRelevance: 'High-impact proposed UX experiment for Indeed portfolio: structured title/location/skill autocomplete.',
    },
    {
      aspect: 'Location & country filtering',
      status: 'verified',
      implementation: 'Country dropdown (#f-country) synced with ISO-2 codes, quick country corridor filter pills on /jobs/visa-sponsorship ([data-corridor]), and dedicated SEO routes (/jobs/in/:slug).',
      codeRef: 'client/board.ts:129,252-256,357-371',
      indeedRelevance: 'Shows dual-entry location discovery: interactive filter controls plus crawlable SEO landing pages.',
    },
    {
      aspect: 'Freshness / posting date filtering',
      status: 'verified',
      implementation: 'Timeframe dropdown (#f-days) supporting Any time, 24h, 3d, 7d, and 14d windows filtered against Unix posted_at timestamps; NEW badge marks listings posted within 6 hours.',
      codeRef: 'client/board.ts:124,133,151-158',
      indeedRelevance: 'Addresses job-seeker freshness anxiety — a core retention driver on high-volume job boards.',
    },
    {
      aspect: 'Visa sponsorship filtering',
      status: 'verified',
      implementation: 'Explicit checkbox toggle (visa=1) plus dedicated /jobs/visa-sponsorship experience switching cards to Visa Strip layout showing primary national visa route, validity, and PR pathway.',
      codeRef: 'client/board.ts:130,194-233',
      indeedRelevance: 'Differentiated domain filter solving international candidates’ highest-friction ambiguity.',
    },
    {
      aspect: 'Remote & work mode filtering',
      status: 'verified',
      implementation: 'Remote-only checkbox toggle (remote=1) matching remote flag or arrangement === "remote". Hybrid is surfaced as a card badge, though no dedicated Hybrid-only checkbox exists yet.',
      codeRef: 'client/board.ts:131,159-160',
      indeedRelevance: 'Clean binary toggle today; Opportunity: segmented Work Mode selector (On-site / Hybrid / Remote).',
    },
    {
      aspect: 'Salary & company filtering',
      status: 'verified',
      implementation: 'Salary-shown boolean filter (salary=1) and URL company query filter (?company=...) linked from job detail pages and admin company tables. Numeric salary range slider is not implemented.',
      codeRef: 'client/board.ts:132,134',
      indeedRelevance: 'Transparent compensation filter without inventing unverified salary estimates.',
    },
    {
      aspect: 'Job type, category & industry filtering',
      status: 'missing',
      implementation: 'Employment type and department are stored on individual job detail records when provided by ATS feeds, but are not exposed as interactive board-level facet filters in /api/jobs.json.',
      codeRef: 'schema.sql:22-25, client/board.ts:106',
      indeedRelevance: 'Clear gap to highlight in UX Roadmaps & Proposed Experiments for faceted discovery.',
    },
    {
      aspect: 'Sorting mechanism',
      status: 'verified',
      implementation: 'Fixed newest-first ordering by posted_at DESC. No user-facing sort switcher (e.g., relevance or salary sort) is currently exposed.',
      codeRef: 'worker/db.ts:87, client/board.ts:121-149',
      indeedRelevance: 'Predictable chronological feed for freshness; Opportunity: relevance ranking when keyword query is active.',
    },
    {
      aspect: 'Search results & pagination',
      status: 'verified',
      implementation: '30 jobs per page with Previous/Next pager, live filtered result counter (#board-count), full-card clickable hit target, notch circular timestamp badge (e.g. 3h ago / 2d ago), and 1-click copy link.',
      codeRef: 'client/board.ts:19,181-281',
      indeedRelevance: 'Balances scannable density, fast scanning of freshness/location, and low-friction sharing.',
    },
    {
      aspect: 'Empty states',
      status: 'verified',
      implementation: 'Displays plain-language recovery copy: "No jobs match. Try fewer words, another country, or untick a filter." No 1-click "Reset all filters" button yet.',
      codeRef: 'client/board.ts:274',
      indeedRelevance: 'Helpful copy today; Quick UX win: add a 1-click filter reset button + suggested nearby countries.',
    },
    {
      aspect: 'Loading & caching performance states',
      status: 'verified',
      implementation: 'Server-rendered initial 30 jobs paint instantly. Full ~250KB compressed JSON index (/api/jobs.json) warms on filter focus/pointerdown or requestIdleCallback, caches 10 minutes in localStorage (mv:jobs), and shows inline #board-sync indicator only while actively fetching.',
      codeRef: 'client/board.ts:20-21,60-95,299-346,382-405',
      indeedRelevance: 'Demonstrates performance-conscious UX engineering: zero blocking spinner on first visit, instant client filtering thereafter.',
    },
    {
      aspect: 'Error & degraded states',
      status: 'verified',
      implementation: 'If /api/jobs.json fetch fails or localStorage is blocked in private mode, errors are caught gracefully and the server-rendered job list remains intact and usable.',
      codeRef: 'client/board.ts:75-77,323-325,401-403',
      indeedRelevance: 'Progressive enhancement keeps core discovery resilient under network failure.',
    },
    {
      aspect: 'URL state & filter combinations',
      status: 'verified',
      implementation: 'All active filters (q, country, days, visa, remote, salary, company, page) combine via AND logic and synchronize immediately to the URL via history.replaceState for shareable filtered views.',
      codeRef: 'client/board.ts:282-292',
      indeedRelevance: 'Enables bookmarkable, shareable searches and preserves context across navigation.',
    },
  ] as SearchMechanism[],
  candidateJourney: [
    {
      id: 'discovery',
      step: 1,
      label: 'Discovery & Entry',
      route: '/ or /jobs/in/:slug',
      status: 'verified',
      userGoal: 'Immediately verify whether fresh international or visa-sponsored roles exist in target countries.',
      actualUi: 'Direct-to-jobs homepage with live 24h counter, glassmorphic sticky navigation, or programmatic country SEO landing pages with local visa briefs.',
      frictionPoint: 'First-time visitors have no onboarding selector for target citizenship/skillset; discovery starts broad.',
      codeRef: 'worker/pages/jobs.ts, worker/seo.ts',
    },
    {
      id: 'search',
      step: 2,
      label: 'Keyword Search',
      route: '/?q=...',
      status: 'verified',
      userGoal: 'Find relevant roles by job title, company, stack, city, or visa program.',
      actualUi: 'Prominent search bar with animated border highlight, 120ms debounced client-side multi-word matching, and zero page reload.',
      frictionPoint: 'No autocomplete suggestions, typo tolerance, or synonym expansion (e.g., "UX" vs "Product Designer").',
      codeRef: 'client/board.ts:97-149',
    },
    {
      id: 'filtering',
      step: 3,
      label: 'Multi-Facet Filtering',
      route: '/?country=DE&visa=1&days=7',
      status: 'verified',
      userGoal: 'Narrow down listings by country, freshness, visa sponsorship, remote work, and disclosed salary.',
      actualUi: 'Equal-height country & recency dropdowns, Visa/Remote/Salary toggles, URL persistence, and corridor chips on /jobs/visa-sponsorship.',
      frictionPoint: 'No active filter pills with individual dismiss X, no Reset All button, and no department/seniority facet.',
      codeRef: 'client/board.ts:108-149,267-292',
    },
    {
      id: 'evaluate',
      step: 4,
      label: 'Job Details & Local CV Fit',
      route: '/jobs/:slug/:id',
      status: 'verified',
      userGoal: 'Assess role scope, compensation, sponsorship status, and personal CV fit before investing application time.',
      actualUi: 'High-contrast job hero with unified monochrome metadata icons, direct sanitized employer description, symmetrical action bar, and optional 100% browser-local PDF/DOCX CV match scorer.',
      frictionPoint: 'Cannot save/bookmark jobs across devices (no accounts by design); CV match requires manual file upload on first visit.',
      codeRef: 'worker/pages/job.ts, client/cv.ts',
    },
    {
      id: 'apply',
      step: 5,
      label: 'Direct External Apply',
      route: 'External Employer ATS (Greenhouse, Lever, Ashby, etc.)',
      status: 'verified',
      userGoal: 'Apply directly on the hiring company’s verified careers portal without middlemen or paywalls.',
      actualUi: 'High-visibility right-aligned "Apply directly on [domain]" primary CTA linking straight to the employer ATS URL, alongside Copy Link and More at [Company] secondary CTAs.',
      frictionPoint: 'Outbound apply clicks and employer ATS completion rates are not tracked today, creating an analytics blind spot.',
      codeRef: 'worker/pages/job.ts',
    },
  ] as JourneyStage[],
  missingPlatformFeatures: [
    'Candidate accounts, authentication, login, or saved profiles (intentionally omitted on public site; old /login and /register routes 301-redirect to /).',
    'Saved jobs / bookmarks / email job alerts.',
    'In-platform job application submission or application tracking.',
    'Employer self-serve dashboard or job posting portal.',
    'Behavioral product analytics (search queries, filter clicks, outbound apply CTR, user sessions, A/B testing framework).',
  ],
  designSystem: {
    typography: [
      { role: 'Primary UI & Headings', family: 'Plus Jakarta Sans', weights: '400, 500, 600, 700, 800', usage: 'Navigation, page titles, metadata, forms, job detail H1, infographics, admin UI.' },
      { role: 'Job Card Titles & Tabular Data', family: 'Space Mono', weights: '400, 700', usage: 'Job card headline hierarchy on board listings, timestamps, monospace technical labels.' },
    ],
    colors: [
      { name: 'Canvas Background', token: '--bg', lightValue: '#ffffff', darkValue: '#000000', usage: 'Primary viewport surface across public board and detail pages.' },
      { name: 'Elevated Surface', token: '--surface', lightValue: '#f8fafc', darkValue: '#111216', usage: 'Job cards, metadata blocks, admin cards, search controls.' },
      { name: 'Primary Ink', token: '--ink', lightValue: '#0f172a', darkValue: '#f8fafc', usage: 'Headings, job titles, high-contrast primary typography.' },
      { name: 'Secondary Muted Ink', token: '--muted', lightValue: '#64748b', darkValue: '#94a3b8', usage: 'Metadata labels, icons, helper copy, captions.' },
      { name: 'Action Blue / Cobalt', token: '--accent', lightValue: '#2563eb', darkValue: '#3b82f6', usage: 'Primary links, active states, visa route highlights, charts.' },
      { name: 'Freshness / Live Green', token: '--good', lightValue: '#059669', darkValue: '#10b981', usage: 'Live 24h job counter, healthy feed status, positive CV match scores.' },
      { name: 'Urgency / NEW Red', token: '--new', lightValue: '#dc2626', darkValue: '#ef4444', usage: 'NEW badge (<6h jobs) in both light and dark modes, error notices.' },
    ] as DesignTokenSpecimen[],
    components: [
      {
        name: 'Sticky Glassmorphic Header & Nav',
        category: 'Navigation',
        status: 'verified',
        implementation: 'Left-aligned nav links with uniform rectangular hover targets, glassmorphic active state, scroll-triggered backdrop blur, and dark-mode toggle.',
        states: 'Default, Hover, Active (glass), Scrolled (blurred), Dark mode',
        inconsistencyNote: 'Public header uses public/retro.css while Admin header uses public/admin.css with separate height and button tokens.',
        codeRef: 'worker/html.ts, public/retro.css',
      },
      {
        name: 'Search & Equal-Height Filter Bar',
        category: 'Search & Inputs',
        status: 'verified',
        implementation: 'Subtle grey search field with subtle animated outline accent paired with equal-height Country and Timeframe selects plus Visa/Remote/Salary checkboxes.',
        states: 'Idle, Focus, Active filtering, Loading (#board-sync)',
        inconsistencyNote: 'Filter checkboxes do not yet render removable active-filter summary chips or a 1-click Clear All action.',
        codeRef: 'worker/pages/jobs.ts, client/board.ts',
      },
      {
        name: 'Notched Job Card & Visa Strip Card',
        category: 'Data Display',
        status: 'verified',
        implementation: 'Full-card clickable surface with top-right solid black circular timestamp notch (white text: 3h ago / 2d ago), NEW/VISA/REMOTE badges, flag indicator, View role CTA, and Copy Link icon.',
        states: 'Default, Hover (pointer cursor + elevation), Fresh (<6h), Visa Strip variant',
        inconsistencyNote: 'Uses Space Mono for card titles while Job Detail H1 uses Plus Jakarta Sans — creates stylistic contrast that should be documented deliberately.',
        codeRef: 'worker/pages/jobs.ts, client/board.ts:186-250',
      },
      {
        name: 'Job Detail Action Bar & Metadata Strip',
        category: 'Job Detail',
        status: 'verified',
        implementation: 'Monochrome grey icons across Location, Work Mode, Compensation, Team, and Careers Page; symmetrical action group with prominent right-aligned Apply Directly CTA and transparent secondary CTAs.',
        states: 'Default, Hover, Copied feedback, Dark mode',
        inconsistencyNote: 'Button styles split across .jc-pill-btn, .btn, and detail CTA classes rather than a single consolidated button primitive.',
        codeRef: 'worker/pages/job.ts, public/retro.css',
      },
      {
        name: 'Calm Solid Infographics & Charts',
        category: 'Data Visualization',
        status: 'verified',
        implementation: 'Solid-fill horizontal bars, aligned HTML axes, and round velocity points used on /job-market, /destinations, and /admin without muddy gradients.',
        states: 'Light mode, Dark mode, Responsive stacking',
        inconsistencyNote: 'Public /job-market charts and /admin charts share visual philosophy but use separate CSS classes.',
        codeRef: 'worker/pages/market.ts, worker/pages/destinations.ts, worker/admin.ts',
      },
      {
        name: 'Local CV Match Dropzone & Breakdown',
        category: 'Candidate Utility',
        status: 'verified',
        implementation: '100% browser-side PDF/DOCX/ODT/RTF parser using pdf.js + fflate, persisting in localStorage (mv:cv) and scoring job skills without server upload.',
        states: 'Empty dropzone, Drag-over, Parsing, Scored (Good/Mid/Low), Error',
        inconsistencyNote: 'Uses native browser alert() in localStorage failure fallback (client/cv.ts:32); should be replaced with inline alert banner.',
        codeRef: 'client/cv.ts, lib/cv/match.ts',
      },
    ] as ComponentAudit[],
    breakpoints: [
      {
        viewport: 'Desktop Wide',
        width: '>= 1120px',
        layoutChanges: 'Multi-column job card grid (3 columns), full horizontal filter row, side-by-side infographic grids.',
        navigationBehavior: 'Full single-row sticky navigation bar with icon + text links and theme toggle.',
        filterAndCards: 'Search + selects inline; full Visa Strip 3-zone layout.',
      },
      {
        viewport: 'Tablet / Small Laptop',
        width: '760px – 1119px',
        layoutChanges: '2-column job card grid, wrapping filter controls, 2-column admin KPI grid.',
        navigationBehavior: 'Compact horizontal header spacing; nav links maintain rectangular hit area.',
        filterAndCards: 'Visa strip stacks route panel gracefully below role header.',
      },
      {
        viewport: 'Mobile',
        width: '< 760px',
        layoutChanges: 'Single-column job cards, full-width stacked inputs, vertical action CTAs, full-width charts.',
        navigationBehavior: 'Compact brand + mobile-friendly nav wrapping / drawer layout; touch-sized controls.',
        filterAndCards: 'Search input full width; Country & Timeframe selects stack cleanly with equal height.',
      },
    ] as BreakpointAudit[],
  },
  seoArchitecture: {
    verifiedItems: [
      'Programmatic country job pages at /jobs/in/:slug and /jobs/in/:slug/visa-sponsorship for all 21 visa guide countries plus active countries in D1.',
      'Dedicated XML sitemap index (/sitemap.xml) splitting /sitemap-pages.xml, /sitemap-countries.xml, and /sitemap-jobs.xml.',
      'Structured Schema.org JSON-LD output including JobPosting, CollectionPage/ItemList, FAQPage, and BreadcrumbList.',
      'Canonical URLs, OpenGraph tags, clean semantic headings, and 301 legacy route consolidation.',
    ],
    missingItems: [
      'Google Search Console impressions, clicks, and average ranking position data (not integrated via API; can be entered manually with source + date in Analytics & Metrics).',
    ],
  },
};

export async function collectLiveMetrics(env: Env): Promise<LiveMetrics> {
  const collectedAt = new Date().toISOString();
  const unavailableMetrics = [
    {
      metric: 'User registrations & active candidate accounts',
      status: 'Unavailable' as const,
      reason: 'MadeVisa intentionally has no candidate login, registration, or user accounts table.',
      recommendedSource: 'N/A — zero-account product architecture (highlight as a deliberate low-friction UX choice).',
    },
    {
      metric: 'Search query logs & top keywords',
      status: 'Unavailable' as const,
      reason: 'Search runs 100% client-side in memory against /api/jobs.json without server-side query logging.',
      recommendedSource: 'Add privacy-safe aggregated event beacons or enter manual sample insights if later instrumented.',
    },
    {
      metric: 'Filter usage breakdown',
      status: 'Unavailable' as const,
      reason: 'Client filter interactions are not persisted to D1.',
      recommendedSource: 'Cloudflare Web Analytics / custom event endpoint (not yet instrumented).',
    },
    {
      metric: 'Outbound Apply CTR & job view-to-apply conversion',
      status: 'Unavailable' as const,
      reason: 'Apply CTAs link directly to external employer ATS URLs without click-tracking redirects.',
      recommendedSource: 'Privacy-preserving outbound click beacon or manual Cloudflare Analytics export.',
    },
    {
      metric: 'Organic SEO traffic & Search Console rankings',
      status: 'Unavailable' as const,
      reason: 'No Google Search Console API integration in this Cloudflare Worker.',
      recommendedSource: 'Enter verified GSC exports manually under Analytics & Metrics with exact date range.',
    },
  ];

  const base: LiveMetrics = {
    collectedAt,
    dataSource: 'Cloudflare D1 (tables: jobs, blobs, runs)',
    dateRange: { earliestPosted: null, latestPosted: null, windowLabel: 'No live rows yet' },
    totals: {
      liveJobs: 0,
      visaJobs: 0,
      notVisaJobs: 0,
      visaUnstated: 0,
      remoteJobs: 0,
      salaryShown: 0,
      companies: 0,
      countries: 0,
      new24h: 0,
      new7d: 0,
      visaGuideCount: visaGuides.length,
      runsRecorded: 0,
      lastRunAt: null,
      listUpdatedAt: null,
    },
    percentages: { visaRate: 0, remoteRate: 0, salaryRate: 0 },
    topCountries: [],
    topCompanies: [],
    platforms: [],
    byArrangement: [],
    perDay: [],
    unavailableMetrics,
    dbNotice: null,
  };

  try {
    const dayAgo = new Date(Date.now() - 86_400_000).toISOString();
    const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
    const platExpr = "CASE WHEN instr(source, ':') > 0 THEN substr(source, 1, instr(source, ':') - 1) ELSE source END";

    const [tot, countries, companies, platforms, arrangements, perDay, recentRuns, jobsBlob] = await Promise.all([
      env.DB.prepare(
        `SELECT
           count(*) AS n,
           coalesce(sum(CASE WHEN visa = 'offered' THEN 1 ELSE 0 END), 0) AS visa,
           coalesce(sum(CASE WHEN visa = 'not_offered' THEN 1 ELSE 0 END), 0) AS not_visa,
           coalesce(sum(CASE WHEN remote = 1 OR arrangement = 'remote' THEN 1 ELSE 0 END), 0) AS remote,
           coalesce(sum(CASE WHEN salary IS NOT NULL AND salary != '' THEN 1 ELSE 0 END), 0) AS salary,
           count(DISTINCT company) AS companies,
           count(DISTINCT country) AS countries,
           coalesce(sum(CASE WHEN posted_at >= ? THEN 1 ELSE 0 END), 0) AS new24h,
           coalesce(sum(CASE WHEN posted_at >= ? THEN 1 ELSE 0 END), 0) AS new7d,
           min(posted_at) AS min_posted,
           max(posted_at) AS max_posted
         FROM jobs`
      )
        .bind(dayAgo, weekAgo)
        .first<{
          n: number;
          visa: number;
          not_visa: number;
          remote: number;
          salary: number;
          companies: number;
          countries: number;
          new24h: number;
          new7d: number;
          min_posted: string | null;
          max_posted: string | null;
        }>(),
      env.DB.prepare(
        `SELECT country AS code, count(*) AS total, coalesce(sum(CASE WHEN visa = 'offered' THEN 1 ELSE 0 END), 0) AS visa
         FROM jobs WHERE country IS NOT NULL AND country != ''
         GROUP BY country ORDER BY total DESC LIMIT 12`
      ).all<{ code: string; total: number; visa: number }>(),
      env.DB.prepare(
        `SELECT company AS name, count(*) AS total, coalesce(sum(CASE WHEN visa = 'offered' THEN 1 ELSE 0 END), 0) AS visa
         FROM jobs GROUP BY company ORDER BY total DESC LIMIT 10`
      ).all<{ name: string; total: number; visa: number }>(),
      env.DB.prepare(
        `SELECT ${platExpr} AS key, count(*) AS total, count(DISTINCT company) AS companies,
                coalesce(sum(CASE WHEN visa = 'offered' THEN 1 ELSE 0 END), 0) AS visa
         FROM jobs GROUP BY key ORDER BY total DESC LIMIT 10`
      ).all<{ key: string; total: number; companies: number; visa: number }>(),
      env.DB.prepare(
        `SELECT coalesce(nullif(arrangement, ''), CASE WHEN remote = 1 THEN 'remote' ELSE 'unstated' END) AS label, count(*) AS total
         FROM jobs GROUP BY label ORDER BY total DESC`
      ).all<{ label: string; total: number }>(),
      env.DB.prepare(
        `SELECT substr(posted_at, 1, 10) AS date, count(*) AS total,
                coalesce(sum(CASE WHEN visa = 'offered' THEN 1 ELSE 0 END), 0) AS visa
         FROM jobs WHERE posted_at >= ? GROUP BY date ORDER BY date ASC LIMIT 14`
      )
        .bind(new Date(Date.now() - 14 * 86_400_000).toISOString())
        .all<{ date: string; total: number; visa: number }>(),
      runs(env, 25),
      blobText(env, 'jobs'),
    ]);

    const liveJobs = Number(tot?.n) || 0;
    const visaJobs = Number(tot?.visa) || 0;
    const notVisaJobs = Number(tot?.not_visa) || 0;
    const remoteJobs = Number(tot?.remote) || 0;
    const salaryShown = Number(tot?.salary) || 0;
    const pct = (part: number) => (liveJobs ? Math.round((part / liveJobs) * 100) : 0);

    base.totals = {
      liveJobs,
      visaJobs,
      notVisaJobs,
      visaUnstated: Math.max(0, liveJobs - visaJobs - notVisaJobs),
      remoteJobs,
      salaryShown,
      companies: Number(tot?.companies) || 0,
      countries: Number(tot?.countries) || 0,
      new24h: Number(tot?.new24h) || 0,
      new7d: Number(tot?.new7d) || 0,
      visaGuideCount: visaGuides.length,
      runsRecorded: recentRuns.length,
      lastRunAt: recentRuns[0]?.finished_at ?? recentRuns[0]?.started_at ?? null,
      listUpdatedAt: jobsBlob?.updated ?? null,
    };
    base.percentages = {
      visaRate: pct(visaJobs),
      remoteRate: pct(remoteJobs),
      salaryRate: pct(salaryShown),
    };
    base.dateRange = {
      earliestPosted: tot?.min_posted ? tot.min_posted.slice(0, 10) : null,
      latestPosted: tot?.max_posted ? tot.max_posted.slice(0, 10) : null,
      windowLabel:
        tot?.min_posted && tot?.max_posted
          ? `${tot.min_posted.slice(0, 10)} to ${tot.max_posted.slice(0, 10)}`
          : 'No live job timestamps in current D1 environment',
    };
    base.topCountries = countries.results.map((r) => ({
      code: r.code,
      name: countryName.get(r.code) ?? r.code,
      total: Number(r.total) || 0,
      visa: Number(r.visa) || 0,
    }));
    base.topCompanies = companies.results.map((r) => ({
      name: r.name,
      total: Number(r.total) || 0,
      visa: Number(r.visa) || 0,
    }));
    base.platforms = platforms.results.map((r) => ({
      key: r.key,
      label: PLATFORM_LABELS[r.key] ?? r.key,
      total: Number(r.total) || 0,
      companies: Number(r.companies) || 0,
      visa: Number(r.visa) || 0,
    }));
    base.byArrangement = arrangements.results.map((r) => ({
      label: r.label,
      total: Number(r.total) || 0,
    }));
    base.perDay = perDay.results.map((r) => ({
      date: r.date,
      total: Number(r.total) || 0,
      visa: Number(r.visa) || 0,
    }));
  } catch (err) {
    base.dbNotice = err instanceof Error ? err.message : String(err);
  }

  return base;
}

export type CaseStudySectionMeta = {
  slug: string;
  tabId: string;
  title: string;
  shortTitle: string;
  description: string;
  defaultStatus: SectionStatus;
};

export const CASE_STUDY_SECTIONS: CaseStudySectionMeta[] = [
  {
    slug: 'overview',
    tabId: 'overview',
    title: 'A. Product Overview',
    shortTitle: 'Overview',
    description: 'Product introduction, problem statement, target audience, role ownership, and tech stack.',
    defaultStatus: 'analyzed',
  },
  {
    slug: 'analysis',
    tabId: 'analysis',
    title: 'AI Product Analysis',
    shortTitle: 'AI Product Analysis',
    description: 'Verified vs. inferred vs. missing functionality audit across the entire MadeVisa platform.',
    defaultStatus: 'analyzed',
  },
  {
    slug: 'research',
    tabId: 'research',
    title: 'B. UX Research & Product Thinking',
    shortTitle: 'UX Research',
    description: 'Evidence-grounded personas, candidate pain points, usability challenges, and clearly labeled AI hypotheses.',
    defaultStatus: 'needs_review',
  },
  {
    slug: 'search',
    tabId: 'search',
    title: 'C & D. Search, Filtering & Job Discovery',
    shortTitle: 'Search & Discovery',
    description: 'Deep Indeed-focused documentation of search latency, filters, job cards, detail pages, and edge states.',
    defaultStatus: 'analyzed',
  },
  {
    slug: 'journey',
    tabId: 'journey',
    title: 'E & F. Candidate Journey & Responsive UX',
    shortTitle: 'Candidate Journey',
    description: 'End-to-end candidate flow diagram (Discovery -> Apply) and Desktop/Tablet/Mobile responsive architecture.',
    defaultStatus: 'analyzed',
  },
  {
    slug: 'design-system',
    tabId: 'design-system',
    title: 'G. Design System & Components',
    shortTitle: 'Design System',
    description: 'Verified color tokens, typography scale, live component specimens, and documented UI inconsistencies.',
    defaultStatus: 'evidence_available',
  },
  {
    slug: 'decisions',
    tabId: 'decisions',
    title: 'H. Design Decisions & Iterations',
    shortTitle: 'Design Decisions',
    description: 'Tracked design trade-offs, before/after visual comparisons, and rationale for key UX iterations.',
    defaultStatus: 'needs_review',
  },
  {
    slug: 'handoff',
    tabId: 'handoff',
    title: 'I. Development & Engineering Collaboration',
    shortTitle: 'Dev & Handoff',
    description: 'Frontend/backend implementation alignment, developer handoff checklist, Design QA, and solo ownership scope.',
    defaultStatus: 'analyzed',
  },
  {
    slug: 'analytics',
    tabId: 'analytics',
    title: 'J. Analytics & Product Outcomes',
    shortTitle: 'Analytics & Metrics',
    description: 'Live Cloudflare D1 metrics with sources & dates, unavailable metric disclosures, and manual metric logging.',
    defaultStatus: 'evidence_available',
  },
  {
    slug: 'experiments',
    tabId: 'experiments',
    title: 'K. Proposed Experiments & Roadmap',
    shortTitle: 'Experiments',
    description: 'Structured UX hypotheses and A/B test proposals (explicitly marked as Proposed — not yet executed).',
    defaultStatus: 'needs_review',
  },
];

export function defaultSectionContent(slug: string, metrics: LiveMetrics): Record<string, unknown> {
  const live = metrics.totals.liveJobs;
  const visa = metrics.totals.visaJobs;
  const countries = metrics.totals.countries;
  const companies = metrics.totals.companies;

  switch (slug) {
    case 'overview':
      return {
        headline: 'MadeVisa — Frictionless International Job Discovery & Visa Sponsorship Platform',
        summary:
          'MadeVisa is an international job discovery platform built from scratch to help global candidates find real employer-posted jobs abroad, filter explicitly for visa sponsorship, check CV fit locally in the browser, and navigate 21 country work-visa guides without accounts or paywalls.',
        problemStatement:
          'International job seekers waste hours filtering generic job boards where visa sponsorship is buried, job listings are stale, and mandatory sign-up walls block quick evaluation before applying.',
        targetAudience:
          'Skilled international candidates seeking cross-border roles, relocation packages, or visa-sponsored employment across Europe, North America, and APAC.',
        businessObjectives:
          'Maximize job freshness via direct employer ATS ingestion, grow organic country-level discovery through programmatic SEO pages, and maintain near-zero operating cost on Cloudflare Workers + D1.',
        roleAndOwnership:
          'End-to-end solo Designer & Full-Stack Builder: UX architecture, UI design system, responsive HTML/CSS, client-side search & local CV matching engine, programmatic SEO, and D1/Worker data engineering.',
        scopeAndStack:
          'Cloudflare Workers SSR, Cloudflare D1 SQLite, TypeScript + esbuild, GitHub Actions 15-minute ATS ingestion, browser-local PDF/DOCX CV parser, Cloudflare Access admin.',
        authorNotes: '',
      };
    case 'analysis':
      return {
        whatItDoes:
          'Aggregates direct employer ATS listings into a fast, zero-signup job board with instant client-side filtering, dedicated visa-sponsorship routes, browser-local CV matching, and 21 structured country work-visa guides.',
        problemSolved:
          'Eliminates sponsorship guesswork, login fatigue, and slow multi-page filtering for cross-border candidates evaluating jobs abroad.',
        targetUsers: 'International professionals (software, product, design, engineering, operations) seeking visa sponsorship or remote cross-border hiring.',
        mainJourneys:
          '1) Homepage / Country SEO entry -> Instant Search & Filter -> Job Detail & Local CV Match -> Direct Employer ATS Apply. 2) Work Visas Hub -> Country Visa Guide -> Country Visa-Sponsored Jobs.',
        keyFeatures:
          'Direct-to-jobs board, 120ms debounced client search, Visa/Remote/Salary/Freshness filters, Visa Strip cards, local browser CV matcher (PDF/DOCX/ODT), 21 country work-visa guides, Job Market velocity charts, programmatic country SEO, protected Admin panel.',
        techArchitecture:
          'GitHub Actions ATS fetcher -> /api/sync -> Cloudflare D1 (jobs, blobs, runs) -> Cloudflare Worker SSR + Edge Cache -> /api/jobs.json compressed client index + localStorage cache.',
        creatorContribution:
          'Designed and shipped end-to-end as solo creator — including information architecture, visual design system, responsive layouts, performance optimization, SEO schema, and backend data pipeline.',
        verifiedItems: [
          `Live Cloudflare D1 database tracking ${live.toLocaleString('en-US')} jobs, ${visa.toLocaleString('en-US')} explicit visa-sponsored roles, ${companies.toLocaleString('en-US')} companies, and ${countries.toLocaleString('en-US')} countries.`,
          'Instant client-side multi-word diacritic-normalized search with 120ms debounce and 10-minute localStorage caching.',
          'Server-rendered first paint + idle background prefetch of /api/jobs.json so users see jobs immediately.',
          '100% browser-local CV Match engine supporting PDF (pdf.js), DOCX/ODT (fflate), RTF, and plain text.',
          '21 country work-visa guides + programmatic /jobs/in/:slug SEO routes + XML sitemap index.',
          'Cloudflare Access JWT-protected /admin panel (zero candidate login/registration system).',
        ],
        inferredItems: [
          'Hypothesis: Removing mandatory candidate registration reduces top-of-funnel bounce during initial job scanning.',
          'Hypothesis: Surfacing exact posting freshness (circular 3h/2d notch + 6h NEW badge) increases candidate trust in active roles.',
          'Hypothesis: Pairing visa-sponsored jobs with national visa route requirements reduces cross-border application uncertainty.',
        ],
        missingItems: [
          'No behavioral clickstream analytics (search queries, filter clicks, outbound apply CTR, or time-on-page).',
          'No moderated usability testing recordings or user interview transcripts stored yet (can be uploaded to Evidence Library).',
          'No autocomplete suggestions, saved jobs, sort switcher, or active filter reset chips yet.',
          'No linked Figma design files yet (can be linked under Evidence Library -> Figma Integration).',
        ],
        authorNotes: '',
      };
    case 'research':
      return {
        personas: [
          {
            name: 'Relocating Senior Specialist (AI Hypothesis)',
            tag: 'hypothesis',
            profile: 'Mid-to-senior engineer or designer applying internationally to Germany, Netherlands, UK, or Canada.',
            goals: 'Verify sponsorship eligibility quickly, check posting freshness, and apply directly on company ATS pages.',
            painPoints: 'Generic boards hide sponsorship policy; stale reposted ads waste application effort; forced account sign-ups interrupt flow.',
          },
          {
            name: 'Visa-First Explorer (AI Hypothesis)',
            tag: 'hypothesis',
            profile: 'Candidate comparing work-visa pathways (EU Blue Card, Skilled Worker, HSM) alongside real hiring demand.',
            goals: 'Understand country visa thresholds and immediately inspect live employers sponsoring in that country.',
            painPoints: 'Government visa portals are fragmented and disconnected from live job availability.',
          },
        ],
        verifiedObservations: [
          'Codebase audit confirms direct-to-jobs homepage removes hero marketing friction so listings appear above the fold.',
          'Visa sponsorship is frequently unstated in employer ads (verified via D1 visaUnstated count), validating the need for explicit sponsorship filtering and transparent labels.',
          'Employer feeds come from structured ATS platforms (Greenhouse, Lever, Ashby, SmartRecruiters, Workable, etc.), meaning candidates ultimately convert on external ATS forms.',
        ],
        hypotheses: [
          'Hypothesis: Candidates abandon job searches when zero-result states lack a 1-click "Reset filters" control.',
          'Hypothesis: Adding search autocomplete and recent searches will increase repeat query refinement on mobile.',
          'Hypothesis: Providing an inline "Why this matches" CV snippet on job detail pages will increase candidate confidence before clicking Apply.',
        ],
        employerSideNotes:
          'MadeVisa does not currently operate an employer self-serve portal (verified). Employer data is ingested directly from public ATS boards, so employer-side UX is intentionally out of scope.',
        authorNotes: '',
      };
    case 'search':
      return {
        summary:
          'MadeVisa combines Cloudflare Worker SSR for immediate first paint with a compact client-side index (/api/jobs.json) that enables instant, zero-reload multi-facet filtering and URL-synced shareable searches.',
        cardHierarchyRationale:
          'Job cards prioritize fast scanning in 4 visual beats: 1) circular black freshness notch (3h/2d ago), 2) status badges (NEW / VISA / REMOTE), 3) bold monospace role title + company + flag location, and 4) full-card clickability plus 1-click Copy Link.',
        detailPageRationale:
          'Job detail pages strip generic boilerplate in favor of high-contrast typography, unified monochrome metadata icons (Location, Work mode, Compensation, Team, Careers page), right-aligned primary "Apply directly" CTA, and optional local CV matching.',
        keyStrengths: [
          'Instant perceived search (<150ms debounce) with zero server round-trips after idle prefetch.',
          'Shareable URL state (q, country, days, visa, remote, salary, company, page) via history.replaceState.',
          'Graceful progressive enhancement: SSR HTML remains usable even if JSON prefetch fails.',
        ],
        identifiedGaps: [
          'No typeahead search suggestions or synonym matching.',
          'No user-selectable sort order (fixed newest-first).',
          'No department, seniority, or hybrid-only facet filters.',
          'No removable active-filter pills or 1-click Reset All button in empty states.',
        ],
        authorNotes: '',
      };
    case 'journey':
      return {
        summary:
          'The candidate journey is engineered as a 5-stage zero-account funnel: Discovery -> Keyword Search -> Multi-Facet Filtering -> Job Evaluation & Local CV Fit -> Direct External ATS Apply.',
        responsiveNarrative:
          'Built mobile-first with three structural breakpoints (<760px single-column mobile, 760px-1119px 2-column tablet, >=1120px 3-column desktop). Equal-height inputs and touch-friendly hit targets keep filtering ergonomic across devices.',
        accountTradeoff:
          'Intentionally omitting candidate authentication eliminates sign-up friction and GDPR account liability, at the trade-off of cross-device saved jobs and email alerts.',
        authorNotes: '',
      };
    case 'design-system':
      return {
        summary:
          'MadeVisa uses a crisp, high-contrast SaaS visual system built around Plus Jakarta Sans + Space Mono, calm solid surfaces (light & dark mode), monochrome iconography, and disciplined semantic color accents.',
        governanceNotes:
          'Design tokens live directly in CSS custom properties (public/retro.css and public/admin.css). Consolidating button primitives (.btn / .jc-pill-btn / detail CTA) and formalizing Figma variables are documented as the next maturity steps.',
        authorNotes: '',
      };
    case 'decisions':
      return {
        summary:
          'Key UX iterations made during MadeVisa’s evolution — moving from a marketing-heavy header to direct-to-jobs discovery, unifying job detail actions, and replacing noisy gradients with calm, readable infographics.',
        authorNotes: '',
      };
    case 'handoff':
      return {
        ownershipModel:
          'Solo End-to-End Ownership (Verified): I personally designed the UX/UI and implemented the production TypeScript, HTML/CSS, Worker SSR routes, D1 queries, and SEO architecture — demonstrating fluency across both design craft and frontend engineering.',
        collaborationReadiness:
          'Although built solo, every component, state, and edge case is documented in engineering-ready specs (token names, breakpoint rules, empty/loading/error states, accessibility labels, and API contracts) to mirror cross-functional handoff on a team like Indeed.',
        handoffChecklist: [
          { item: 'Exact CSS design tokens documented for light and dark themes', done: true },
          { item: 'All interactive states specified (default, hover, focus, loading, empty, error)', done: true },
          { item: 'Responsive layouts audited at 375px, 768px, and 1440px viewports', done: true },
          { item: 'Semantic HTML landmarks, aria-labels, and keyboard focus flows verified', done: true },
          { item: 'API contract documented for /api/jobs.json, /api/stats.json, and /admin/api/ux/*', done: true },
          { item: 'Figma component library linked and synced with production tokens', done: false },
          { item: 'Automated visual regression / Lighthouse CI checks added to PR pipeline', done: false },
        ],
        qaChecklist: [
          { item: 'No layout shift when client job index hydrates over SSR initial cards', done: true },
          { item: 'Monochrome icon color and symmetrical CTA sizing verified on Job Detail pages', done: true },
          { item: 'NEW badge high-contrast red verified in both light and dark modes', done: true },
          { item: 'Replace native alert() in client/cv.ts localStorage error path with inline UI notice', done: false },
        ],
        authorNotes: '',
      };
    case 'analytics':
      return {
        summary:
          'Real-time inventory and supply metrics are pulled directly from Cloudflare D1. Behavioral engagement metrics (CTR, search queries, SEO clicks) are transparently marked Unavailable until instrumentation or verified manual exports are added.',
        authorNotes: '',
      };
    case 'experiments':
      return {
        proposals: [
          {
            id: 'exp-1',
            title: 'Structured Search Autocomplete (Roles, Companies & Countries)',
            status: 'Proposed — Not Yet Executed',
            problem: 'Free-text search currently offers no query guidance, increasing zero-result queries for international role synonyms.',
            hypothesis: 'If we introduce instant client-side autocomplete suggestions derived from live titles, companies, and visa countries, candidates will reach relevant listings faster with fewer zero-result searches.',
            proposedChange: 'Add an accessible combobox dropdown under #f-q suggesting top matching titles, countries, and companies as users type.',
            expectedImpact: 'Higher search refinement success and faster time-to-first-job-click.',
            primaryMetric: 'Zero-result search rate (%) & search-to-job-detail click-through rate',
            secondaryMetric: 'Time to first job detail click; mobile bounce rate',
            validationMethod: 'A/B test (50/50 split on /) with privacy-safe client event telemetry over 14 days.',
          },
          {
            id: 'exp-2',
            title: 'Active Filter Pills + 1-Click Reset in Empty States',
            status: 'Proposed — Not Yet Executed',
            problem: 'When multi-facet filters (e.g., Country + Visa + Salary + 24h) return 0 jobs, users must manually uncheck each control to recover.',
            hypothesis: 'If we surface dismissible active filter chips and a 1-click "Clear all filters" + "Expand to 14 days" recovery action on empty states, filter abandonment will decrease.',
            proposedChange: 'Render compact active filter summary strip above results and contextual recovery buttons inside the empty state.',
            expectedImpact: 'Reduced pogo-sticking and higher session depth after strict filtering.',
            primaryMetric: 'Post-empty-state recovery rate (% of users clicking a job after hitting 0 results)',
            secondaryMetric: 'Filters applied per session',
            validationMethod: 'Controlled feature flag test paired with 5 unmoderated usability tasks.',
          },
          {
            id: 'exp-3',
            title: 'Relevance + Freshness Sort Toggle & Work-Mode Segmented Control',
            status: 'Proposed — Not Yet Executed',
            problem: 'Results are locked to newest-first even during specific keyword searches, and Hybrid roles cannot be isolated from On-site roles.',
            hypothesis: 'If we add a Relevance / Newest sort toggle (defaulting to Relevance when a keyword query is active) and a 3-way Work Mode filter (All / Remote / Hybrid), perceived result relevance will improve.',
            proposedChange: 'Expose compact sort select beside result count and upgrade Remote checkbox to a segmented work-mode control.',
            expectedImpact: 'Improved top-5 result click share on keyword searches.',
            primaryMetric: 'Top-5 job card click share on active keyword searches',
            secondaryMetric: 'Filter engagement rate on Hybrid/Remote segments',
            validationMethod: 'A/B test comparing newest-only vs relevance-on-query ranking.',
          },
          {
            id: 'exp-4',
            title: 'Privacy-Safe Outbound Apply & Job-View Funnel Instrumentation',
            status: 'Proposed — Not Yet Executed',
            problem: 'MadeVisa currently lacks behavioral funnel data between board views, job detail views, CV match runs, and outbound Apply clicks.',
            hypothesis: 'Adding lightweight, cookieless event beacons for key funnel steps will unlock quantitative UX prioritization without compromising user privacy or page speed.',
            proposedChange: 'Send navigator.sendBeacon aggregated counters to a D1 daily_events summary table on Apply click, CV match completion, and filter usage.',
            expectedImpact: 'Establishes verified baseline conversion KPIs for future UX experiments.',
            primaryMetric: 'Job Detail -> Outbound Apply CTR (%)',
            secondaryMetric: 'CV Match completion rate & repeat visits',
            validationMethod: 'Ship cookieless instrumentation and validate event accuracy over 14-day baseline window.',
          },
        ],
        authorNotes: '',
      };
    default:
      return { summary: '', authorNotes: '' };
  }
}

export type IndeedSlide = {
  number: number;
  title: string;
  subtitle: string;
  headline: string;
  bullets: string[];
  evidenceCue: string;
  speakerNotes: string;
  tag: 'Verified' | 'Hypothesis' | 'Proposed';
};

export function buildDefaultIndeedDeck(
  sections: Record<string, Record<string, unknown>>,
  metrics: LiveMetrics,
  evidenceCount: number,
  decisionsCount: number
): IndeedSlide[] {
  const t = metrics.totals;
  const ov = sections.overview ?? {};
  return [
    {
      number: 1,
      title: 'Title & Context',
      subtitle: 'Indeed UX Designer Application | MadeVisa Case Study',
      headline: String(ov.headline ?? 'MadeVisa: End-to-End International Job Discovery & Visa Sponsorship Platform'),
      bullets: [
        'Product: MadeVisa (madevisa.com) — live international job board, visa guide hub & browser-local CV matcher.',
        'Role: Solo End-to-End UX/UI Designer & Full-Stack Builder (architecture, design system, frontend, data pipeline).',
        `Verified Live Scale: ${t.liveJobs.toLocaleString('en-US')} active jobs · ${t.companies.toLocaleString('en-US')} companies · ${t.countries.toLocaleString('en-US')} countries · ${t.visaGuideCount} visa guides.`,
      ],
      evidenceCue: 'Hero screenshot of live MadeVisa homepage (desktop + mobile) from Evidence Library.',
      speakerNotes: 'Open with clarity: MadeVisa is a real, live job discovery product I designed and engineered end-to-end — directly relevant to Indeed’s candidate discovery challenges.',
      tag: 'Verified',
    },
    {
      number: 2,
      title: 'Problem Statement',
      subtitle: 'Why international job discovery breaks down for candidates',
      headline: 'Cross-border candidates face sponsorship ambiguity, stale listings, and sign-up friction.',
      bullets: [
        String(ov.problemStatement ?? 'Generic boards bury visa sponsorship policy and mix fresh employer ads with stale reposts.'),
        `Verified Data Signal: ${t.visaUnstated.toLocaleString('en-US')} of ${t.liveJobs.toLocaleString('en-US')} live employer ads do not explicitly state visa sponsorship — proving why clear filtering matters.`,
        'Mandatory account walls force candidates to register before even verifying if relevant roles exist.',
      ],
      evidenceCue: 'Before/After screenshot comparing cluttered job discovery vs. MadeVisa direct-to-jobs entry.',
      speakerNotes: 'Frame the problem around candidate friction rather than abstract features. Highlight how real D1 supply data validates the sponsorship clarity gap.',
      tag: 'Verified',
    },
    {
      number: 3,
      title: 'Product Overview & Role',
      subtitle: 'Scope, architecture, and hands-on ownership',
      headline: 'A zero-account recruitment platform engineered for instant discovery and global SEO.',
      bullets: [
        'Direct employer ATS ingestion (Greenhouse, Lever, Ashby, SmartRecruiters, Workable) refreshed every 15 minutes.',
        'Four integrated candidate surfaces: Live Job Board, Visa Sponsorship Hub, 21 Work Visa Guides, and In-Browser CV Matcher.',
        'Full-stack ownership: IA, visual design system, responsive HTML/CSS, TypeScript search engine, and Cloudflare D1/Worker SSR.',
      ],
      evidenceCue: 'Architecture overview diagram (GitHub Fetcher -> D1 -> Cloudflare Worker SSR -> Client Board).',
      speakerNotes: 'Be transparent: this was a solo end-to-end build. Emphasize that building production frontend code deepened my design systems and handoff rigor.',
      tag: 'Verified',
    },
    {
      number: 4,
      title: 'User Research & UX Hypotheses',
      subtitle: 'Separating verified product evidence from UX hypotheses',
      headline: 'Grounded in real ATS data gaps, with hypotheses clearly marked for future validation.',
      bullets: [
        'Verified Observation: Removing marketing headers and putting live jobs above the fold shortens time-to-first-scan.',
        'AI Hypothesis (Persona 1): Relocating specialists prioritize freshness (<6h–7d), explicit sponsorship, and direct ATS links.',
        'AI Hypothesis (Persona 2): Visa-first explorers need country visa rules paired directly with hiring employers.',
        'Honest Gap: Formal moderated user interviews are not yet logged — flagged as Missing Evidence for next research sprint.',
      ],
      evidenceCue: 'Persona summary cards clearly labeled Verified Observation vs. UX Hypothesis.',
      speakerNotes: 'Design leaders at Indeed deeply respect intellectual honesty. Explicitly separate verified facts from hypotheses rather than pretending mock research happened.',
      tag: 'Hypothesis',
    },
    {
      number: 5,
      title: 'Candidate Journey',
      subtitle: '5-stage frictionless flow from entry to direct apply',
      headline: 'Discovery → Search → Multi-Facet Filter → Job Evaluation & CV Fit → Direct ATS Apply.',
      bullets: [
        'Zero login barrier: Candidates go from landing to active filtering in a single viewport with zero sign-up modal.',
        'Privacy-first CV Match: Candidates drop a PDF/DOCX to score skills 100% in the browser — zero files uploaded.',
        'Direct external apply links send candidates straight to verified employer ATS portals with zero middlemen.',
      ],
      evidenceCue: '5-stage horizontal Candidate Journey flow diagram from the Candidate Journey tab.',
      speakerNotes: 'Walk step-by-step through how each stage reduces drop-off, and proactively call out the deliberate trade-off of having no saved-job accounts.',
      tag: 'Verified',
    },
    {
      number: 6,
      title: 'Search & Filtering Experience',
      subtitle: 'Sub-150ms client search built for international queries',
      headline: 'Instant diacritic-tolerant search with shareable URL-synced filter combinations.',
      bullets: [
        '120ms debounced multi-word search matching titles, companies, cities, countries, remote flags, and visa route names.',
        'Equal-height Country & Recency (24h–14d) controls + Visa, Remote, and Salary toggles synchronized via history.replaceState.',
        'Resilient UX states: Instant SSR first paint, silent idle JSON prefetch, 10-min localStorage cache, and SSR fallback on error.',
      ],
      evidenceCue: 'Annotated screenshot of the Search & Filter bar showing exact controls and URL state.',
      speakerNotes: 'This slide is central for Indeed. Highlight latency craft, diacritic handling for European cities, edge states, and honest gaps like missing autocomplete.',
      tag: 'Verified',
    },
    {
      number: 7,
      title: 'Job Discovery & Job Details UX',
      subtitle: 'Scannable cards paired with high-focus evaluation pages',
      headline: 'Notched freshness cards and uncluttered job detail pages built for fast decisions.',
      bullets: [
        'Job Cards: Full-card clickable target, high-contrast black circular freshness notch (3h/2d ago), NEW/VISA/REMOTE tags, and 1-click Copy Link.',
        'Visa Strip Cards (/jobs/visa-sponsorship): Pair each job with the country’s required work visa, validity, and PR pathway.',
        'Job Detail Redesign: Stripped generic disclaimers, unified monochrome metadata icons, and aligned prominent right-hand Apply CTA.',
      ],
      evidenceCue: 'Annotated Job Card + redesigned Job Detail page screenshots from Evidence Library.',
      speakerNotes: 'Explain why each micro-detail exists: circular time badges let candidates spot fresh jobs in milliseconds; monochrome icons remove visual noise.',
      tag: 'Verified',
    },
    {
      number: 8,
      title: 'Responsive Experience',
      subtitle: 'Desktop, Tablet & Mobile layout architecture',
      headline: 'Consistent scanning density and touch ergonomics across all three viewport tiers.',
      bullets: [
        'Desktop (>=1120px): 3-column card grid, inline filter bar, side-by-side market infographics.',
        'Tablet (760px–1119px): 2-column card grid with graceful Visa Strip stacking.',
        'Mobile (<760px): Single-column full-width cards, equal-height stacked selects, thumb-friendly primary CTAs.',
      ],
      evidenceCue: 'Side-by-side Desktop, Tablet, and Mobile viewport comparison screenshots.',
      speakerNotes: 'Show how responsive constraints shaped component structure — especially keeping the filter bar compact above the fold on mobile.',
      tag: 'Verified',
    },
    {
      number: 9,
      title: 'Design System & Components',
      subtitle: 'Cohesive tokens, calm visual hierarchy, and honest audit',
      headline: 'A disciplined light/dark UI system with transparent documentation of remaining debt.',
      bullets: [
        'Typography: Plus Jakarta Sans for clean SaaS readability + Space Mono for scannable job card headlines.',
        'Palette: Pure #ffffff / #000000 canvas, #2563eb cobalt accents, #059669 live freshness green, #dc2626 NEW red.',
        'Honest System Debt: Button primitives (.btn vs .jc-pill-btn) and public/admin CSS files are queued for token unification.',
      ],
      evidenceCue: 'Live Component Specimen sheet (colors, typography, cards, buttons, filters) from Design System tab.',
      speakerNotes: 'Calling out your own design system debt shows senior maturity: real systems evolve iteratively and require explicit consolidation plans.',
      tag: 'Verified',
    },
    {
      number: 10,
      title: 'Key Design Decisions & Iterations',
      subtitle: 'Concrete UX trade-offs backed by product reasoning',
      headline: 'Every iteration prioritized speed to relevant jobs and visual clarity.',
      bullets: [
        'Removed top hero banner on / so live job listings and filters appear immediately above the fold.',
        'Replaced noisy high-gradient charts on /job-market and /destinations with calm solid infographics and larger type.',
        `Logged ${decisionsCount} structured design decision records and ${evidenceCount} design evidence artifacts inside the Evidence Center.`,
      ],
      evidenceCue: 'Before/After comparison pairs from the Design Decisions tab.',
      speakerNotes: 'Walk through 2 real before/after evolutions (e.g., Job Detail cleanup + Calm Infographics) explaining what was wrong and why the new version works better.',
      tag: 'Verified',
    },
    {
      number: 11,
      title: 'Development & Engineering Collaboration',
      subtitle: 'Bridging UX intent and production web performance',
      headline: 'Designed with real engineering constraints: SSR speed, edge caching, and clean contracts.',
      bullets: [
        'Engineered SSR + idle background hydration so users never wait on a client bundle before reading jobs.',
        'Maintained explicit handoff & Design QA checklists covering focus states, dark mode contrast, and zero layout shift.',
        'Built programmatic country SEO (/jobs/in/:slug + JSON-LD + XML sitemaps) aligned with information architecture.',
      ],
      evidenceCue: 'Handoff checklist & System Architecture diagram from the Dev & Handoff tab.',
      speakerNotes: 'Highlight how understanding SSR, D1 query budgets, and client bundle size makes you a faster, lower-friction partner for Indeed engineers.',
      tag: 'Verified',
    },
    {
      number: 12,
      title: 'Analytics & Real Product Data',
      subtitle: 'Live Cloudflare D1 metrics + transparent measurement gaps',
      headline: 'Real database supply telemetry today; zero fabricated conversion numbers.',
      bullets: [
        `Verified D1 Inventory (${metrics.dateRange.windowLabel}): ${t.liveJobs.toLocaleString('en-US')} live jobs, ${t.visaJobs.toLocaleString('en-US')} visa-sponsored (${metrics.percentages.visaRate}%), ${t.remoteJobs.toLocaleString('en-US')} remote (${metrics.percentages.remoteRate}%).`,
        `Supply Diversity: ${t.companies.toLocaleString('en-US')} active hiring companies across ${t.countries.toLocaleString('en-US')} countries and ${metrics.platforms.length} ATS sources.`,
        'Transparent Disclosure: Outbound Apply CTR, search queries, and organic traffic are not yet instrumented in D1 (marked Unavailable).',
      ],
      evidenceCue: 'Live D1 Supply & Country Distribution chart from Analytics & Metrics tab.',
      speakerNotes: 'Emphasize data integrity: every number shown is queried live from D1, and any metric not tracked is transparently labeled Unavailable.',
      tag: 'Verified',
    },
    {
      number: 13,
      title: 'Proposed Experiments & UX Roadmap',
      subtitle: 'High-leverage tests tailored to job discovery conversion',
      headline: 'Four structured, testable experiments to grow search success and apply confidence.',
      bullets: [
        'Proposed Experiment 1: Instant search autocomplete (titles, countries, companies) -> target lower zero-result rate.',
        'Proposed Experiment 2: Dismissible active filter chips + 1-click empty-state recovery -> reduce filter drop-off.',
        'Proposed Experiment 3: Relevance sort toggle for keyword queries + Hybrid work-mode filter -> lift top-5 click share.',
        'Proposed Experiment 4: Cookieless funnel telemetry (Job View -> CV Match -> Apply CTR) to establish conversion baselines.',
      ],
      evidenceCue: 'Proposed Experiment cards (explicitly tagged "Proposed — Not Yet Executed").',
      speakerNotes: 'Make crystal clear these are Proposed Experiments, not past A/B wins. Show structured hypothesis-metric-validation thinking.',
      tag: 'Proposed',
    },
    {
      number: 14,
      title: 'Key Takeaways & Fit for Indeed',
      subtitle: 'Why building MadeVisa prepares me for Indeed UX/UI Design',
      headline: 'Hands-on mastery of job search UX, complex filtering, design systems, and shipping speed.',
      bullets: [
        'Deep domain fluency in candidate job discovery, freshness signals, multi-facet filtering, and employer ATS realities.',
        'Proven ability to translate ambiguous user problems into fast, accessible, responsive production interfaces.',
        'Rigorous UX discipline: evidence-backed narratives, transparent data ethics, and clear experiment roadmaps.',
      ],
      evidenceCue: 'Closing slide with live site link (madevisa.com) and portfolio contact.',
      speakerNotes: 'Close confidently: MadeVisa isn’t a conceptual Dribbble redesign — it’s a live job discovery product built from scratch with the exact UX craft Indeed needs.',
      tag: 'Verified',
    },
  ];
}
