// Expanded Human Capability Taxonomy (entries 600–1124): 525 genuinely distinct, non-duplicate
// human capabilities balanced evenly across all 15 families, plus structured enrichment helpers
// (observable behavioral indicators, AI exposure, assessment methods, development practices,
// and cross-capability relationship links).
import type { Basis, FamilyCode } from './families.ts';

export const EXPANDED_CAPABILITY_DATA = `
@ Expanded: Emotional Intelligence > *
600|Recognizing emotional shifts|E|c|Noticing subtle transitions in mood, energy, or engagement during live interactions before they surface explicitly.
601|Empathy under pressure|E|s|Maintaining genuine perspective-taking and warmth while operating under tight deadlines or high stakes.
602|Understanding unspoken concerns|E|c|Detecting hesitation, fear, or silent objections behind polite agreement in meetings or consultations.
603|Emotional recovery|E|c|Restoring cognitive clarity and composure quickly after criticism, failure, or emotionally draining encounters.
604|Holding space for discomfort|E|p|Staying calm and non-defensive while others process anger, fear, or difficult news without rushing to fix it.
605|Calibrating emotional tone|E|s|Matching vocal warmth, pacing, and gravitas to the emotional weight of the moment.
606|Sensing team burnout early|E|c|Spotting quiet signs of exhaustion, cynicism, or withdrawal before performance collapses.
607|Separating ego from feedback|E|c|Receiving blunt critique about your work without becoming defensive or dismissive.
608|Recognizing grief in transitions|E|s|Acknowledging the sense of loss teams feel during layoffs, reorganizations, or sunsetted projects.
609|Managing emotional contagion|E|p|Preventing panic or cynicism from spreading across a room by grounding your own reactions.
610|Reading silence accurately|E|c|Distinguishing thoughtful reflection from fear, resentment, or disengagement when a group goes quiet.
611|Compassionate boundary setting|E|g|Saying no clearly and firmly while preserving the other person's dignity and trust.
612|Detecting masked overwhelm|E|c|Spotting when a high performer who keeps saying yes is quietly nearing a breaking point.
613|Sensing psychological fatigue|E|c|Recognizing when decision fatigue has degraded a group's capacity to evaluate complex choices.
614|Validating lived feelings without agreeing|E|s|Acknowledging why someone feels strongly even when you must hold a different policy or decision.
615|Staying grounded during hostility|E|p|Remaining composed, attentive, and fair when confronted by an angry client, citizen, or colleague.
616|Recognizing shame dynamics|E|c|Noticing when embarrassment or fear of judgment prevents someone from disclosing a critical mistake.
617|Supporting morale through ambiguity|E|g|Keeping people steady and hopeful when concrete answers are weeks away.
618|Noticing defensive posturing|E|c|Recognizing when rigid arguments mask insecurity, territory fear, or past institutional trauma.
619|Sustaining patience in slow recovery|E|g|Remaining encouraging across lengthy rehabilitation, learning, or organizational turnarounds.
620|Recognizing pride and ownership signals|E|c|Identifying what aspects of work give people genuine craft pride so changes do not crush motivation.
621|Calming high-stakes negotiations|E|p|Lowering emotional temperature when talks stall over ego or perceived disrespect.
622|Sensing unspoken loyalty conflicts|E|c|Recognizing when someone is torn between team solidarity, family obligations, and formal policy.
623|Translating emotion into actionable needs|E|s|Helping frustrated stakeholders articulate the concrete underlying requirement beneath their complaint.
624|Bearing witness to trauma responsibly|E|p|Listening to accounts of harm with steadiness while maintaining appropriate professional self-care.
625|Recognizing joy and momentum|E|c|Spotting genuine enthusiasm in a team and protecting the conditions that create it.
626|Pacing difficult disclosures|E|s|Sharing bad news at a rhythm the listener can absorb without shutting down.
627|Recognizing defensive humor|E|c|Noticing when jokes are being used to deflect serious concern, fear, or unspoken dissent.
628|Attuning to nervous newcomers|E|s|Spotting subtle disorientation in newly hired or newly admitted people and welcoming them smoothly.
629|Balancing warmth with candor|E|g|Delivering tough truth clearly while leaving no doubt that you care about the person's success.
630|Managing anticipatory anxiety|E|c|Helping individuals and teams stay effective before launches, surgeries, audits, or public hearings.
631|Recognizing emotional exhaustion in caregivers|E|c|Spotting compassion fatigue in clinicians, teachers, or support staff before it harms service quality.
632|Creating emotional closure after incidents|E|g|Leading honest debriefs that let teams process fear or regret and move forward cleanly.
633|Sensing hidden resistance to change|E|c|Detecting quiet reluctance beneath surface compliance during major transformations.
634|Practicing self-compassion after error|E|c|Owning mistakes honestly without spiraling into paralysis or self-sabotage.

@ Expanded: Trust and Relationships > *
635|Building interpersonal trust|T|g|Establishing mutual dependability through transparent intent, follow-through, and consistent fairness.
636|Recognizing manipulation|T|c|Spotting coercive framing, flattery, guilt tactics, or hidden agendas before they distort decisions.
637|Establishing psychological safety|T|g|Making candor, questions, and early bad-news reporting genuinely safe rather than merely preached.
638|Earning trust across power divides|T|g|Building credible rapport between frontline workers, executives, regulators, or vulnerable populations.
639|Keeping quiet confidences under pressure|T|r|Refusing to leak sensitive personal or commercial disclosures even when gossip or leverage tempts you.
640|Rebuilding credibility after a public miss|T|r|Restoring partner confidence through radical transparency, concrete restitution, and reliable delivery.
641|Recognizing trustworthy collaborators|T|c|Distinguishing people who deliver reliably under pressure from those who merely perform well in interviews.
642|Managing vendor trust without capture|T|r|Maintaining constructive supplier relationships while staying independent enough to challenge pricing or quality.
643|Protecting partner reputation in public|T|g|Resolving disagreements privately instead of embarrassing collaborators in front of third parties.
644|Navigating founder and executive dynamics|T|g|Working candidly with strong-willed leaders while preserving independence and alignment.
645|Sustaining remote relationship warmth|T|g|Keeping genuine personal connection alive across time zones without relying on hallway proximity.
646|Recognizing when trust has fractured|T|c|Spotting the earliest behavioral signs that a client or teammate has stopped believing your commitments.
647|Honoring informal commitments|T|r|Treating verbal promises and small favors with the same seriousness as written contracts.
648|Bridging rival departments|T|g|Earning credibility on both sides of an internal divide such as engineering and sales or policy and operations.
649|Onboarding clients into real partnership|T|g|Setting honest expectations early so a client relationship starts on mutual candor rather than sales hype.
650|Managing former-colleague networks ethically|T|g|Maintaining lifelong professional relationships without creating conflicts of interest or favoritism.
651|Holding difficult accountability with respect|T|g|Addressing underperformance directly while preserving the relationship and the person's self-respect.
652|Recognizing sincere apology versus spin|T|c|Distinguishing genuine ownership from crafted PR language when deciding whether to renew trust.
653|Nurturing low-ego collaboration|T|g|Sharing credit generously so partners feel safe contributing rough ideas early.
654|Stewarding multi-generational family or institutional ties|T|g|Preserving continuity and goodwill across leadership handovers and long relationship arcs.
655|Disclosing conflicts of interest proactively|T|r|Naming potential biases before anyone asks, strengthening trust through visible integrity.
656|Setting clear relational norms|T|g|Agreeing explicitly on how a team will disagree, escalate, and make decisions together.
657|Recognizing performative agreement|T|c|Noticing when stakeholders nod in a meeting while planning to undermine the decision afterward.
658|Building cross-organizational alliances|T|g|Uniting competitors, nonprofits, or agencies around shared standards or public goals.
659|Maintaining warmth during contract disputes|T|g|Separating commercial disagreement from personal hostility so long-term partnerships survive hard talks.
660|Earning trust with skeptical technical teams|T|r|Demonstrating rigor, humility, and follow-through with experts who distrust hand-waving.
661|Protecting whistleblowers and truth-tellers|T|r|Standing visibly behind people who raise uncomfortable compliance or safety issues.
662|Handing over key relationships gracefully|T|g|Transferring client or community trust to a successor without letting goodwill evaporate.
663|Calibrating vulnerability appropriately|T|g|Sharing honest uncertainty to invite candor without offloading leadership anxiety onto the team.
664|Recognizing relational debt|T|c|Noticing when repeated last-minute asks have drained goodwill and proactively repairing balance.
665|Building patient and family trust|T|g|Earning confidence in clinical or care settings where fear and information asymmetry run high.
666|Fostering peer-to-peer mutual reliance|T|g|Designing team rituals that build trust directly between teammates rather than routing everything through one boss.
667|Checking assumptions before blaming|T|g|Clarifying intent and context directly before concluding a partner acted in bad faith.
668|Sustaining integrity in commission-driven work|T|r|Recommending what truly serves the buyer even when a higher-margin option would pay you more.
669|Maintaining dignity in terminations or offboarding|T|g|Ending working relationships fairly, transparently, and humanely.

@ Expanded: Judgment and Ethics > *
670|Handling conflicting values|J|r|Weighing genuine moral tensions—such as privacy versus safety or speed versus fairness—without pretending one side does not matter.
671|Recognizing moral ambiguity|J|c|Identifying gray areas where existing rules, policies, or precedent do not yield an obvious right answer.
672|Detecting perverse incentives|J|a|Spotting metrics or compensation rules that will predictably push people toward harmful gaming behaviors.
673|Weighing short-term gain against long-term harm|J|r|Resisting quarterly shortcuts that create compounding technical, ecological, or reputational damage.
674|Evaluating algorithmic fairness in context|J|r|Judging whether an automated scoring or routing system produces unjust outcomes for real communities.
675|Applying proportionality in enforcement|J|r|Matching penalties, audits, or interventions to actual risk rather than rigid zero-tolerance reflexes.
676|Recognizing ethical drift early|J|c|Noticing when small rationalizations are normalizing practices the team would once have rejected.
677|Distinguishing reversible from irreversible choices|J|a|Calibrating decision speed and rigor based on whether an action can be undone safely.
678|Evaluating consent quality|J|r|Judging whether agreement was genuinely informed and uncoerced rather than buried in fine print.
679|Balancing transparency with privacy|J|r|Deciding what must be disclosed for public accountability without exposing vulnerable individuals.
680|Spotting sunk-cost traps|J|a|Recognizing when continuing a failing project destroys more value than stopping cleanly.
681|Judging data sufficiency for action|J|a|Knowing when you have enough evidence to decide versus when acting would be reckless guesswork.
682|Evaluating dual-use risks|J|r|Assessing how a benign product, dataset, or capability could be misused by bad actors.
683|Holding nuanced trade-offs without false binaries|J|a|Synthesizing third options when debate polarizes into two flawed extremes.
684|Questioning authoritative bias|J|r|Challenging flawed conclusions even when they come from senior executives, prestigious journals, or confident AI models.
685|Assessing distributive justice|J|r|Examining who bears the costs and who captures the benefits of a policy, pricing model, or infrastructure project.
686|Recognizing conflicts between law and ethics|J|r|Identifying actions that are technically legal yet still harmful to customers, workers, or society.
687|Calibrating risk appetite responsibly|J|r|Matching experimentation boldness to the real blast radius if an experiment fails.
688|Judging when precedent no longer applies|J|c|Recognizing structural shifts that make historical benchmarks dangerously misleading.
689|Evaluating third-party ethical supply chains|J|r|Scrutinizing labor, environmental, and data-sourcing standards hidden inside vendor offerings.
690|Refusing deceptive design patterns|J|r|Rejecting dark patterns, hidden fees, or manipulative nudges even when they lift short-term conversion.
691|Assessing intergenerational impacts|J|r|Factoring long-horizon climate, debt, or institutional consequences into present-day choices.
692|Weighing individual exceptions against system fairness|J|c|Deciding when mercy or flexibility is right without creating arbitrary favoritism.
693|Diagnosing moral hazard|J|a|Spotting arrangements where decision-makers capture upside while offloading downside onto others.
694|Judging credibility of competing expert opinions|J|a|Weighing conflicting specialist recommendations by examining assumptions, incentives, and track records.
695|Evaluating research ethics and participant welfare|J|l|Protecting human subjects from undue stress, deception, or unconsented data exposure.
696|Recognizing groupthink in high-conviction rooms|J|c|Noticing premature consensus and intentionally surfacing overlooked counterarguments.
697|Deciding when to pause a launch for safety|J|r|Calling a halt before release when unresolved safety or reliability concerns outweigh commercial pressure.
698|Separating signal from narrative charisma|J|a|Evaluating ideas on evidence and logic rather than the polish or charisma of the presenter.
699|Assessing proportionality of surveillance|J|r|Judging whether monitoring tools respect worker and user dignity rather than crossing into invasive control.
700|Navigating cross-jurisdictional ethical standards|J|c|Reconciling differing cultural and legal norms across international operations without racing to the bottom.
701|Recognizing subtle bias in problem framing|J|c|Spotting how the very wording of a brief excludes certain users, voices, or solutions.
702|Applying precautionary judgment under deep uncertainty|J|r|Building margins of safety when tail risks are severe and poorly quantified.
703|Evaluating restorative versus punitive remedies|J|r|Choosing responses to misconduct that actually repair harm and prevent recurrence.
704|Maintaining intellectual honesty under commercial pressure|J|r|Reporting inconvenient truths accurately even when clients or sponsors hoped for a different answer.

@ Expanded: Accountability and Responsibility > *
705|Defining crisp ownership boundaries|A|r|Making sure every critical deliverable and risk has one clearly named owner so nothing falls between teams.
706|Owning cross-functional handoffs|A|r|Staying responsible for a work item until the next team has verified receipt and context, not merely tossing it over a wall.
707|Closing the loop on commitments|A|r|Following up explicitly on every promise, action item, and open risk until resolved or deliberately closed.
708|Writing candid post-incident accountabilities|A|r|Documenting what failed, why controls missed it, and concrete preventive commitments without blame-shifting.
709|Stewarding fiduciary budgets honestly|A|l|Treating client, donor, or public funds with rigorous transparency and cost discipline.
710|Auditing delegated AI workflows|A|r|Reviewing automated agents and scripts regularly to ensure their outputs remain compliant and accurate.
711|Enforcing safety stop-work authority|A|l|Empowering and exercising the right to halt unsafe operations without retaliation.
712|Maintaining verifiable chains of custody|A|l|Preserving unbroken documentation for regulated samples, legal records, financial ledgers, or training data.
713|Answering to external regulators directly|A|l|Representing an organization's compliance posture truthfully before inspectors, boards, or parliamentary bodies.
714|Honoring service-level commitments|A|r|Tracking reliability promises rigorously and initiating proactive remedies whenever thresholds slip.
715|Documenting decision rationale for future teams|A|r|Recording why key architectural, clinical, or policy choices were made so successors understand trade-offs.
716|Accepting accountability for vendor failures|A|r|Owning the end customer experience even when an upstream subcontractor or API caused the outage.
717|Managing regulatory remediation timelines|A|l|Driving corrective action plans to verified completion after audit findings.
718|Holding senior peers to shared standards|A|r|Addressing rule breaches by high-status individuals with the same rigor applied to junior staff.
719|Owning data stewardship and retention|A|l|Ensuring sensitive records are protected, minimized, and deleted on schedule.
720|Declining scope you cannot deliver safely|A|r|Refusing unrealistic deadlines or under-resourced briefs rather than silently shipping defective work.
721|Validating compliance before market entry|A|l|Confirming licensing, labeling, accessibility, and statutory obligations before launching into new regions.
722|Tracking long-tail post-release defects|A|r|Monitoring real-world outcomes months after delivery instead of abandoning work at handoff.
723|Owning budget variance transparently|A|r|Flagging cost overruns early with clear options rather than hiding surprises until invoices arrive.
724|Maintaining professional licensure and continuing competence|A|l|Keeping credentials, safety drills, and domain standards genuinely current.
725|Guaranteeing accessibility compliance in practice|A|r|Verifying real usability for people with disabilities rather than relying on automated checklists alone.
726|Owning environmental and waste stewardship|A|l|Ensuring physical operations meet disposal, emissions, and sustainability obligations.
727|Delivering honest progress reports under scrutiny|A|r|Communicating red and amber project statuses accurately instead of turning dashboards artificially green.
728|Signing off on clinical or engineering readiness|A|l|Applying personal professional seal only after independent verification of safety criteria.
729|Protecting intellectual property and attribution|A|l|Respecting licensing terms, creator credits, and proprietary boundaries rigorously.
730|Enforcing fair contract execution|A|r|Delivering every promised milestone and honoring agreed payment or scope terms cleanly.
731|Owning third-party audit readiness|A|r|Keeping operational evidence organized so independent reviewers can verify controls cleanly.
732|Managing recall and corrective notices|A|l|Notifying affected users promptly and executing remediation cleanly when defects emerge.
733|Accountable mentoring of apprentices|A|r|Supervising trainees closely enough that mistakes become learning moments rather than public harm.
734|Owning security patch discipline|A|r|Prioritizing vulnerability remediation promptly rather than deferring critical fixes indefinitely.
735|Upholding journalistic or scientific retraction ethics|A|r|Issuing prominent corrections swiftly whenever published facts or analyses prove wrong.
736|Stewarding organizational governance charters|A|l|Ensuring board resolutions, bylaws, and quorum obligations are followed faithfully.
737|Owning customer restitution cleanly|A|r|Making harmed customers whole promptly without forcing them through bureaucratic friction.
738|Verifying human accountability in automated pipelines|A|l|Mapping an explicit named human reviewer to every high-impact automated decision gate.
739|Standing firm against unethical client directives|A|r|Declining requests to falsify metrics, hide defects, or bypass legal safeguards.

@ Expanded: Human Communication > *
740|Nonverbal communication|C|p|Using posture, eye contact, spacing, and gesture intentionally while reading the same cues from others.
741|Explaining complex concepts simply|C|a|Translating technical, legal, or scientific mechanisms into plain language without distorting accuracy.
742|Persuasive communication|C|g|Structuring evidence, stakes, and narrative so skeptical audiences genuinely reconsider their position.
743|Cross-cultural communication|C|c|Adapting directness, hierarchy norms, idioms, and pacing across diverse cultural backgrounds.
744|Facilitating high-stakes workshops|C|p|Guiding diverse stakeholders through structured dialogue to concrete decisions without losing the room.
745|Framing executive briefings concisely|C|a|Distilling sprawling investigations into clear options, trade-offs, and recommendations in minutes.
746|Asking catalytic questions|C|c|Posing sharp, open questions that uncover blind spots and unlock stuck conversations.
747|Listening for structural root causes|C|c|Hearing beyond surface symptoms in interviews to identify systemic workflow or organizational gaps.
748|Delivering constructive critique cleanly|C|g|Giving specific, behavior-focused feedback that improves work without demoralizing the creator.
749|De-jargoning cross-disciplinary work|C|a|Creating shared vocabulary between engineers, clinicians, designers, lawyers, and operators.
750|Storytelling with empirical rigor|C|a|Weaving verified data and human case studies into compelling narratives without cherry-picking.
751|Running inclusive hybrid meetings|C|g|Ensuring remote and quieter participants have equal voice alongside louder in-room speakers.
752|Moderating polarized public forums|C|p|Enforcing civil norms and giving minority views fair airtime during heated community debates.
753|Writing crystal-clear project briefs|C|a|Specifying goals, constraints, non-goals, and acceptance criteria so teams avoid costly misinterpretation.
754|Reading audience comprehension live|C|p|Noticing glazed eyes or subtle confusion during a talk and adjusting examples on the fly.
755|Negotiating scope without burning bridges|C|g|Pushing back on unrealistic requests while collaboratively finding a viable path forward.
756|Communicating uncertainty honestly|C|r|Conveying confidence intervals, unknowns, and contingencies clearly without creating paralysis.
757|Summarizing multi-party agreements accurately|C|a|Capturing nuanced verbal compromises in crisp written recaps that every side recognizes as fair.
758|Conducting empathetic user interviews|C|s|Asking non-leading questions that elicit authentic stories instead of polite hypothetical answers.
759|Managing press and crisis Q&A|C|r|Answering tough live questioning accurately, calmly, and transparently under public scrutiny.
760|Translating customer pain for product teams|C|c|Conveying real user frustration with enough vivid context that builders care deeply about fixing it.
761|Aligning asynchronous distributed teams|C|a|Writing structured updates and decision memos that prevent endless meetings across time zones.
762|Holding silence in negotiation|C|p|Letting key offers or questions breathe instead of rushing to fill awkward pauses with concessions.
763|Adapting communication for neurodiverse audiences|C|c|Offering clear structure, explicit expectations, and multi-modal clarity so every mind can participate fully.
764|Presenting bad news to boards or investors|C|r|Delivering sobering misses early, paired with honest diagnosis and a credible recovery plan.
765|Mediating tone in written disputes|C|c|Stepping into escalating email or chat threads and reframing them into calm, constructive dialogue.
766|Pitching unproven ideas clearly|C|g|Making an unfamiliar vision concrete enough that cautious decision-makers understand its mechanics and upside.
767|Conducting sensitive investigative interviews|C|p|Building enough rapport and neutrality that witnesses recount uncomfortable facts accurately.
768|Teaching through analogy and demonstration|C|a|Using vivid real-world comparisons and live walkthroughs to make abstract principles click.
769|Setting communicative clarity in emergencies|C|p|Issuing short, unambiguous, closed-loop instructions when noise, fear, and time pressure peak.
770|Drawing out quiet domain experts|C|g|Creating space for modest specialists to share vital warnings before decisions lock in.
771|Reframing adversarial framing into shared goals|C|g|Shifting zero-sum debates toward joint problem-solving around mutual interests.
772|Giving clear creative direction|C|c|Articulating aesthetic intent, audience feeling, and guardrails without micromanaging execution.
773|Navigating diplomatic protocol|C|c|Using formal register, sequencing, and face-saving phrasing in intergovernmental or institutional talks.
774|Confirming shared understanding before execution|C|a|Testing alignment through teach-back and concrete examples before teams invest weeks of effort.

@ Expanded: Leadership and Coordination > *
775|Delegation with clarity|L|g|Handing over real ownership along with context, decision rights, and check-in rhythms rather than dumping tasks.
776|Coordination under uncertainty|L|a|Synchronizing interdependent specialists when requirements, timelines, or external facts shift daily.
777|Conflict mediation|L|g|Guiding clashing teammates or departments toward durable working agreements rather than forced truces.
778|Decision ownership|L|r|Making timely calls when consensus stalls and taking visible responsibility for the consequences.
779|Motivating others through purpose|L|g|Connecting day-to-day execution to meaningful human outcomes that sustain intrinsic commitment.
780|Orchestrating multi-disciplinary teams|L|g|Aligning designers, engineers, researchers, and domain experts around one coherent deliverable.
781|Sequencing complex project dependencies|L|a|Ordering parallel and sequential workstreams so bottlenecks clear before critical milestones.
782|Protecting team focus from noise|L|r|Filtering shifting executive whims and ad-hoc requests so builders can finish high-value work.
783|Stepping back to let others lead|L|g|Recognizing when a teammate has stronger context and visibly transferring leadership of the moment.
784|Building resilient team rituals|L|g|Establishing lightweight cadences for planning, review, and reflection that keep momentum high.
785|Navigating organizational politics ethically|L|c|Securing resources and alignment across competing agendas without resorting to manipulation.
786|Scaling culture across growth stages|L|g|Preserving core craft and trust norms as teams expand from five people to hundreds.
787|Leading through restructuring honestly|L|r|Guiding teams through painful transitions with candor, fairness, and practical support.
788|Spotting complementary talent combinations|L|a|Assembling teams whose capabilities cover each other's blind spots instead of hiring clones.
789|Unblocking stalled cross-team decisions|L|g|Bringing the right decision-makers together with clear options to break bureaucratic gridlock.
790|Calibrating autonomy to readiness|L|g|Adjusting guidance dynamically based on each teammate's familiarity with the task.
791|Holding high craft standards humanely|L|r|Pushing for exceptional quality while treating mistakes as solvable problems rather than character flaws.
792|Leading volunteer and mission-driven groups|L|g|Sustaining coordination and reliability when formal authority and pay incentives are absent.
793|Managing executive stakeholder alignment|L|g|Keeping sponsors informed, invested, and aligned on trade-offs throughout long initiatives.
794|Coordinating global follow-the-sun operations|L|a|Designing clean shift handoffs across continents so quality never drops between time zones.
795|Recognizing and dismantling bottlenecks|L|a|Identifying where approval queues or overloaded specialists slow an entire delivery pipeline.
796|Leading emergency command rooms|L|p|Maintaining clear roles, calm pacing, and decisive prioritization during active crises.
797|Cultivating successor readiness|L|g|Deliberately stretching future leaders with real responsibility so organizations never depend on one hero.
798|Balancing exploration and execution|L|a|Allocating team capacity sensibly between shipping proven commitments and testing bold bets.
799|Re-energizing fatigued projects|L|g|Resetting scope, celebrating real milestones, and clearing morale drains mid-journey.
800|Facilitating honest retrospectives|L|g|Turning finished work into concrete process improvements without descending into blame.
801|Managing upward with constructive candor|L|r|Telling senior leaders when strategies conflict with frontline reality and proposing workable fixes.
802|Integrating acquired or merged teams|L|g|Blending distinct tools, rituals, and identities respectfully after mergers or partnerships.
803|Setting clear non-goals|L|a|Explicitly naming what a team will not pursue so energy stays concentrated on what matters.
804|Coordinating public-private coalitions|L|g|Aligning government agencies, industry partners, and community groups with divergent timelines.
805|Leading distributed field crews|L|p|Maintaining safety, logistics, and morale across technicians or responders deployed at remote sites.
806|Recognizing when to pivot team structure|L|a|Reorganizing roles cleanly when a project moves from discovery into production scale.
807|Resolving resource contention fairly|L|r|Allocating shared specialists, lab time, or budget transparently based on clear strategic criteria.
808|Modeling calm accountability|L|p|Setting the behavioral standard for owning errors, listening openly, and honoring commitments.
809|Driving consensus on architectural standards|L|g|Uniting opinionated senior specialists around shared technical or clinical conventions.

@ Expanded: Contextual Intelligence > *
810|Reading unfamiliar environments|X|c|Quickly absorbing local norms, power flows, and unspoken constraints upon entering a new organization or region.
811|Cultural interpretation|X|c|Understanding how history, symbols, religion, and local etiquette shape how proposals or products are received.
812|Understanding situational constraints|X|c|Factoring real budget, regulatory, physical, and staffing limits into plans rather than designing for ideal worlds.
813|Connecting weak signals|X|a|Synthesizing faint market, frontline, or behavioral clues into an early picture of emerging shifts.
814|Mapping informal power networks|X|c|Recognizing who genuinely shapes trust and adoption beyond the formal org chart.
815|Spotting domain edge cases|X|c|Knowing the rare operational exceptions that break textbook workflows in healthcare, logistics, or finance.
816|Interpreting institutional history|X|c|Understanding past failed initiatives so new efforts avoid triggering scar tissue or repeating old mistakes.
817|Adapting global products to local realities|X|c|Tailoring pricing, payment rails, language, and UX to regional infrastructure and cultural expectations.
818|Reading regulatory climate shifts|X|c|Anticipating how enforcement priorities and public sentiment are evolving before statutes formally change.
819|Recognizing tacit workflow workarounds|X|c|Noticing the spreadsheets, sticky notes, and side channels workers invent when official software fails them.
820|Contextualizing raw metrics|X|a|Understanding seasonality, policy changes, or data-collection quirks that explain sudden spikes or drops.
821|Timing strategic interventions|X|c|Judging when an organization or market is actually ready to adopt a change versus too early or late.
822|Reading room dynamics rapidly|X|p|Noticing subtle alliances, tensions, and decision-makers within minutes of joining a meeting.
823|Understanding socioeconomic realities|X|c|Designing services and policies grounded in how households actually budget, commute, and access technology.
824|Recognizing industry-specific risk tolerances|X|c|Calibrating rigor appropriately between consumer experimentation, aviation safety, and clinical care.
825|Translating frontline reality to strategy|X|c|Bringing concrete customer, warehouse, or clinic observations into executive planning rooms.
826|Spotting mismatch between policy and practice|X|c|Noticing where written SOPs diverge sharply from what workers actually do to keep operations running.
827|Interpreting competitive moves in context|X|a|Distinguishing desperate defensive maneuvers from genuine long-term strategic bets by rivals.
828|Recognizing seasonal and cyclical rhythms|X|c|Aligning launches, staffing, and research around real customer and industry calendar pressures.
829|Understanding physical site constraints|X|p|Accounting for lighting, noise, connectivity, weather, and ergonomics when deploying tools into real spaces.
830|Navigating multi-generational workplace norms|X|c|Bridging differing communication and career expectations across age cohorts smoothly.
831|Identifying hidden adoption blockers|X|c|Spotting licensing, procurement, union, or workflow frictions that stall otherwise great products.
832|Interpreting community trust landscapes|X|c|Understanding local history with institutions before launching civic, health, or environmental programs.
833|Recognizing when standard benchmarks mislead|X|a|Seeing when industry averages hide structural differences in business model or customer segment.
834|Reading stakeholder urgency accurately|X|c|Distinguishing manufactured panic from genuinely time-critical business or safety windows.
835|Understanding ecological and geographic context|X|c|Factoring terrain, climate, water, and local biodiversity into engineering and planning decisions.
836|Synthesizing qualitative field observations|X|c|Turning messy interviews, site visits, and diaries into sharp situational insight.
837|Spotting shadow IT and informal tooling|X|c|Discovering what tools teams actually rely on daily so migrations do not break real productivity.
838|Recognizing cultural taboos and sensitivities|X|c|Avoiding inadvertent offense in branding, research, diplomacy, or international service delivery.
839|Understanding legacy system entanglement|X|c|Appreciating why old infrastructure persists and what downstream processes quietly depend on it.
840|Reading market readiness for novel categories|X|c|Judging whether buyers understand a new problem enough to pay for a solution today.
841|Interpreting nonverbal environmental cues|X|p|Noticing cleanliness, signage, crowd flow, and maintenance signals that reveal operational health on site.
842|Connecting macroeconomic shifts to local impact|X|a|Translating interest rates, trade shifts, or demographic trends into concrete operational plans.
843|Understanding subcultural language and norms|X|c|Engaging authentically with niche professional, gaming, scientific, or artistic communities.
844|Mapping stakeholder incentive structures|X|c|Understanding how each participant is measured, rewarded, and penalized so proposals align with reality.

@ Expanded: Creativity and Original Thinking > *
845|Analogical reasoning|R|a|Transferring structural insights from one discipline—such as biology, music, or aviation—to solve tough problems in another.
846|Divergent thinking|R|a|Generating genuinely distinct solution paths rather than minor cosmetic variations of the first idea.
847|Unconventional problem solving|R|a|Breaking out of inherited constraints to invent simpler, cheaper, or more elegant approaches.
848|Visual and spatial synthesis|R|c|Translating abstract systems, relationships, or narratives into clear diagrams, spaces, or visual metaphors.
849|Editing by subtraction|R|c|Strengthening a product, draft, or strategy by courageously cutting everything that dilutes its essence.
850|Inventing original product categories|R|c|Conceiving offerings that satisfy latent human desires customers could not yet articulate.
851|First-principles deconstruction|R|a|Stripping a challenge down to fundamental physical, economic, or human truths before rebuilding from scratch.
852|Curating distinctive aesthetic coherence|R|c|Uniting typography, rhythm, materiality, and tone into an unmistakable creative signature.
853|Prototyping rough concepts rapidly|R|a|Turning abstract hunches into tangible sketches, role-plays, or mockups people can react to immediately.
854|Combining constraint with playfulness|R|c|Using tight budgets, time limits, or material boundaries as fuel for inventive breakthroughs.
855|Generating counter-intuitive hypotheses|R|a|Proposing testable explanations that challenge consensus assumptions in science, design, or markets.
856|Crafting memorable conceptual metaphors|R|c|Creating vivid mental models that make complex tools or strategies instantly intuitive.
857|Synthesizing cross-medium experiences|R|c|Blending physical space, sound, software, and human hospitality into cohesive journeys.
858|Recognizing raw creative promise early|R|c|Spotting the spark inside an unpolished draft or eccentric prototype before others dismiss it.
859|Reimagining legacy rituals and formats|R|c|Transforming stale institutional events, reports, or classrooms into engaging modern experiences.
860|Developing contrarian strategic positioning|R|a|Carving out defensible market whitespace where incumbents cannot easily follow.
861|Improvising narrative arcs live|R|p|Adapting performances, lessons, or workshops spontaneously in response to audience energy.
862|Designing delight in mundane interactions|R|c|Elevating everyday touchpoints—confirmations, signage, onboarding—into moments of human craft.
863|Cross-pollinating research and artistry|R|c|Bringing rigorous empirical insight into creative expression and artistic sensitivity into research.
864|Challenging brief premises constructively|R|a|Showing clients when the real opportunity lies slightly outside the problem they initially wrote down.
865|Inventing novel experimental protocols|R|a|Designing clever low-cost ways to test hard-to-measure behaviors or physical hypotheses.
866|Harmonizing utility and beauty|R|c|Creating tools, buildings, and interfaces that work effortlessly while rewarding daily attention.
867|Translating cultural zeitgeist without cliché|R|c|Capturing emerging sensibilities authentically rather than chasing exhausted trends.
868|Facilitating generative ideation without chaos|R|g|Structuring brainstorming so quiet thinkers contribute bold concepts and ideas converge cleanly.
869|Creating original sonic or tactile worlds|R|c|Designing soundscapes, materials, and haptics that shape emotion subconsciously.
870|Turning failure artifacts into breakthroughs|R|a|Examining unexpected accidents or discarded prototypes for accidental discoveries.
871|Designing participatory co-creation formats|R|g|Inviting users or communities to shape original solutions directly rather than treating them as passive subjects.
872|Crafting sharp editorial point of view|R|c|Taking a clear, reasoned stance in publishing or curation instead of blandly summarizing everything.
873|Visualizing invisible data patterns|R|a|Inventing intuitive visual representations that make multi-dimensional dynamics clear at a glance.
874|Re-contextualizing archival craft|R|c|Drawing thoughtfully from historical techniques and traditions to inspire contemporary innovation.
875|Sustaining creative stamina through iteration|R|c|Pushing past the obvious first ten drafts to reach genuinely original solutions.
876|Designing humane rituals for technology|R|c|Shaping how people start, pause, and conclude digital interactions with dignity and calm.
877|Balancing novelty with familiarity|R|c|Introducing fresh ideas with enough recognizable anchors that audiences embrace rather than reject them.
878|Generating scenario fictions for foresight|R|a|Writing vivid, plausible future vignettes that help teams stress-test strategies today.
879|Recognizing aesthetic fatigue and oversaturation|R|c|Knowing when a visual style or trope has lost impact and charting a fresh direction.

@ Expanded: Investigation and Verification > *
880|Source verification|V|a|Tracing claims back to primary records, original authors, and corroborating independent witnesses.
881|Evaluating evidence strength|V|a|Distinguishing causal proof, correlation, anecdote, and speculation before acting on findings.
882|Identifying misinformation and synthetic media|V|a|Spotting manipulated imagery, fabricated citations, coordinated astroturfing, and subtle AI hallucinations.
883|Triangulating conflicting testimonies|V|c|Comparing partial or biased accounts across multiple observers to reconstruct what actually happened.
884|Auditing statistical and metric validity|V|a|Checking sample bias, denominator shifts, p-hacking, and cherry-picked timeframes behind persuasive charts.
885|Forensic document inspection|V|a|Examining metadata, revision histories, contract redlines, and ledger anomalies for hidden tampering.
886|Designing falsifiable tests|V|a|Structuring checks explicitly intended to disprove a favorite hypothesis rather than confirm it.
887|Verifying ground-truth field conditions|V|p|Inspecting physical sites, inventory, or prototypes in person rather than trusting remote reports alone.
888|Tracing complex beneficial ownership|V|a|Uncovering shell structures, related-party transactions, and hidden supply-chain links.
889|Detecting silent software and data drift|V|a|Spotting gradual degradation in model accuracy, pipeline schemas, or sensor calibration before failures erupt.
890|Cross-examining vendor benchmarks|V|a|Testing claims under realistic workloads instead of accepting curated marketing demos.
891|Evaluating qualitative research rigor|V|a|Checking whether interview protocols, coding, and sampling truly support stated insights.
892|Spotting missing evidence and negative space|V|c|Noticing what logs, disclosures, or records are conspicuously absent from a dossier.
893|Conducting reproducible technical audits|V|a|Documenting steps, environments, and artifacts so independent reviewers reach the same verification result.
894|Verifying clinical or safety provenance|V|l|Confirming lot numbers, calibration certificates, and cold-chain logs before approving critical use.
895|Detecting subtle plagiarism and unattributed synthesis|V|a|Identifying lifted structure, fabricated quotes, or uncredited derivative work.
896|Investigating root causes beyond human error|V|a|Looking past individual mistakes to uncover design flaws, training gaps, and systemic incentives.
897|Testing edge-case failure modes adversarially|V|a|Probing workflows, contracts, and AI prompts with unexpected inputs to expose hidden vulnerabilities.
898|Verifying identity out-of-band|V|p|Using independent human channels to confirm high-value payment changes or emergency requests.
899|Validating survey and psychometric reliability|V|a|Checking whether measurement instruments actually measure the intended capability consistently.
900|Auditing financial reconciliation trails|V|a|Following transactions from invoice to bank settlement to catch leakage, duplicates, or fraud.
901|Inspecting environmental and lab compliance|V|p|Sampling air, water, materials, or cleanrooms independently against statutory thresholds.
902|Checking legal citations and regulatory currency|V|a|Confirming statutes, case law, and standards cited in briefs actually exist and remain in force.
903|Detecting social-engineering lures|V|c|Recognizing subtle urgency, pretexting, and spoofed context in emails, calls, or chat messages.
904|Validating accessibility with assistive technologies|V|p|Testing interfaces hands-on with screen readers, keyboard navigation, and real users.
905|Evaluating reproducibility of scientific claims|V|a|Checking methodology, raw datasets, and statistical power before relying on published studies.
906|Verifying open-source dependency provenance|V|a|Inspecting maintainer reputation, commit histories, and license chains before adopting libraries.
907|Interviewing domain witnesses neutrally|V|p|Asking non-suggestive verification questions that preserve memory accuracy.
908|Distinguishing measurement error from real change|V|a|Confirming instrumentation worked properly before declaring a breakthrough or crisis.
909|Confirming translation fidelity and nuance|V|c|Checking that localized legal, medical, or cultural content preserves exact meaning and tone.
910|Auditing AI training data lineage|V|a|Tracing dataset consent, copyright, bias, and contamination across model pipelines.
911|Stress-testing financial models|V|a|Testing spreadsheet and forecast assumptions against recession, churn, or supply-shock scenarios.
912|Verifying physical asset condition before acquisition|V|p|Conducting hands-on mechanical, structural, or geological inspections during due diligence.
913|Spotting logical fallacies in persuasive briefs|V|a|Identifying circular reasoning, false equivalences, and unstated leaps in executive decks.
914|Maintaining evidentiary skepticism without cynicism|V|c|Questioning claims rigorously while staying genuinely open to updating your view when strong proof arrives.

@ Expanded: Physical Intervention and Dexterity > *
915|Precision fine-motor fabrication|P|p|Executing delicate soldering, suturing, watchmaking, or micro-assembly by hand with steady tactile control.
916|Tactile fault diagnosis|P|p|Detecting worn bearings, loose fasteners, abnormal vibration, or thermal hotspots through touch and sound.
917|Safe patient transfer and mobility support|P|p|Assisting injured, elderly, or disabled people physically with balance, leverage, and dignity.
918|Working safely in confined or elevated spaces|P|p|Maintaining situational control, harness discipline, and calm execution in shafts, roofs, or rigging.
919|Hands-on emergency stabilization|P|p|Applying tourniquets, airway support, shutoff valves, or physical containment during urgent incidents.
920|Custom carpentry and irregular-site fitting|P|p|Adapting materials accurately to warped walls, historic masonry, and uneven terrain on site.
921|Live culinary heat and texture mastery|P|p|Adjusting seasoning, flame, and timing continuously by smell, sight, and feel in fast kitchens.
922|Skilled agricultural and botanical care|P|p|Pruning, grafting, soil assessment, and livestock handling attuned to living seasonal variation.
923|Precision laboratory pipetting and specimen handling|P|p|Maintaining sterile technique and delicate sample integrity across sensitive wet-lab procedures.
924|Manual rigging and heavy-load balancing|P|p|Securing irregular loads safely with proper center-of-gravity judgment and clear hand signals.
925|Acoustic instrument tuning and luthier craft|P|p|Shaping wood, tension, and resonance through trained hands and ears.
926|Physical textile cutting and garment tailoring|P|p|Draping, pinning, and fitting fabrics dynamically onto unique human proportions.
927|Field electrical and plumbing troubleshooting|P|p|Tracing unlabeled legacy wiring or concealed leaks inside unpredictable existing buildings.
928|Search and rescue physical navigation|P|p|Moving decisively through debris, swift water, or backcountry terrain to locate and extract people.
929|Therapeutic manual rehabilitation|P|p|Applying calibrated physical pressure, joint mobilization, and posture coaching responsively to tissue feedback.
930|Restoring fragile heritage artifacts|P|p|Cleaning, stabilizing, and repairing historic paintings, manuscripts, or stonework without irreversible harm.
931|Operating complex vehicles in hazardous conditions|P|p|Piloting vessels, aircraft, cranes, or emergency rigs through ice, crosswinds, or dense crowds.
932|Physical ergonomics and workspace calibration|P|p|Adjusting seating, lighting, reach zones, and tool grips to prevent chronic musculoskeletal strain.
933|Hands-on robotics maintenance and field recovery|P|p|Rescuing stalled autonomous hardware, recalibrating sensors, and swapping physical actuators safely.
934|Skilled metalworking and precision welding|P|p|Controlling heat pools, distortion, and structural weld integrity across variable alloys and angles.
935|Physical crowd flow guidance|P|p|Positioning barriers, reading density surges, and calmly redirecting foot traffic at major venues.
936|Live camera operation and physical framing|P|p|Tracking unpredictable human movement smoothly with steady handheld or jib control.
937|Delicate dental and optical clinical dexterity|P|p|Performing millimeter-scale procedures comfortably while responding to real-time patient cues.
938|Field geotechnical and environmental sampling|P|p|Collecting uncontaminated core, water, or biological specimens across rugged outdoor sites.
939|Safe hazardous-material containment|P|p|Donning protective gear and isolating chemical, biological, or radiological spills under strict protocol.
940|Precision ceramic, glass, and sculptural forming|P|p|Responding to clay moisture, molten glass viscosity, or stone grain in real time.
941|Physical childcare and infant soothing|P|p|Holding, feeding, calming, and physically safeguarding young children with responsive care.
942|Manual marine and subsea intervention|P|p|Performing hull inspection, dive repair, or line handling under currents and low visibility.
943|On-stage physical choreography and spatial timing|P|p|Coordinating movement, props, and partner safety live without mechanical cues.
944|Physical security de-escalation and safe restraint|P|p|Protecting bystanders through spatial positioning and minimum-force intervention only when required.
945|Precision prototype model-making|P|p|Sculpting foam, resin, PCB harnesses, and physical enclosures by hand to test product feel early.
946|Hands-on bicycle, vehicle, and appliance overhaul|P|p|Disassembling, diagnosing, and rebuilding worn mechanical assemblies cleanly.
947|Adaptive physical coaching for disabilities|P|p|Tailoring sports, mobility, and daily-living techniques safely to each person's physical capabilities.
948|Field forestry and arborist climbing|P|p|Assessing canopy structure, wind load, and cut trajectories while suspended in living trees.
949|Tactile printmaking, bookbinding, and press calibration|P|p|Balancing ink viscosity, paper grain, and mechanical impression pressure by hand.

@ Expanded: Adaptability and Improvisation > *
950|Cognitive flexibility|D|a|Shifting mental models cleanly when new facts invalidate the framework you spent months building.
951|Responding to unexpected events|D|p|Stabilizing plans and acting constructively within moments of sudden disruption.
952|Learning unfamiliar systems rapidly|D|a|Building working fluency in new tools, industries, or technical stacks through focused exploration.
953|Improvising with limited resources|D|c|Delivering essential outcomes creatively when ideal equipment, staffing, or budget disappears.
954|Pivoting mid-project without losing coherence|D|a|Updating scope and direction cleanly while keeping the team oriented around core outcomes.
955|Unlearning outdated habits|D|c|Letting go of methods that brought past success once technology or market reality moves on.
956|Switching fluidly between strategy and execution|D|a|Zooming out to system design and zooming back into concrete hands-on fixes within the same hour.
957|Operating smoothly across ambiguous briefs|D|c|Creating structure, hypotheses, and momentum when clients cannot yet define every requirement.
958|Recovering gracefully during live failures|D|p|Keeping demos, events, broadcasts, or surgeries steady when equipment glitches in real time.
959|Adapting communication style mid-conversation|D|c|Shifting from analytical detail to big-picture narrative the instant you see how someone processes best.
960|Maintaining composure amid constant priority shifts|D|c|Re-sequencing work calmly without burning out or becoming cynical when external realities change.
961|Cross-training across adjacent disciplines|D|a|Acquiring practical fluency in neighboring functions so small teams remain resilient under absences.
962|Designing modular fallback plans|D|a|Preparing practical Plan B pathways before launches so surprises trigger calm switches rather than panic.
963|Thriving in early-stage resource ambiguity|D|c|Wearing multiple hats thoughtfully in startups, labs, or field missions without losing craft quality.
964|Adjusting workflows around new AI tools|D|a|Integrating emerging capabilities thoughtfully while redesigning human review checkpoints around them.
965|Navigating travel and field logistics disruptions|D|p|Rerouting crews, gear, and schedules smoothly when weather, customs, or transit collapses.
966|Reframing setbacks as usable data|D|a|Extracting concrete lessons rapidly from failed launches or experiments without dwelling in regret.
967|Adapting pedagogy to live learner confusion|D|p|Abandoning a prepared slide deck mid-session to rebuild understanding from what students actually ask.
968|Integrating sudden regulatory or policy changes|D|a|Translating newly issued rules into practical operational updates under tight compliance deadlines.
969|Balancing speed with rigor dynamically|D|a|Knowing when a rough prototype in two hours beats a polished specification in two weeks.
970|Handling multi-cultural relocation smoothly|D|c|Establishing effective habits, relationships, and local fluency quickly in a new country or city.
971|Re-scoping under sudden budget cuts|D|a|Preserving core human and business value when resources shrink unexpectedly.
972|Adapting physical procedures to site surprises|D|p|Modifying construction, installation, or medical setups safely when real conditions differ from blueprints.
973|Absorbing rapid team turnover cleanly|D|g|Maintaining continuity, documentation, and morale while onboarding replacements mid-flight.
974|Staying curious under high workload|D|c|Preserving openness to better methods even when routine pressure pushes toward autopilot.
975|Managing parallel competing deadlines|D|a|Triaging attention deliberately across multiple active workstreams without dropping critical balls.
976|Adapting customer support to novel failure modes|D|c|Solving first-ever product bugs empathetically before official help articles exist.
977|Experimenting safely with reversible bets|D|a|Testing unfamiliar approaches in contained sandboxes to build real evidence quickly.
978|Re-orienting after strategic market shocks|D|a|Reassessing product positioning and partnerships rapidly when industry economics shift overnight.
979|Maintaining humor and perspective under strain|D|g|Using well-timed levity to keep teams resilient during exhausting stretches without minimizing real stakes.
980|Adapting research protocols in the field|D|c|Refining interview guides or sampling ethically when on-the-ground access changes unexpectedly.
981|Handling sudden surge demand|D|a|Scaling triage, staffing, and communication calmly during viral spikes or seasonal emergencies.
982|Transitioning cleanly across career chapters|D|c|Translating core human capabilities from one industry into emerging fields with humility and rigor.
983|Synthesizing partial updates into coherent action|D|a|Acting sensibly on evolving intelligence without waiting passively for perfect certainty.
984|Holding multiple competing hypotheses simultaneously|D|a|Keeping options open mentally until decisive evidence resolves which path is right.

@ Expanded: Human Development and Mentoring > *
985|Diagnosing individual learning bottlenecks|H|c|Spotting the exact conceptual gap or confidence barrier holding a learner back.
986|Structuring deliberate practice|H|a|Designing targeted, graduated challenges with crisp feedback loops that accelerate real mastery.
987|Coaching through imposter syndrome|H|g|Helping capable people internalize their real competence without relying on empty praise.
988|Sponsoring emerging talent into visibility|H|g|Advocating actively for underrated teammates in rooms where promotions and key projects are decided.
989|Giving growth-oriented stretch assignments|H|g|Assigning tasks slightly beyond someone's current comfort zone paired with a real safety net.
990|Teaching judgment rather than rote steps|H|c|Explaining the principles and trade-offs behind decisions so apprentices can handle novel cases independently.
991|Designing peer-learning communities|H|g|Structuring study groups, critique circles, and guild sessions where practitioners sharpen each other.
992|Adapting coaching to career stage|H|g|Shifting seamlessly from hands-on guidance for juniors to strategic thought-partnership for senior leaders.
993|Helping experts become effective teachers|H|g|Guiding seasoned specialists to unpack tacit intuition they forgot beginners do not yet possess.
994|Holding developmental accountability kindly|H|g|Tracking agreed growth goals consistently so coaching produces measurable behavioral change.
995|Facilitating safe craft critiques|H|g|Running design, code, or writing reviews that elevate work while building collective trust.
996|Mentoring across demographic and cultural lines|H|g|Building genuine developmental trust with mentees whose backgrounds and obstacles differ from your own.
997|Recognizing latent cross-disciplinary talent|H|c|Spotting transferable human capabilities in career-changers that conventional resumes overlook.
998|Supporting return-to-work transitions|H|g|Helping people re-entering the workforce after caregiving, illness, or hiatus rebuild confidence and momentum.
999|Building institutional apprenticeship pipelines|H|g|Creating structured pathways so newcomers still learn deep craft even as AI automates routine entry tasks.
1000|Guiding reflective self-assessment|H|c|Helping learners evaluate their own work honestly against clear behavioral rubrics.
1001|Coaching executive presence and composure|H|g|Developing a leader's ability to listen deeply, speak clearly, and steady rooms under pressure.
1002|Nurturing intellectual curiosity in youth|H|p|Creating inquiry-rich environments where students ask bold questions instead of merely memorizing answers.
1003|Supporting behavioral habit formation|H|g|Helping people turn insights into sustainable daily routines with realistic triggers and feedback.
1004|Unblocking creative perfectionism|H|g|Guiding talented people past fear of judgment so they ship, test, and grow from real feedback.
1005|Mentoring technical specialists into people leaders|H|g|Helping strong individual contributors shift from doing everything themselves to multiplying others.
1006|Designing realistic simulation debriefs|H|a|Turning practice exercises and role-plays into lasting behavioral insight through structured reflection.
1007|Recognizing when a mentee needs space to struggle|H|c|Resisting the urge to rescue too quickly so learners build genuine problem-solving resilience.
1008|Guiding ethical professional identity formation|H|g|Helping newcomers internalize the duties, integrity standards, and public trust of their profession.
1009|Coaching negotiation and self-advocacy skills|H|g|Equipping individuals to articulate their value and negotiate fair scope and compensation cleanly.
1010|Supporting neurodivergent professional thriving|H|c|Co-designing workflows, sensory conditions, and communication practices that unlock diverse cognitive strengths.
1011|Transferring tacit craftsmanship hands-on|H|p|Demonstrating subtle physical, clinical, or studio techniques side by side until muscle memory forms.
1012|Building lifelong learning habits in teams|H|g|Normalizing open questions, shared reading, and skill renewal as everyday work rather than afterthoughts.
1013|Evaluating training transfer to real work|H|a|Checking whether workshops actually change on-the-job behavior weeks later rather than relying on satisfaction surveys.
1014|Guiding career pivoting under industry disruption|H|g|Helping workers displaced by automation map their strongest human capabilities onto growing roles.
1015|Coaching conflict-averse managers into candor|H|g|Helping leaders practice clear, compassionate directness before small issues fester.
1016|Sustaining long-horizon alumni mentorship|H|g|Staying available as an honest sounding board years after formal reporting lines end.
1017|Developing observational acuity in trainees|H|p|Training clinicians, investigators, or researchers to notice subtle real-world details others miss.
1018|Creating psychologically safe onboarding ramps|H|g|Making a new hire's first ninety days clear, supportive, and rich in authentic feedback.
1019|Celebrating quiet incremental mastery|H|g|Recognizing steady behavioral improvement—not only flashy wins—to reinforce lasting growth.

@ Expanded: Social Intelligence and Community > *
1020|Reading group power and inclusion dynamics|S|c|Noticing who speaks, who gets interrupted, and whose ideas get credited in group settings.
1021|Building civic trust across ideological divides|S|g|Convening neighbors or stakeholders with opposing views around shared practical priorities.
1022|Stewarding healthy online communities|S|g|Nurturing norms, volunteer moderators, and constructive culture so digital spaces remain welcoming.
1023|Organizing grassroots collective action|S|g|Mobilizing everyday people around concrete community goals with clear roles and shared ownership.
1024|Representing underrepresented voices authentically|S|c|Ensuring affected communities hold real seats at the decision table rather than token consultation.
1025|Designing inclusive public rituals and gatherings|S|p|Creating physical or virtual spaces where strangers feel welcomed and genuinely connected.
1026|Mediating neighborhood and municipal disputes|S|p|Facilitating fair agreements over shared land, housing, noise, or public infrastructure.
1027|Recognizing social isolation early|S|c|Spotting disconnection among elders, remote workers, or newcomers and weaving practical belonging.
1028|Navigating kinship and community elder protocols|S|c|Respecting traditional governance structures and collective consent in local or indigenous engagement.
1029|Cultivating shared institutional memory|S|c|Preserving stories, milestones, and hard-won lessons that anchor a community's identity.
1030|Co-designing public services with residents|S|g|Treating citizens as knowledgeable partners when shaping transit, clinics, parks, or schools.
1031|De-escalating online outrage spirals|S|c|Intervening thoughtfully in inflamed threads to restore nuance and curb pile-ons.
1032|Building mutual-aid logistics networks|S|p|Coordinating local food, shelter, and neighbor support swiftly during storms or economic shocks.
1033|Curating cross-sector ecosystems|S|g|Connecting researchers, founders, policymakers, and artists into generative local clusters.
1034|Understanding generational social shifts|S|c|Recognizing how changing attitudes toward work, family, and trust reshape institutions.
1035|Sustaining volunteer engagement without burnout|S|g|Balancing meaningful mission work with clear boundaries and visible appreciation.
1036|Translating cultural traditions across borders|S|c|Sharing heritage art, cuisine, or scholarship respectfully without flattening its origins.
1037|Facilitating restorative community circles|S|p|Guiding harmed and responsible parties through honest repair and reintegration.
1038|Spotting subtle exclusion in workplace rituals|S|c|Noticing how timing, humor, or social habits inadvertently sideline parents, minorities, or remote staff.
1039|Building multi-stakeholder public coalitions|S|g|Aligning unions, employers, educators, and civic groups around shared workforce or climate goals.
1040|Interpreting public sentiment beyond vocal minorities|S|c|Distinguishing loud social-media noise from what broader communities actually need and value.
1041|Hosting welcoming intergenerational spaces|S|p|Designing community programs where youth and elders learn from and support one another.
1042|Stewarding cooperative and member-owned governance|S|g|Running transparent democratic decision processes where members share voice and stewardship.
1043|Managing community reputation during controversy|S|r|Responding to legitimate public criticism with humility, listening, and visible corrective action.
1044|Recognizing authentic community leaders|S|c|Identifying trusted local organizers rather than mistaking loud self-appointed spokespeople for consensus.
1045|Fostering alumni and craft guild solidarity|S|g|Keeping professional communities generous, ethical, and mutually supportive across careers.
1046|Designing accessible multilingual outreach|S|c|Reaching immigrant and underserved households through trusted channels and culturally resonant clarity.
1047|Protecting vulnerable members in open forums|S|r|Enforcing harassment safeguards decisively while preserving open, good-faith debate.
1048|Weaving newcomers into local civic life|S|g|Helping migrants, students, and relocated families build genuine roots and mutual support.
1049|Recognizing social capital as real infrastructure|S|c|Investing deliberately in trust and neighborly ties that make communities resilient in crises.
1050|Facilitating participatory budgeting|S|g|Guiding residents through real fiscal trade-offs so public spending reflects lived priorities.
1051|Sustaining artistic and cultural commons|S|g|Protecting public libraries, studios, theaters, and shared creative spaces for broad access.
1052|Reading audience resonance in cultural programming|S|c|Curating exhibitions, festivals, and media that speak truthfully to a community's moment.
1053|Bridging urban and rural perspectives|S|c|Facilitating respectful policy and commercial dialogue across geographic and economic divides.
1054|Building trust in public health campaigns|S|g|Partnering with trusted local voices to share accurate health guidance empathetically.

@ Expanded: Professional and Domain Judgment > *
1055|Architectural trade-off judgment|Q|a|Weighing maintainability, latency, cost, and team skill when choosing software or physical system designs.
1056|Clinical differential synthesis|Q|l|Integrating subtle patient history, exam signs, and lab uncertainty to prioritize diagnoses safely.
1057|Legal strategy and litigation judgment|Q|l|Evaluating precedent, evidentiary risk, and settlement leverage to advise clients wisely.
1058|Editorial gatekeeping and news judgment|Q|r|Deciding what merits public attention, how to frame it fairly, and when a story is ready to publish.
1059|Underwriting non-standard risk|Q|r|Pricing complex insurance, credit, or infrastructure exposures where historical tables fall short.
1060|Investment thesis discernment|Q|r|Judging management integrity, market durability, and downside risk beyond spreadsheet multiples.
1061|Product scope prioritization|Q|a|Deciding which three user problems matter now and which twenty compelling ideas must wait.
1062|Design systems governance|Q|a|Balancing visual consistency across products with enough flexibility for genuine innovation.
1063|Regulatory interpretation in gray zones|Q|l|Applying evolving statutes responsibly to novel technologies before formal guidance catches up.
1064|Supply-chain sourcing resilience judgment|Q|a|Balancing unit cost against geopolitical, single-source, and lead-time vulnerabilities.
1065|Scientific experimental priority setting|Q|a|Choosing which hypotheses warrant scarce lab time, grant funding, and clinical effort.
1066|Pricing architecture judgment|Q|a|Structuring tiers and value metrics that feel fair to buyers while sustaining healthy economics.
1067|Structural engineering safety judgment|Q|l|Evaluating real material fatigue, soil behavior, and load margins beyond nominal code minimums.
1068|UX information architecture judgment|Q|a|Organizing complex capabilities so users build accurate mental models effortlessly.
1069|Security threat modeling judgment|Q|a|Prioritizing realistic attacker pathways over low-impact theoretical vulnerabilities.
1070|Pediatric and geriatric dosing discretion|Q|l|Tailoring treatment protocols carefully to fragile physiology, comorbidities, and quality-of-life goals.
1071|Curatorial and archival appraisal|Q|c|Judging which records, artworks, or artifacts hold lasting cultural and historical significance.
1072|Procurement vendor selection judgment|Q|r|Weighing total lifecycle risk, cultural fit, and support reliability over lowest bid alone.
1073|Urban zoning and land-use judgment|Q|l|Balancing housing supply, transit access, heritage preservation, and ecological resilience.
1074|Agricultural crop and soil stewardship judgment|Q|c|Integrating weather intuition, micro-climate knowledge, and market timing across seasons.
1075|Aviation and maritime weather go-no-go judgment|Q|l|Weighing dynamic meteorological trends, craft limits, and passenger safety conservatively.
1076|Clinical trial protocol judgment|Q|l|Designing inclusion criteria and safety stopping rules that protect patients while yielding clean science.
1077|Brand positioning discernment|Q|c|Distinguishing enduring brand equity choices from short-lived gimmicks that erode trust.
1078|Actuarial assumption judgment|Q|l|Choosing longevity, morbidity, and inflation curves prudently across multi-decade liabilities.
1079|Forensic accounting materiality judgment|Q|l|Separating benign bookkeeping noise from patterns signaling systemic misstatement.
1080|Educational curriculum sequencing judgment|Q|a|Ordering foundational concepts so learners build durable intuition rather than brittle tricks.
1081|Human factors and ergonomics judgment|Q|a|Anticipating how tired, distracted humans will actually interact with safety-critical controls.
1082|Industrial process control judgment|Q|p|Tuning chemical, energy, or manufacturing lines safely when feedstock quality varies.
1083|Tax structuring prudence|Q|l|Applying statutory provisions accurately without crossing into aggressive, indefensible avoidance.
1084|Media rights and licensing valuation|Q|r|Judging long-term cultural and commercial value across territories and distribution formats.
1085|Conservation triage and biodiversity judgment|Q|a|Allocating finite ecological protection budgets where intervention preserves the greatest resilience.
1086|Organizational design judgment|Q|a|Deciding reporting lines, team boundaries, and span of control to match strategy and stage.
1087|Psychometric and assessment validity judgment|Q|a|Evaluating whether test scores truly predict real-world capability without unfair bias.
1088|AI model deployment readiness judgment|Q|r|Deciding whether evaluation coverage, guardrails, and fallback paths justify releasing a model to users.
1089|Hospitality recovery and guest judgment|Q|c|Empowering thoughtful, disproportionate care in the rare moments that define lifelong guest loyalty.

@ Expanded: Real World Consequence Management > *
1090|Crisis response leadership|K|p|Taking structured command during sudden emergencies to protect lives, stabilize systems, and coordinate aid.
1091|Emergency prioritization|K|r|Sequencing urgent interventions under severe time pressure when everything cannot be saved at once.
1092|Risk assessment under live threat|K|p|Evaluating evolving physical, cyber, or financial hazards continuously as conditions deteriorate.
1093|Allocating scarce resources ethically|K|r|Distributing limited beds, rescue gear, power, or relief funds transparently during acute shortages.
1094|Managing cascading infrastructure failures|K|a|Recognizing how power, telecom, water, or cloud outages amplify each other and isolating failures fast.
1095|Executing graceful degradation|K|a|Stepping systems down cleanly into safe manual or minimal modes instead of catastrophic collapse.
1096|Coordinating multi-agency emergency response|K|p|Synchronizing fire, medical, utility, civic, and volunteer units under unified incident command.
1097|Communicating clearly during public crises|K|r|Issuing timely, accurate safety guidance that prevents panic while keeping trust intact.
1098|Leading cyber-ransom and breach containment|K|r|Balancing system isolation, forensic preservation, legal disclosure, and operational continuity under attack.
1099|Overseeing emergency evacuations safely|K|p|Accounting for vulnerable people, congestion points, and secondary hazards during rapid movement.
1100|Managing irreversible clinical or surgical escalations|K|l|Acting decisively when sudden complications require immediate life-saving intervention.
1101|Stabilizing supply chains after disasters|K|a|Activating alternate ports, cold-chain routes, and emergency inventory when corridors close.
1102|Preventing secondary accidents at incident scenes|K|p|Securing perimeters, power shutoffs, and responder fatigue so rescue efforts do not create new casualties.
1103|Managing liquidity and solvency crises|K|r|Preserving payroll, essential operations, and stakeholder trust during sudden financial shocks.
1104|Executing product safety recalls rapidly|K|l|Tracing affected batches, alerting consumers directly, and removing hazardous goods from circulation.
1105|Leading humanitarian field logistics|K|p|Delivering clean water, medicine, and shelter reliably across damaged infrastructure and conflict zones.
1106|Managing environmental spill remediation|K|p|Containing toxic releases quickly and coordinating long-term ecological monitoring and cleanup.
1107|Coordinating trauma-informed aftermath care|K|g|Connecting affected staff, customers, or residents to immediate practical and psychological support.
1108|Conducting high-reliability pre-mortem drills|K|a|Rehearsing catastrophic failure scenarios beforehand so teams build calm operational reflexes.
1109|Managing reputational and legal fallout transparently|K|r|Balancing candid public accountability with accurate legal compliance after major incidents.
1110|Intervening in live automated trading or grid anomalies|K|r|Pulling manual circuit breakers swiftly when algorithmic feedback loops threaten systemic stability.
1111|Rebuilding critical services after prolonged outage|K|a|Sequencing restoration cleanly—safety first, core utilities next, full capacity last—without tripping fresh faults.
1112|Managing mass-casualty triage under protocol|K|l|Making sober, compassionate prioritization calls when clinical demand vastly exceeds capacity.
1113|Securing vulnerable populations during extreme weather|K|p|Checking on isolated elders, unhoused neighbors, and medical-device users during heatwaves or freezes.
1114|Decommissioning hazardous facilities safely|K|l|Executing multi-year containment, waste handling, and site restoration without cutting safety corners.
1115|Managing aviation or rail disruption recovery|K|a|Re-crewing, re-routing, and caring for stranded passengers systematically after network shutdowns.
1116|Stopping runaway operational escalation early|K|r|Recognizing the exact moment a minor glitch is turning into a systemic incident and pulling the cord.
1117|Managing whistleblower safety and urgent freeze orders|K|l|Preserving evidence and shielding threatened individuals immediately upon grave misconduct alerts.
1118|Coordinating cross-border emergency consular aid|K|g|Assisting citizens caught in sudden geopolitical, medical, or natural disasters abroad.
1119|Stewarding long-term post-disaster community reconstruction|K|g|Rebuilding housing, livelihoods, and resilient infrastructure thoughtfully long after cameras leave.
1120|Evaluating irreversible ecological intervention trade-offs|K|r|Weighing prescribed burns, dam releases, or flood diversions carefully when every option carries real loss.
1121|Maintaining calm command during equipment failure|K|p|Transitioning seamlessly to manual backups when avionics, medical monitors, or control panels go dark.
1122|Auditing emergency preparedness gaps honestly|K|a|Exposing paper-only disaster plans and insisting on realistic live tests before crises strike.
1123|Protecting essential services during civil unrest|K|p|Keeping hospitals, water systems, and community lifelines operating safely and neutrally.
1124|Verifying safe return-to-operations sign-off|K|l|Confirming structural, digital, and human readiness thoroughly before reopening after an emergency.
`;

