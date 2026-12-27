// Quick table templates for the publish form: a ready role arrangement per project type, with a suggested price for each
// role (filled into the form, not shown on the template) and whether the roles work in order. Remote-friendly Role Market
// titles only. The first three are shown as popular. Pure data, safe to import from client components.

export interface TemplateRole {
  title: string;
  cents: number;
  responsibilities: string;
}

export interface TeamTemplate {
  key: string;
  name: string;
  sequential: boolean;
  roles: TemplateRole[];
}

export const TEAM_TEMPLATES: TeamTemplate[] = [
  {
    key: 'saas',
    name: 'SaaS product',
    sequential: true,
    roles: [
      { title: 'Product Manager', cents: 60000, responsibilities: 'Scope, priorities and the release plan.' },
      { title: 'UI Designer', cents: 60000, responsibilities: 'Key screens and the design system.' },
      { title: 'Software Engineer', cents: 150000, responsibilities: 'Build and ship the agreed features.' },
      { title: 'Software QA Engineer', cents: 30000, responsibilities: 'Test plan and release testing.' },
    ],
  },
  {
    key: 'app',
    name: 'Mobile app',
    sequential: true,
    roles: [
      { title: 'Product Manager', cents: 40000, responsibilities: 'Scope, priorities and the release plan.' },
      { title: 'UI Designer', cents: 60000, responsibilities: 'Key screens and the design system.' },
      { title: 'Software Engineer', cents: 120000, responsibilities: 'Build and ship the agreed screens.' },
      { title: 'Software QA Engineer', cents: 25000, responsibilities: 'Device testing before release.' },
      { title: 'Accessibility Specialist', cents: 15000, responsibilities: 'Accessibility review of the main flows.' },
    ],
  },
  {
    key: 'video',
    name: 'Video creation',
    sequential: true,
    roles: [
      { title: 'Screenwriter', cents: 20000, responsibilities: 'Script and storyboard.' },
      { title: 'Art Director', cents: 25000, responsibilities: 'Look, style frames and references.' },
      { title: 'VFX Artist', cents: 40000, responsibilities: 'Edit, motion and effects.' },
      { title: 'Music Producer', cents: 15000, responsibilities: 'Music and sound mix.' },
      { title: 'Social Media Manager', cents: 10000, responsibilities: 'Cut-downs and publishing plan.' },
    ],
  },
  {
    key: 'website',
    name: 'Website redesign',
    sequential: true,
    roles: [
      { title: 'UX Researcher', cents: 20000, responsibilities: 'Interviews and analytics review.' },
      { title: 'Web / UX Designer', cents: 40000, responsibilities: 'New structure and page designs.' },
      { title: 'Copywriter', cents: 15000, responsibilities: 'Page copy.' },
      { title: 'Web Developer', cents: 50000, responsibilities: 'Build and launch.' },
      { title: 'Accessibility Specialist', cents: 10000, responsibilities: 'Accessibility check.' },
    ],
  },
  {
    key: 'landing',
    name: 'Landing page',
    sequential: true,
    roles: [
      { title: 'Copywriter', cents: 15000, responsibilities: 'Headline, sections and calls to action.' },
      { title: 'Web / UX Designer', cents: 30000, responsibilities: 'Desktop and mobile design.' },
      { title: 'Web Developer', cents: 30000, responsibilities: 'Build the page and connect the form.' },
      { title: 'Software QA Engineer', cents: 8000, responsibilities: 'Test on phones and browsers.' },
    ],
  },
  {
    key: 'store',
    name: 'Online store',
    sequential: false,
    roles: [
      { title: 'Product Photographer', cents: 25000, responsibilities: 'Product shots on white and in context.' },
      { title: 'Product Content Specialist', cents: 12000, responsibilities: 'Product descriptions and attributes.' },
      { title: 'SEO Specialist', cents: 15000, responsibilities: 'Titles, meta and structure for search.' },
      { title: 'Performance Marketer', cents: 20000, responsibilities: 'First paid campaign and tracking.' },
    ],
  },
  {
    key: 'brand',
    name: 'Brand identity',
    sequential: true,
    roles: [
      { title: 'Design Director', cents: 40000, responsibilities: 'Brand strategy and direction.' },
      { title: 'Art Director', cents: 35000, responsibilities: 'Logo, colour and type system.' },
      { title: 'Copywriter', cents: 12000, responsibilities: 'Name, tagline and voice.' },
      { title: 'Proofreader', cents: 4000, responsibilities: 'Final check of every text.' },
    ],
  },
  {
    key: 'ai',
    name: 'AI assistant or chatbot',
    sequential: true,
    roles: [
      { title: 'Conversation Designer', cents: 30000, responsibilities: 'Flows, tone and fallbacks.' },
      { title: 'Prompt Engineer', cents: 30000, responsibilities: 'Prompts, tools and guardrails.' },
      { title: 'Software Engineer', cents: 60000, responsibilities: 'Integration with your product.' },
      { title: 'AI Evaluation Engineer', cents: 25000, responsibilities: 'Test sets and quality scores.' },
      { title: 'AI Red Teamer', cents: 20000, responsibilities: 'Misuse and safety testing.' },
    ],
  },
  {
    key: 'marketing',
    name: 'Marketing campaign',
    sequential: false,
    roles: [
      { title: 'Marketing Manager', cents: 30000, responsibilities: 'Plan, budget and channels.' },
      { title: 'Copywriter', cents: 15000, responsibilities: 'Ads and emails.' },
      { title: 'Art Director', cents: 20000, responsibilities: 'Visuals for every channel.' },
      { title: 'Media Buyer', cents: 15000, responsibilities: 'Buying and pacing.' },
      { title: 'Data Analyst', cents: 12000, responsibilities: 'Tracking and results report.' },
    ],
  },
  {
    key: 'content',
    name: 'Content and blog',
    sequential: false,
    roles: [
      { title: 'Content Strategist', cents: 20000, responsibilities: 'Topics and calendar.' },
      { title: 'Content Writer', cents: 30000, responsibilities: 'Articles.' },
      { title: 'SEO Specialist', cents: 12000, responsibilities: 'Keywords and on-page fixes.' },
      { title: 'Proofreader', cents: 5000, responsibilities: 'Edit every article.' },
    ],
  },
  {
    key: 'social',
    name: 'Social media',
    sequential: false,
    roles: [
      { title: 'Social Media Manager', cents: 25000, responsibilities: 'Calendar and community.' },
      { title: 'Content Writer', cents: 12000, responsibilities: 'Captions and threads.' },
      { title: 'Art Director', cents: 15000, responsibilities: 'Templates and visuals.' },
      { title: 'Digital PR Specialist', cents: 15000, responsibilities: 'Press and creator outreach.' },
    ],
  },
  {
    key: 'deck',
    name: 'Pitch deck and fundraising',
    sequential: true,
    roles: [
      { title: 'Management Consultant', cents: 30000, responsibilities: 'Story, market and model.' },
      { title: 'Financial Controller', cents: 25000, responsibilities: 'Financial model check.' },
      { title: 'Copywriter', cents: 10000, responsibilities: 'Slide copy.' },
      { title: 'Design Director', cents: 20000, responsibilities: 'Deck design.' },
    ],
  },
  {
    key: 'research',
    name: 'Market research',
    sequential: true,
    roles: [
      { title: 'Survey / Market Researcher', cents: 30000, responsibilities: 'Survey design and fieldwork.' },
      { title: 'Data Analyst', cents: 25000, responsibilities: 'Analysis and charts.' },
      { title: 'Strategy Analyst', cents: 20000, responsibilities: 'Findings and recommendations.' },
    ],
  },
  {
    key: 'data',
    name: 'Data dashboard',
    sequential: true,
    roles: [
      { title: 'Data Analyst', cents: 25000, responsibilities: 'Metrics and definitions.' },
      { title: 'BI Developer', cents: 40000, responsibilities: 'Dashboard build.' },
      { title: 'Data Steward', cents: 12000, responsibilities: 'Data quality and access.' },
    ],
  },
  {
    key: 'security',
    name: 'Security audit',
    sequential: false,
    roles: [
      { title: 'Penetration Tester', cents: 40000, responsibilities: 'Test the agreed scope.' },
      { title: 'Cybersecurity Analyst', cents: 25000, responsibilities: 'Configuration and risk review.' },
      { title: 'Privacy Officer / DPO', cents: 15000, responsibilities: 'Privacy and data review.' },
      { title: 'Compliance Officer', cents: 15000, responsibilities: 'Policy gaps.' },
    ],
  },
  {
    key: 'game',
    name: 'Game prototype',
    sequential: true,
    roles: [
      { title: 'Game Designer', cents: 30000, responsibilities: 'Core loop and levels.' },
      { title: 'Software Engineer', cents: 60000, responsibilities: 'Playable build.' },
      { title: 'VFX Artist', cents: 30000, responsibilities: 'Art and effects.' },
      { title: 'Music Producer', cents: 12000, responsibilities: 'Music and sound.' },
      { title: 'Software QA Engineer', cents: 10000, responsibilities: 'Playtest and bug list.' },
    ],
  },
  {
    key: 'course',
    name: 'Online course',
    sequential: true,
    roles: [
      { title: 'Instructional Designer', cents: 30000, responsibilities: 'Learning goals and structure.' },
      { title: 'Curriculum Developer', cents: 25000, responsibilities: 'Lessons and exercises.' },
      { title: 'Content Writer', cents: 15000, responsibilities: 'Scripts and handouts.' },
      { title: 'Proofreader', cents: 5000, responsibilities: 'Final edit.' },
    ],
  },
  {
    key: 'podcast',
    name: 'Podcast launch',
    sequential: true,
    roles: [
      { title: 'Content Strategist', cents: 15000, responsibilities: 'Format and episode plan.' },
      { title: 'Screenwriter', cents: 15000, responsibilities: 'Episode scripts.' },
      { title: 'Music Producer', cents: 20000, responsibilities: 'Intro, edit and mix.' },
      { title: 'Social Media Manager', cents: 10000, responsibilities: 'Clips and launch posts.' },
    ],
  },
  {
    key: 'legal',
    name: 'Legal and compliance setup',
    sequential: false,
    roles: [
      { title: 'Lawyer', cents: 40000, responsibilities: 'Terms, contracts and advice.' },
      { title: 'Paralegal', cents: 12000, responsibilities: 'Drafts and filings.' },
      { title: 'Privacy Officer / DPO', cents: 15000, responsibilities: 'Privacy policy and records.' },
      { title: 'Compliance Officer', cents: 15000, responsibilities: 'Checklist and controls.' },
    ],
  },
  {
    key: 'finance',
    name: 'Finance and bookkeeping',
    sequential: false,
    roles: [
      { title: 'Bookkeeper', cents: 15000, responsibilities: 'Clean up the books.' },
      { title: 'Accountant', cents: 25000, responsibilities: 'Accounts and reporting.' },
      { title: 'Tax Preparer', cents: 15000, responsibilities: 'Tax filing.' },
      { title: 'Financial Controller', cents: 25000, responsibilities: 'Controls and cash plan.' },
    ],
  },
  {
    key: 'support',
    name: 'Customer support setup',
    sequential: true,
    roles: [
      { title: 'Customer Success Manager', cents: 25000, responsibilities: 'Support plan and SLAs.' },
      { title: 'Knowledge Manager', cents: 15000, responsibilities: 'Help centre articles.' },
      { title: 'Conversation Designer', cents: 15000, responsibilities: 'Support bot flows.' },
      { title: 'Customer Service Team Lead', cents: 15000, responsibilities: 'Macros and training.' },
    ],
  },
  {
    key: 'hiring',
    name: 'Hiring and onboarding',
    sequential: true,
    roles: [
      { title: 'HR Business Partner', cents: 25000, responsibilities: 'Role design and process.' },
      { title: 'Recruiter', cents: 30000, responsibilities: 'Sourcing and interviews.' },
      { title: 'Onboarding Specialist', cents: 12000, responsibilities: 'First-week plan.' },
    ],
  },
  {
    key: 'translation',
    name: 'Translation and localisation',
    sequential: false,
    roles: [
      { title: 'Translator', cents: 20000, responsibilities: 'Translate the agreed content.' },
      { title: 'Proofreader', cents: 6000, responsibilities: 'Native review.' },
      { title: 'Software QA Engineer', cents: 8000, responsibilities: 'Check the localised product.' },
    ],
  },
  {
    key: 'review',
    name: 'Product review',
    sequential: false,
    roles: [
      { title: 'Business Analyst', cents: 6000, responsibilities: 'Business case, risks and assumptions.' },
      { title: 'UX Researcher', cents: 6000, responsibilities: 'Usability findings.' },
      { title: 'Copywriter', cents: 4000, responsibilities: 'Copy fixes with rewrites.' },
      { title: 'Software QA Engineer', cents: 5000, responsibilities: 'Bugs with steps to reproduce.' },
    ],
  },
];

export const POPULAR_TEMPLATES = TEAM_TEMPLATES.slice(0, 3);

/** Optional: a Project Manager who plans the work and builds the rest of the team. */
export const LEAD_ROLE: TemplateRole = {
  title: 'Project Manager',
  cents: 20000,
  responsibilities: 'Plan the work, choose and adjust the other roles, invite professionals, set the order and keep the team on schedule.',
};
