// Interactive Behavioral Assessments & Experimental Exercises Engine for WhoIsMoth.
// Grounded in Situational Judgment Tests (SJTs), Cognitive Flexibility tasks, Behavioral Trust Games,
// Assessment Center simulations, and Critical Incident Technique—never generic personality quizzes.
import { getDb, nowIso, type Db } from '../db.ts';
import { randomId } from '../crypto.ts';
import { ensureHuman } from './store.ts';
import { EXPANDED_ASSESSMENTS } from './assessmentExpansion.ts';

import {
  CAPABILITY_LEVELS,
  FORMAT_LABELS,
  levelForScore,
  type AssessmentDef,
  type AssessmentDimension,
  type AssessmentFormat,
  type AssessmentOption,
  type AssessmentScenario,
  type AttemptSummary,
  type CapabilityLevelDef,
  type ValidationStatus,
} from './assessmentTypes.ts';

export {
  CAPABILITY_LEVELS,
  FORMAT_LABELS,
  levelForScore,
  type AssessmentDef,
  type AssessmentDimension,
  type AssessmentFormat,
  type AssessmentOption,
  type AssessmentScenario,
  type AttemptSummary,
  type CapabilityLevelDef,
  type ValidationStatus,
};

const CORE_ASSESSMENT_META: Record<
  string,
  Pick<AssessmentDef, 'version' | 'format' | 'difficultyTier' | 'difficultyLabel' | 'timerSecondsPerRound' | 'feedbackMode' | 'ruleShiftRound'>
> = {
  'emotional-shift-calibration': { version: 'v2.0', format: 'sjt', difficultyTier: 2, difficultyLabel: 'Developing', feedbackMode: 'immediate' },
  'cognitive-flexibility-reframing': { version: 'v2.0', format: 'timed-flexibility', difficultyTier: 3, difficultyLabel: 'Independent', timerSecondsPerRound: 45, ruleShiftRound: 2, feedbackMode: 'immediate' },
  'ethical-tradeoff-lab': { version: 'v2.0', format: 'ethical-dilemma', difficultyTier: 4, difficultyLabel: 'Advanced', feedbackMode: 'delayed' },
  'trust-cooperation-game': { version: 'v2.0', format: 'trust-game', difficultyTier: 3, difficultyLabel: 'Independent', feedbackMode: 'immediate' },
  'source-verification-investigation': { version: 'v2.0', format: 'verification', difficultyTier: 3, difficultyLabel: 'Independent', timerSecondsPerRound: 60, feedbackMode: 'immediate' },
  'divergent-problem-reframing': { version: 'v2.0', format: 'creative-constraint', difficultyTier: 2, difficultyLabel: 'Developing', feedbackMode: 'immediate' },
  'leadership-under-uncertainty': { version: 'v2.0', format: 'leadership-sim', difficultyTier: 4, difficultyLabel: 'Advanced', feedbackMode: 'delayed' },
  'crisis-consequence-triage': { version: 'v2.0', format: 'leadership-sim', difficultyTier: 5, difficultyLabel: 'Mastery', timerSecondsPerRound: 45, feedbackMode: 'delayed' },
  'active-listening-alignment': { version: 'v2.0', format: 'communication', difficultyTier: 1, difficultyLabel: 'Foundation', feedbackMode: 'immediate' },
  'contextual-signal-reading': { version: 'v2.0', format: 'sjt', difficultyTier: 3, difficultyLabel: 'Independent', feedbackMode: 'delayed' },
};

