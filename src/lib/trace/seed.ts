// Seeded TRACE profession assessment frameworks, competencies, and high-QIS
// Human Insight Questions across all 9 required professional categories.
// Admins can add new professions and modify dimensions/competencies/questions
// in the database without changing application code.

import { HCI_DIMENSIONS, type HciDimensionCode } from './scoring.ts';

export interface SeedCompetency {
  name: string;
  description: string;
  assessmentQuestions: string[];
  behavioralIndicators: string[];
  scoringRubric: Record<'0' | '1' | '2' | '3' | '4', string>;
}

export interface SeedQuestion {
  questionText: string;
  skill: string;
  assessmentDimensions: string[];
  difficulty: 'foundational' | 'medium' | 'advanced';
  behavioralIndicators: string[];
  strongExample: string;
  weakExample: string;
  contextualRelevance: string;
}

export interface SeedFramework {
  slug: string;
  profession: string;
  description: string;
  dimensionOverrides?: Partial<Record<HciDimensionCode, { description: string; rubric: Record<'0' | '1' | '2' | '3' | '4', string> }>>;
  competencies: SeedCompetency[];
  questions: SeedQuestion[];
}

export const DEFAULT_DIMENSION_RUBRIC: Record<'0' | '1' | '2' | '3' | '4', string> = {
  '0': 'No supporting evidence present in artifacts or reasoning.',
  '1': 'Surface-level claim with little connection to project constraints or alternatives.',
  '2': 'Competent execution backed by clear notes and direct relevance to the brief.',
  '3': 'Strong independent judgment, explicit trade-offs, and verifiable iterations.',
  '4': 'Exceptional originality, rigorous evidence trail, and defensible decisions under pressure.',
};

