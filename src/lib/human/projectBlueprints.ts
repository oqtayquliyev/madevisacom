// Project Requirement Blueprints for the Employer Project Requirements Infographic & Global Professional Intelligence Database.
// Pure data (safe to import from client and server modules). Seeded into hx_project_blueprints and extensible via admin/DB.

export interface BlueprintRoleDef {
  title: string;
  specialization: string;
  budgetCents: number;
  responsibilities: string;
  requirements: string;
  deliverables: string;
  stage: 'discover' | 'design' | 'build' | 'verify' | 'launch';
}

export interface BlueprintEdgeDef {
  fromTitle: string;
  toTitle: string;
  label: string;
  kind: 'handoff' | 'collaborates' | 'verifies';
}

export interface RecommendedAdditionDef {
  title: string;
  specialization: string;
  reason: string;
  budgetCents: number;
  deliverables: string;
  triggerKeywords?: string[];
}

import { PROJECT_TEMPLATES_CATALOG, type ExtendedProjectBlueprint, type ProjectPhaseDef } from './projectTemplatesCatalog.ts';

export type { ExtendedProjectBlueprint, ProjectPhaseDef };

export interface ProjectBlueprintSeed {
  id: string;
  slug: string;
  name: string;
  category: string;
  summary: string;
  workOrder: 'sequential' | 'parallel';
  objectives: string[];
  outcomes: string[];
  roles: BlueprintRoleDef[];
  edges: BlueprintEdgeDef[];
  recommendedAdditions: RecommendedAdditionDef[];
  keywords: string;
  phases?: ProjectPhaseDef[];
  typicalBudgetCents?: number;
  typicalWeeks?: number;
}

export const OBJECTIVE_OPTIONS = [
  'Launch a new product or MVP',
  'Redesign user experience and conversion',
  'Validate market fit and business model',
  'Build reliable production engineering',
  'Evaluate AI accuracy and safety',
  'Scale customer acquisition and brand',
  'Audit security, privacy, and compliance',
  'Establish analytics and reporting',
] as const;

export const OUTCOME_OPTIONS = [
  'Production-ready build',
  'Design system and interactive prototypes',
  'Validated user research and roadmap',
  'Messaging, positioning, and launch copy',
  'QA sign-off and security verification',
  'Campaign creative and acquisition funnel',
  'Executive dashboard and KPI model',
  'Legal, privacy, and risk readiness',
] as const;

