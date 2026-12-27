// 200+ meaningful, industry-specific Project Templates for the redesigned WhoIsMoth Project Planner.
// Each template compiles into a full ProjectBlueprintSeed with concrete phases, tasks, deliverables,
// dependencies, required roles, budget splits, and inter-role collaboration edges.
import type { BlueprintEdgeDef, BlueprintRoleDef, ProjectBlueprintSeed, RecommendedAdditionDef } from './projectBlueprints.ts';

export interface ProjectPhaseDef {
  id: string;
  name: string;
  window: string;
  ownerRoles: string[];
  tasks: string[];
  deliverables: string[];
  dependsOn?: string;
}

interface CompactTemplate {
  slug: string;
  name: string;
  category: string;
  summary: string;
  weeks: number;
  budgetUsd: number;
  order: 'sequential' | 'parallel';
  roles: [string, string, number, string, BlueprintRoleDef['stage']][]; // [title, spec, sharePct, responsibility, stage]
  phases: [string, string, string[], string[]][]; // [phaseName, window, tasks, deliverables]
  keywords: string;
}

function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// Each tuple: [name, summary, weeks, budgetUsd, order, roleTitles[4], deliverables[3], keywords]
interface CategoryPack {
  category: string;
  defaultStages: [BlueprintRoleDef['stage'], BlueprintRoleDef['stage'], BlueprintRoleDef['stage'], BlueprintRoleDef['stage']];
  defaultShares: [number, number, number, number];
  items: [string, string, number, number, 'sequential' | 'parallel', [string, string, string, string], [string, string, string], string][];
}

const ROLE_META: Record<string, { spec: string; resp: string; req: string; deliv: string }> = {
  'Product Manager': { spec: 'Product Strategy & Scope', resp: 'Define priorities, scope trade-offs, milestones, and acceptance criteria.', req: 'Track record shipping end-to-end products with clear prioritization.', deliv: 'Prioritized scope brief, phase roadmap, and launch readiness checklist.' },
  'UX Researcher': { spec: 'Discovery & Evidence', resp: 'Interview real users, uncover unspoken friction, and validate core assumptions.', req: 'Moderated qualitative research and synthesis experience.', deliv: 'Research synthesis deck, user journey evidence, and prioritized recommendations.' },
  'UI Designer': { spec: 'Interface & Experience Craft', resp: 'Design accessible flows, component systems, and interactive prototypes.', req: 'Strong craft in design systems, typography, and usability testing.', deliv: 'Interactive Figma prototypes, design tokens, and responsive specs.' },
  'Software Engineer': { spec: 'Full-Stack Production Engineering', resp: 'Architect and ship clean, tested, maintainable application code.', req: 'Production engineering experience across APIs, databases, and UI.', deliv: 'Production codebase, automated tests, and deployment runbook.' },
  'QA Tester': { spec: 'Verification & Edge-Case Testing', resp: 'Run exploratory, regression, and accessibility verification before release.', req: 'Sharp investigative instinct for subtle defects and real user flows.', deliv: 'Verification matrix, bug triage log, and release sign-off report.' },
  'AI Evaluation Specialist': { spec: 'Model Quality & Safety Evals', resp: 'Build task-specific evaluation rubrics, red-team edge cases, and verify reliability.', req: 'Hands-on experience auditing non-deterministic AI outputs.', deliv: 'Evaluation suite, failure-mode taxonomy, and deployment safety sign-off.' },
  'Human AI Interaction Designer': { spec: 'Human-AI Control & UX', resp: 'Design transparent AI confidence cues, override controls, and graceful error recovery.', req: 'Experience designing human-in-the-loop workflows and trust calibration.', deliv: 'Interaction prototypes, override flows, and usability validation report.' },
  'AI Governance Officer': { spec: 'Policy & Risk Governance', resp: 'Establish compliance controls, audit trails, and accountable sign-off gates.', req: 'Knowledge of EU AI Act, NIST RMF, or enterprise risk governance.', deliv: 'Risk register, governance charter, and audit-ready compliance dossier.' },
  'Cybersecurity Analyst': { spec: 'Security & Threat Assessment', resp: 'Identify vulnerabilities, review auth/data flows, and guide practical remediation.', req: 'Application/cloud security auditing and threat modeling experience.', deliv: 'Threat model, prioritized vulnerability report, and re-test verification.' },
  'Penetration Tester': { spec: 'Adversarial Security Testing', resp: 'Probe live endpoints, permissions, and integrations for exploitable flaws.', req: 'Offensive security testing with clear executive remediation reporting.', deliv: 'Exploit proof-of-concept log and remediation sign-off certificate.' },
  'Data Engineer': { spec: 'Pipelines & Data Reliability', resp: 'Build resilient ingestion, transformation, lineage, and schema-quality pipelines.', req: 'Production SQL, warehouse modeling, and observability expertise.', deliv: 'Tested data pipelines, lineage documentation, and monitoring alerts.' },
  'Data Scientist': { spec: 'Modeling & Causal Analysis', resp: 'Translate messy data into validated statistical models and clear decisions.', req: 'Strong experimental rigor and honest uncertainty communication.', deliv: 'Validated model/analysis notebook, accuracy audit, and decision memo.' },
  'Brand Identity Director': { spec: 'Brand Strategy & Identity', resp: 'Define unmistakable visual and verbal positioning rooted in real substance.', req: 'Portfolio of enduring brand systems across digital and print.', deliv: 'Brand identity system, typography/color guide, and usage playbook.' },
  'Copywriter': { spec: 'Editorial & Messaging Craft', resp: 'Write clear, persuasive, jargon-free copy grounded in customer language.', req: 'Editorial judgment and proven conversion/brand storytelling.', deliv: 'Messaging architecture, page copy, and tone-of-voice guide.' },
  'Motion and Interaction Designer': { spec: 'Tactile Motion Craft', resp: 'Craft responsive micro-interactions, transitions, and expressive visual motion.', req: 'Prototyping fluency in CSS/WebGL motion and accessibility.', deliv: 'Interactive motion specs, easing tokens, and production prototypes.' },
  'Video Documentary Editor': { spec: 'Story & Video Production', resp: 'Shape authentic footage, pacing, sound, and narrative clarity.', req: 'Strong editorial pacing and human storytelling sensibility.', deliv: 'Master cuts, social/web edits, and caption-ready exports.' },
  'Organizational Development Consultant': { spec: 'Org Design & Change', resp: 'Diagnose structural bottlenecks, clarify ownership, and guide leadership alignment.', req: 'Proven track record guiding real organizational transitions.', deliv: 'Operating-model blueprint, role-clarity charter, and transition plan.' },
  'Strategic Decision Analyst': { spec: 'Market & Financial Strategy', resp: 'Model trade-offs, stress-test assumptions, and frame clear executive choices.', req: 'Analytical rigor, financial modeling, and candid executive writing.', deliv: 'Scenario model, competitive dossier, and board-ready recommendation memo.' },
  'Crisis Management Consultant': { spec: 'Preparedness & Response', resp: 'Build incident command protocols, stakeholder comms, and live crisis readiness.', req: 'Experience steadying organizations through high-stakes incidents.', deliv: 'Crisis playbook, decision tree, and tabletop drill evaluation.' },
  'Workforce Intelligence Analyst': { spec: 'Capability & Role Mapping', resp: 'Analyze automation exposure, skill gaps, and sustainable reskilling pathways.', req: 'Workforce analytics and human-capability modeling expertise.', deliv: 'Role exposure map, capability gap report, and upskilling roadmap.' },
  'Human Capability Researcher': { spec: 'Behavioral Measurement', resp: 'Design valid behavioral constructs, rubrics, and research studies.', req: 'Behavioral science and psychometric research experience.', deliv: 'Research protocol, behavioral rubric, and empirical findings report.' },
  'Organizational Psychologist': { spec: 'Team & Assessment Design', resp: 'Assess leadership, psychological safety, and fair selection instruments.', req: 'I-O psychology and validated behavioral assessment craft.', deliv: 'Diagnostic report, assessment design, and leadership coaching guide.' },
  'Clinical Ethics Consultant': { spec: 'Clinical & Bioethics', resp: 'Evaluate patient safety, consent quality, and ethical governance trade-offs.', req: 'Healthcare bioethics and clinical risk review background.', deliv: 'Ethical impact review, consent framework, and clinical governance brief.' },
  'Emergency Response Coordinator': { spec: 'Emergency Operations', resp: 'Coordinate triage workflows, escalation paths, and multi-team readiness.', req: 'Incident command and high-reliability healthcare/civic operations.', deliv: 'Response protocol, escalation matrix, and readiness drill report.' },
  'Patient Advocacy Specialist': { spec: 'Patient Experience & Access', resp: 'Surface real patient barriers and ensure care flows preserve dignity and clarity.', req: 'Direct patient advocacy and healthcare navigation expertise.', deliv: 'Patient journey audit, plain-language guides, and access improvements.' },
  'Learning Experience Architect': { spec: 'Pedagogy & Curriculum', resp: 'Design active practice, simulations, and measurable skill-transfer curricula.', req: 'Learning science and interactive curriculum architecture.', deliv: 'Curriculum blueprint, interactive exercises, and transfer rubric.' },
  'Hardware Prototype Architect': { spec: 'Physical Prototyping & DFM', resp: 'Translate concepts into testable physical hardware ready for manufacturing.', req: 'Mechanical/industrial engineering and supplier DFM experience.', deliv: 'Functional prototypes, CAD/BOM package, and DFM review.' },
  'Mechatronics Systems Engineer': { spec: 'Electromechanical Integration', resp: 'Integrate sensors, actuators, firmware, and physical reliability controls.', req: 'Hands-on robotics/embedded hardware integration track record.', deliv: 'Integrated test rig, calibration report, and reliability sign-off.' },
  'Supply Chain Resilience Director': { spec: 'Sourcing & Continuity', resp: 'Map supplier fragility, diversify bottlenecks, and harden logistics continuity.', req: 'Global sourcing and disruption recovery leadership.', deliv: 'Tier-2 risk map, alternate sourcing plan, and continuity playbook.' },
  'Conflict Mediator': { spec: 'Stakeholder Mediation', resp: 'Facilitate neutral dialogue and guide divided stakeholders to durable agreements.', req: 'Certified mediation and multi-party conflict resolution craft.', deliv: 'Stakeholder alignment charter and signed working agreements.' },
  'Community Development Manager': { spec: 'Community Engagement', resp: 'Co-design programs with local residents and build authentic grassroots trust.', req: 'Track record leading participatory community initiatives.', deliv: 'Community listening synthesis, partnership plan, and rollout calendar.' },
  'Social Impact Consultant': { spec: 'Impact Design & Evaluation', resp: 'Define credible outcomes, measure real community benefit, and prevent impact-washing.', req: 'Theory of change and field impact evaluation experience.', deliv: 'Impact measurement framework, baseline study, and accountability report.' },
  'Growth Experimentation Lead': { spec: 'Acquisition & Conversion', resp: 'Design ethical growth experiments, funnel tracking, and conversion lift.', req: 'Structured experimentation and analytics experience.', deliv: 'Experiment roadmap, funnel instrumentation, and validated lift report.' },
  'SEO & Search Strategist': { spec: 'Organic Discovery', resp: 'Structure technical SEO, authoritative content architecture, and intent capture.', req: 'Proven organic growth grounded in original useful content.', deliv: 'Technical SEO audit, content architecture, and 90-day growth plan.' },
  'Technology and Privacy Counsel': { spec: 'Legal & Privacy Compliance', resp: 'Navigate data protection, licensing, IP, and commercial terms cleanly.', req: 'Technology, privacy, and commercial contract legal experience.', deliv: 'Compliance checklist, tailored terms/DPA, and risk sign-off memo.' },
  'Financial Controller': { spec: 'Financial Controls & Modeling', resp: 'Establish unit economics, clean ledgers, audit readiness, and cash discipline.', req: 'GAAP/IFRS controls and strategic financial planning.', deliv: 'Financial model, control matrix, and audit-ready reporting pack.' },
  'Distributed Systems Architect': { spec: 'Scale & Architecture', resp: 'Design fault-tolerant services, API contracts, and clean migration paths.', req: 'Senior distributed architecture and high-availability experience.', deliv: 'Architecture RFC, load-resilience plan, and migration runbook.' },
  'Accessibility Engineering Specialist': { spec: 'Inclusive Web & App Craft', resp: 'Verify WCAG compliance, keyboard flows, and assistive-technology usability.', req: 'Hands-on screen-reader testing and accessible frontend engineering.', deliv: 'WCAG 2.2 audit, remediated components, and accessibility conformance report.' },
  'Design Systems Architect': { spec: 'Design Tokens & Components', resp: 'Unify typography, color, spacing, and reusable accessible UI components.', req: 'Cross-functional Figma + production component library leadership.', deliv: 'Token library, documented UI components, and governance handbook.' },
  'Service Design Lead': { spec: 'End-to-End Service Blueprinting', resp: 'Align digital interfaces, staff operations, and policies into one seamless journey.', req: 'Multi-channel service blueprinting and stakeholder facilitation.', deliv: 'Service blueprint, handoff fixes, and frontline pilot playbook.' },
};

function metaFor(title: string) {
  return (
    ROLE_META[title] ?? {
      spec: `${title} Specialist`,
      resp: `Own ${title.toLowerCase()} execution, domain judgment, and verifiable quality sign-off.`,
      req: `Demonstrated track record in ${title.toLowerCase()} work with strong independent judgment.`,
      deliv: `Completed ${title.toLowerCase()} deliverables with documented reasoning and handoff notes.`,
    }
  );
}