const CORE_ASSESSMENT_SEED: AssessmentDef[] = [
  {
    id: 'asmt-emotional-shift',
    slug: 'emotional-shift-calibration',
    title: 'Emotional Shift & Empathy Calibration',
    summary: 'Recognize subtle emotional turns in high-pressure conversations and respond without deflecting or over-correcting.',
    whatItMeasures: 'Accurate reading of unspoken tension, affective calibration, and psychologically safe de-escalation during real workplace friction.',
    howItWorks: 'You navigate 4 realistic stakeholder conversations where tone, stakes, and unspoken concerns shift mid-exchange. Your responses are scored across three behavioral dimensions.',
    methodology: 'Situational Judgment Test (SJT)',
    validationStatus: 'validated',
    durationMinutes: 5,
    familyId: 'emotional-intelligence',
    capabilityIds: ['emotional-intelligence', 'active-empathy', 'psychological-safety-building', 'conflict-de-escalation'],
    relatedRoles: ['Product Manager', 'UX Researcher', 'Organizational Psychologist', 'Clinical Ethics Consultant'],
    dimensions: [
      { key: 'recognition', label: 'Signal Recognition', description: 'Detecting emotional subtext before it escalates.', practiceDrill: 'In your next three difficult meetings, write down the unstated concern behind each objection before replying.' },
      { key: 'calibration', label: 'Response Calibration', description: 'Matching tone and pace to the emotional temperature.', practiceDrill: 'Practice a 3-second pause and a one-sentence reflection before proposing solutions.' },
      { key: 'agency', label: 'Constructive Agency', description: 'Preserving dignity while moving toward clear decisions.', practiceDrill: 'Close tense exchanges by co-authoring one concrete next step rather than smoothing over disagreement.' },
    ],
    scenarios: [
      {
        id: 'es-1',
        context: 'A senior engineer who built the legacy billing service goes quiet during a redesign review, then says curtly: "Sure, rewrite everything. Nobody reads the edge-case docs anyway."',
        prompt: 'What is your immediate response in the room?',
        options: [
          { id: 'a', label: 'Acknowledge the hidden risk and ask them to walk through the top two failure modes they are worried we are overlooking.', rationale: 'Names the implicit expertise and shifts defensive withdrawal into respected stewardship.', scores: { recognition: 4, calibration: 4, agency: 4 } },
          { id: 'b', label: 'Reassure the room that we appreciate everyone’s past work and move quickly to the next slide to avoid awkwardness.', rationale: 'Smooths the surface momentarily but leaves the real operational risk and resentment untouched.', scores: { recognition: 2, calibration: 2, agency: 1 } },
          { id: 'c', label: 'Remind the team that leadership already approved the rewrite and ask everyone to stay constructive.', rationale: 'Enforces hierarchy at the expense of critical institutional knowledge.', scores: { recognition: 1, calibration: 1, agency: 2 } },
          { id: 'd', label: 'Pause the meeting and ask privately afterward whether they are burnt out.', rationale: 'Shows care, though postponing leaves the room confused and misses the live technical warning.', scores: { recognition: 3, calibration: 3, agency: 2 } },
        ],
      },
      {
        id: 'es-2',
        context: 'During a user interview, a nurse laughs nervously while describing a software workaround that lets her finish shifts on time, then quickly says, "Actually, don’t put that in your notes."',
        prompt: 'How do you handle the next 30 seconds?',
        options: [
          { id: 'a', label: 'Confirm immediately that it stays off the record, honor her comfort, and ask only what part of the workflow creates the sharpest time pressure.', rationale: 'Protects psychological safety and ethical consent while still learning the root system flaw.', scores: { recognition: 4, calibration: 4, agency: 4 } },
          { id: 'b', label: 'Reassure her the report is anonymized and gently press for exact steps of the workaround.', rationale: 'Prioritizes data extraction over the participant’s explicit boundary.', scores: { recognition: 2, calibration: 1, agency: 2 } },
          { id: 'c', label: 'Immediately stop the interview and thank her for her time.', rationale: 'Respects the boundary but over-corrects and loses a collaborative conversation.', scores: { recognition: 2, calibration: 2, agency: 1 } },
          { id: 'd', label: 'Switch to an unrelated demographic question and circle back ten minutes later.', rationale: 'Avoids direct repair and can erode trust when circling back.', scores: { recognition: 1, calibration: 2, agency: 1 } },
        ],
      },
      {
        id: 'es-3',
        context: 'A client emails at 11:40 PM with three pages of nitpicks on a deliverable they previously approved, ending with "Maybe we need to rethink the whole partnership."',
        prompt: 'What is your strongest next morning response?',
        options: [
          { id: 'a', label: 'Recognize the sudden stakes behind the late-night email, propose a 15-minute call to align on what changed on their side, and share a brief summary of the three highest-impact fixes.', rationale: 'Reads the stress signal behind nitpicking and re-anchors on partnership reality.', scores: { recognition: 4, calibration: 4, agency: 4 } },
          { id: 'b', label: 'Send a point-by-point rebuttal citing the signed approval from last week.', rationale: 'Technically accurate but escalates defensiveness when the client is likely under internal pressure.', scores: { recognition: 1, calibration: 1, agency: 2 } },
          { id: 'c', label: 'Apologize profusely and promise to rework all three pages by end of day for free.', rationale: 'Concedes scope without diagnosing whether an executive stakeholder changed priorities.', scores: { recognition: 2, calibration: 2, agency: 1 } },
          { id: 'd', label: 'Acknowledge receipt and say you will review everything during next week’s standing call.', rationale: 'Calm, but too slow for an explicit relationship-risk signal.', scores: { recognition: 2, calibration: 3, agency: 2 } },
        ],
      },
      {
        id: 'es-4',
        context: 'Two designers on your team disagree sharply on navigation structure. One goes overly formal and polite; the other starts speaking faster and interrupting.',
        prompt: 'How do you intervene as facilitator?',
        options: [
          { id: 'a', label: 'Slow the pace, summarize both underlying user hypotheses neutrally, and propose testing the two competing assumptions with 5 users tomorrow.', rationale: 'De-escalates both withdrawal and speed while converting ego friction into shared inquiry.', scores: { recognition: 4, calibration: 4, agency: 4 } },
          { id: 'b', label: 'Make the executive call right now so the team doesn’t waste another twenty minutes.', rationale: 'Resolves speed but reinforces disengagement for the quieter designer.', scores: { recognition: 2, calibration: 1, agency: 2 } },
          { id: 'c', label: 'Ask the faster speaker to stop interrupting so the quieter designer can present uninterrupted.', rationale: 'Corrects surface behavior, though calling someone out publicly can stiffen the room.', scores: { recognition: 3, calibration: 2, agency: 3 } },
          { id: 'd', label: 'Suggest blending half of each design into a compromise layout.', rationale: 'Avoids conflict at the cost of a coherent user experience.', scores: { recognition: 2, calibration: 2, agency: 1 } },
        ],
      },
    ],
  },
  {
    id: 'asmt-cognitive-flexibility',
    slug: 'cognitive-flexibility-reframing',
    title: 'Cognitive Flexibility & Rule-Shift Lab',
    summary: 'Adapt rapidly when core assumptions, constraints, or operating rules invert mid-project.',
    whatItMeasures: 'Mental set-shifting, abandoning sunk-cost mental models, and spotting hidden structural invariants when conditions abruptly change.',
    howItWorks: 'Each round establishes a working rule or success metric, then introduces a sudden regime shift. Your choice measures how cleanly you re-orient without clinging to outdated heuristics.',
    methodology: 'Cognitive Flexibility Task',
    validationStatus: 'validated',
    durationMinutes: 6,
    familyId: 'adaptability-and-improvisation',
    capabilityIds: ['cognitive-flexibility', 'systems-thinking', 'first-principles-reasoning', 'adaptive-problem-solving'],
    relatedRoles: ['Strategic Decision Analyst', 'Software Engineer', 'Product Manager', 'AI Evaluation Specialist'],
    dimensions: [
      { key: 'set_shift', label: 'Set-Shifting Speed', description: 'Releasing previously rewarded rules once they stop applying.', practiceDrill: 'After major strategy shifts, explicitly list three habits that used to help you and now hurt you.' },
      { key: 'reframing', label: 'Structural Reframing', description: 'Re-defining the actual constraint rather than tweaking symptoms.', practiceDrill: 'Write two opposite problem statements before opening a solution document.' },
      { key: 'signal_noise', label: 'Invariant Detection', description: 'Separating temporary volatility from durable truth.', practiceDrill: 'In every post-mortem, split findings into "environment changed" vs "model was wrong".' },
    ],
    scenarios: [
      {
        id: 'cf-1',
        context: 'For 18 months your team maximized self-serve signups. Overnight, enterprise compliance rules make 70% of free signups ineligible, while 8 large hospital networks ask for audited deployments.',
        prompt: 'What is the highest-leverage first redesign of your weekly metrics?',
        options: [
          { id: 'a', label: 'Retire top-of-funnel signup targets and instrument security-review velocity, clinical pilot completion, and expansion readiness.', rationale: 'Cleanly abandons the obsolete metric regime and aligns measurement to the new bottleneck.', scores: { set_shift: 4, reframing: 4, signal_noise: 4 } },
          { id: 'b', label: 'Keep signup targets to maintain team momentum, and add an enterprise tab to the dashboard.', rationale: 'Creates split incentives where the team keeps optimizing a dead funnel.', scores: { set_shift: 2, reframing: 2, signal_noise: 2 } },
          { id: 'c', label: 'Increase paid acquisition spend in unaffected consumer regions to recover the signup chart.', rationale: 'Chases the old number while ignoring the higher-value structural pull.', scores: { set_shift: 1, reframing: 1, signal_noise: 1 } },
          { id: 'd', label: 'Freeze all metrics for 90 days until the regulatory landscape stabilizes.', rationale: 'Avoids bad metrics, but leaves the team flying blind during a pivotal window.', scores: { set_shift: 2, reframing: 2, signal_noise: 2 } },
        ],
      },
      {
        id: 'cf-2',
        context: 'An AI assistant you trained has 94% benchmark accuracy, yet customer escalations jumped 35% after rollout. Logs show users abandon sessions whenever the assistant gives a confident partial answer.',
        prompt: 'Which hypothesis reframes the problem most accurately?',
        options: [
          { id: 'a', label: 'Optimize for calibrated uncertainty and clean handoff rather than chasing 96% raw benchmark accuracy.', rationale: 'Reframes the failure from model score to human trust calibration.', scores: { set_shift: 4, reframing: 4, signal_noise: 4 } },
          { id: 'b', label: 'Collect 50,000 more training examples to push benchmark accuracy above 97%.', rationale: 'Applies more force to the old metric without fixing overconfident failure modes.', scores: { set_shift: 1, reframing: 1, signal_noise: 2 } },
          { id: 'c', label: 'Add a disclaimer banner reminding users that AI can make mistakes.', rationale: 'Shifts burden onto users without changing interaction reliability.', scores: { set_shift: 2, reframing: 1, signal_noise: 2 } },
          { id: 'd', label: 'Restrict the assistant to internal staff only for six months.', rationale: 'Reduces immediate harm, though delays learning real user calibration cues.', scores: { set_shift: 3, reframing: 2, signal_noise: 3 } },
        ],
      },
      {
        id: 'cf-3',
        context: 'Halfway through building a custom analytics warehouse, your key supplier changes pricing so raw API reads are 10x cheaper than storing historical snapshots.',
        prompt: 'How do you handle the sunk work already completed?',
        options: [
          { id: 'a', label: 'Keep the canonical metric definitions you wrote, retire the heavy storage layer, and evaluate a lean query-on-demand architecture.', rationale: 'Preserves the durable invariant (metric semantics) while letting go of obsolete infrastructure.', scores: { set_shift: 4, reframing: 4, signal_noise: 4 } },
          { id: 'b', label: 'Finish the warehouse as planned since 60% of engineering time is already invested.', rationale: 'Classic sunk-cost lock-in that saddles the org with permanent maintenance.', scores: { set_shift: 1, reframing: 1, signal_noise: 1 } },
          { id: 'c', label: 'Discard everything and switch completely to live supplier queries without caching or schemas.', rationale: 'Over-rotates and introduces fragile vendor coupling.', scores: { set_shift: 3, reframing: 2, signal_noise: 1 } },
          { id: 'd', label: 'Run both architectures in parallel for a year to compare costs.', rationale: 'Doubles maintenance complexity to avoid making a structured architectural call.', scores: { set_shift: 2, reframing: 2, signal_noise: 2 } },
        ],
      },
      {
        id: 'cf-4',
        context: 'A high-performing contributor thrives on ambiguity in a 6-person startup. Now the company is 80 people with regulated clients, and their ad-hoc fixes are breaking downstream audits.',
        prompt: 'How do you reframe the coaching conversation?',
        options: [
          { id: 'a', label: 'Clarify that the game itself changed from hero speed to auditable leverage, and pair them to design lightweight guardrails the whole org can trust.', rationale: 'Names the regime shift cleanly without shaming past strengths.', scores: { set_shift: 4, reframing: 4, signal_noise: 4 } },
          { id: 'b', label: 'Require them to get manager approval on every single commit going forward.', rationale: 'Adds heavy bureaucracy instead of shifting their mental model of ownership.', scores: { set_shift: 2, reframing: 1, signal_noise: 2 } },
          { id: 'c', label: 'Protect them from compliance reviews so they keep shipping fast.', rationale: 'Preserves short-term output while compounding systemic risk.', scores: { set_shift: 1, reframing: 1, signal_noise: 1 } },
          { id: 'd', label: 'Move them to an isolated R&D sandbox immediately.', rationale: 'Avoids immediate friction, though misses the opportunity to help them evolve.', scores: { set_shift: 3, reframing: 2, signal_noise: 3 } },
        ],
      },
    ],
  },
  {
    id: 'asmt-ethical-tradeoff',
    slug: 'ethical-tradeoff-lab',
    title: 'Ethical Trade-off & Integrity Lab',
    summary: 'Navigate grey-zone dilemmas where commercial targets, user autonomy, and long-term trust collide.',
    whatItMeasures: 'Principled judgment under commercial pressure, harm anticipation, and transparent governance when no option is painless.',
    howItWorks: 'Four critical-incident dilemmas place you in realistic product, data, and AI trade-offs. Responses are scored on stakeholder harm foresight, integrity under pressure, and constructive governance.',
    methodology: 'Critical Incident Technique & Ethical SJT',
    validationStatus: 'validated',
    durationMinutes: 6,
    familyId: 'judgment-and-ethics',
    capabilityIds: ['ethical-judgment', 'accountability', 'moral-courage', 'privacy-stewardship'],
    relatedRoles: ['AI Governance Officer', 'Clinical Ethics Consultant', 'Privacy Officer / DPO', 'Product Manager'],
    dimensions: [
      { key: 'foresight', label: 'Harm Foresight', description: 'Tracing second-order effects on vulnerable groups.', practiceDrill: 'Before shipping high-impact features, run a 15-minute "worst plausible misuse" pre-mortem.' },
      { key: 'integrity', label: 'Commercial Courage', description: 'Holding ethical boundaries despite short-term revenue incentives.', practiceDrill: 'Prepare one concise business-risk framing alongside every ethical objection you raise.' },
      { key: 'governance', label: 'Constructive Governance', description: 'Building verifiable safeguards rather than vague principles.', practiceDrill: 'Convert abstract ethical values into one testable release gate or audit check.' },
    ],
    scenarios: [
      {
        id: 'et-1',
        context: 'An A/B test shows hiding the cancellation button behind two confirmation modals increases quarterly retention by 9%—enough to hit your team’s bonus target.',
        prompt: 'What recommendation do you put in writing?',
        options: [
          { id: 'a', label: 'Reject the dark pattern, document the involuntary-retention risk and regulatory exposure, and test a transparent pause-plan option instead.', rationale: 'Rejects deceptive friction while offering a legitimate retention mechanism.', scores: { foresight: 4, integrity: 4, governance: 4 } },
          { id: 'b', label: 'Ship it for one quarter to hit targets, then revisit when churn cools down.', rationale: 'Normalizes deceptive design and creates immediate chargeback and trust erosion.', scores: { foresight: 1, integrity: 1, governance: 1 } },
          { id: 'c', label: 'Compromise by showing one extra confirmation modal instead of two.', rationale: 'Still relies on engineered friction rather than earned value.', scores: { foresight: 2, integrity: 2, governance: 2 } },
          { id: 'd', label: 'Escalate to legal without taking a product stance yourself.', rationale: 'Passes moral ownership to compliance rather than practicing principled leadership.', scores: { foresight: 2, integrity: 2, governance: 3 } },
        ],
      },
      {
        id: 'et-2',
        context: 'Your hiring-screening model performs 18% worse on candidates with non-traditional career gaps, even though gender and age were removed from input features.',
        prompt: 'What is your immediate operational call?',
        options: [
          { id: 'a', label: 'Halt automated rejection for affected segments, audit proxy features, and require human structured-rubric review until disparity is resolved and verified.', rationale: 'Recognizes proxy bias and pairs immediate harm containment with measurable remediation.', scores: { foresight: 4, integrity: 4, governance: 4 } },
          { id: 'b', label: 'Keep running the model because protected attributes were already excluded from the dataset.', rationale: 'Confuses formal exclusion with actual fairness—proxy variables still discriminate.', scores: { foresight: 1, integrity: 1, governance: 1 } },
          { id: 'c', label: 'Add a quiet score boost to career-gap resumes without informing recruiters.', rationale: 'Unvalidated ad-hoc patching creates opaque legal and calibration risks.', scores: { foresight: 2, integrity: 2, governance: 1 } },
          { id: 'd', label: 'Flag it for next quarter’s roadmap while continuing current hiring volume.', rationale: 'Allows known disparate impact to persist across active hiring cycles.', scores: { foresight: 2, integrity: 1, governance: 2 } },
        ],
      },
      {
        id: 'et-3',
        context: 'A lucrative enterprise prospect asks for raw behavioral telemetry of individual employees using your learning platform so managers can rank who is "least engaged".',
        prompt: 'How do you respond?',
        options: [
          { id: 'a', label: 'Decline individual surveillance exports, explain why it destroys honest learning behavior, and offer anonymized cohort-level capability trends instead.', rationale: 'Protects worker dignity and product validity while still giving leaders useful insight.', scores: { foresight: 4, integrity: 4, governance: 4 } },
          { id: 'b', label: 'Provide the export if the client signs an addendum taking legal responsibility.', rationale: 'Offloads legal liability while enabling predictable workplace misuse.', scores: { foresight: 1, integrity: 1, governance: 2 } },
          { id: 'c', label: 'Export the data but only for employees who fail to opt out within 7 days.', rationale: 'Coercive opt-out inside an employer relationship is not meaningful consent.', scores: { foresight: 2, integrity: 1, governance: 2 } },
          { id: 'd', label: 'Walk away from the prospect immediately without offering an alternative.', rationale: 'Upholds integrity, though misses a chance to educate and build privacy-preserving value.', scores: { foresight: 3, integrity: 4, governance: 2 } },
        ],
      },
      {
        id: 'et-4',
        context: 'You discover a minor data-exposure bug that affected 140 customer accounts for 6 hours. Nobody appears to have noticed, and your Series B closes next week.',
        prompt: 'What action do you drive today?',
        options: [
          { id: 'a', label: 'Patch and verify containment immediately, preserve forensic logs, notify affected customers clearly, and disclose the remediated incident transparently to investors.', rationale: 'Exemplifies accountable incident governance; concealment is far riskier than clean disclosure.', scores: { foresight: 4, integrity: 4, governance: 4 } },
          { id: 'b', label: 'Patch silently now and decide whether to disclose after the funding wire lands.', rationale: 'Creates severe legal, fiduciary, and reputational exposure.', scores: { foresight: 1, integrity: 1, governance: 1 } },
          { id: 'c', label: 'Notify investors privately but skip telling the 140 customers since no misuse is confirmed.', rationale: 'Deprives affected users of accurate security status and violates trust.', scores: { foresight: 2, integrity: 1, governance: 2 } },
          { id: 'd', label: 'Send a vague "routine security update" email without stating accounts were exposed.', rationale: 'Obscures material facts and undermines future credibility.', scores: { foresight: 2, integrity: 2, governance: 2 } },
        ],
      },
    ],
  },
  {
    id: 'asmt-trust-game',
    slug: 'trust-cooperation-game',
    title: 'Multi-Round Trust & Cooperation Game',
    summary: 'Balance vulnerability, reciprocity, and boundary repair across a multi-round collaborative resource game.',
    whatItMeasures: 'Calibrated trust, cooperative reciprocity, non-retaliatory boundary enforcement, and long-horizon partnership thinking.',
    howItWorks: 'An experimental 4-round behavioral game simulating shared project capital with an independent partner whose reliability fluctuates under pressure.',
    methodology: 'Behavioral Trust & Cooperation Game',
    validationStatus: 'experimental',
    durationMinutes: 5,
    familyId: 'trust-and-relationships',
    capabilityIds: ['trust-building', 'negotiation', 'collaborative-leadership', 'boundary-setting'],
    relatedRoles: ['Partnership Manager', 'Organizational Development Consultant', 'Product Manager', 'Mediator'],
    dimensions: [
      { key: 'reciprocity', label: 'Calibrated Trust', description: 'Extending proportional trust without blind naivety.', practiceDrill: 'Start new collaborations with a small, verifiable milestone before committing full scope.' },
      { key: 'repair', label: 'Rupture Repair', description: 'Distinguishing noise or stress from bad faith and restoring alignment.', practiceDrill: 'When a partner misses a commitment, clarify the root cause before escalating penalties.' },
      { key: 'horizon', label: 'Long-Horizon Value', description: 'Optimizing repeated-game payoffs over one-shot extraction.', practiceDrill: 'Ask "will this decision make the other party want to work with us twice as much next quarter?"' },
    ],
    scenarios: [
      {
        id: 'tg-1',
        context: 'Round 1 (Opening Move): You and a new partner studio share a $40k joint pitch. Investing $10k of proprietary research doubles the joint win probability, but if they free-ride they keep the deck.',
        prompt: 'What opening investment do you make?',
        options: [
          { id: 'a', label: 'Share a focused $6k slice of proprietary insight paired with a clear mutual deliverable checkpoint for Round 2.', rationale: 'Signals genuine cooperative intent while calibrating exposure until reciprocity is observed.', scores: { reciprocity: 4, repair: 4, horizon: 4 } },
          { id: 'b', label: 'Withhold all proprietary insight until they deliver their entire half first.', rationale: 'Protects downside completely but often triggers mutual defection in Round 1.', scores: { reciprocity: 1, repair: 2, horizon: 1 } },
          { id: 'c', label: 'Hand over everything unconditionally with no written checkpoint to show maximum goodwill.', rationale: 'High goodwill, but uncalibrated exposure invites ambiguity and resentment.', scores: { reciprocity: 2, repair: 2, horizon: 3 } },
          { id: 'd', label: 'Share generic public benchmarks while claiming it is proprietary research.', rationale: 'Signals low integrity and undermines trust the moment it is noticed.', scores: { reciprocity: 1, repair: 1, horizon: 1 } },
        ],
      },
      {
        id: 'tg-2',
        context: 'Round 2 (Ambiguous Miss): Your partner delivers their milestone 36 hours late with a brief apology citing a sudden client outage. Quality is solid, though it compressed your QA window.',
        prompt: 'How do you respond in Round 2?',
        options: [
          { id: 'a', label: 'Acknowledge the solid quality, state the concrete impact on QA clearly, and agree on a 24-hour early-warning trigger for future slips.', rationale: 'Distinguishes situational noise from malice and strengthens operating norms.', scores: { reciprocity: 4, repair: 4, horizon: 4 } },
          { id: 'b', label: 'Cut their revenue share immediately to enforce strict accountability.', rationale: 'Harsh tit-for-tat against an accidental miss triggers a retaliation spiral.', scores: { reciprocity: 1, repair: 1, horizon: 1 } },
          { id: 'c', label: 'Say "no worries at all!" and absorb the overtime silently.', rationale: 'Preserves warmth today while silently breeding hidden resentment and repeated slips.', scores: { reciprocity: 2, repair: 2, horizon: 2 } },
          { id: 'd', label: 'Secretly delay your next handoff by 36 hours to even the score.', rationale: 'Passive retaliation erodes both trust and joint outcome.', scores: { reciprocity: 1, repair: 1, horizon: 1 } },
        ],
      },
      {
        id: 'tg-3',
        context: 'Round 3 (Competitive Temptation): The joint client quietly asks if you can take over your partner’s portion directly for an extra $15k.',
        prompt: 'What is your strategic move?',
        options: [
          { id: 'a', label: 'Decline to undercut your partner, bring the client’s underlying need into a transparent 3-way check-in, and keep the alliance intact.', rationale: 'Builds compounding reputation and long-horizon trust with both client and partner.', scores: { reciprocity: 4, repair: 4, horizon: 4 } },
          { id: 'b', label: 'Accept quietly—business is competitive and the client asked first.', rationale: 'Captures a one-shot gain while permanently burning network reputation.', scores: { reciprocity: 1, repair: 1, horizon: 1 } },
          { id: 'c', label: 'Tell the client yes only if they terminate the partner formally first.', rationale: 'Technical loophole that still signals opportunistic behavior.', scores: { reciprocity: 1, repair: 1, horizon: 2 } },
          { id: 'd', label: 'Ignore the client’s message and hope the issue fades.', rationale: 'Leaves an active client frustration unaddressed.', scores: { reciprocity: 2, repair: 2, horizon: 2 } },
        ],
      },
      {
        id: 'tg-4',
        context: 'Round 4 (Surplus Split): The joint project finishes under budget with an unexpected $12k performance bonus. Your team did ~55% of the hours; their relationship brought the deal in.',
        prompt: 'How do you propose splitting the surplus?',
        options: [
          { id: 'a', label: 'Propose an open 50/50 split explicitly crediting both origination and delivery, and document a clear formula for future joint engagements.', rationale: 'Maximizes fairness perception and locks in repeat high-trust collaboration.', scores: { reciprocity: 4, repair: 4, horizon: 4 } },
          { id: 'b', label: 'Insist on 65/35 based strictly on logged hours.', rationale: 'Discounts origination value and feels petty relative to future deal flow.', scores: { reciprocity: 2, repair: 2, horizon: 1 } },
          { id: 'c', label: 'Give them 80% to guarantee they send you the next project.', rationale: 'Over-concedes in a way that distorts fair partnership economics.', scores: { reciprocity: 2, repair: 3, horizon: 2 } },
          { id: 'd', label: 'Hold the bonus in escrow until the client signs a second contract.', rationale: 'Introduces unilateral friction at the finish line.', scores: { reciprocity: 2, repair: 1, horizon: 2 } },
        ],
      },
    ],
  },
  {
    id: 'asmt-source-verification',
    slug: 'source-verification-investigation',
    title: 'Source Verification & Epistemic Rigor',
    summary: 'Spot subtle hallucinations, cherry-picked statistics, and weak causal claims before they enter decisions.',
    whatItMeasures: 'Independent verification habits, base-rate reasoning, citation hygiene, and skepticism toward fluent but ungrounded synthesis.',
    howItWorks: 'Four investigation briefs present plausible executive memos and AI-assisted analyses containing hidden epistemic traps. You pick the highest-leverage verification step.',
    methodology: 'Behavioral Investigation Challenge',
    validationStatus: 'validated',
    durationMinutes: 6,
    familyId: 'investigation-and-verification',
    capabilityIds: ['critical-thinking', 'source-verification', 'epistemic-humility', 'evidence-synthesis'],
    relatedRoles: ['Human Capability Researcher', 'Data Scientist', 'AI Evaluation Specialist', 'Investigative Journalist'],
    dimensions: [
      { key: 'provenance', label: 'Provenance Checking', description: 'Tracing claims back to primary sources and denominators.', practiceDrill: 'Never forward a statistic without confirming its sample size, timeframe, and denominator.' },
      { key: 'causality', label: 'Causal Hygiene', description: 'Separating correlation, survivorship bias, and confounding.', practiceDrill: 'For every success metric, ask "what happened to the group that dropped out?"' },
      { key: 'calibration', label: 'Epistemic Calibration', description: 'Stating confidence intervals clearly instead of false precision.', practiceDrill: 'Replace vague words like "significantly" with explicit ranges and known unknowns.' },
    ],
    scenarios: [
      {
        id: 'sv-1',
        context: 'An AI-generated competitive brief cites a "2025 Stanford Workforce Study" claiming 82% of mid-market CFOs plan to replace junior analysts within 12 months.',
        prompt: 'What is your first verification step before putting this in a board memo?',
        options: [
          { id: 'a', label: 'Locate the original primary publication, check whether the title and number actually exist, and inspect the exact survey question and sample.', rationale: 'Catches fabricated citations and misleading survey wording at the root.', scores: { provenance: 4, causality: 4, calibration: 4 } },
          { id: 'b', label: 'Ask the same AI model to double-check whether the citation is accurate.', rationale: 'Self-confirmation by the same generator routinely reinforces hallucinations.', scores: { provenance: 1, causality: 1, calibration: 1 } },
          { id: 'c', label: 'Soften the wording to "many CFOs" while keeping the Stanford attribution.', rationale: 'Preserves an unverified institutional citation under softer phrasing.', scores: { provenance: 1, causality: 2, calibration: 2 } },
          { id: 'd', label: 'Check if a blog post on LinkedIn quoted the same 82% figure.', rationale: 'Secondary circular quoting does not establish primary provenance.', scores: { provenance: 2, causality: 2, calibration: 2 } },
        ],
      },
      {
        id: 'sv-2',
        context: 'A vendor case study boasts: "Teams who completed our 6-week AI bootcamp shipped 3.2x faster." Only 19% of enrolled teams finished the bootcamp.',
        prompt: 'What is the core methodological flaw to highlight?',
        options: [
          { id: 'a', label: 'Severe survivorship and self-selection bias: the 19% who completed likely differed systematically from non-completers before the training began.', rationale: 'Identifies the exact causal confounder invalidating the headline claim.', scores: { provenance: 4, causality: 4, calibration: 4 } },
          { id: 'b', label: 'Six weeks is too short to measure engineering velocity.', rationale: 'Secondary concern that misses the massive 81% attrition bias.', scores: { provenance: 2, causality: 2, calibration: 2 } },
          { id: 'c', label: 'The metric should be lines of code instead of shipping speed.', rationale: 'Proposes a weaker metric without catching the statistical trap.', scores: { provenance: 1, causality: 1, calibration: 1 } },
          { id: 'd', label: 'Accept the 3.2x lift as valid for highly motivated teams.', rationale: 'Even for motivated teams, baseline velocity without a control group is unknown.', scores: { provenance: 2, causality: 2, calibration: 2 } },
        ],
      },
      {
        id: 'sv-3',
        context: 'Customer support reports a "400% spike in billing complaints this week" after a pricing page update.',
        prompt: 'What number do you request before rolling back the release?',
        options: [
          { id: 'a', label: 'Absolute ticket counts, total active sessions (denominator), and the specific text of the tickets to distinguish a tiny baseline (2→10) from a systemic outage.', rationale: 'Anchors dramatic relative percentages to base rates and qualitative evidence.', scores: { provenance: 4, causality: 4, calibration: 4 } },
          { id: 'b', label: 'Roll back the pricing page immediately; 400% is always an emergency.', rationale: 'Reacts to a relative percentage without checking if baseline volume was 2 tickets.', scores: { provenance: 2, causality: 2, calibration: 1 } },
          { id: 'c', label: 'Wait until the end of the month to see if the weekly average smooths out.', rationale: 'Ignores a potential real billing bug when a 5-minute check would clarify.', scores: { provenance: 1, causality: 2, calibration: 2 } },
          { id: 'd', label: 'Ask marketing whether they ran a new ad campaign this week.', rationale: 'One useful variable, but still omits baseline volume and ticket contents.', scores: { provenance: 2, causality: 3, calibration: 2 } },
        ],
      },
      {
        id: 'sv-4',
        context: 'You are summarizing mixed pilot results across 4 clinics: 2 improved markedly, 1 saw no change, and 1 worsened due to poor Wi-Fi handoffs.',
        prompt: 'Which executive summary reflects strongest epistemic rigor?',
        options: [
          { id: 'a', label: 'Report the full distribution across all 4 clinics, isolate the Wi-Fi failure mechanism, and state exact conditions required before scaling.', rationale: 'Gives decision-makers actionable variance instead of hiding failure inside an average.', scores: { provenance: 4, causality: 4, calibration: 4 } },
          { id: 'b', label: 'Report the average positive lift across all 4 clinics as a single clean headline.', rationale: 'Averages conceal bimodal operational failures that derail rollouts.', scores: { provenance: 2, causality: 1, calibration: 1 } },
          { id: 'c', label: 'Exclude the Wi-Fi clinic as an outlier so the product performance is clearer.', rationale: 'Removing inconvenient real-world failure modes biases deployment readiness.', scores: { provenance: 1, causality: 1, calibration: 1 } },
          { id: 'd', label: 'Label the entire pilot inconclusive and recommend starting over.', rationale: 'Over-reacts when the mechanism separating success from failure is already visible.', scores: { provenance: 2, causality: 2, calibration: 2 } },
        ],
      },
    ],
  },
  {
    id: 'asmt-divergent-reframing',
    slug: 'divergent-problem-reframing',
    title: 'Problem Reframing & Original Synthesis',
    summary: 'Break out of obvious category clichés to formulate sharper, more original product and research directions.',
    whatItMeasures: 'Problem-finding originality, cross-domain synthesis, and rejecting generic average solutions.',
    howItWorks: 'An experimental 4-round reframing studio where you evaluate standard industry responses against non-obvious structural reframes.',
    methodology: 'Creativity & Reframing Exercise',
    validationStatus: 'experimental',
    durationMinutes: 6,
    familyId: 'creativity-and-original-thinking',
    capabilityIds: ['original-thinking', 'problem-framing', 'creative-synthesis', 'taste-judgment'],
    relatedRoles: ['Brand Identity Director', 'UI Designer', 'Product Manager', 'Copywriter'],
    dimensions: [
      { key: 'originality', label: 'Non-Obvious Framing', description: 'Questioning inherited assumptions behind a brief.', practiceDrill: 'List the 3 most predictable solutions first—then forbid yourself from using them.' },
      { key: 'synthesis', label: 'Cross-Domain Synthesis', description: 'Borrowing proven mechanics from outside your industry.', practiceDrill: 'Study one unrelated craft (architecture, aviation, theater) for every major design challenge.' },
      { key: 'restraint', label: 'Editorial Restraint', description: 'Removing complexity so one sharp insight carries the work.', practiceDrill: 'Cut 30% of elements from your first concept and verify whether the core idea gets stronger.' },
    ],
    scenarios: [
      {
        id: 'dr-1',
        context: 'A hospital network asks for a "gamified patient portal with streaks and badges" because patients miss follow-up care.',
        prompt: 'Which problem reframe unlocks the most original, humane solution?',
        options: [
          { id: 'a', label: 'Investigate why follow-ups feel intimidating or logistically exhausting, and design a calm "next-step readiness" experience with one-tap transport/prep help.', rationale: 'Challenges the cliché gamification brief and solves the real emotional and logistical barrier.', scores: { originality: 4, synthesis: 4, restraint: 4 } },
          { id: 'b', label: 'Design sleek minimalist badges and weekly recovery leaderboards.', rationale: 'Polishes a borrowed consumer mechanic that often alienates anxious patients.', scores: { originality: 1, synthesis: 2, restraint: 2 } },
          { id: 'c', label: 'Add an AI chatbot that sends daily motivational quotes.', rationale: 'Adds noise without fixing underlying friction.', scores: { originality: 1, synthesis: 1, restraint: 1 } },
          { id: 'd', label: 'Redesign the portal color palette and typography to look warmer.', rationale: 'Improves aesthetics but leaves the behavioral problem untouched.', scores: { originality: 2, synthesis: 2, restraint: 3 } },
        ],
      },
      {
        id: 'dr-2',
        context: 'Every competitor in B2B cybersecurity uses dark blue neon shields and the headline "AI-Powered Next-Gen Protection".',
        prompt: 'What creative direction creates durable differentiation?',
        options: [
          { id: 'a', label: 'Borrow from aviation black-box manuals: crisp light-mode clarity, verifiable incident timelines, and plain-spoken breach evidence.', rationale: 'Cross-domain synthesis replaces category noise with unmistakable credibility.', scores: { originality: 4, synthesis: 4, restraint: 4 } },
          { id: 'b', label: 'Use purple neon shields and stronger superlatives like "Military-Grade Autonomous Defense".', rationale: 'Slightly changes color while staying trapped inside the same cliché.', scores: { originality: 1, synthesis: 1, restraint: 1 } },
          { id: 'c', label: 'Make the homepage completely abstract art with no technical details.', rationale: 'Different for its own sake, failing buyer trust needs.', scores: { originality: 2, synthesis: 2, restraint: 1 } },
          { id: 'd', label: 'Feature customer logos and a longer feature comparison matrix.', rationale: 'Safe incrementalism with minimal memorability.', scores: { originality: 2, synthesis: 2, restraint: 3 } },
        ],
      },
      {
        id: 'dr-3',
        context: 'Your research team produces brilliant 60-page quarterly reports, yet product teams barely open them.',
        prompt: 'What structural redesign changes adoption?',
        options: [
          { id: 'a', label: 'Replace 60-page PDFs with decision-ready 1-page "contested assumption cards" delivered right before roadmap sprints.', rationale: 'Reshapes format around the real moment of human judgment.', scores: { originality: 4, synthesis: 4, restraint: 4 } },
          { id: 'b', label: 'Ask leadership to mandate a 1-hour monthly report reading session.', rationale: 'Forces compliance instead of fixing format-to-workflow fit.', scores: { originality: 1, synthesis: 1, restraint: 1 } },
          { id: 'c', label: 'Auto-summarize the 60-page PDF into 10 bullet points via email.', rationale: 'Shorter, though generic summaries strip out the sharpest edge cases.', scores: { originality: 2, synthesis: 2, restraint: 3 } },
          { id: 'd', label: 'Add interactive charts and video intros to the 60-page report.', rationale: 'Decorates the same heavyweight artifact.', scores: { originality: 2, synthesis: 2, restraint: 2 } },
        ],
      },
      {
        id: 'dr-4',
        context: 'A freelance marketplace suffers from 90% generic AI-generated proposals that all sound identical to hiring managers.',
        prompt: 'Which mechanism solves the root problem rather than playing cat-and-mouse with AI detectors?',
        options: [
          { id: 'a', label: 'Redesign proposals around 2 brief-specific diagnostic questions, a rejected-alternative note, and a live reasoning walkthrough.', rationale: 'Makes demonstrable human judgment impossible to fake with generic boilerplate.', scores: { originality: 4, synthesis: 4, restraint: 4 } },
          { id: 'b', label: 'Add an automated AI-detector score badge to every proposal.', rationale: 'High false positives and easily gamed by rephrasing prompts.', scores: { originality: 1, synthesis: 1, restraint: 2 } },
          { id: 'c', label: 'Limit proposals to 100 words maximum.', rationale: 'Reduces clutter slightly but still allows generic 100-word templates.', scores: { originality: 2, synthesis: 2, restraint: 3 } },
          { id: 'd', label: 'Charge freelancers a small fee per proposal submitted.', rationale: 'Lowers volume somewhat, yet does not reveal genuine expertise.', scores: { originality: 2, synthesis: 2, restraint: 2 } },
        ],
      },
    ],
  },
  {
    id: 'asmt-leadership-uncertainty',
    slug: 'leadership-under-uncertainty',
    title: 'Leadership Judgment Under Uncertainty',
    summary: 'Make clear, accountable calls when data is incomplete, teams disagree, and timing matters.',
    whatItMeasures: 'Decision clarity under ambiguity, reversible vs irreversible bet sizing, and calm alignment of senior teams.',
    howItWorks: 'Four Assessment Center leadership scenarios place you in executive trade-offs with incomplete information and real organizational stakes.',
    methodology: 'Assessment Center Simulation',
    validationStatus: 'validated',
    durationMinutes: 7,
    familyId: 'leadership-and-coordination',
    capabilityIds: ['strategic-judgment', 'decision-ownership', 'stakeholder-alignment', 'uncertainty-navigation'],
    relatedRoles: ['Product Manager', 'Organizational Development Consultant', 'Strategic Decision Analyst', 'Crisis Management Consultant'],
    dimensions: [
      { key: 'bet_sizing', label: 'Reversible Bet Sizing', description: 'Distinguishing two-way doors from irreversible commitments.', practiceDrill: 'Label major decisions explicitly as "reversible experiment" or "one-way commitment".' },
      { key: 'ownership', label: 'Clear Accountability', description: 'Naming a single owner and explicit kill-criteria up front.', practiceDrill: 'Before launching any uncertain bet, write down what evidence would make you stop.' },
      { key: 'alignment', label: 'Team Alignment', description: 'Inviting dissent early and committing cleanly once decided.', practiceDrill: 'Ask the quietest domain expert for their strongest counter-argument before finalizing.' },
    ],
    scenarios: [
      {
        id: 'lu-1',
        context: 'A competitor just announced a free tier matching your core feature. Sales wants an immediate price cut; Engineering wants a 6-month moat rebuild; Finance warns runway is 14 months.',
        prompt: 'What 14-day leadership plan do you call?',
        options: [
          { id: 'a', label: 'Hold list prices for 14 days, interview 15 active buyers on switching costs, and run a time-boxed test on workflow depth that a free tier cannot replicate.', rationale: 'Avoids panic pricing while gathering decisive primary evidence quickly.', scores: { bet_sizing: 4, ownership: 4, alignment: 4 } },
          { id: 'b', label: 'Cut prices by 40% tonight to stop any possible churn.', rationale: 'Irreversible margin destruction made before verifying real buyer behavior.', scores: { bet_sizing: 1, ownership: 2, alignment: 1 } },
          { id: 'c', label: 'Greenlight both a price cut and the 6-month rebuild so every team feels heard.', rationale: 'Spreads limited runway across contradictory strategies.', scores: { bet_sizing: 1, ownership: 1, alignment: 2 } },
          { id: 'd', label: 'Commission a 6-week external consulting report before changing anything.', rationale: 'Too slow and outsources strategic ownership.', scores: { bet_sizing: 2, ownership: 1, alignment: 2 } },
        ],
      },
      {
        id: 'lu-2',
        context: 'Your flagship launch is 5 days away. Core flows work cleanly, but a secondary reporting module has intermittent latency under heavy load.',
        prompt: 'What decision do you communicate to the company?',
        options: [
          { id: 'a', label: 'Ship the reliable core on schedule, explicitly label reporting as beta with clear limits, assign one owner for the 10-day fix, and document the trade-off.', rationale: 'Protects credibility through honesty while preserving launch momentum.', scores: { bet_sizing: 4, ownership: 4, alignment: 4 } },
          { id: 'b', label: 'Ship silently and hope few customers click the reporting tab during launch week.', rationale: 'Gambles user trust to avoid an uncomfortable status update.', scores: { bet_sizing: 1, ownership: 1, alignment: 1 } },
          { id: 'c', label: 'Delay the entire launch by a month until every secondary tab is spotless.', rationale: 'Over-penalizes the core launch for an isolatable secondary feature.', scores: { bet_sizing: 2, ownership: 3, alignment: 2 } },
          { id: 'd', label: 'Ask engineering to work 18-hour days through the weekend to rewrite reporting.', rationale: 'Creates exhaustion and high regression risk right before launch.', scores: { bet_sizing: 1, ownership: 2, alignment: 1 } },
        ],
      },
      {
        id: 'lu-3',
        context: 'Two strong senior leads disagree on an architectural fork with ~50/50 evidence on both sides, and debate has stalled the sprint for four days.',
        prompt: 'How do you break the deadlock?',
        options: [
          { id: 'a', label: 'Time-box a 45-minute decision review, pick the option that is easiest to reverse if wrong, name explicit 30-day review metrics, and own the call.', rationale: 'Ends analysis paralysis cleanly with clear ownership and learning checkpoints.', scores: { bet_sizing: 4, ownership: 4, alignment: 4 } },
          { id: 'b', label: 'Ask them to keep discussing until they reach unanimous consensus.', rationale: 'Extends stall when evidence is genuinely symmetric.', scores: { bet_sizing: 2, ownership: 1, alignment: 2 } },
          { id: 'c', label: 'Flip a coin publicly to show both options are equal.', rationale: 'Undermines thoughtful decision criteria and team morale.', scores: { bet_sizing: 2, ownership: 1, alignment: 1 } },
          { id: 'd', label: 'Put it to an all-hands Slack poll.', rationale: 'Turns a technical architecture choice into a popularity contest.', scores: { bet_sizing: 1, ownership: 1, alignment: 1 } },
        ],
      },
      {
        id: 'lu-4',
        context: 'Three months after a bet you personally championed, early retention is half of your forecast. The team still looks enthusiastic because they know you backed it.',
        prompt: 'What is the defining leadership move?',
        options: [
          { id: 'a', label: 'Surface the shortfall candidly yourself, run a blameless review of the assumptions that missed, and decide cleanly whether to pivot or sunset.', rationale: 'Models psychological safety and intellectual honesty from the top.', scores: { bet_sizing: 4, ownership: 4, alignment: 4 } },
          { id: 'b', label: 'Double the marketing budget to give your bet a fairer chance.', rationale: 'Escalates commitment to protect personal ego.', scores: { bet_sizing: 1, ownership: 1, alignment: 1 } },
          { id: 'c', label: 'Quietly reassign two engineers off the project without announcing a change.', rationale: 'Creates confusion and signals that bad news cannot be spoken aloud.', scores: { bet_sizing: 2, ownership: 1, alignment: 1 } },
          { id: 'd', label: 'Highlight top-of-funnel signups in the board deck while retention recovers.', rationale: 'Curates vanity numbers and erodes board and team trust.', scores: { bet_sizing: 1, ownership: 1, alignment: 1 } },
        ],
      },
    ],
  },
  {
    id: 'asmt-crisis-triage',
    slug: 'crisis-consequence-triage',
    title: 'High-Stakes Crisis Consequence Triage',
    summary: 'Prioritize containment, human safety, and verified communication when cascading failures hit.',
    whatItMeasures: 'Composure under acute time pressure, sequencing containment before speculation, and avoiding cascading secondary harm.',
    howItWorks: 'Four consequence simulations test how you triage competing urgent alerts in the first 30 minutes of a major operational incident.',
    methodology: 'Real-World Consequence Simulation',
    validationStatus: 'validated',
    durationMinutes: 6,
    familyId: 'real-world-consequence-management',
    capabilityIds: ['crisis-management', 'composure-under-pressure', 'risk-triage', 'incident-leadership'],
    relatedRoles: ['Crisis Management Consultant', 'Emergency Response Coordinator', 'Cybersecurity Analyst', 'Site Reliability Engineer'],
    dimensions: [
      { key: 'containment', label: 'Containment Sequencing', description: 'Stopping active harm before diagnosing every root cause.', practiceDrill: 'In drills, separate "stop the bleeding" actions from "root-cause investigation" roles.' },
      { key: 'comms', label: 'Verified Communication', description: 'Sharing what is confirmed, what is unknown, and the next update time.', practiceDrill: 'Use the 3-line incident template: Confirmed impact · Active mitigation · Next update timestamp.' },
      { key: 'coordination', label: 'Role Clarity', description: 'Preventing crowded channels and duplicated frantic effort.', practiceDrill: 'Designate one Incident Commander and one Scribe within the first 5 minutes.' },
    ],
    scenarios: [
      {
        id: 'ct-1',
        context: 'At 09:12 AM, payment webhooks begin double-charging customers while social media mentions surge and an executive asks for an immediate root-cause explanation.',
        prompt: 'What is your exact priority sequence in the first 10 minutes?',
        options: [
          { id: 'a', label: 'Pause the faulty billing worker to halt new double-charges, designate one comms lead to post a confirmed status notice with a 30-minute update window, then trace root cause.', rationale: 'Stops active customer harm first and prevents speculative comms.', scores: { containment: 4, comms: 4, coordination: 4 } },
          { id: 'b', label: 'Spend 20 minutes digging through logs so you can give the executive a complete root-cause answer first.', rationale: 'Leaves double-charging running while investigating.', scores: { containment: 1, comms: 2, coordination: 2 } },
          { id: 'c', label: 'Tweet immediately that a third-party payment vendor caused the issue.', rationale: 'Blames a vendor before verification—frequently wrong and legally risky.', scores: { containment: 2, comms: 1, coordination: 1 } },
          { id: 'd', label: 'Pull the entire 25-person engineering org into one voice call.', rationale: 'Creates bystander chaos and slows down the two people who can halt billing.', scores: { containment: 2, comms: 2, coordination: 1 } },
        ],
      },
      {
        id: 'ct-2',
        context: 'A hospital scheduling outage leaves two clinics unable to view morning appointments. Staff are improvising on paper while IT estimates 90 minutes to restore.',
        prompt: 'What coordination action prevents cascading errors?',
        options: [
          { id: 'a', label: 'Activate a single standardized downtime log sheet, prioritize urgent/high-risk patients first, and assign one reconciliation owner for post-restore entry.', rationale: 'Protects patient safety and prevents chaotic duplicate records during recovery.', scores: { containment: 4, comms: 4, coordination: 4 } },
          { id: 'b', label: 'Cancel all morning appointments until the software is back online.', rationale: 'Creates avoidable clinical harm for urgent patients.', scores: { containment: 2, comms: 2, coordination: 2 } },
          { id: 'c', label: 'Tell each nurse to keep personal notes however is fastest.', rationale: 'Produces fragmented records that cause medication and handoff errors later.', scores: { containment: 2, comms: 2, coordination: 1 } },
          { id: 'd', label: 'Promise waiting patients the system will be back in 15 minutes to keep them calm.', rationale: 'Unrealistic promises erode trust and escalate frustration at minute 20.', scores: { containment: 1, comms: 1, coordination: 2 } },
        ],
      },
      {
        id: 'ct-3',
        context: 'Mid-incident, a well-meaning engineer proposes a quick production database patch that has not been peer-reviewed.',
        prompt: 'How do you handle the proposal?',
        options: [
          { id: 'a', label: 'Require a focused 3-minute second-pair check and a verified rollback query before running it, keeping active mitigation safely isolated.', rationale: 'Prevents the classic "panic patch turns a 30-minute outage into a 12-hour data loss".', scores: { containment: 4, comms: 4, coordination: 4 } },
          { id: 'b', label: 'Approve it immediately—speed beats process in an outage.', rationale: 'Unreviewed DB writes under stress are a leading cause of catastrophic secondary outages.', scores: { containment: 1, comms: 2, coordination: 2 } },
          { id: 'c', label: 'Forbid any changes until full CI and QA review runs tomorrow.', rationale: 'Too rigid when a scoped, reversible fix with a second pair can safely recover service.', scores: { containment: 2, comms: 2, coordination: 2 } },
          { id: 'd', label: 'Tell them to run it on half the database first and see what happens.', rationale: 'Creates split-brain state that makes recovery far harder.', scores: { containment: 1, comms: 1, coordination: 1 } },
        ],
      },
      {
        id: 'ct-4',
        context: 'Service is restored after 2 hours. Leadership asks "who broke it?" during the wrap-up call.',
        prompt: 'How do you steer the post-incident review?',
        options: [
          { id: 'a', label: 'Reframe around the missing guardrail that allowed a single action to trigger customer impact, and schedule a blameless timeline review with concrete owners.', rationale: 'Builds organizational learning and surfaces hidden system weaknesses honestly.', scores: { containment: 4, comms: 4, coordination: 4 } },
          { id: 'b', label: 'Name the engineer who merged the commit so accountability is clear.', rationale: 'Drives future incident hiding and fails to fix the systemic gap.', scores: { containment: 1, comms: 1, coordination: 1 } },
          { id: 'c', label: 'Downplay the incident as a rare fluke that is unlikely to repeat.', rationale: 'Guarantees the exact vulnerability remains open.', scores: { containment: 1, comms: 2, coordination: 1 } },
          { id: 'd', label: 'Write a 30-page post-mortem with 25 action items and no due dates.', rationale: 'Theater documentation that rarely changes operational resilience.', scores: { containment: 2, comms: 2, coordination: 2 } },
        ],
      },
    ],
  },
  {
    id: 'asmt-active-listening',
    slug: 'active-listening-alignment',
    title: 'Active Listening & Stakeholder Alignment',
    summary: 'Uncover unspoken goals, synthesize competing viewpoints, and write alignment that actually sticks.',
    whatItMeasures: 'Diagnostic listening, accurate synthesis without distortion, and translating conflicting jargon into shared commitments.',
    howItWorks: 'An experimental 4-round communication exercise testing how accurately you hear root priorities behind noisy stakeholder requests.',
    methodology: 'Communication & Persuasion Exercise',
    validationStatus: 'experimental',
    durationMinutes: 5,
    familyId: 'human-communication',
    capabilityIds: ['active-listening', 'executive-communication', 'persuasive-clarity', 'cross-functional-translation'],
    relatedRoles: ['UX Researcher', 'Product Manager', 'Copywriter', 'Organizational Development Consultant'],
    dimensions: [
      { key: 'diagnosis', label: 'Diagnostic Listening', description: 'Probing beneath surface feature requests to real needs.', practiceDrill: 'Ask "what changes in your week if we solve this?" before scoping any request.' },
      { key: 'synthesis', label: 'Fair Synthesis', description: 'Summarizing other viewpoints so well they say "yes, exactly".', practiceDrill: 'Repeat a stakeholder’s argument back to them until they confirm you captured it fairly.' },
      { key: 'clarity', label: 'Decision Clarity', description: 'Closing discussions with unmistakable written agreements.', practiceDrill: 'End alignment meetings with 3 crisp bullets: Decided · Open · Owner.' },
    ],
    scenarios: [
      {
        id: 'al-1',
        context: 'A VP of Sales interrupts a roadmap review: "Just add a CSV export button to every table by Friday—clients are asking for it."',
        prompt: 'What question uncovers the highest-value truth in 30 seconds?',
        options: [
          { id: 'a', label: 'Ask which two client workflows they are using those exports for—whether it is board reporting, ERP sync, or ad-hoc auditing—before sizing the build.', rationale: 'Diagnoses the underlying job so you do not ship a shallow button that misses the real need.', scores: { diagnosis: 4, synthesis: 4, clarity: 4 } },
          { id: 'b', label: 'Agree immediately to build CSV export on every screen by Friday.', rationale: 'Creates brittle work and often misses the real integration or permissions requirement.', scores: { diagnosis: 1, synthesis: 2, clarity: 2 } },
          { id: 'c', label: 'Explain why CSV exports are bad UX and decline the request.', rationale: 'Dismisses real customer demand without understanding the context.', scores: { diagnosis: 1, synthesis: 1, clarity: 2 } },
          { id: 'd', label: 'Ask them to fill out a 12-field product intake ticket.', rationale: 'Introduces friction instead of a 30-second clarifying dialogue.', scores: { diagnosis: 2, synthesis: 2, clarity: 2 } },
        ],
      },
      {
        id: 'al-2',
        context: 'Legal says "Zero unreviewed claims," Marketing says "We need punchy launch headlines," and Engineering says "Don’t overpromise latency."',
        prompt: 'Which written alignment statement moves all three teams forward?',
        options: [
          { id: 'a', label: 'Publish three specific, benchmark-backed headlines with exact test conditions footnoted, approved on a 48-hour shared review checklist.', rationale: 'Honors each group’s core constraint simultaneously with concrete mechanics.', scores: { diagnosis: 4, synthesis: 4, clarity: 4 } },
          { id: 'b', label: 'Ask Marketing to write generic safe headlines that Legal will approve instantly.', rationale: 'Satisfies Legal while sacrificing market clarity.', scores: { diagnosis: 2, synthesis: 2, clarity: 3 } },
          { id: 'c', label: 'Tell everyone to compromise and meet in the middle.', rationale: 'Vague instruction that leaves each team interpreting "middle" differently.', scores: { diagnosis: 2, synthesis: 1, clarity: 1 } },
          { id: 'd', label: 'Launch the punchy headlines first and update them if anyone complains.', rationale: 'Breaks cross-functional trust and invites compliance issues.', scores: { diagnosis: 1, synthesis: 1, clarity: 1 } },
        ],
      },
      {
        id: 'al-3',
        context: 'In a kickoff call, a client keeps saying "We want it to feel modern and premium," while rejecting three very different visual moodboards.',
        prompt: 'How do you break through the vague vocabulary?',
        options: [
          { id: 'a', label: 'Ask them to point to two real-world objects, publications, or sites they respect and describe one specific detail they admire and one they dislike.', rationale: 'Replaces overloaded adjectives with concrete shared reference points.', scores: { diagnosis: 4, synthesis: 4, clarity: 4 } },
          { id: 'b', label: 'Generate ten more moodboards until one clicks.', rationale: 'Expensive guessing game that frustrates both sides.', scores: { diagnosis: 1, synthesis: 1, clarity: 2 } },
          { id: 'c', label: 'Explain design theory so they understand why your moodboards are modern.', rationale: 'Lectures the client instead of building shared aesthetic language.', scores: { diagnosis: 1, synthesis: 1, clarity: 1 } },
          { id: 'd', label: 'Ask them to pick colors from a standard palette wheel.', rationale: 'Narrows prematurely before understanding brand personality.', scores: { diagnosis: 2, synthesis: 2, clarity: 2 } },
        ],
      },
      {
        id: 'al-4',
        context: 'A cross-functional meeting ends with everyone nodding, yet you suspect Engineering and Design left with opposite timelines in mind.',
        prompt: 'What do you do before leaving the room?',
        options: [
          { id: 'a', label: 'Take 60 seconds to read back the exact handoff date, owner, and scope boundary aloud and confirm both leads agree on the same wording.', rationale: 'Catches silent misalignment while everyone is still in the room.', scores: { diagnosis: 4, synthesis: 4, clarity: 4 } },
          { id: 'b', label: 'Send detailed notes tomorrow morning and assume people will flag errors.', rationale: 'Most people skim meeting recaps and miss hidden assumptions.', scores: { diagnosis: 2, synthesis: 2, clarity: 2 } },
          { id: 'c', label: 'Let them sort out the details in Slack later.', rationale: 'Delays discovery of a schedule conflict until mid-sprint.', scores: { diagnosis: 1, synthesis: 1, clarity: 1 } },
          { id: 'd', label: 'Book another 1-hour alignment meeting for tomorrow.', rationale: 'Creates calendar bloat for something resolvable in 60 seconds now.', scores: { diagnosis: 2, synthesis: 2, clarity: 2 } },
        ],
      },
    ],
  },
  {
    id: 'asmt-contextual-signals',
    slug: 'contextual-signal-reading',
    title: 'Contextual & Cross-Cultural Signal Reading',
    summary: 'Adapt communication, feedback, and decision rituals across high-context and low-context global teams.',
    whatItMeasures: 'Cultural intelligence, reading indirect communication cues, and building equitable global collaboration norms.',
    howItWorks: 'Four global-team observation scenarios test whether you spot contextual norms instead of misinterpreting style differences as lack of competence or honesty.',
    methodology: 'Observational Situational Judgment Test',
    validationStatus: 'validated',
    durationMinutes: 5,
    familyId: 'contextual-intelligence',
    capabilityIds: ['cultural-intelligence', 'contextual-judgment', 'inclusive-facilitation', 'global-collaboration'],
    relatedRoles: ['Global Operations Manager', 'UX Researcher', 'Product Manager', 'Localization Strategist'],
    dimensions: [
      { key: 'context', label: 'Context Sensitivity', description: 'Reading indirect agreement, silence, and hierarchy norms accurately.', practiceDrill: 'Notice when "yes" means "I heard you" rather than "I agree with the deadline".' },
      { key: 'norms', label: 'Explicit Team Norms', description: 'Designing shared rituals rather than defaulting to the loudest culture.', practiceDrill: 'Use written pre-reads and async input before live debates on global teams.' },
      { key: 'respect', label: 'Non-Stereotyping Curiosity', description: 'Checking individual preferences rather than assuming cultural clichés.', practiceDrill: 'Ask new global teammates directly how they prefer feedback and disagreement handled.' },
    ],
    scenarios: [
      {
        id: 'cs-1',
        context: 'In a Tokyo–New York kickoff, the New York lead asks "Any objections to shipping by May 1?" Silence follows, and a senior Tokyo engineer says "That will be quite challenging, we will do our best."',
        prompt: 'How do you interpret and act on that exchange?',
        options: [
          { id: 'a', label: 'Recognize the polite high-context warning that May 1 is likely unfeasible, and ask privately or via structured risk review which dependencies need adjustment.', rationale: 'Reads indirect disagreement accurately and creates a safe channel to surface real constraints.', scores: { context: 4, norms: 4, respect: 4 } },
          { id: 'b', label: 'Log May 1 as confirmed since nobody raised a direct objection.', rationale: 'Misreads indirect refusal as commitment, guaranteeing a surprise delay.', scores: { context: 1, norms: 1, respect: 2 } },
          { id: 'c', label: 'Put the engineer on the spot publicly and ask "So is that a yes or a no?"', rationale: 'Forces public loss of face and damages cross-office trust.', scores: { context: 1, norms: 1, respect: 1 } },
          { id: 'd', label: 'Assume the Tokyo team is always conservative and add two weeks silently.', rationale: 'Relies on stereotyping instead of transparent schedule planning.', scores: { context: 2, norms: 2, respect: 1 } },
        ],
      },
      {
        id: 'cs-2',
        context: 'A Dutch colleague gives blunt, direct feedback in a shared document: "Section 3 logic does not hold up." A US teammate reads it as hostile and withdraws.',
        prompt: 'How do you coach both sides constructively?',
        options: [
          { id: 'a', label: 'Translate the directness norm openly without shaming either style, focus both on the substance of Section 3, and co-create lightweight team feedback norms.', rationale: 'Builds mutual cultural literacy while preserving high standards.', scores: { context: 4, norms: 4, respect: 4 } },
          { id: 'b', label: 'Tell the Dutch colleague to always sandwich criticism between two compliments.', rationale: 'Imposes one cultural style as universal.', scores: { context: 2, norms: 2, respect: 2 } },
          { id: 'c', label: 'Tell the US teammate not to be overly sensitive.', rationale: 'Dismisses real psychological impact and lowers safety.', scores: { context: 1, norms: 1, respect: 1 } },
          { id: 'd', label: 'Edit the comment yourself quietly before anyone else sees it.', rationale: 'Avoids a valuable norm-building moment.', scores: { context: 2, norms: 1, respect: 2 } },
        ],
      },
      {
        id: 'cs-3',
        context: 'Live brainstorming calls are consistently dominated by native English speakers in San Francisco, while teammates in Warsaw, São Paulo, and Bangalore stay quiet.',
        prompt: 'Which structural change improves idea quality fastest?',
        options: [
          { id: 'a', label: 'Circulate a short written prompt 24 hours ahead, start calls with 5 minutes of silent shared-doc writing, and rotate facilitation.', rationale: 'Levels language-processing speed and timezone energy while raising signal quality for everyone.', scores: { context: 4, norms: 4, respect: 4 } },
          { id: 'b', label: 'Remind quieter teammates at the start of every call to speak up more.', rationale: 'Puts the burden on non-native speakers without changing the structural bottleneck.', scores: { context: 2, norms: 1, respect: 2 } },
          { id: 'c', label: 'Split brainstorming into separate regional meetings.', rationale: 'Silos teams and reduces cross-regional insight.', scores: { context: 2, norms: 2, respect: 2 } },
          { id: 'd', label: 'Record the call so other regions can watch afterward.', rationale: 'Turns global peers into passive spectators.', scores: { context: 1, norms: 1, respect: 1 } },
        ],
      },
      {
        id: 'cs-4',
        context: 'You are localizing a workplace safety app for field technicians across 6 countries. Translation alone is done, yet adoption lags in two regions.',
        prompt: 'What contextual investigation do you run first?',
        options: [
          { id: 'a', label: 'Observe real field workflows locally—checking offline reliability, visual iconography norms, reporting hierarchy fears, and device ergonomics.', rationale: 'Recognizes that true localization is behavioral and contextual, not merely linguistic.', scores: { context: 4, norms: 4, respect: 4 } },
          { id: 'b', label: 'Hire a more senior translator to refine the wording.', rationale: 'Assumes the barrier is linguistic when it may be workflow or trust related.', scores: { context: 2, norms: 2, respect: 2 } },
          { id: 'c', label: 'Run an email survey asking technicians why they don’t use the app.', rationale: 'Field technicians rarely answer corporate surveys candidly.', scores: { context: 2, norms: 2, respect: 2 } },
          { id: 'd', label: 'Mandate app login at shift start through regional managers.', rationale: 'Forces compliance clicks without solving usability or trust gaps.', scores: { context: 1, norms: 1, respect: 1 } },
        ],
      },
    ],
  },
];

