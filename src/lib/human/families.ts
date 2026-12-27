// The 15 capability families of the Human Advantage taxonomy, and the seven kinds of human involvement
// every capability is classified by. Seed data: copied into the database on first run, then managed in /admin/human.

export type FamilyCode = 'E' | 'T' | 'J' | 'A' | 'C' | 'L' | 'X' | 'R' | 'V' | 'P' | 'D' | 'H' | 'S' | 'Q' | 'K';

export interface FamilySeed {
  code: FamilyCode;
  id: string;
  name: string;
  icon: string; // key into HxIcon
  color: string;
  summary: string;
  why: string;
  aiAssist: string;
  humanRemains: string;
}

export const FAMILIES: FamilySeed[] = [
  {
    code: 'E', id: 'emotional-intelligence', name: 'Emotional Intelligence', icon: 'heart', color: '#D6336C',
    summary: 'Noticing, understanding and responding to how people feel.',
    why: 'People act on how they feel. Work that depends on cooperation, disclosure or recovery depends on someone reading and responding to emotion well.',
    aiAssist: 'Sentiment detection, suggested wording, flagging distress signals in text or voice, preparing a conversation.',
    humanRemains: 'Being present with the person, noticing what is masked or unsaid, and caring about the outcome in a way the other person can rely on.',
  },
  {
    code: 'T', id: 'trust-and-relationships', name: 'Trust and Relationships', icon: 'handshake', color: '#E8590C',
    summary: 'Earning confidence and keeping relationships healthy over time.',
    why: 'Clients, patients and partners often buy the relationship as much as the output. Trust attaches to named people with a record and something to lose.',
    aiAssist: 'Relationship history, reminders, follow-up drafts, account research and CRM notes.',
    humanRemains: 'Putting personal reputation behind a promise, keeping confidences, and repairing a relationship after something goes wrong.',
  },
  {
    code: 'J', id: 'judgment-and-ethics', name: 'Judgment and Ethics', icon: 'scale', color: '#6E56CF',
    summary: 'Deciding well when rules, data or values do not settle the question.',
    why: 'The hardest decisions sit where data is thin, values conflict or the rule does not fit the case. Someone has to weigh it and be answerable for the call.',
    aiAssist: 'Options analysis, precedent search, risk scoring, scenario modelling and checklists.',
    humanRemains: 'Weighing values in a specific situation, recognising the exception, and owning the decision in front of the people it affects.',
  },
  {
    code: 'A', id: 'accountability-and-responsibility', name: 'Accountability and Responsibility', icon: 'shieldCheck', color: '#1F9D63',
    summary: 'Owning outcomes, signing off and answering for decisions.',
    why: 'Law, regulators, insurers and clients expect a named, answerable person. AI systems cannot be licensed, disciplined or held liable in the way a professional can.',
    aiAssist: 'Audit trails, compliance checks, documentation, monitoring and evidence packs for sign-off.',
    humanRemains: 'Signing, approving and accepting responsibility, including legal liability where the law places it on a person or licence holder.',
  },
  {
    code: 'C', id: 'human-communication', name: 'Human Communication', icon: 'messages', color: '#0E91C9',
    summary: 'Listening, explaining, persuading and negotiating with people.',
    why: 'Agreements, consent and cooperation are reached between people. How something is said, by whom, often decides whether it is accepted.',
    aiAssist: 'Drafting, translation, summaries, rehearsal and preparation of arguments or negotiation options.',
    humanRemains: 'Reading the other side in real time, holding difficult conversations, and making commitments the other party can rely on.',
  },
  {
    code: 'L', id: 'leadership-and-coordination', name: 'Leadership and Coordination', icon: 'users', color: '#3B5BDB',
    summary: 'Guiding people, setting direction and coordinating teams.',
    why: 'People follow people. Morale, purpose and accountability for collective outcomes need a leader the team accepts.',
    aiAssist: 'Planning, status tracking, task routing, workload balancing and reporting.',
    humanRemains: 'Making unpopular calls, holding a team together under pressure, and taking responsibility for what the team does.',
  },
  {
    code: 'X', id: 'contextual-intelligence', name: 'Contextual Intelligence', icon: 'compass', color: '#0B7285',
    summary: 'Understanding the situation, culture and unwritten rules around the work.',
    why: 'Much of what matters is never written down: local norms, history, politics and why a problem matters to the people in it.',
    aiAssist: 'Background research, pattern summaries, translation and briefing documents.',
    humanRemains: 'Carrying tacit local and institutional knowledge, and noticing when the situation is different from what the data suggests.',
  },
  {
    code: 'R', id: 'creativity-and-original-thinking', name: 'Creativity and Original Thinking', icon: 'lightbulb', color: '#D99300',
    summary: 'Setting creative direction, reframing problems and making original work.',
    why: 'Generators produce variations at scale. Value moves to the point of view, taste and decisions about what to make and what to leave out.',
    aiAssist: 'Generating options, drafts, variations, mood boards and prototypes quickly.',
    humanRemains: 'Choosing the direction, holding a recognisable voice, and deciding what is meaningful for a particular audience.',
  },
  {
    code: 'V', id: 'investigation-and-verification', name: 'Investigation and Verification', icon: 'searchCheck', color: '#495057',
    summary: 'Checking, investigating and confirming what is true.',
    why: 'As more content and decisions are machine-generated, independent checking becomes more valuable, especially when someone else will rely on the finding.',
    aiAssist: 'Anomaly detection, document review at scale, cross-referencing and source retrieval.',
    humanRemains: 'Gathering evidence in the world, judging credibility, and standing behind a finding that a third party will rely on.',
  },
  {
    code: 'P', id: 'physical-intervention-and-dexterity', name: 'Physical Intervention and Dexterity', icon: 'hand', color: '#C2255C',
    summary: 'Skilled hands-on work in real, unpredictable environments.',
    why: 'Robots perform well in structured settings. Homes, sites, bodies and emergencies are cluttered, variable and unsafe, and still need skilled people on the spot.',
    aiAssist: 'Diagnostics, sensor monitoring, guided procedures, scheduling and parts lookup.',
    humanRemains: 'Being physically present, adapting technique to the person or site, and intervening safely when something unexpected happens.',
  },
  {
    code: 'D', id: 'adaptability-and-improvisation', name: 'Adaptability and Improvisation', icon: 'refresh', color: '#7048E8',
    summary: 'Re-planning and acting well when the situation changes.',
    why: 'Automated systems work within the conditions they were designed for. When conditions change, someone has to notice, re-plan and act with partial information.',
    aiAssist: 'Rapid option generation, simulations, updated plans and situational data.',
    humanRemains: 'Recognising that the standard procedure no longer fits, and improvising responsibly with real stakes.',
  },
  {
    code: 'H', id: 'human-development-and-mentoring', name: 'Human Development and Mentoring', icon: 'graduationCap', color: '#F08C00',
    summary: 'Teaching, coaching and helping people grow.',
    why: 'Learning and behaviour change depend on motivation, confidence and relationship, not only on access to information.',
    aiAssist: 'Personalised practice, explanations, feedback on exercises and progress tracking.',
    humanRemains: 'Motivating, noticing what is holding a person back, and being a role model and advocate over time.',
  },
  {
    code: 'S', id: 'social-intelligence-and-community', name: 'Social Intelligence and Community', icon: 'globe', color: '#0F8F8B',
    summary: 'Understanding groups, culture and communities, and representing them.',
    why: 'Communities grant legitimacy to people they recognise. Belonging, representation and lived experience cannot be delegated to a system.',
    aiAssist: 'Community analytics, moderation support, translation and outreach logistics.',
    humanRemains: 'Representing people, building belonging, and carrying lived experience and cultural identity that others recognise as real.',
  },
  {
    code: 'Q', id: 'professional-and-domain-judgment', name: 'Professional and Domain Judgment', icon: 'briefcase', color: '#364FC7',
    summary: 'Expert judgment that comes from training and practice in a field.',
    why: 'Professions combine knowledge with tacit judgment built over years, and often with a licence that makes the professional answerable for the advice.',
    aiAssist: 'Literature and case retrieval, first drafts, calculations, analysis and second opinions.',
    humanRemains: 'Applying expertise to the specific case, recognising anomalies, and taking professional responsibility for the advice.',
  },
  {
    code: 'K', id: 'real-world-consequence-management', name: 'Real World Consequence Management', icon: 'alertTriangle', color: '#E03131',
    summary: 'Preventing, handling and recovering from consequences in the real world.',
    why: 'When something goes wrong in the physical or social world, someone must take charge, protect people and manage the fallout.',
    aiAssist: 'Monitoring, early warning, incident timelines, logistics and communications drafts.',
    humanRemains: 'Taking command during incidents, making irreversible calls, and protecting the people affected.',
  },
];