const CATEGORY_PACKS: CategoryPack[] = [
  {
    category: 'Software & Technology',
    defaultStages: ['discover', 'design', 'build', 'verify'],
    defaultShares: [20, 22, 42, 16],
    items: [
      ['SaaS Product Launch', 'Take a new B2B or consumer SaaS product from scoping to production launch.', 8, 12000, 'sequential', ['Product Manager', 'UI Designer', 'Software Engineer', 'QA Tester'], ['Scoped PRD & interactive prototype', 'Production web application & billing', 'QA sign-off & launch monitoring'], 'saas mvp product launch software web app'],
      ['MVP Development Sprint', 'Build and validate a focused working MVP with real users in 4–6 weeks.', 5, 7500, 'sequential', ['Product Manager', 'UI Designer', 'Software Engineer', 'QA Tester'], ['Validated core user flow', 'Deployed working MVP', 'User test & defect sign-off'], 'mvp startup prototype rapid build'],
      ['Mobile App Development', 'Design, engineer, and test a native or cross-platform iOS and Android app.', 10, 16000, 'sequential', ['Product Manager', 'UI Designer', 'Software Engineer', 'QA Tester'], ['Mobile UX & offline architecture', 'iOS & Android release builds', 'Device matrix QA & store readiness'], 'mobile ios android app react native'],
      ['Website Redesign & Migration', 'Modernize brand storytelling, speed, accessibility, and conversion on your flagship site.', 5, 6500, 'sequential', ['UX Researcher', 'UI Designer', 'Software Engineer', 'Accessibility Engineering Specialist'], ['Conversion & content audit', 'Responsive design system & pages', 'Lighthouse & WCAG 2.2 sign-off'], 'website redesign migration marketing site'],
      ['API Integration & Partner Ecosystem', 'Design, build, and document reliable third-party or public partner API integrations.', 6, 9000, 'parallel', ['Distributed Systems Architect', 'Software Engineer', 'Cybersecurity Analyst', 'QA Tester'], ['Versioned OpenAPI contract', 'Resilient integration & webhooks', 'Security & contract test suite'], 'api integration webhook developer platform'],
      ['Cybersecurity Audit & Hardening', 'Threat-model, penetration-test, and remediate critical application and cloud risks.', 4, 8500, 'parallel', ['Cybersecurity Analyst', 'Penetration Tester', 'Software Engineer', 'AI Governance Officer'], ['Architecture threat model', 'Pen-test findings & exploit proofs', 'Verified remediation & security report'], 'security audit pentest soc2 hardening'],
      ['Data Platform & Warehouse Build', 'Unify scattered product, billing, and operational data into one trustworthy warehouse.', 8, 14000, 'sequential', ['Data Engineer', 'Distributed Systems Architect', 'Data Scientist', 'QA Tester'], ['Data lineage & schema design', 'Automated ETL/ELT pipelines', 'Executive metrics & data quality checks'], 'data platform warehouse etl analytics'],
      ['Legacy System Modernization', 'Incrementally replace fragile legacy workflows without interrupting live customers.', 12, 22000, 'sequential', ['Distributed Systems Architect', 'Software Engineer', 'QA Tester', 'Product Manager'], ['Dependency map & strangler plan', 'Parallel modernized services', 'Parity verification & cutover runbook'], 'legacy modernization migration refactor'],
      ['WCAG Accessibility Overhaul', 'Audit and remediate web and mobile products for real assistive-technology usability.', 4, 5500, 'parallel', ['Accessibility Engineering Specialist', 'UX Researcher', 'UI Designer', 'Software Engineer'], ['Screen-reader & keyboard audit', 'Remediated UI components', 'VPAT & accessibility conformance sign-off'], 'accessibility wcag a11y inclusive'],
      ['Payments & Subscription Billing Overhaul', 'Implement multi-currency checkout, invoicing, refunds, and clean financial ledgers.', 6, 11000, 'sequential', ['Product Manager', 'Software Engineer', 'Financial Controller', 'QA Tester'], ['Billing & tax edge-case spec', 'Idempotent payment & ledger engine', 'Reconciliation & failure-mode sign-off'], 'payments stripe billing subscriptions fintech'],
      ['Multi-Tenant Enterprise Readiness', 'Add SSO/SAML, RBAC permissions, audit logs, and tenant isolation for enterprise sales.', 7, 13500, 'sequential', ['Distributed Systems Architect', 'Software Engineer', 'Cybersecurity Analyst', 'QA Tester'], ['Tenant isolation & RBAC spec', 'SSO, audit logs & admin controls', 'Enterprise security verification pack'], 'enterprise sso saml rbac multi-tenant'],
      ['Real-Time Collaboration Engine', 'Add multiplayer cursors, live sync, conflict resolution, and offline support.', 8, 15000, 'sequential', ['Distributed Systems Architect', 'Software Engineer', 'UI Designer', 'QA Tester'], ['Sync & CRDT protocol spec', 'Low-latency live collaboration', 'Packet-loss & concurrency test report'], 'realtime multiplayer websocket collaboration'],
      ['Search & Discovery Relevance Upgrade', 'Replace weak keyword search with fast hybrid semantic/lexical search and ranking.', 5, 9500, 'sequential', ['Data Scientist', 'Software Engineer', 'UX Researcher', 'QA Tester'], ['Query-failure & relevance audit', 'Hybrid search & autocomplete engine', 'Human relevance benchmark report'], 'search relevance autocomplete ranking'],
      ['Developer Documentation Portal', 'Build clear conceptual guides, interactive API references, and onboarding tutorials.', 4, 5200, 'parallel', ['Product Manager', 'Copywriter', 'Software Engineer', 'UI Designer'], ['Docs information architecture', 'Interactive API guides & quickstarts', 'Developer onboarding usability review'], 'documentation docs developer portal'],
      ['Cloud Reliability & Cost Optimization', 'Eliminate recurring outages, sharpen observability, and cut wasted cloud spend.', 5, 9000, 'parallel', ['Distributed Systems Architect', 'Software Engineer', 'Financial Controller', 'Cybersecurity Analyst'], ['SLO & bottleneck audit', 'Observability & autoscaling fixes', 'Verified uptime & cloud savings report'], 'cloud reliability sre finops aws'],
      ['Customer Portal & Self-Service Hub', 'Give clients one clean workspace for requests, deliverables, billing, and status.', 6, 10500, 'sequential', ['UX Researcher', 'UI Designer', 'Software Engineer', 'QA Tester'], ['Client workflow blueprint', 'Self-service portal & notifications', 'End-to-end client QA verification'], 'client portal self-service dashboard'],
      ['Internal Operations Tooling Suite', 'Replace brittle spreadsheets with a fast, role-based internal operations app.', 6, 9200, 'sequential', ['Service Design Lead', 'UI Designer', 'Software Engineer', 'QA Tester'], ['Frontline workflow mapping', 'Custom ops tool & permissions', 'Operator training & sign-off'], 'internal tools ops workflow automation'],
      ['Marketplace & Two-Sided Platform Build', 'Build supply/demand discovery, trust verification, messaging, and escrow payouts.', 12, 24000, 'sequential', ['Product Manager', 'UI Designer', 'Software Engineer', 'Cybersecurity Analyst'], ['Trust & liquidity blueprint', 'Marketplace core & payout engine', 'Fraud, dispute & QA verification'], 'marketplace two-sided platform escrow'],
      ['Zero-Downtime Database Migration', 'Plan, rehearse, and execute a safe live database migration with instant rollback.', 4, 8000, 'sequential', ['Distributed Systems Architect', 'Software Engineer', 'QA Tester', 'Cybersecurity Analyst'], ['Dual-write & rollback strategy', 'Automated migration scripts', 'Data integrity & cutover verification'], 'database postgres migration zero-downtime'],
      ['Open-Source SDK & Plugin Architecture', 'Create a secure, extensible plugin model and clean developer SDK.', 6, 10000, 'sequential', ['Distributed Systems Architect', 'Software Engineer', 'Copywriter', 'QA Tester'], ['Extension sandbox spec', 'Published SDK & sample plugins', 'Security & DX validation'], 'sdk plugin extensibility open source'],
    ],
  },
  {
    category: 'AI & Data Intelligence',
    defaultStages: ['discover', 'design', 'build', 'verify'],
    defaultShares: [22, 22, 34, 22],
    items: [
      ['AI Assistant & Copilot Development', 'Build a grounded, human-controlled AI assistant with clear citations and override paths.', 7, 14000, 'sequential', ['Human AI Interaction Designer', 'Software Engineer', 'AI Evaluation Specialist', 'AI Governance Officer'], ['Human-in-the-loop interaction design', 'Grounded assistant & retrieval build', 'Eval benchmark & safety sign-off'], 'ai assistant copilot llm rag'],
      ['AI Output Evaluation & Red-Teaming', 'Stress-test an existing AI feature for hallucinations, bias, prompt injection, and failure modes.', 4, 7800, 'parallel', ['AI Evaluation Specialist', 'Penetration Tester', 'AI Governance Officer', 'UX Researcher'], ['Domain evaluation rubric & dataset', 'Adversarial red-team findings', 'Remediation & launch gate report'], 'ai eval red team safety testing'],
      ['Enterprise AI Governance Framework', 'Establish safe AI usage policies, human sign-off gates, vendor review, and EU AI Act readiness.', 6, 11500, 'parallel', ['AI Governance Officer', 'Technology and Privacy Counsel', 'Cybersecurity Analyst', 'Organizational Development Consultant'], ['AI risk inventory & tiering', 'Policy, audit & sign-off playbook', 'Executive & legal governance approval'], 'ai governance eu ai act compliance policy'],
      ['Human-in-the-Loop Workflow Redesign', 'Redesign an automated workflow so people keep meaningful oversight without alert fatigue.', 5, 8500, 'sequential', ['Human AI Interaction Designer', 'Service Design Lead', 'AI Evaluation Specialist', 'Software Engineer'], ['Escalation & override thresholds', 'Reviewed operator console', 'Accuracy & fatigue validation'], 'human in the loop oversight workflow'],
      ['RAG Knowledge Base & Retrieval Audit', 'Build or fix enterprise document retrieval so answers cite authoritative primary sources.', 5, 9500, 'sequential', ['Data Engineer', 'Software Engineer', 'AI Evaluation Specialist', 'UX Researcher'], ['Document hygiene & chunking plan', 'Hybrid retrieval with source citations', 'Citation faithfulness evaluation'], 'rag knowledge base retrieval search'],
      ['Predictive Churn & Retention Modeling', 'Build an explainable customer-health model tied to real human retention actions.', 6, 10500, 'sequential', ['Data Scientist', 'Data Engineer', 'Product Manager', 'UX Researcher'], ['Causal churn drivers study', 'Explainable scoring pipeline', 'Actionable retention playbook'], 'churn prediction retention data science'],
      ['Synthetic Data & Privacy-Safe Pipeline', 'Create privacy-preserving test and analytics datasets without leaking sensitive PII.', 5, 9800, 'sequential', ['Data Scientist', 'Data Engineer', 'Technology and Privacy Counsel', 'Cybersecurity Analyst'], ['Privacy risk & utility spec', 'Synthetic data generation pipeline', 'Re-identification & fidelity audit'], 'synthetic data privacy anonymization'],
      ['Computer Vision Quality Inspection', 'Deploy visual defect detection with clear human escalation on factory or field imagery.', 8, 15500, 'sequential', ['Data Scientist', 'Software Engineer', 'Mechatronics Systems Engineer', 'AI Evaluation Specialist'], ['Labeled edge-case image set', 'Inference & operator alert app', 'False-negative safety verification'], 'computer vision defect inspection quality'],
      ['Voice & Conversational AI Experience', 'Design and test natural voice support flows with empathetic human handoffs.', 6, 11000, 'sequential', ['Human AI Interaction Designer', 'Copywriter', 'Software Engineer', 'AI Evaluation Specialist'], ['Conversation script & repair flows', 'Voice integration & live escalation', 'Accent & stress-test evaluation'], 'voice ai conversational support'],
      ['Algorithmic Bias & Fairness Audit', 'Independently audit hiring, lending, or clinical scoring algorithms for disparate impact.', 5, 9200, 'parallel', ['AI Evaluation Specialist', 'Data Scientist', 'Technology and Privacy Counsel', 'Human Capability Researcher'], ['Subgroup fairness statistical audit', 'Causal & legal risk review', 'Bias mitigation & monitoring plan'], 'algorithmic bias fairness audit'],
      ['Forecasting & Demand Intelligence Engine', 'Upgrade spreadsheet forecasting with probabilistic models and human override controls.', 6, 11000, 'sequential', ['Data Scientist', 'Data Engineer', 'Strategic Decision Analyst', 'UI Designer'], ['Historical accuracy baseline', 'Probabilistic forecast & UI', 'Planner override & adoption guide'], 'forecasting demand planning analytics'],
      ['Executive Intelligence Dashboard Suite', 'Design honest, decision-ready executive dashboards with verified metric definitions.', 4, 6800, 'sequential', ['Data Engineer', 'Strategic Decision Analyst', 'UI Designer', 'QA Tester'], ['Single-source metric dictionary', 'Interactive executive views', 'Metric reconciliation sign-off'], 'bi dashboard executive metrics'],
      ['Agentic Workflow Safety Architecture', 'Add least-privilege permissions, approval queues, and rollback controls to AI agents.', 5, 10500, 'sequential', ['Distributed Systems Architect', 'AI Evaluation Specialist', 'Penetration Tester', 'AI Governance Officer'], ['Tool-permission boundary map', 'Human-approval & rollback controls', 'Adversarial agent safety sign-off'], 'ai agents safety guardrails'],
      ['Multilingual Localization & Quality QA', 'Combine neural translation with native human cultural review for global launches.', 4, 5800, 'parallel', ['UX Researcher', 'Copywriter', 'AI Evaluation Specialist', 'QA Tester'], ['Glossary & cultural style guide', 'Reviewed localized assets', 'In-context linguistic QA sign-off'], 'localization translation multilingual'],
      ['Customer Feedback & Signal Intelligence', 'Turn thousands of support tickets, calls, and reviews into structured product insights.', 4, 6500, 'sequential', ['UX Researcher', 'Data Scientist', 'Product Manager', 'Data Engineer'], ['Taxonomy of customer pain signals', 'Automated theme + human audit feed', 'Quarterly roadmap insights brief'], 'voice of customer feedback analytics'],
      ['Document Verification & Provenance Flow', 'Build automated + human checks to verify credentials, invoices, or authentic media.', 6, 10200, 'sequential', ['AI Evaluation Specialist', 'Software Engineer', 'Cybersecurity Analyst', 'UX Researcher'], ['Forgery & provenance threat model', 'Verification pipeline & review queue', 'Accuracy & false-reject audit'], 'provenance verification fraud detection'],
    ],
  },
  {
    category: 'Design & Creative',
    defaultStages: ['discover', 'design', 'build', 'verify'],
    defaultShares: [22, 36, 26, 16],
    items: [
      ['Brand Identity & Visual System', 'Create a distinctive logo, typography, color guide, voice, and real-world templates.', 6, 9500, 'sequential', ['UX Researcher', 'Brand Identity Director', 'Copywriter', 'UI Designer'], ['Brand positioning & audience insight', 'Logo, type & color system', 'Brand guidelines & launch kit'], 'brand identity logo typography visual'],
      ['UX Research & Discovery Study', 'Run moderated interviews, usability testing, and field observation to de-risk a roadmap.', 4, 6200, 'sequential', ['UX Researcher', 'Human Capability Researcher', 'Product Manager', 'UI Designer'], ['Research plan & participant guide', 'Evidence synthesis & video clips', 'Prioritized UX opportunity roadmap'], 'ux research discovery usability interviews'],
      ['End-to-End Product Design Sprint', 'Reimagine a complex web or mobile product workflow from wireframes to developer-ready UI.', 6, 10500, 'sequential', ['UX Researcher', 'UI Designer', 'Design Systems Architect', 'Motion and Interaction Designer'], ['User flow & friction diagnosis', 'High-fidelity interactive prototypes', 'Component specs & usability proof'], 'product design ui ux prototype'],
      ['Design System Creation', 'Build a cohesive multi-brand token system, Figma library, and accessible coded components.', 7, 13000, 'sequential', ['Design Systems Architect', 'UI Designer', 'Accessibility Engineering Specialist', 'Software Engineer'], ['UI audit & token architecture', 'Figma + coded component library', 'WCAG verification & adoption docs'], 'design system tokens figma components'],
      ['Marketing Website & Storytelling', 'Craft a high-clarity editorial marketing site with sharp positioning and crisp motion.', 5, 8200, 'sequential', ['Copywriter', 'Brand Identity Director', 'Motion and Interaction Designer', 'Software Engineer'], ['Positioning & narrative wireframe', 'Visual & motion design system', 'Fast, accessible live marketing site'], 'marketing website landing page editorial'],
      ['Brand & Product Video Production', 'Produce an authentic documentary-style launch film or product story.', 5, 9000, 'sequential', ['Brand Identity Director', 'Copywriter', 'Video Documentary Editor', 'Motion and Interaction Designer'], ['Story treatment & interview script', 'Edited master film & cutdowns', 'Captioned multi-channel deliverables'], 'video production film launch story'],
      ['E-Commerce Experience Redesign', 'Eliminate checkout friction, elevate product craft, and lift honest buyer conversion.', 6, 10800, 'sequential', ['UX Researcher', 'UI Designer', 'Copywriter', 'Software Engineer'], ['Checkout & merchandising audit', 'Redesigned storefront & PDP flows', 'Live build & conversion tracking'], 'ecommerce storefront checkout ux'],
      ['Interactive Data Visualization & Report', 'Turn flagship research into an interactive web report and explorable visual narrative.', 5, 8800, 'sequential', ['Human Capability Researcher', 'UI Designer', 'Motion and Interaction Designer', 'Software Engineer'], ['Data story & verified charts', 'Interactive visual layouts', 'Published web report & shareable assets'], 'data visualization infographic annual report'],
      ['Onboarding & Activation Redesign', 'Transform a confusing first-run flow into a clear, high-confidence activation journey.', 4, 6500, 'sequential', ['UX Researcher', 'UI Designer', 'Copywriter', 'Growth Experimentation Lead'], ['Drop-off & confusion diagnosis', 'Streamlined onboarding prototype', 'A/B test plan & live rollout'], 'onboarding activation retention ux'],
      ['Service Blueprint & Customer Journey', 'Align digital flows, support teams, and physical touchpoints into one coherent service.', 5, 8400, 'parallel', ['Service Design Lead', 'UX Researcher', 'Copywriter', 'Organizational Development Consultant'], ['Current-state friction map', 'Future-state service blueprint', 'Frontline pilot & handoff guide'], 'service design customer journey blueprint'],
      ['Tactile Motion & Micro-Interaction Polish', 'Elevate product feel with purposeful physics, spatial transitions, and reduced-motion care.', 4, 6400, 'sequential', ['Motion and Interaction Designer', 'UI Designer', 'Software Engineer', 'Accessibility Engineering Specialist'], ['Interaction choreography map', 'Production CSS/JS motion system', 'Performance & reduced-motion audit'], 'motion design microinteractions animation'],
      ['Packaging & Physical Unboxing Experience', 'Design sustainable, memorable physical packaging from structural dielines to print specs.', 6, 8500, 'sequential', ['Brand Identity Director', 'Hardware Prototype Architect', 'Copywriter', 'QA Tester'], ['Structural & sustainability brief', 'Physical mockups & print art', 'Drop-test & vendor press sign-off'], 'packaging unboxing print physical design'],
      ['Design Critique & Craft Audit', 'Bring senior outside eyes to diagnose visual clutter, hierarchy gaps, and UX debt.', 2, 3600, 'parallel', ['Brand Identity Director', 'UI Designer', 'UX Researcher', 'Accessibility Engineering Specialist'], ['Heuristic & visual craft audit', 'Annotated quick-win redesigns', '90-day quality elevation roadmap'], 'design audit heuristic critique'],
      ['Event & Exhibition Spatial Identity', 'Create signage, stage visuals, booth flow, and printed collateral for a major summit.', 6, 9800, 'parallel', ['Brand Identity Director', 'Service Design Lead', 'Copywriter', 'Motion and Interaction Designer'], ['Spatial flow & wayfinding plan', 'Stage graphics & booth assets', 'Print-ready & onsite setup kit'], 'event exhibition spatial conference design'],
      ['Editorial Publication & Book Design', 'Design a research monograph, annual report, or printed/digital flagship publication.', 5, 7200, 'sequential', ['Brand Identity Director', 'Copywriter', 'UI Designer', 'QA Tester'], ['Editorial grid & pacing system', 'Typeset layout & illustrations', 'Print-ready PDF & accessible web edition'], 'editorial publication book typography'],
      ['Audio Identity & Product Soundscape', 'Craft subtle, humane sonic feedback and brand audio cues without visual fatigue.', 4, 5400, 'sequential', ['Motion and Interaction Designer', 'Brand Identity Director', 'UX Researcher', 'Software Engineer'], ['Sonic mood & usability brief', 'Mastered UI & brand audio stems', 'Integration & user comfort test'], 'sound design audio branding ux'],
    ],
  },
  {
    category: 'Business & Consulting',
    defaultStages: ['discover', 'design', 'build', 'verify'],
    defaultShares: [28, 28, 26, 18],
    items: [
      ['Market Research & Entry Assessment', 'Validate customer demand, competitive dynamics, and realistic entry economics.', 5, 8500, 'parallel', ['Strategic Decision Analyst', 'UX Researcher', 'Financial Controller', 'Copywriter'], ['Buyer interview synthesis', 'Competitive & pricing landscape', 'Go / no-go market entry memo'], 'market research validation entry strategy'],
      ['Business Strategy & 3-Year Plan', 'Clarify strategic positioning, capital allocation, and concrete quarterly priorities.', 6, 12500, 'sequential', ['Strategic Decision Analyst', 'Organizational Development Consultant', 'Financial Controller', 'Product Manager'], ['Strategic diagnosis & trade-offs', '3-year financial & operating model', 'Board-ready strategy & OKR charter'], 'business strategy planning okr'],
      ['Digital Transformation Roadmap', 'Modernize core workflows around real human strengths instead of buying shelfware.', 8, 16000, 'sequential', ['Organizational Development Consultant', 'Service Design Lead', 'Distributed Systems Architect', 'Workforce Intelligence Analyst'], ['Current workflow & friction map', 'Phased technology + capability plan', 'Change-readiness & pilot charter'], 'digital transformation modernization'],
      ['Operational Improvement & Bottleneck Audit', 'Diagnose slow handoffs, rework, and hidden operational drag across teams.', 5, 9200, 'sequential', ['Organizational Development Consultant', 'Service Design Lead', 'Data Scientist', 'Financial Controller'], ['Cycle-time & bottleneck analysis', 'Streamlined operating cadence', '30/60/90-day implementation tracker'], 'operations improvement lean efficiency'],
      ['Financial Analysis & Unit Economics Review', 'Untangle margin leakage, pricing power, cash runway, and investor-grade reporting.', 4, 7800, 'parallel', ['Financial Controller', 'Strategic Decision Analyst', 'Data Engineer', 'Technology and Privacy Counsel'], ['Cohort & margin diagnostic', 'Interactive 24-month cash model', 'Board & investor financial pack'], 'financial analysis unit economics pricing'],
      ['Organizational Restructuring & Role Clarity', 'Redesign team boundaries, decision rights, and reporting lines cleanly and humanely.', 6, 13000, 'sequential', ['Organizational Development Consultant', 'Organizational Psychologist', 'Workforce Intelligence Analyst', 'Technology and Privacy Counsel'], ['Decision-rights & overlap audit', 'Future org blueprint & role charters', 'Transition & communication playbook'], 'org design restructuring role clarity'],
      ['Pricing & Packaging Overhaul', 'Research buyer willingness-to-pay and design clear, fair tiers that lift revenue.', 5, 9000, 'sequential', ['Strategic Decision Analyst', 'UX Researcher', 'Financial Controller', 'Copywriter'], ['Buyer value-perception interviews', 'New tier & margin model', 'Customer rollout & pricing page copy'], 'pricing packaging monetization'],
      ['Crisis Preparedness & Tabletop Drill', 'Build practical cyber, PR, and operational crisis playbooks tested in a live drill.', 4, 8600, 'sequential', ['Crisis Management Consultant', 'Cybersecurity Analyst', 'Technology and Privacy Counsel', 'Copywriter'], ['Risk & escalation command chart', 'Stakeholder comms templates', 'Live tabletop drill & gap debrief'], 'crisis management preparedness drill'],
      ['Post-Merger Team & Culture Integration', 'Align systems, customers, and leadership cultures cleanly after an acquisition.', 10, 19000, 'parallel', ['Organizational Development Consultant', 'Organizational Psychologist', 'Distributed Systems Architect', 'Financial Controller'], ['Cultural & system overlap audit', '100-day integration command plan', 'Retention & synergy verification'], 'post merger integration m&a'],
      ['Vendor & Procurement Selection Sprint', 'Run a rigorous, bias-free RFP evaluation for critical software or service partners.', 4, 6400, 'sequential', ['Strategic Decision Analyst', 'Distributed Systems Architect', 'Cybersecurity Analyst', 'Technology and Privacy Counsel'], ['Weighted evaluation rubric', 'Shortlist proof-of-concept audit', 'Negotiated terms & vendor decision'], 'vendor selection rfp procurement'],
      ['Investor Fundraising & Diligence Readiness', 'Sharpen your narrative, data room, financial model, and technical diligence answers.', 5, 9500, 'parallel', ['Strategic Decision Analyst', 'Financial Controller', 'Copywriter', 'Distributed Systems Architect'], ['Investor story & pitch narrative', 'Audited financial & KPI data room', 'Mock Q&A & diligence readiness'], 'fundraising pitch deck diligence'],
      ['Customer Churn & Renewal Turnaround', 'Diagnose why key accounts leave and redesign onboarding, support, and executive value.', 6, 10200, 'sequential', ['UX Researcher', 'Service Design Lead', 'Data Scientist', 'Organizational Development Consultant'], ['Win-loss & churn interview truth', 'Redesigned customer success motion', 'Renewal health & playbooks'], 'churn turnaround customer success'],
      ['Board Governance & Advisory Setup', 'Establish crisp board reporting rhythms, risk committees, and fiduciary charters.', 4, 7200, 'sequential', ['Strategic Decision Analyst', 'Technology and Privacy Counsel', 'Financial Controller', 'Organizational Development Consultant'], ['Governance & reporting charter', 'Board KPI packet template', 'Risk & compliance oversight cadence'], 'board governance advisory'],
      ['International Expansion Playbook', 'Evaluate target regions, local regulations, partners, and cultural localization needs.', 6, 11800, 'parallel', ['Strategic Decision Analyst', 'Technology and Privacy Counsel', 'UX Researcher', 'Growth Experimentation Lead'], ['Country regulatory & market dossier', 'Localization & channel blueprint', 'First-market launch budget & plan'], 'international expansion global entry'],
      ['Business Continuity & Supply Risk Audit', 'Stress-test key-person, vendor, and infrastructure single points of failure.', 4, 7600, 'parallel', ['Crisis Management Consultant', 'Supply Chain Resilience Director', 'Cybersecurity Analyst', 'Financial Controller'], ['Single-point-of-failure map', 'Fallback & continuity playbooks', 'Executive resilience scorecard'], 'business continuity risk audit'],
      ['Workforce Reskilling & AI Readiness Plan', 'Identify exposed roles across your company and build practical internal transition paths.', 6, 11200, 'sequential', ['Workforce Intelligence Analyst', 'Human Capability Researcher', 'Learning Experience Architect', 'Organizational Development Consultant'], ['Role exposure & capability baseline', 'Internal mobility & reskilling map', 'Manager rollout & measurement plan'], 'reskilling workforce ai readiness'],
    ],
  },
  {
    category: 'Marketing & Growth',
    defaultStages: ['discover', 'design', 'build', 'verify'],
    defaultShares: [22, 28, 32, 18],
    items: [
      ['Product Launch Campaign', 'Coordinate positioning, landing pages, launch creative, press, and community rollout.', 5, 8800, 'parallel', ['Product Manager', 'Copywriter', 'Brand Identity Director', 'Growth Experimentation Lead'], ['Launch narrative & audience map', 'Campaign assets & launch site', 'Channel rollout & attribution report'], 'product launch go to market campaign'],
      ['Organic SEO & Content Authority Strategy', 'Build research-backed content architecture that earns durable search and AI-citation trust.', 6, 7600, 'sequential', ['SEO & Search Strategist', 'Copywriter', 'UX Researcher', 'Software Engineer'], ['Technical & search-intent audit', 'Editorial pillar architecture', 'Published flagship hubs & tracking'], 'seo content strategy organic growth'],
      ['Social & Community Narrative Campaign', 'Create thoughtful, human-led storytelling across social and creator channels.', 4, 5800, 'parallel', ['Brand Identity Director', 'Copywriter', 'Video Documentary Editor', 'Community Development Manager'], ['Channel voice & editorial calendar', 'Original video & visual stories', 'Community engagement synthesis'], 'social media campaign storytelling'],
      ['Content Marketing & Research Engine', 'Turn internal expertise into recurring original studies, essays, and customer guides.', 6, 8400, 'sequential', ['Human Capability Researcher', 'Copywriter', 'Brand Identity Director', 'SEO & Search Strategist'], ['Editorial thesis & topic pipeline', 'Flagship report + 6 companion pieces', 'Distribution & lead-quality tracking'], 'content marketing thought leadership'],
      ['Growth Experimentation Sprint', 'Run disciplined acquisition, activation, and referral experiments over 6 weeks.', 6, 9000, 'parallel', ['Growth Experimentation Lead', 'Data Scientist', 'UI Designer', 'Software Engineer'], ['Prioritized hypothesis backlog', 'Shipped experiments & telemetry', 'Verified lift & next-quarter winners'], 'growth experiments cro funnel'],
      ['Customer Acquisition Funnel Overhaul', 'Audit paid, organic, and sales handoffs to lower CAC without degrading buyer trust.', 5, 8200, 'sequential', ['Growth Experimentation Lead', 'Copywriter', 'UX Researcher', 'Data Scientist'], ['Full-funnel drop-off audit', 'Redesigned landing & demo flows', 'Attribution & CAC improvement brief'], 'customer acquisition funnel cac'],
      ['B2B Account-Based Outreach Program', 'Build deeply researched, consultative outreach for 50 high-value target accounts.', 5, 7500, 'parallel', ['Strategic Decision Analyst', 'Copywriter', 'Brand Identity Director', 'Growth Experimentation Lead'], ['Target account intelligence dossiers', 'Bespoke executive briefing assets', 'Pipeline & response quality report'], 'abm b2b enterprise outreach'],
      ['Lifecycle Email & Retention Program', 'Craft helpful onboarding, milestone, and re-engagement messaging people value.', 4, 5400, 'sequential', ['Copywriter', 'UI Designer', 'Growth Experimentation Lead', 'Data Scientist'], ['Lifecycle trigger & segment map', 'Responsive email & in-app flows', 'Retention & deliverability report'], 'email lifecycle retention crm'],
      ['Customer Case Studies & Proof Library', 'Interview top customers and produce verifiable before/after impact stories.', 4, 5200, 'sequential', ['UX Researcher', 'Copywriter', 'Video Documentary Editor', 'Brand Identity Director'], ['Customer interview transcripts', '6 written + video proof stories', 'Sales-ready proof library'], 'case studies testimonials customer proof'],
      ['Community & Event Launch Playbook', 'Design and launch a recurring practitioner community, salon series, or annual forum.', 6, 8600, 'parallel', ['Community Development Manager', 'Brand Identity Director', 'Copywriter', 'Service Design Lead'], ['Community charter & member value', 'Launch event & digital home', '30-day engagement & retention guide'], 'community events user group'],
      ['Category Positioning & Messaging Reset', 'Clarify what makes your product genuinely different in a crowded AI-saturated market.', 4, 7200, 'sequential', ['UX Researcher', 'Strategic Decision Analyst', 'Copywriter', 'Brand Identity Director'], ['Buyer & win-loss perception audit', 'New positioning & messaging house', 'Homepage & pitch-deck rewrite'], 'positioning messaging differentiation'],
      ['Partner & Affiliate Channel Launch', 'Structure fair incentives, enablement kits, and co-marketing for strategic partners.', 5, 7400, 'parallel', ['Strategic Decision Analyst', 'Copywriter', 'Growth Experimentation Lead', 'Technology and Privacy Counsel'], ['Partner tier & commission model', 'Enablement portal & co-sell kit', 'Pilot partner onboarding report'], 'partnerships channel affiliate'],
      ['Public Relations & Thought-Leadership Launch', 'Prepare data-backed press angles, spokesperson prep, and media outreach.', 4, 6800, 'parallel', ['Copywriter', 'Human Capability Researcher', 'Crisis Management Consultant', 'Brand Identity Director'], ['Press-worthy original research hook', 'Media kit & spokesperson briefing', 'Outreach tracker & coverage report'], 'pr media relations press launch'],
      ['Conversion Rate & Landing Page Lab', 'Test clarity, trust signals, and interactive demos across top traffic pages.', 4, 6200, 'sequential', ['UX Researcher', 'Copywriter', 'UI Designer', 'Growth Experimentation Lead'], ['Heatmap & user-confusion audit', 'Redesigned high-intent templates', 'Statistically valid lift summary'], 'cro conversion landing page optimization'],
    ],
  },
  {
    category: 'Research & Human Capabilities',
    defaultStages: ['discover', 'design', 'build', 'verify'],
    defaultShares: [28, 28, 24, 20],
    items: [
      ['Human Capability Assessment Program', 'Design validated situational judgment tests and behavioral rubrics for key roles.', 6, 11500, 'sequential', ['Human Capability Researcher', 'Organizational Psychologist', 'UX Researcher', 'Data Scientist'], ['Capability construct & indicator spec', 'Interactive behavioral test suite', 'Pilot reliability & fairness report'], 'human capability assessment psychometrics'],
      ['Behavioral Research & Field Study', 'Investigate real human decision-making and habits through controlled experiments.', 6, 10800, 'sequential', ['Human Capability Researcher', 'UX Researcher', 'Data Scientist', 'Technology and Privacy Counsel'], ['Ethics-approved study protocol', 'Field experiment & behavioral data', 'Empirical findings & action memo'], 'behavioral research experiment field study'],
      ['Workforce Capability & Exposure Analysis', 'Map every role in an organization against AI exposure and critical human capabilities.', 5, 9600, 'sequential', ['Workforce Intelligence Analyst', 'Human Capability Researcher', 'Organizational Development Consultant', 'Data Scientist'], ['Role-to-capability inventory', 'AI exposure & resilience heatmaps', 'Executive hiring & reskilling plan'], 'workforce analysis capability mapping'],
      ['User & Ethnographic Immersion Study', 'Shadow real practitioners in their actual environments to expose tacit needs.', 5, 8400, 'sequential', ['UX Researcher', 'Human Capability Researcher', 'Service Design Lead', 'Video Documentary Editor'], ['Field observation & interview plan', 'Annotated ethnographic artifact book', 'Product & service opportunity brief'], 'ethnography user research field observation'],
      ['Market & Problem Validation Study', 'Rigorously test whether a proposed product solves a painful, funded human problem.', 4, 6400, 'parallel', ['UX Researcher', 'Strategic Decision Analyst', 'Product Manager', 'Human Capability Researcher'], ['Hypothesis & falsification plan', '20+ target buyer interviews', 'Evidence-backed build/pivot verdict'], 'market validation problem discovery'],
      ['Assessment Center Design & Calibration', 'Build realistic multi-exercise simulations for leadership or specialist hiring.', 6, 12200, 'sequential', ['Organizational Psychologist', 'Human Capability Researcher', 'Learning Experience Architect', 'Technology and Privacy Counsel'], ['Simulation scenarios & scoring anchor', 'Assessor calibration workshop', 'Fairness & inter-rater reliability report'], 'assessment center hiring simulation'],
      ['Psychological Safety & Team Trust Study', 'Measure team candor, conflict norms, and burnout drivers with honest action plans.', 4, 7400, 'sequential', ['Organizational Psychologist', 'Conflict Mediator', 'Human Capability Researcher', 'Organizational Development Consultant'], ['Confidential diagnostic & interviews', 'Team trust & friction synthesis', 'Facilitated team-norms workshop'], 'psychological safety team trust culture'],
      ['Human-AI Collaboration Productivity Study', 'Measure how AI tools truly affect quality, speed, errors, and worker judgment.', 6, 11000, 'sequential', ['Human Capability Researcher', 'AI Evaluation Specialist', 'Data Scientist', 'Workforce Intelligence Analyst'], ['Controlled A/B work-sample design', 'Quality & judgment error analysis', 'Evidence-based AI deployment guide'], 'human ai collaboration productivity study'],
      ['Public Opinion & Deliberative Research', 'Run structured, non-leading citizen or customer deliberation on complex trade-offs.', 5, 9200, 'sequential', ['Human Capability Researcher', 'Conflict Mediator', 'Data Scientist', 'Community Development Manager'], ['Balanced briefing & sampling plan', 'Moderated deliberative sessions', 'Public mandate & nuance report'], 'deliberative research public opinion'],
      ['Hiring Rubric & Structured Interview Overhaul', 'Replace gut-feel interviews with evidence-based capability rubrics and work samples.', 4, 7000, 'sequential', ['Organizational Psychologist', 'Human Capability Researcher', 'Organizational Development Consultant', 'Technology and Privacy Counsel'], ['Role capability scorecard', 'Structured question & rubric bank', 'Interviewer calibration guide'], 'hiring rubric structured interviews'],
      ['Longitudinal Skill Development Tracking', 'Design pre/post behavioral measurement to prove training produces real growth.', 5, 8800, 'sequential', ['Human Capability Researcher', 'Learning Experience Architect', 'Data Scientist', 'Organizational Psychologist'], ['Baseline behavioral assessment', 'Repeated-practice progress model', '90-day skill transfer evidence report'], 'skill tracking longitudinal development'],
      ['Algorithmic Accountability Field Investigation', 'Test how automated systems impact real users across demographics and edge cases.', 6, 10500, 'parallel', ['AI Evaluation Specialist', 'Human Capability Researcher', 'Data Scientist', 'Technology and Privacy Counsel'], ['Independent audit test scenarios', 'Empirical impact findings', 'Public/executive remediation brief'], 'algorithmic accountability investigation'],
    ],
  },
  {
    category: 'Healthcare & Life Sciences',
    defaultStages: ['discover', 'design', 'build', 'verify'],
    defaultShares: [24, 24, 30, 22],
    items: [
      ['Telehealth Product Launch', 'Design, build, and clinically validate a safe virtual care experience with clear escalation.', 10, 20000, 'sequential', ['Clinical Ethics Consultant', 'UI Designer', 'Software Engineer', 'Patient Advocacy Specialist'], ['Clinical triage & safety protocol', 'HIPAA-ready virtual care app', 'Patient usability & safety sign-off'], 'telehealth telemedicine healthcare app'],
      ['Healthcare Operations & Flow Improvement', 'Reduce patient wait times, handoff errors, and nurse administrative burden.', 7, 14500, 'sequential', ['Service Design Lead', 'Emergency Response Coordinator', 'Data Scientist', 'Organizational Development Consultant'], ['Ward shadowing & bottleneck map', 'Redesigned intake & discharge flow', 'Measured wait-time & safety pilot'], 'healthcare operations hospital workflow'],
      ['Patient Experience & Access Research', 'Uncover emotional, literacy, and logistical barriers preventing patients from finishing care.', 5, 8800, 'sequential', ['Patient Advocacy Specialist', 'UX Researcher', 'Clinical Ethics Consultant', 'Copywriter'], ['Patient & caregiver interviews', 'Barrier & dignity audit', 'Plain-language care improvements'], 'patient experience healthcare ux research'],
      ['Clinical AI Safety & Ethics Review', 'Audit diagnostic or triage AI tools for subgroup safety, clinician override, and consent.', 6, 13500, 'parallel', ['Clinical Ethics Consultant', 'AI Evaluation Specialist', 'AI Governance Officer', 'Data Scientist'], ['Clinical failure-mode assessment', 'Subgroup bias & drift evaluation', 'Hospital governance sign-off dossier'], 'clinical ai safety medical ethics'],
      ['Emergency Surge & Triage Readiness Plan', 'Prepare clinics or hospitals for extreme weather, outages, or mass-casualty surges.', 5, 11000, 'sequential', ['Emergency Response Coordinator', 'Crisis Management Consultant', 'Service Design Lead', 'Supply Chain Resilience Director'], ['Surge capacity & bottleneck map', 'Closed-loop triage & comms protocol', 'Live tabletop surge drill report'], 'emergency readiness hospital surge'],
      ['Clinical Trial Recruitment & Consent Redesign', 'Make trial participation clearer, more inclusive, and genuinely informed.', 5, 9500, 'sequential', ['Patient Advocacy Specialist', 'Clinical Ethics Consultant', 'Copywriter', 'UX Researcher'], ['Recruitment drop-off diagnosis', 'Accessible consent & trial portal', 'Ethics-board ready validation pack'], 'clinical trial recruitment consent'],
      ['Chronic Care & Rehabilitation Companion', 'Build a supportive human-centered recovery program uniting therapists and patients.', 8, 15000, 'sequential', ['Patient Advocacy Specialist', 'UI Designer', 'Software Engineer', 'Accessibility Engineering Specialist'], ['Recovery adherence study', 'Accessible patient + clinician app', 'Usability & safety validation'], 'rehabilitation chronic care digital health'],
      ['Public Health Community Campaign', 'Partner with trusted local voices to share clear, empathetic preventive health guidance.', 5, 8200, 'parallel', ['Community Development Manager', 'Patient Advocacy Specialist', 'Copywriter', 'Human Capability Researcher'], ['Community listening & trust map', 'Multilingual culturally resonant assets', 'Reach & comprehension evaluation'], 'public health community outreach'],
      ['Hospital Discharge & Care-Transition Redesign', 'Cut preventable readmissions by fixing confusing home-care instructions and follow-ups.', 6, 11200, 'sequential', ['Service Design Lead', 'Patient Advocacy Specialist', 'Copywriter', 'Data Scientist'], ['Readmission root-cause study', 'Plain-language discharge & check-in', '30-day pilot outcome report'], 'hospital discharge readmission care'],
      ['Medical Device Human Factors Usability Study', 'Run formative and summative human-factors testing for FDA/CE device submissions.', 6, 14000, 'sequential', ['UX Researcher', 'Hardware Prototype Architect', 'Clinical Ethics Consultant', 'QA Tester'], ['Use-related risk analysis (uFMEA)', 'Simulated clinical usability sessions', 'Regulatory human-factors summary'], 'medical device human factors fda'],
    ],
  },
  {
    category: 'Education & Learning',
    defaultStages: ['discover', 'design', 'build', 'verify'],
    defaultShares: [24, 28, 30, 18],
    items: [
      ['Online Course & Cohort Program Build', 'Design an active, practice-rich cohort course with real feedback and capstone projects.', 6, 8500, 'sequential', ['Learning Experience Architect', 'Copywriter', 'Video Documentary Editor', 'UI Designer'], ['Capability outcomes & syllabus', 'Interactive modules & exercises', 'Pilot cohort & transfer evaluation'], 'online course cohort curriculum'],
      ['Learning Platform & LMS Launch', 'Build an interactive learning platform focused on practice, feedback, and progress tracking.', 9, 16500, 'sequential', ['Learning Experience Architect', 'UI Designer', 'Software Engineer', 'Accessibility Engineering Specialist'], ['Learner workflow & assessment spec', 'Interactive web learning platform', 'WCAG & learner usability sign-off'], 'learning platform lms edtech'],
      ['Educational Effectiveness & Transfer Study', 'Measure whether a curriculum genuinely builds lasting judgment rather than quiz recall.', 5, 8200, 'sequential', ['Human Capability Researcher', 'Learning Experience Architect', 'Data Scientist', 'Organizational Psychologist'], ['Pre/post behavioral task design', 'Controlled learner evaluation', 'Empirical efficacy & revision report'], 'educational research efficacy study'],
      ['Corporate Apprenticeship & Mentorship Academy', 'Build a structured hands-on guild so juniors still develop mastery alongside AI tools.', 6, 11000, 'sequential', ['Learning Experience Architect', 'Organizational Development Consultant', 'Workforce Intelligence Analyst', 'Organizational Psychologist'], ['Craft progression & mentor rubrics', 'Hands-on project curriculum', 'Mentor calibration & rollout guide'], 'apprenticeship mentorship academy'],
      ['Interactive Simulation & Game-Based Training', 'Create realistic branching behavioral simulations for leadership, safety, or ethics training.', 7, 13000, 'sequential', ['Learning Experience Architect', 'Human Capability Researcher', 'UI Designer', 'Software Engineer'], ['Scenario & scoring tree design', 'Playable interactive web simulation', 'Debrief guide & learner validation'], 'simulation training serious game'],
      ['Executive Leadership Development Program', 'Build a 12-week candid leadership lab grounded in real organizational dilemmas.', 5, 9800, 'sequential', ['Organizational Psychologist', 'Learning Experience Architect', 'Organizational Development Consultant', 'Conflict Mediator'], ['Leadership capability diagnostic', 'Workshop & peer-coaching curriculum', 'Behavioral 360 progress framework'], 'leadership development executive coaching'],
      ['Career Reskilling & Transition Bootcamp', 'Equip mid-career professionals to pivot into high-growth human-centric roles.', 6, 9400, 'sequential', ['Workforce Intelligence Analyst', 'Learning Experience Architect', 'UX Researcher', 'Copywriter'], ['Target-role capability map', 'Portfolio & practice sprint modules', 'Employer readiness & placement kit'], 'reskilling bootcamp career transition'],
      ['Neuroinclusive Learning & Accessibility Design', 'Redesign training materials and classrooms so neurodivergent learners thrive.', 4, 6600, 'parallel', ['Learning Experience Architect', 'Accessibility Engineering Specialist', 'UX Researcher', 'UI Designer'], ['Cognitive & sensory barrier audit', 'Multi-modal accessible materials', 'Educator inclusion playbook'], 'neurodiversity inclusive education'],
      ['University Curriculum AI-Era Redesign', 'Update degree programs and assessments to test authentic reasoning and authorship.', 6, 10200, 'sequential', ['Learning Experience Architect', 'Human Capability Researcher', 'AI Evaluation Specialist', 'Organizational Development Consultant'], ['Assessment vulnerability audit', 'Oral, lab & portfolio rubric suite', 'Faculty adoption & integrity handbook'], 'university curriculum assessment integrity'],
      ['Technical Craft Guild & Peer-Review System', 'Establish structured code, design, and writing critiques that elevate team quality.', 4, 6200, 'sequential', ['Learning Experience Architect', 'Distributed Systems Architect', 'Design Systems Architect', 'Organizational Psychologist'], ['Craft standards & review norms', 'Critique templates & mentor pairings', 'Quality & morale pulse tracker'], 'craft guild peer review engineering'],
    ],
  },
  {
    category: 'Engineering & Hardware',
    defaultStages: ['discover', 'design', 'build', 'verify'],
    defaultShares: [20, 26, 34, 20],
    items: [
      ['Connected Hardware Product Development', 'Take a physical IoT or smart device from prototype through firmware and DFM readiness.', 12, 24000, 'sequential', ['Hardware Prototype Architect', 'Mechatronics Systems Engineer', 'Software Engineer', 'QA Tester'], ['Industrial & electrical architecture', 'Working hardware + companion app', 'Reliability, safety & DFM sign-off'], 'hardware iot product development'],
      ['Manufacturing Process & Yield Improvement', 'Eliminate physical line scrap, ergonomic strain, and unpredictable downtime.', 7, 14000, 'sequential', ['Mechatronics Systems Engineer', 'Supply Chain Resilience Director', 'Data Scientist', 'Organizational Development Consultant'], ['Floor bottleneck & defect study', 'Fixture, QC & operator improvements', 'Sustained yield & safety verification'], 'manufacturing process yield lean'],
      ['Physical Infrastructure & Resilience Planning', 'Plan multi-year facility, energy, or critical-infrastructure upgrades safely.', 8, 16500, 'sequential', ['Hardware Prototype Architect', 'Supply Chain Resilience Director', 'Strategic Decision Analyst', 'Crisis Management Consultant'], ['Site & hazard resilience audit', 'Phased capital & engineering plan', 'Risk, budget & permitting dossier'], 'infrastructure planning civil resilience'],
      ['Robotics Pilot & Human-Safety Integration', 'Deploy collaborative robots safely alongside frontline staff with clear ergonomics.', 8, 17500, 'sequential', ['Mechatronics Systems Engineer', 'Service Design Lead', 'Cybersecurity Analyst', 'Organizational Development Consultant'], ['Human-robot safety risk analysis', 'Pilot cell commissioning & training', 'Operator comfort & uptime audit'], 'robotics deployment human safety'],
      ['Factory Supply-Chain & Dual-Sourcing Transition', 'Qualify backup component suppliers and tooling without halting production.', 7, 13000, 'parallel', ['Supply Chain Resilience Director', 'Hardware Prototype Architect', 'Financial Controller', 'QA Tester'], ['Single-source BOM fragility audit', 'Qualified alternate vendor trials', 'First-article quality sign-off'], 'supply chain dual sourcing hardware'],
      ['Sustainable & Repairable Hardware Redesign', 'Redesign an existing product for modularity, lower carbon, and field repairability.', 7, 13500, 'sequential', ['Hardware Prototype Architect', 'Mechatronics Systems Engineer', 'Brand Identity Director', 'Supply Chain Resilience Director'], ['Teardown & lifecycle carbon audit', 'Modular repairable CAD revision', 'Repair manual & sustainability proof'], 'sustainable repairable hardware circular'],
      ['Hardware Security & Firmware Hardening', 'Audit physical interfaces, OTA updates, and cryptographic boot on connected devices.', 5, 11000, 'parallel', ['Penetration Tester', 'Mechatronics Systems Engineer', 'Cybersecurity Analyst', 'Software Engineer'], ['Hardware & OTA threat model', 'Signed boot & firmware patches', 'Adversarial re-test sign-off'], 'hardware security firmware iot'],
      ['Clean-Energy Microgrid & Backup Feasibility', 'Evaluate solar, battery, and islanding backup power for a campus or critical facility.', 6, 12500, 'sequential', ['Hardware Prototype Architect', 'Strategic Decision Analyst', 'Financial Controller', 'Crisis Management Consultant'], ['Load profile & outage-risk audit', 'Microgrid sizing & ROI model', 'Vendor RFP & permitting roadmap'], 'microgrid solar energy resilience'],
      ['Field Service & Remote Diagnostics Upgrade', 'Equip field technicians with clear diagnostics, spare-parts forecasting, and offline manuals.', 6, 11500, 'sequential', ['Service Design Lead', 'Mechatronics Systems Engineer', 'UI Designer', 'Software Engineer'], ['Technician ride-along & pain map', 'Offline field app & diagnostics', 'Mean-time-to-repair pilot report'], 'field service diagnostics maintenance'],
      ['Prototype-to-Factory DFM & Quality Audit', 'Bridge the gap between lab prototypes and reliable contract-manufacturer mass production.', 5, 10500, 'sequential', ['Hardware Prototype Architect', 'Supply Chain Resilience Director', 'QA Tester', 'Financial Controller'], ['Tolerance & assembly risk review', 'Factory QC checklist & test jig spec', 'Pilot-run acceptance sign-off'], 'dfm contract manufacturing quality'],
    ],
  },
  {
    category: 'Finance, Legal & Risk',
    defaultStages: ['discover', 'design', 'build', 'verify'],
    defaultShares: [25, 25, 25, 25],
    items: [
      ['SOC 2 / ISO 27001 Readiness Sprint', 'Implement genuine security controls, evidence collection, and audit readiness.', 7, 13500, 'parallel', ['Cybersecurity Analyst', 'Technology and Privacy Counsel', 'Software Engineer', 'Financial Controller'], ['Control gap & risk assessment', 'Implemented policies & tech controls', 'Auditor-ready evidence repository'], 'soc2 iso 27001 compliance security'],
      ['GDPR / Global Privacy Program Build', 'Map personal data flows, consent UX, deletion pipelines, and legal DPAs.', 6, 11500, 'parallel', ['Technology and Privacy Counsel', 'Software Engineer', 'UI Designer', 'Cybersecurity Analyst'], ['Data-flow & retention inventory', 'Consent UX & deletion automation', 'Privacy notice & DPIA package'], 'gdpr privacy ccpa compliance'],
      ['Forensic Financial & Control Audit', 'Investigate margin discrepancies, billing leaks, or weak financial approval controls.', 5, 10500, 'sequential', ['Financial Controller', 'Data Scientist', 'Technology and Privacy Counsel', 'Strategic Decision Analyst'], ['Transaction anomaly investigation', 'Root-cause & leakage report', 'Hardened approval & ledger controls'], 'financial audit controls forensic'],
      ['Commercial Contract & Terms Modernization', 'Rewrite dense legal agreements into clear, fair, fast-to-close customer terms.', 4, 7200, 'sequential', ['Technology and Privacy Counsel', 'Copywriter', 'Strategic Decision Analyst', 'Product Manager'], ['Redline friction & delay audit', 'Plain-language MSA, SLA & DPA', 'Sales negotiation fallback playbook'], 'contracts legal msa terms'],
      ['Fraud & Abuse Prevention Architecture', 'Reduce chargebacks, account takeovers, and promo abuse without punishing good users.', 6, 12000, 'sequential', ['Cybersecurity Analyst', 'Data Scientist', 'Software Engineer', 'UX Researcher'], ['Abuse vector & false-positive audit', 'Risk scoring & human appeal flow', 'Verified loss-reduction metrics'], 'fraud prevention trust safety fintech'],
      ['IP, Open-Source & AI Licensing Audit', 'Verify clean intellectual property ownership and training/code licenses before M&A or launch.', 4, 8800, 'parallel', ['Technology and Privacy Counsel', 'AI Governance Officer', 'Distributed Systems Architect', 'QA Tester'], ['Repository & dataset provenance scan', 'License exposure & IP remediation', 'Clean legal sign-off memo'], 'ip open source licensing diligence'],
      ['Treasury, Tax & Multi-Currency Ops Setup', 'Structure clean global payouts, contractor tax compliance, and FX risk controls.', 5, 9600, 'sequential', ['Financial Controller', 'Technology and Privacy Counsel', 'Software Engineer', 'Strategic Decision Analyst'], ['Cross-border payout & tax map', 'Automated payout & W-8/W-9 workflow', 'Audit-ready reconciliation playbook'], 'treasury tax global payouts'],
      ['Regulatory Launch Readiness (Fintech / Health)', 'Navigate statutory approvals, disclosures, and compliance testing for a regulated launch.', 8, 16000, 'sequential', ['Technology and Privacy Counsel', 'AI Governance Officer', 'Financial Controller', 'QA Tester'], ['Statutory obligation matrix', 'Compliant product & disclosure specs', 'Regulator-ready launch dossier'], 'regulatory compliance fintech health'],
    ],
  },
  {
    category: 'Operations & Supply Chain',
    defaultStages: ['discover', 'design', 'build', 'verify'],
    defaultShares: [24, 26, 28, 22],
    items: [
      ['Global Supply Chain Resilience Overhaul', 'Identify hidden vendor concentration risks and build rapid rerouting playbooks.', 7, 14000, 'sequential', ['Supply Chain Resilience Director', 'Strategic Decision Analyst', 'Data Engineer', 'Crisis Management Consultant'], ['Multi-tier supplier risk map', 'Alternate routing & buffer strategy', 'Disruption drill & SLA sign-off'], 'supply chain resilience logistics'],
      ['Fulfillment & Warehouse Flow Redesign', 'Cut picking errors, shipping delays, and worker fatigue across fulfillment sites.', 6, 11500, 'sequential', ['Supply Chain Resilience Director', 'Service Design Lead', 'Data Scientist', 'Organizational Development Consultant'], ['Floor time-and-motion diagnosis', 'Redesigned slotting & QA checks', 'Pilot throughput & safety report'], 'warehouse fulfillment logistics'],
      ['Customer Support Escalation & Quality Hub', 'Redesign support tiers so routine issues resolve fast and complex cases get real human care.', 5, 8600, 'sequential', ['Service Design Lead', 'UX Researcher', 'Copywriter', 'Software Engineer'], ['Ticket root-cause & pain study', 'Escalation playbooks & support tools', 'CSAT & resolution quality audit'], 'customer support operations escalation'],
      ['Ethical Sourcing & Supplier Verification', 'Establish transparent labor, safety, and environmental audits across supply partners.', 6, 10800, 'parallel', ['Supply Chain Resilience Director', 'Social Impact Consultant', 'Technology and Privacy Counsel', 'Community Development Manager'], ['Supplier ethics & risk rubric', 'Field audit & worker-voice protocol', 'Corrective-action & transparency report'], 'ethical sourcing supplier audit'],
      ['Inventory & Working-Capital Optimization', 'Eliminate stockouts and excess dead inventory using probabilistic planning.', 5, 9200, 'sequential', ['Supply Chain Resilience Director', 'Data Scientist', 'Financial Controller', 'Data Engineer'], ['SKU velocity & stockout diagnosis', 'Dynamic reorder & override model', 'Cash-flow & fill-rate verification'], 'inventory optimization working capital'],
      ['Remote & Distributed Operations Playbook', 'Replace meeting overload with crisp async documentation, decision rights, and offsites.', 4, 6800, 'sequential', ['Organizational Development Consultant', 'Service Design Lead', 'Copywriter', 'Organizational Psychologist'], ['Meeting & async friction audit', 'Operating handbook & decision rituals', '30-day team adoption pulse'], 'remote operations async culture'],
      ['Reverse Logistics & Refurbishment Program', 'Turn customer returns into a profitable, low-waste grading and resale workflow.', 6, 10500, 'sequential', ['Supply Chain Resilience Director', 'Hardware Prototype Architect', 'Financial Controller', 'Service Design Lead'], ['Return-reason & recovery study', 'Grading, repair & resale workflow', 'Unit-economics & quality sign-off'], 'reverse logistics returns refurbishment'],
      ['Multi-Site Safety & Incident Learning System', 'Build a non-punitive near-miss reporting loop that prevents serious workplace injuries.', 5, 9000, 'sequential', ['Emergency Response Coordinator', 'Organizational Psychologist', 'Service Design Lead', 'Software Engineer'], ['Frontline safety-trust interviews', 'Simple mobile near-miss & action loop', 'Supervisor coaching & safety audit'], 'workplace safety incident learning'],
    ],
  },
  {
    category: 'Community & Civic Impact',
    defaultStages: ['discover', 'design', 'build', 'verify'],
    defaultShares: [26, 26, 26, 22],
    items: [
      ['Civic Digital Service Redesign', 'Simplify a complex public benefit, permit, or resident portal for universal accessibility.', 7, 13000, 'sequential', ['Service Design Lead', 'Accessibility Engineering Specialist', 'Copywriter', 'Software Engineer'], ['Resident & caseworker field study', 'Plain-language accessible service', 'Equitable completion & WCAG proof'], 'civic tech government service design'],
      ['Community Co-Design & Listening Initiative', 'Engage residents authentically before breaking ground on urban, housing, or transit plans.', 5, 8400, 'sequential', ['Community Development Manager', 'Conflict Mediator', 'UX Researcher', 'Social Impact Consultant'], ['Inclusive outreach & facilitation plan', 'Moderated neighborhood workshops', 'Public accountability & design brief'], 'community engagement participatory planning'],
      ['Social Impact Evaluation & Accountability', 'Independently evaluate whether a nonprofit or civic program achieves real human outcomes.', 6, 9800, 'sequential', ['Social Impact Consultant', 'Human Capability Researcher', 'Data Scientist', 'Community Development Manager'], ['Theory-of-change & outcome metrics', 'Beneficiary interviews & data study', 'Transparent public impact report'], 'social impact evaluation nonprofit'],
      ['Multi-Stakeholder Conflict Mediation Process', 'Guide divided community, labor, or institutional groups toward durable shared agreements.', 5, 9200, 'sequential', ['Conflict Mediator', 'Community Development Manager', 'Organizational Psychologist', 'Copywriter'], ['Confidential stakeholder listening', 'Structured mediation sessions', 'Co-signed agreement & follow-up plan'], 'conflict mediation consensus building'],
      ['Humanitarian & Disaster Relief Logistics Plan', 'Build rapid local mutual-aid and emergency supply distribution across vulnerable districts.', 6, 11000, 'parallel', ['Emergency Response Coordinator', 'Supply Chain Resilience Director', 'Community Development Manager', 'Crisis Management Consultant'], ['Vulnerability & lifeline mapping', 'Local hub & distribution playbooks', 'Community readiness drill report'], 'disaster relief humanitarian logistics'],
      ['Accessible Multilingual Public Outreach', 'Reach underserved and immigrant households with accurate, trusted civic information.', 4, 6500, 'parallel', ['Community Development Manager', 'Copywriter', 'UX Researcher', 'Accessibility Engineering Specialist'], ['Trusted-channel & language audit', 'Culturally adapted print/SMS/web kit', 'Comprehension & reach evaluation'], 'multilingual outreach public communication'],
      ['Climate Adaptation & Neighborhood Resilience', 'Co-design urban cooling, flood readiness, and elder check-in networks with residents.', 7, 12800, 'sequential', ['Community Development Manager', 'Social Impact Consultant', 'Emergency Response Coordinator', 'Strategic Decision Analyst'], ['Neighborhood heat/flood risk map', 'Co-designed resilience interventions', 'Funding & implementation roadmap'], 'climate adaptation urban resilience'],
      ['Cooperative & Member Governance Launch', 'Establish fair bylaws, transparent voting, and sustainable finances for a member co-op.', 5, 8600, 'sequential', ['Conflict Mediator', 'Technology and Privacy Counsel', 'Financial Controller', 'Community Development Manager'], ['Member alignment workshops', 'Governance charter & financial model', 'Founding assembly & launch playbook'], 'cooperative governance member owned'],
    ],
  },
];