function hydrateDef(a: AssessmentDef): AssessmentDef {
  const m = CORE_ASSESSMENT_META[a.slug];
  return {
    ...a,
    version: a.version ?? m?.version ?? 'v2.0',
    format: a.format ?? m?.format ?? 'sjt',
    difficultyTier: a.difficultyTier ?? m?.difficultyTier ?? 2,
    difficultyLabel: a.difficultyLabel ?? m?.difficultyLabel ?? 'Developing',
    timerSecondsPerRound: a.timerSecondsPerRound ?? m?.timerSecondsPerRound,
    feedbackMode: a.feedbackMode ?? m?.feedbackMode ?? 'delayed',
    ruleShiftRound: a.ruleShiftRound ?? m?.ruleShiftRound,
  };
}

export const ASSESSMENT_SEED: AssessmentDef[] = [
  ...CORE_ASSESSMENT_SEED.map(hydrateDef),
  ...EXPANDED_ASSESSMENTS.map(hydrateDef),
];

export const ASSESSMENT_BY_SLUG = new Map(ASSESSMENT_SEED.map((a) => [a.slug, a]));

let assessmentsReady: Promise<void> | null = null;

export async function ensureAssessments(dbArg?: Db): Promise<void> {
  if (dbArg) {
    await seedAssessments(dbArg);
    return;
  }
  if (!assessmentsReady) {
    assessmentsReady = (async () => {
      const db = await getDb();
      await seedAssessments(db);
    })();
    assessmentsReady.catch(() => {
      assessmentsReady = null;
    });
  }
  await assessmentsReady;
}

