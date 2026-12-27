// Human skills attached to project seats and professional profiles. Pure helpers (safe in server code and tests).
// Stored as newline-separated capability ids in seats.human_skills and users.human_skills.
import type { RoleKey } from '../roles.ts';
import { capIdForName } from './capabilitySeed.ts';

export const MAX_SEAT_SKILLS = 8;
export const MAX_PROFILE_SKILLS = 12;

const ids = (names: string[]) => names.map((n) => capIdForName(n)!).filter(Boolean);

/** Default human skills for the core roles, used when a title is not in the role market. */
export const LENS_SKILLS: Record<RoleKey, string[]> = {
  designer: ids(['Aesthetic judgment', 'Recognizing usability friction', 'Understanding unmet user needs', 'Making experience tradeoffs']),
  copywriter: ids(['Adapting communication to emotional needs', 'Understanding audience identity', 'Creating emotionally resonant narratives', 'Contextual understanding']),
  strategist: ids(['Complex judgment', 'Strategic imagination', 'Reframing problems', 'Balancing competing interests']),
  analyst: ids(['Interpreting conflicting information', 'Challenging unsupported conclusions', 'Connecting information across disciplines', 'Making defensible decisions']),
  breaker: ids(['Adversarial reasoning', 'Recognizing systemic risk', 'Escalating serious risks', 'Documenting defensible findings']),
  human: ids(['Independent verification', 'Identifying subtle errors', 'Validating real world outcomes', 'Providing professional sign off']),
  developer: ids(['Making architecture tradeoffs', 'Taking responsibility for system reliability', 'Understanding ambiguous business requirements', 'Challenging unsafe implementations']),
  marketer: ids(['Understanding cultural relevance', 'Recognizing audience sentiment', 'Persuasion', 'Building brand authenticity']),
  investor: ids(['Professional skepticism', 'Evaluating business viability', 'Assessing financial credibility', 'Making defensible financial recommendations']),
  user: ids(['Sharing first hand experience', 'Recognizing usability friction', 'Representing lived experience', 'Active listening']),
  tester: ids(['Identifying subtle errors', 'Detecting inconsistencies', 'Independent verification', 'Evaluating AI output quality']),
  humanizer: ids(['Adapting communication to emotional needs', 'Personal authenticity', 'Understanding cultural meaning', 'Taste and discernment']),
};

/** What each core role contributes to a shared project: responsibility, review duty and who it depends on. */
export const LENS_CONTRIBUTION: Record<RoleKey, { owns: string; reviews: string; after: string }> = {
  designer: { owns: 'Understands user needs, evaluates usability, challenges visual assumptions and turns requirements into a clear experience.', reviews: 'Checks that the result is usable and consistent before handing over.', after: 'Works from the strategy, research and copy; developers build from the design.' },
  copywriter: { owns: 'Understands audience, tone and context, and makes complex information clear and persuasive.', reviews: 'Checks that the message is accurate, on brief and understood by the intended reader.', after: 'Works from the strategy and research; designers lay out the words.' },
  strategist: { owns: 'Frames the problem, sets priorities and makes the trade-offs the rest of the team works within.', reviews: 'Checks that the final result still answers the original goal.', after: 'Usually starts first; the other roles build on the direction.' },
  analyst: { owns: 'Interprets data, questions misleading conclusions and helps the team make informed decisions.', reviews: 'Checks that conclusions are supported by the evidence.', after: 'Feeds findings to strategy, copy and design.' },
  breaker: { owns: 'Thinks like an attacker, finds weaknesses and explains the risk in plain terms.', reviews: 'Confirms that serious findings are fixed or knowingly accepted.', after: 'Tests what developers have built.' },
  human: { owns: 'Takes a final, independent look at the whole result and decides whether it is ready.', reviews: 'Signs off that the work meets the brief, or says what is missing.', after: 'Works last, after every other role is approved.' },
  developer: { owns: 'Evaluates architecture, security, integration and reliability, and owns how the system behaves in the real world.', reviews: 'Checks that the build works, is secure and can be maintained.', after: 'Builds from the design and requirements; testers check the build.' },
  marketer: { owns: 'Understands the audience and the market, and decides how to position and reach people.', reviews: 'Checks that the positioning is credible and consistent.', after: 'Works from the strategy; copy and design carry the message.' },
  investor: { owns: 'Looks at the work with professional skepticism about money, risk and viability.', reviews: 'Flags commercial risks the team should resolve.', after: 'Usually reviews near the end, once the offer is clear.' },
  user: { owns: 'Brings first-hand experience as the kind of person the project is for.', reviews: 'Reports where the result confuses, frustrates or misses real needs.', after: 'Reviews the near-final result.' },
  tester: { owns: 'Checks consistency, accuracy and whether the result does what it should.', reviews: 'Confirms the work is ready for client review, with evidence.', after: 'Tests what the makers have produced.' },
  humanizer: { owns: 'Makes the final result sound and feel like it was made by people, for people.', reviews: 'Checks tone, warmth and cultural fit.', after: 'Works on near-final copy and content.' },
};

/** Clean a list of capability ids from a form or payload. Unknown ids are dropped by the caller (needs the index). */
export function cleanSkillIds(raw: unknown, max = MAX_SEAT_SKILLS): string[] {
  const list = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(/[\n,]/) : [];
  const out: string[] = [];
  for (const x of list) {
    const s = String(x).trim().toLowerCase();
    if (/^[a-z0-9][a-z0-9-]{1,79}$/.test(s) && !out.includes(s)) out.push(s);
    if (out.length >= max) break;
  }
  return out;
}

export const splitSkills = (s: string | null | undefined) => (s ?? '').split('\n').map((x) => x.trim()).filter(Boolean);