// Additional specialized project templates (60+ more distinct projects across niches so total catalog exceeds 200+)
const SPECIALIZED_TEMPLATES: [string, string, string, number, number, 'sequential' | 'parallel', [string, string, string, string], [string, string, string], string][] = [
  ['Software & Technology', 'SSO & Identity Access Migration', 'Consolidate scattered login systems into modern passkey and SSO authentication.', 5, 9200, 'sequential', ['Cybersecurity Analyst', 'Software Engineer', 'UX Researcher', 'QA Tester'], ['Auth flow & migration map', 'Passkey/SSO rollout with fallback', 'Zero-lockout QA sign-off'], 'auth sso passkey identity'],
  ['Software & Technology', 'Webhook & Event-Driven Architecture', 'Decouple brittle synchronous jobs into reliable event queues with replayability.', 6, 11000, 'sequential', ['Distributed Systems Architect', 'Software Engineer', 'QA Tester', 'Product Manager'], ['Event schema & retry contract', 'Queue workers & dead-letter UI', 'Load & idempotency verification'], 'webhooks events queue architecture'],
  ['Software & Technology', 'Embedded Analytics for SaaS Customers', 'Give customers clean self-serve reporting and CSV/PDF exports inside your app.', 6, 10500, 'sequential', ['Data Engineer', 'UI Designer', 'Software Engineer', 'QA Tester'], ['Tenant-isolated metric layer', 'Interactive charts & export flows', 'Permission & accuracy sign-off'], 'embedded analytics saas reporting'],
  ['Software & Technology', 'Offline-First Field Mobile App', 'Build a reliable mobile app for nurses, inspectors, or technicians working without signal.', 8, 15000, 'sequential', ['UX Researcher', 'UI Designer', 'Software Engineer', 'QA Tester'], ['Field connectivity & sync study', 'Offline-first app & conflict UI', 'Low-signal field trial sign-off'], 'offline mobile field app sync'],
  ['Software & Technology', 'Web Performance & Core Web Vitals Rescue', 'Cut slow page loads, layout shift, and bundle bloat across high-traffic routes.', 3, 5400, 'parallel', ['Software Engineer', 'UI Designer', 'SEO & Search Strategist', 'QA Tester'], ['RUM & bundle bottleneck profile', 'Optimized assets, caching & SSR', 'Verified Core Web Vitals report'], 'performance core web vitals speed'],
  ['Software & Technology', 'Trust Center & Security Portal Build', 'Publish verifiable compliance, uptime, and security practices to speed enterprise deals.', 4, 6200, 'parallel', ['Cybersecurity Analyst', 'Copywriter', 'UI Designer', 'Software Engineer'], ['Enterprise security FAQ & proof', 'Live Trust Center & NDA gate', 'Legal & security review sign-off'], 'trust center security portal'],
  ['Software & Technology', 'Multi-Region Disaster Recovery Build', 'Eliminate single-region cloud risk with automated backups and rehearsed failover.', 6, 13000, 'sequential', ['Distributed Systems Architect', 'Software Engineer', 'Cybersecurity Analyst', 'Crisis Management Consultant'], ['RPO/RTO resilience blueprint', 'Multi-region replication & failover', 'Live chaos failover proof'], 'disaster recovery multi-region cloud'],
  ['Software & Technology', 'Custom E-Signature & Approval Workflow', 'Streamline multi-party approvals with tamper-evident audit trails and clear status.', 5, 8800, 'sequential', ['Product Manager', 'Software Engineer', 'Technology and Privacy Counsel', 'QA Tester'], ['Audit-trail & legal validity spec', 'Approval & signature engine', 'End-to-end compliance QA'], 'approvals workflow audit trail'],
  ['AI & Data Intelligence', 'Domain-Specific Benchmark Creation', 'Build a proprietary real-world test suite to choose the right AI models honestly.', 5, 9200, 'sequential', ['AI Evaluation Specialist', 'Human Capability Researcher', 'Data Scientist', 'Product Manager'], ['Task taxonomy & gold-standard cases', 'Human-verified grading rubric', 'Model comparison & cost verdict'], 'benchmark evaluation model selection'],
  ['AI & Data Intelligence', 'AI Search & Citation Trust Upgrade', 'Add inline source verification and confidence calibration to generative answers.', 5, 9800, 'sequential', ['Human AI Interaction Designer', 'Software Engineer', 'AI Evaluation Specialist', 'UX Researcher'], ['Citation UX & trust study', 'Grounded verification pipeline', 'Hallucination reduction proof'], 'citations grounding ai trust'],
  ['AI & Data Intelligence', 'Customer Support Copilot with Guardrails', 'Assist human support agents with verified draft replies without auto-sending mistakes.', 6, 10800, 'sequential', ['Human AI Interaction Designer', 'Software Engineer', 'AI Evaluation Specialist', 'Service Design Lead'], ['Agent workflow & escalation rules', 'Human-approved copilot UI', 'Accuracy & CSAT pilot evaluation'], 'support copilot agent assist'],
  ['AI & Data Intelligence', 'Data Quality & Observability Overhaul', 'Stop silent broken dashboards with automated schema contracts and freshness alerts.', 5, 8600, 'sequential', ['Data Engineer', 'Distributed Systems Architect', 'Data Scientist', 'QA Tester'], ['Critical table & lineage audit', 'Automated quality tests & alerts', '30-day zero-silent-failure report'], 'data quality observability contracts'],
  ['AI & Data Intelligence', 'Personalization Engine with User Control', 'Deliver relevant recommendations while letting users inspect and steer their feed.', 6, 11400, 'sequential', ['Data Scientist', 'Human AI Interaction Designer', 'Software Engineer', 'Technology and Privacy Counsel'], ['Transparent ranking & control UX', 'Hybrid recommendation engine', 'Relevance & privacy verification'], 'personalization recommendations transparency'],
  ['AI & Data Intelligence', 'Document Extraction & Human QA Pipeline', 'Parse invoices, clinical notes, or contracts with confidence-routed human review.', 6, 10200, 'sequential', ['Data Engineer', 'Software Engineer', 'AI Evaluation Specialist', 'QA Tester'], ['Field accuracy & threshold spec', 'Extraction + review queue UI', 'Precision/recall audit report'], 'ocr document extraction review'],
  ['Design & Creative', 'Design-to-Engineering Handoff Modernization', 'Align Figma variables, coded tokens, and component reviews to cut UI rework.', 4, 6800, 'parallel', ['Design Systems Architect', 'Software Engineer', 'UI Designer', 'Product Manager'], ['Handoff friction & drift audit', 'Synced token pipeline & specs', 'Joint craft review cadence'], 'figma handoff design ops tokens'],
  ['Design & Creative', 'Flagship Pitch & Keynote Storycraft', 'Transform a dense executive presentation into a crisp, memorable visual argument.', 3, 4800, 'sequential', ['Strategic Decision Analyst', 'Copywriter', 'Brand Identity Director', 'Motion and Interaction Designer'], ['Narrative arc & proof points', 'Editorial slide & visual system', 'Rehearsed presenter deck'], 'pitch deck keynote presentation'],
  ['Design & Creative', 'Complex B2B Dashboard UX Simplification', 'Turn an overwhelming legacy dashboard into a calm, scannable decision workspace.', 5, 8900, 'sequential', ['UX Researcher', 'UI Designer', 'Design Systems Architect', 'Software Engineer'], ['Information hierarchy diagnosis', 'Simplified workspace prototypes', 'Task-speed usability proof'], 'dashboard ux redesign simplification'],
  ['Design & Creative', 'Brand Refresh & Typography Modernization', 'Evolve an existing brand cleanly with sharper typography and color discipline.', 4, 6600, 'sequential', ['Brand Identity Director', 'UI Designer', 'Copywriter', 'Software Engineer'], ['Brand equity & gap review', 'Updated type, color & UI guide', 'Live web theme rollout'], 'brand refresh typography color'],
  ['Design & Creative', 'Customer Research Repository & Insights Hub', 'Organize scattered interviews and studies into a searchable living intelligence library.', 4, 5800, 'sequential', ['UX Researcher', 'Human Capability Researcher', 'Product Manager', 'UI Designer'], ['Insights taxonomy & tagging model', 'Searchable evidence workspace', 'Team adoption & synthesis guide'], 'research repository insights hub'],
  ['Design & Creative', 'Accessible Form & Checkout Simplification', 'Eliminate abandonment in multi-step applications, insurance, or onboarding forms.', 4, 6400, 'sequential', ['UX Researcher', 'UI Designer', 'Copywriter', 'Accessibility Engineering Specialist'], ['Field-by-field friction audit', 'Simplified progressive form UI', 'WCAG & completion lift report'], 'forms checkout ux accessibility'],
  ['Business & Consulting', 'Executive Offsite & Strategy Alignment', 'Design and facilitate a candid 2-day leadership summit that resolves real trade-offs.', 3, 6200, 'sequential', ['Organizational Development Consultant', 'Strategic Decision Analyst', 'Conflict Mediator', 'Organizational Psychologist'], ['Pre-offsite confidential interviews', 'Facilitated decision agenda', 'Committed 90-day action charter'], 'executive offsite facilitation alignment'],
  ['Business & Consulting', 'Customer Advisory Council Launch', 'Recruit and run a high-trust council of flagship clients to guide product direction.', 5, 7600, 'sequential', ['UX Researcher', 'Strategic Decision Analyst', 'Community Development Manager', 'Copywriter'], ['Council charter & member outreach', 'Inaugural moderated session', 'Executive insight & follow-up brief'], 'customer advisory board council'],
  ['Business & Consulting', 'ESG & Sustainability Reporting Readiness', 'Move from vague pledges to verifiable operational emissions and governance reporting.', 6, 11200, 'parallel', ['Social Impact Consultant', 'Financial Controller', 'Supply Chain Resilience Director', 'Technology and Privacy Counsel'], ['Materiality & data-gap audit', 'Auditable emissions & governance pack', 'Assurance-ready public report'], 'esg sustainability reporting'],
  ['Business & Consulting', 'Go-To-Market Sales Playbook & Discovery', 'Equip sales teams with consultative listening guides, honest ROI tools, and objection craft.', 4, 7000, 'sequential', ['Strategic Decision Analyst', 'UX Researcher', 'Copywriter', 'Learning Experience Architect'], ['Win-loss & buyer discovery study', 'Consultative sales playbook', 'Live role-play team calibration'], 'sales playbook discovery gtm'],
  ['Business & Consulting', 'Franchise or Multi-Location Expansion Plan', 'Standardize quality, training, and local unit economics before opening new sites.', 7, 13200, 'sequential', ['Strategic Decision Analyst', 'Service Design Lead', 'Financial Controller', 'Learning Experience Architect'], ['Unit-economics & site criteria', 'Repeatable site-ops playbook', 'Local manager training kit'], 'expansion multi-location operations'],
  ['Business & Consulting', 'Internal Innovation Lab Charter', 'Set up a disciplined, evidence-gated space for testing bold bets without wasting capital.', 5, 9200, 'sequential', ['Strategic Decision Analyst', 'Product Manager', 'Human Capability Researcher', 'Organizational Development Consultant'], ['Stage-gate & kill-criteria model', 'Pilot venture sprint framework', 'Executive governance charter'], 'innovation lab venture studio'],
  ['Marketing & Growth', 'Developer & Technical Community Growth', 'Build credible open-source examples, docs, and peer forums developers actually trust.', 6, 8800, 'parallel', ['Software Engineer', 'Copywriter', 'Community Development Manager', 'Growth Experimentation Lead'], ['Developer friction & trust audit', 'Tutorials, starter kits & community', 'Organic adoption & engagement report'], 'developer relations devrel community'],
  ['Marketing & Growth', 'Annual Industry Benchmark Report', 'Run an original survey and publish an authoritative benchmark study that earns press.', 6, 10200, 'sequential', ['Human Capability Researcher', 'Data Scientist', 'Copywriter', 'Brand Identity Director'], ['Survey instrument & data analysis', 'Editorial report & visual charts', 'PR, social & lead-capture launch'], 'benchmark report original research'],
  ['Marketing & Growth', 'Referral & Word-of-Mouth Program Design', 'Design genuine, high-trust customer referral mechanics aligned with product value.', 4, 6400, 'sequential', ['Growth Experimentation Lead', 'UX Researcher', 'UI Designer', 'Software Engineer'], ['Advocacy moment & incentive study', 'Built-in referral & reward flow', 'Fraud check & lift measurement'], 'referral program word of mouth'],
  ['Marketing & Growth', 'Podcast or Video Interview Series Launch', 'Launch a flagship human-conversation show featuring industry practitioners.', 6, 8500, 'sequential', ['Brand Identity Director', 'Copywriter', 'Video Documentary Editor', 'Community Development Manager'], ['Show format & guest roster', 'First 6 produced master episodes', 'Distribution & clip playbook'], 'podcast video series interviews'],
  ['Marketing & Growth', 'Pricing Page & Self-Serve Upgrade Optimization', 'Remove pricing confusion with transparent calculators, comparisons, and proof.', 3, 5200, 'sequential', ['UX Researcher', 'Copywriter', 'UI Designer', 'Growth Experimentation Lead'], ['Buyer pricing-question diagnosis', 'Interactive transparent pricing UI', 'A/B conversion & clarity results'], 'pricing page self serve conversion'],
  ['Marketing & Growth', 'Employer Brand & Talent Attraction Overhaul', 'Show real craft, team culture, and honest role expectations to attract top talent.', 5, 7400, 'parallel', ['Organizational Psychologist', 'Copywriter', 'Brand Identity Director', 'Video Documentary Editor'], ['Employee truth & culture interviews', 'Careers hub & authentic team stories', 'Candidate quality & conversion review'], 'employer brand careers recruiting'],
  ['Research & Human Capabilities', 'Leadership Judgment & Decision Audit', 'Assess how senior leaders handle ambiguity, trade-offs, and dissenting evidence.', 5, 10400, 'sequential', ['Organizational Psychologist', 'Human Capability Researcher', 'Strategic Decision Analyst', 'Conflict Mediator'], ['Confidential decision-case interviews', 'Leadership judgment profile', 'Targeted coaching & governance plan'], 'leadership judgment decision audit'],
  ['Research & Human Capabilities', 'Frontline Worker Voice & Workflow Study', 'Document tacit frontline expertise before rolling out new software or automation.', 5, 8600, 'sequential', ['UX Researcher', 'Human Capability Researcher', 'Service Design Lead', 'Workforce Intelligence Analyst'], ['Shadowing & tacit-skill catalog', 'Automation-fit vs human-core map', 'Co-designed rollout recommendations'], 'frontline worker ethnography tacit skills'],
  ['Research & Human Capabilities', 'Cross-Cultural Collaboration Readiness Study', 'Uncover unspoken communication and hierarchy frictions across global offices.', 4, 7600, 'sequential', ['Human Capability Researcher', 'Organizational Psychologist', 'Conflict Mediator', 'Learning Experience Architect'], ['Global team interviews & norms map', 'Friction & trust synthesis', 'Practical cross-cultural working guide'], 'cross cultural global teams'],
  ['Research & Human Capabilities', 'Ethical AI Literacy Baseline Assessment', 'Measure how well staff verify AI outputs, spot hallucinations, and protect data.', 4, 7200, 'sequential', ['AI Evaluation Specialist', 'Human Capability Researcher', 'Learning Experience Architect', 'AI Governance Officer'], ['Practical verification test suite', 'Organization-wide literacy baseline', 'Role-specific training roadmap'], 'ai literacy assessment verification'],
  ['Research & Human Capabilities', 'Team Composition & Capability Gap Audit', 'Compare an active project team’s real capabilities against mission-critical risks.', 3, 5800, 'parallel', ['Workforce Intelligence Analyst', 'Human Capability Researcher', 'Organizational Psychologist', 'Product Manager'], ['Role & capability coverage matrix', 'Blind-spot & single-point risk brief', 'Targeted hiring or coaching plan'], 'team composition capability gaps'],
  ['Healthcare & Life Sciences', 'Mental Health & Care-Navigation Portal', 'Create a calm, stigma-free digital front door connecting people to timely care.', 8, 15500, 'sequential', ['Patient Advocacy Specialist', 'UI Designer', 'Software Engineer', 'Clinical Ethics Consultant'], ['Crisis-safe intake & care mapping', 'Accessible care-navigation web app', 'Clinical safety & empathy testing'], 'mental health care navigation'],
  ['Healthcare & Life Sciences', 'Clinician Burnout & Workflow Relief Sprint', 'Cut EHR click burden and chaotic handoffs so clinicians spend time with patients.', 6, 12200, 'sequential', ['Service Design Lead', 'UX Researcher', 'Human AI Interaction Designer', 'Organizational Psychologist'], ['Bedside click & stress audit', 'Streamlined documentation & handoff', 'Measured time-saved pilot'], 'clinician burnout ehr workflow'],
  ['Healthcare & Life Sciences', 'Pediatric & Family Care Education Kit', 'Design warm, plain-language visual guides helping parents manage complex care at home.', 4, 6800, 'sequential', ['Patient Advocacy Specialist', 'Copywriter', 'Brand Identity Director', 'UX Researcher'], ['Parent comprehension interviews', 'Illustrated multilingual care guides', 'Clinic usability & clarity verification'], 'pediatric family health education'],
  ['Healthcare & Life Sciences', 'Pharmacovigilance & Adverse-Event Triage', 'Harden safety-signal intake and human medical review workflows for life sciences.', 7, 15000, 'sequential', ['Clinical Ethics Consultant', 'Data Engineer', 'AI Evaluation Specialist', 'QA Tester'], ['Signal escalation & audit spec', 'Validated triage & review queue', 'GCP/regulatory readiness report'], 'pharmacovigilance clinical safety'],
  ['Education & Learning', 'Micro-Practice Capability Drills Library', 'Build 20 short, repeatable 5-minute behavioral exercises with immediate rubric feedback.', 5, 8800, 'sequential', ['Learning Experience Architect', 'Human Capability Researcher', 'UI Designer', 'Software Engineer'], ['Skill-drill & rubric architecture', 'Interactive web practice modules', 'Learner engagement & growth test'], 'microlearning practice drills'],
  ['Education & Learning', 'Peer Mentoring & Onboarding Ramp', 'Cut new-hire ramp time in half with clear 90-day milestones and buddy coaching.', 4, 6600, 'sequential', ['Learning Experience Architect', 'Organizational Development Consultant', 'Organizational Psychologist', 'Copywriter'], ['New-hire friction diagnosis', '30/60/90-day ramp & mentor kit', 'Retention & readiness scorecard'], 'onboarding mentoring ramp'],
  ['Education & Learning', 'K-12 STEM Hands-On Inquiry Lab Kit', 'Design safe, tactile classroom experiments paired with clear teacher facilitation guides.', 6, 9400, 'sequential', ['Learning Experience Architect', 'Hardware Prototype Architect', 'UX Researcher', 'Copywriter'], ['Grade-aligned inquiry design', 'Physical kit + teacher playbook', 'Classroom pilot & safety sign-off'], 'stem education classroom kit'],
  ['Education & Learning', 'Certification & Portfolio Exam System', 'Create a defensible work-sample certification that proves real applied mastery.', 7, 13200, 'sequential', ['Human Capability Researcher', 'Learning Experience Architect', 'Organizational Psychologist', 'Software Engineer'], ['Competency standard & grading rubric', 'Portfolio & defense portal', 'Psychometric calibration report'], 'certification portfolio exam'],
  ['Engineering & Hardware', 'Field Sensor & Environmental Monitoring Network', 'Deploy ruggedized air, water, or agricultural sensors with reliable calibration.', 8, 16000, 'sequential', ['Mechatronics Systems Engineer', 'Hardware Prototype Architect', 'Data Engineer', 'QA Tester'], ['Rugged enclosure & power design', 'Deployed sensor + alert dashboard', 'Field calibration & accuracy proof'], 'iot environmental sensors hardware'],
  ['Engineering & Hardware', 'Assistive & Adaptive Physical Device Prototype', 'Co-design ergonomic daily-living or mobility hardware directly with disabled users.', 9, 17500, 'sequential', ['Hardware Prototype Architect', 'UX Researcher', 'Patient Advocacy Specialist', 'Mechatronics Systems Engineer'], ['Co-design ergonomics & safety study', 'Working tactile prototypes', 'User comfort & durability validation'], 'assistive device adaptive hardware'],
  ['Engineering & Hardware', 'Cold-Chain Thermal Telemetry Upgrade', 'Ensure uninterrupted temperature verification for food or medical logistics.', 6, 12000, 'sequential', ['Supply Chain Resilience Director', 'Mechatronics Systems Engineer', 'Data Engineer', 'QA Tester'], ['Thermal excursion risk map', 'Sensor alerts & intervention SOP', 'Lane qualification verification'], 'cold chain thermal monitoring'],
  ['Engineering & Hardware', 'Automated Test Bench & QA Jig Build', 'Build a reliable end-of-line hardware test fixture to catch defects before shipping.', 5, 10200, 'sequential', ['Mechatronics Systems Engineer', 'Hardware Prototype Architect', 'Software Engineer', 'QA Tester'], ['Defect coverage specification', 'Physical test jig + logging app', 'Factory repeatability sign-off'], 'test jig hardware qa manufacturing'],
  ['Finance, Legal & Risk', 'Whistleblower & Speak-Up Channel Build', 'Establish a confidential, retaliation-proof reporting and independent investigation workflow.', 4, 7800, 'sequential', ['Technology and Privacy Counsel', 'Organizational Psychologist', 'Cybersecurity Analyst', 'Conflict Mediator'], ['Governance & anti-retaliation charter', 'Encrypted intake & triage workflow', 'Board oversight & staff launch'], 'whistleblower ethics speak up'],
  ['Finance, Legal & Risk', 'M&A Commercial & Tech Due Diligence', 'Independently verify architecture health, customer retention, and IP before acquisition.', 4, 12500, 'parallel', ['Distributed Systems Architect', 'Financial Controller', 'Cybersecurity Analyst', 'Technology and Privacy Counsel'], ['Code, cloud & security deep dive', 'Cohort economics & IP audit', 'Investment committee risk verdict'], 'due diligence m&a audit'],
  ['Finance, Legal & Risk', 'Fair Pay & Compensation Equity Audit', 'Analyze pay bands statistically and fix unexplained gaps transparently.', 5, 9200, 'sequential', ['Data Scientist', 'Financial Controller', 'Organizational Psychologist', 'Technology and Privacy Counsel'], ['Regression & job-leveling audit', 'Remediation budget & band design', 'Manager communication toolkit'], 'pay equity compensation audit'],
  ['Finance, Legal & Risk', 'Insurance & Claims Experience Modernization', 'Simplify stressful claim intake and transparent status updates with fair human escalation.', 7, 13800, 'sequential', ['Service Design Lead', 'UX Researcher', 'Software Engineer', 'Technology and Privacy Counsel'], ['Claimant pain & delay diagnosis', 'Clear self-serve + adjuster portal', 'Compliance & empathy QA sign-off'], 'insurance claims ux modernization'],
  ['Operations & Supply Chain', 'Circular Packaging & Waste Reduction Sprint', 'Eliminate excessive shipping materials and qualify recyclable packaging at scale.', 5, 8400, 'sequential', ['Supply Chain Resilience Director', 'Hardware Prototype Architect', 'Financial Controller', 'Social Impact Consultant'], ['Packaging waste & damage audit', 'Tested sustainable pack specs', 'Cost & carbon reduction report'], 'sustainable packaging logistics waste'],
  ['Operations & Supply Chain', 'Live Summit & Multi-Track Conference Ops', 'Plan run-of-show, accessibility, speaker care, and contingency safety for 1,000+ guests.', 6, 11000, 'parallel', ['Service Design Lead', 'Emergency Response Coordinator', 'Brand Identity Director', 'Community Development Manager'], ['Venue flow & accessibility plan', 'Run-of-show & safety protocols', 'Post-event debrief & impact summary'], 'conference operations event production'],
  ['Operations & Supply Chain', 'Global Contractor & Freelancer Ops Hub', 'Standardize briefs, IP assignment, milestone approvals, and prompt global payouts.', 5, 9200, 'sequential', ['Organizational Development Consultant', 'Technology and Privacy Counsel', 'Financial Controller', 'Service Design Lead'], ['Contractor friction & compliance map', 'Standard brief & approval workflow', 'Payout & quality scorecard'], 'contractor ops freelance workflow'],
  ['Community & Civic Impact', 'Youth Mentorship & Career Exploration Hub', 'Connect students with vetted practitioners, workshops, and capability discovery tools.', 6, 9600, 'sequential', ['Community Development Manager', 'Learning Experience Architect', 'UI Designer', 'Software Engineer'], ['Safeguarding & mentorship charter', 'Accessible matching & resource hub', 'Pilot school & mentor evaluation'], 'youth mentorship education nonprofit'],
  ['Community & Civic Impact', 'Local Small-Business Resilience Coalition', 'Organize shared digital storefronts, procurement access, and peer coaching for local shops.', 6, 9400, 'parallel', ['Community Development Manager', 'Strategic Decision Analyst', 'UI Designer', 'Growth Experimentation Lead'], ['Merchant pain & foot-traffic study', 'Shared neighborhood directory & tools', 'Merchant revenue & adoption review'], 'small business coalition local economy'],
  ['Community & Civic Impact', 'Public Transit Rider Experience Study', 'Shadow daily commuters, seniors, and wheelchair users to fix signage and transfer friction.', 5, 8600, 'sequential', ['UX Researcher', 'Service Design Lead', 'Accessibility Engineering Specialist', 'Community Development Manager'], ['Station & transfer field audit', 'Wayfinding & schedule clarity fixes', 'Transit authority implementation brief'], 'public transit rider ux accessibility'],
  ['Community & Civic Impact', 'Open Civic Data & Budget Transparency Portal', 'Make municipal spending, contracts, and performance understandable to every resident.', 6, 11400, 'sequential', ['Data Engineer', 'UI Designer', 'Copywriter', 'Software Engineer'], ['Open-data schema & plain glossary', 'Interactive public budget explorer', 'Resident usability & WCAG proof'], 'open data civic transparency budget'],
  ['Community & Civic Impact', 'Restorative Workplace & Community Mediation Lab', 'Train local facilitators and establish fair voluntary repair processes for disputes.', 5, 8800, 'sequential', ['Conflict Mediator', 'Learning Experience Architect', 'Community Development Manager', 'Social Impact Consultant'], ['Restorative protocol & safeguards', 'Facilitator training curriculum', 'Pilot evaluation & community handbook'], 'restorative justice mediation training'],
];