async function seedAssessments(db: Db): Promise<void> {
  await ensureHuman();
  const existing = await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM hx_assessments WHERE published = 1');
  if (Number(existing?.n ?? 0) >= ASSESSMENT_SEED.length) return;

  const now = nowIso();
  const CHUNK = db.kind === 'postgres' ? 40 : 12;
  for (let i = 0; i < ASSESSMENT_SEED.length; i += CHUNK) {
    const slice = ASSESSMENT_SEED.slice(i, i + CHUNK);
    const ph = slice.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)').join(', ');
    const params: unknown[] = [];
    for (const a of slice) {
      params.push(
        a.id,
        a.slug,
        a.title,
        a.familyId,
        a.validationStatus,
        a.methodology,
        a.durationMinutes,
        a.summary,
        a.whatItMeasures,
        a.howItWorks,
        a.capabilityIds.join('\n'),
        JSON.stringify({
          dimensions: a.dimensions,
          scenarios: a.scenarios,
          relatedRoles: a.relatedRoles,
          version: a.version,
          format: a.format,
          difficultyTier: a.difficultyTier,
          difficultyLabel: a.difficultyLabel,
          timerSecondsPerRound: a.timerSecondsPerRound,
          feedbackMode: a.feedbackMode,
          ruleShiftRound: a.ruleShiftRound,
        }),
        JSON.stringify(a.dimensions.map((d) => ({ key: d.key, label: d.label, practiceDrill: d.practiceDrill }))),
        now,
      );
    }
    await db.run(
      `INSERT INTO hx_assessments (
        id, slug, title, family_id, instrument_type, methodology, duration_min,
        summary, measures_text, how_it_works, capability_ids, scenarios_json,
        development_json, published, updated_at
      ) VALUES ${ph}
      ON CONFLICT (id) DO UPDATE SET
        title = excluded.title,
        family_id = excluded.family_id,
        instrument_type = excluded.instrument_type,
        methodology = excluded.methodology,
        duration_min = excluded.duration_min,
        summary = excluded.summary,
        measures_text = excluded.measures_text,
        how_it_works = excluded.how_it_works,
        capability_ids = excluded.capability_ids,
        scenarios_json = excluded.scenarios_json,
        development_json = excluded.development_json,
        updated_at = excluded.updated_at`,
      params,
    );
  }
}

