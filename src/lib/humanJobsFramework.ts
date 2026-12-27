// The Human Advantage framework: 50 capabilities from the research brief plus 5 added dimensions.
// Each entry compares what AI can simulate with what a human exercises under real accountability.

export type CapGroup = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export const CAP_GROUPS: Record<CapGroup, string> = {
  A: 'Emotional and interpersonal intelligence',
  B: 'Judgment and responsibility',
  C: 'Context and understanding',
  D: 'Verification and oversight',
  E: 'Human creativity and action',
  F: 'Added dimensions',
};

export type Capability = { id: number; name: string; group: CapGroup; ai: string; human: string };

// [name, what AI can do / where it struggles, what a human uniquely brings]
const RAW: [string, string, string][] = [
  // A
  ['Human empathy', 'Generates empathetic-sounding language and detects sentiment in text and voice.', 'Shares a felt stake in the other person; empathy that costs time and attention is read as real.'],
  ['Compassion', 'Can suggest kind actions and soften wording.', 'Chooses to act for someone at personal cost, and is believed when doing so.'],
  ['Emotional intelligence', 'Classifies emotion from signals; struggles with mixed, masked or culturally coded emotion.', 'Reads the room in real time, including what is not expressed, and adjusts their own behaviour.'],
  ['Genuine human connection', 'Simulates rapport; many users report parasocial attachment, which raises ethical concerns.', 'Mutual relationship with memory, reciprocity and presence that people value precisely because it is human.'],
  ['Active listening', 'Summarises and reflects back what was said.', 'Hears what matters to this person and shows it through follow-up action over time.'],
  ['Trust building', 'Can be reliable at narrow tasks; trust in AI collapses after visible errors.', 'Puts personal reputation and licence on the line; trust attaches to named, accountable people.'],
  ['Relationship building', 'Automates outreach cadences and CRM notes.', 'Sustains long relationships through judgment calls, favours, and showing up.'],
  ['Conflict resolution', 'Proposes compromise options and drafts neutral language.', 'Holds authority and legitimacy with both parties; parties accept outcomes from a respected person.'],
  ['Emotional support', 'Offers scripted support; clinical safety concerns in crisis contexts.', 'Provides safe, accountable support with escalation duty and duty of care.'],
  ['Understanding unspoken human needs', 'Infers needs from data patterns.', 'Notices the unsaid in person: hesitation, environment, family dynamics.'],
  // B
  ['Independent judgment', 'Produces a recommendation from patterns in training data.', 'Decides when the data is thin or contradictory, and owns the call.'],
  ['Moral reasoning', 'Can describe ethical frameworks and apply them to text cases.', 'Weighs values in a specific community and is answerable to it.'],
  ['Ethical decision making', 'Flags policy conflicts if they are encoded.', 'Makes and defends the trade-off when policies conflict or are silent.'],
  ['Accountability', 'Cannot be held legally or professionally accountable.', 'Can be sued, disciplined, struck off, voted out or fired; regulators require a named person.'],
  ['Responsibility for outcomes', 'Optimises a stated objective.', 'Owns the real-world result, including side effects nobody specified.'],
  ['Decision ownership', 'Executes or recommends.', 'Signs off; authority and liability sit with the signatory.'],
  ['Professional integrity', 'Follows rules it is given; can be prompted around them.', 'Refuses improper instructions and blows the whistle, protected by professional codes.'],
  ['Risk awareness', 'Scores known risks from historical data.', 'Spots novel, low-frequency and reputational risks that have no historical precedent.'],
  ['Critical thinking', 'Strong at structured reasoning; prone to confident errors (hallucination).', 'Challenges premises, including the AI output itself.'],
  ['Knowing when not to act', 'Tends to complete the task it is given.', 'Pauses, escalates or declines when acting would cause harm.'],
  // C
  ['Contextual understanding', 'Uses context only if it is in the prompt or data.', 'Carries tacit organisational, local and historical context nobody wrote down.'],
  ['Situational awareness', 'Sensor fusion in bounded domains (e.g. driving).', 'Integrates physical, social and political signals in open environments.'],
  ['Cultural intelligence', 'Translates language; misses local norms and subtext.', 'Navigates norms, hierarchy, religion and taboo with lived knowledge.'],
  ['Understanding human behavior', 'Predicts aggregate behaviour well.', 'Understands this individual, including irrational and strategic behaviour.'],
  ['Interpreting ambiguity', 'Picks the most probable reading.', 'Asks the right clarifying question, or holds ambiguity open deliberately.'],
  ['Common sense', 'Improving but brittle outside training distribution.', 'Robust everyday reasoning about the physical and social world.'],
  ['Recognizing exceptions', 'Handles cases that resemble training data; edge cases fail silently.', 'Recognises "this one is different" and changes the process.'],
  ['Understanding complex environments', 'Models systems with explicit data.', 'Understands messy, multi-stakeholder systems with hidden incentives.'],
  ['Connecting information across disciplines', 'Retrieves cross-domain facts quickly.', 'Synthesises disciplines into a decision someone will act on.'],
  ['Understanding consequences beyond immediate tasks', 'Optimises the local objective.', 'Anticipates second-order effects on people, brand, law and community.'],
  // D
  ['Human verification', 'Can check outputs against rules or another model.', 'Provides independent, attestable sign-off that a third party will rely on.'],
  ['Fact checking', 'Retrieves sources; can fabricate citations.', 'Confirms with primary sources and people, and stands behind the finding.'],
  ['Quality assurance', 'Automated tests and anomaly detection.', 'Judges fitness for purpose, not just conformance to spec.'],
  ['Detecting subtle errors', 'Catches pattern-level anomalies.', 'Catches plausible-but-wrong outputs using domain intuition.'],
  ['Authenticity assessment', 'Detectors exist but are unreliable and gameable.', 'Combines provenance, forensics, context and human testimony.'],
  ['Safety supervision', 'Monitors telemetry and triggers alarms.', 'Holds stop-work authority and physical intervention capability.'],
  ['Compliance judgment', 'Maps rules to cases.', 'Interprets the spirit of regulation and defends interpretation to regulators.'],
  ['Independent investigation', 'Analyses provided evidence at scale.', 'Gathers evidence in the world: interviews, site visits, subpoenas.'],
  ['Human oversight of automated decisions', 'Cannot oversee itself independently.', 'Meaningful human oversight is required by law in many regimes (e.g. EU AI Act Art. 14).'],
  ['Validating real world outcomes', 'Measures proxies.', 'Confirms the intended real-world effect actually happened.'],
  // E
  ['Original creative direction', 'Generates large volumes of variations.', 'Sets the vision, the point of view and what to leave out.'],
  ['Taste and aesthetic judgment', 'Imitates popular styles.', 'Curates with a recognisable voice that audiences follow.'],
  ['Negotiation', 'Can negotiate structured deals in simulations.', 'Reads leverage, relationships and face in high-stakes deals.'],
  ['Persuasion', 'Highly persuasive text; raises manipulation concerns.', 'Persuades with credibility and personal accountability for the claim.'],
  ['Leadership', 'Can coordinate tasks and agents.', 'People follow people: purpose, morale, and taking the blame.'],
  ['Physical dexterity in unpredictable environments', 'Robots excel in structured settings; struggle in homes, sites and bodies.', 'Fine motor work in cluttered, variable, unsafe environments.'],
  ['Adaptability', 'Adapts within its operating domain.', 'Re-plans when the whole situation changes.'],
  ['Improvisation', 'Generates options quickly.', 'Acts in the moment with real stakes and partial information.'],
  ['Community building', 'Moderates and automates engagement.', 'Creates belonging, rituals and shared identity.'],
  ['Taking initiative under uncertainty', 'Acts when instructed or triggered.', 'Starts things nobody asked for and owns the downside.'],
  // F (added)
  ['Licensed professional standing', 'Cannot hold a licence, seal, or registration.', 'Licensed signatory (engineer, physician, auditor, pilot) required by statute.'],
  ['Embodied care and touch', 'Assistive robotics remains limited.', 'Hands-on care, comfort and physical reassurance.'],
  ['Lived experience', 'Has no biography.', 'Peer credibility from having lived it (recovery, disability, migration, combat).'],
  ['Chain of custody and provenance', 'Can log events and hashes.', 'Attests personally to how evidence or material was handled.'],
  ['Tacit craft knowledge', 'Learns from documented procedures.', 'Know-how built through years of hands-on practice that is rarely written down.'],
];