function buildSeed(
  category: string,
  name: string,
  summary: string,
  weeks: number,
  budgetUsd: number,
  order: 'sequential' | 'parallel',
  roleTitles: [string, string, string, string],
  delivs: [string, string, string],
  keywords: string,
  stages: [BlueprintRoleDef['stage'], BlueprintRoleDef['stage'], BlueprintRoleDef['stage'], BlueprintRoleDef['stage']],
  shares: [number, number, number, number],
): ProjectBlueprintSeed & { phases: ProjectPhaseDef[]; typicalBudgetCents: number; typicalWeeks: number } {
  const s = slug(name);
  const totalCents = budgetUsd * 100;
  const roles: BlueprintRoleDef[] = roleTitles.map((title, idx) => {
    const m = metaFor(title);
    const budgetCents = Math.max(50000, Math.round((totalCents * (shares[idx] / 100)) / 5000) * 5000);
    return {
      title,
      specialization: m.spec,
      budgetCents,
      responsibilities: m.resp,
      requirements: m.req,
      deliverables: m.deliv,
      stage: stages[idx],
    };
  });

  const edges: BlueprintEdgeDef[] = [
    { fromTitle: roles[0].title, toTitle: roles[1].title, label: 'Frames scope & context', kind: 'handoff' },
    { fromTitle: roles[1].title, toTitle: roles[2].title, label: 'Aligns design & build', kind: 'collaborates' },
    { fromTitle: roles[2].title, toTitle: roles[3].title, label: 'Delivers for verification', kind: 'verifies' },
    { fromTitle: roles[3].title, toTitle: roles[0].title, label: 'Confirms outcome readiness', kind: 'verifies' },
  ];

  const w1 = Math.max(1, Math.round(weeks * 0.25));
  const w2 = Math.max(w1 + 1, Math.round(weeks * 0.55));
  const w3 = Math.max(w2 + 1, Math.round(weeks * 0.85));
  const phases: ProjectPhaseDef[] = [
    {
      id: `${s}-p1`,
      name: '1. Discovery & Framing',
      window: `Weeks 1–${w1}`,
      ownerRoles: [roles[0].title, roles[1].title],
      tasks: ['Clarify core objectives, constraints, and non-goals', 'Audit existing workflows, risks, and stakeholder needs'],
      deliverables: [delivs[0]],
    },
    {
      id: `${s}-p2`,
      name: '2. Architecture & Design',
      window: `Weeks ${w1 + 1}–${w2}`,
      ownerRoles: [roles[1].title, roles[2].title],
      tasks: ['Shape concrete structures, prototypes, or operating models', 'Review assumptions and trade-offs with project sponsors'],
      deliverables: [roles[1].deliverables],
      dependsOn: '1. Discovery & Framing',
    },
    {
      id: `${s}-p3`,
      name: '3. Execution & Build',
      window: `Weeks ${w2 + 1}–${w3}`,
      ownerRoles: [roles[2].title, roles[0].title],
      tasks: ['Produce primary deliverables with iterative reviews', 'Document key reasoning, edge cases, and handoff notes'],
      deliverables: [delivs[1]],
      dependsOn: '2. Architecture & Design',
    },
    {
      id: `${s}-p4`,
      name: '4. Verification & Launch',
      window: `Weeks ${w3 + 1}–${Math.max(w3 + 1, weeks)}`,
      ownerRoles: [roles[3].title, roles[0].title],
      tasks: ['Independently verify quality, safety, and acceptance criteria', 'Complete final approval, handoff, and post-launch review'],
      deliverables: [delivs[2]],
      dependsOn: '3. Execution & Build',
    },
  ];

  const recommendedAdditions: RecommendedAdditionDef[] = [
    {
      title: 'Accessibility Engineering Specialist',
      specialization: 'Inclusive Quality & WCAG',
      reason: 'Verifies usability across assistive technologies and broad user needs.',
      budgetCents: 120000,
      deliverables: 'Accessibility conformance audit and prioritized fixes.',
      triggerKeywords: ['accessibility', 'wcag', 'public', 'healthcare', 'government'],
    },
    {
      title: 'Penetration Tester',
      specialization: 'Adversarial Security Verification',
      reason: 'Independently tests high-stakes permissions, payments, or data flows.',
      budgetCents: 180000,
      deliverables: 'Exploit verification report and remediation sign-off.',
      triggerKeywords: ['security', 'enterprise', 'payment', 'hipaa', 'bank', 'fintech'],
    },
    {
      title: 'AI Evaluation Specialist',
      specialization: 'AI Accuracy & Safety Evals',
      reason: 'Audits non-deterministic model outputs and establishes human override thresholds.',
      budgetCents: 160000,
      deliverables: 'Evaluation harness, failure report, and safety sign-off.',
      triggerKeywords: ['ai', 'llm', 'agent', 'copilot', 'model', 'automation'],
    },
  ];

  return {
    id: `bp-${s}`,
    slug: s,
    name,
    category,
    summary,
    workOrder: order,
    objectives: [`Deliver ${name.toLowerCase()} with clear accountability`, 'Map required human capabilities and quality checkpoints'],
    outcomes: [...delivs],
    roles,
    edges,
    recommendedAdditions,
    keywords: `${name} ${category} ${summary} ${keywords} ${roleTitles.join(' ')}`.toLowerCase(),
    phases,
    typicalBudgetCents: totalCents,
    typicalWeeks: weeks,
  };
}