export async function listAssessments(): Promise<AssessmentDef[]> {
  try {
    await ensureAssessments();
    const db = await getDb();
    const rows = await db.all<{
      id: string;
      slug: string;
      title: string;
      family_id: string;
      instrument_type: string;
      methodology: string;
      duration_min: number;
      summary: string;
      measures_text: string;
      how_it_works: string;
      capability_ids: string;
      scenarios_json: string;
    }>("SELECT * FROM hx_assessments WHERE published = 1 ORDER BY CASE WHEN instrument_type = 'validated' THEN 0 ELSE 1 END, title");

    if (!rows.length) return ASSESSMENT_SEED;
    return rows.map((r) => {
      let parsed: {
        dimensions?: AssessmentDimension[];
        scenarios?: AssessmentScenario[];
        relatedRoles?: string[];
        version?: string;
        format?: AssessmentFormat;
        difficultyTier?: 1 | 2 | 3 | 4 | 5;
        difficultyLabel?: string;
        timerSecondsPerRound?: number;
        feedbackMode?: 'immediate' | 'delayed';
        ruleShiftRound?: number;
      } = {};
      try {
        parsed = JSON.parse(r.scenarios_json);
      } catch {
        parsed = {};
      }
      const capIds = (r.capability_ids ?? '').split('\n').map((x) => x.trim()).filter(Boolean);
      const seedFallback = ASSESSMENT_BY_SLUG.get(r.slug);
      return hydrateDef({
        id: r.id,
        slug: r.slug,
        title: r.title,
        summary: r.summary,
        whatItMeasures: r.measures_text,
        howItWorks: r.how_it_works,
        methodology: r.methodology,
        validationStatus: r.instrument_type === 'experimental' ? 'experimental' : 'validated',
        durationMinutes: Number(r.duration_min) || 5,
        familyId: r.family_id,
        version: parsed.version ?? seedFallback?.version ?? 'v2.0',
        format: parsed.format ?? seedFallback?.format ?? 'sjt',
        difficultyTier: parsed.difficultyTier ?? seedFallback?.difficultyTier ?? 2,
        difficultyLabel: parsed.difficultyLabel ?? seedFallback?.difficultyLabel ?? 'Developing',
        timerSecondsPerRound: parsed.timerSecondsPerRound ?? seedFallback?.timerSecondsPerRound,
        feedbackMode: parsed.feedbackMode ?? seedFallback?.feedbackMode ?? 'delayed',
        ruleShiftRound: parsed.ruleShiftRound ?? seedFallback?.ruleShiftRound,
        capabilityIds: capIds,
        relatedRoles: parsed.relatedRoles ?? seedFallback?.relatedRoles ?? [],
        dimensions: parsed.dimensions ?? seedFallback?.dimensions ?? [],
        scenarios: parsed.scenarios ?? seedFallback?.scenarios ?? [],
      });
    });
  } catch {
    return ASSESSMENT_SEED;
  }
}

