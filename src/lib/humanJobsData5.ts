// Human Advantage job database, part 5: additional industries found while building the map.
// Row format documented in humanJobsData1.ts.
import type { IndustrySeed } from './humanJobsTypes.ts';

export const DATA_5: IndustrySeed[] = [
  {
    name: 'Education technology', group: 'Education',
    employers: 'EdTech companies, school districts, ministries of education',
    evidence: 'AI tutors deployed in schools (e.g. Khanmigo pilots); student data privacy laws (FERPA, COPPA, GDPR-K)',
    rows: `EdTech Product Manager|Learning Outcomes Product Owner|VE32i|40,15,24|Personalised content|Proving real learning gains|Efficacy claims|Runs efficacy studies, owns outcomes|Product, learning science|r
—|AI Tutor Pedagogy Reviewer|NE32i|33,24,13|Tutoring dialogue|Pedagogical soundness, child safety|Tutor transcripts|Reviews AI tutor behaviour with teachers|Teaching, QA|r,f,c
—|Student Data Protection Lead|NE22p|37,13,14|—|Children’s data rights|Data flows|Approves EdTech data use|Privacy law, education|r
Curriculum Developer|Curriculum Architect (AI-Assisted)|VE22i|41,21,33|Generates materials|Coherence, standards, culture fit|Accuracy and bias|Designs curricula, checks AI materials|Teaching, curriculum|r,f,c`,
  },
  {
    name: 'Telecommunications', group: 'Technology',
    employers: 'Carriers, network vendors, ISPs',
    evidence: 'Network automation (O-RAN, AIOps) adoption; field technician demand for fibre and 5G rollouts',
    rows: `Field Technician|Fibre and 5G Field Technician|XA42e|46,47,36|Fault localisation|Installation and repair on site|—|Installs and fixes network equipment|Telecom certifications|c,d
Network Operations Engineer|Autonomous Network Supervisor|VE32i|39,36,20|Self-optimising networks|Approving changes, outages|Automated actions|Supervises network automation|Networking|r
Retail Telecom Advisor|Connectivity and Digital Help Advisor|VE22e|1,5,10|Online sales|Helping people choose and set up|—|Advises customers in store|Customer service|c,d
—|Scam Call and SIM-Swap Investigator|NE22i|38,35|Fraud detection|Investigation and victim support|Suspicious account changes|Investigates telecom fraud|Fraud investigation|r,c`,
  },
  {
    name: 'Music and audio', group: 'Creative',
    employers: 'Labels, studios, publishers, streaming platforms, venues',
    evidence: 'AI music generation litigation (labels v. Suno/Udio, 2024); voice-clone rights debates; live music revenue resilience',
    rows: `Musician|Live Performer and Musician|XA22i|4,48,41|Generation tools|Live performance and authenticity|—|Performs, records, builds fans|Musicianship|f,c,d
Music Producer|Producer and Sound Director|VE22i|42,41,7|Stems, mastering|Taste, artist relationships|Rights in samples|Produces records with artists|Production|r,f
—|Voice and Music Rights Clearance Specialist|NE22p|37,35,43|Similarity detection|Licensing and consent|AI-generated tracks|Clears rights for AI-assisted music|Music law, licensing|r,f
Sound Engineer|Live Sound Engineer|XA22i|46,48,36|Auto-mixing|Live adjustment|—|Runs live sound|Audio engineering|f,c,d
Music Teacher|Music Teacher|XA22i|4,46,24|Practice apps|Technique, motivation|—|Teaches instrument|Musicianship|f,c,d`,
  },
  {
    name: 'Fashion and textiles', group: 'Consumer',
    employers: 'Brands, manufacturers, ateliers, resale platforms',
    evidence: 'Generative design in fashion; EU textile strategy and digital product passport; luxury authentication market',
    rows: `Fashion Designer|Creative Fashion Director|VE22s|41,42,23|Design variations|Vision, cultural relevance|Originality|Directs collections|Design|f
Tailor|Tailor and Alterations Specialist|XA22e|46,55|Body scanning|Fitting by hand|—|Fits and alters garments|Tailoring|f,c,d
—|Luxury Goods Authenticator|NA32p|35,55,54|Image-based authentication|Expert physical inspection|Items|Authenticates resale goods|Product expertise|f,c,d
Garment Technologist|Fit and Quality Technologist|VE22i|33,46|3D sampling|Real fit on bodies|Samples|Fits samples, approves production|Garment tech|c
—|Supply Chain Labour Rights Auditor (Textiles)|NE22p|38,12,23|Risk screening|Worker interviews|Factories|Audits factories|Auditing, languages|f`,
  },
  {
    name: 'Mining and resources', group: 'Industry',
    employers: 'Mining companies, contractors',
    evidence: 'Autonomous haul trucks widely deployed in large mines; mine safety regulation (MSHA etc.)',
    rows: `Haul Truck Driver|Autonomous Haulage Controller|VE32e|39,36,22|Autonomous trucks|Remote supervision, interventions|Fleet behaviour|Monitors autonomous haulage|Training|c,d
Mine Safety Officer|Mine Safety Supervisor|XA22i|36,20,14|Gas and ground sensors|Stop-work authority|Sensor alerts|Inspects, enforces safety|Certification|c,d
Geologist|Exploration Geologist|VE22p|55,21,19|Prospectivity models|Field validation|Models|Fieldwork, drilling decisions|Geology|—
Heavy Equipment Mechanic|Autonomous Equipment Mechanic|VE32i|46,27|Diagnostics|Repair in harsh conditions|—|Repairs autonomous fleets|Mechanics|c,d
—|Community and Indigenous Relations Lead|XA22s|6,23,43|—|Consent and benefit agreements|Commitments|Negotiates with communities|Community relations|—`,
  },
  {
    name: 'Maritime and ports', group: 'Mobility',
    employers: 'Shipping lines, ports, navies, offshore operators',
    evidence: 'IMO work on Maritime Autonomous Surface Ships (MASS) code; automated container terminals',
    rows: `Ship Captain|Ship Master (Smart Ship)|VA22s|14,36,48|Route optimisation, autonomy aids|Command responsibility|Automation|Commands vessel|Master licence|—
—|Remote Ship Operations Officer|NE23i|39,36,22|Autonomous navigation|Remote control and intervention|Vessel behaviour|Monitors autonomous ships from shore|Maritime licence|—
Crane Operator|Remote Crane Operator|VE22e|46,36|Automated cranes|Remote control of exceptions|—|Operates cranes remotely|Certification|c,d
Port Security Officer|Port Security Officer|XA22e|36,38|Scanning AI|Inspection decisions|AI flags|Inspects containers|Training|c,d
Marine Surveyor|Marine Surveyor|XA22p|51,46,31|Drone inspection|Certified surveys|Vessel condition|Surveys vessels|Certification|f`,
  },
  {
    name: 'Water and wastewater', group: 'Industry',
    employers: 'Water utilities, municipalities',
    evidence: 'Licensed operator requirements; cyber attacks on water systems (CISA advisories)',
    rows: `Water Treatment Operator|Water Treatment Operator (Automated Plant)|VE32e|36,14,51|SCADA automation|Licensed responsibility for safe water|Automated dosing|Runs plant, responds to alarms|Operator licence|c,d
—|Water Utility OT Security Specialist|NE22p|36,18|Anomaly detection|Response to cyber threats|OT alerts|Secures control systems|OT security|—
Field Crew|Water Network Field Technician|XA32e|46,47|Leak detection|Repairs|—|Repairs mains and leaks|Training|c,d`,
  },
  {
    name: 'Public health', group: 'Health',
    employers: 'Health agencies, WHO, NGOs, hospitals',
    evidence: 'AI disease surveillance; health misinformation research; CDC/WHO workforce reports',
    rows: `Epidemiologist|Outbreak Signal Validator|VE22p|31,19,30|Surveillance signals|Validating outbreaks, public messaging|AI signals|Investigates signals, advises officials|Epidemiology|r
Health Educator|Community Health Communicator|VE22i|6,23,44|Content drafting|Trusted messaging|Health claims|Runs outreach in communities|Health promotion|c
—|Health Misinformation Response Specialist|NE22i|32,44,6|Monitoring|Credible responses|Viral claims|Counters misinformation|Communication, health|r,c
Contact Tracer|Community Outreach Worker|VE21e|1,23|Exposure apps|Personal outreach|—|Reaches people in person|Training|c,d`,
  },
  {
    name: 'Hospital administration', group: 'Health',
    employers: 'Hospitals, health systems',
    evidence: 'Revenue-cycle automation; prior-authorisation AI controversies and lawsuits (2023–25)',
    rows: `Medical Coder|Clinical Coding Auditor|VE32e|31,37,34|Automated coding|Audit and compliance|AI codes|Audits coded charts|Coding certification|r,c,d
Patient Access Rep|Patient Navigator|VE32e|1,10,5|Scheduling bots|Guiding patients through care|—|Helps patients with access and billing|Customer service|c,d
—|Prior Authorisation Appeals Specialist|NE32i|39,12,32|Automated denials|Clinical appeals|Denials|Fights unjustified denials|Clinical/billing knowledge|r,c
Hospital Administrator|Health System AI Governance Lead|VE22x|14,16,13|—|Accountability for clinical AI|AI portfolio|Chairs AI governance committee|Health admin|—
Patient Advocate|Patient Advocate|XA22i|1,6,8|—|Speaking for patients|—|Resolves complaints|Healthcare experience|f,c`,
  },
  {
    name: 'Health insurance and benefits', group: 'Finance & Business',
    employers: 'Payers, TPAs, employers',
    evidence: 'Litigation over algorithmic claim denials (2023–24); state laws requiring physician review of AI-driven denials (e.g. California SB 1120, 2024)',
    rows: `Utilization Review Nurse|Medical Necessity Reviewer|VE32i|51,11,39|Automated review|Physician/nurse sign-off on denials|Algorithmic denials|Reviews cases, signs decisions|RN/MD|r
Benefits Specialist|Benefits Navigator|VE22e|1,5|Benefits chatbots|Complex member situations|—|Helps members understand benefits|HR/benefits|r,c,d
—|Claims Algorithm Oversight Analyst|NE22p|31,12,39|—|Monitoring denial patterns|Denial algorithms|Audits payer algorithms|Analytics, health|r`,
  },
  {
    name: 'Urban planning and housing', group: 'Public & Social',
    employers: 'Cities, housing authorities, developers',
    evidence: 'Digital twins of cities; planning reform debates; housing affordability programs',
    rows: `Urban Planner|Participatory Urban Planner|VA22i|49,23,30|Scenario modelling|Community voice, political trade-offs|Models|Runs consultations, drafts plans|Planning|r
Housing Officer|Housing Support Officer|XA32e|1,10,8|Allocation systems|Vulnerable tenants|Allocation decisions|Supports tenants|Training|c,d
—|City Digital Twin Steward|NE22i|33,21|Simulations|Ensuring the twin reflects reality|Model data|Maintains city models|GIS|r
Code Enforcement Officer|Code Enforcement Officer|XA22e|46,8|Imagery detection|Site visits, discretion|AI flags|Inspects properties|Training|c,d`,
  },
  {
    name: 'Libraries and information', group: 'Education',
    employers: 'Public libraries, universities, companies',
    evidence: 'Library roles expanding to digital literacy; ALA guidance on AI literacy',
    rows: `Librarian|Information Literacy and AI Navigator|VE22i|32,44,49|Search and recommendations|Teaching source evaluation|Sources|Teaches AI and information literacy|MLIS|c
Records Manager|Information Governance Specialist|VE22i|37,54|Auto-classification|Retention decisions|Records|Owns retention and legal hold|Records management|r
—|Knowledge Base Curator for AI|NE32i|33,32,21|Retrieval|Keeping sources accurate|Knowledge sources|Curates content that AI assistants rely on|Information science|r,c`,
  },
  {
    name: 'Faith and spiritual care', group: 'Personal',
    employers: 'Religious organisations, hospitals, hospices',
    evidence: 'Chaplaincy in healthcare; low AI exposure for pastoral roles (ILO GenAI exposure studies)',
    rows: `Clergy|Faith Leader|XA22s|2,49,12|Sermon drafts|Pastoral presence, community|—|Leads worship and pastoral care|Ordination|c
Hospice Chaplain|Hospice Chaplain|XA22i|2,9,1|—|Presence at end of life|—|Supports dying and families|CPE|c`,
  },
  {
    name: 'Gig and platform work', group: 'Personal',
    employers: 'Platforms, independent workers',
    evidence: 'EU Platform Work Directive (2024) on algorithmic management and human review',
    rows: `Gig Worker|Independent Service Provider|XA32e|46,47,7|Algorithmic dispatch|Doing the work, customer care|—|Delivers services via platforms|Varies|f,c,d
—|Algorithmic Management Reviewer|NE22i|39,12,8|Automated deactivations|Human review of worker decisions|Deactivations|Reviews worker appeals|Labour policy|r,c
—|Platform Worker Advocate|NE22i|43,6,12|—|Representing workers|—|Negotiates with platforms|Organising|c,d`,
  },
  {
    name: 'Private investigation and due diligence', group: 'Law & Governance',
    employers: 'Investigation firms, law firms, corporates',
    evidence: 'OSINT tools; KYC/KYB due diligence requirements; synthetic identity fraud growth',
    rows: `Private Investigator|Investigator (OSINT and Field)|VE22i|38,35,22|OSINT aggregation|Field work, legal limits|Evidence|Investigates people and companies|Licence|f,c,d
Due Diligence Analyst|Enhanced Due Diligence Specialist|VE32i|38,18,31|Screening|Judging adverse findings|Screening hits|Investigates high-risk clients|KYC|r,c
—|Synthetic Identity Investigator|NE22i|35,38|Pattern detection|Confirming fake identities|Identities|Investigates synthetic IDs|Fraud|r`,
  },
  {
    name: 'Beauty and wellness', group: 'Personal',
    employers: 'Salons, spas, clinics, independents',
    evidence: 'BLS personal care occupations; AI skin analysis apps; cosmetic procedure regulation',
    rows: `Esthetician|Skin Care Specialist|XA32e|52,46,6|Skin analysis apps|Hands-on treatment|AI skin assessments|Treats clients|Licence|f,c,d
Makeup Artist|Makeup Artist|XA22e|42,46|Virtual try-on|Artistry in person|—|Applies makeup for events/media|Training|f,c,d
Nail Technician|Nail Technician|XA22e|46,42|Nail robots (limited)|Craft and conversation|—|Provides nail services|Licence|f,c,d
Wellness Coach|Wellness Coach|XA22e|1,44,4|Apps|Accountability and support|—|Coaches clients|Certification|r,f,c,d`,
  },
  {
    name: 'Space and satellites', group: 'Technology',
    employers: 'Space agencies, satellite operators, defence',
    evidence: 'Autonomous collision-avoidance; growth of satellite constellations; space traffic coordination',
    rows: `Satellite Operator|Constellation Operations Supervisor|VE22i|39,36|Autonomous station-keeping|Anomaly response|Autonomy decisions|Supervises satellites|Engineering|—
—|Space Traffic Coordination Analyst|NE23p|22,43,18|Conjunction screening|Negotiating manoeuvres between operators|Collision alerts|Coordinates manoeuvres|Orbital mechanics|r
Earth Observation Analyst|Earth Observation Verification Analyst|VE22i|31,40|Automated detection|Confirming findings|AI detections|Validates imagery findings|GIS|r,f`,
  },
  {
    name: 'Chemicals and process industries', group: 'Industry',
    employers: 'Chemical plants, refineries, pharma manufacturing',
    evidence: 'Process safety management regulation (OSHA PSM, Seveso III); advanced process control',
    rows: `Process Operator|Control Room Operator|VE32e|36,20,22|Advanced process control|Abnormal situation management|Automated control|Monitors and intervenes|Training|c,d
Process Safety Engineer|Process Safety Engineer|XA22p|18,36,51|Hazard analysis support|HAZOP leadership, sign-off|Safety studies|Leads HAZOPs|Engineering|—
—|Alarm Management Specialist|NE22i|36,24|Alarm rationalisation|Human factors in control rooms|Alarm floods|Designs alarm systems|Human factors|—`,
  },
  {
    name: 'Elections and democracy', group: 'Public & Social',
    employers: 'Election authorities, civil society, platforms',
    evidence: 'Deepfake incidents in elections (2024 global elections); election administration standards',
    rows: `Election Official|Election Integrity Officer|VE22i|17,36,6|Logistics|Public trust, verification|Results|Runs elections, audits results|Training|c
—|Election Deepfake Rapid Response Analyst|NE22p|35,32,44|Detection|Rapid verification and public correction|Political media|Verifies and responds to deepfakes|OSINT|r
Poll Worker|Poll Worker|XA21e|6,8|—|Neutral presence|—|Helps voters|Training|c,d`,
  },
  {
    name: 'Diplomacy and international relations', group: 'Public & Social',
    employers: 'Foreign ministries, international organisations',
    evidence: 'AI governance diplomacy (Bletchley/Seoul/Paris summits, UN AI resolutions 2024)',
    rows: `Diplomat|Diplomat|XA22s|43,23,6|Briefings, translation|Negotiation and relationships|Briefings|Negotiates, represents|Foreign service|—
—|AI Governance Diplomat|NE22s|43,13,30|—|International AI agreements|Commitments|Negotiates AI agreements|Policy, diplomacy|—
Interpreter|Conference and Diplomatic Interpreter|XA22p|23,48,17|Machine interpretation|High-stakes nuance and confidentiality|—|Interprets live|Languages|f`,
  },
];