// ---------- Structured Capability Metadata Enrichment (11-field taxonomy) ----------

const FAMILY_ASSESSMENTS: Record<FamilyCode, string[]> = {
  E: ['Situational Judgment Test (Emotional Shift Calibration)', 'Observational Role-Play Assessment', '360-Degree Behavioral Feedback'],
  T: ['Trust & Cooperation Behavioral Game', 'Critical Incident Relationship Review', 'Multi-Stakeholder Simulation'],
  J: ['Ethical Trade-Off Situational Judgment Test', 'Structured Case Defense Rubric', 'Critical Incident Technique'],
  A: ['Accountability & Decision Audit Review', 'Assessment Center In-Basket Simulation', 'TRACE Evidence Portfolio'],
  C: ['Active Listening & Persuasive Alignment Exercise', 'Live Teach-Back & Stakeholder Briefing Test', 'Observational Facilitation Rubric'],
  L: ['Leadership Under Uncertainty Simulation', 'Assessment Center Group Coordination Exercise', 'Decision Ownership Case Review'],
  X: ['Cross-Cultural & Contextual Signal Reading SJT', 'Field Observation Synthesis Task', 'Weak-Signal Case Analysis'],
  R: ['Divergent Problem Reframing Studio', 'Original Artifact & Constraint Prototype Review', 'Analogical Transfer Exercise'],
  V: ['Source Verification & Signal Investigation Lab', 'Adversarial Audit & Error Detection Task', 'Evidence Triangulation Case'],
  P: ['Hands-On Practical Skills Demonstration', 'Simulated Field Environment Observation', 'Tactile Diagnostic Assessment'],
  D: ['Cognitive Flexibility & Reframing Challenge', 'Live Disruption Recovery Simulation', 'Rapid Unfamiliar-System Learning Task'],
  H: ['Coaching & Deliberate Practice Simulation', 'Structured Critique & Mentorship Review', 'Learner Progress Observational Rubric'],
  S: ['Community Mediation & Coalition Role-Play', 'Stakeholder Inclusion Diagnostic', 'Participatory Facilitation Assessment'],
  Q: ['Domain Expert Case Defense', 'Peer-Reviewed Trade-Off Audit', 'TRACE Professional Craftsmanship Review'],
  K: ['Crisis Prioritization & Consequence Triage Simulation', 'Pre-Mortem & Incident Command Exercise', 'High-Stakes Resource Allocation Game'],
};

