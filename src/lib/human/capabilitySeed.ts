// The Human Advantage capability taxonomy (seed). 545 capabilities from the research brief, plus industry
// capabilities added for sectors the brief did not cover. Copied into the database on first run (hx_capabilities),
// where admins can edit, add and unpublish records. Do not import this from client components.
//
// Line format:  num|name|family|basis|definition
//   family: E T J A C L X R V P D H S Q K (see families.ts)
//   basis:  a assist · s simulate · g relationship · p physical presence · l legal authority · r accountability · c context
// Section lines: "@ Section > Role-market industry; …"   (* = cross-industry)
// A name that already appeared earlier is merged into the first record (no duplicates); the definition may be left out.
import { BASIS_CODE, FAMILY_BY_CODE, type Basis, type FamilyCode } from './families.ts';
import { buildCapabilityRelations, deriveCapabilityEnrichment, EXPANDED_CAPABILITY_DATA } from './capabilityExpansion.ts';

const DATA = `
@ Core: Empathy and emotional intelligence > *
1|Empathy|E|s|Sensing what another person feels and letting it shape how you respond.
2|Compassion|E|s|Acting to relieve someone's difficulty, at some cost of your own time or effort.
3|Emotional intelligence|E|s|Recognising and managing emotions in yourself and others while working.
4|Emotional awareness|E|c|Noticing your own emotional state and how it affects your judgment.
5|Emotional regulation|E|c|Staying steady and effective when a situation provokes strong feelings.
6|Active listening|C|s|Giving full attention, checking understanding and showing it through what you do next.
7|Reading emotional signals|E|s|Picking up mood and feeling from tone, posture, timing and words.
8|Recognizing unspoken needs|E|c|Noticing what a person needs but has not asked for or cannot say.
9|Understanding human vulnerability|E|c|Recognising when someone is exposed to harm and adjusting how you treat them.
10|Providing emotional reassurance|E|s|Helping a worried person feel safer through calm, credible presence.
11|Building psychological safety|L|g|Creating a group climate where people can speak up and admit mistakes.
12|Demonstrating genuine care|E|s|Showing through consistent action that someone's wellbeing matters to you.
13|Understanding personal circumstances|E|c|Taking a person's situation, constraints and history into account.
14|Responding sensitively to grief|E|s|Supporting people through loss with patience, tact and respect.
15|Supporting people during uncertainty|E|g|Helping people cope and keep functioning when outcomes are unknown.
16|Recognizing emotional distress|E|c|Spotting signs that someone is struggling, even when they hide it.
17|De-escalating emotional situations|E|p|Lowering tension and agitation before it turns into conflict or harm.
18|Showing patience with vulnerable people|E|g|Giving people who need more time the time and attention they need.
19|Understanding interpersonal boundaries|E|c|Knowing and respecting the limits of a professional or personal relationship.
20|Adapting communication to emotional needs|C|s|Changing how you speak and what you say to suit someone's emotional state.
@ Core: Trust and relationships > *
21|Building trust|T|g|Earning someone's confidence through competence, honesty and consistency over time.
22|Maintaining long-term relationships|T|g|Keeping relationships healthy and useful across years and changes.
23|Establishing professional credibility|T|r|Showing the expertise and record that make your advice worth following.
24|Earning personal confidence|T|g|Becoming someone a person feels comfortable relying on personally.
25|Managing sensitive relationships|T|g|Handling relationships where power, emotion or stakes make missteps costly.
26|Maintaining confidentiality|T|r|Protecting private information and the trust that comes with it.
27|Building interpersonal rapport|T|g|Creating quick, genuine connection that makes cooperation easier.
28|Managing stakeholder expectations|T|g|Setting and resetting what people can expect, before disappointment sets in.
29|Understanding relationship dynamics|T|c|Seeing how loyalties, tensions and history shape how people interact.
30|Repairing damaged relationships|T|g|Rebuilding trust after a mistake, conflict or broken promise.
31|Demonstrating reliability|T|r|Doing what you said, when you said, so others can plan around you.
32|Maintaining professional integrity|A|r|Holding to honest, ethical conduct when it is inconvenient or costly.
33|Building community belonging|S|g|Helping people feel they are part of a group that values them.
34|Managing client relationships|T|g|Owning a client relationship: needs, issues, renewals and goodwill.
35|Establishing mutual understanding|C|g|Making sure both sides genuinely understand each other's position.
36|Navigating cultural differences|S|c|Working effectively across cultural norms, values and expectations.
37|Maintaining human connection|T|s|Keeping a personal link with people when much of the service is automated.
38|Managing personal reputations|T|r|Protecting and building the reputation of a person or brand you represent.
39|Developing long-term partnerships|T|g|Building partnerships that create value for both sides over many years.
40|Building consensus between people|C|g|Bringing people with different views to an agreement they all support.
@ Core: Judgment and decision making > *
41|Complex judgment|J|a|Weighing many uncertain factors to reach a sound decision.
42|Independent decision making|J|r|Making decisions on your own authority without needing instruction.
43|Ethical reasoning|J|r|Working out the right thing to do when values and duties conflict.
44|Moral responsibility|J|r|Accepting that you answer, as a person, for the ethics of what you do.
45|Contextual decision making|J|c|Fitting a decision to the specific people, place and moment.
46|Interpreting ambiguous situations|J|c|Making sense of situations where the facts support several readings.
47|Recognizing unusual circumstances|J|c|Noticing that a case does not fit the usual pattern.
48|Balancing competing interests|J|r|Finding a fair course between parties who want different things.
49|Evaluating unintended consequences|J|a|Thinking through side effects a decision might cause later or elsewhere.
50|Making decisions with incomplete information|J|r|Acting responsibly when you cannot wait for all the facts.
51|Knowing when to escalate a problem|J|r|Recognising when an issue needs someone with more authority or expertise.
52|Recognizing when rules should not be applied mechanically|J|c|Seeing when following a rule to the letter would defeat its purpose.
53|Understanding human consequences|J|c|Grasping what a decision will mean for the people on the receiving end.
54|Prioritizing conflicting needs|J|a|Deciding whose needs come first when not all can be met.
55|Exercising professional discretion|Q|l|Using the room for judgment that your role or licence gives you.
56|Taking responsibility for difficult decisions|A|r|Making hard calls and standing behind them publicly.
57|Managing uncertainty|D|a|Keeping work moving and decisions sound when much is unknown.
58|Making judgment calls under pressure|J|r|Deciding well when time is short and the stakes are high.
59|Recognizing exceptional cases|J|c|Spotting the case that needs a different process from the standard one.
60|Deciding when not to act|J|r|Holding back, pausing or declining when action would do more harm.
@ Core: Accountability and responsibility > *
61|Taking ownership of outcomes|A|r|Treating the real result as yours, not just the task you were given.
62|Accepting professional accountability|A|r|Answering to clients, employers and regulators for your professional work.
63|Answering for decisions|A|r|Explaining and justifying decisions to the people entitled to ask.
64|Taking responsibility for mistakes|A|r|Admitting errors promptly and dealing with their effects.
65|Correcting harmful outcomes|K|r|Stepping in to put right the harm a decision or system has caused.
66|Managing consequences|K|r|Dealing with what happens after a decision, intended or not.
67|Exercising duty of care|A|l|Meeting the legal and ethical duty to protect people in your care.
68|Providing professional sign off|A|l|Formally approving work so others can rely on it.
69|Maintaining ethical standards|A|r|Keeping yourself and your team to the ethical code of your field.
70|Protecting affected individuals|K|r|Shielding the people a decision or incident affects from avoidable harm.
71|Escalating serious risks|A|r|Raising serious risks to the right level, even when it is unwelcome.
72|Making defensible decisions|A|r|Deciding in a way you can justify later with evidence and reasoning.
73|Supervising high risk activities|A|p|Overseeing dangerous work and stopping it when it becomes unsafe.
74|Accepting liability where legally applicable|A|l|Carrying the legal liability that the law places on a person or licence holder.
75|Ensuring responsible implementation|A|r|Making sure a change is introduced safely, fairly and as intended.
76|Managing operational consequences|K|r|Handling the operational fallout of failures, changes and incidents.
77|Protecting public interests|A|l|Putting the interests of the public ahead of narrower interests where required.
78|Maintaining professional standards|A|r|Keeping work at the quality your profession requires.
79|Making decisions that can be audited|A|r|Recording decisions so that an auditor can follow and check them.
80|Standing behind professional recommendations|A|r|Putting your name and reputation behind the advice you give.
@ Core: Creativity and original thinking > *
81|Original creative direction|R|c|Setting the vision and point of view that a creative work follows.
82|Creative intuition|R|c|Sensing which idea will work before you can fully explain why.
83|Aesthetic judgment|R|c|Judging what looks, sounds or feels right for a purpose and audience.
84|Taste and discernment|R|c|Choosing well among many options because of a cultivated sense of quality.
85|Conceptual thinking|R|a|Forming ideas and models that explain or organise complex things.
86|Reframing problems|R|a|Redefining a problem so that better solutions become visible.
87|Challenging assumptions|R|a|Questioning what everyone takes for granted.
88|Connecting unrelated ideas|R|a|Combining ideas from different places into something new.
89|Creating new experiences|R|c|Designing experiences people have not had before.
90|Understanding cultural meaning|S|c|Knowing what symbols, stories and styles mean to a particular culture.
91|Developing artistic identity|R|s|Building a recognisable creative voice that is your own.
92|Creative experimentation|R|a|Trying unusual approaches and learning from what fails.
93|Improvisation|D|p|Creating or acting in the moment without a script.
94|Strategic imagination|R|a|Imagining possible futures and the strategies they would require.
95|Interpreting abstract ideas|R|c|Turning abstract ideas into something concrete people can understand.
96|Creating emotionally meaningful experiences|R|s|Designing moments that move people.
97|Developing distinctive brand identities|R|c|Creating brand identities that are recognisable and different.
98|Recognizing originality|R|c|Telling original work apart from imitation or recombination.
99|Making creative tradeoffs|R|r|Deciding what to keep and what to cut to serve the creative goal.
100|Translating human needs into new concepts|R|c|Turning what people need into concepts for new products or services.
@ Core: Negotiation and influence > *
101|Negotiation|C|g|Reaching agreements by understanding interests, leverage and options.
102|Persuasion|C|r|Changing minds through credible argument, with accountability for the claim.
103|Mediation|C|g|Helping parties in dispute reach their own agreement as a neutral third party.
104|Conflict resolution|C|g|Bringing a disagreement to an outcome both sides can accept.
105|Diplomatic communication|C|g|Saying difficult things in a way that preserves the relationship.
106|Managing disagreement|C|g|Keeping disagreement productive instead of personal.
107|Understanding hidden motivations|C|c|Seeing the interests that people do not state openly.
108|Finding mutually acceptable solutions|C|a|Designing options that meet the core needs of each side.
109|Managing difficult conversations|C|s|Leading conversations about bad news, failure or conflict with care.
110|Building consensus|C|g|Getting a group to commit to a shared decision.
111|Influencing without authority|C|g|Getting people to act when you cannot instruct them.
112|Handling sensitive negotiations|C|g|Negotiating when privacy, emotion or reputation are at stake.
113|Recognizing power dynamics|X|c|Seeing who holds power in a situation and how it shapes the outcome.
114|Managing competing interests|J|r|Holding several parties' interests in balance over time.
115|Reaching agreements under uncertainty|C|r|Making deals that still work when the future is unclear.
116|Rebuilding cooperation|T|g|Getting people working together again after a breakdown.
117|Managing cross cultural negotiations|C|c|Negotiating effectively across languages, cultures and norms.
118|Resolving interpersonal disputes|C|g|Settling disputes between individuals fairly and calmly.
119|Understanding nonverbal communication|C|p|Reading and using body language, tone and silence.
120|Maintaining relationships during disagreement|T|g|Disagreeing firmly while keeping the relationship intact.
@ Core: Leadership and human coordination > *
121|Leadership|L|g|Setting direction and getting people to follow it willingly.
122|Team motivation|L|g|Keeping a team energised and committed to its goals.
123|Inspiring confidence|L|s|Making people believe the plan, and the team, can succeed.
124|Delegating responsibility|L|r|Handing real responsibility to others and supporting them in it.
125|Developing people|H|g|Helping people build skills, confidence and careers.
126|Mentoring|H|g|Guiding someone's growth through experience and an ongoing relationship.
127|Coaching|H|g|Helping people improve through questions, feedback and practice.
128|Managing interpersonal dynamics|L|c|Handling the relationships and frictions inside a team.
129|Creating team accountability|L|r|Building a team where people hold themselves and each other to commitments.
130|Recognizing individual strengths|H|c|Seeing what each person does best and putting it to use.
131|Managing organizational change|L|g|Leading people through restructuring, new systems or new ways of working.
132|Leading during crises|K|p|Taking charge and keeping people functioning during a crisis.
133|Building shared purpose|L|g|Giving a group a common reason for the work that they believe in.
134|Making unpopular decisions|L|r|Taking necessary decisions that people will dislike, and explaining them.
135|Managing morale|L|g|Noticing and lifting a team's spirits, especially in hard periods.
136|Developing future leaders|H|g|Preparing people to take over leadership roles.
137|Coordinating multidisciplinary teams|L|a|Getting specialists from different fields to work as one team.
138|Creating a culture of trust|L|g|Building a workplace where people trust each other and their leaders.
139|Resolving team dysfunction|L|g|Diagnosing and fixing what stops a team from working well.
140|Taking responsibility for collective outcomes|A|r|Answering for what the whole team delivers, not only your part.
@ Core: Context, culture and interpretation > *
141|Contextual understanding|X|c|Understanding the background that gives facts their meaning.
142|Situational awareness|X|p|Keeping track of what is happening around you and what may happen next.
143|Cultural intelligence|S|c|Adapting effectively to people from different cultures.
144|Understanding local customs|X|c|Knowing the practices and expectations of a particular place.
145|Interpreting social context|X|c|Reading what a social situation expects of you.
146|Recognizing implicit expectations|X|c|Picking up expectations nobody has spelled out.
147|Understanding historical context|X|c|Knowing how past events shape the present situation.
148|Recognizing subtle behavioral changes|X|p|Noticing small changes in how a person or group behaves.
149|Understanding institutional dynamics|X|c|Knowing how an organisation really works, beyond its org chart.
150|Interpreting conflicting information|V|a|Working out what is true when sources disagree.
151|Recognizing social consequences|S|c|Seeing how an action will affect relationships and communities.
152|Understanding environmental constraints|X|c|Knowing the physical, legal and resource limits of a setting.
153|Adapting to unfamiliar situations|D|c|Becoming effective quickly in situations you have not seen before.
154|Connecting information across disciplines|X|a|Combining knowledge from several fields into one decision.
155|Understanding why a problem matters to people|X|c|Grasping what is at stake for the people who have the problem.
156|Recognizing hidden dependencies|X|a|Seeing the links between parts of a system that are not documented.
157|Interpreting organizational politics|X|c|Understanding the alliances and interests that shape decisions.
158|Understanding community needs|S|c|Knowing what a community actually needs, from its own point of view.
159|Identifying unintended effects|X|a|Spotting effects of a change that nobody planned for.
160|Making sense of complex real world situations|X|c|Building a working picture of a messy situation with many actors.
@ Core: Verification, investigation and oversight > *
161|Independent verification|V|r|Checking work or claims independently so others can rely on the result.
162|Fact checking|V|a|Confirming facts against primary sources and people.
163|Investigative reasoning|V|a|Building and testing explanations from evidence.
164|Detecting inconsistencies|V|a|Noticing where accounts, data or documents do not fit together.
165|Recognizing suspicious behavior|V|c|Spotting behaviour that suggests deception, fraud or threat.
166|Assessing authenticity|V|a|Judging whether a document, item, image or claim is genuine.
167|Validating evidence|V|r|Confirming that evidence is sound enough to rely on.
168|Evaluating source credibility|V|a|Judging how far a source can be trusted.
169|Identifying subtle errors|V|a|Catching plausible-looking mistakes that automated checks miss.
170|Challenging unsupported conclusions|V|a|Pushing back on conclusions the evidence does not support, including AI output.
171|Conducting independent inspections|V|p|Inspecting in person, independently of the party being inspected.
172|Investigating unexpected incidents|V|p|Finding out what happened and why after something goes wrong.
173|Validating real world outcomes|V|p|Confirming that the intended effect actually happened in the world.
174|Reviewing safety critical decisions|V|l|Reviewing decisions where errors could injure or kill.
175|Identifying conflicts of interest|V|r|Spotting when someone's interests could bias their judgment.
176|Recognizing fraudulent activity|V|a|Detecting deliberate deception for gain.
177|Evaluating professional competence|V|r|Judging whether a person or provider is competent to do the work.
178|Assessing the reliability of evidence|V|a|Judging how much weight a piece of evidence can bear.
179|Identifying manipulation|V|a|Recognising attempts to deceive or steer people, data or systems.
180|Documenting defensible findings|V|r|Recording findings so they hold up to challenge.
@ Core: Physical and real world intervention > *
181|Physical dexterity|P|p|Skilled, controlled use of hands and body.
182|Fine motor control|P|p|Precise small movements of the hands and fingers.
183|Handling unpredictable physical environments|P|p|Working safely where the physical setting keeps changing.
184|Emergency intervention|K|p|Acting physically and immediately to stop harm.
185|Manual troubleshooting|P|p|Finding and fixing faults with your hands and tools.
186|Physical inspection|P|p|Examining things in person to judge their condition.
187|Caring for injured people|P|p|Giving hands-on care to people who are hurt.
188|Operating in hazardous environments|P|p|Working where heat, height, chemicals or confined space create danger.
189|Handling delicate materials|P|p|Working with fragile, valuable or dangerous materials without damage.
190|Responding to unexpected equipment failure|D|p|Keeping things safe and running when equipment fails without warning.
191|Performing complex physical procedures|P|p|Carrying out demanding hands-on procedures with many steps.
192|Adapting physical techniques to individuals|P|p|Adjusting hands-on technique to a person's body and needs.
193|Navigating changing environments|P|p|Moving and working safely through settings that change around you.
194|Managing physical safety|K|p|Keeping people physically safe at work or in your care.
195|Recognizing physical distress|P|p|Noticing physical signs that a person or animal is in trouble.
196|Coordinating hands on work|L|p|Organising several people doing physical work at the same time.
197|Performing delicate repairs|P|p|Repairing precise or fragile things without causing damage.
198|Responding to emergencies|K|p|Acting quickly and effectively when an emergency happens.
199|Assessing physical conditions|P|p|Judging the state of a body, structure, machine or site.
200|Making real time physical interventions|P|p|Intervening physically in the moment to change an outcome.
@ Healthcare and medicine > Medicine; Hospital administration; Public health
201|Clinical empathy|E|s|Understanding a patient's experience and using that understanding in care.
202|Patient reassurance|E|s|Helping patients feel safe and informed about their care.
203|Bedside judgment|Q|p|Clinical judgment formed by examining and talking to the patient in person.
204|Recognizing subtle changes in patient condition|Q|p|Noticing early, small signs that a patient is getting better or worse.
205|Interpreting symptoms in personal context|Q|c|Reading symptoms in light of a patient's life, history and circumstances.
206|Shared decision making with patients|C|l|Deciding on treatment together with the patient, based on their values.
207|Informed consent conversations|C|l|Making sure a patient understands the risks and choices before agreeing.
208|Managing family expectations|T|g|Keeping families informed and realistic about care and outcomes.
209|Ethical treatment decisions|J|l|Making treatment decisions that respect ethics, law and the patient's wishes.
210|Emergency clinical intervention|K|p|Acting clinically and immediately when a patient's life is at risk.
211|Recognizing unusual patient responses|Q|p|Noticing when a patient reacts to treatment in an unexpected way.
212|Communicating difficult diagnoses|C|s|Breaking serious news to patients with honesty and compassion.
213|Coordinating multidisciplinary care|L|a|Bringing different clinicians together around one patient's care.
214|Understanding patient history beyond recorded data|X|c|Knowing the parts of a patient's story the records do not capture.
215|Advocating for vulnerable patients|S|r|Speaking up for patients who cannot fully speak for themselves.
@ Nursing and elderly care > Nursing; Childcare and eldercare
216|Personal care empathy|E|p|Bringing warmth and respect to intimate personal care.
217|Recognizing nonverbal signs of discomfort|E|p|Noticing pain or discomfort in people who cannot or do not say it.
218|Supporting patient dignity|E|p|Protecting a person's dignity and privacy during care.
219|Physical assistance with daily activities|P|p|Helping people wash, dress, eat and move safely.
220|Responding to sudden deterioration|K|p|Acting fast when a person's condition suddenly worsens.
221|Family communication|C|g|Keeping families informed, involved and supported.
222|End of life support|E|p|Caring for dying people and their families with comfort and dignity.
223|Recognizing neglect or abuse|V|l|Spotting signs that someone is being neglected or abused, and acting on them.
224|Adapting care to individual behavior|P|p|Adjusting care to each person's habits, moods and abilities.
225|Building trust with dependent patients|T|g|Earning the trust of people who depend on you for daily care.
@ Mental health and psychology > Mental health
226|Therapeutic rapport|T|g|Building the working relationship that makes therapy effective.
227|Trauma sensitive communication|C|s|Communicating in ways that avoid retraumatising people.
228|Recognizing emotional patterns|E|c|Seeing recurring emotional patterns in a person's life and behaviour.
229|Managing therapeutic boundaries|A|r|Keeping the professional limits that protect a therapeutic relationship.
230|Responding to psychological crises|K|l|Acting safely and effectively when someone is in acute psychological crisis.
231|Understanding personal histories|X|c|Understanding how a person's past shapes their present difficulties.
232|Building client confidence|T|g|Helping clients believe that change is possible for them.
233|Recognizing self reported and observed discrepancies|V|p|Noticing when what someone says differs from what you observe.
234|Managing sensitive disclosures|T|l|Handling confidential or distressing disclosures safely and lawfully.
235|Supporting behavioral change|H|g|Helping people change habits and behaviour over time.
@ Dentistry and clinical procedures > Dentistry
236|Patient anxiety management|E|p|Calming anxious patients before and during procedures.
237|Fine motor precision|P|p|Exceptionally precise hand movements under magnification or in tight spaces.
238|Adapting procedures to individual anatomy|P|p|Adjusting a procedure to the particular body in front of you.
239|Recognizing unexpected complications|Q|p|Spotting complications as they begin during a procedure.
240|Explaining treatment risks|C|l|Explaining the risks of a treatment so patients can decide.
241|Managing patient discomfort|P|p|Keeping patients as comfortable as possible during treatment.
242|Making intraoperative decisions|Q|l|Deciding on the spot during a procedure when the plan no longer fits.
243|Maintaining patient confidence|T|g|Keeping a patient's trust through a long or difficult treatment.
244|Responding to procedural complications|K|p|Handling complications safely when they occur.
245|Assessing individual treatment suitability|Q|l|Judging whether a treatment is right for this patient.
@ Pharmaceutical and biotechnology > Pharmaceutical research; Biotechnology; Clinical trials; Pharmacy
246|Research integrity|A|r|Conducting and reporting research honestly and rigorously.
247|Experimental judgment|Q|a|Deciding which experiments to run and how to read the results.
248|Investigating unexpected biological results|V|a|Finding out why a biological experiment behaved unexpectedly.
249|Interpreting anomalous laboratory findings|V|a|Deciding whether an anomaly is an error or a discovery.
250|Evaluating clinical significance|Q|a|Judging whether a result matters for patients, not only statistically.
251|Ethical research oversight|J|l|Overseeing research so participants are protected.
252|Assessing patient safety risks|K|l|Identifying and weighing risks to patients in research and treatment.
253|Validating experimental protocols|V|r|Checking that an experimental protocol will produce reliable answers.
254|Making research tradeoffs|J|a|Choosing between speed, cost, rigour and risk in research.
255|Evaluating biological uncertainty|Q|a|Judging how much is unknown in a biological system and planning for it.
@ Laboratory science and diagnostics > Laboratory science
256|Sample integrity judgment|V|p|Judging whether a sample is fit to test.
257|Investigating contamination|V|p|Tracing the source of contamination in a lab or process.
258|Troubleshooting experimental failures|V|p|Finding out why an experiment or assay failed.
259|Recognizing abnormal test patterns|V|a|Spotting unusual patterns in test results.
260|Evaluating result plausibility|Q|a|Judging whether a result makes sense for this patient or sample.
261|Independent laboratory validation|V|r|Confirming results independently before they are released.
262|Handling unusual specimens|P|p|Processing specimens that do not fit standard procedures.
263|Assessing instrument reliability|V|p|Judging whether an instrument can be trusted right now.
264|Maintaining quality accountability|A|l|Answering for the quality system of a lab.
265|Investigating unexplained deviations|V|a|Finding the cause of deviations from expected results.
@ Education and teaching > School teaching; Higher education; Education technology; Corporate learning
266|Recognizing individual learning difficulties|H|c|Noticing when and why a particular learner is struggling.
267|Motivating disengaged students|H|g|Re-engaging learners who have switched off.
268|Building student confidence|H|g|Helping learners believe they can succeed.
269|Understanding developmental needs|H|c|Knowing what a learner needs at their stage of development.
270|Managing classroom dynamics|L|p|Keeping a group of learners focused, safe and working together.
271|Resolving student conflicts|C|g|Settling disputes between students fairly.
272|Recognizing learning disabilities|H|l|Spotting signs of a learning disability and getting the right support.
273|Mentoring personal development|H|g|Guiding a learner's growth beyond the subject itself.
274|Adapting teaching to emotional states|H|s|Changing how you teach to fit how learners feel.
275|Building intellectual curiosity|H|g|Making learners want to find things out for themselves.
@ Recruitment and human resources > Recruitment; Human resources
276|Understanding candidate motivations|C|c|Learning what a candidate really wants from a job.
277|Evaluating interpersonal compatibility|J|c|Judging how well people will work together.
278|Assessing professional integrity|V|r|Judging whether a person is honest and principled at work.
279|Managing sensitive employment conversations|C|s|Handling conversations about performance, dismissal or personal issues.
280|Resolving workplace disputes|C|g|Settling conflicts between employees fairly and lawfully.
281|Understanding organizational culture|X|c|Knowing the values and habits that really drive an organisation.
282|Recognizing discrimination|V|l|Spotting unfair treatment based on protected characteristics.
283|Conducting fair candidate assessments|J|l|Assessing candidates consistently and without bias.
284|Managing employee trust|T|g|Keeping employees' trust in the organisation and its processes.
285|Supporting difficult career transitions|H|g|Helping people through redundancy, role change or career moves.
@ Software and technology > Software development; Artificial intelligence engineering; IT infrastructure and cloud computing; Data science and analytics; Telecommunications
286|Understanding ambiguous business requirements|X|c|Working out what the business really needs from vague requests.
287|Making architecture tradeoffs|Q|r|Choosing system designs that balance cost, risk and flexibility.
288|Recognizing systemic risk|K|a|Seeing risks that come from how parts of a system interact.
289|Owning production incidents|K|r|Taking charge when a live system fails, and seeing it through.
290|Evaluating real user consequences|J|c|Judging what a technical change will mean for the people using it.
291|Managing technical debt|Q|a|Deciding when to fix shortcuts and when to live with them.
292|Coordinating complex integrations|L|a|Getting many systems and teams to work together.
293|Challenging unsafe implementations|A|r|Pushing back on designs or code that put users or data at risk.
294|Prioritizing competing engineering needs|J|a|Choosing between features, fixes and infrastructure work.
295|Taking responsibility for system reliability|A|r|Answering for whether a system stays up and works correctly.
@ UX, product and design > UX/UI and product design
296|Understanding unmet user needs|X|c|Finding needs users have that no product meets yet.
297|Conducting empathetic user research|E|g|Researching users in ways that earn honest, useful answers.
298|Recognizing usability friction|V|c|Noticing where people struggle with a product.
299|Interpreting user behavior|X|a|Understanding why users behave the way they do.
300|Evaluating accessibility in context|V|c|Judging whether a product works for disabled people in real situations.
301|Exercising aesthetic judgment|R|c|Applying aesthetic judgment to design decisions.
302|Resolving conflicting stakeholder needs|C|g|Finding a design that satisfies stakeholders who want different things.
303|Understanding product consequences|J|a|Seeing how a product decision affects users and the business.
304|Making experience tradeoffs|R|r|Choosing what to simplify or leave out of an experience.
305|Identifying problems users cannot articulate|X|c|Uncovering problems users feel but cannot describe.
@ Cybersecurity and digital safety > Cybersecurity; Trust, safety and content integrity
306|Incident command|K|r|Directing the response to a security incident.
307|Adversarial reasoning|V|a|Thinking like an attacker to find weaknesses first.
308|Understanding attacker motivations|X|c|Understanding why someone would attack, to predict how.
309|Investigating ambiguous threats|V|a|Investigating signals that may or may not be an attack.
310|Coordinating crisis response|L|r|Coordinating teams, partners and communications during a crisis.
311|Making risk acceptance decisions|A|l|Deciding, with authority, which risks the organisation will accept.
312|Assessing business impact|J|a|Judging how an incident or risk will affect the business.
313|Managing sensitive disclosures|T|l|
314|Handling security incidents under pressure|K|r|Making sound security decisions during a live incident.
315|Taking responsibility for security decisions|A|r|Answering for the security choices you make or approve.
@ Finance, accounting and banking > Accounting; Banking; Investment management; Financial advisory
316|Professional skepticism|V|r|Questioning evidence and explanations instead of taking them at face value.
317|Investigating unusual transactions|V|a|Looking into transactions that do not fit the normal pattern.
318|Assessing financial credibility|V|a|Judging whether a person or business is financially trustworthy.
319|Understanding client circumstances|X|c|Knowing a client's situation, goals and constraints.
320|Evaluating business viability|Q|a|Judging whether a business can survive and grow.
321|Explaining financial consequences|C|r|Making clear what a financial decision will mean for someone.
322|Managing conflicts of interest|A|l|Disclosing and handling conflicts so clients are protected.
323|Exercising fiduciary judgment|A|l|Making decisions in a client's best interest, as the law requires.
324|Making defensible financial recommendations|A|r|Giving financial advice you can justify to clients and regulators.
325|Taking responsibility for financial controls|A|l|Answering for the controls that keep money safe and records accurate.
@ Insurance > Insurance; Health insurance and benefits
326|Complex claims assessment|Q|a|Assessing claims that are large, unusual or disputed.
327|Evaluating exceptional circumstances|J|c|Judging cases that the policy wording did not anticipate.
328|Understanding claimant hardship|E|c|Understanding how a loss is affecting the person claiming.
329|Investigating disputed claims|V|a|Finding out the facts when a claim is contested.
330|Assessing ambiguous evidence|V|a|Weighing evidence that supports more than one conclusion.
331|Managing sensitive claim negotiations|C|g|Negotiating settlements with distressed or angry claimants.
332|Balancing fairness and policy obligations|J|r|Treating claimants fairly within the terms of the policy.
333|Making defensible coverage decisions|A|r|Deciding coverage in a way that stands up to challenge.
334|Handling fraud investigations|V|l|Investigating suspected insurance fraud lawfully and fairly.
335|Communicating difficult claim outcomes|C|s|Explaining declined or reduced claims with care.
@ Law and legal services > Legal services; Compliance; Private investigation and due diligence
336|Legal interpretation|Q|a|Working out what the law means for a particular situation.
337|Advocacy|C|l|Representing a client's case persuasively before others.
338|Negotiating settlements|C|g|Negotiating the resolution of legal disputes.
339|Evaluating conflicting testimony|V|c|Weighing witness accounts that disagree.
340|Understanding client objectives|X|c|Knowing what a client really wants from a legal matter.
341|Exercising legal ethics|A|l|Following the ethical rules that bind lawyers.
342|Managing confidential relationships|T|l|Protecting privileged and confidential client relationships.
343|Evaluating witness credibility|V|p|Judging whether a witness is reliable and truthful.
344|Making litigation strategy decisions|J|r|Deciding how to pursue or defend a legal case.
345|Taking professional responsibility for legal advice|A|l|Answering, as a licensed lawyer, for the advice you give.
@ Construction and architecture > Construction; Architecture; Civil engineering; Urban planning and housing
346|On site risk judgment|K|p|Judging hazards on a working site as conditions change.
347|Interpreting physical site conditions|X|p|Reading what the ground, structure and surroundings tell you.
348|Coordinating trades|L|p|Sequencing and coordinating different trades on site.
349|Recognizing structural irregularities|V|p|Spotting signs that a structure is not as it should be.
350|Managing construction disputes|C|g|Resolving disputes between clients, contractors and suppliers.
351|Making safety interventions|K|p|Stopping or changing work on site to prevent harm.
352|Adapting designs to real site constraints|Q|p|Changing designs to fit what the site actually allows.
353|Handling unexpected material conditions|D|p|Dealing with materials that behave or arrive differently than planned.
354|Coordinating inspections|L|l|Arranging and managing the inspections a project requires.
355|Taking responsibility for construction quality|A|l|Answering for the quality and safety of the finished building.
@ Manufacturing and industrial operations > Manufacturing; Industrial engineering; Chemicals and process industries; Automotive
356|Diagnosing unusual equipment failures|V|p|Finding the cause of equipment failures nobody has seen before.
357|Physical production troubleshooting|P|p|Fixing production problems on the line by hand.
358|Recognizing unsafe operating conditions|K|p|Noticing when a process or machine has become unsafe.
359|Coordinating emergency shutdowns|K|p|Bringing operations to a safe stop in an emergency.
360|Assessing material defects|V|p|Judging whether material flaws make a part unusable.
361|Managing production exceptions|D|a|Handling orders, faults and changes the system was not set up for.
362|Supervising hazardous processes|A|p|Overseeing dangerous processes and stopping them when needed.
363|Evaluating supplier quality|V|r|Judging whether a supplier's parts and processes meet requirements.
364|Responding to unexpected system behavior|D|p|Acting safely when automated systems behave unexpectedly.
365|Taking responsibility for operational safety|A|l|Answering for the safety of a plant or operation.
@ Energy and utilities > Energy and utilities; Water and wastewater
366|Emergency grid intervention|K|p|Acting to keep the grid or network safe during emergencies.
367|Evaluating infrastructure risk|Q|a|Judging the risk that infrastructure will fail and the impact if it does.
368|Coordinating outage responses|L|p|Coordinating crews and communication during service outages.
369|Managing environmental consequences|K|r|Handling the environmental effects of operations and incidents.
370|Inspecting hazardous installations|V|p|Inspecting dangerous installations in person.
371|Making safety critical operational decisions|A|l|Making operational decisions where errors could cause serious harm.
372|Coordinating field technicians|L|p|Directing technicians working across many sites.
373|Responding to unpredictable failures|D|p|Dealing with failures that do not follow known patterns.
374|Managing public safety concerns|K|r|Responding to public worries about safety credibly.
375|Taking responsibility for service continuity|A|r|Answering for keeping essential services running.
@ Agriculture and food production > Agriculture; Food production
376|Recognizing crop stress in context|Q|p|Seeing signs that crops are under stress, given local conditions.
377|Interpreting local environmental conditions|X|p|Reading the local weather, soil and ecosystem.
378|Managing livestock welfare|P|p|Keeping animals healthy, safe and well cared for.
379|Evaluating food safety risks|V|l|Judging risks that food could make people ill.
380|Making seasonal decisions under uncertainty|J|r|Deciding when to plant, treat or harvest without knowing the weather.
381|Responding to unpredictable weather|D|p|Changing plans and protecting crops or animals when weather turns.
382|Assessing soil and crop conditions|P|p|Judging soil and crop condition in the field.
383|Managing animal health interventions|P|p|Treating and handling sick or injured animals.
384|Evaluating food quality|R|p|Judging food quality through taste, smell, look and feel.
385|Coordinating local agricultural communities|S|g|Bringing farmers and local groups together around shared needs.
@ Logistics and supply chain > Logistics; Supply chain management; Maritime and ports
386|Resolving unexpected delivery failures|D|a|Fixing deliveries that have gone wrong.
387|Negotiating supplier disputes|C|g|Settling disputes with suppliers while keeping supply flowing.
388|Managing crisis procurement|K|a|Sourcing what is needed urgently when normal supply fails.
389|Assessing supplier credibility|V|a|Judging whether a supplier can deliver what it promises.
390|Coordinating physical recovery operations|L|p|Organising people and equipment to recover from disruptions.
391|Understanding geopolitical disruption|X|c|Understanding how political events will affect supply.
392|Making allocation decisions during shortages|J|r|Deciding who gets scarce supply when there is not enough.
393|Managing customer consequences|K|r|Handling the effects of supply problems on customers.
394|Coordinating cross border exceptions|L|a|Resolving shipments stuck between countries' rules.
395|Taking responsibility for supply continuity|A|r|Answering for keeping supply flowing.
@ Aviation and transportation > Aviation; Transportation
396|Emergency decision making|K|r|Making fast, sound decisions in an emergency.
397|Situational awareness|X|p|
398|Passenger reassurance|E|p|Keeping passengers calm and informed during disruption.
399|Physical safety intervention|K|p|Acting physically to protect passengers and crew.
400|Managing unexpected operational disruptions|D|a|Keeping operations running when plans fall apart.
401|Coordinating emergency procedures|L|p|Leading people through emergency procedures.
402|Assessing unusual equipment behavior|V|p|Judging whether unusual equipment behaviour is dangerous.
403|Managing passenger conflicts|C|p|Defusing conflicts between passengers or with staff.
404|Evaluating operational risk|J|a|Judging the risks of an operation before and during it.
405|Taking responsibility for safety critical decisions|A|l|Answering for decisions where lives are at stake.
@ Hospitality and tourism > Hospitality; Tourism and travel; Restaurants and food services
406|Personalized guest care|E|p|Tailoring service to each guest's needs and preferences.
407|Reading guest expectations|X|c|Sensing what a guest expects, often before they say it.
408|Managing difficult customers|C|p|Handling demanding or upset customers calmly.
409|Resolving service failures|D|a|Putting things right when service goes wrong.
410|Understanding cultural preferences|S|c|Knowing how guests from different cultures like to be served.
411|Handling sensitive complaints|C|s|Responding to serious or personal complaints with tact.
412|Creating memorable experiences|R|p|Turning a visit into an experience people remember.
413|Managing unexpected guest needs|D|p|Meeting needs nobody planned for.
414|Providing genuine personal attention|E|s|Giving guests real, personal attention, not scripted service.
415|Recovering customer trust|T|g|Winning back customers after a bad experience.
@ Sales and business development > Sales; Customer success; E-commerce; Retail
416|Understanding buyer motivations|X|c|Learning what really drives a buyer's decision.
417|Building commercial trust|T|g|Earning the trust that makes buyers commit.
418|Negotiating complex deals|C|g|Negotiating deals with many parties, terms and risks.
419|Managing stakeholder relationships|T|g|Keeping many stakeholders in a deal or account aligned.
420|Recognizing hidden objections|C|c|Spotting the real reason a buyer is hesitating.
421|Navigating procurement politics|X|c|Working through the internal politics of a buying organisation.
422|Managing high stakes conversations|C|g|Leading conversations where a lot depends on the outcome.
423|Building long term partnerships|T|g|
424|Understanding customer business models|X|a|Knowing how a customer's business makes money.
425|Taking responsibility for commercial commitments|A|r|Answering for the promises made to customers.
@ Marketing, media and entertainment > Digital marketing; Advertising; SEO and search; Journalism and publishing; Film and entertainment; Photography; Music and audio; Arts, culture and heritage; Fashion and textiles
426|Understanding cultural relevance|S|c|Knowing what matters to a culture right now.
427|Recognizing audience sentiment|X|a|Sensing how an audience feels about a brand, story or work.
428|Original creative direction|R|c|
429|Building brand authenticity|S|s|Making a brand feel honest and true to what it does.
430|Managing public perception|T|r|Shaping and protecting how the public sees a person or organisation.
431|Evaluating cultural sensitivity|S|c|Judging whether content could offend or exclude people.
432|Creating emotionally resonant narratives|R|s|Telling stories that make people feel something.
433|Recognizing reputational risks|K|c|Spotting what could damage a reputation before it happens.
434|Understanding audience identity|S|c|Knowing who an audience is and how they see themselves.
435|Making editorial judgment calls|A|r|Deciding what to publish and how, and answering for it.
@ Government and public administration > Government and public administration; Elections and democracy; Diplomacy and international relations
436|Public interest judgment|J|l|Deciding what best serves the public, not only a single group.
437|Understanding community needs|S|c|
438|Managing public complaints|C|r|Handling complaints from the public fairly and openly.
439|Exercising administrative discretion|Q|l|Using the discretion an official role allows, fairly and lawfully.
440|Balancing competing public interests|J|l|Weighing the interests of different public groups.
441|Maintaining democratic accountability|A|l|Keeping public decisions answerable to citizens and their representatives.
442|Handling vulnerable populations|E|r|Serving people at risk with extra care and protection.
443|Making defensible policy decisions|A|r|Making policy choices you can justify with evidence.
444|Resolving public disputes|C|l|Settling disputes between citizens and public bodies.
445|Taking responsibility for public consequences|A|l|Answering for what public decisions do to people.
@ Emergency services and public safety > Emergency services; Public safety; Military and defense
446|Crisis leadership|K|p|Leading people through a crisis on the ground.
447|Rapid physical intervention|K|p|Acting physically, immediately, to save life or prevent harm.
448|Assessing immediate threats|K|p|Judging in seconds how dangerous a situation is.
449|Managing panic|E|p|Calming frightened people so they can act safely.
450|Coordinating rescue operations|L|p|Organising rescuers, equipment and information during a rescue.
451|Making decisions with incomplete information|J|r|
452|Protecting vulnerable individuals|K|p|Keeping the most vulnerable people safe in an emergency.
453|Recognizing dangerous environmental changes|K|p|Noticing when fire, water, structures or weather turn dangerous.
454|Managing human casualties|K|p|Triage and care for casualties at an incident.
455|Taking responsibility during emergencies|A|r|Answering for decisions made in an emergency.
@ Police, investigation and security > Public safety; Private investigation and due diligence; Legal services
456|Interviewing witnesses|V|p|Getting accurate accounts from witnesses.
457|Evaluating testimony|V|c|Judging how much weight a statement deserves.
458|Recognizing deceptive behavior|V|p|Spotting signs that someone is lying or hiding something.
459|Investigating contradictory evidence|V|a|Resolving evidence that points in different directions.
460|Exercising proportional judgment|J|l|Using no more force or intrusion than a situation requires.
461|Managing community trust|S|g|Keeping the trust of the community you serve.
462|De-escalating dangerous encounters|K|p|Calming confrontations that could turn violent.
463|Protecting individual rights|A|l|Making sure people's legal rights are respected.
464|Preserving evidence integrity|V|l|Keeping evidence intact and its chain of custody unbroken.
465|Making accountable enforcement decisions|A|l|Making enforcement decisions you can answer for.
@ Scientific research > Scientific research; Higher education
466|Developing research questions|R|a|Asking questions worth researching.
467|Recognizing unexpected discoveries|R|c|Noticing when an odd result is actually a discovery.
468|Challenging established assumptions|R|a|Testing what a field takes for granted.
469|Interpreting anomalous findings|V|a|Working out what a surprising result means.
470|Assessing methodological limitations|V|a|Judging what a study's methods can and cannot show.
471|Exercising research integrity|A|r|Conducting research honestly, from design to publication.
472|Designing meaningful experiments|Q|a|Designing experiments that can answer the question.
473|Understanding scientific uncertainty|Q|a|Knowing how sure the evidence allows you to be.
474|Evaluating research significance|Q|a|Judging whether findings matter, and to whom.
475|Taking responsibility for published findings|A|r|Answering for the findings you publish.
@ Environmental and conservation work > Environmental services; International development
476|Understanding local ecosystems|X|p|Knowing how a particular ecosystem works.
477|Recognizing ecological changes|X|p|Noticing changes in an ecosystem over time.
478|Conducting field assessments|P|p|Assessing sites and ecosystems in person.
479|Managing wildlife interventions|P|p|Handling and treating wild animals safely.
480|Resolving community and environmental conflicts|C|g|Settling disputes between communities and conservation goals.
481|Evaluating long term ecological consequences|J|a|Judging what a decision will do to an ecosystem over decades.
482|Making conservation tradeoffs|J|r|Choosing what to protect when not everything can be protected.
483|Managing environmental emergencies|K|p|Responding to spills, fires and other environmental emergencies.
484|Understanding indigenous and local knowledge|S|c|Respecting and learning from indigenous and local knowledge of the land.
485|Taking responsibility for environmental protection|A|l|Answering for protecting the environment in your care.
@ Social work and nonprofit services > Social work; Nonprofit organizations; Childcare and eldercare
486|Understanding vulnerable individuals|E|c|Understanding the needs and risks of people in difficult situations.
487|Building trust with marginalized communities|T|g|Earning the trust of communities that have reason to distrust institutions.
488|Crisis intervention|K|p|Stepping in to help people through an acute crisis.
489|Managing safeguarding concerns|A|l|Acting on concerns that someone is at risk of harm.
490|Coordinating social support|L|a|Bringing services together around a person's needs.
491|Understanding family dynamics|X|c|Seeing how relationships within a family shape a situation.
492|Advocating for individuals|S|r|Speaking up for people to get them what they need.
493|Navigating complex social systems|X|c|Finding a way through benefits, housing, health and legal systems.
494|Managing sensitive disclosures|T|l|
495|Protecting human dignity|S|r|Making sure people are treated with dignity by services and systems.
@ Skilled trades and repair > Skilled trades; Personal services
496|Diagnosing unfamiliar physical faults|V|p|Finding faults in installations or machines you have not seen before.
497|Manual improvisation|D|p|Finding a hands-on fix with the tools and parts available.
498|Adapting repairs to site conditions|P|p|Adjusting repairs to fit the real building or machine.
499|Working in confined environments|P|p|Working safely in tight, awkward or enclosed spaces.
500|Recognizing unsafe installations|V|p|Spotting installations that put people at risk.
501|Fine motor precision|P|p|
502|Handling unusual materials|P|p|Working with materials that need special care or technique.
503|Responding to unexpected failures|D|p|Dealing with failures that happen mid-job.
504|Making physical quality judgments|V|p|Judging the quality of physical work by eye and hand.
505|Taking responsibility for completed work|A|r|Answering for the work you finished, after you leave.
@ Human authenticity and identity > *
506|Personal authenticity|S|s|Being recognisably yourself in your work.
507|Authentic self expression|R|s|Expressing your own experience and views in your work.
508|Personal artistic identity|R|s|A creative identity that audiences recognise as yours.
509|Building a recognizable reputation|T|r|Becoming known for something specific over time.
510|Representing lived experience|S|s|Speaking from experiences you have actually lived.
511|Expressing personal conviction|C|s|Standing visibly for what you believe.
512|Demonstrating personal commitment|T|r|Showing through effort and sacrifice that you are committed.
513|Maintaining cultural identity|S|c|Keeping and expressing a cultural identity in your work.
514|Sharing first hand experience|C|s|Telling others what you saw and did yourself.
515|Establishing personal credibility|T|r|Being believed because of who you are and what you have done.
@ Human presence and physical care > Nursing; Childcare and eldercare; Personal services; Beauty and wellness; Sports and fitness
516|Providing comforting physical presence|E|p|Comforting someone simply by being there with them.
517|Recognizing discomfort through touch|P|p|Feeling pain, tension or discomfort through touch.
518|Supporting physical independence|P|p|Helping people do as much as possible for themselves.
519|Assisting with mobility|P|p|Helping people move, transfer and walk safely.
520|Performing delicate manual procedures|P|p|Carrying out fine hands-on procedures on people.
521|Providing immediate physical reassurance|E|p|Calming someone through presence and touch in the moment.
522|Managing unpredictable physical interactions|P|p|Staying safe when a person's physical behaviour is unpredictable.
523|Protecting physical dignity|E|p|Protecting a person's privacy and dignity during physical care.
524|Recognizing changes in physical behavior|P|p|Noticing changes in how someone moves, eats or sleeps.
525|Providing hands on assistance|P|p|Giving practical, physical help where it is needed.
@ Social legitimacy and public accountability > Government and public administration; Elections and democracy; Nonprofit organizations; Cross-industry AI oversight
526|Representing affected communities|S|l|Speaking for the people a decision affects, with their mandate.
527|Exercising delegated authority|A|l|Using authority that an institution or law has given to you.
528|Providing accountable professional approval|A|l|Approving work so that you are formally answerable for it.
529|Explaining decisions to affected people|C|r|Explaining decisions to the people they affect, in terms they understand.
530|Defending decisions publicly|A|r|Standing up for decisions in public and under challenge.
531|Participating in democratic processes|S|l|Taking part in the processes through which communities govern themselves.
532|Establishing procedural fairness|J|l|Making sure processes are fair and seen to be fair.
533|Managing public trust|T|r|Keeping the public's confidence in an institution.
534|Recognizing unequal consequences|J|c|Seeing when a decision falls harder on some groups than others.
535|Taking institutional responsibility|A|l|Answering on behalf of an institution for what it did.
@ Complex real world adaptability > *
536|Improvising under unexpected conditions|D|p|Acting effectively when conditions are not what anyone planned for.
537|Recognizing when standard procedures fail|D|c|Noticing that the procedure no longer fits the situation.
538|Adapting to unfamiliar environments|D|p|Becoming effective quickly in a place or setting you do not know.
539|Managing multiple simultaneous emergencies|K|p|Keeping control when several emergencies happen at once.
540|Coordinating people and physical resources|L|p|Getting people and equipment to the right place at the right time.
541|Solving problems without complete information|D|a|Finding workable solutions while key facts are missing.
542|Making decisions with irreversible consequences|K|r|Deciding when there is no way to undo the result.
543|Recognizing cascading failures|K|a|Seeing how one failure is triggering others.
544|Handling unpredictable human behavior|D|p|Responding safely to people who act in unexpected ways.
545|Recovering from unexpected events|D|a|Getting work, people and systems back on track after a shock.
@ Real estate and property > Real estate; Urban planning and housing
546|Reading neighbourhood character|X|p|Understanding what a neighbourhood is really like to live or work in.
547|Guiding major life purchases|T|g|Helping people through one of the biggest financial decisions of their lives.
548|Negotiating property transactions|C|g|Negotiating price and terms between buyers, sellers and landlords.
549|Assessing property condition in person|P|p|Judging a building's condition by visiting and inspecting it.
550|Managing landlord and tenant disputes|C|g|Resolving disputes over rent, repairs and tenancy rules.
551|Disclosing material defects honestly|A|l|Telling buyers and tenants about problems the law requires you to disclose.
@ Journalism and publishing > Journalism and publishing; Libraries and information
552|Protecting confidential sources|T|r|Keeping the identity of sources safe, even under pressure.
553|Reporting from the scene|P|p|Gathering facts by being present where events happen.
554|Verifying user generated content|V|a|Checking whether photos, videos and posts are what they claim to be.
555|Balancing public interest and privacy|J|r|Deciding when the public's right to know outweighs someone's privacy.
556|Correcting the record|A|r|Publishing corrections openly when you got something wrong.
557|Earning audience trust|T|r|Building a record that makes an audience believe your reporting.
@ Sports, fitness and coaching > Sports and fitness; Personal services
558|Reading athlete readiness|Q|p|Judging whether an athlete is ready to train or compete today.
559|Correcting movement technique|P|p|Seeing and correcting how someone moves to improve performance and prevent injury.
560|Motivating through setbacks|H|g|Keeping people committed after injury, defeat or slow progress.
561|Preventing training injuries|K|p|Spotting overload and unsafe technique before it causes injury.
562|Building team chemistry|L|g|Turning individuals into a team that plays well together.
563|Adapting programmes to the individual|H|c|Fitting training to a person's body, goals and life.
@ Faith and spiritual care > Faith and spiritual care
564|Accompanying people in suffering|E|p|Staying alongside people through suffering without trying to fix it.
565|Leading rituals and ceremonies|S|p|Leading the rituals that mark important moments in people's lives.
566|Respecting diverse beliefs|S|c|Supporting people of any faith or none without imposing your own.
567|Offering moral and spiritual guidance|H|g|Helping people think through questions of meaning and conscience.
@ AI operations and oversight > Cross-industry AI oversight; Artificial intelligence engineering; Trust, safety and content integrity
568|Overseeing automated decisions|A|l|Monitoring automated decisions and stepping in when they go wrong.
569|Evaluating AI output quality|V|a|Judging whether AI output is correct, safe and fit for purpose.
570|Setting human override thresholds|J|r|Deciding when an automated process must hand control to a person.
571|Investigating AI system failures|V|a|Finding out why an AI system produced a harmful or wrong result.
572|Explaining automated decisions to people affected|C|l|Telling people how an automated decision about them was made and how to challenge it.
573|Red teaming AI systems|V|a|Deliberately trying to make an AI system fail, to find weaknesses first.
574|Judging appropriate AI use|J|r|Deciding where AI should and should not be used in a process.
575|Maintaining meaningful human control|A|l|Keeping a person genuinely able to understand, stop and correct an automated system.
@ Veterinary and animal care > Veterinary; Agriculture
576|Handling frightened animals|P|p|Calming and restraining animals safely when they are scared.
577|Reading animal pain signals|P|p|Recognising pain and illness in animals that cannot tell you.
578|Supporting owners through animal loss|E|s|Helping owners through euthanasia decisions and grief.
579|Balancing animal welfare and owner means|J|r|Finding treatment that is right for the animal and possible for the owner.
@ Space and frontier operations > Space and satellites; Mining and resources; Maritime and ports
580|Operating in isolated environments|D|p|Working effectively far from help, support and resupply.
581|Managing irreversible mission decisions|K|r|Making decisions about missions where errors cannot be undone.
582|Coordinating remote teams under delay|L|a|Coordinating people and machines when communication is slow or intermittent.
583|Assessing extreme environment hazards|K|p|Judging dangers in deep mines, at sea, in orbit or in extreme climates.
`;