export const CAPABILITIES: Capability[] = RAW.map(([name, ai, human], i) => ({
  id: i + 1,
  name,
  group: (i < 10 ? 'A' : i < 20 ? 'B' : i < 30 ? 'C' : i < 40 ? 'D' : i < 50 ? 'E' : 'F') as CapGroup,
  ai,
  human,
}));

export const capName = (id: number) => CAPABILITIES[id - 1]?.name ?? `#${id}`;

// Ranking lenses (Part 9). Each lens scores roles by capability overlap.
export const LENSES: { key: string; name: string; caps: number[]; why: string }[] = [
  { key: 'empathy', name: 'Human empathy matters most', caps: [1, 2, 3, 4, 5, 9, 10, 52], why: 'Value depends on felt, accountable care.' },
  { key: 'accountability', name: 'Accountability and responsibility', caps: [14, 15, 16, 17, 51], why: 'A named human must own the outcome.' },
  { key: 'verification', name: 'Independent verification', caps: [31, 32, 33, 34, 35, 38, 40, 54], why: 'Outputs must be checked by someone independent.' },
  { key: 'judgment', name: 'Complex human judgment', caps: [11, 12, 13, 18, 19, 20, 25, 27, 30], why: 'Ambiguous, high-stakes calls with no clean rule.' },
  { key: 'physical', name: 'Physical presence and intervention', caps: [36, 46, 47, 48, 52, 55], why: 'Work happens in unpredictable physical settings.' },
  { key: 'trust', name: 'Trust and relationship building', caps: [4, 6, 7, 8, 43, 44, 49], why: 'Clients buy the relationship, not the output.' },
];