const CURATED_BLUEPRINTS: ProjectBlueprintSeed[] = [
  {
    id: 'bp-saas-product',
    slug: 'saas-product',
    name: 'SaaS Product & MVP',
    category: 'Software development',
    summary: 'End-to-end team to scope, design, engineer, and verify a production SaaS application.',
    workOrder: 'sequential',
    objectives: ['Launch a new product or MVP', 'Build reliable production engineering', 'Redesign user experience and conversion'],
    outcomes: ['Validated user research and roadmap', 'Design system and interactive prototypes', 'Production-ready build', 'QA sign-off and security verification'],
    roles: [
      {
        title: 'Product Manager',
        specialization: 'Product Strategy & Scope',
        budgetCents: 60000,
        responsibilities: 'Define user stories, scope trade-offs, release milestones, and acceptance criteria.',
        requirements: 'Prior SaaS 0-to-1 launch experience and strong prioritization judgment.',
        deliverables: 'Prioritized PRD, release roadmap, and milestone sign-off rubric.',
        stage: 'discover',
      },
      {
        title: 'UI Designer',
        specialization: 'Product Design & Design Systems',
        budgetCents: 60000,
        responsibilities: 'Design core workflows, interactive prototypes, states, and reusable components.',
        requirements: 'Portfolio of shipped SaaS workflows and component libraries.',
        deliverables: 'Figma design system, interactive flows, and developer handoff specs.',
        stage: 'design',
      },
      {
        title: 'Software Engineer',
        specialization: 'Full-Stack Web Engineering',
        budgetCents: 150000,
        responsibilities: 'Architect data models, APIs, authentication, and frontend implementation.',
        requirements: 'Production TypeScript/React and PostgreSQL engineering track record.',
        deliverables: 'Tested production codebase, deployment pipeline, and technical docs.',
        stage: 'build',
      },
      {
        title: 'Software QA Engineer',
        specialization: 'Release QA & Edge-Case Testing',
        budgetCents: 30000,
        responsibilities: 'Design test matrix, reproduce edge cases, and validate release readiness.',
        requirements: 'Experience writing structured test plans for multi-role web apps.',
        deliverables: 'Full QA test report, prioritized bug list, and launch go/no-go verdict.',
        stage: 'verify',
      },
    ],
    edges: [
      { fromTitle: 'Product Manager', toTitle: 'UI Designer', label: 'Scope & user flows', kind: 'handoff' },
      { fromTitle: 'UI Designer', toTitle: 'Software Engineer', label: 'Design system & specs', kind: 'handoff' },
      { fromTitle: 'Product Manager', toTitle: 'Software Engineer', label: 'Acceptance criteria', kind: 'collaborates' },
      { fromTitle: 'Software Engineer', toTitle: 'Software QA Engineer', label: 'Release candidate', kind: 'verifies' },
    ],
    recommendedAdditions: [
      {
        title: 'Penetration Tester',
        specialization: 'Application Security Testing',
        reason: 'Protects auth, payments, and tenant boundaries before public launch.',
        budgetCents: 40000,
        deliverables: 'Security findings report with severity and remediation steps.',
        triggerKeywords: ['security', 'auth', 'payment', 'enterprise', 'compliance'],
      },
      {
        title: 'Copywriter',
        specialization: 'SaaS Product & Onboarding Copy',
        reason: 'Sharpens onboarding microcopy, pricing clarity, and landing conversion.',
        budgetCents: 20000,
        deliverables: 'Landing page copy, onboarding text, and transactional emails.',
        triggerKeywords: ['conversion', 'onboarding', 'copy', 'landing'],
      },
      {
        title: 'Accessibility Specialist',
        specialization: 'WCAG AA Accessibility Audit',
        reason: 'Prevents keyboard, screen-reader, and contrast blockers for enterprise buyers.',
        budgetCents: 18000,
        deliverables: 'WCAG AA compliance audit with actionable remediation list.',
        triggerKeywords: ['accessibility', 'enterprise', 'wcag', 'public'],
      },
    ],
    keywords: 'saas app web platform software mvp dashboard startup subscription b2b',
  },
  {
    id: 'bp-mobile-app',
    slug: 'mobile-app',
    name: 'Mobile App Launch',
    category: 'Web and mobile apps',
    summary: 'Cross-functional team for iOS/Android product definition, mobile UX, engineering, and device QA.',
    workOrder: 'sequential',
    objectives: ['Launch a new product or MVP', 'Redesign user experience and conversion', 'Build reliable production engineering'],
    outcomes: ['Design system and interactive prototypes', 'Production-ready build', 'QA sign-off and security verification'],
    roles: [
      {
        title: 'Product Manager',
        specialization: 'Mobile Product & Retention',
        budgetCents: 45000,
        responsibilities: 'Own feature scope, store release requirements, and retention loops.',
        requirements: 'Track record shipping consumer or B2B iOS/Android applications.',
        deliverables: 'Mobile PRD, onboarding funnel spec, and App Store launch checklist.',
        stage: 'discover',
      },
      {
        title: 'UI Designer',
        specialization: 'Mobile Interaction Design',
        budgetCents: 60000,
        responsibilities: 'Craft thumb-friendly navigation, gestures, empty states, and visual kit.',
        requirements: 'Deep familiarity with iOS HIG and Material Design patterns.',
        deliverables: 'Mobile prototype, dark/light states, and asset export library.',
        stage: 'design',
      },
      {
        title: 'Software Engineer',
        specialization: 'Mobile & API Engineering',
        budgetCents: 130000,
        responsibilities: 'Build offline-resilient screens, push notifications, and backend sync.',
        requirements: 'Shipped production React Native, Flutter, Swift, or Kotlin apps.',
        deliverables: 'Signed release builds, API integration, and crash monitoring setup.',
        stage: 'build',
      },
      {
        title: 'Software QA Engineer',
        specialization: 'Cross-Device Mobile QA',
        budgetCents: 28000,
        responsibilities: 'Verify real-device performance, permissions, network drops, and store review rules.',
        requirements: 'Hands-on testing across iOS and Android device matrices.',
        deliverables: 'Device compatibility matrix, bug repros, and release sign-off.',
        stage: 'verify',
      },
      {
        title: 'Accessibility Specialist',
        specialization: 'Mobile Accessibility Review',
        budgetCents: 16000,
        responsibilities: 'Audit VoiceOver/TalkBack navigation, dynamic type, and touch targets.',
        requirements: 'Experience auditing mobile assistive technologies.',
        deliverables: 'Accessibility scorecard and prioritized fixes.',
        stage: 'verify',
      },
    ],
    edges: [
      { fromTitle: 'Product Manager', toTitle: 'UI Designer', label: 'Core journeys & retention', kind: 'handoff' },
      { fromTitle: 'UI Designer', toTitle: 'Software Engineer', label: 'Mobile specs & tokens', kind: 'handoff' },
      { fromTitle: 'Software Engineer', toTitle: 'Software QA Engineer', label: 'TestFlight & beta builds', kind: 'verifies' },
      { fromTitle: 'UI Designer', toTitle: 'Accessibility Specialist', label: 'Contrast & touch review', kind: 'verifies' },
    ],
    recommendedAdditions: [
      {
        title: 'Performance Marketer',
        specialization: 'App Store & Paid Acquisition',
        reason: 'Prepares ASO metadata, launch creatives, and attribution tracking.',
        budgetCents: 25000,
        deliverables: 'ASO store listing, creative test plan, and attribution setup.',
      },
      {
        title: 'Data Analyst',
        specialization: 'Product Event Analytics',
        reason: 'Defines activation and retention funnels before launch day.',
        budgetCents: 22000,
        deliverables: 'Event taxonomy, retention dashboard, and funnel alerts.',
      },
    ],
    keywords: 'mobile ios android react native flutter app store smartphone',
  },
  {
    id: 'bp-ai-system',
    slug: 'ai-product',
    name: 'AI Assistant & Evaluation System',
    category: 'AI and machine learning',
    summary: 'Human-led team to design, build, benchmark, and red-team an AI workflow or assistant.',
    workOrder: 'sequential',
    objectives: ['Evaluate AI accuracy and safety', 'Launch a new product or MVP', 'Audit security, privacy, and compliance'],
    outcomes: ['Production-ready build', 'QA sign-off and security verification', 'Legal, privacy, and risk readiness'],
    roles: [
      {
        title: 'Conversation Designer',
        specialization: 'Human-AI Interaction Design',
        budgetCents: 35000,
        responsibilities: 'Design turn-taking, uncertainty handling, escalation paths, and tone guardrails.',
        requirements: 'Experience designing production conversational or agentic UX.',
        deliverables: 'Conversation blueprints, edge-case fallback scripts, and voice guide.',
        stage: 'design',
      },
      {
        title: 'Prompt Engineer',
        specialization: 'Prompt & Tool Orchestration',
        budgetCents: 35000,
        responsibilities: 'Structure system prompts, retrieval grounding, and structured tool schemas.',
        requirements: 'Demonstrated production LLM architecture and grounding discipline.',
        deliverables: 'Versioned prompt suite, tool definitions, and latency/cost tuning.',
        stage: 'build',
      },
      {
        title: 'Software Engineer',
        specialization: 'AI Backend & Integration',
        budgetCents: 75000,
        responsibilities: 'Implement streaming APIs, audit logging, rate limiting, and UI integration.',
        requirements: 'Production backend integration with model APIs and observability.',
        deliverables: 'Hardened API routes, telemetry hooks, and fallback handling.',
        stage: 'build',
      },
      {
        title: 'AI Evaluation Engineer',
        specialization: 'Benchmarking & Quality Scoring',
        budgetCents: 30000,
        responsibilities: 'Build golden datasets, hallucination checks, and rubric-based quality evals.',
        requirements: 'Experience creating reproducible LLM evaluation suites.',
        deliverables: 'Evaluation harness, baseline metrics, and regression gates.',
        stage: 'verify',
      },
      {
        title: 'AI Red Teamer',
        specialization: 'Adversarial Safety & Misuse Testing',
        budgetCents: 25000,
        responsibilities: 'Probe prompt injection, data leakage, bias, and boundary failures.',
        requirements: 'Proven adversarial testing methodology on LLM systems.',
        deliverables: 'Red-team vulnerability log and guardrail hardening recommendations.',
        stage: 'verify',
      },
    ],
    edges: [
      { fromTitle: 'Conversation Designer', toTitle: 'Prompt Engineer', label: 'Behavior & fallback rules', kind: 'handoff' },
      { fromTitle: 'Prompt Engineer', toTitle: 'Software Engineer', label: 'Prompts & tool schemas', kind: 'handoff' },
      { fromTitle: 'Software Engineer', toTitle: 'AI Evaluation Engineer', label: 'Instrumented endpoints', kind: 'verifies' },
      { fromTitle: 'AI Evaluation Engineer', toTitle: 'AI Red Teamer', label: 'Failure modes & edge cases', kind: 'collaborates' },
    ],
    recommendedAdditions: [
      {
        title: 'Privacy Officer / DPO',
        specialization: 'AI Data Governance & Privacy',
        reason: 'Ensures training/logging policies comply with GDPR and customer contracts.',
        budgetCents: 20000,
        deliverables: 'AI data-flow review, retention policy, and privacy disclosures.',
      },
      {
        title: 'UX Researcher',
        specialization: 'Human Trust & Usability Study',
        reason: 'Validates whether real users trust and understand AI outputs.',
        budgetCents: 24000,
        deliverables: 'Moderated user test findings and trust-calibration fixes.',
      },
    ],
    keywords: 'ai llm chatbot agent copilot rag automation prompt evaluation machine learning',
  },
  {
    id: 'bp-website-redesign',
    slug: 'website-redesign',
    name: 'Website Redesign & Conversion',
    category: 'Design and creative',
    summary: 'Research-backed redesign combining UX research, persuasive copy, modern UI, and clean engineering.',
    workOrder: 'sequential',
    objectives: ['Redesign user experience and conversion', 'Scale customer acquisition and brand'],
    outcomes: ['Validated user research and roadmap', 'Messaging, positioning, and launch copy', 'Design system and interactive prototypes', 'Production-ready build'],
    roles: [
      {
        title: 'UX Researcher',
        specialization: 'Conversion & Usability Research',
        budgetCents: 25000,
        responsibilities: 'Audit current funnel drop-offs, interview buyers, and pinpoint friction.',
        requirements: 'Qualitative interview synthesis and funnel diagnostics experience.',
        deliverables: 'Friction map, buyer insights deck, and prioritized UX recommendations.',
        stage: 'discover',
      },
      {
        title: 'Copywriter',
        specialization: 'Conversion & Positioning Copy',
        budgetCents: 20000,
        responsibilities: 'Clarify positioning, headlines, proof hierarchy, and calls to action.',
        requirements: 'B2B or product conversion copywriting portfolio with measurable lifts.',
        deliverables: 'Full page copy wireframe, headline tests, and microcopy guide.',
        stage: 'design',
      },
      {
        title: 'Web / UX Designer',
        specialization: 'Responsive Web & Visual Design',
        budgetCents: 45000,
        responsibilities: 'Translate messaging into high-craft responsive layouts and design tokens.',
        requirements: 'Editorial and conversion-focused responsive web design portfolio.',
        deliverables: 'Desktop/mobile Figma pages, interactive prototype, and style tokens.',
        stage: 'design',
      },
      {
        title: 'Web Developer',
        specialization: 'Frontend Performance & Launch',
        budgetCents: 55000,
        responsibilities: 'Build fast, accessible, SEO-ready pages with analytics and form wiring.',
        requirements: 'Modern React/Next.js or semantic HTML/CSS performance expertise.',
        deliverables: 'Deployed responsive site, Core Web Vitals optimization, and CMS hooks.',
        stage: 'build',
      },
    ],
    edges: [
      { fromTitle: 'UX Researcher', toTitle: 'Copywriter', label: 'Buyer objections & language', kind: 'handoff' },
      { fromTitle: 'UX Researcher', toTitle: 'Web / UX Designer', label: 'Friction map & IA', kind: 'handoff' },
      { fromTitle: 'Copywriter', toTitle: 'Web / UX Designer', label: 'Structured page copy', kind: 'collaborates' },
      { fromTitle: 'Web / UX Designer', toTitle: 'Web Developer', label: 'Responsive specs & assets', kind: 'handoff' },
    ],
    recommendedAdditions: [
      {
        title: 'SEO Specialist',
        specialization: 'Technical & Migration SEO',
        reason: 'Protects organic rankings during URL/structure changes and boosts discoverability.',
        budgetCents: 18000,
        deliverables: 'Redirect map, schema markup, and on-page SEO checklist.',
      },
      {
        title: 'Accessibility Specialist',
        specialization: 'Web Accessibility Audit',
        reason: 'Guarantees WCAG AA contrast, focus navigation, and semantic screen-reader landmarks.',
        budgetCents: 14000,
        deliverables: 'Accessibility verification pass and fix checklist.',
      },
    ],
    keywords: 'website landing page redesign conversion ux ui marketing site web',
  },
  {
    id: 'bp-brand-identity',
    slug: 'brand-identity',
    name: 'Brand Identity & Voice',
    category: 'Design and creative',
    summary: 'Strategic brand foundation aligning positioning, visual language, verbal identity, and launch polish.',
    workOrder: 'sequential',
    objectives: ['Scale customer acquisition and brand', 'Validate market fit and business model'],
    outcomes: ['Messaging, positioning, and launch copy', 'Design system and interactive prototypes'],
    roles: [
      {
        title: 'Design Director',
        specialization: 'Brand Strategy & Creative Direction',
        budgetCents: 45000,
        responsibilities: 'Define brand territory, differentiation, and creative guardrails.',
        requirements: 'Senior brand leadership across multiple shipped identity systems.',
        deliverables: 'Brand strategy deck, visual territories, and creative direction brief.',
        stage: 'discover',
      },
      {
        title: 'Art Director',
        specialization: 'Visual Identity & Typography System',
        budgetCents: 40000,
        responsibilities: 'Craft wordmark, color architecture, typography, and real-world templates.',
        requirements: 'Strong craft in identity systems, typography, and digital brand kits.',
        deliverables: 'Logo suite, brand guidelines book, and social/deck templates.',
        stage: 'design',
      },
      {
        title: 'Copywriter',
        specialization: 'Brand Naming, Tagline & Voice',
        budgetCents: 18000,
        responsibilities: 'Develop brand narrative, tagline options, and human tone-of-voice rules.',
        requirements: 'Brand verbal identity portfolio with distinct, non-generic voice work.',
        deliverables: 'Messaging matrix, voice & tone guide, and flagship copy examples.',
        stage: 'design',
      },
      {
        title: 'Proofreader',
        specialization: 'Editorial Quality & Consistency',
        budgetCents: 6000,
        responsibilities: 'Audit every guideline, deck, and launch line for precision and consistency.',
        requirements: 'Detail-oriented editorial proofing across brand documentation.',
        deliverables: 'Clean final brand book and launch asset sign-off.',
        stage: 'verify',
      },
    ],
    edges: [
      { fromTitle: 'Design Director', toTitle: 'Art Director', label: 'Creative territory', kind: 'handoff' },
      { fromTitle: 'Design Director', toTitle: 'Copywriter', label: 'Positioning pillar', kind: 'handoff' },
      { fromTitle: 'Art Director', toTitle: 'Copywriter', label: 'Visual + verbal harmony', kind: 'collaborates' },
      { fromTitle: 'Copywriter', toTitle: 'Proofreader', label: 'Final editorial check', kind: 'verifies' },
    ],
    recommendedAdditions: [
      {
        title: 'Web / UX Designer',
        specialization: 'Digital Brand Expression',
        reason: 'Applies the new visual identity immediately to your live web landing experience.',
        budgetCents: 35000,
        deliverables: 'Flagship homepage and component styling kit.',
      },
    ],
    keywords: 'brand identity logo rebrand visual style voice guidelines creative',
  },
  {
    id: 'bp-marketing-campaign',
    slug: 'marketing-campaign',
    name: 'Growth & Launch Campaign',
    category: 'Marketing',
    summary: 'Full-funnel launch campaign uniting channel strategy, creative, paid media, and measurement.',
    workOrder: 'parallel',
    objectives: ['Scale customer acquisition and brand', 'Redesign user experience and conversion'],
    outcomes: ['Campaign creative and acquisition funnel', 'Messaging, positioning, and launch copy', 'Executive dashboard and KPI model'],
    roles: [
      {
        title: 'Marketing Manager',
        specialization: 'Go-to-Market & Channel Strategy',
        budgetCents: 35000,
        responsibilities: 'Own launch calendar, channel mix, budget pacing, and target CPA.',
        requirements: 'Proven multi-channel product launch execution.',
        deliverables: 'GTM launch plan, channel budget model, and campaign timeline.',
        stage: 'discover',
      },
      {
        title: 'Copywriter',
        specialization: 'Ad, Email & Funnel Copy',
        budgetCents: 18000,
        responsibilities: 'Write distinct angles for ads, landing hooks, and lifecycle email sequences.',
        requirements: 'Direct-response and brand campaign writing experience.',
        deliverables: 'Multi-angle ad copy matrix and 5-part launch email sequence.',
        stage: 'design',
      },
      {
        title: 'Art Director',
        specialization: 'Campaign Visuals & Ad Creative',
        budgetCents: 24000,
        responsibilities: 'Produce thumb-stopping static and motion visual concepts per channel.',
        requirements: 'Performance creative portfolio across social and display.',
        deliverables: 'Channel-sized creative pack and modular iteration templates.',
        stage: 'design',
      },
      {
        title: 'Media Buyer',
        specialization: 'Paid Acquisition & Pacing',
        budgetCents: 20000,
        responsibilities: 'Structure experiments, bidding rules, audiences, and budget optimization.',
        requirements: 'Hands-on paid search/social campaign management.',
        deliverables: 'Configured ad accounts, test matrix, and weekly optimization log.',
        stage: 'launch',
      },
      {
        title: 'Data Analyst',
        specialization: 'Attribution & Campaign Reporting',
        budgetCents: 16000,
        responsibilities: 'Verify conversion tracking, UTM governance, and cohort ROI dashboards.',
        requirements: 'Analytics instrumentation and attribution modeling experience.',
        deliverables: 'Verified tracking audit and live campaign ROI dashboard.',
        stage: 'verify',
      },
    ],
    edges: [
      { fromTitle: 'Marketing Manager', toTitle: 'Copywriter', label: 'ICP & campaign angles', kind: 'handoff' },
      { fromTitle: 'Marketing Manager', toTitle: 'Art Director', label: 'Channel brief', kind: 'handoff' },
      { fromTitle: 'Copywriter', toTitle: 'Media Buyer', label: 'Ad copy variants', kind: 'handoff' },
      { fromTitle: 'Art Director', toTitle: 'Media Buyer', label: 'Creative assets', kind: 'handoff' },
      { fromTitle: 'Media Buyer', toTitle: 'Data Analyst', label: 'Spend & conversion data', kind: 'verifies' },
    ],
    recommendedAdditions: [
      {
        title: 'SEO Specialist',
        specialization: 'Organic Demand Capture',
        reason: 'Captures high-intent search demand generated by paid launch buzz.',
        budgetCents: 16000,
        deliverables: 'High-intent keyword plan and landing optimization.',
      },
    ],
    keywords: 'marketing launch campaign ads growth acquisition social email gtm',
  },
  {
    id: 'bp-ecommerce-store',
    slug: 'ecommerce-store',
    name: 'E-Commerce Store & Merchandising',
    category: 'E-commerce',
    summary: 'Launch or upgrade an online store with product photography, conversion merchandising, SEO, and paid growth.',
    workOrder: 'parallel',
    objectives: ['Scale customer acquisition and brand', 'Redesign user experience and conversion'],
    outcomes: ['Campaign creative and acquisition funnel', 'Production-ready build', 'Messaging, positioning, and launch copy'],
    roles: [
      {
        title: 'Product Photographer',
        specialization: 'Commercial Product Photography',
        budgetCents: 30000,
        responsibilities: 'Shoot clean studio product stills and lifestyle context imagery.',
        requirements: 'Commercial e-commerce photography portfolio with color accuracy.',
        deliverables: 'Retouched web-ready product gallery and hero lifestyle shots.',
        stage: 'design',
      },
      {
        title: 'Product Content Specialist',
        specialization: 'Catalog Copy & Merchandising',
        budgetCents: 16000,
        responsibilities: 'Write persuasive product pages, sizing/spec clarity, and collection taxonomy.',
        requirements: 'E-commerce catalog merchandising experience.',
        deliverables: 'Complete SKU copy sheet, structured attributes, and FAQ blocks.',
        stage: 'design',
      },
      {
        title: 'SEO Specialist',
        specialization: 'E-Commerce Technical SEO',
        budgetCents: 18000,
        responsibilities: 'Optimize category architecture, product schema, and search metadata.',
        requirements: 'Proven organic growth for multi-SKU storefronts.',
        deliverables: 'Collection SEO blueprint, rich product schema, and internal linking plan.',
        stage: 'build',
      },
      {
        title: 'Performance Marketer',
        specialization: 'Shopping Ads & Retargeting',
        budgetCents: 24000,
        responsibilities: 'Launch catalog feeds, paid shopping campaigns, and cart recovery flows.',
        requirements: 'ROAS-driven e-commerce paid acquisition experience.',
        deliverables: 'Feed setup, initial campaign structure, and tracking verification.',
        stage: 'launch',
      },
    ],
    edges: [
      { fromTitle: 'Product Photographer', toTitle: 'Product Content Specialist', label: 'Visual assets per SKU', kind: 'collaborates' },
      { fromTitle: 'Product Content Specialist', toTitle: 'SEO Specialist', label: 'Catalog copy & taxonomy', kind: 'handoff' },
      { fromTitle: 'SEO Specialist', toTitle: 'Performance Marketer', label: 'High-converting landing pages', kind: 'handoff' },
    ],
    recommendedAdditions: [
      {
        title: 'Web / UX Designer',
        specialization: 'Checkout & Cart UX',
        reason: 'Reduces cart abandonment on mobile product and checkout pages.',
        budgetCents: 30000,
        deliverables: 'Mobile PDP and checkout flow redesign.',
      },
    ],
    keywords: 'ecommerce store shopify retail products catalog checkout merchandising',
  },
  {
    id: 'bp-data-platform',
    slug: 'data-analytics',
    name: 'Data Platform & Executive Analytics',
    category: 'Data and analytics',
    summary: 'Turn scattered business data into governed metrics, interactive dashboards, and decision intelligence.',
    workOrder: 'sequential',
    objectives: ['Establish analytics and reporting', 'Validate market fit and business model'],
    outcomes: ['Executive dashboard and KPI model', 'Production-ready build'],
    roles: [
      {
        title: 'Data Analyst',
        specialization: 'KPI Modeling & Business Intelligence',
        budgetCents: 30000,
        responsibilities: 'Define canonical business metrics, cohort logic, and executive questions.',
        requirements: 'Strong SQL, metric governance, and stakeholder communication.',
        deliverables: 'Metric dictionary, SQL transformations, and analytical memo.',
        stage: 'discover',
      },
      {
        title: 'BI Developer',
        specialization: 'Interactive Dashboard Engineering',
        budgetCents: 45000,
        responsibilities: 'Build reliable data pipelines, semantic models, and executive views.',
        requirements: 'Production experience with modern BI tools and warehouse modeling.',
        deliverables: 'Automated dashboard suite, scheduled refreshes, and drill-downs.',
        stage: 'build',
      },
      {
        title: 'Data Steward',
        specialization: 'Data Quality & Access Governance',
        budgetCents: 18000,
        responsibilities: 'Establish freshness checks, PII masking, and role-based access rules.',
        requirements: 'Data governance and quality validation experience.',
        deliverables: 'Data quality test suite, lineage documentation, and access matrix.',
        stage: 'verify',
      },
    ],
    edges: [
      { fromTitle: 'Data Analyst', toTitle: 'BI Developer', label: 'Metric specs & SQL logic', kind: 'handoff' },
      { fromTitle: 'BI Developer', toTitle: 'Data Steward', label: 'Pipelines & schemas', kind: 'verifies' },
    ],
    recommendedAdditions: [
      {
        title: 'Software Engineer',
        specialization: 'Event Ingestion & APIs',
        reason: 'Connects product/billing APIs cleanly into your warehouse.',
        budgetCents: 50000,
        deliverables: 'Automated ingestion connectors and webhook sync.',
      },
    ],
    keywords: 'data analytics dashboard bi metrics warehouse reporting sql insights',
  },
  {
    id: 'bp-security-audit',
    slug: 'security-audit',
    name: 'Security & Compliance Readiness',
    category: 'Software development',
    summary: 'Independent adversarial testing, cloud hardening, privacy governance, and compliance gap closure.',
    workOrder: 'parallel',
    objectives: ['Audit security, privacy, and compliance', 'Build reliable production engineering'],
    outcomes: ['QA sign-off and security verification', 'Legal, privacy, and risk readiness'],
    roles: [
      {
        title: 'Penetration Tester',
        specialization: 'Offensive App & API Testing',
        budgetCents: 45000,
        responsibilities: 'Run authorized attack simulations across auth, APIs, and business logic.',
        requirements: 'Proven ethical penetration testing track record and clear reporting.',
        deliverables: 'Reproducible vulnerability report with CVSS severity and fixes.',
        stage: 'verify',
      },
      {
        title: 'Cybersecurity Analyst',
        specialization: 'Infrastructure & Threat Review',
        budgetCents: 30000,
        responsibilities: 'Audit IAM, secrets management, logging, and incident response posture.',
        requirements: 'Cloud security posture and defensive engineering experience.',
        deliverables: 'Hardening checklist, threat model, and monitoring recommendations.',
        stage: 'verify',
      },
      {
        title: 'Privacy Officer / DPO',
        specialization: 'Data Protection & GDPR/CCPA',
        budgetCents: 20000,
        responsibilities: 'Map personal data flows, sub-processors, and user consent obligations.',
        requirements: 'Practical SaaS privacy compliance expertise.',
        deliverables: 'Data processing map, privacy policy review, and retention controls.',
        stage: 'discover',
      },
      {
        title: 'Compliance Officer',
        specialization: 'SOC 2 & Policy Readiness',
        budgetCents: 20000,
        responsibilities: 'Identify control gaps and establish auditable operational policies.',
        requirements: 'Experience guiding startups through SOC 2 or ISO 27001 readiness.',
        deliverables: 'Control gap register and remediation roadmap.',
        stage: 'verify',
      },
    ],
    edges: [
      { fromTitle: 'Penetration Tester', toTitle: 'Cybersecurity Analyst', label: 'Exploit paths & fixes', kind: 'collaborates' },
      { fromTitle: 'Privacy Officer / DPO', toTitle: 'Compliance Officer', label: 'Data & regulatory controls', kind: 'collaborates' },
      { fromTitle: 'Cybersecurity Analyst', toTitle: 'Compliance Officer', label: 'Technical evidence', kind: 'handoff' },
    ],
    recommendedAdditions: [
      {
        title: 'Software Engineer',
        specialization: 'Remediation Engineering',
        reason: 'Patches discovered vulnerabilities directly in your codebase.',
        budgetCents: 45000,
        deliverables: 'Verified security patch pull requests and regression tests.',
      },
    ],
    keywords: 'security audit pentest compliance soc2 gdpr privacy risk vulnerability',
  },
  {
    id: 'bp-video-production',
    slug: 'video-production',
    name: 'Brand Film & Product Video',
    category: 'Video and animation',
    summary: 'Creative production unit for storyboarding, visual direction, motion/VFX, sound design, and social cut-downs.',
    workOrder: 'sequential',
    objectives: ['Scale customer acquisition and brand', 'Launch a new product or MVP'],
    outcomes: ['Campaign creative and acquisition funnel', 'Messaging, positioning, and launch copy'],
    roles: [
      {
        title: 'Screenwriter',
        specialization: 'Script & Narrative Pacing',
        budgetCents: 22000,
        responsibilities: 'Craft hook, narrative arc, voiceover script, and beat-by-beat storyboard.',
        requirements: 'Commercial product or brand storytelling reel.',
        deliverables: 'Approved shooting/motion script and scene breakdown.',
        stage: 'discover',
      },
      {
        title: 'Art Director',
        specialization: 'Style Frames & Visual World',
        budgetCents: 28000,
        responsibilities: 'Establish visual mood, typography animation rules, and hero style frames.',
        requirements: 'Strong motion art direction portfolio.',
        deliverables: 'Style-frame deck, color script, and design assets.',
        stage: 'design',
      },
      {
        title: 'VFX Artist',
        specialization: 'Motion Graphics & Post-Production',
        budgetCents: 45000,
        responsibilities: 'Animate product scenes, transitions, compositing, and master edit.',
        requirements: 'High-craft motion design and compositing showreel.',
        deliverables: '4K hero film master and modular scene project files.',
        stage: 'build',
      },
      {
        title: 'Music Producer',
        specialization: 'Original Score & Sound Design',
        budgetCents: 18000,
        responsibilities: 'Compose custom audio identity, tactile UI sound effects, and broadcast mix.',
        requirements: 'Commercial sound design and mixing portfolio.',
        deliverables: 'Mastered stereo mix, stems, and cut-down sound beds.',
        stage: 'build',
      },
      {
        title: 'Social Media Manager',
        specialization: 'Distribution & Cut-Down Strategy',
        budgetCents: 12000,
        responsibilities: 'Plan vertical hooks, thumbnails, captions, and launch rollout.',
        requirements: 'Video-first social launch distribution experience.',
        deliverables: 'Platform cut-down spec and multi-channel launch schedule.',
        stage: 'launch',
      },
    ],
    edges: [
      { fromTitle: 'Screenwriter', toTitle: 'Art Director', label: 'Script & scene beats', kind: 'handoff' },
      { fromTitle: 'Art Director', toTitle: 'VFX Artist', label: 'Style frames & assets', kind: 'handoff' },
      { fromTitle: 'VFX Artist', toTitle: 'Music Producer', label: 'Picture lock & timing', kind: 'handoff' },
      { fromTitle: 'VFX Artist', toTitle: 'Social Media Manager', label: 'Master & vertical cuts', kind: 'handoff' },
    ],
    recommendedAdditions: [
      {
        title: 'Copywriter',
        specialization: 'Launch Page & Hook Variants',
        reason: 'Aligns landing page headlines with your hero launch video.',
        budgetCents: 15000,
        deliverables: 'Video companion landing copy and social captions.',
      },
    ],
    keywords: 'video launch film trailer animation motion vfx commercial creative',
  },
  {
    id: 'bp-content-seo',
    slug: 'content-seo-engine',
    name: 'Editorial Content & SEO Engine',
    category: 'Writing and content',
    summary: 'Human-authored editorial system built for organic authority, search intent, and editorial polish.',
    workOrder: 'sequential',
    objectives: ['Scale customer acquisition and brand', 'Validate market fit and business model'],
    outcomes: ['Messaging, positioning, and launch copy', 'Campaign creative and acquisition funnel'],
    roles: [
      {
        title: 'Content Strategist',
        specialization: 'Topic Architecture & Editorial Strategy',
        budgetCents: 24000,
        responsibilities: 'Map buyer search journeys, pillar topics, and original research angles.',
        requirements: 'Proven organic editorial growth in B2B or consumer niches.',
        deliverables: '90-day editorial blueprint, briefs, and internal link map.',
        stage: 'discover',
      },
      {
        title: 'Content Writer',
        specialization: 'Original Subject-Matter Writing',
        budgetCents: 35000,
        responsibilities: 'Research, interview experts, and author authoritative human articles.',
        requirements: 'Published portfolio demonstrating original insight (not generic AI fluff).',
        deliverables: 'Flagship pillar guides and publication-ready articles.',
        stage: 'build',
      },
      {
        title: 'SEO Specialist',
        specialization: 'Search Intent & On-Page Optimization',
        budgetCents: 16000,
        responsibilities: 'Validate SERP intent, structured data, and technical crawl health.',
        requirements: 'Technical and editorial SEO track record.',
        deliverables: 'Keyword cluster audit, schema templates, and on-page review.',
        stage: 'verify',
      },
      {
        title: 'Proofreader',
        specialization: 'Copy Editing & Fact-Checking',
        budgetCents: 8000,
        responsibilities: 'Verify claims, clarity, voice consistency, and zero publication errors.',
        requirements: 'Editorial copy-editing and fact-checking experience.',
        deliverables: 'Publication-ready edited manuscripts.',
        stage: 'verify',
      },
    ],
    edges: [
      { fromTitle: 'Content Strategist', toTitle: 'Content Writer', label: 'Editorial briefs & angles', kind: 'handoff' },
      { fromTitle: 'SEO Specialist', toTitle: 'Content Strategist', label: 'Search demand & clusters', kind: 'collaborates' },
      { fromTitle: 'Content Writer', toTitle: 'Proofreader', label: 'Drafts for final edit', kind: 'verifies' },
    ],
    recommendedAdditions: [
      {
        title: 'Art Director',
        specialization: 'Editorial Diagrams & Visuals',
        reason: 'Original diagrams and charts double shareability and reader retention.',
        budgetCents: 18000,
        deliverables: 'Custom article illustrations and shareable visual diagrams.',
      },
    ],
    keywords: 'content blog seo writing editorial articles organic search copy',
  },
  {
    id: 'bp-market-strategy',
    slug: 'market-research-strategy',
    name: 'Market Validation & Investor Strategy',
    category: 'Research',
    summary: 'Rigorous market validation, primary customer research, financial stress-testing, and investor narrative.',
    workOrder: 'sequential',
    objectives: ['Validate market fit and business model', 'Establish analytics and reporting'],
    outcomes: ['Validated user research and roadmap', 'Executive dashboard and KPI model', 'Messaging, positioning, and launch copy'],
    roles: [
      {
        title: 'Survey / Market Researcher',
        specialization: 'Primary Market & Buyer Research',
        budgetCents: 32000,
        responsibilities: 'Design unbiased surveys, run buyer interviews, and size demand.',
        requirements: 'Mixed-methods primary market research background.',
        deliverables: 'Raw & synthesized survey findings, buyer personas, and demand signals.',
        stage: 'discover',
      },
      {
        title: 'Strategy Analyst',
        specialization: 'Competitive & Positioning Strategy',
        budgetCents: 26000,
        responsibilities: 'Map competitive moats, pricing wedges, and go-to-market sequencing.',
        requirements: 'Management consulting or product strategy experience.',
        deliverables: 'Competitive teardown, positioning wedge, and 12-month strategic plan.',
        stage: 'design',
      },
      {
        title: 'Financial Controller',
        specialization: 'Unit Economics & Financial Modeling',
        budgetCents: 28000,
        responsibilities: 'Stress-test pricing, CAC/LTV assumptions, cash runway, and scenarios.',
        requirements: 'Startup financial modeling and CFO/controller advisory experience.',
        deliverables: '3-year financial model with sensitivity scenarios.',
        stage: 'build',
      },
      {
        title: 'Design Director',
        specialization: 'Executive & Investor Deck Design',
        budgetCents: 22000,
        responsibilities: 'Translate strategy and numbers into a crisp, persuasive visual story.',
        requirements: 'Investor deck and executive data visualization portfolio.',
        deliverables: 'Investor-ready narrative deck and visual charts.',
        stage: 'launch',
      },
    ],
    edges: [
      { fromTitle: 'Survey / Market Researcher', toTitle: 'Strategy Analyst', label: 'Primary buyer evidence', kind: 'handoff' },
      { fromTitle: 'Strategy Analyst', toTitle: 'Financial Controller', label: 'Pricing & growth assumptions', kind: 'collaborates' },
      { fromTitle: 'Financial Controller', toTitle: 'Design Director', label: 'Financial narrative & charts', kind: 'handoff' },
      { fromTitle: 'Strategy Analyst', toTitle: 'Design Director', label: 'Strategic storyline', kind: 'handoff' },
    ],
    recommendedAdditions: [
      {
        title: 'Copywriter',
        specialization: 'Executive Narrative Polish',
        reason: 'Tightens every slide headline into an unmistakable argument.',
        budgetCents: 12000,
        deliverables: 'Edited deck narrative and executive one-pager.',
      },
    ],
    keywords: 'research strategy pitch deck fundraising business plan market validation financial',
  },
];

