// Human Advantage job database, part 1: technology, data, design, marketing, media and creative.
// Row format: existing|proposed|CODE|caps|ai|human|verify|daily|skills|flags
// CODE = kind (X existing, V evolved, N new) + emergence (A already exists, E emerging, S speculative)
//        + demand (1 low .. 4 very high) + horizon (1 2026–27, 2 2028–30, 3 2031+)
//        + level (e entry, i intermediate, s senior, p specialist, m manager, x executive)
// flags: r remote-friendly, f freelance-friendly, c career-changer-friendly, d no degree required
import type { IndustrySeed } from './humanJobsTypes.ts';

export const DATA_1: IndustrySeed[] = [
  {
    name: 'Software development', group: 'Technology',
    employers: 'Software companies, banks, SaaS start-ups, agencies, in-house IT teams',
    evidence: 'BLS/O*NET software developer & QA occupations; widespread AI coding-assistant adoption (GitHub, Stack Overflow developer surveys 2024–25); WEF Future of Jobs 2025',
    rows: `Software Engineer|AI-Assisted Software Engineer|VA43i|19,34,15,29|Generates code, tests, refactors, documentation|Architecture choices, requirement interpretation, owning production behaviour|Generated code for security, licensing and correctness|Reviews AI pull requests, designs systems, pairs with stakeholders on edge cases|System design, code review, testing, prompt/agent tooling|r,f
Web Developer|AI Integration and Product Quality Engineer|VE42i|33,34,21,27|Builds pages, components, integrations|Fitness for purpose, accessibility, integration with real business systems|Accessibility, performance, data flows, third-party risk|Integrates AI features, writes evaluation suites, fixes what generators get wrong|Web stack, testing, accessibility (WCAG), API integration|r,f,c
QA Tester|AI Output Assurance Engineer|VE42i|31,33,34,27|Generates and runs test cases, flags regressions|Deciding what "good" means; exploratory testing of novel behaviour|Non-deterministic AI outputs, eval datasets|Builds LLM eval harnesses, red-teams features, signs off releases|Exploratory testing, eval design, statistics basics|r,c
Tech Lead|Agentic Workflow Architect|VE32s|11,28,29,18|Executes multi-step coding tasks as agents|Decomposing work, permissions, rollback, cost control|Agent actions, permissions, audit logs|Designs agent pipelines, sets guardrails, reviews agent incident logs|Distributed systems, security, orchestration frameworks|r
Engineering Manager|Human-AI Engineering Team Lead|VE32m|45,7,15,8|Status reports, ticket triage, metrics|Team morale, career growth, hiring, accountability for delivery|Productivity claims from AI tools|Coaches engineers, decides where AI is allowed, owns delivery outcomes|People leadership, delivery management, AI tooling literacy|r
—|Code Provenance and Licensing Auditor|NE22p|35,37,54,32|Scans dependencies and snippet similarity|Legal interpretation of licence exposure, remediation decisions|AI-generated code origin and licence contamination|Audits repositories before M&A or release, advises legal teams|Open-source licensing, SCA tools, legal liaison|r,f
Site Reliability Engineer|Autonomous Operations Supervisor (SRE)|VE32s|36,20,22,48|Auto-remediates incidents, scales infrastructure|Deciding when to stop automation, human incident command|Automated remediation actions|Runs incident command, tunes auto-remediation limits, writes postmortems|Observability, incident command, cloud|r
Developer Advocate|Developer Trust and Community Lead|XA22i|49,6,44,7|Drafts tutorials and sample code|Credible voice to developers, honest feedback loop to product|Accuracy of technical content|Runs events, answers hard questions publicly, relays feedback|Communication, coding, community management|r,f,c
Product Owner|AI Feature Outcome Owner|VE32i|15,40,21,30|Writes user stories, analyses usage|Owning whether AI features help users and cause no harm|Real-world impact metrics|Defines success, reviews eval results, decides go/no-go|Product management, experimentation, AI evaluation|r
Junior Developer|AI Code Reviewer (Apprentice)|NE32e|34,19,33|Writes first drafts of code|Learning by reviewing, catching subtle bugs|AI suggestions in small changes|Reviews AI diffs with a mentor, writes tests, fixes bugs|Programming fundamentals, git, testing|r,c,d`,
  },
  {
    name: 'Artificial intelligence engineering', group: 'Technology',
    employers: 'AI labs, cloud providers, large enterprises, consultancies, governments',
    evidence: 'Job postings for AI red teamers, evaluators, and alignment roles at frontier labs (2023–26); NIST AI RMF 1.0; EU AI Act provisions on GPAI and high-risk systems',
    rows: `ML Engineer|Model Evaluation and Assurance Engineer|VA43p|31,33,34,18|Runs benchmarks, auto-grading|Choosing what to measure, interpreting failure, sign-off|Benchmark validity, contamination, real-world fit|Designs evals, reviews failure cases, writes model cards|ML, statistics, eval frameworks|r
—|AI Red Teamer|NA33p|19,18,38,27|Automated adversarial prompting|Creative attack ideation, judging real harm severity|Model behaviour under adversarial use|Attacks models, documents jailbreaks, advises mitigations|Security mindset, domain expertise, writing|r,f,c
Data Labeler|Expert AI Trainer (Domain RLHF)|VA42i|11,34,19|Pre-labels data|Expert preference judgment in medicine, law, code|Reward signal quality|Ranks and corrects model outputs in a specialist domain|Domain expertise, careful writing|r,f,c
—|AI Safety Researcher|NA33s|12,18,19,30|Automates experiments|Research agenda, interpreting risk|Safety claims|Runs interpretability/alignment experiments, publishes|ML research, maths|r
—|AI Incident Investigator|NE23p|38,30,14,32|Collects logs and traces|Root-cause analysis with human and organisational factors|Incident timelines|Investigates AI failures, writes public incident reports|Investigation, ML basics, writing|r,f
Prompt Engineer|AI Behaviour Designer|VE22i|41,25,21,24|Generates prompt variants|Defining intended persona, tone and refusals|Behaviour against policy|Writes system prompts and specs, tests behaviour with users|Writing, UX, evaluation|r,f,c
—|Human Feedback Program Manager|NE22m|45,33,17|Routes tasks to annotators|Annotator welfare, quality and fair pay|Annotator agreement and quality|Runs annotation vendor programs, audits quality|Operations, quality management|r
—|Model Behaviour Policy Specialist|NE32p|12,13,23,37|Classifies content|Writing behaviour policy for edge cases across cultures|Policy consistency|Drafts model usage policies and edge-case rulings|Policy, ethics, cross-cultural knowledge|r
—|AI Agent Supervisor|NS33i|39,20,36,27|Agents act autonomously in software|Approving high-impact actions, interrupting agents|Agent action logs and approvals|Monitors fleets of agents, approves payments/deletions, handles exceptions|Ops, domain process, tooling|r,c
—|Frontier AI Compliance Lead|NE22x|14,37,16,18|Generates documentation|Owning regulatory obligations for model providers|Technical documentation, systemic-risk evaluations|Leads compliance for GPAI obligations and audits|AI regulation, risk, leadership|r`,
  },
  {
    name: 'Cybersecurity', group: 'Technology',
    employers: 'MSSPs, banks, governments, critical infrastructure, tech firms',
    evidence: 'NICE Workforce Framework (NIST SP 800-181); (ISC)² workforce studies on the talent gap; AI-driven SOC tools widely deployed',
    rows: `Cybersecurity Analyst|AI Security Assurance and Incident Response Specialist|VA43i|36,20,27,14|Triage alerts, correlate logs, draft reports|Containment decisions, legal/regulator notification, attacker intent|AI triage verdicts and false negatives|Leads incidents, overrides automated containment, briefs executives|SOC tools, DFIR, communication|r
Penetration Tester|AI System Penetration Tester|VE33p|19,38,27|Automated scanning and exploit suggestion|Creative chaining, scope ethics, impact judgment|Exploitability in context|Tests LLM apps (prompt injection, data leakage), reports findings|Offensive security, ML security|r,f
—|Deepfake Fraud Response Specialist|NE32p|35,38,6|Detects synthetic voice/video signals|Verifying identity via out-of-band human checks|Payment and identity requests|Investigates CEO-fraud and voice-clone cases, trains staff|Fraud investigation, media forensics|r
CISO|Chief AI Security and Risk Officer|VE22x|14,16,18,30|Risk dashboards|Accountability to the board and regulators|Control effectiveness|Owns AI security posture, budgets, board reporting|Security leadership, governance|r
Security Awareness Trainer|Human Risk Manager|VE22i|24,44,1|Personalised phishing simulations|Changing behaviour and culture without shaming|Behaviour change outcomes|Coaches teams, designs culture programs|Training, psychology, security basics|r,f,c
Digital Forensics Examiner|Digital Evidence and AI Forensics Examiner|VA32p|54,31,38,14|Automated artefact parsing|Court-admissible testimony, chain of custody|Evidence integrity|Images devices, testifies in court|Forensics tools, legal process|f
—|AI Supply Chain Security Auditor|NE23p|31,33,18|SBOM generation, model scanning|Vendor trust decisions|Third-party models and datasets|Audits model provenance, poisoning risk|Supply-chain security, ML basics|r,f
Security Operations Centre Tier 1|AI Alert Validation Analyst|VE32e|31,34,27|Auto-closes routine alerts|Validating escalations, catching novel attacks|AI-closed alerts sample|Reviews AI verdicts, escalates anomalies|Networking, SIEM, curiosity|r,c,d`,
  },
  {
    name: 'IT infrastructure and cloud computing', group: 'Technology',
    employers: 'Cloud providers, enterprises, MSPs, data centres',
    evidence: 'O*NET network/system admin occupations; AIOps adoption; data-centre construction boom tied to AI demand (IEA 2024–25 electricity reports)',
    rows: `System Administrator|AIOps Automation Supervisor|VE32i|36,20,27|Self-healing scripts, patching|Change approval, outage judgment|Automated changes|Approves changes, handles failures automation cannot|Linux, cloud, scripting|r,c
Data Centre Technician|AI Data Centre Field Technician|VA42e|46,36,47|Monitoring and predictive maintenance|Physical repair, cooling, cabling under pressure|Hardware fault diagnosis|Swaps GPUs, manages liquid cooling, responds on-site|Electrical/mechanical basics, safety|d,c
IT Help Desk|Complex IT Resolution Specialist|VE32e|5,1,27,47|Tier-0 chatbots resolve password resets|Frustrated users, unusual failures|Bot resolution quality|Handles escalations, coaches users, improves bot knowledge|Troubleshooting, empathy, ITSM|r,c,d
Cloud Architect|Cloud Cost and AI Capacity Strategist|VE32s|29,18,15|Rightsizing recommendations|Trade-offs between cost, risk and capability|Spend forecasts|Plans GPU capacity and AI spend, negotiates with vendors|FinOps, cloud architecture, negotiation|r,f
IT Manager|Enterprise AI Platform Owner|VE32m|16,14,45|Provisioning automation|Who gets which AI, data access, accountability|Access controls|Runs internal AI platform, policies and support|IT governance, vendor management|r
—|Sovereign AI Infrastructure Officer|NS23x|23,37,18|—|National/data-residency obligations, geopolitical risk|Data residency compliance|Oversees sovereign compute and residency compliance|Policy, infrastructure, security|—
Network Engineer|Network Resilience Engineer|VA22i|36,18,48|Intent-based networking|Designing for failure, outages|Automated config pushes|Designs, tests failover, leads outage response|Networking, automation|r`,
  },
  {
    name: 'Data science and analytics', group: 'Technology',
    employers: 'All sectors: retail, finance, health, government, consultancies',
    evidence: 'BLS data scientist outlook; natural-language BI tools broadly available; WEF lists big-data specialists among fastest-growing roles (2025)',
    rows: `Data Analyst|Decision Analyst (AI-Augmented)|VA43i|19,21,25,30|Writes SQL, builds dashboards, summarises trends|Framing the right question, interpreting for decision-makers|Generated queries and numbers|Validates AI analyses, presents recommendations, owns metric definitions|SQL, statistics, storytelling|r,f,c
Data Scientist|Causal Inference and Experimentation Lead|VA33s|19,30,11|Model fitting, AutoML|Study design, causal claims, ethics|Experimental validity|Designs experiments, signs off on causal conclusions|Statistics, experimentation|r,f
—|Data Quality and Lineage Steward|NA32i|33,34,54|Anomaly detection on pipelines|Business meaning, ownership of definitions|Lineage and accuracy|Owns data definitions, resolves quality incidents|Data governance, SQL|r,c
—|Synthetic Data Validator|NE23p|31,34,18|Generates synthetic data|Judging representativeness and privacy|Fidelity and privacy leakage|Validates synthetic datasets before use|Statistics, privacy|r,f
BI Developer|Metrics Governance Owner|VE22i|17,33,21|Auto-generates dashboards|One version of truth, metric disputes|Metric definitions|Arbitrates metric definitions across teams|BI tools, facilitation|r
—|Algorithmic Fairness Analyst|NA32p|12,13,31,23|Computes fairness metrics|Choosing fairness definitions, stakeholder trade-offs|Disparate impact|Audits models for bias, writes reports|Statistics, ethics, law basics|r,f
Survey Researcher|Human Insight Researcher|VE22i|5,24,10|Synthetic respondents and auto-coding|Real voices, validating against synthetic personas|Synthetic vs real findings|Runs interviews, checks AI summaries against transcripts|Qual research, interviewing|r,f,c`,
  },
  {
    name: 'UX/UI and product design', group: 'Creative',
    employers: 'Tech companies, agencies, banks, governments (digital services)',
    evidence: 'Generative UI tools (Figma AI, v0 etc.) mainstream; accessibility regulation (European Accessibility Act, in force June 2025)',
    rows: `Web Designer|AI Product Experience Strategist|VE42i|21,10,42,15|Generates layouts and full sites|Business objectives, usability, accessibility, owning final experience|Usability and accessibility|Runs research, selects and refines AI designs, manages stakeholders|UX research, design systems, facilitation|r,f,c
UX Researcher|Human Behaviour Researcher|VA33i|5,24,10,40|Synthesises transcripts, synthetic users|Field research, empathy with real users|Synthetic-user findings vs real|Interviews, observes, validates assumptions|Research methods, empathy|r,f,c
UI Designer|Design System Curator|VE32i|42,33,41|Generates components|Consistency, brand taste, quality bar|Generated UI against system|Curates component libraries, reviews generated screens|Design systems, front-end basics|r,f
—|Conversational Experience Designer|NA33i|5,24,41|Generates dialogue|Persona, tone, failure recovery, escalation to humans|Conversation quality|Designs chat/voice flows and hand-offs|Writing, UX, linguistics|r,f,c
Accessibility Specialist|Accessibility Assurance Lead|VA43p|1,31,37,10|Automated WCAG checks|Lived-experience testing, legal compliance|Real usability for disabled users|Audits products with disabled testers, signs reports|WCAG, assistive tech, law|r,f,c
—|AI Interaction Ethics Designer|NE22p|12,13,24|—|Avoiding dark patterns and manipulative AI|Persuasion and dependency risks|Reviews AI features for manipulation and over-reliance|Ethics, UX, psychology|r
Design Director|AI Creative Design Director|VE32x|41,42,45|Mass variation|Vision, taste, team leadership|Brand consistency|Sets direction, critiques AI and human work|Leadership, design craft|r
Service Designer|Human-Centred Service Designer|VA32i|10,28,21,49|Maps journeys from data|Designing services across people, policy and tech|Service outcomes|Runs co-design workshops, redesigns services|Service design, facilitation|r,f,c`,
  },
  {
    name: 'Digital marketing', group: 'Creative',
    employers: 'Brands, agencies, e-commerce, start-ups',
    evidence: 'Generative AI content tools widely adopted in marketing (industry surveys 2024–25); platform AI-disclosure rules (Meta, YouTube, TikTok)',
    rows: `Marketing Manager|AI Growth and Strategy Director|VE32m|11,29,30,45|Campaign generation, targeting, bidding|Positioning, brand risk, budget accountability|Claims, targeting fairness|Sets strategy, approves AI campaigns, owns ROI|Strategy, analytics, leadership|r
Content Writer|Brand Voice Editor|VA32i|42,32,41|Drafts content at scale|Voice, accuracy, original insight|Facts and claims|Edits AI drafts, interviews experts, keeps voice|Editing, research|r,f,c,d
Social Media Manager|Community and Creator Relations Manager|VE32i|49,7,6|Schedules, drafts posts, replies|Real relationships with creators and community|Brand safety|Builds community, manages creator partnerships, handles crises|Community management, negotiation|r,f,c,d
Email Marketer|Lifecycle Personalisation Ethicist|VS22i|12,24,37|Hyper-personalised sends|Consent, avoiding manipulation|Consent and frequency|Designs lifecycle programs within consent limits|CRM, privacy law|r,f
—|AI Marketing Compliance Reviewer|NE32p|37,32,13|Flags risky claims|Legal sign-off on claims and disclosures|Ad claims, AI-generated imagery disclosure|Reviews campaigns for truthfulness and disclosure|Advertising law, attention to detail|r,f,c
Performance Marketer|Marketing Experiment Owner|VE32i|19,40,11|Auto-bidding, creative testing|Incrementality, trusting the right signals|Attribution claims|Designs lift tests, challenges platform metrics|Analytics, experimentation|r,f
—|Influencer Authenticity Auditor|NS22p|35,32,38|Detects fake followers|Judging authenticity and disclosure|Synthetic influencers and paid claims|Audits influencer partnerships before contracts|Social analytics, investigation|r,f`,
  },
  {
    name: 'Advertising', group: 'Creative',
    employers: 'Agencies, brands, media owners',
    evidence: 'Agency holding companies investing in generative production platforms; C2PA content credentials adopted by major tech/media firms',
    rows: `Copywriter|Creative Concept Lead|VE32i|41,42,44|Generates copy variants|The big idea, cultural relevance|Cultural sensitivity|Develops concepts, selects and sharpens AI lines|Copywriting, cultural awareness|r,f,c
Art Director|AI Creative Director|VE32s|41,42,45|Generates imagery|Vision, rights, taste|Image rights and likeness|Directs AI and human production, approves output|Art direction, IP basics|r,f
Account Manager|Client Trust Partner|VA32i|6,7,43,10|Reports, status updates|Relationship, reading client needs|Client satisfaction|Manages client relationships, renegotiates scope|Account management, negotiation|c
Media Buyer|Media Investment Strategist|VE22i|43,18,19|Programmatic buying|Negotiating deals, brand safety calls|Placement quality|Negotiates with publishers, audits placements|Negotiation, media analytics|r
—|Synthetic Talent and Likeness Rights Manager|NE23p|37,43,13|Generates digital doubles|Consent, compensation, contract terms|Likeness use against contracts|Manages licensing of AI likeness and voice|Contracts, talent relations|r,f
Producer|AI Production Producer|VE32i|47,16,33|Automates asset versioning|Budgets, schedules, quality, sign-off|Final deliverables|Coordinates AI pipelines and human crews|Production management|f,c`,
  },
  {
    name: 'SEO and search', group: 'Creative',
    employers: 'Publishers, e-commerce, agencies',
    evidence: 'AI search answers (Google AI Overviews, ChatGPT search, Perplexity) reshaping traffic; industry discussion of "GEO"/AI visibility',
    rows: `SEO Specialist|AI Search Visibility Strategist|VE42i|29,19,21|Keyword research, content generation|Strategy for AI answer engines, credibility signals|Traffic attribution|Optimises for AI answers, builds authority|SEO, analytics, content|r,f,c,d
Content Strategist|Expertise and Authority Editor|VE22i|32,17,41|Generates content|Real expertise, first-hand experience signals|Expert claims|Commissions expert content, verifies credentials|Editing, subject expertise|r,f
—|AI Answer Accuracy Monitor|NS22i|32,31,35|Tracks AI mentions|Correcting misinformation about a brand|AI-generated brand answers|Monitors and corrects how AI systems describe a brand|Research, PR|r,f,c
Link Builder|Digital PR and Relationships Specialist|VE22i|7,44,6|Outreach drafting|Real journalist relationships|Coverage quality|Pitches journalists, builds relationships|PR, writing|r,f,c,d
Technical SEO|Search and Structured Data Engineer|VA22i|33,34|Audits sites|Interpreting changes, prioritising fixes|Crawlability and schema|Fixes technical issues, monitors changes|Web tech, SEO|r,f`,
  },
  {
    name: 'Journalism and publishing', group: 'Creative',
    employers: 'News organisations, publishers, fact-checkers, platforms',
    evidence: 'IFCN fact-checking network; newsroom AI guidelines (AP, Reuters); C2PA; Reuters Institute Digital News Report 2024–25 on audience trust in AI news',
    rows: `Reporter|Investigative and On-the-Ground Reporter|VA33i|38,22,6,17|Summarises documents, transcribes|Sources, presence, accountability for stories|Every claim and quote|Interviews sources, attends events, files verified stories|Reporting, ethics, verification|f,c
Fact Checker|Verification and Provenance Editor|VA42i|32,35,54,31|Search, image reverse lookup|Final verification call|Images, video, quotes, documents|Verifies user content, AI imagery, viral claims|OSINT, forensics, judgment|r,f,c
—|Synthetic Media Authenticity Investigator|NE33p|35,38,54|Detection model scores|Combining forensics, context and sourcing|Suspected deepfakes|Investigates suspect media, publishes findings|Media forensics, OSINT|r,f
Editor|AI Newsroom Standards Editor|VE32s|17,13,32|Drafts, headlines, summaries|Standards, corrections, AI-use policy|AI-assisted content|Enforces AI policy, approves AI-assisted copy|Editing, ethics|r
Book Editor|Acquisitions and Author Development Editor|VA22s|42,7,41|Manuscript screening|Taste, author relationships|Originality|Develops authors, decides what to publish|Editorial taste, negotiation|r,f
Translator|Transcreation and Cultural Adaptation Specialist|VA32i|23,42,32|Machine translation|Cultural nuance, legal accuracy, voice|MT output quality|Post-edits MT, adapts marketing/literary text|Languages, cultural expertise|r,f,c,d
—|Audience Trust Editor|NE22i|6,5,49|Analyses comments|Explaining editorial choices, rebuilding trust|Corrections transparency|Responds to readers, explains AI use|Communication, journalism|r
Proofreader|Publication Quality Assurance Editor|VE22e|34,33|Grammar and style checks|Final accuracy pass|Facts, names, numbers|Checks final proofs for subtle errors|Detail orientation|r,f,c,d`,
  },
  {
    name: 'Film and entertainment', group: 'Creative',
    employers: 'Studios, streamers, game studios, live-event companies',
    evidence: 'SAG-AFTRA 2023 TV/theatrical contract AI provisions and 2024–25 video game agreement; WGA 2023 MBA AI terms',
    rows: `Film Director|Director (Human-AI Production)|VA22s|41,45,42|Previs, generative shots|Performance, vision, ensemble leadership|Final cut|Directs actors and AI-assisted VFX|Directing, storytelling|f
VFX Artist|AI VFX Supervisor|VE32p|42,33,41|Generates and composites shots|Shot quality, continuity|Generated shots|Supervises AI pipelines, fixes artefacts|VFX tools, compositing|r,f
Actor|Performer (with Digital Likeness Rights)|VA32i|4,1,41|Digital doubles|Live performance and consent over likeness|Likeness use|Performs, negotiates AI clauses|Acting, contract awareness|f,c,d
—|Digital Likeness Consent Manager|NE23p|37,6,14|Tracks likeness use|Consent, compensation, compliance with union terms|Use of performer replicas|Administers consent and payments for digital replicas|Contracts, rights management|r
Screenwriter|Story Architect|VA22i|41,24,42|Generates drafts|Original voice, emotional truth|Originality and credit|Writes and rewrites, leads writers' room|Writing craft|r,f
Live Event Producer|Live Experience Producer|XA32i|47,48,36,49|Ticketing, logistics|In-room experience, safety, improvisation|Crowd safety|Runs events, handles live problems|Production, safety|f,c,d
Game Designer|Player Experience Director|VE22s|41,42,24|Procedural content, NPC dialogue|Fun, fairness, community|Balance and content safety|Designs systems, playtests with humans|Game design, analytics|r
Stunt Performer|Stunt Coordinator|XA21p|46,36,48|Previs|Physical safety and performance|Rig safety|Designs and performs stunts safely|Physical skill, safety|f,d`,
  },
  {
    name: 'Photography', group: 'Creative',
    employers: 'Media, brands, families, events, e-commerce',
    evidence: 'Generative image tools widely used for stock/product imagery; demand for authentic event and documentary photography persists (BLS photographer occupation)',
    rows: `Event Photographer|Event and Life-Moment Photographer|XA32i|4,48,22,46|Auto-culling and editing|Being present, putting people at ease|Authenticity|Shoots weddings/events, edits with AI|Photography, people skills|f,c,d
Product Photographer|AI Visual Content Producer|VE32i|42,41,33|Generates product imagery|Accuracy of product representation|Product fidelity|Shoots base images, directs generated variants|Photography, gen-AI tools|r,f,c
Photojournalist|Verified Documentary Photographer|VA22i|54,22,17|—|Presence, provenance, ethics|Capture provenance (C2PA)|Documents events with signed capture|Photojournalism, ethics|f
Retoucher|Image Integrity Editor|VE22i|35,33,17|Automated retouching|Ethical limits on manipulation|Edits disclosure|Retouches within ethics policies|Retouching, ethics|r,f,d
—|Image Provenance Specialist|NE22p|35,54,31|Metadata reading|Attesting origin of images|Image origin|Verifies images for publishers, insurers, courts|C2PA, forensics|r,f`,
  },
];
