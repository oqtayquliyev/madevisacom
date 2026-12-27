// Discovery shortcuts for "Discover Your Fit" and the capability combinations featured on the overview.
// Shortcuts are entry points into the taxonomy, not replacements: each selects a few specific capabilities.
import { capIdForName } from './capabilitySeed.ts';

const ids = (names: string[]) =>
  names.map((n) => {
    const id = capIdForName(n);
    if (!id) throw new Error(`Discover: unknown capability ${n}`);
    return id;
  });

export const SHORTCUTS = [
  { key: 'people', label: 'I naturally understand people', icon: 'heart', color: '#D6336C', caps: ids(['Empathy', 'Reading emotional signals', 'Recognizing unspoken needs', 'Active listening']) },
  { key: 'decisions', label: 'I am good at making difficult decisions', icon: 'scale', color: '#6E56CF', caps: ids(['Complex judgment', 'Making judgment calls under pressure', 'Making decisions with incomplete information', 'Taking responsibility for difficult decisions']) },
  { key: 'conflict', label: 'I can manage conflict', icon: 'messages', color: '#0E91C9', caps: ids(['Conflict resolution', 'Mediation', 'De-escalating emotional situations', 'Managing difficult conversations']) },
  { key: 'unpredictable', label: 'I enjoy solving unpredictable problems', icon: 'refresh', color: '#7048E8', caps: ids(['Improvising under unexpected conditions', 'Recognizing when standard procedures fail', 'Solving problems without complete information', 'Adapting to unfamiliar situations']) },
  { key: 'creative', label: 'I am creative and original', icon: 'lightbulb', color: '#D99300', caps: ids(['Original creative direction', 'Aesthetic judgment', 'Connecting unrelated ideas', 'Reframing problems']) },
  { key: 'trust', label: 'I am good at building trust', icon: 'handshake', color: '#E8590C', caps: ids(['Building trust', 'Maintaining long-term relationships', 'Demonstrating reliability', 'Maintaining confidentiality']) },
  { key: 'responsibility', label: 'I take responsibility for outcomes', icon: 'shieldCheck', color: '#1F9D63', caps: ids(['Taking ownership of outcomes', 'Accepting professional accountability', 'Making defensible decisions', 'Escalating serious risks']) },
  { key: 'practical', label: 'I am good at physical, practical work', icon: 'hand', color: '#C2255C', caps: ids(['Physical dexterity', 'Manual troubleshooting', 'Handling unpredictable physical environments', 'Assessing physical conditions']) },
  { key: 'investigate', label: 'I enjoy investigating and verifying things', icon: 'searchCheck', color: '#495057', caps: ids(['Investigative reasoning', 'Independent verification', 'Detecting inconsistencies', 'Evaluating source credibility']) },
  { key: 'lead', label: 'I can lead and coordinate people', icon: 'users', color: '#3B5BDB', caps: ids(['Leadership', 'Coordinating multidisciplinary teams', 'Team motivation', 'Delegating responsibility']) },
  { key: 'complex', label: 'I understand complex situations', icon: 'compass', color: '#0B7285', caps: ids(['Contextual understanding', 'Making sense of complex real world situations', 'Recognizing hidden dependencies', 'Connecting information across disciplines']) },
  { key: 'teach', label: 'I am good at teaching and mentoring', icon: 'graduationCap', color: '#F08C00', caps: ids(['Mentoring', 'Coaching', 'Developing people', 'Building student confidence']) },
] as const;

export const COMBOS = [
  { name: 'Empathy + Negotiation + Crisis management', caps: ids(['Empathy', 'Negotiation', 'Crisis leadership']), why: 'Work where emotions run high and an agreement still has to be reached: hostage and crisis negotiation, claims, family mediation, labour relations.' },
  { name: 'Investigation + Contextual judgment + Accountability', caps: ids(['Investigative reasoning', 'Contextual decision making', 'Accepting professional accountability']), why: 'Finding out what really happened and standing behind the finding: audit, incident investigation, compliance, journalism.' },
  { name: 'Physical dexterity + Situational awareness + Emergency intervention', caps: ids(['Physical dexterity', 'Situational awareness', 'Emergency intervention']), why: 'Hands-on work where conditions change fast: paramedics, line workers, offshore technicians, surgical teams.' },
  { name: 'Aesthetic judgment + Cultural meaning + Persuasion', caps: ids(['Aesthetic judgment', 'Understanding cultural meaning', 'Persuasion']), why: 'Making work that lands with a particular audience: creative direction, brand, editorial and campaign roles.' },
  { name: 'Mentoring + Recognizing distress + Trust', caps: ids(['Mentoring', 'Recognizing emotional distress', 'Building trust']), why: 'Helping people grow when they are struggling: teaching, youth work, coaching, clinical supervision.' },
  { name: 'Oversight of automation + Risk escalation + Sign-off', caps: ids(['Overseeing automated decisions', 'Escalating serious risks', 'Providing professional sign off']), why: 'Being the accountable person behind automated systems: AI governance, safety engineering, clinical safety, quality.' },
] as const;