function defaultPhasesFor(bp: ProjectBlueprintSeed): ProjectPhaseDef[] {
  const byStage = (stage: BlueprintRoleDef['stage']) =>
    bp.roles.filter((r) => r.stage === stage).map((r) => r.title);
  const allTitles = bp.roles.map((r) => r.title);
  const p1Owners = byStage('discover').length ? byStage('discover') : allTitles.slice(0, 2);
  const p2Owners = byStage('design').length ? byStage('design') : allTitles.slice(1, 3);
  const p3Owners = byStage('build').length ? byStage('build') : allTitles.slice(1, 3);
  const p4Owners = [...byStage('verify'), ...byStage('launch')];
  return [
    {
      id: `${bp.slug}-p1`,
      name: '1. Scope & Alignment',
      window: 'Weeks 1–2',
      ownerRoles: p1Owners.length ? p1Owners : allTitles.slice(0, 1),
      tasks: [
        'Align on project objectives, constraints, and measurable success criteria',
        'Review existing context, stakeholders, and key risks before execution',
      ],
      deliverables: [bp.roles[0]?.deliverables ?? 'Signed scope brief and milestone roadmap'],
    },
    {
      id: `${bp.slug}-p2`,
      name: '2. Architecture & Design',
      window: 'Weeks 3–4',
      ownerRoles: p2Owners.length ? p2Owners : allTitles.slice(0, 2),
      tasks: [
        'Develop core design, messaging, or structural architecture',
        'Pressure-test key decisions and trade-offs with stakeholders',
      ],
      deliverables: [bp.roles[1]?.deliverables ?? 'Approved design and architecture specifications'],
      dependsOn: '1. Scope & Alignment',
    },
    {
      id: `${bp.slug}-p3`,
      name: '3. Execution & Build',
      window: 'Weeks 5–7',
      ownerRoles: p3Owners.length ? p3Owners : allTitles.slice(0, 2),
      tasks: [
        'Execute core deliverables with transparent reasoning and checkpoints',
        'Integrate handoffs across roles and address edge cases early',
      ],
      deliverables: [bp.roles[2]?.deliverables ?? bp.outcomes[0] ?? 'Core production deliverables'],
      dependsOn: '2. Architecture & Design',
    },
    {
      id: `${bp.slug}-p4`,
      name: '4. Verification & Launch',
      window: 'Week 8',
      ownerRoles: p4Owners.length ? p4Owners : allTitles.slice(-2),
      tasks: [
        'Run independent quality, security, or editorial verification',
        'Complete launch readiness checks and clean handoff documentation',
      ],
      deliverables: [bp.roles[bp.roles.length - 1]?.deliverables ?? 'Verified launch sign-off and handoff'],
      dependsOn: '3. Execution & Build',
    },
  ];
}

export const PROJECT_BLUEPRINTS: ExtendedProjectBlueprint[] = (() => {
  const out: ExtendedProjectBlueprint[] = [];
  const seen = new Set<string>();
  for (const bp of CURATED_BLUEPRINTS) {
    seen.add(bp.slug);
    const total = bp.roles.reduce((s, r) => s + r.budgetCents, 0);
    out.push({
      ...bp,
      phases: bp.phases ?? defaultPhasesFor(bp),
      typicalBudgetCents: bp.typicalBudgetCents ?? total,
      typicalWeeks: bp.typicalWeeks ?? 8,
    });
  }
  for (const bp of PROJECT_TEMPLATES_CATALOG) {
    if (seen.has(bp.slug)) continue;
    seen.add(bp.slug);
    out.push(bp);
  }
  return out;
})();

export const TEMPLATE_CATEGORIES: string[] = [...new Set(PROJECT_BLUEPRINTS.map((b) => b.category))];