export const SEED_FRAMEWORKS: readonly SeedFramework[] = [
  {
    slug: 'ui-ux-design',
    profession: 'UI/UX Design',
    description: 'Evaluates problem framing, usability judgment, interaction architecture, and evidence-backed design iteration.',
    competencies: [
      {
        name: 'Assumption & Problem Framing',
        description: 'Challenges surface-level interface requests to uncover real user friction and business bottlenecks.',
        assessmentQuestions: [
          'Which assumption in the current brief or interface would you test before opening Figma?',
          'What user behavior could invalidate the proposed flow even if the UI looks clean?',
        ],
        behavioralIndicators: [
          'Identifies hidden usability friction not stated directly in the brief',
          'Separates user tasks from visual polish',
          'Proposes low-cost validation before heavy production',
        ],
        scoringRubric: {
          '0': 'Accepts brief verbatim without identifying user tasks or risks.',
          '1': 'Mentions generic UX terms without tying them to the actual workflow.',
          '2': 'Identifies at least one concrete user friction point and validation step.',
          '3': 'Pinpoints non-obvious workflow risks and connects them to measurable behavior.',
          '4': 'Reframes the core UX problem with testable hypotheses and clear trade-off criteria.',
        },
      },
      {
        name: 'Interaction & Accessibility Craft',
        description: 'Designs coherent states (empty, error, loading, edge cases) with accessible hierarchy.',
        assessmentQuestions: [
          'Which edge state in this product is most likely to cause drop-off if neglected?',
          'How do you balance speed for repeat users with clarity for first-time visitors?',
        ],
        behavioralIndicators: [
          'Documents rejected layout alternatives and why they failed',
          'Covers empty, error, mobile, and keyboard/contrast states',
          'Shows clear iteration deltas from wireframe to final',
        ],
        scoringRubric: {
          '0': 'Only happy-path static screens with no rationale.',
          '1': 'Minor visual tweaks without state coverage or hierarchy rationale.',
          '2': 'Covers primary states and explains core layout decisions.',
          '3': 'Demonstrates deliberate component reuse, accessibility checks, and iteration history.',
          '4': 'Comprehensive system thinking with documented edge-case defense and usability validation.',
        },
      },
    ],
    questions: [
      {
        questionText: 'If you could challenge one assumption in our current interface or brief before redesigning anything, what would you investigate first and why?',
        skill: 'UX Discovery',
        assessmentDimensions: ['depth_of_reasoning', 'contextual_understanding', 'original_thinking'],
        difficulty: 'advanced',
        behavioralIndicators: ['Challenges brief assumptions constructively', 'Names a concrete validation method', 'Links interface choice to user behavior'],
        strongExample: 'Before touching the checkout layout, I would inspect where mobile users abandon after shipping estimates appear—because form friction often hides a trust or unexpected-cost problem rather than an input-field problem.',
        weakExample: 'I always do user research first and create clean, modern, user-friendly designs using Figma.',
        contextualRelevance: 'Reveals whether the designer diagnoses root usability causes rather than jumping straight to visual restyling.',
      },
      {
        questionText: 'What is one usability problem that is probably not obvious from our brief alone, yet could quietly hurt real users after launch?',
        skill: 'Usability & Edge Cases',
        assessmentDimensions: ['empathy_perspective', 'contextual_understanding', 'practical_judgment'],
        difficulty: 'medium',
        behavioralIndicators: ['Anticipates realistic user failure modes', 'Considers non-ideal contexts (mobile, interrupted sessions, first-time ambiguity)'],
        strongExample: 'Returning users who already know what they want may get slowed down by onboarding modals meant for newcomers; separating first-run guidance from repeat shortcuts avoids hurting retention.',
        weakExample: 'Bad navigation and inconsistent colors can confuse users, so I follow UX best practices.',
        contextualRelevance: 'Tests real-world empathy and anticipatory product judgment.',
      },
      {
        questionText: 'If our first design direction tests poorly with real users halfway through the project, how would you decide what to keep versus scrap without blowing up the timeline?',
        skill: 'Iterative Judgment',
        assessmentDimensions: ['practical_judgment', 'depth_of_reasoning', 'empathy_perspective'],
        difficulty: 'advanced',
        behavioralIndicators: ['Distinguishes structural IA failures from surface comprehension issues', 'Protects schedule with scoped pivots'],
        strongExample: 'I separate task-completion blockers (which need a flow rethink) from wording or affordance confusion (which can be fixed in-place), then run a 5-user clickable check on just the broken step before redoing visual polish.',
        weakExample: 'I offer unlimited revisions until the client is 100% happy with the final design.',
        contextualRelevance: 'Evaluates maturity, ego detachment, and practical iteration discipline.',
      },
    ],
  },
  {
    slug: 'graphic-design',
    profession: 'Graphic Design',
    description: 'Evaluates visual concept origination, brand coherence, typographic craft, and defensible art direction.',
    competencies: [
      {
        name: 'Visual Concept & Differentiation',
        description: 'Builds distinct visual language rooted in audience and medium rather than template trends.',
        assessmentQuestions: [
          'What visual cliché in this category would you deliberately avoid, and what tension would you introduce instead?',
        ],
        behavioralIndicators: [
          'Identifies category clichés explicitly',
          'Explains why rejected visual directions were dropped',
          'Adapts concept cleanly across real-world print/digital surfaces',
        ],
        scoringRubric: DEFAULT_DIMENSION_RUBRIC,
      },
      {
        name: 'Typography, Hierarchy & Production Craft',
        description: 'Demonstrates clean source files, deliberate grid/type choices, and production-ready execution.',
        assessmentQuestions: [
          'Where will this visual system break first at small scale or in monochrome, and how will you design for that upfront?',
        ],
        behavioralIndicators: [
          'Tests legibility at extreme sizes and contrast',
          'Provides clean layered source files and usage rules',
        ],
        scoringRubric: DEFAULT_DIMENSION_RUBRIC,
      },
    ],
    questions: [
      {
        questionText: 'What visual cliché dominates this industry right now that you would deliberately avoid for this project—and what visual tension would you use instead?',
        skill: 'Art Direction',
        assessmentDimensions: ['original_thinking', 'contextual_understanding', 'depth_of_reasoning'],
        difficulty: 'advanced',
        behavioralIndicators: ['Names concrete category tropes', 'Articulates an intentional visual point of view'],
        strongExample: 'Most fintech brands default to neon-purple gradients and floating 3D coins; using high-contrast editorial typography and tactile paper tones signals stability without looking like a legacy bank.',
        weakExample: 'I create unique, minimalist, eye-catching designs tailored to your brand.',
        contextualRelevance: 'Separates true creative direction from template execution.',
      },
      {
        questionText: 'Where is this visual identity or asset most likely to fail in real-world use (tiny avatars, dark backgrounds, cheap printing, fast social feeds), and how would you stress-test it early?',
        skill: 'Production Craft',
        assessmentDimensions: ['practical_judgment', 'contextual_understanding', 'empathy_perspective'],
        difficulty: 'medium',
        behavioralIndicators: ['Thinks beyond Dribbble mockups to real environments', 'Has concrete stress-testing habits'],
        strongExample: 'Fine serif hairlines collapse at 24px favicon size and on matte packaging; I test the mark in 1-color black at 16px and inside a cluttered feed before refining color palettes.',
        weakExample: 'I deliver high-resolution PNG, SVG, and PDF files so everything looks crisp everywhere.',
        contextualRelevance: 'Verifies practical craftsmanship and accountability for downstream use.',
      },
      {
        questionText: 'If stakeholders disagree on visual taste—one wants safe and corporate, another wants bold and expressive—how would you frame your concepts so the decision stays tied to the project goal?',
        skill: 'Creative Accountability',
        assessmentDimensions: ['empathy_perspective', 'practical_judgment', 'depth_of_reasoning'],
        difficulty: 'medium',
        behavioralIndicators: ['Anchors design critique in audience and strategy rather than personal preference'],
        strongExample: 'I present two distinct directions placed inside realistic customer touchpoints—like an actual ad or invoice—and ask which one earns trust from the target buyer, removing subjective color debates.',
        weakExample: 'I listen carefully to client feedback and make changes quickly.',
        contextualRelevance: 'Reveals communication maturity and strategic judgment.',
      },
    ],
  },
  {
    slug: 'software-development',
    profession: 'Software Development',
    description: 'Evaluates architectural trade-offs, debugging rigor, maintainability, security judgment, and ownership.',
    competencies: [
      {
        name: 'Architecture & Trade-off Reasoning',
        description: 'Chooses appropriately simple, maintainable solutions and articulates rejected architectures.',
        assessmentQuestions: [
          'What is the riskiest technical assumption or failure mode in this scope, and how would you de-risk it first?',
        ],
        behavioralIndicators: [
          'Names concrete failure modes (data integrity, latency, auth, edge cases)',
          'Explicitly justifies why simpler or stricter patterns beat over-engineering',
        ],
        scoringRubric: DEFAULT_DIMENSION_RUBRIC,
      },
      {
        name: 'Verification, Testing & Code Ownership',
        description: 'Writes clear diffs, automated tests, and handles production edge cases responsibly.',
        assessmentQuestions: [
          'Which invariant in this feature must never break, and how will you prove it stays intact?',
        ],
        behavioralIndicators: [
          'Provides clean commits/diffs and reproducible tests',
          'Defends security and error-handling decisions concretely',
        ],
        scoringRubric: DEFAULT_DIMENSION_RUBRIC,
      },
    ],
    questions: [
      {
        questionText: 'Looking at this project scope, what is the single riskiest technical assumption or edge case that could break in production—and how would you de-risk it in the first 48 hours?',
        skill: 'Systems Thinking',
        assessmentDimensions: ['depth_of_reasoning', 'practical_judgment', 'contextual_understanding'],
        difficulty: 'advanced',
        behavioralIndicators: ['Spots concrete failure points (race conditions, schema drift, third-party limits, permissions)', 'Sequences riskiest unknown first'],
        strongExample: 'Webhook retries from the payment provider could double-credit an account if not made idempotent; I would lock the unique event ID constraint in Postgres and write a replay test before building the UI.',
        weakExample: 'I write clean, scalable, bug-free code following best practices and test everything thoroughly.',
        contextualRelevance: 'Exposes real engineering judgment versus boilerplate confidence.',
      },
      {
        questionText: 'What is one piece of complexity or feature scope in this brief that you would intentionally simplify—or push back on—to ship something more reliable?',
        skill: 'Technical Judgment',
        assessmentDimensions: ['original_thinking', 'practical_judgment', 'depth_of_reasoning'],
        difficulty: 'advanced',
        behavioralIndicators: ['Willing to push back constructively', 'Balances speed, reliability, and maintenance cost'],
        strongExample: 'Instead of building a custom real-time sync engine for v1, server-validated polling on the review screen cuts state-divergence bugs in half while leaving the data model ready for WebSockets later.',
        weakExample: 'I can implement all features requested in the brief cleanly and on time.',
        contextualRelevance: 'Tests independent thinking and engineering restraint.',
      },
      {
        questionText: 'If another developer inherits your code six months from now and needs to modify a core rule without breaking live data, what specific safeguard or design choice will you leave behind for them?',
        skill: 'Maintainability & Craft',
        assessmentDimensions: ['empathy_perspective', 'practical_judgment', 'depth_of_reasoning'],
        difficulty: 'medium',
        behavioralIndicators: ['Thinks about future maintainers and operational safety', 'Proposes concrete invariants, tests, or migrations'],
        strongExample: 'I keep pricing and state-transition rules in one pure module with table-driven unit tests and additive SQL migrations, so changing a rule fails loudly in CI instead of silently corrupting old rows.',
        weakExample: 'I add good comments and follow clean folder structure.',
        contextualRelevance: 'Surfaces long-term craftsmanship and team empathy.',
      },
    ],
  },
  {
    slug: 'copywriting',
    profession: 'Copywriting',
    description: 'Evaluates audience insight, clarity of argument, voice distinctiveness, and conversion accountability.',
    competencies: [
      {
        name: 'Reader Empathy & Objection Diagnosis',
        description: 'Identifies what skeptical readers actually doubt before drafting a single headline.',
        assessmentQuestions: [
          'What is the unspoken objection a skeptical reader will have in the first five seconds?',
        ],
        behavioralIndicators: [
          'Names concrete buyer skepticism instead of generic pain points',
          'Replaces vague claims with verifiable proof points',
        ],
        scoringRubric: DEFAULT_DIMENSION_RUBRIC,
      },
      {
        name: 'Editorial Precision & Revision Discipline',
        description: 'Cuts filler, sharpens structure, and explains why specific phrasing won over drafts.',
        assessmentQuestions: [
          'Which phrase from the current brief sounds like marketing noise and how would you rewrite it plainly?',
        ],
        behavioralIndicators: [
          'Shows concrete before/after draft progression',
          'Defends tone choices against real audience expectations',
        ],
        scoringRubric: DEFAULT_DIMENSION_RUBRIC,
      },
    ],
    questions: [
      {
        questionText: 'What is the unspoken skepticism a smart, busy reader will have within five seconds of seeing this message—and what concrete proof would earn their attention?',
        skill: 'Persuasion & Empathy',
        assessmentDimensions: ['empathy_perspective', 'contextual_understanding', 'depth_of_reasoning'],
        difficulty: 'advanced',
        behavioralIndicators: ['Steps into a skeptical reader’s shoes', 'Prefers specific proof over hype adjectives'],
        strongExample: 'Busy founders immediately suspect "AI-powered" means generic output they still have to rewrite; leading with a side-by-side before/after example answers the skepticism faster than a feature list.',
        weakExample: 'I write engaging, persuasive copy that highlights your unique value proposition and drives conversions.',
        contextualRelevance: 'Tests real audience empathy and anti-fluff judgment.',
      },
      {
        questionText: 'If you had to cut half the planned copy for this project, what part of the story would you protect at all costs and what would you cut first?',
        skill: 'Editorial Judgment',
        assessmentDimensions: ['practical_judgment', 'original_thinking', 'depth_of_reasoning'],
        difficulty: 'medium',
        behavioralIndicators: ['Prioritizes core argument over decorative copy', 'Explains trade-offs clearly'],
        strongExample: 'I would cut the company backstory and abstract mission lines first, and protect the specific problem statement, one concrete outcome metric, and the low-friction next step.',
        weakExample: 'Every section matters, so I would keep the text concise and impactful throughout.',
        contextualRelevance: 'Reveals clarity of thought and editorial courage.',
      },
      {
        questionText: 'What tone or phrase would accidentally make this brand sound interchangeable with every competitor in the space?',
        skill: 'Voice & Originality',
        assessmentDimensions: ['original_thinking', 'contextual_understanding', 'empathy_perspective'],
        difficulty: 'medium',
        behavioralIndicators: ['Diagnoses hollow industry language', 'Proposes grounded human voice alternatives'],
        strongExample: 'Phrases like "seamless end-to-end solution" erase trust; naming the exact friction the customer complains about in plain language immediately separates the brand.',
        weakExample: 'I research your competitors and craft a distinctive brand voice.',
        contextualRelevance: 'Measures originality and sensitivity to authentic human voice.',
      },
    ],
  },
  {
    slug: 'marketing',
    profession: 'Marketing',
    description: 'Evaluates channel realism, positioning clarity, experimentation discipline, and commercial accountability.',
    competencies: [
      {
        name: 'Positioning & Channel Fit',
        description: 'Matches message and distribution channel to real buyer economics instead of vanity tactics.',
        assessmentQuestions: [
          'Which channel looks attractive on paper for this project but is likely to burn budget without qualified demand?',
        ],
        behavioralIndicators: [
          'Connects audience intent to channel economics',
          'Calls out vanity metrics explicitly',
        ],
        scoringRubric: DEFAULT_DIMENSION_RUBRIC,
      },
      {
        name: 'Experimentation & Attribution Honesty',
        description: 'Designs falsifiable tests with clear stop/scale thresholds.',
        assessmentQuestions: [
          'What early signal in week two would tell you to pause or pivot this campaign?',
        ],
        behavioralIndicators: [
          'Defines kill criteria before spending budget',
          'Separates correlation from real incremental lift',
        ],
        scoringRubric: DEFAULT_DIMENSION_RUBRIC,
      },
    ],
    questions: [
      {
        questionText: 'Which marketing tactic or channel looks tempting for this project on paper, but would likely waste budget right now—and what would you test first instead?',
        skill: 'Channel Strategy',
        assessmentDimensions: ['depth_of_reasoning', 'practical_judgment', 'original_thinking'],
        difficulty: 'advanced',
        behavioralIndicators: ['Rejects spray-and-pray checklists', 'Links budget size and buyer intent to specific experiments'],
        strongExample: 'Broad paid search will burn the budget against enterprise incumbents; starting with 20 high-intent comparison pages and targeted partner newsletters validates messaging at a fraction of the CAC.',
        weakExample: 'I recommend an omnichannel strategy combining SEO, social media, email marketing, and paid ads.',
        contextualRelevance: 'Identifies commercial judgment over textbook channel lists.',
      },
      {
        questionText: 'What early signal in the first two weeks would convince you that our positioning hypothesis is wrong, even if clicks or impressions look healthy?',
        skill: 'Measurement & Accountability',
        assessmentDimensions: ['depth_of_reasoning', 'practical_judgment', 'empathy_perspective'],
        difficulty: 'advanced',
        behavioralIndicators: ['Distinguishes vanity clicks from qualified buyer intent', 'Has clear diagnostic criteria'],
        strongExample: 'High CTR paired with visitors bouncing on the pricing page or asking basic "what does this actually do?" questions tells me the hook is curiosity-bait rather than qualified problem-fit.',
        weakExample: 'I track KPIs like CTR, impressions, and ROI closely and optimize campaigns weekly.',
        contextualRelevance: 'Tests intellectual honesty and outcome ownership.',
      },
      {
        questionText: 'If our product has one real weakness compared to alternatives, how would you address it honestly in the positioning rather than hiding it?',
        skill: 'Positioning Maturity',
        assessmentDimensions: ['original_thinking', 'empathy_perspective', 'contextual_understanding'],
        difficulty: 'medium',
        behavioralIndicators: ['Turns trade-offs into honest buyer qualification'],
        strongExample: 'If we lack enterprise integrations, I would position explicitly for lean teams who want setup in 10 minutes instead of 6 weeks—filtering out bad-fit leads and raising trust with good-fit ones.',
        weakExample: 'I focus on highlighting the strengths and benefits of your product.',
        contextualRelevance: 'Surfaces strategic nuance and buyer empathy.',
      },
    ],
  },
  {
    slug: 'product-management',
    profession: 'Product Management',
    description: 'Evaluates discovery rigor, ruthless prioritization, stakeholder alignment, and measurable outcome thinking.',
    competencies: [
      {
        name: 'Discovery & Risk Prioritization',
        description: 'Identifies value, usability, feasibility, and viability risks before committing engineering time.',
        assessmentQuestions: [
          'What is the highest-cost risk in this initiative—value, usability, feasibility, or distribution—and how would you test it first?',
        ],
        behavioralIndicators: [
          'Separates output (features shipped) from outcome (behavior changed)',
          'Articulates explicit non-goals',
        ],
        scoringRubric: DEFAULT_DIMENSION_RUBRIC,
      },
      {
        name: 'Trade-off Alignment & Execution Clarity',
        description: 'Writes unambiguous specs, handles scope cuts cleanly, and communicates trade-offs honestly.',
        assessmentQuestions: [
          'If engineering capacity drops by 40% mid-cycle, what stays in v1 and what gets cut?',
        ],
        behavioralIndicators: [
          'Defines measurable success and guardrail metrics',
          'Documents rejected roadmap options and rationale',
        ],
        scoringRubric: DEFAULT_DIMENSION_RUBRIC,
      },
    ],
    questions: [
      {
        questionText: 'What is the most dangerous assumption hidden inside this product goal—and what is the smallest experiment you would run before committing full build time?',
        skill: 'Product Discovery',
        assessmentDimensions: ['depth_of_reasoning', 'practical_judgment', 'original_thinking'],
        difficulty: 'advanced',
        behavioralIndicators: ['Pinpoints falsifiable risk', 'Designs lean validation'],
        strongExample: 'The brief assumes users want automated weekly reports, but they may actually want an alert only when something breaks; sending 10 manual concierge digests for two weeks tests pull before writing reporting code.',
        weakExample: 'I follow agile best practices, gather requirements from stakeholders, and create a detailed PRD.',
        contextualRelevance: 'Measures true product discovery over ticket writing.',
      },
      {
        questionText: 'If engineering bandwidth is cut by 40% tomorrow, which requirement in this scope would you cut first and which single user outcome would you refuse to compromise?',
        skill: 'Prioritization',
        assessmentDimensions: ['practical_judgment', 'contextual_understanding', 'depth_of_reasoning'],
        difficulty: 'medium',
        behavioralIndicators: ['Makes hard trade-offs without hedging', 'Protects core user loop'],
        strongExample: 'I would drop custom role permissions and export formatting from v1, and protect the core submission-to-approval loop so teams can complete one real workflow end to end.',
        weakExample: 'I would work with the team to reprioritize the backlog and keep stakeholders updated.',
        contextualRelevance: 'Reveals decisive trade-off judgment.',
      },
      {
        questionText: 'What unintended side effect or metric gaming could happen if this feature succeeds exactly as specified?',
        skill: 'Systems & Second-Order Thinking',
        assessmentDimensions: ['original_thinking', 'empathy_perspective', 'depth_of_reasoning'],
        difficulty: 'advanced',
        behavioralIndicators: ['Anticipates second-order user behavior and guardrail metrics'],
        strongExample: 'Showing a public leaderboard score could incentivize users to submit padded entries; pairing it with an evidence-quality guardrail and private preliminary feedback prevents gaming.',
        weakExample: 'We will monitor analytics after launch and iterate based on user feedback.',
        contextualRelevance: 'Tests systems thinking and accountability for real-world consequences.',
      },
    ],
  },
  {
    slug: 'photography',
    profession: 'Photography',
    description: 'Evaluates visual storytelling, lighting & location judgment, subject direction, and post-production restraint.',
    competencies: [
      {
        name: 'Pre-Visualization & Lighting Craft',
        description: 'Plans light, mood, lensing, and contingency setups for real locations and constraints.',
        assessmentQuestions: [
          'What lighting or environment challenge could derail this shoot on the day, and what is your backup plan?',
        ],
        behavioralIndicators: [
          'Shares lighting rationale, shot-list trade-offs, and raw-to-final progression',
          'Adapts smoothly to weather, space, or nervous subjects',
        ],
        scoringRubric: DEFAULT_DIMENSION_RUBRIC,
      },
      {
        name: 'Editorial Direction & Restraint',
        description: 'Curates cohesive selects and preserves authentic texture instead of over-processing.',
        assessmentQuestions: [
          'How will you make these images feel lived-in and specific rather than staged stock photography?',
        ],
        behavioralIndicators: [
          'Explains why specific frames made the final cut over alternatives',
          'Matches framing to final crop/layout usage',
        ],
        scoringRubric: DEFAULT_DIMENSION_RUBRIC,
      },
    ],
    questions: [
      {
        questionText: 'What single visual detail or lighting choice will make these photos feel unmistakably authentic to this subject instead of looking like generic stock imagery?',
        skill: 'Visual Storytelling',
        assessmentDimensions: ['original_thinking', 'contextual_understanding', 'empathy_perspective'],
        difficulty: 'medium',
        behavioralIndicators: ['Connects light, lens, and environment to emotional truth'],
        strongExample: 'Shooting with directional window light and leaving real workshop clutter softly out of focus tells the craft story far better than flat studio strobes on a seamless backdrop.',
        weakExample: 'I use professional full-frame cameras and lenses to capture crisp, high-resolution images.',
        contextualRelevance: 'Distinguishes artistic eye from gear listing.',
      },
      {
        questionText: 'If conditions on shoot day go sideways—harsh midday sun, cramped space, or camera-shy people—how would you adapt without losing the mood we agreed on?',
        skill: 'On-Set Judgment',
        assessmentDimensions: ['practical_judgment', 'empathy_perspective', 'depth_of_reasoning'],
        difficulty: 'medium',
        behavioralIndicators: ['Has concrete field contingencies', 'Knows how to put non-models at ease'],
        strongExample: 'I bring a collapsible 5-in-1 scrim for open shade and give subjects a physical task related to their work during the first 10 minutes so shoulders drop before we shoot hero frames.',
        weakExample: 'I am very flexible and experienced at handling any shooting situation.',
        contextualRelevance: 'Tests lived field experience and human warmth.',
      },
      {
        questionText: 'When selecting and editing the final gallery, what is a frame you would intentionally leave out even if it is technically sharp?',
        skill: 'Curation & Taste',
        assessmentDimensions: ['depth_of_reasoning', 'original_thinking', 'practical_judgment'],
        difficulty: 'advanced',
        behavioralIndicators: ['Values emotional cohesion and layout utility over technical perfection alone'],
        strongExample: 'I cut technically crisp frames with forced smiles or distracting background lines that clash with the page copy space, keeping slightly imperfect frames where posture and eye contact feel genuine.',
        weakExample: 'I retouch all the best photos in Lightroom and Photoshop so every image looks polished.',
        contextualRelevance: 'Reveals editorial taste and judgment.',
      },
    ],
  },
  {
    slug: 'video-production',
    profession: 'Video Production',
    description: 'Evaluates narrative pacing, visual-audio cohesion, production feasibility, and editorial judgment.',
    competencies: [
      {
        name: 'Narrative Structure & Pacing',
        description: 'Hooks viewers through tension and clarity rather than decorative transitions.',
        assessmentQuestions: [
          'What needs to happen in the first 5 seconds so the right viewer keeps watching—without relying on gimmicks?',
        ],
        behavioralIndicators: [
          'Shows rough-cut to fine-cut rationale and cut scenes',
          'Aligns sound design and visual rhythm to message',
        ],
        scoringRubric: DEFAULT_DIMENSION_RUBRIC,
      },
      {
        name: 'Production Planning & Delivery Craft',
        description: 'Anticipates audio, b-roll, aspect-ratio, and caption constraints before rolling.',
        assessmentQuestions: [
          'What production mistake is hardest to fix in the edit for a project like this?',
        ],
        behavioralIndicators: [
          'Prioritizes clean audio and purposeful coverage',
          'Delivers properly formatted masters and stems',
        ],
        scoringRubric: DEFAULT_DIMENSION_RUBRIC,
      },
    ],
    questions: [
      {
        questionText: 'What has to happen in the first five seconds of this video so the right viewer stays—without resorting to clickbait or generic montage clichés?',
        skill: 'Story & Pacing',
        assessmentDimensions: ['original_thinking', 'empathy_perspective', 'contextual_understanding'],
        difficulty: 'advanced',
        behavioralIndicators: ['Designs an earned visual or narrative hook tied to audience stakes'],
        strongExample: 'Open directly on the moment the manual process breaks—with natural room audio and one crisp on-screen line—before introducing the product as the resolution.',
        weakExample: 'I create dynamic, engaging videos with smooth transitions, great music, and color grading.',
        contextualRelevance: 'Tests storytelling instinct over software effects.',
      },
      {
        questionText: 'What is the one thing on shoot day or in raw footage that cannot easily be rescued in editing, and how will you protect against it upfront?',
        skill: 'Production Risk Management',
        assessmentDimensions: ['practical_judgment', 'depth_of_reasoning', 'contextual_understanding'],
        difficulty: 'medium',
        behavioralIndicators: ['Focuses on audio, continuity, lighting ratios, or interview clarity'],
        strongExample: 'Echoey room audio ruins credibility faster than imperfect visuals; I record dual-system lav plus boom and capture 30 seconds of room tone before the interview starts.',
        weakExample: 'I have years of experience in Premiere Pro and After Effects and deliver on time.',
        contextualRelevance: 'Verifies practical production mastery.',
      },
      {
        questionText: 'If the first rough cut runs 30% too long, how do you decide which scenes or soundbites to cut—even if the client loves them?',
        skill: 'Editorial Discipline',
        assessmentDimensions: ['depth_of_reasoning', 'practical_judgment', 'empathy_perspective'],
        difficulty: 'medium',
        behavioralIndicators: ['Tests cuts against story arc and retention rather than ego'],
        strongExample: 'I cut repeated points and slow intros first, then show the tighter cut alongside a short standalone clip option so the client keeps their favorite line for social without dragging the main piece.',
        weakExample: 'I will edit the video to whatever exact length the client requests.',
        contextualRelevance: 'Reveals editorial maturity and collaborative problem solving.',
      },
    ],
  },
  {
    slug: 'business-consulting',
    profession: 'Business Consulting',
    description: 'Evaluates diagnostic clarity, financial/operational realism, decision trade-offs, and implementation accountability.',
    competencies: [
      {
        name: 'Root-Cause Diagnosis',
        description: 'Separates symptoms from structural constraints using real operational and financial evidence.',
        assessmentQuestions: [
          'What symptom in the brief might actually be masking a different upstream bottleneck?',
        ],
        behavioralIndicators: [
          'Asks for specific operational/financial baselines before prescribing',
          'Quantifies trade-offs and downside risks explicitly',
        ],
        scoringRubric: DEFAULT_DIMENSION_RUBRIC,
      },
      {
        name: 'Actionable Strategy & Execution Realism',
        description: 'Delivers recommendations a real team can actually execute within its constraints.',
        assessmentQuestions: [
          'Why do recommendations like this usually stall after the deck is delivered, and how will you prevent that?',
        ],
        behavioralIndicators: [
          'Maps owners, sequencing, and failure triggers',
          'Explicitly documents rejected strategic options',
        ],
        scoringRubric: DEFAULT_DIMENSION_RUBRIC,
      },
    ],
    questions: [
      {
        questionText: 'Which problem described in this brief could actually be a symptom of a deeper upstream constraint—and what two pieces of data would you inspect first to verify?',
        skill: 'Diagnostic Reasoning',
        assessmentDimensions: ['depth_of_reasoning', 'contextual_understanding', 'original_thinking'],
        difficulty: 'advanced',
        behavioralIndicators: ['Separates symptom from root cause', 'Asks for concrete diagnostic metrics'],
        strongExample: 'Slow sales cycles often look like a sales-script issue when the real bottleneck is poor lead qualification; I would inspect win-rate by acquisition source and stage-2 drop-off reasons before touching scripts.',
        weakExample: 'I conduct a thorough analysis of your business and deliver a tailored strategic roadmap.',
        contextualRelevance: 'Distinguishes sharp diagnostic thinkers from generic slide builders.',
      },
      {
        questionText: 'Recommendations often look strong in a deck and then stall 30 days later. What organizational friction is most likely to derail this plan, and how would you design around it?',
        skill: 'Implementation Realism',
        assessmentDimensions: ['practical_judgment', 'empathy_perspective', 'depth_of_reasoning'],
        difficulty: 'advanced',
        behavioralIndicators: ['Accounts for team capacity, incentives, and change fatigue'],
        strongExample: 'Middle managers rarely adopt a new process if their existing KPIs penalize short-term transition dips; I pair the rollout with one clear owner per workflow and a 30-day transition scorecard.',
        weakExample: 'I communicate clearly with stakeholders and provide ongoing support after delivery.',
        contextualRelevance: 'Measures real-world operating judgment and empathy.',
      },
      {
        questionText: 'What is one conventional best practice in this domain that you think would be the wrong advice for a company at this stage?',
        skill: 'Independent Judgment',
        assessmentDimensions: ['original_thinking', 'depth_of_reasoning', 'practical_judgment'],
        difficulty: 'medium',
        behavioralIndicators: ['Adapts advice to company stage rather than repeating enterprise playbooks'],
        strongExample: 'Adding multi-tier pricing before understanding which customer segment retains best creates sales confusion; two clean tiers with one usage lever give far cleaner pricing data at this stage.',
        weakExample: 'Every business is unique, so I customize best practices to fit your needs.',
        contextualRelevance: 'Surfaces independent judgment and contextual awareness.',
      },
    ],
  },
];

export function defaultDimensionsForFramework(fw: SeedFramework) {
  return HCI_DIMENSIONS.map((d, idx) => {
    const ov = fw.dimensionOverrides?.[d.code as HciDimensionCode];
    return {
      code: d.code,
      name: d.name,
      weight: d.weight,
      description: ov?.description ?? d.description,
      rubric: ov?.rubric ?? DEFAULT_DIMENSION_RUBRIC,
      position: idx,
    };
  });
}