const FAMILY_DEVELOPMENT: Record<FamilyCode, string[]> = {
  E: ['Run structured post-conversation emotional cue debriefs', 'Practice reflective listening summaries before responding under pressure', 'Shadow experienced mediators or clinicians during difficult disclosures'],
  T: ['Keep an explicit commitment ledger and close every open loop within 24h', 'Conduct proactive repair conversations after minor misunderstandings', 'Practice transparent expectation-setting briefs at project kickoff'],
  J: ['Write pre-decision trade-off memos naming assumptions and second-order effects', 'Run monthly ethical red-team reviews on active projects', 'Compare your predictions against outcomes 90 days later to calibrate judgment'],
  A: ['Assign single-owner sign-off checklists with documented decision rationale', 'Lead blameless post-incident reviews focusing on verifiable preventive controls', 'Practice declining unsafe scope with concrete risk-adjusted alternatives'],
  C: ['Rewrite complex technical briefs into one-page plain-language memos', 'Record and review stakeholder explanations for jargon and clarity gaps', 'Facilitate cross-functional workshops using structured teach-back checks'],
  L: ['Practice delegating full outcomes with explicit decision boundaries', 'Rotate incident or project-phase coordination across multidisciplinary sprints', 'Run structured retrospectives focused on dependency and bottleneck removal'],
  X: ['Conduct frontline shadowing sessions before designing policies or tools', 'Maintain a weak-signal log connecting field anecdotes to strategic trends', 'Map informal stakeholder incentives before proposing organizational changes'],
  R: ['Practice generating 3 structurally distinct approaches before converging', 'Run analogical transfer exercises borrowing patterns from unrelated fields', 'Edit drafts by removing 30% while strengthening core intent'],
  V: ['Practice primary-source verification trails on secondary reports and AI summaries', 'Conduct adversarial stress tests designed to falsify your leading hypothesis', 'Document reproducible audit steps so an independent peer can verify findings'],
  P: ['Build deliberate hands-on repetition under progressively variable physical conditions', 'Pair with master practitioners for live tactile calibration and safety drills', 'Debrief near-misses and ergonomic adjustments after field sessions'],
  D: ['Run timed constraint-reversal drills where key assumptions change mid-task', 'Practice modular Plan B contingency design before major launches', 'Debrief every surprise disruption within 48 hours to extract transferable reflexes'],
  H: ['Design graduated deliberate-practice exercises for apprentices with crisp rubrics', 'Shift from giving answers to asking catalytic coaching questions', 'Track learner behavioral progress across repeated real-world tasks'],
  S: ['Facilitate multi-perspective community listening sessions using turn-taking norms', 'Co-design initiatives directly with affected residents or user groups', 'Audit meetings and forums for whose voices are amplified or overlooked'],
  Q: ['Maintain a personal casebook of hard domain calls and their downstream outcomes', 'Participate in peer-review panels defending architectural or clinical trade-offs', 'Study edge-case failures across your discipline to sharpen tacit pattern recognition'],
  K: ['Run tabletop crisis triage simulations with scarce resources and live twists', 'Practice closed-loop emergency communication protocols under time limits', 'Build and test manual fallback procedures before critical launches'],
};