export interface CapabilitySeed {
  id: string; // stable slug
  num: number; // number in the research brief (546+ = added in this release)
  aliases: number[]; // other brief numbers merged into this record
  name: string;
  family: FamilyCode;
  familyId: string;
  basis: Basis;
  definition: string;
  sections: string[];
  industries: string[]; // role-market industries the capability is specific to ([] = cross-industry)
  indicators: string[];
  relatedCaps: string[];
  aiExposure: 'Low' | 'Moderate' | 'High';
  importanceTier: 'essential' | 'valuable' | 'complementary';
  assessmentMethods: string[];
  developmentMethods: string[];
}

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

// Near-identical wordings in the brief that describe the same capability are merged into one record.
const SAME: Record<string, string> = {
  buildinglongtermpartnerships: 'developinglongtermpartnerships',
  buildingconsensus: 'buildingconsensusbetweenpeople',
  exercisingaestheticjudgment: 'aestheticjudgment',
};
const norm = (s: string) => {
  const k = slugify(s).replace(/-/g, '');
  return SAME[k] ?? k;
};

function parse(): CapabilitySeed[] {
  const out: CapabilitySeed[] = [];
  const byKey = new Map<string, CapabilitySeed>();
  let section = '';
  let inds: string[] = [];
  const combined = `${DATA}\n${EXPANDED_CAPABILITY_DATA}`;
  for (const raw of combined.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('@')) {
      const [s, rest] = line.slice(1).split('>').map((x) => x.trim());
      section = s;
      inds = rest === '*' ? [] : rest.split(';').map((x) => x.trim()).filter(Boolean);
      continue;
    }
    const [n, name, fam, b, def] = line.split('|');
    const key = norm(name);
    const prev = byKey.get(key);
    if (prev) {
      prev.aliases.push(Number(n));
      if (!prev.sections.includes(section)) prev.sections.push(section);
      for (const i of inds) if (!prev.industries.includes(i)) prev.industries.push(i);
      continue;
    }
    if (!def) throw new Error(`Capability ${n} "${name}" needs a definition (first occurrence).`);
    const f = FAMILY_BY_CODE.get(fam as FamilyCode);
    if (!f) throw new Error(`Capability ${n}: unknown family ${fam}`);
    const basis = BASIS_CODE[b] ?? 'assist';
    const num = Number(n);
    const id = slugify(name);
    const enriched = deriveCapabilityEnrichment({ id, name, family: f.code, basis, definition: def, num });
    const rec: CapabilitySeed = {
      id,
      num,
      aliases: [],
      name,
      family: f.code,
      familyId: f.id,
      basis,
      definition: def,
      sections: [section],
      industries: [...inds],
      indicators: enriched.indicators,
      relatedCaps: [],
      aiExposure: enriched.aiExposure,
      importanceTier: enriched.importanceTier,
      assessmentMethods: enriched.assessmentMethods,
      developmentMethods: enriched.developmentMethods,
    };
    byKey.set(key, rec);
    out.push(rec);
  }
  const relMap = buildCapabilityRelations(out);
  for (const c of out) {
    c.relatedCaps = relMap.get(c.id) ?? [];
  }
  return out;
}

export const CAPABILITY_SEED: CapabilitySeed[] = parse();
export const CAP_SEED_BY_ID = new Map(CAPABILITY_SEED.map((c) => [c.id, c]));
/** Brief number → capability id (including merged duplicates). */
export const CAP_BY_NUM = new Map<number, string>();
for (const c of CAPABILITY_SEED) {
  CAP_BY_NUM.set(c.num, c.id);
  for (const a of c.aliases) CAP_BY_NUM.set(a, c.id);
}

/** Resolve a capability name (any wording used in the brief) to its record id. */
export function capIdForName(name: string): string | undefined {
  const k = norm(name);
  return CAPABILITY_SEED.find((c) => norm(c.name) === k)?.id;
}