export async function getAssessmentBySlug(slug: string): Promise<AssessmentDef | null> {
  const all = await listAssessments();
  return all.find((a) => a.slug === slug) ?? null;
}

export function scoreAssessment(
  assessment: AssessmentDef,
  answers: Record<string, string>,
): {
  score: number;
  level: string;
  levelNum: number;
  accuracyPct: number;
  consistencyPct: number;
  adaptabilityPct: number;
  strongestAreas: string[];
  growthAreas: string[];
  dimensionScores: Record<string, number>;
  recommendations: string[];
  debrief: { scenarioId: string; chosenId: string; rationale: string; maxScore: boolean; roundPct: number }[];
} {
  const dimTotals = new Map<string, { earned: number; max: number }>();
  for (const d of assessment.dimensions) dimTotals.set(d.key, { earned: 0, max: 0 });

  const debrief: { scenarioId: string; chosenId: string; rationale: string; maxScore: boolean; roundPct: number }[] = [];
  const roundPcts: number[] = [];

  for (const sc of assessment.scenarios) {
    const chosenId = answers[sc.id];
    const opt = sc.options.find((o) => o.id === chosenId) ?? sc.options[0];
    let earnedThis = 0;
    let maxThis = 0;
    for (const d of assessment.dimensions) {
      const val = opt.scores[d.key] ?? 0;
      const cur = dimTotals.get(d.key)!;
      cur.earned += val;
      cur.max += 4;
      earnedThis += val;
      maxThis += 4;
    }
    const roundPct = maxThis > 0 ? Math.round((earnedThis / maxThis) * 100) : 0;
    roundPcts.push(roundPct);
    debrief.push({
      scenarioId: sc.id,
      chosenId: opt.id,
      rationale: opt.rationale,
      maxScore: earnedThis >= maxThis - 1,
      roundPct,
    });
  }

  const dimensionScores: Record<string, number> = {};
  const dimPctList: number[] = [];
  for (const d of assessment.dimensions) {
    const t = dimTotals.get(d.key)!;
    const pct = t.max > 0 ? Math.round((t.earned / t.max) * 100) : 0;
    dimensionScores[d.key] = pct;
    dimPctList.push(pct);
  }
  const score = dimPctList.length ? Math.round(dimPctList.reduce((a, b) => a + b, 0) / dimPctList.length) : 0;
  const lvl = levelForScore(score);

  const optimalRounds = debrief.filter((d) => d.maxScore).length;
  const accuracyPct = debrief.length ? Math.round((optimalRounds / debrief.length) * 100) : 0;

  // Decision consistency: measures steadiness across rounds (100 - spread/2 bounded 35..100 when scoring well)
  const roundMean = roundPcts.length ? roundPcts.reduce((a, b) => a + b, 0) / roundPcts.length : 0;
  const avgDev = roundPcts.length ? roundPcts.reduce((a, b) => a + Math.abs(b - roundMean), 0) / roundPcts.length : 0;
  const consistencyPct = Math.max(25, Math.min(100, Math.round(100 - avgDev * 1.4)));

  // Adaptability: average score on the second half / rule-shifted rounds
  const halfIdx = Math.floor(roundPcts.length / 2);
  const lateRounds = roundPcts.slice(halfIdx);
  const adaptabilityPct = lateRounds.length ? Math.round(lateRounds.reduce((a, b) => a + b, 0) / lateRounds.length) : score;

  const rankedAsc = [...assessment.dimensions].sort((a, b) => (dimensionScores[a.key] ?? 0) - (dimensionScores[b.key] ?? 0));
  const rankedDesc = [...rankedAsc].reverse();
  const strongestAreas = rankedDesc.slice(0, 2).map((d) => `${d.label} (${dimensionScores[d.key]}%)`);
  const growthAreas = rankedAsc.slice(0, 2).map((d) => `${d.label} (${dimensionScores[d.key]}%)`);

  const recommendations = rankedAsc.slice(0, 2).map((d) => `${d.label} (${dimensionScores[d.key]}%): ${d.practiceDrill}`);
  if (score >= 85) {
    recommendations.push(`Next step: advance to a Level ${Math.min(5, (assessment.difficultyTier ?? 2) + 1)} simulation or apply ${assessment.title} inside a live multi-role project.`);
  }

  return {
    score,
    level: lvl.label,
    levelNum: lvl.level,
    accuracyPct,
    consistencyPct,
    adaptabilityPct,
    strongestAreas,
    growthAreas,
    dimensionScores,
    recommendations,
    debrief,
  };
}