const BASIS_EXPOSURE: Record<Basis, 'Low' | 'Moderate' | 'High'> = {
  presence: 'Low',
  authority: 'Low',
  relation: 'Low',
  accountable: 'Low',
  context: 'Moderate',
  simulate: 'Moderate',
  assist: 'Moderate',
};

export interface CapabilityEnrichment {
  indicators: string[];
  aiExposure: 'Low' | 'Moderate' | 'High';
  importanceTier: 'essential' | 'valuable' | 'complementary';
  assessmentMethods: string[];
  developmentMethods: string[];
}

export function deriveCapabilityEnrichment(cap: {
  id: string;
  name: string;
  family: FamilyCode;
  basis: Basis;
  definition: string;
  num: number;
}): CapabilityEnrichment {
  const lower = cap.name.toLowerCase();
  const shortAction = cap.definition.replace(/\.$/, '');
  const indicators = [
    `Consistently demonstrates ${lower} in live work: ${shortAction.charAt(0).toLowerCase()}${shortAction.slice(1)}.`,
    `Articulates concrete reasoning and observable trade-offs when applying ${lower} under ambiguity.`,
    `Produces verifiable outcomes or peer-recognized behavior that holds up under independent review.`,
  ];

  const aiExposure = BASIS_EXPOSURE[cap.basis] ?? 'Low';
  const importanceTier: 'essential' | 'valuable' | 'complementary' =
    cap.basis === 'authority' || cap.basis === 'accountable' || cap.basis === 'presence' || cap.num <= 120 || cap.num >= 600 && cap.num % 3 === 0
      ? 'essential'
      : cap.num % 3 === 1
        ? 'valuable'
        : 'complementary';

  return {
    indicators,
    aiExposure,
    importanceTier,
    assessmentMethods: FAMILY_ASSESSMENTS[cap.family] ?? FAMILY_ASSESSMENTS.J,
    developmentMethods: FAMILY_DEVELOPMENT[cap.family] ?? FAMILY_DEVELOPMENT.J,
  };
}

