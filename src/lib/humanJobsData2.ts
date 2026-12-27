// Human Advantage job database, part 2: finance, business, built environment, industry, mobility, consumer.
// Row format documented in humanJobsData1.ts.
import type { IndustrySeed } from './humanJobsTypes.ts';

export const DATA_2: IndustrySeed[] = [
  {
    name: 'Accounting', group: 'Finance & Business',
    employers: 'Audit firms, corporates, SMEs, public sector',
    evidence: 'Statutory audit requires licensed auditors (CPA/ACCA/CA); PCAOB/IAASB standards; Big Four AI audit tooling announcements (2023–25)',
    rows: `Accountant|AI Financial Control and Assurance Specialist|VE42i|31,33,37,14|Bookkeeping, reconciliations, close automation|Judgments on estimates, controls, sign-off|AI-posted entries, reconciliations|Reviews exceptions, tests controls, signs off close|Accounting, controls, ERP + AI tools|r,f
External Auditor|AI-Assisted Statutory Auditor|VA33s|14,51,31,19|Full-population testing, anomaly detection|Audit opinion, professional scepticism|Management estimates, AI evidence|Plans audits, challenges management, signs opinions|CPA/ACCA, audit standards|—
—|Algorithm and AI Systems Auditor|NE33p|31,37,39,14|Logs and model documentation|Independent assurance opinion on AI systems|AI controls, bias, governance|Audits AI systems against ISO 42001 / regulations|Audit, AI governance, ML basics|r,f
Bookkeeper|Small Business Finance Partner|VE32e|6,7,21|Auto-categorisation|Advising owners, fixing messy reality|Categorisation errors|Reviews AI books, advises SME owners|Bookkeeping, communication|r,f,c,d
Tax Preparer|Tax Advisor and Representative|VA32i|14,51,37,6|Return preparation|Representation before tax authority, judgment on positions|Positions taken|Advises on complex situations, represents clients|Tax law, EA/CPA|r,f,c
Forensic Accountant|Forensic Accountant and Fraud Investigator|XA32p|38,34,54|Pattern detection|Testimony, investigation, intent|Fraud evidence|Investigates fraud, testifies|Forensic accounting, CFE|f
Controller|Finance Process Owner (Automated Close)|VE22m|16,33,39|Automated close|Owning numbers and controls|Automated workflows|Owns close process and control design|Accounting leadership, automation|r
—|ESG and Sustainability Assurance Specialist|NA32p|31,37,40|Data collection|Assurance over sustainability claims|Emissions and ESG data|Assures CSRD/ISSB disclosures|Assurance, sustainability standards|r,f`,
  },
  {
    name: 'Banking', group: 'Finance & Business',
    employers: 'Retail and commercial banks, fintechs, credit unions',
    evidence: 'Model risk management guidance (US SR 11-7; UK PRA SS1/23); EU AI Act lists creditworthiness assessment as high-risk; CFPB adverse-action explanation requirements',
    rows: `Loan Officer|Credit Decision Reviewer|VE32i|11,39,12,14|Automated underwriting|Overrides, fairness, explaining denials|Automated credit decisions|Reviews edge cases, handles appeals|Credit analysis, fair-lending law|c
—|Automated Decision Appeals Specialist (Credit)|NE32i|5,39,12,13|Generates decisions and reasons|Fair reconsideration by a human|Contested decisions|Reviews customer appeals of automated decisions|Credit, regulation, empathy|r,c
Model Validator|AI Model Risk Manager|VA43p|31,18,19,14|Monitoring and testing tooling|Independent challenge and approval|Models incl. LLMs|Validates models, approves use|Quant, MRM, regulation|r
Relationship Manager|Trusted Banking Relationship Manager|VA32i|6,7,43|Next-best-action suggestions|Relationships, complex lending, trust|Advice suitability|Manages business clients, structures deals|Banking, sales, relationships|c
Fraud Analyst|Fraud and Scam Victim Specialist|VE32i|1,38,35|Fraud scoring|Supporting scam victims, investigating|Fraud alerts|Investigates, supports victims of APP/deepfake scams|Investigation, empathy|r,c,d
Compliance Officer (AML)|AML Investigations Lead|VA32s|38,37,14|Transaction monitoring|SAR decisions, investigation|Alerts|Investigates suspicious activity, files reports|AML, investigation|r
Bank Teller|Branch Financial Wellbeing Advisor|VE21e|1,5,6|Self-service|Vulnerable customers, financial inclusion|Customer understanding|Helps vulnerable/elderly customers, digital inclusion|Customer service, banking basics|c,d
—|Responsible AI Officer (Banking)|NE32x|14,13,37|Dashboards|Accountability for AI use under conduct rules|AI inventory and controls|Leads bank AI governance|Risk, regulation, leadership|—`,
  },
  {
    name: 'Investment management', group: 'Finance & Business',
    employers: 'Asset managers, hedge funds, pension funds, family offices',
    evidence: 'CFA Institute research on AI in investment; fiduciary duty frameworks; regulators (SEC, FCA) scrutiny of AI-washing claims (2024)',
    rows: `Equity Analyst|Investment Judgment Analyst|VE32i|11,19,29|Research summaries, models|Thesis, management assessment, conviction|Model outputs and data|Meets management, builds conviction, challenges consensus|Finance, valuation|r
Portfolio Manager|Portfolio Manager (AI-Augmented)|VA22s|16,14,18|Signals and optimisation|Fiduciary decisions, risk ownership|Strategy behaviour|Decides allocations, explains performance to clients|CFA, risk|—
Quant Researcher|Quant Model Governance Lead|VE22s|18,31,19|Strategy generation|Overfitting judgment, model approval|Backtests|Approves strategies, monitors regime shifts|Quant, statistics|r
Investor Relations|Investor Trust Officer|VA22s|6,44,17|Drafts reports|Credibility with investors|Disclosures|Leads investor meetings, owns disclosures|Finance, communication|—
—|AI-Washing Claims Reviewer|NE22p|32,37,17|—|Testing AI claims in products and filings|Marketing claims about AI|Reviews fund/company AI claims|Compliance, tech literacy|r,f
Stewardship Analyst|Stewardship and Engagement Lead|VA22i|43,12,7|Voting recommendations|Engagement with companies|Proxy recommendations|Engages boards, votes proxies|ESG, governance|r`,
  },
  {
    name: 'Insurance', group: 'Finance & Business',
    employers: 'Insurers, brokers, MGAs, reinsurers, loss adjusters',
    evidence: 'NAIC model bulletin on AI use by insurers (2023); EU AI Act lists life/health insurance pricing as high-risk; claims automation adoption',
    rows: `Claims Adjuster|Complex Claims and Field Adjuster|VE32i|38,22,1,46|Automated claims triage and settlement|Site inspection, disputes, empathy at loss|Fraud and damage estimates|Inspects losses, handles disputed and catastrophe claims|Adjusting licence, empathy|c,d
Underwriter|Underwriting Judgment Specialist|VE32i|11,18,27|Automated pricing|Unusual risks, broker relationships|Pricing model outputs|Underwrites complex risks, overrides models|Underwriting, risk|r
Insurance Broker|Risk Advisor and Broker|VA32i|6,7,43|Quote comparison|Advice, claims advocacy|Coverage adequacy|Advises clients, negotiates terms, advocates in claims|Licence, negotiation|f,c
—|AI Liability Underwriter|NE23p|18,29,19|—|Pricing novel AI failure risks|AI risk exposures|Underwrites AI errors & omissions cover|Underwriting, AI literacy|r
Actuary|Pricing Fairness Actuary|VE22p|12,31,51|Pricing models|Fairness and regulatory justification|Proxy discrimination|Signs off pricing, tests for unfair discrimination|Actuarial exams, ethics|r
Loss Adjuster|Catastrophe Response Adjuster|XA32i|46,47,1|Satellite/drone damage assessment|On-site verification, policyholder support|Remote assessments|Deploys to disasters, validates aerial assessments|Adjusting, resilience|c,d
Claims Handler|Vulnerable Customer Claims Specialist|VE22e|1,9,5|Straight-through processing|Bereavement and hardship cases|Fair outcomes|Handles sensitive claims|Empathy, communication|r,c,d`,
  },
  {
    name: 'Financial advisory', group: 'Finance & Business',
    employers: 'Wealth managers, independent advisors, banks, robo-advisors (hybrid)',
    evidence: 'Robo-advice hybrid models; fiduciary and suitability rules (Reg BI, FCA Consumer Duty 2023); CFP Board certifications',
    rows: `Financial Advisor|Hybrid Financial Planner|VA32i|6,7,1,14|Portfolio construction, planning simulations|Behavioural coaching, life decisions, suitability|Plan assumptions|Coaches clients through life events, signs advice|CFP, communication|r,f,c
—|Financial Therapist|NE22p|1,9,24|—|Emotional relationship with money|—|Combines counselling with financial planning|Counselling, finance|r,f,c
Paraplanner|AI Paraplanner and Advice Checker|VE32e|31,37,33|Drafts reports|Checking suitability and accuracy|Advice documents|Checks AI-drafted advice files|Planning basics, compliance|r,c
Estate Planner|Family Wealth and Legacy Advisor|VA22s|6,8,23,12|Document drafting|Family conflict, values, legacy|Plan fit|Facilitates family meetings, coordinates professionals|Estate law/planning, facilitation|f
—|Elder Financial Protection Advocate|NE22i|1,38,6|Anomaly detection|Protecting vulnerable elders from scams|Suspicious transactions|Supports elders, liaises with banks|Finance, social work|c`,
  },
  {
    name: 'Management consulting', group: 'Finance & Business',
    employers: 'Consultancies, corporates, governments',
    evidence: 'Major consultancies publicly deploying internal gen-AI tools; consulting demand for AI transformation advice (firm annual reports 2024–25)',
    rows: `Management Consultant|AI Transformation Consultant|VA43i|29,28,44,8|Research, slides, analysis|Organisational change, stakeholder buy-in|Business cases|Leads transformation programs, aligns executives|Strategy, change management|r,f,c
Strategy Analyst|Strategic Insight Synthesiser|VE32e|29,19,25|Desk research, benchmarking|Synthesis and the "so what"|Data sources|Validates research, builds arguments|Analysis, writing|r,f,c
—|AI Workforce Transition Strategist|NE33s|30,24,45,1|Task-exposure analysis|Redesigning jobs fairly, reskilling plans|Workforce impact claims|Redesigns roles, plans redeployment|HR, org design, change|r,f
—|AI Value Realisation Auditor|NE22p|40,19,31|Usage telemetry|Proving AI investment delivered value|ROI claims|Audits AI programs for real outcomes|Finance, analytics|r,f
Change Manager|Human Adoption and Change Lead|VA32i|24,44,5,45|Comms drafting|Resistance, trust, culture|Adoption reality|Coaches teams through AI adoption|Change management (Prosci etc.)|r,f,c
—|Fractional Chief AI Officer|NE32x|16,29,45|—|Accountable AI leadership for SMEs|AI roadmap|Advises SMEs part-time on AI strategy|Leadership, AI literacy|r,f`,
  },
  {
    name: 'Business operations', group: 'Finance & Business',
    employers: 'All medium and large organisations',
    evidence: 'Process mining and RPA/agent platforms adoption; ISO/IEC 42001 AI management system certification (2023)',
    rows: `Operations Manager|Human Oversight Operations Manager|VE32m|39,36,16,27|Automated workflows|Exceptions, accountability, staff|Automated decisions in operations|Monitors automation, handles exceptions, owns SLAs|Ops management, process|c
Project Manager|AI Workflow and Outcome Accountability Manager|VE32i|15,45,8,30|Planning, status, risk logs|Stakeholders, conflict, delivery ownership|Plans and AI status reports|Leads delivery, resolves conflicts|PM, facilitation|r,f,c
Administrative Assistant|Executive Operations Partner|VE31e|10,21,6|Scheduling, email triage|Judgment about priorities and people|Delegated actions|Manages complex priorities, gatekeeps, handles sensitive matters|Organisation, discretion|r,c,d
Business Analyst|Process and Automation Analyst|VE32i|21,27,29|Process discovery|Exceptions and human factors|Process maps|Designs automation with exceptions in mind|BA, process mining|r,f,c
—|AI Governance Officer|NA43s|14,37,13,39|Inventory and documentation|Policy, approvals, accountability|AI use cases and risks|Runs AI register, approvals, training|AI governance (AIGP), risk|r
Procurement Officer|AI Vendor Risk and Procurement Specialist|VE32i|18,43,37|Spend analytics|Vendor due diligence, contract terms|AI vendor claims|Assesses AI vendors, negotiates|Procurement, risk|r
Office Manager|Workplace Experience Manager|VE22e|49,10,47|Facility booking|Culture, in-person experience|—|Runs workplace and culture|Organisation, hospitality|c,d`,
  },
  {
    name: 'Sales', group: 'Finance & Business',
    employers: 'B2B software, industrial, pharma, services firms',
    evidence: 'AI SDR/outreach tools widely adopted; LinkedIn and sales-research reports on buyer trust and human interaction in complex sales',
    rows: `Sales Development Rep|AI Pipeline Orchestrator|VE32e|7,21,27|Prospecting and outreach at scale|Qualifying real intent, first human conversation|Outreach quality|Supervises AI outreach, books qualified meetings|Sales basics, CRM|r,c,d
Account Executive|Complex Deal Strategist|VA32i|43,44,6,28|Proposals, research|Negotiation, trust, multi-stakeholder deals|Proposal claims|Runs negotiations, maps buying committees|Negotiation, solution selling|r,c
Key Account Manager|Strategic Relationship Owner|VA32s|7,6,30|Account health scoring|Long-term partnerships|Account plans|Owns key accounts, executive relationships|Account management|c
Sales Engineer|Technical Trust Advisor|VA32p|6,21,19|Demo automation|Credible technical answers, fit|Technical claims|Scopes solutions honestly, runs pilots|Domain tech, communication|r
—|AI Sales Ethics and Claims Reviewer|NS22p|17,37,32|—|Truthfulness of AI-generated sales claims|Outbound claims|Audits AI sales messaging|Compliance, sales|r,f
Field Sales Rep|Field Relationship Representative|VA22i|7,22,46|Route planning|In-person trust, local knowledge|—|Visits clients, demonstrates products|Sales, driving licence|c,d`,
  },
  {
    name: 'Customer success', group: 'Finance & Business',
    employers: 'SaaS, telecoms, utilities, retailers',
    evidence: 'Large-scale deployment of AI agents in contact centres; Gartner and industry reports on customers preferring human options for complex issues',
    rows: `Customer Support Agent|Complex Customer Resolution Specialist|VE42e|1,5,8,27|Resolves routine tickets via AI agents|Complex, emotional, and exception cases|AI resolutions sampled|Handles escalations, fixes root causes|Empathy, product knowledge|r,c,d
Customer Success Manager|Customer Outcome Partner|VA32i|7,6,40,10|Health scores, playbooks|Driving real outcomes, renewals|Outcome claims|Runs business reviews, rescues at-risk accounts|CS, consulting|r,c
—|AI Agent Conversation Quality Analyst|NA32e|33,34,1|Auto-scoring of conversations|Judging tone, correctness, harm|AI agent transcripts|Reviews transcripts, tunes knowledge base|QA, writing|r,c,d
—|Human Escalation Concierge|NE22e|1,9,47|Routing|Fast human help when AI fails|Escalation triggers|Takes over from AI mid-conversation|Customer service|r,c,d
Support Team Lead|Human-AI Service Operations Lead|VE32m|45,39,33|Workforce management|Coaching agents, AI quality ownership|Bot containment vs satisfaction|Leads agents and bots, sets escalation policy|Leadership, CX metrics|r,c
—|Customer Advocate (Voice of Customer)|NE22i|5,10,44|Sentiment analysis|Arguing for customers internally|VOC insights|Turns customer pain into product fixes|Research, influence|r,c`,
  },
  {
    name: 'E-commerce', group: 'Consumer',
    employers: 'Online retailers, marketplaces, D2C brands',
    evidence: 'Generative product listings and AI shopping assistants; EU Digital Services Act trust & safety duties; marketplace counterfeit enforcement',
    rows: `E-commerce Manager|Digital Commerce Experience Owner|VE32m|15,42,30|Listings, pricing, merchandising|Brand experience and trade-offs|Price and content accuracy|Owns storefront performance|E-commerce, analytics|r
Product Content Specialist|Product Data Accuracy Specialist|VE22e|32,33|Generates descriptions|Accuracy, safety claims|Generated listings|Checks AI listings against real products|Detail, product knowledge|r,c,d
Trust and Safety Analyst|Marketplace Trust and Counterfeit Investigator|VA32i|35,38,37|Automated detection|Judging borderline cases, seller appeals|Flagged listings|Investigates counterfeit and fraud sellers|Investigation, policy|r,c
—|AI-Generated Product Quality Inspector|NS32i|33,40,46|Visual inspection of photos|Physically inspecting AI-designed goods|Sample products|Inspects samples, validates claims|QC, product knowledge|c,d
Marketplace Seller|Independent Brand Founder|XA32i|50,41,7|Store automation|Product taste, supplier relationships|—|Runs a small brand with AI help|Entrepreneurship|r,f,c,d`,
  },
  {
    name: 'Retail', group: 'Consumer',
    employers: 'Department stores, specialty retail, grocery, pharmacies',
    evidence: 'Self-checkout and computer-vision stores; BLS retail occupations; retailers reinvesting in in-store experience and personal shopping',
    rows: `Sales Associate|In-Store Experience Specialist|VE32e|5,10,7|Inventory lookup, checkout|Personal advice, trust|—|Advises shoppers, builds regulars|Product knowledge, people skills|c,d
Store Manager|Store Leader (Human + Automated Store)|VE22m|45,47,36|Scheduling, replenishment|Team, safety, local community|Automation exceptions|Leads staff, handles incidents|Retail management|c,d
Personal Shopper|Personal Stylist and Shopper|XA22i|42,7,10|Recommendations|Taste, relationship, fit|Fit and suitability|Styles clients in person and remotely|Styling, people skills|f,c,d
Loss Prevention Officer|Retail Safety and Loss Prevention Specialist|VA22i|36,22,8|CV-based theft detection|De-escalation, legal limits, false positives|AI alerts before action|Reviews alerts, de-escalates incidents|Security, de-escalation|c,d
Visual Merchandiser|Visual Merchandiser|XA21i|42,46,41|Planogram generation|Physical display craft|—|Builds displays and layouts|Design, craft|f,c,d
—|Retail Automation Technician|NE32e|46,27|Diagnostics|Physical repair of kiosks, robots, shelves|—|Fixes self-checkouts, robots, sensors|Electronics, troubleshooting|c,d`,
  },
  {
    name: 'Real estate', group: 'Consumer',
    employers: 'Brokerages, property managers, developers, appraisal firms',
    evidence: 'Automated valuation models widely used; licensed appraiser and agent requirements by jurisdiction',
    rows: `Real Estate Agent|Property Advisor and Negotiator|VA32i|43,6,7,10|Listings, valuations, matching|Negotiation, trust, emotional decisions|Valuation and listing claims|Shows properties, negotiates, guides clients|Licence, negotiation|f,c,d
Appraiser|Valuation Verification Appraiser|VE22p|31,51,46|AVMs|Licensed opinion, site inspection|AVM outputs|Inspects, validates AVM, signs appraisal|Appraisal licence|f
Property Manager|Resident Experience Manager|VE32i|8,1,47|Rent collection, maintenance tickets|Disputes, vulnerable tenants|—|Resolves disputes, coordinates repairs|Property management|c,d
—|PropTech Fairness Reviewer|NS22p|12,37,31|Tenant screening algorithms|Fair-housing compliance|Screening decisions|Audits tenant screening|Fair housing law|r,f
Leasing Agent|Leasing Relationship Specialist|VE22e|7,44|Virtual tours, chat|In-person tours, objections|—|Tours, closes leases|Sales|c,d`,
  },
  {
    name: 'Architecture', group: 'Built environment',
    employers: 'Architecture firms, developers, public agencies',
    evidence: 'Licensure required to stamp drawings; generative design tools; building codes and liability',
    rows: `Architect|AI Design Validation and Built Environment Specialist|VE32s|51,31,21,42|Generative massing and layouts|Code compliance, client vision, liability|Generated designs|Validates designs, stamps drawings, leads clients|Licence, design, codes|f
Architectural Technologist|BIM and Generative Design Coordinator|VE32i|33,34,29|Drawing production|Coordination accuracy|Clash detection results|Coordinates models, checks generated details|BIM, construction detailing|r,c
—|Community Design Facilitator|NE22i|49,23,5|—|Engaging communities in design|Community needs|Runs participatory design sessions|Facilitation, design|f,c
Landscape Architect|Climate-Adaptive Landscape Designer|VA22i|21,42,30|Environmental simulation|Site knowledge, ecology|Simulations|Designs and inspects sites|Licence, ecology|f
Interior Designer|Interior Experience Designer|VA22i|42,10,7|Room renders|Taste, client lifestyle|Buildability|Consults clients, sources, oversees install|Design, client skills|f,c,d`,
  },
  {
    name: 'Construction', group: 'Built environment',
    employers: 'General contractors, subcontractors, developers',
    evidence: 'BLS construction occupations show persistent labour shortages; site safety regulation (OSHA etc.); construction robotics pilots',
    rows: `Site Supervisor|Site Supervisor (Robotics and Automation)|VE32m|36,22,45,47|Scheduling, progress tracking via drones|Safety, crews, problem-solving on site|Progress and quality|Leads crews, supervises robots, stops unsafe work|Construction management, safety|c,d
Construction Worker|Skilled Construction Tradesperson|XA42e|46,47,55|Layout robots, exoskeleton aids|Physical work in variable conditions|—|Builds, installs, adapts on site|Trade skills|c,d
Safety Officer|Construction Safety Supervisor|XA32i|36,20,14|Computer-vision PPE detection|Stop-work authority, culture|AI safety alerts|Inspects, trains, investigates incidents|Safety certs (NEBOSH/OSHA)|c,d
Quantity Surveyor|Cost and Contract Assurance Surveyor|VE22i|31,43,37|Automated take-offs|Disputes, variations, negotiation|Take-off accuracy|Validates estimates, manages claims|QS, contracts|f
—|Construction Robotics Operator|NE32e|46,36,27|Robot task execution|Setup, supervision, exceptions|Robot output|Operates bricklaying/drilling/layout robots|Equipment operation|c,d
Building Inspector|Building Compliance Inspector|XA32i|51,31,46|Plan review automation|On-site judgment, enforcement|Built work vs plans|Inspects buildings, issues approvals|Codes, certification|c
—|Digital Twin Field Verifier|NS22i|40,31,46|Twin models|Verifying model matches reality|As-built data|Scans and validates as-built conditions|Surveying, scanning|c`,
  },
  {
    name: 'Civil engineering', group: 'Built environment',
    employers: 'Engineering firms, governments, utilities',
    evidence: 'Professional Engineer licensure and seal requirements; infrastructure investment programs; structural design software automation',
    rows: `Civil Engineer|Infrastructure Design Assurance Engineer|VE32s|51,31,30|Design calcs, generative options|PE stamp, public safety|Automated calcs|Checks designs, stamps, manages risk|PE licence, design codes|—
Structural Engineer|Structural Verification Engineer|VE32p|51,34,18|Analysis automation|Judgment on unusual structures|Model assumptions|Validates models, inspects structures|PE/SE licence|f
—|Infrastructure Inspection Drone Supervisor|NE22i|36,46,40|Drone/AI defect detection|Confirming defects, safety calls|AI-flagged defects|Plans flights, validates findings, inspects in person|Drone licence, engineering basics|c
Transportation Planner|Mobility and Community Planner|VA22i|49,23,30|Traffic simulation|Equity and community trade-offs|Model assumptions|Runs consultations, plans networks|Planning, engagement|r
Geotechnical Engineer|Geotechnical Engineer|XA22p|22,55,51|Data interpretation|Site judgment, ground risk|Ground models|Investigates sites, signs reports|Geotech, licence|—`,
  },
  {
    name: 'Manufacturing', group: 'Industry',
    employers: 'Factories, OEMs, contract manufacturers',
    evidence: 'Industrial robot density data (IFR World Robotics); machine-vision QC; functional safety standards (ISO 13849, IEC 61508)',
    rows: `Machine Operator|Automation Cell Supervisor|VE32e|36,27,46|Runs machines, predictive maintenance|Exceptions, safety, changeovers|Machine output|Monitors cells, clears faults|Mechatronics basics|c,d
Quality Inspector|AI Vision Quality Validator|VE32e|34,33,40|Automated visual inspection|Borderline defects, root cause|AI pass/fail decisions|Reviews rejects, calibrates vision systems|QC methods|c,d
Maintenance Technician|Robotics and Mechatronics Technician|VA42i|46,55,47|Predictive alerts|Repair under pressure|—|Repairs robots, PLCs, mechanicals|Mechatronics, electrical|c,d
Plant Manager|Smart Factory Operations Leader|VE22x|45,16,36|Scheduling, optimisation|People, safety, accountability|KPIs|Leads plant, approves automation changes|Ops leadership|—
—|Collaborative Robot (Cobot) Safety Integrator|NA32p|36,18,51|—|Risk assessment for human-robot work|Safety configurations|Designs safe cobot cells|Functional safety, robotics|f
—|Human-Robot Workflow Designer|NE22i|24,28,36|Simulation|Ergonomics and human factors|Workflow safety|Designs mixed human-robot workflows|Industrial engineering, ergonomics|c
Production Supervisor|Shift Leader (Human and Robot Crews)|VE22i|45,8,47|Shift planning|People leadership, improvising|Output and safety|Leads shift, resolves issues|Leadership|c,d`,
  },
  {
    name: 'Industrial engineering', group: 'Industry',
    employers: 'Manufacturers, logistics firms, hospitals',
    evidence: 'Lean/six sigma practice; digital twin adoption; O*NET industrial engineer occupation',
    rows: `Industrial Engineer|Human-Centred Systems Engineer|VE32i|28,24,30|Optimisation and simulation|Human factors, trade-offs|Simulation results|Redesigns systems with workers|IE, human factors|c
Process Engineer|Process Assurance Engineer|VE22i|33,40,27|Process control|Validating real process outcomes|Control changes|Validates and improves processes|Process engineering|—
Ergonomist|Ergonomics and Exoskeleton Specialist|VE22p|52,46,24|Motion analysis|Fit and worker wellbeing|Device fit|Assesses tasks, fits exoskeletons|Ergonomics|f,c
Continuous Improvement Lead|Kaizen and Frontline Engagement Lead|VA22i|49,45,5|Bottleneck detection|Engaging frontline ideas|Improvement results|Facilitates kaizen events|Lean, facilitation|c,d`,
  },
  {
    name: 'Energy and utilities', group: 'Industry',
    employers: 'Utilities, grid operators, renewable developers, oil & gas',
    evidence: 'IEA reports on AI and electricity demand (2024–25); grid reliability standards (NERC CIP); clean-energy workforce shortages',
    rows: `Grid Operator|Autonomous Grid Supervisor|VE32i|36,20,22,39|Load forecasting, automated balancing|Emergency decisions, override authority|Automated dispatch|Supervises grid automation, handles emergencies|Power systems, certification|—
Lineworker|Lineworker|XA42i|46,36,47|Drone inspection|Physical repair in dangerous conditions|—|Repairs lines, storm restoration|Apprenticeship|c,d
Solar Installer|Solar and Battery Installer|XA42e|46,47|Design software|Physical installation|—|Installs PV and storage systems|Electrical basics, NABCEP|c,d
—|Data Centre Energy Liaison|NE23i|43,29,30|Load modelling|Negotiating grid connections, community|Load forecasts|Coordinates data-centre power deals|Energy markets, negotiation|r
Energy Advisor|Home Energy Transition Advisor|VE32e|6,10,21|Audit software|In-home assessment, trust|Savings claims|Visits homes, advises on retrofit|Building science|f,c,d
Nuclear Operator|Nuclear Reactor Operator|XA22i|36,14,51|Monitoring|Licensed operation|Plant state|Operates reactor under licence|NRC licence|d
Utility Field Inspector|Asset Inspection Validator|VE22e|40,46,31|Drone/AI asset assessments|On-the-ground confirmation|AI asset flags|Verifies flagged defects|Field skills|c,d`,
  },
];