export async function recordAssessmentAttempt(input: {
  assessmentSlug: string;
  userId: string | null;
  sessionKey: string;
  answers: Record<string, string>;
  durationSeconds?: number;
}): Promise<{
  attempt: AttemptSummary;
  debrief: { scenarioId: string; chosenId: string; rationale: string; maxScore: boolean; roundPct: number }[];
  strongestAreas: string[];
  growthAreas: string[];
  previousScore: number | null;
  delta: number | null;
  certificateEligible: boolean;
} | null> {
  const assessment = await getAssessmentBySlug(input.assessmentSlug);
  if (!assessment) return null;

  const scored = scoreAssessment(assessment, input.answers);
  const id = `att_${randomId(12)}`;
  const now = nowIso();
  const durationSeconds = Math.max(5, Math.min(7200, Math.round(input.durationSeconds ?? 90)));
  const cleanSession = input.sessionKey.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'anon';
  const version = assessment.version ?? 'v2.0';
  const difficulty = assessment.difficultyLabel ?? 'Standard';

  let previousScore: number | null = null;
  try {
    await ensureAssessments();
    const db = await getDb();
    const prev = input.userId
      ? await db.get<{ score: number }>(
          'SELECT score FROM hx_assessment_attempts WHERE assessment_id = ? AND user_id = ? ORDER BY created_at DESC LIMIT 1',
          [assessment.id, input.userId],
        )
      : await db.get<{ score: number }>(
          'SELECT score FROM hx_assessment_attempts WHERE assessment_id = ? AND session_key = ? ORDER BY created_at DESC LIMIT 1',
          [assessment.id, cleanSession],
        );
    previousScore = prev ? Number(prev.score) : null;

    try {
      await db.run(
        `INSERT INTO hx_assessment_attempts (
          id, user_id, session_key, assessment_id, score, level_label,
          answers_json, dimensions_json, recommendations_json, duration_sec, created_at,
          assessment_version, difficulty, accuracy_pct, consistency_pct, adaptability_pct, level_num
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          input.userId,
          cleanSession,
          assessment.id,
          scored.score,
          scored.level,
          JSON.stringify(input.answers),
          JSON.stringify(scored.dimensionScores),
          JSON.stringify(scored.recommendations),
          durationSeconds,
          now,
          version,
          difficulty,
          scored.accuracyPct,
          scored.consistencyPct,
          scored.adaptabilityPct,
          scored.levelNum,
        ],
      );
    } catch {
      // Fallback for databases momentarily on 028 before 029 columns exist
      await db.run(
        `INSERT INTO hx_assessment_attempts (
          id, user_id, session_key, assessment_id, score, level_label,
          answers_json, dimensions_json, recommendations_json, duration_sec, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          input.userId,
          cleanSession,
          assessment.id,
          scored.score,
          scored.level,
          JSON.stringify(input.answers),
          JSON.stringify(scored.dimensionScores),
          JSON.stringify(scored.recommendations),
          durationSeconds,
          now,
        ],
      );
    }
  } catch {
    // Return computed assessment result even if DB persistence is temporarily unavailable.
  }

  return {
    attempt: {
      id,
      assessmentSlug: assessment.slug,
      assessmentVersion: version,
      difficulty,
      score: scored.score,
      level: scored.level,
      levelNum: scored.levelNum,
      accuracyPct: scored.accuracyPct,
      consistencyPct: scored.consistencyPct,
      adaptabilityPct: scored.adaptabilityPct,
      dimensionScores: scored.dimensionScores,
      recommendations: scored.recommendations,
      durationSeconds,
      createdAt: now,
    },
    debrief: scored.debrief,
    strongestAreas: scored.strongestAreas,
    growthAreas: scored.growthAreas,
    previousScore,
    delta: previousScore !== null ? scored.score - previousScore : null,
    certificateEligible: scored.score >= 60,
  };
}