export type ExtendedProjectBlueprint = ProjectBlueprintSeed & {
  phases: ProjectPhaseDef[];
  typicalBudgetCents: number;
  typicalWeeks: number;
};

export const PROJECT_TEMPLATES_CATALOG: ExtendedProjectBlueprint[] = (() => {
  const out: ExtendedProjectBlueprint[] = [];
  const seen = new Set<string>();

  for (const pack of CATEGORY_PACKS) {
    for (const item of pack.items) {
      const [name, summary, weeks, budgetUsd, order, roles, delivs, keywords] = item;
      const bp = buildSeed(pack.category, name, summary, weeks, budgetUsd, order, roles, delivs, keywords, pack.defaultStages, pack.defaultShares);
      if (seen.has(bp.slug)) continue;
      seen.add(bp.slug);
      out.push(bp);
    }
  }

  for (const item of SPECIALIZED_TEMPLATES) {
    const [category, name, summary, weeks, budgetUsd, order, roles, delivs, keywords] = item;
    const bp = buildSeed(category, name, summary, weeks, budgetUsd, order, roles, delivs, keywords, ['discover', 'design', 'build', 'verify'], [22, 26, 34, 18]);
    if (seen.has(bp.slug)) continue;
    seen.add(bp.slug);
    out.push(bp);
  }

  return out;
})();

export const TEMPLATE_CATEGORIES: string[] = [...new Set(PROJECT_TEMPLATES_CATALOG.map((t) => t.category))];