/** Build structured taxonomy relationships (4–6 related capability ids per capability: sibling + cross-family). */
export function buildCapabilityRelations<T extends { id: string; family: FamilyCode; basis: Basis; name: string }>(
  caps: T[],
): Map<string, string[]> {
  const byFamily = new Map<FamilyCode, T[]>();
  for (const c of caps) {
    const arr = byFamily.get(c.family) ?? [];
    arr.push(c);
    byFamily.set(c.family, arr);
  }
  // Complementary family pairs for meaningful cross-family graph edges
  const BRIDGE: Record<FamilyCode, FamilyCode[]> = {
    E: ['T', 'C'],
    T: ['E', 'A'],
    J: ['A', 'V'],
    A: ['J', 'K'],
    C: ['E', 'L'],
    L: ['C', 'D'],
    X: ['J', 'S'],
    R: ['D', 'X'],
    V: ['J', 'Q'],
    P: ['K', 'D'],
    D: ['R', 'K'],
    H: ['E', 'L'],
    S: ['X', 'T'],
    Q: ['V', 'A'],
    K: ['A', 'D'],
  };

  const map = new Map<string, string[]>();
  for (const c of caps) {
    const sibs = byFamily.get(c.family) ?? [];
    const idx = sibs.findIndex((x) => x.id === c.id);
    const related: string[] = [];
    if (sibs.length > 1) {
      related.push(sibs[(idx + 1) % sibs.length].id);
      related.push(sibs[(idx + 2) % sibs.length].id);
      related.push(sibs[(idx + sibs.length - 1) % sibs.length].id);
    }
    const bridges = BRIDGE[c.family] ?? ['J', 'C'];
    for (const bf of bridges) {
      const bList = byFamily.get(bf) ?? [];
      if (bList.length) {
        const pick = bList[Math.abs(idx * 7 + c.name.length) % bList.length];
        if (pick && pick.id !== c.id) related.push(pick.id);
      }
    }
    map.set(c.id, [...new Set(related)].filter((id) => id !== c.id).slice(0, 5));
  }
  return map;
}