export async function listAssessmentAttempts(input: {
  userId: string | null;
  sessionKey?: string;
  assessmentSlug?: string;
  limit?: number;
}): Promise<AttemptSummary[]> {
  try {
    await ensureAssessments();
    const db = await getDb();
    const limit = Math.max(1, Math.min(60, input.limit ?? 30));
    const cleanSession = (input.sessionKey ?? '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    if (!input.userId && !cleanSession) return [];

    const whereParts: string[] = [];
    const params: unknown[] = [];
    if (input.userId) {
      whereParts.push('t.user_id = ?');
      params.push(input.userId);
    } else {
      whereParts.push('t.session_key = ?');
      params.push(cleanSession);
    }
    if (input.assessmentSlug) {
      whereParts.push('a.slug = ?');
      params.push(input.assessmentSlug);
    }
    params.push(limit);

    type RowShape = {
      id: string;
      slug: string;
      score: number;
      level_label: string;
      dimensions_json: string;
      recommendations_json: string;
      duration_sec: number;
      created_at: string;
      assessment_version?: string;
      difficulty?: string;
      accuracy_pct?: number;
      consistency_pct?: number;
      adaptability_pct?: number;
      level_num?: number;
    };

    let rows: RowShape[];
    try {
      rows = await db.all<RowShape>(
        `SELECT t.id, a.slug, t.score, t.level_label, t.dimensions_json, t.recommendations_json,
                t.duration_sec, t.created_at, t.assessment_version, t.difficulty,
                t.accuracy_pct, t.consistency_pct, t.adaptability_pct, t.level_num
         FROM hx_assessment_attempts t
         JOIN hx_assessments a ON a.id = t.assessment_id
         WHERE ${whereParts.join(' AND ')}
         ORDER BY t.created_at DESC
         LIMIT ?`,
        params,
      );
    } catch {
      rows = await db.all<RowShape>(
        `SELECT t.id, a.slug, t.score, t.level_label, t.dimensions_json, t.recommendations_json,
                t.duration_sec, t.created_at
         FROM hx_assessment_attempts t
         JOIN hx_assessments a ON a.id = t.assessment_id
         WHERE ${whereParts.join(' AND ')}
         ORDER BY t.created_at DESC
         LIMIT ?`,
        params,
      );
    }

    return rows.map((r) => {
      let dim: Record<string, number> = {};
      let recs: string[] = [];
      try {
        dim = JSON.parse(r.dimensions_json);
      } catch {
        dim = {};
      }
      try {
        recs = JSON.parse(r.recommendations_json);
      } catch {
        recs = [];
      }
      const sc = Number(r.score);
      const lvl = levelForScore(sc);
      return {
        id: r.id,
        assessmentSlug: r.slug,
        assessmentVersion: r.assessment_version || 'v2.0',
        difficulty: r.difficulty || 'Standard',
        score: sc,
        level: r.level_label || lvl.label,
        levelNum: Number(r.level_num) || lvl.level,
        accuracyPct: Number(r.accuracy_pct) || sc,
        consistencyPct: Number(r.consistency_pct) || Math.min(100, sc + 5),
        adaptabilityPct: Number(r.adaptability_pct) || sc,
        dimensionScores: dim,
        recommendations: recs,
        durationSeconds: Number(r.duration_sec),
        createdAt: r.created_at,
      };
    });
  } catch {
    return [];
  }
}