export const FAMILY_BY_CODE = new Map(FAMILIES.map((f) => [f.code, f]));
export const FAMILY_BY_ID = new Map(FAMILIES.map((f) => [f.id, f]));

/** How human involvement creates value for a capability. Shown as the small AI comparison indicator. */
export type Basis = 'assist' | 'simulate' | 'relation' | 'presence' | 'authority' | 'accountable' | 'context';
export const BASIS_CODE: Record<string, Basis> = { a: 'assist', s: 'simulate', g: 'relation', p: 'presence', l: 'authority', r: 'accountable', c: 'context' };

export const BASIS: Record<Basis, { label: string; short: string; ai: string; human: string }> = {
  assist: {
    label: 'AI assists, a person decides',
    short: 'AI assists',
    ai: 'AI can do much of the analysis or preparation and is improving quickly.',
    human: 'A person still decides how it applies to this case and owns the result.',
  },
  simulate: {
    label: 'AI can simulate the surface',
    short: 'AI simulates',
    ai: 'AI can produce language or behaviour that looks like this capability.',
    human: 'The value comes from it being real: a person who actually cares, notices and follows through.',
  },
  relation: {
    label: 'Depends on a real relationship',
    short: 'Relationship',
    ai: 'AI can support the relationship with memory, reminders and preparation.',
    human: 'The relationship itself is between people, built over time with reciprocity and a reputation at stake.',
  },
  presence: {
    label: 'Needs physical presence',
    short: 'Physical',
    ai: 'Robotics and sensors help in structured settings and with monitoring.',
    human: 'Someone has to be there, in variable and often unsafe environments, to act with their hands and body.',
  },
  authority: {
    label: 'Human authority is required',
    short: 'Legal authority',
    ai: 'AI can prepare the decision and the evidence for it.',
    human: 'Law, regulation or a mandate requires a person (often licensed or appointed) to make or approve the decision.',
  },
  accountable: {
    label: 'Professional accountability',
    short: 'Accountability',
    ai: 'AI can recommend, check and document.',
    human: 'A named professional answers for the outcome: to clients, employers, regulators or courts.',
  },
  context: {
    label: 'Needs lived context',
    short: 'Context',
    ai: 'AI can retrieve and summarise what is written down.',
    human: 'Much of the relevant context is tacit, local or unwritten, and a person carries it.',
  },
};

export const IMPORTANCE = {
  essential: { label: 'Essential', weight: 3, text: 'Central to the job: the work cannot be done well without it.' },
  valuable: { label: 'Highly valuable', weight: 2, text: 'Makes a clear difference to the quality of the work.' },
  complementary: { label: 'Complementary', weight: 1, text: 'Useful in parts of the job or in some settings.' },
} as const;
export type Importance = keyof typeof IMPORTANCE;
