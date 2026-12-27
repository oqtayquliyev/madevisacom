// Human Advantage job database, part 4: education, law, public sector, social care, trades, personal services and cross-industry.
// Row format documented in humanJobsData1.ts.
import type { IndustrySeed } from './humanJobsTypes.ts';

export const DATA_4: IndustrySeed[] = [
  {
    name: 'School teaching', group: 'Education',
    employers: 'Public and private schools, academies, tutoring centres',
    evidence: 'UNESCO guidance on generative AI in education (2023); teacher shortages (UNESCO 2024 estimate of 44M teachers needed by 2030)',
    rows: `Teacher|AI Learning and Student Development Coach|VA43i|1,45,10,24|Lesson plans, marking, personalised practice|Motivation, relationships, safeguarding, judgment|AI feedback and grades|Teaches, mentors, adapts AI tools to each child|Teaching certification|c
Special Education Teacher|Inclusive Learning Specialist|XA43p|1,10,52|Assistive tech|Individual needs, advocacy|Accommodations|Supports students with disabilities|SEN certification|c
Teaching Assistant|Learning Support Mentor|VE32e|1,5,52|Tutoring software|Small-group support, behaviour|—|Supports pupils one-to-one|Training|c,d
—|School AI Integrity and Assessment Lead|NE32i|17,31,13|AI detectors (unreliable)|Fair assessment design, integrity|Student work authenticity|Redesigns assessment for the AI era|Teaching, assessment|—
School Principal|School Leader|XA32x|45,49,13|Admin automation|Culture, safeguarding, community|—|Leads school, community trust|Leadership|—
Tutor|Human Tutor and Learning Motivator|VE32e|4,5,24|AI tutors|Accountability, motivation, confidence|Learning progress|Coaches students using AI tutors|Subject knowledge|r,f,c,d`,
  },
  {
    name: 'Higher education', group: 'Education',
    employers: 'Universities, colleges, online providers',
    evidence: 'University AI policies (2023–26); research integrity offices; growth of AI literacy courses',
    rows: `Professor|Research Mentor and Educator|VA22s|45,19,29|Lecture content, feedback|Mentoring, research judgment|Student work and research|Mentors, supervises research|PhD|r
Instructional Designer|Learning Experience Architect|VE32i|41,24,33|Course generation|Pedagogy, quality, accessibility|Generated courses|Designs learning experiences|Instructional design|r,f,c
—|Academic Integrity Investigator|NE22i|38,12,17|Similarity checks|Fair hearings|Misconduct allegations|Investigates and adjudicates cases|Policy, investigation|r
Academic Advisor|Student Success Coach|VE32i|1,6,10|Early-alert analytics|Relationships, belonging|Risk flags|Coaches students, intervenes early|Advising|r,c
Research Integrity Officer|Research Integrity and AI Use Officer|VE22p|17,32,38|Image manipulation detection|Investigations|Papers and data|Investigates fabrication incl. AI misuse|Research, investigation|r`,
  },
  {
    name: 'Corporate learning', group: 'Education',
    employers: 'Corporates, L&D providers, consultancies',
    evidence: 'WEF Future of Jobs 2025: employers expect a large share of workers to need reskilling by 2030',
    rows: `Corporate Trainer|AI Fluency and Skills Coach|VE42i|44,24,47|Course generation|Live practice, behaviour change|Learning transfer|Runs workshops on working with AI|Training, AI tools|r,f,c,d
L&D Manager|Workforce Reskilling Lead|VE32m|30,45,24|Skills gap analysis|Pathways, motivation, budget|Skills data|Builds reskilling programs|L&D, HR|r
Executive Coach|Leadership Coach (AI Era)|XA32s|1,5,45|—|Trusted confidant, accountability|—|Coaches leaders|Coaching credential|r,f,c
—|Human-AI Collaboration Coach|NE32i|24,47,44|—|Helping teams change habits|Collaboration practices|Coaches teams on workflows with AI|Facilitation, AI tools|r,f,c
Onboarding Specialist|New Hire Integration Partner|VE22e|7,49|Automated onboarding|Belonging, relationships|—|Integrates new hires|HR basics|r,c,d`,
  },
  {
    name: 'Legal services', group: 'Law & Governance',
    employers: 'Law firms, in-house legal, courts, legal aid',
    evidence: 'Court sanctions for fabricated AI citations (e.g. Mata v. Avianca, 2023); bar ethics opinions on gen-AI (ABA Formal Op. 512, 2024)',
    rows: `Lawyer|AI Legal Verification and Accountability Specialist|VE32s|14,51,32,43|Research, drafting, review|Advice, advocacy, ethics, citations|AI citations and drafts|Verifies AI work, advises clients, argues cases|Bar admission|r
Paralegal|Legal AI Operations Specialist|VE32e|32,33,37|Document review, drafting|Quality control, case management|AI-reviewed documents|Runs AI review, checks outputs|Paralegal certificate|r,c,d
Litigator|Trial Advocate|XA22s|44,48,43|Case analysis|Courtroom persuasion|—|Argues cases, examines witnesses|Bar|—
Mediator|Mediator and Dispute Resolution Specialist|XA32p|8,6,43,1|Online dispute resolution|Neutral human trust|—|Mediates disputes|Mediation training|f,c
—|AI Liability Counsel|NE32p|14,30,37|—|Advising on AI harms and contracts|AI contracts|Advises on AI liability and contracts|Law + tech|r
Legal Aid Lawyer|Access-to-Justice Advocate|VA32i|1,12,6|Self-help AI tools|Representation for vulnerable people|AI legal advice given to clients|Represents clients, corrects AI guidance|Bar|—
Judge|Judge|XA22x|11,12,14|Research support|Adjudication|AI-assisted submissions|Hears and decides cases|Judicial appointment|—
—|E-Discovery AI Validation Specialist|NA32p|31,33,37|Technology-assisted review|Defensible process|Review recall/precision|Validates AI review for court|E-discovery, statistics|r,f`,
  },
  {
    name: 'Compliance', group: 'Law & Governance',
    employers: 'Regulated firms, consultancies, regulators',
    evidence: 'EU AI Act obligations phased 2025–2027; IAPP AI Governance Professional (AIGP) credential; ISO/IEC 42001 certification bodies',
    rows: `Compliance Officer|AI Compliance Officer|VA43s|37,14,13|Monitoring, rule mapping|Interpretation, regulator dialogue|AI controls|Owns AI compliance program|Compliance, AIGP|r
—|AI Conformity Assessment Auditor|NE33p|31,37,51|—|Notified-body style assessments|High-risk AI systems|Assesses AI systems for conformity|Audit, AI standards|r,f
Privacy Officer|Privacy and AI Data Protection Officer|VA32s|37,13,14|DPIA drafting|Accountability under GDPR|Data processing|Runs DPIAs, advises|CIPP, law|r
—|AI Impact Assessor|NE32p|30,12,24|Templates|Rights impact assessments|AI deployments|Conducts fundamental-rights impact assessments|Human rights, AI|r,f
Regulatory Reporting Analyst|Regulatory Reporting Assurance Analyst|VE22i|31,33|Automated reporting|Sign-off accuracy|Reports|Reviews automated reports|Reporting, regulation|r`,
  },
  {
    name: 'Human resources', group: 'Law & Governance',
    employers: 'All employers, HR consultancies',
    evidence: 'NYC Local Law 144 (2023) bias audits for automated hiring tools; EU AI Act classifies employment AI as high-risk',
    rows: `HR Business Partner|People Strategy Partner|VE32s|8,13,24,45|Analytics, policy drafting|Sensitive cases, fairness, culture|People analytics|Advises leaders, handles sensitive issues|HR, coaching|r
HR Generalist|Employee Relations Specialist|VE32i|8,1,12|HR chatbots|Grievances, investigations|—|Investigates complaints, mediates|HR certification|c
—|Workforce AI Fairness Auditor|NE32p|12,31,37|—|Auditing employment algorithms|Hiring/promotion tools|Conducts bias audits|Statistics, employment law|r,f
—|Employee AI Ombudsperson|NS22i|8,12,6|—|Confidential channel for AI-related concerns|Worker complaints|Resolves employee concerns about AI|Mediation, HR|c
Compensation Analyst|Pay Equity Analyst|VE22i|12,19|Benchmarking|Fair judgment|Pay decisions|Audits pay equity|Comp, statistics|r`,
  },
  {
    name: 'Recruitment', group: 'Law & Governance',
    employers: 'Agencies, in-house talent teams, executive search',
    evidence: 'AI screening widely adopted; candidate fraud with deepfakes reported in remote hiring (2024–25 reports, FBI IC3 warnings)',
    rows: `Recruiter|Human Talent Assessment Specialist|VE32i|24,11,6,35|Sourcing, screening, scheduling|Assessing potential, candidate trust|AI shortlists and candidate identity|Interviews, assesses, sells roles|Recruiting, interviewing|r,f,c,d
Executive Recruiter|Executive Search Partner|XA22s|7,6,43|Mapping|Discreet relationships, judgment|References|Runs confidential searches|Network, judgment|r,f
—|Candidate Identity Verification Specialist|NE22i|35,38|Liveness checks|Detecting deepfake candidates|Identity|Verifies candidates in remote hiring|Investigation, HR|r,c
—|Hiring Algorithm Appeals Reviewer|NS22i|39,12,5|Automated rejection|Human review of contested decisions|Rejections|Reviews candidate appeals|Recruiting, fairness|r,c
Career Coach|Career Transition Coach|VA32i|1,24,6|Job matching|Motivation, strategy|Plans|Coaches people through transitions|Coaching|r,f,c,d`,
  },
  {
    name: 'Government and public administration', group: 'Public & Social',
    employers: 'National, regional and local governments; agencies',
    evidence: 'OECD AI principles and public-sector AI observatory; Dutch childcare benefits scandal and Australia’s Robodebt Royal Commission (2023) show cost of unaccountable automated decisions',
    rows: `Caseworker|Public Benefits Decision Reviewer|VE32i|39,12,1,27|Eligibility automation|Fair decisions, exceptions|Automated determinations|Reviews decisions, handles exceptions|Policy knowledge|c
—|Automated Decision Appeals Officer|NE33i|39,12,5,13|Decision drafting|Independent reconsideration|Contested decisions|Hears appeals of automated decisions|Administrative law|c
Policy Analyst|AI Policy Analyst|VA32i|29,30,12|Research|Value trade-offs, politics|Evidence|Drafts AI policy|Policy, analysis|r
—|Algorithmic Transparency Officer|NE22p|17,37,6|Registers|Public accountability|Algorithm registers|Maintains public algorithm registers|Governance|r
Civil Servant|Digital Public Service Manager|VE22m|16,49,30|Service automation|Accountability to citizens|Service outcomes|Runs digital services with human fallback|Public admin|—
Ombudsman|Public Ombudsperson (Digital Rights)|VA22s|12,38,14|—|Independent investigations|Complaints|Investigates maladministration incl. AI|Law, investigation|—
—|Chief AI Officer (Public Sector)|NA32x|16,14,45|—|Accountable AI adoption|Agency AI use|Leads agency AI governance|Leadership, AI policy|—`,
  },
  {
    name: 'Emergency services', group: 'Public & Social',
    employers: 'Fire, EMS, 911/112 centres, disaster agencies',
    evidence: 'NG911 modernisation; AI call triage pilots; persistent EMS staffing shortages',
    rows: `Firefighter|Firefighter|XA32e|46,36,48,47|Drones, thermal imaging|Physical rescue|—|Fights fires, rescues|Certification|c,d
Paramedic|Paramedic|XA42i|46,52,11,48|Triage support|Hands-on emergency care|—|Treats patients in the field|Paramedic licence|c
Emergency Dispatcher|Emergency Communications Specialist|VE32e|1,22,48,20|Call transcription, translation, triage|Calm, judgment, life-saving instructions|AI triage|Takes calls, directs resources|Certification|c,d
—|Disaster Response Drone Coordinator|NE22i|36,22,47|Autonomous search|Coordination and safety|Drone findings|Coordinates drones in disasters|Drone licence|c,d
Emergency Manager|Emergency and Resilience Manager|XA22s|45,30,47|Scenario modelling|Command decisions|Plans|Leads emergency planning and response|Emergency management|—`,
  },
  {
    name: 'Public safety', group: 'Public & Social',
    employers: 'Police, corrections, private security',
    evidence: 'Facial recognition wrongful arrests documented in US; EU AI Act restrictions on remote biometric identification',
    rows: `Police Officer|Community Police Officer|VA32i|8,22,6,20|Analytics, body-cam transcription|Use of force, discretion, community trust|AI leads|Patrols, de-escalates, investigates|Police training|c,d
Detective|Investigator (AI-Augmented)|VE22i|38,31,54|Evidence analysis|Corroboration before action|Facial recognition hits|Investigates, corroborates AI leads|Investigation|—
—|Police AI Oversight Auditor|NE22p|39,12,31|—|Civilian oversight of police AI|Surveillance tools|Audits police use of AI|Civil liberties, audit|r
Security Guard|Security Officer and Incident Responder|VE32e|36,8,46|Camera analytics|Response, de-escalation|AI alerts|Responds to incidents|Licence|c,d
Corrections Officer|Corrections and Rehabilitation Officer|VA22e|8,1,36|Monitoring|Safety, rehabilitation relationships|—|Supervises, supports rehabilitation|Training|c,d`,
  },
  {
    name: 'Military and defense', group: 'Public & Social',
    employers: 'Armed forces, defence ministries, contractors',
    evidence: 'US DoD Directive 3000.09 (2023) on autonomy in weapon systems requiring appropriate human judgment; NATO AI principles',
    rows: `—|Human-Machine Teaming Officer|NE22i|39,16,36|Autonomous systems|Command responsibility|Autonomous behaviour|Commands mixed human-machine units|Military training|—
—|Military AI Test and Evaluation Specialist|NE22p|31,18,36|—|Assurance of AI systems|System behaviour|Tests and certifies AI systems|Test & evaluation|—
Intelligence Analyst|Intelligence Analyst (AI-Augmented)|VA32i|19,35,38|Data fusion|Assessment and confidence|AI-derived intelligence|Analyses and briefs|Clearance, analysis|—
—|Legal Advisor for Autonomous Systems|NE22p|12,37,14|—|Law of armed conflict compliance|System use|Advises on lawful use of autonomy|International law|—
Logistics Officer|Military Logistics Officer|XA22i|47,48,45|Optimisation|Field adaptation|—|Plans and runs logistics|Training|—`,
  },
  {
    name: 'Nonprofit organizations', group: 'Public & Social',
    employers: 'Charities, foundations, NGOs',
    evidence: 'Nonprofit sector surveys on AI adoption; donor trust research',
    rows: `Fundraiser|Major Gifts and Donor Relationship Officer|VA32i|7,6,44|Donor research, drafting|Relationships and trust|—|Cultivates donors|Fundraising|c
Program Manager|Program Impact Manager|VE22m|40,15,49|Monitoring dashboards|Real impact on people|Impact claims|Runs programs, validates impact|Program management|c
Volunteer Coordinator|Community Mobiliser|XA22e|49,45,4|Scheduling|Motivating volunteers|—|Recruits and leads volunteers|Organising|c,d
—|Nonprofit AI Ethics Advisor|NS22p|13,12|—|Responsible AI for vulnerable beneficiaries|AI use|Advises on AI for beneficiaries|Ethics, sector knowledge|r,f
Grant Writer|Grant Strategy and Storytelling Lead|VE22i|44,41|Drafts proposals|Authentic story, relationships|Claims|Builds funder relationships|Writing|r,f,c,d`,
  },
  {
    name: 'Environmental services', group: 'Public & Social',
    employers: 'Agencies, consultancies, utilities, NGOs',
    evidence: 'Remote sensing and AI for environmental monitoring; environmental permitting regulations',
    rows: `Environmental Inspector|Environmental Compliance Field Inspector|VE22i|40,46,37|Satellite monitoring|Field verification, enforcement|Remote detections|Inspects sites, enforces rules|Environmental science|c
Ecologist|Field Ecologist|XA22i|55,46,21|Species ID from audio/images|Fieldwork, interpretation|AI species IDs|Surveys habitats, validates AI IDs|Ecology|c
—|Carbon Credit Verification Specialist|NA32p|31,40,35|Remote sensing|Verifying claims on the ground|Offset projects|Verifies carbon projects|Forestry/carbon standards|f
Waste Management Technician|Recycling Robotics Technician|VE22e|46,27|AI sorting robots|Maintenance, contamination|—|Maintains sorting lines|Mechanics|c,d
—|Climate Adaptation Community Planner|NE22i|49,30,23|Risk modelling|Community decisions|Models|Plans adaptation with communities|Planning|c`,
  },
  {
    name: 'Scientific research', group: 'Education',
    employers: 'Universities, research institutes, labs',
    evidence: 'AI scientific assistants; publisher policies on AI authorship (Nature, Science); reproducibility concerns',
    rows: `Scientist|Research Direction Scientist|VE22s|41,19,29|Literature review, hypothesis generation|Choosing questions, integrity|AI-generated claims|Sets research direction|PhD|r
Research Assistant|Research Verification Assistant|VE22e|32,33|Data analysis|Checking and reproducing|Results|Reproduces analyses|Degree|r,c
—|Reproducibility Auditor|NE22p|31,40,19|Re-runs code|Judging reproducibility|Papers and code|Audits research reproducibility|Methods, coding|r,f
Peer Reviewer|Peer Reviewer (AI-Aware)|VE22s|19,34,17|Screening|Expert critique|Manuscripts|Reviews research|Expertise|r,f`,
  },
  {
    name: 'Social work', group: 'Public & Social',
    employers: 'Local governments, hospitals, NGOs',
    evidence: 'Debates on predictive risk models in child welfare (e.g. Allegheny Family Screening Tool); social work licensure',
    rows: `Social Worker|Social Worker (Algorithm-Aware)|VA43i|1,12,39,10|Risk scoring, case notes|Home visits, judgment, advocacy|Risk scores|Visits families, decides plans|Social work licence|c
Child Protection Worker|Child Safeguarding Practitioner|XA32i|20,10,14|Risk tools|Safeguarding decisions|Risk tool outputs|Investigates, protects children|Licence|c
Case Manager|Community Case Manager|VE32e|7,1,47|Referral matching|Navigating systems with clients|—|Coordinates services|Training|c,d
—|Digital Inclusion Navigator|NE32e|1,5,23|—|Helping people use AI-driven services|Access barriers|Helps people navigate automated services|Customer service|c,d
Community Health Worker|Community Health Worker|XA42e|23,6,53|—|Trusted local presence|—|Visits homes, connects to care|Certificate|c,d`,
  },
  {
    name: 'Childcare and eldercare', group: 'Public & Social',
    employers: 'Care homes, home care agencies, nurseries, families',
    evidence: 'BLS: home health and personal care aides among fastest-growing occupations; ageing populations (UN World Population Prospects)',
    rows: `Home Care Aide|Home Care Aide|XA43e|52,1,46,4|Monitoring sensors, reminders|Personal care, companionship|—|Helps with daily living|Training|c,d
Childcare Worker|Early Years Educator|XA32e|1,52,4|—|Nurturing, safety, development|—|Cares for and teaches young children|Certificate|c,d
Care Home Manager|Care Home Manager|XA32m|45,14,1|Rostering, monitoring|Quality of care, safeguarding|Monitoring data|Leads care home|Care management|c
—|Care Technology Coordinator|NE32e|10,52,47|Sensors, companion robots|Fitting tech to people, consent|Tech suitability|Sets up and monitors care tech|Care, tech basics|c,d
—|Elder Companion and Life-Story Worker|NE22e|4,5,53|AI companions|Genuine companionship|—|Visits elders, records life stories|People skills|c,d
Dementia Care Specialist|Dementia Care Specialist|XA32p|1,10,52|—|Person-centred dementia care|—|Supports people with dementia|Specialist training|c`,
  },
  {
    name: 'Sports and fitness', group: 'Personal',
    employers: 'Gyms, clubs, teams, independent coaches',
    evidence: 'AI coaching apps and wearables; demand for in-person training (industry reports)',
    rows: `Personal Trainer|Personal Trainer and Accountability Coach|VE32e|46,4,44|Programs from wearables|Motivation, form correction, accountability|Program safety|Trains clients in person|Certification|f,c,d
Sports Coach|Performance Coach|VE22i|45,24,11|Performance analytics|Team culture, selection decisions|Analytics|Coaches athletes|Coaching licence|c
Physiotherapist|Physiotherapist|XA42i|52,46,51|Movement analysis|Hands-on treatment|—|Treats and rehabilitates|Licence|—
Referee|Referee (Technology-Assisted)|VE22i|11,48,8|VAR, line tech|Game management|Tech decisions|Officiates matches|Certification|c,d
Yoga Instructor|Mind-Body Instructor|XA22e|49,1,46|Apps|In-person presence|—|Teaches classes|Certification|f,c,d`,
  },
  {
    name: 'Personal services', group: 'Personal',
    employers: 'Salons, spas, independent professionals, funeral homes',
    evidence: 'BLS personal care and service occupations; low automation exposure for hands-on services (ILO 2023/2025 GenAI exposure studies)',
    rows: `Hairdresser|Hair Stylist|XA32e|46,42,7|Style previews|Craft and relationship|—|Cuts and styles|Licence|f,c,d
Massage Therapist|Massage Therapist|XA32e|52,46|—|Therapeutic touch|—|Provides massage|Licence|f,c,d
Funeral Director|Funeral Director and Grief Guide|XA22i|1,2,23|Admin|Comfort, ritual, dignity|—|Arranges funerals, supports families|Licence|c
—|Digital Legacy Executor|NS22i|12,6,37|—|Managing digital remains and AI avatars of deceased|Account handling|Handles digital estates and griefbots|Legal/tech basics|r,f,c
Wedding Officiant|Celebrant|XA21e|4,23,44|Script drafting|Presence and meaning|—|Leads ceremonies|Registration|f,c,d
Life Coach|Life Coach|XA22e|1,5,24|AI coaching apps|Human accountability|—|Coaches clients|Coaching credential|r,f,c,d
Chaplain|Spiritual Care Provider|XA22i|2,9,23|—|Spiritual presence|—|Supports patients and families|Ordination/CPE|c`,
  },
  {
    name: 'Skilled trades', group: 'Trades',
    employers: 'Contractors, homeowners, facilities, utilities',
    evidence: 'BLS projections for electricians/plumbers; apprenticeship shortages; Moravec’s paradox — dexterous work in unstructured settings remains hard for robots',
    rows: `Electrician|Electrician (Smart Buildings and EV)|VE43i|46,36,55,51|Design software, diagnostics|Licensed physical work|Installations|Installs EV chargers, solar, smart systems|Apprenticeship, licence|f,c,d
Plumber|Plumber|XA42i|46,55,47|Leak sensors|Physical repair in variable homes|—|Installs and repairs|Licence|f,c,d
HVAC Technician|Heat Pump and HVAC Technician|VE43i|46,27,55|Smart diagnostics|Installation and repair|—|Installs heat pumps, repairs systems|Certification|f,c,d
Welder|Welder|XA32e|46,55|Welding robots for repetitive work|Field and custom welding|Weld quality|Welds structures|Certification|f,c,d
Carpenter|Carpenter and Restoration Craftsperson|XA32e|46,55,42|CNC|Custom and restoration work|—|Builds and restores|Apprenticeship|f,c,d
—|Home Robotics Installer and Technician|NS32e|46,10,27|—|Installing robots in homes|—|Installs and maintains home robots|Electronics|f,c,d
Elevator Mechanic|Elevator and Escalator Technician|XA32i|46,36|Remote monitoring|Safety-critical repair|—|Installs and repairs elevators|Apprenticeship|c,d
Locksmith|Security Hardware Technician|VE22e|46,6|Smart locks|Physical access and trust|—|Installs and services locks|Training|f,c,d`,
  },
  {
    name: 'International development', group: 'Public & Social',
    employers: 'UN agencies, development banks, NGOs',
    evidence: 'ILO and World Bank analyses of AI exposure in developing economies; digital public infrastructure initiatives',
    rows: `Development Officer|Field Program Officer|XA22i|23,22,6|Monitoring|Local trust and context|Impact data|Runs programs with communities|Development studies|c
—|AI for Development Localisation Specialist|NE22p|23,21,24|Translation|Adapting AI tools to local languages and norms|Tool fit|Localises AI services|Languages, tech|r,f
Monitoring & Evaluation Officer|Impact Verification Specialist|VE22i|40,31,38|Remote sensing|Field verification|Impact claims|Validates program results|M&E methods|f
—|Digital Public Infrastructure Advisor|NE22s|30,29,13|—|Inclusive design of national systems|System equity|Advises governments|Policy, tech|r`,
  },
  {
    name: 'Veterinary', group: 'Health',
    employers: 'Vet clinics, farms, zoos',
    evidence: 'AI diagnostic tools in veterinary imaging; veterinary licensure; vet shortages in rural areas',
    rows: `Veterinarian|Veterinarian (AI-Assisted Diagnostics)|VA32s|51,46,1|Imaging analysis|Examination, surgery, owner trust|AI findings|Diagnoses and treats animals|DVM|—
Vet Technician|Veterinary Nurse|XA32e|52,46|—|Hands-on animal care|—|Assists procedures, nurses animals|Certification|c,d
—|Livestock Health Data Vet|NE22p|29,40|Sensor analytics|On-farm validation|Herd alerts|Validates herd health alerts|DVM|—`,
  },
  {
    name: 'Arts, culture and heritage', group: 'Creative',
    employers: 'Museums, galleries, auction houses, archives',
    evidence: 'Art authentication disputes; museum digitisation; generative art copyright cases (US Copyright Office guidance 2023–25)',
    rows: `Museum Curator|Curator and Cultural Interpreter|XA22s|42,23,41|Cataloguing|Meaning, selection, ethics|Attributions|Curates exhibitions|Art history|—
Art Authenticator|Art Authentication Specialist|XA22p|35,54,55|Style analysis|Expert opinion and provenance|Provenance|Authenticates works|Expertise|f
Conservator|Conservator-Restorer|XA22p|46,55,42|Imaging|Hands-on restoration|—|Restores objects|Conservation training|f
Artist|Human Artist and Craftsperson|XA22i|41,42,55|Generative tools|Original voice, provenance|—|Makes and sells work|Practice|f,c,d
Archivist|Digital Archivist and Provenance Keeper|VE22i|54,33|Auto-metadata|Preservation decisions|Records authenticity|Preserves archives|Archival science|r`,
  },
  {
    name: 'Trust, safety and content integrity', group: 'Technology',
    employers: 'Platforms, AI companies, outsourcing firms, regulators',
    evidence: 'EU Digital Services Act; UK Online Safety Act 2023; content-moderation outsourcing industry; moderator wellbeing litigation',
    rows: `Content Moderator|Escalated Content Policy Specialist|VE32e|12,23,27|Automated moderation|Borderline judgment, context|AI moderation decisions|Rules on escalated content|Policy, languages|r,c,d
Trust & Safety Manager|Trust & Safety Policy Lead|VA32s|13,37,30|Classifiers|Policy design, appeals|Enforcement quality|Writes policy, oversees enforcement|Policy, leadership|r
—|Platform Appeals Reviewer|NA32e|39,12,5|Automated takedowns|Fair human appeals (DSA Art. 20)|Contested takedowns|Reviews user appeals|Policy|r,c,d
—|AI-Generated Content Labelling Auditor|NE22i|35,37,31|Watermark detection|Assessing disclosure compliance|AI labels|Audits labelling compliance|Policy, media|r,f
—|Moderator Wellbeing Lead|NE22i|1,9,45|—|Protecting moderators’ mental health|—|Runs wellbeing programs|Psychology|r`,
  },
  {
    name: 'Cross-industry AI oversight', group: 'AI-native',
    employers: 'Any organisation deploying AI at scale; consultancies; regulators',
    evidence: 'EU AI Act Art. 14 (human oversight), Art. 26 (deployer duties); NIST AI RMF; ISO/IEC 42001; IAPP AIGP credential; WEF Future of Jobs 2025',
    rows: `—|AI Output Assurance Specialist|NE43i|31,32,33,34|Produces outputs at scale|Independent sign-off|AI outputs before release|Samples, checks and certifies AI outputs|Domain expertise, QA methods|r,f,c
—|Human Oversight Operations Manager|NE32m|39,36,16|Automated operations|Owning human oversight design|Oversight effectiveness|Designs oversight rotas, escalation paths, KPIs|Ops, risk|c
—|Human-AI Interaction Auditor|NS22p|24,31,12|—|Assessing over-reliance, automation bias|Human-AI workflows|Audits how people actually use AI|Human factors, audit|r,f
—|AI Decision Appeals Specialist|NE32i|39,12,5,13|Decisions|Human reconsideration|Contested AI decisions|Handles appeals across domains|Domain + fairness|r,c
—|Human Responsibility and Risk Officer|NS23x|14,16,18|—|Assigning named accountability for AI decisions|Responsibility maps|Maintains RACI for AI systems|Risk, governance|r
—|AI Relationship and Trust Manager|NS22i|6,7,44|AI agents interact with customers|Repairing trust after AI failures|Trust signals|Manages customer trust after AI incidents|CX, communication|r,c
—|Autonomous Systems Safety Supervisor|NE32s|36,20,39,51|Autonomous operation|Stop authority, safety case|System behaviour|Supervises autonomous fleets/plants|Safety engineering|c
—|Autonomous Infrastructure Field Supervisor|NS32i|46,36,40|Robots operate in field|Physical intervention|Robot work|Oversees robots on sites, intervenes|Field ops, robotics|c,d
—|Synthetic Media Authenticity Investigator|NE32p|35,38,54|Detection|Investigation and attestation|Suspected synthetic media|Investigates deepfakes for firms/courts|Forensics|r,f
—|AI Generated Product Quality Inspector|NS22i|33,40,46|AI designs products|Physical testing and safety|Products|Tests AI-designed goods|QC|c,d
—|AI Agent Operations Manager|NE33m|39,16,27|Agents do work|Assigning, auditing and stopping agents|Agent performance and spend|Manages "digital workers" alongside people|Ops, tooling|r,c
—|AI Ethics Board Secretary|NE22p|13,12,17|—|Structured ethical review|Use cases|Runs ethics review boards|Ethics, governance|r
—|Model Behaviour Incident Responder|NE22i|36,20,6|—|Rapid response to harmful AI behaviour|Incidents|Triage and fix AI misbehaviour in production|Ops, comms|r
—|Human Fallback Service Designer|NS22i|10,24,28|—|Designing guaranteed human alternatives|Fallback coverage|Designs "talk to a human" paths|Service design|r,f
—|AI Literacy Educator (Community)|NE32e|44,24,49|—|Teaching citizens to use AI safely|—|Runs community AI workshops|Teaching|f,c,d
—|AI Provenance and Watermark Engineer|NE22p|54,35|Watermarking|Standards and attestations|Content credentials|Implements C2PA and provenance|Engineering|r
—|Personal AI Advisor|NS32i|6,10,7|Personal agents|Configuring and supervising someone’s AI|Agent actions|Sets up and supervises AI for individuals/SMEs|AI tools, trust|r,f,c,d
—|Algorithmic Accountability Journalist|NE22i|38,32,17|Data analysis|Holding AI deployers to account|AI claims|Investigates AI harms|Journalism, data|r,f`,
  },
];
