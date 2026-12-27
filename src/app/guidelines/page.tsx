import type { Metadata } from 'next';
import { LegalPage } from '@/components/Legal.tsx';
import { REJECT_REASONS, MAX_REVISIONS } from '@/lib/takes.ts';
import { MODES, MODE_KEYS, XP } from '@/lib/roles.ts';

export const metadata: Metadata = { title: 'Reviewer rules' };

export default function Guidelines() {
  return (
    <LegalPage title="Reviewer rules">
      <p>WHOISMOTH works when takes are honest and specific. These rules apply to every seat and every table.</p>
      <h2>Contribution modes</h2>
      <p>Every seat declares one mode before you accept it. The rules cannot change after you accept.</p>
      <ul>
        {MODE_KEYS.map((m) => (
          <li key={m}>
            <b>{MODES[m].name}.</b> {MODES[m].rule} {MODES[m].useWhen}
          </li>
        ))}
      </ul>
      <h2>The Human Contribution Protocol</h2>
      <p>WHOISMOTH rewards what you genuinely contribute, not how polished your words are. A short, honest take beats a long, polished one. We do not use AI-text detectors, and we do not penalize non-native English, an unusual writing style, or AI help that your seat’s mode allows.</p>
      <ul>
        <li>You accept the seat’s terms (mode, evidence, criteria, reward, deadline) before you start.</li>
        <li>Where the seat needs it, you write your first observations before your assessment: what you did, what you expected, what happened.</li>
        <li>You attach the evidence the seat asks for, and nothing more. Evidence is proportional to the task.</li>
        <li>You declare how you used AI. An honest declaration is never held against you when your mode allows it.</li>
        <li>On about one in four takes, and whenever a client asks, you answer one short question about your own finding.</li>
        <li>Objective checks can raise a signal: missing evidence, identical text across accounts, a submission within minutes of taking the seat, or a take that never mentions the product. A signal is a reason for a person to look. It is not proof, and only a moderator can confirm a violation, with a written reason.</li>
      </ul>
      <p>Each seat has a Contribution Receipt that shows only what actually happened. Contribution (did you do the work) and review quality (how useful it was) are recorded separately. Quality is rated against the published criteria, never on whether the client agreed with you.</p>
      <h2>Writing a take</h2>
      <ul>
        <li>Answer your seat’s question and the client’s main question.</li>
        <li>Be specific: where it happens, what you saw, why it matters, what to do instead.</li>
        <li>Say what you tested and what is opinion. Never claim testing you did not do.</li>
        <li>Only test what the client authorized in “What testers may test”. No attacks, no load testing, no access to other people’s data.</li>
        <li>Declare any connection to the product or its competitors.</li>
      </ul>
      <h2>How creators decide</h2>
      <p>Creators approve a take, ask for a revision (up to {MAX_REVISIONS} times, with a written reason), or reject it for one of these published reasons only:</p>
      <ul>
        {Object.values(REJECT_REASONS).map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      <p>Negative feedback is not a reason to reject. A take the client does not decide within 5 days approves itself; the client can extend that once by 3 days.</p>
      <h2>Appeals</h2>
      <p>A rejected reviewer can appeal within 7 days. Step 1: the client has 5 days to reverse the rejection or reply. Step 2: an admin may propose a middle way (a percentage of the reward); both sides have 2 days to accept. Step 3: otherwise an admin compares the take with the rejection reason and either upholds it or overturns it. Overturning approves the take and releases the reward. Every outcome is added to the client’s public record.</p>
      <h2>Working in order, holds and badges</h2>
      <p>Tables can run all at once or in order. In an ordered table each role starts after the one before it is approved and reads their summary first. You hold a seat for up to 48 hours (shorter if you let holds lapse); asking the client a question pauses the clock for up to 5 days. How many seats you can hold depends on your level: New 2, Established 3, Trusted 5, Pro 8. Seats priced above $50 need a role badge, earned with 3 approved takes in that role. Security tester seats only open once the client has proved they own the domain, and you may only test what the client authorized.</p>
      <h2>Messages</h2>
      <p>Talk to the client on the seat’s message thread or in the table chat. Emails, phone numbers and chat handles are hidden automatically so both sides stay protected. <b>Paying or being paid outside WHOISMOTH is a permanent ban for everyone involved</b> (see the <a href="/terms#off-platform">terms</a>).</p>
      <h2>Free seats and the leaderboard</h2>
      <p>Free practice seats earn half the XP of paid ones, and at most three XP-earning approvals count per client per week, so the leaderboard rewards variety and quality, not volume.</p>
      <h2>Rewards and reputation</h2>
      <p>
        Approved takes earn {XP.approvedTake} XP. A seat chosen by spinning the bottle earns {XP.spinBonus} more. The client can pass the bottle to the single best take at their table for {XP.topTake} XP.
        On funded tables, the seat’s reward is credited to your balance on approval and paid out by the team to your payout method.
      </p>
      <h2>Quality checks</h2>
      <p>Takes that match another take word-for-word, that are very short, or that were submitted within minutes of taking the seat are sent to moderators as signals. Confirmed, repeated copying or misrepresentation leads to suspension.</p>
    </LegalPage>
  );
}
