// Human Advantage job database, part 3: food, mobility, hospitality, health and life sciences.
// Row format documented in humanJobsData1.ts.
import type { IndustrySeed } from './humanJobsTypes.ts';

export const DATA_3: IndustrySeed[] = [
  {
    name: 'Agriculture', group: 'Industry',
    employers: 'Farms, agribusiness, co-ops, agtech firms',
    evidence: 'FAO reports on digital agriculture; autonomous tractors and drone spraying commercially available; agricultural extension services',
    rows: `Farm Manager|Precision Farm Operator|VE32i|21,22,47,16|Autonomous machinery, yield models|Land decisions, risk, weather judgment|Model recommendations|Supervises autonomous equipment, makes crop decisions|Agronomy, ag tech|c,d
Agronomist|Field Agronomy Advisor|VA22i|6,21,46|Satellite crop analytics|Ground-truthing, farmer trust|Remote-sensing advice|Walks fields, advises farmers|Agronomy degree/certs|f
—|Autonomous Farm Equipment Technician|NE32e|46,36,27|Self-diagnosis|Field repair, calibration|—|Repairs and calibrates autonomous machinery|Mechanics, electronics|c,d
Agricultural Extension Officer|Digital Agriculture Extension Agent|VA22i|23,6,44|Advisory chatbots|Trust with smallholders, demonstration|Advice relevance|Trains farmers, validates digital advice locally|Agriculture, teaching|c
Livestock Worker|Animal Welfare and Herd Specialist|VA22e|46,10,52|Health monitoring sensors|Handling animals, welfare judgment|Sensor alerts|Cares for animals, acts on alerts|Animal husbandry|c,d
Farm Worker|Harvest and Field Technician|XA32e|46,47|Harvest robots for some crops|Delicate and variable harvest work|—|Harvests, prunes, supervises robots|Physical skill|c,d`,
  },
  {
    name: 'Food production', group: 'Industry',
    employers: 'Food manufacturers, processors, regulators',
    evidence: 'Food safety regulation (FSMA, HACCP); machine-vision sorting; food fraud authentication',
    rows: `Food Safety Manager|Food Safety Assurance Lead|VA32i|36,14,37|Sensor monitoring, traceability|HACCP accountability, recall decisions|Monitoring data|Owns safety plan, leads audits|HACCP, food science|c
Quality Technician|Food Quality and Sensory Specialist|VA22e|42,34|Optical sorting|Taste, smell, sensory panels|Product quality|Runs sensory tests, checks batches|Food science basics|c,d
—|Food Authenticity Investigator|NE22p|35,38,54|Spectral analysis|Investigating fraud and origin claims|Origin and labelling|Investigates food fraud|Analytical chemistry, investigation|f
Food Technologist|Product Developer (AI-Assisted Formulation)|VE22i|42,41,33|Formulation suggestions|Taste and consumer acceptance|Formulation safety|Develops and tests recipes|Food science|—
Artisan Food Producer|Craft Food Maker|XA22i|55,42,49|—|Craft, provenance, community|—|Makes and sells craft food|Craft skills|f,c,d`,
  },
  {
    name: 'Automotive', group: 'Mobility',
    employers: 'OEMs, dealerships, repair shops, AV companies',
    evidence: 'SAE J3016 automation levels; UNECE R157; robotaxi deployments in several cities (2024–26); EV technician shortages',
    rows: `Auto Mechanic|EV and ADAS Technician|VE42i|46,55,27|Diagnostics software|Physical repair, calibration|ADAS calibration|Repairs EVs, calibrates sensors|ASE/EV certs|c,d
—|Autonomous Vehicle Safety Operator|NA32e|36,22,20|Driving|Intervening when AV fails|AV behaviour|Monitors AVs on-road or remotely, intervenes|Driving record, training|c,d
—|Remote Vehicle Assistance Operator|NA32e|39,25,22|Driving autonomously|Guiding AVs through ambiguous situations|AV requests|Provides remote guidance to robotaxis|Training, situational awareness|c,d
Car Salesperson|Mobility Advisor|VE22e|6,43,10|Online configurators|Trust, trade-in negotiation|—|Advises on EV/AV options|Sales|c,d
—|AV Incident Investigator|NE23p|38,30,14|Telemetry analysis|Root cause including human factors|Crash data|Investigates AV incidents|Accident reconstruction, data|f
Automotive Engineer|Vehicle Safety Validation Engineer|VE32p|31,36,18|Simulation testing|Safety case sign-off|Simulation coverage|Builds safety cases, signs off releases|ISO 26262, SOTIF|—`,
  },
  {
    name: 'Transportation', group: 'Mobility',
    employers: 'Transit agencies, trucking firms, rail, ports',
    evidence: 'Autonomous trucking pilots; rail/transit safety regulation; BLS truck driver occupation',
    rows: `Truck Driver|Long-Haul Driver and Autonomy Hub Operator|VE32e|36,22,46|Highway autonomy (pilots)|Urban legs, loading, exceptions|Autonomous handoffs|Drives first/last mile, supervises autonomous legs|CDL|c,d
Bus Driver|Transit Operator and Passenger Safety Lead|VA32e|1,36,8|Route optimisation|Passenger care, safety, conflict|—|Drives, assists passengers, de-escalates|Licence|c,d
Dispatcher|Fleet Orchestration Supervisor|VE22i|22,39,48|Automated dispatch|Exceptions, emergencies|Dispatch decisions|Oversees automated dispatch, handles incidents|Dispatch, logistics|c,d
—|Remote Fleet Operations Monitor|NE32e|39,36,20|Autonomous driving|Monitoring many vehicles, interventions|Vehicle alerts|Monitors autonomous fleets from control centre|Training|c,d
Train Conductor|Rail Passenger Safety Officer|VA22e|36,1,8|Automatic train operation|Passenger safety and assistance|—|Assists passengers, handles incidents|Rail certification|c,d`,
  },
  {
    name: 'Logistics', group: 'Mobility',
    employers: '3PLs, parcel carriers, retailers, ports',
    evidence: 'Warehouse robotics deployments (Amazon, Ocado, etc.); delivery drone/robot pilots',
    rows: `Warehouse Worker|Warehouse Robotics Associate|VE42e|46,27,47|Picking robots, AMRs|Exception handling, complex picks|Robot errors|Handles exceptions, clears jams, picks odd items|Safety, basic tech|c,d
Warehouse Supervisor|Robotic Fulfilment Floor Lead|VE32i|45,36,48|Orchestration software|Safety, people, peak issues|Throughput and safety|Leads mixed teams|Leadership, WMS|c,d
Delivery Driver|Last-Mile Delivery Specialist|XA32e|46,22,1|Routing, drones for some deliveries|Doorstep complexity, customer care|—|Delivers, handles special cases|Licence|c,d
—|Robot Fleet Technician|NE42e|46,27,36|Self-diagnosis|Field repair|—|Maintains AMRs, sorters, drones|Mechatronics|c,d
Customs Broker|Trade Compliance Specialist|VE22i|37,14,51|Classification automation|Licensed declarations, disputes|HS code classification|Validates classifications, handles audits|Licence, trade law|r`,
  },
  {
    name: 'Supply chain management', group: 'Mobility',
    employers: 'Manufacturers, retailers, governments',
    evidence: 'AI demand forecasting adoption; supply-chain due diligence laws (EU CSDDD, German LkSG, UFLPA)',
    rows: `Supply Chain Planner|Supply Chain Decision Owner|VE32i|11,18,30|Forecasting, replenishment|Disruption judgment, trade-offs|Forecasts|Overrides forecasts, manages disruptions|Planning, analytics|r
Buyer|Supplier Relationship Manager|VE32i|43,7,6|Spend analysis, auto-sourcing|Negotiation, partnership|Supplier claims|Negotiates, develops suppliers|Procurement, negotiation|r,c
—|Supply Chain Due Diligence Investigator|NE32p|38,12,23|Risk screening|On-site audits, forced-labour judgment|Supplier claims|Audits suppliers, interviews workers|Auditing, languages, ethics|f
Supply Chain Director|Resilience and Risk Owner|VE22x|16,18,30|Scenario modelling|Strategy and accountability|Risk models|Owns resilience strategy|Leadership|—
—|Autonomous Procurement Agent Supervisor|NS23i|39,43,37|Agents negotiate small purchases|Approving deals, exceptions|Agent negotiations|Supervises procurement agents|Procurement, tooling|r`,
  },
  {
    name: 'Aviation', group: 'Mobility',
    employers: 'Airlines, airports, MROs, regulators, drone operators',
    evidence: 'ICAO/FAA/EASA licensing; EASA AI roadmap; pilot and technician shortage forecasts (Boeing/Airbus outlooks)',
    rows: `Airline Pilot|Airline Pilot (Advanced Automation)|VA32p|36,14,48,51|Autopilot, flight management|Command authority, emergencies|Automation modes|Flies, monitors automation, handles abnormal events|ATPL|—
Air Traffic Controller|Air Traffic Controller|XA32p|22,16,36|Conflict detection tools|Separation responsibility|Automated advisories|Manages traffic, decides clearances|Licence|—
Aircraft Maintenance Technician|Aircraft Maintenance Engineer|XA42i|46,51,33|Predictive maintenance|Licensed sign-off|Work done|Inspects, repairs, certifies release|Part 66/A&P licence|c,d
Flight Attendant|Cabin Safety and Care Professional|XA22e|1,36,8|—|Safety, care, conflict|—|Ensures safety, cares for passengers|Training|c,d
—|Drone Operations and Airspace Supervisor|NE32i|36,37,22|Autonomous flight|Remote pilot responsibility, airspace|Flight plans|Supervises BVLOS drone fleets|Remote pilot licence|c,d
—|Aviation AI Certification Specialist|NE23p|31,37,51|—|Certifying ML in airborne systems|Learning assurance|Works on AI certification with regulators|Avionics, safety|—`,
  },
  {
    name: 'Tourism and travel', group: 'Consumer',
    employers: 'Tour operators, agencies, destinations, DMCs',
    evidence: 'AI trip planners mainstream; travel advisors positioning on complex/luxury trips (ASTA data); experience tourism growth',
    rows: `Travel Agent|Travel Advisor and Trip Designer|VE32i|10,7,21,47|Itinerary generation, booking|Curated experiences, crisis support|Bookings and visas|Designs complex trips, rescues travellers|Destination knowledge|r,f,c,d
Tour Guide|Experience Guide and Storyteller|XA32e|4,23,48|Audio guides|Live storytelling, safety, connection|—|Guides groups, adapts in the moment|Local knowledge, languages|f,c,d
—|Travel Crisis Concierge|NE22i|1,47,48|Disruption alerts|Real-time rescue|—|Rebooks and supports during disruptions|Ops, empathy|r,c
Destination Manager|Sustainable Destination Steward|VE22s|49,30,23|Visitor analytics|Balancing community and tourism|Impact|Manages tourism impacts with locals|Tourism management|—
Adventure Guide|Adventure and Outdoor Guide|XA22i|36,46,48|—|Safety in wilderness|—|Leads treks, climbing, diving|Certifications|f,c,d`,
  },
  {
    name: 'Hospitality', group: 'Consumer',
    employers: 'Hotels, resorts, event venues',
    evidence: 'Hotel automation (kiosks, chat); labour shortages in hospitality (AHLA, BLS); luxury segment emphasis on personal service',
    rows: `Front Desk Agent|Guest Experience Host|VE32e|1,10,8|Check-in kiosks, chat|Welcome, problem-solving|—|Greets, resolves issues, personalises stays|Hospitality, languages|c,d
Concierge|Personal Concierge|XA22i|10,7,23|Recommendations|Insider access, relationships|—|Arranges experiences, solves requests|Local network|f,c,d
Housekeeper|Housekeeping Specialist|XA32e|46,33|Robot vacuums|Detailed cleaning, guest privacy|—|Cleans and inspects rooms|Attention to detail|c,d
Hotel Manager|Hospitality Operations Leader|VE22m|45,8,47|Revenue management|Team culture, service recovery|Revenue decisions|Leads teams, handles VIPs and crises|Hospitality management|c
Event Planner|Event and Experience Designer|VA32i|41,47,48,7|Logistics planning|Vision, vendors, on-day improvisation|Vendor reliability|Designs and runs events|Event management|f,c,d
—|Hospitality Robot Coordinator|NS22e|47,27|Service robots|Recovery when robots fail|—|Manages service robots and guest interactions|Tech basics, hospitality|c,d`,
  },
  {
    name: 'Restaurants and food services', group: 'Consumer',
    employers: 'Restaurants, catering, institutional food',
    evidence: 'Kitchen robotics and AI ordering pilots; BLS food service occupations among largest employers',
    rows: `Chef|Chef and Culinary Creative|XA32i|42,41,55,45|Recipe suggestions, inventory|Taste, creativity, kitchen leadership|—|Creates menus, leads kitchen|Culinary training|c,d
Line Cook|Line Cook|XA32e|46,47|Fry/drink robots|Variable cooking under pressure|—|Cooks, plates, adapts|Kitchen skills|c,d
Server|Hospitality Server|XA32e|1,10,7|Ordering tablets|Warmth, recommendations, recovery|—|Serves guests, reads the table|People skills|c,d
Restaurant Manager|Restaurant Experience Manager|VE22m|45,8,47|Scheduling, ordering|Team, guest recovery|—|Leads team, handles guests|Management|c,d
Sommelier|Sommelier and Beverage Curator|XA21p|42,7,55|Pairing suggestions|Taste, storytelling|—|Curates lists, guides guests|Certification|f,c
Catering Manager|Dietary Safety Catering Lead|VE22i|36,14,10|Allergen tracking|Allergen accountability|Allergen labels|Ensures dietary safety for events|Food safety|c,d`,
  },
  {
    name: 'Medicine', group: 'Health',
    employers: 'Hospitals, clinics, health systems, telehealth',
    evidence: 'FDA list of AI-enabled medical devices (hundreds authorised, mostly radiology); medical licensure; WHO guidance on AI ethics in health (2021, LMM guidance 2024)',
    rows: `Physician|AI-Assisted Clinical Decision and Patient Care Specialist|VA43s|14,51,1,11|Documentation, differential suggestions|Diagnosis, consent, care decisions|AI suggestions|Examines, decides, explains to patients|MD, clinical training|—
Radiologist|Radiologist (AI-Augmented Reader)|VA33p|34,51,27|Detection and triage|Final read, complex cases, liability|AI findings|Reads with AI, overrides, consults|Radiology residency|r
—|Clinical AI Safety Officer|NE32s|39,36,14,18|Monitoring|Governing AI tools in clinical use|AI performance drift|Approves clinical AI, investigates incidents|Clinical + informatics|—
—|AI Patient Experience Coordinator|NS22i|1,5,10|AI triage and scheduling|Human contact for patients in automated pathways|Patient journey|Supports patients navigating AI-driven care|Healthcare admin, empathy|c,d
Medical Scribe|Clinical Documentation Reviewer|VE32e|34,32,37|Ambient AI scribes|Accuracy of notes|AI-generated notes|Reviews and corrects AI notes|Medical terminology|r,c,d
Surgeon|Robotic Surgeon|XA22p|46,14,48|Robot assistance|Operative judgment and skill|—|Operates with robotic systems|Surgical training|—
Clinical Informaticist|Clinical AI Implementation Lead|VA32s|28,29,40|—|Workflow fit, clinician adoption|Real clinical outcomes|Implements AI tools, trains clinicians|Clinical informatics|—
Palliative Care Physician|Palliative Care Physician|XA32p|1,2,9,12|—|End-of-life conversations|—|Leads goals-of-care discussions|Palliative training|—
—|Medical AI Second-Opinion Reviewer|NS22p|31,34,51|Patient-facing AI advice|Reviewing AI advice patients received|Consumer AI health advice|Reviews AI-derived advice for patients|Medical licence|r,f`,
  },
  {
    name: 'Nursing', group: 'Health',
    employers: 'Hospitals, care homes, home health, schools',
    evidence: 'WHO State of the World’s Nursing 2025 projects continued global shortage; nurse licensure; nurses’ unions positions on AI',
    rows: `Registered Nurse|Registered Nurse (AI-Supported Care)|VA43i|1,52,36,27|Charting, monitoring alerts, scheduling|Bedside care, assessment, advocacy|Early-warning alerts|Assesses, cares, escalates, educates|RN licence|c
Nurse Practitioner|Nurse Practitioner|XA43s|11,51,6|Decision support|Diagnosis and prescribing|AI suggestions|Sees patients independently|NP licence|r
—|Virtual Nursing Monitor|NA32i|39,36,1|Remote monitoring|Interpreting alerts, coaching bedside nurses|Remote alerts|Monitors patients remotely, supports bedside teams|RN licence|r
Home Health Nurse|Home and Community Care Nurse|XA42i|52,10,22|Remote monitoring|Hands-on care at home|Device data|Visits homes, manages chronic conditions|RN licence|c
Nursing Assistant|Patient Care Assistant|XA42e|52,1,46|Lifting aids|Personal care, comfort|—|Helps patients move, eat, wash|CNA certificate|c,d
Nurse Manager|Nursing Workforce and Safety Lead|VE22m|45,36,14|Staffing algorithms|Safe staffing judgment|Algorithmic staffing|Leads units, overrides staffing models|Leadership, RN|—`,
  },
  {
    name: 'Dentistry', group: 'Health',
    employers: 'Dental practices, DSOs, hospitals',
    evidence: 'FDA-cleared AI dental imaging tools; dental licensure',
    rows: `Dentist|Dentist (AI-Assisted Diagnostics)|VA32s|51,46,6|Caries/X-ray detection|Diagnosis, treatment, hands-on procedures|AI findings|Diagnoses and treats patients|DDS/DMD|—
Dental Hygienist|Dental Hygienist|XA32i|46,1,5|Charting|Hands-on cleaning, education|—|Cleans, educates patients|Licence|c
Dental Technician|Digital Dental Lab Technician|VE22i|55,33,42|CAD/CAM design|Fit and aesthetics|Designs|Designs and finishes prosthetics|Lab training|c,d
Dental Assistant|Patient Comfort and Dental Assistant|XA32e|1,46|Scheduling|Chairside support, anxious patients|—|Assists procedures, calms patients|Certificate|c,d`,
  },
  {
    name: 'Pharmacy', group: 'Health',
    employers: 'Retail pharmacies, hospitals, PBMs',
    evidence: 'Pharmacy automation (robotic dispensing); pharmacist licensure; expanding clinical pharmacist roles',
    rows: `Pharmacist|Clinical Pharmacist and Medication Safety Lead|VA32s|51,31,6|Dispensing robots, interaction checks|Clinical verification, counselling|Prescriptions and interactions|Verifies, counsels, manages complex regimes|PharmD, licence|—
Pharmacy Technician|Pharmacy Automation Technician|VE32e|33,46|Robotic dispensing|Exceptions, compounding|Robot output|Runs automation, handles exceptions|Certification|c,d
—|Pharmacovigilance AI Reviewer|NE32p|31,34,14|Signal detection|Medical judgment on causality|Adverse event signals|Reviews AI-detected safety signals|Pharmacy/medical background|r
Community Pharmacist|Community Health Pharmacist|VE22i|6,1,7|—|Trusted local health advice|—|Provides vaccinations, advice, screening|Licence|—`,
  },
  {
    name: 'Mental health', group: 'Health',
    employers: 'Clinics, health systems, schools, EAP providers, digital mental health firms',
    evidence: 'APA and professional bodies’ guidance on AI chatbots; licensure; workforce shortages (HRSA, WHO)',
    rows: `Therapist|Licensed Psychotherapist|XA43i|1,4,5,9,51|Session notes, between-session tools|Therapeutic relationship, risk assessment|AI tools used by clients|Provides therapy, assesses risk|Licence (LPC/LCSW/psychologist)|r,f
Psychiatrist|Psychiatrist|XA32s|51,11,1|Documentation|Diagnosis, prescribing, risk|—|Assesses and treats|MD psychiatry|r
—|Digital Mental Health Safety Clinician|NE32p|36,20,39,9|Chatbot support|Escalating risk, safety protocols|Chatbot conversations flagged as risky|Monitors escalations from digital tools|Clinical licence|r
Peer Support Worker|Peer Support Specialist|XA32e|53,1,4|—|Lived experience, hope|—|Supports peers in recovery|Peer certification|c,d
Crisis Counsellor|Crisis Line Counsellor|XA32e|9,1,20|Triage and routing|Live crisis intervention|—|Answers crisis contacts, safety plans|Training|r,c,d
School Counsellor|Student Wellbeing Counsellor|XA32i|1,10,5|—|Trusted adult relationships|—|Supports students|Certification|c
—|AI Companion Wellbeing Auditor|NS22p|12,24,13|—|Assessing dependency and harm from AI companions|Companion app behaviour|Audits companion apps for wellbeing risks|Psychology, research|r,f`,
  },
  {
    name: 'Biotechnology', group: 'Health',
    employers: 'Biotech firms, CROs, universities',
    evidence: 'AI protein structure/design tools (AlphaFold etc.); GxP regulations; lab automation',
    rows: `Research Scientist|Experimental Validation Scientist|VE32s|40,19,31|Hypothesis generation, design|Wet-lab validation, interpretation|AI predictions|Designs and runs validation experiments|PhD/MSc, lab skills|—
Lab Technician|Lab Automation Technician|VE32e|46,33,27|Robotic liquid handling|Setup, troubleshooting, sample care|Run integrity|Runs automated labs, fixes failures|Lab training|c,d
—|Biosecurity and Dual-Use Reviewer|NE22p|12,18,13|Screening sequences|Judging misuse risk|Requests and designs|Reviews research for misuse risks|Biosafety, policy|r
Bioinformatician|Bioinformatics Interpretation Scientist|VE22i|19,29,34|Pipelines|Biological interpretation|Pipeline outputs|Interprets genomic analyses|Bioinformatics|r`,
  },
  {
    name: 'Pharmaceutical research', group: 'Health',
    employers: 'Pharma companies, CROs, regulators',
    evidence: 'FDA draft guidance on AI to support regulatory decision-making for drugs (Jan 2025); EMA reflection paper on AI in the medicinal product lifecycle (2024)',
    rows: `Medicinal Chemist|AI-Guided Discovery Chemist|VE22s|19,40,55|Molecule generation|Synthesis feasibility, judgment|AI candidates|Selects, makes and tests candidates|Chemistry PhD|—
Regulatory Affairs Specialist|Regulatory AI Submissions Specialist|VE32i|37,32,14|Drafts submissions|Accuracy, regulator dialogue|AI-drafted dossiers|Reviews submissions, liaises with regulators|Regulatory affairs|r
Medical Writer|Medical Writing Verification Lead|VE32i|32,34,17|Drafts documents|Accuracy and integrity|Data in documents|Verifies AI-drafted documents|Life sciences, writing|r,f,c
—|GxP AI Validation Specialist|NE32p|31,37,33|—|Validating AI in regulated processes|Computerised system validation|Validates AI tools for GxP use|CSV, quality|r,f`,
  },
  {
    name: 'Laboratory science', group: 'Health',
    employers: 'Clinical labs, public health labs, forensic labs',
    evidence: 'CLIA lab regulations; digital pathology AI clearances; forensic accreditation (ISO 17025)',
    rows: `Medical Lab Scientist|Clinical Lab Result Validator|VE32i|31,34,51|Automated analysers, flagging|Validating results, critical calls|Auto-verified results|Validates results, investigates anomalies|MLS certification|c
Pathologist|Digital Pathologist|VA32p|34,51,27|Slide analysis AI|Diagnosis and sign-out|AI findings|Signs out cases with AI support|Pathology training|r
Forensic Scientist|Forensic Scientist|XA22p|54,31,14|Pattern matching|Court testimony, method validity|Evidence analysis|Analyses evidence, testifies|Forensic science|—
—|Lab Robotics Operations Lead|NE22i|36,33,47|Self-driving labs|Supervising autonomous experiments|Experiment integrity|Runs self-driving lab operations|Lab + automation|—`,
  },
  {
    name: 'Clinical trials', group: 'Health',
    employers: 'Sponsors, CROs, sites, ethics committees',
    evidence: 'ICH E6(R3) GCP guideline (2025); decentralised trial growth; informed consent obligations',
    rows: `Clinical Research Coordinator|Participant Experience and Consent Coordinator|VE32e|1,6,13|eConsent, scheduling|Real informed consent, retention|Consent understanding|Consents and supports participants|GCP training|c
CRA (Monitor)|Risk-Based Monitoring Specialist|VE32i|31,34,38|Central statistical monitoring|Site visits, data integrity|Site data|Investigates risk signals, visits sites|GCP, monitoring|r
Ethics Committee Member|Research Ethics Reviewer (AI Studies)|VE22p|12,13,30|—|Ethics of AI-driven research|Protocols using AI|Reviews AI-related protocols|Ethics, research|f
—|Trial Diversity and Community Liaison|NE22i|23,6,49|Recruitment targeting|Trust with under-represented communities|Recruitment equity|Builds community partnerships for trials|Community health|c`,
  },
];
