# Civic Credits: the framework, version 0.1

The Plan to End Poverty names the bodies that would run Civic Credits and the papers they owe. None of those bodies exists yet.
Here ten **simulated** working groups wrote first drafts, so that real lawyers, accountants, economists, workers and shopkeepers
have something exact to correct, and so that LifeLink can run a practice version.

**Every member is invented. No real person or organisation took part, agreed or was consulted. Nothing has been trialled. Nothing
here is legal, tax or money advice.**

## How it fits together
1. `sources/`: copies of the plan's documents, taken 29 December 2026, with links and fingerprints in `sources.json`. The live
   pages are the original. Text by Shareef Ali Rashada; the app's licence does not cover it.
2. `register/conflicts.md`: where the documents disagree. `register/papers.json`: which papers are owed, and by which group.
3. `BRIEF.md`: the rules every group worked under.
4. `groups/`, `minutes/`, `papers/`, `decisions/`, `data/`: what they produced. `decisions/council.json` settles clashes between groups.
5. `review/`: what independent reviewers found.
6. The app reads these files: `node scripts/credits/build.mjs` copies them into `src/modules/credits/content`. Change a number in
   `data/` and the practice town changes with it. Then `python3 scripts/credits/readme.py` rewrites this page.

## What to know first
- As the law group reads it, wages cannot be paid in credits under today's law in Australia or the United States (paper L4).
- Work decides how many credits are created. Public bills, public money and income from common resources decide how many can be
  honoured (paper T3, which has a paragraph for the plan).
- The common pool (papers T7 to T9) has three sources, kept apart: hours in hospitals and schools, what those places do for the town over
  time, and income from what everyone owns. The jobs that common income pays for do not create more credits; those workers
  receive them. `decisions/author.json` holds what the author has decided himself.
- A pilot backed fully by cash tests the machinery. It does not test the plan's main claim (council-8).

## Correct something
Open an issue, or change the file and send a pull request. Say what you do for a living if it bears on the point. A real person's
correction outranks any simulated vote.

## The papers

### Charter, law and decisions

Draft the law the full plan would need, say who may decide what, and say honestly what today's law allows. Simulated: every member is invented, and no real organisation took part.

| | Paper | What it settles |
|---|---|---|
| L1 | [Model Civic Credits Act](papers/law/01-model-civic-credits-act.md) | A plain-words draft of the law the full plan would need. It says what a credit is, who owes it, how pay is protected and how everything can be ended safely. |
| L2 | [Rules of the Civic Credit Authority: board, votes, minutes, removal](papers/law/02-rules-of-the-authority.md) | Who sits on the board, how they are chosen, how they vote, what they must publish and how they can be removed. |
| L3 | [Who may do what: separation of duties](papers/law/03-who-may-do-what.md) | Lists every important task, who does it, who answers for it and who must never do it, so that no one person or office can make credits alone. |
| L4 | [What today's law allows in Australia and the United States](papers/law/04-what-todays-law-allows.md) | Wages cannot be paid in credits under today's general wage law. On our reading, a pilot could run if every wage is paid in money first and the worker then chooses to swap some for credits. A lawyer and the regulators must say so first. |
| L5 | [Agreements: worker, shop, public body](papers/law/05-agreements.md) | Three short model agreements for a pilot that could run under today's law, where wages are paid in money and credits are a free choice. |
| L6 | [Common resources: the clause and the licence](papers/law/06-common-resources.md) | A clause any country could adopt saying that nature's gifts are held for everyone, and a model licence that turns private use of them into money for the reserve. |
| L7 | [Changes to discuss with government](papers/law/07-changes-to-discuss-with-government.md) | The running list of every place where the plan and today's law meet. For each one it names the gap, the ways across, the best practice we advise, and the office to talk to. |

[Members](groups/law.json), [minutes](minutes/law.md), [17 decisions](decisions/law.json)

### Jobs and rates

Lists the jobs that can earn credits, works out what an hour of each is worth, and says how a job is added, changed or moved to credits. Leads on C9, C10 and C11.

| | Paper | What it settles |
|---|---|---|
| R1 | [Register of civic roles](papers/rates/R1-register-of-civic-roles.md) | Lists 56 practice jobs in 12 areas of public benefit and says what a job entry must hold before anyone can book work. |
| R2 | [Credit schedule: what each job pays](papers/rates/R2-credit-schedule.md) | Gives the practice rate in credits for one hour of each of 56 jobs, and says what changes at night, at weekends and for casual work. |
| R3 | [How a rate is worked out (Social Value Benchmark)](papers/rates/R3-how-a-rate-is-worked-out.md) | Sets one way to work out an hourly rate, and shows the full billed price split into the worker's part and the running costs. |
| R4 | [Adding a job or changing a rate](papers/rates/R4-adding-or-changing-a-job.md) | Gives the steps, form and time limits for adding a job, changing a rate, or appealing. |
| R5 | [Unpaid and undervalued work: what earns, what does not](papers/rates/R5-unpaid-and-undervalued-work.md) | Draws the line between work that earns credits, help that is free, and good acts that stay unpaid. |
| R6 | [Moving a public job to credits, step by step (Civic Payroll Board)](papers/rates/R6-moving-a-public-job-to-credits.md) | Sets gates and stop rules for paying public work in credits. In the pilot, no present wage moves. |

[Members](groups/rates.json), [minutes](minutes/rates.md), [11 decisions](decisions/rates.json)

### Proof of work

Decides how a shift is confirmed at the time of work, what is kept about it, and what happens when confirmation fails. The audit group draws and measures the random sample afterwards.

| | Paper | What it settles |
|---|---|---|
| V1 | [How work is confirmed, step by step](papers/verification/01-how-work-is-confirmed.md) | Sets out what happens from the offer of a job to the night the credits are made, who says yes, and how many shifts are checked. |
| V2 | [What counts as one unit of work, by area](papers/verification/02-units-of-work.md) | An hour of agreed work is the unit in all 12 areas. Results are written down beside it, but do not set the pay. |
| V3 | [Supervisor's handbook](papers/verification/03-supervisors-handbook.md) | What a person who confirms shifts does before, during and after the work, in about three minutes a shift. |
| V4 | [When work cannot be confirmed, or is disputed](papers/verification/04-not-confirmed-or-disputed.md) | Says who does what, and by when, if nobody answers, someone says no, or a proof is missing, so that a worker is not left without pay. |
| V5 | [Matching people to work without forcing anyone](papers/verification/05-matching-without-forcing.md) | How people find work, how a place is given fairly, and how the system keeps a "no, thank you" free of any cost. |
| V6 | [Trained, certified and fit: who may do which job](papers/verification/06-trained-certified-and-fit.md) | Two doors stand before every paid job. The person is trained and certified for the task, and fit for it that week. LifeLink teaches, tests, keeps the certificates and asks the issuer. |

[Members](groups/verification.json), [minutes](minutes/verification.md), [12 decisions](decisions/verification.json)

### Treasury and value

Settles what a credit is, who owes what for it, how it is created and ended, what stands behind it, how work and common resources join, and when creation must stop. Members are invented. No real person or organisation took part.

| | Paper | What it settles |
|---|---|---|
| T1 | [How credits are created and retired](papers/treasury/01-how-credits-are-created-and-retired.md) | One rule creates credits, two ways end them, and at each step this paper says who holds what and who owes whom. |
| T2 | [Reserve, 1:1 value and swapping for cash](papers/treasury/02-reserve-parity-and-swapping.md) | What stands behind each credit, who can swap and when, what happens if everyone swaps at once, and how the reserve is refilled. |
| T3 | [Work and common resources: how the two sources of value join](papers/treasury/03-work-and-common-resources.md) | Work decides how many credits are created. Resource income, public bills and public money decide how many can be honoured. This paper joins them in one account. |
| T4 | [Prices and inflation: what the rules can and cannot promise](papers/treasury/04-prices-and-inflation.md) | Creating credits only for real work does not by itself stop prices rising. This paper says why, what does limit the risk, and what is watched. |
| T5 | [The books: how each event is entered, and debt or not](papers/treasury/05-the-books.md) | Shows the entry for each event with sums that balance, and says plainly that a credit is owed by the Authority but is not a loan. |
| T6 | [The yearly limit and the stop rules](papers/treasury/06-yearly-limit-and-stop-rules.md) | How many credits may be promised, who decides, and what happens step by step when a limit is near or crossed. |
| T7 | [Where the credits come from: every source, with broad figures](papers/treasury/07-where-the-credits-come-from.md) | Lists every way that credits can enter the common pool, says who hands over what each time, and gives broad public figures for Australia, Queensland and a town of 30,000. |
| T8 | [The common pool: how it pays in credits](papers/treasury/08-the-common-pool.md) | Rules for a pool that takes in and pays out credits and nothing else, so that every payment can be followed from what everyone owns to a person's bread and back. |
| T9 | [What a hospital or school does for the town over time](papers/treasury/09-what-a-hospital-or-school-does-over-time.md) | Separates the credits that staff earn by the hour from the credits that a hospital or school earns for the whole town over the years, and shows one careful way to count the second kind. |
| M1 | [Media for everyone, and fair pay for the people who make it](papers/treasury/10-media-for-everyone.md) | Lists the deals that open the most media soonest, and a rule that pays makers without prices, ads or tracking. |

[Members](groups/treasury.json), [minutes](minutes/treasury.md), [16 decisions](decisions/treasury.json)

### Clearinghouse and payments

How confirmed work becomes credits in a wallet, how credits are spent and swapped, how every step is written down, and how this sits beside today's payment systems. All members are invented; this is a simulated group.

| | Paper | What it settles |
|---|---|---|
| P1 | [The clearinghouse day: cut-off, checks, creation, settlement](papers/clearinghouse/01-clearinghouse-day.md) | What happens each day and night, at what time, who does it, and what happens when a step fails. Work confirmed by 20:00 is meant to be in the wallet by 06:00. |
| P2 | [The ledger](papers/clearinghouse/02-ledger.md) | The exact rules for writing down every credit, so that a balance can always be worked out again and a changed past can be seen. It is a signed list with three copies, not a blockchain. |
| P3 | [Gateway for employers, shops and public bodies (API)](papers/clearinghouse/03-gateway-api.md) | How another computer system talks to the clearinghouse, in plain words, with the exact messages in data/openapi.yaml. Practice only, with no real server. |
| P4 | [The wallet](papers/clearinghouse/04-wallet.md) | What the wallet shows, what it must never show, how a person gets in without a fingerprint or face scan, and what happens when a phone is lost or shared. |
| P5 | [Fitting into today's payment systems](papers/clearinghouse/05-todays-payment-systems.md) | Which parts of today's Australian and American payment systems a pilot can use, and which it cannot. Credits stay on their own ledger. Only the cash side uses banks. |
| P6 | [Shop handbook](papers/clearinghouse/06-shop-handbook.md) | What a shop does to take credits, refund them, swap them for cash, and stop. Written to be used at the counter. |
| P7 | [Paying without internet or without a phone](papers/clearinghouse/07-no-internet-no-phone.md) | How to pay with no signal, no phone, or neither. Says plainly that spending the same credits twice cannot be fully stopped offline, how small the loss is kept, and who pays for it. |

[Members](groups/clearinghouse.json), [minutes](minutes/clearinghouse.md), [12 decisions](decisions/clearinghouse.json)

### Security

Work out how people could cheat, break or misuse the practice Civic Credits system, what stops them, what is still left open, and what to do when something goes wrong. Defence only.

| | Paper | What it settles |
|---|---|---|
| S1 | [Threat model](papers/security/01-threat-model.md) | Lists 27 ways the practice system could be cheated, broken or used to hurt someone, what stops each one, and what still gets through. |
| S2 | [Security baselines: devices, apps, servers, people](papers/security/02-security-baselines.md) | Sets the least that must be true before a pilot starts, what can wait, and which of the plan's security promises are too big for a small town. |
| S3 | [Keys: who holds them and how they are used](papers/security/03-keys.md) | Says who holds each secret key, how two people approve a night's credits, what happens when a key is lost, and when to move to quantum-ready codes. |
| S4 | [Finding fraud: signals, limits and human review](papers/security/04-finding-fraud.md) | Sixteen simple signals, what a person does with each, and why a signal is never proof. |
| S5 | [When something goes wrong: incident plan](papers/security/05-incident-plan.md) | A plan for the first hour, the first day and the first month after a break-in, theft, leak or serious fault. |
| S6 | [Keeping going: back-ups, outages and disasters](papers/security/06-keeping-going.md) | Says how much may be lost, how fast the service comes back, and how work, shops and help carry on by hand in the meantime. |
| S7 | [Rules for attacking the system, and the first practice attack](papers/security/07-rules-for-attacking-and-first-practice.md) | Rules for people who are asked to break the system so it can be fixed, and the notes of a table-top practice. No software was tested. |

[Members](groups/security.json), [minutes](minutes/security.md), [12 decisions](decisions/security.json)

### Privacy, fairness and dignity

Decides what the framework may know about a person, how one person gets one account without body scans, how people are thanked without being ranked, and which rules a computer may apply. Leads on C18, C19 and C22. All members are invented.

| | Paper | What it settles |
|---|---|---|
| E1 | [Privacy impact assessment](papers/ethics/01-privacy-impact-assessment.md) | What the framework would need to know about a person, who may see it, what could go wrong, and what must be fixed before anyone real takes part. |
| E2 | [Equity and ethics charter](papers/ethics/02-equity-and-ethics-charter.md) | The promises that every other rule must keep, how to test for unfairness, and the locks that stop credits becoming a way to judge people. |
| E3 | [Proving who you are without face or finger scans](papers/ethics/03-proving-who-you-are.md) | How one person gets one account with two trained people, papers or vouching, and a key on their own phone, and what this cannot catch. |
| E4 | [Encouragement without pressure: design rules](papers/ethics/04-encouragement-without-pressure.md) | What the practice app may and may not show, so that people feel thanked and informed but never pushed, ranked or watched. |
| E5 | [Skills badges that belong to the person](papers/ethics/05-skills-badges.md) | How a person gets proof of what they can do, keeps it, shows it to whom they choose, and is never ranked by it. |
| E6 | [Register of automatic rules, and the impact form](papers/ethics/06-register-of-automatic-rules.md) | Every rule that a computer applies by itself, what it may do, what it may never do, and which person answers for it. |
| E7 | [Everyone can use it: access and inclusion](papers/ethics/07-everyone-can-use-it.md) | What must be in place so that people who read little, see little, have no phone, speak another language, live far away or cannot work are treated as full members. |

[Members](groups/ethics.json), [minutes](minutes/ethics.md), [16 decisions](decisions/ethics.json)

### Integrity, audit and putting things right

Decide what counts as a gap, how it is found, what happens next, what the town can see, how to speak up safely, and how a person puts a wrong right. Simulated: every member is invented.

| | Paper | What it settles |
|---|---|---|
| A1 | [Integrity rulebook](papers/audit/01-integrity-rulebook.md) | What counts as a gap between two records, what happens at each size, and what can and cannot be done to a person or shop. |
| A2 | [Audit plan and sample sizes](papers/audit/02-audit-plan.md) | How many shifts to check, how to pick them, and what the result can and cannot tell the town. |
| A3 | [What the public can see: open figures](papers/audit/03-open-figures.md) | Which totals are published, how often, and how small numbers are hidden so nobody can be picked out. |
| A4 | [Speaking up safely](papers/audit/04-speaking-up.md) | How to report something wrong, what protection can honestly be promised, and why the pilot pays no reward. |
| A5 | [Disputes, appeals and putting things right](papers/audit/05-disputes-and-appeals.md) | How a person or shop challenges a decision, who decides, by when, and what stays paid meanwhile. |
| A6 | [Citizen oversight council handbook](papers/audit/06-oversight-council.md) | How twelve townspeople are chosen, what they may see and ask, and what they may never do. |

[Members](groups/audit.json), [minutes](minutes/audit.md), [10 decisions](decisions/audit.json)

### Evidence and economics

Checks what the plan says has been shown, runs a practice model of the credit loop, records what other places tried, and says how a pilot would be judged. Members are invented. No real person or organisation took part.

| | Paper | What it settles |
|---|---|---|
| X1 | [The practice model: equations, code and results](papers/evidence/01-the-practice-model.md) | A small computer model of one invented town that follows every credit from work to its end, and a fair re-run of the plan's own equations. It shows what must be true for the sums to work, not what people will do. |
| X2 | [Stress tests](papers/evidence/02-stress-tests.md) | Twelve ways to hurt the practice model, what happened, and which rules helped. The pilot holds because the cash is there. The later stage depends on money that must keep arriving. |
| X3 | [What other places tried: checked facts](papers/evidence/03-what-other-places-tried.md) | Fifteen real schemes, what stood behind each, how it ended or where it is now, and what it honestly teaches Civic Credits. It corrects several figures in the plan. |
| X4 | [Register of the plan's claims: shown, arguable, not shown](papers/evidence/04-register-of-claims.md) | 49 checkable claims from the plan, each with a finding, whether it matters, and a repair that keeps the argument as strong as it truthfully can be. |
| X5 | [How a pilot would be judged](papers/evidence/05-how-a-pilot-would-be-judged.md) | The questions, measures, comparisons and pass or stop lines for a small pilot, all fixed in public before the first credit. |

[Members](groups/evidence.json), [minutes](minutes/evidence.md), [9 decisions](decisions/evidence.json)

### Pilot and people

How a first trial would be sized, started, measured, paid for and closed, and the guides that people, shops and public bodies would read. Leads on C24 (pilot size) and C28 (dates).

| | Paper | What it settles |
|---|---|---|
| B1 | [Wattlemere: a twelve-month pilot design](papers/pilot/01-wattlemere-pilot-design.md) | Settles the size, steps, months and limits of a first trial in one invented town, and what it can and cannot show. |
| B2 | [Ready or not: gates before anyone earns a credit](papers/pilot/02-gates.md) | Lists 22 questions that must be answered with evidence before the pilot starts or grows. Today none is met. |
| B3 | [Guide for people who earn](papers/pilot/03-guide-earners.md) | Tells a person what they would do, get and risk, with straight answers on tax, Centrelink, sickness and what happens at the end. |
| B4 | [Guide for shops](papers/pilot/04-guide-shops.md) | Tells a shop what it would do to take credits, how it gets dollars, what it costs, and how to stop. |
| B5 | [Guide for public bodies](papers/pilot/05-guide-public-bodies.md) | Tells a council, water service or housing body how it could take credits for bills, what that really costs it, and how to set a limit. |
| B6 | [Results form](papers/pilot/06-results-form.md) | Sets the one-page monthly form for pilot results, in totals only, and says which of the plan's measures were left out and why. |
| B7 | [Risks, and how to close it down without anyone losing](papers/pilot/07-risks-and-closing.md) | Lists the main risks and what to do about them, then gives a day-by-day plan for ending the pilot, early or on time, with everyone paid. |
| B8 | [What it would cost](papers/pilot/08-cost.md) | Prices three versions: practice only, small and real, and the full Wattlemere pilot, and shows why the reserve needs real money. |

[Members](groups/pilot.json), [minutes](minutes/pilot.md), [14 decisions](decisions/pilot.json)

## The documents they come from

| Document | Words | On the website | Copy |
|---|---|---|---|
| Appendices | 9,999 | [open](https://peopleoftheworld.net/plan-to-end-poverty/appendices/) | [file](sources/appendices.md) |
| The End of Evolutionary Economics: Enter the Designed Era | 3,431 | [open](https://peopleoftheworld.net/plan-to-end-poverty/chapter-01-the-end-of-evolutionary-economics-enter-the-designed-era/) | [file](sources/chapter-01-the-end-of-evolutionary-economics-enter-the-designed-era.md) |
| Poverty Through the Eyes of Women: The Hidden Architecture of Inequality | 830 | [open](https://peopleoftheworld.net/plan-to-end-poverty/chapter-02-poverty-through-the-eyes-of-women-the-hidden-architecture-of/) | [file](sources/chapter-02-poverty-through-the-eyes-of-women-the-hidden-architecture-of.md) |
| Women in the New Civic Economy: Capability, Safety, and Full Participation | 985 | [open](https://peopleoftheworld.net/plan-to-end-poverty/chapter-03-women-in-the-new-civic-economy-capability-safety-and-full-pa/) | [file](sources/chapter-03-women-in-the-new-civic-economy-capability-safety-and-full-pa.md) |
| Introduction: The Scope of the Problem and the Path to Human Capability | 1,478 | [open](https://peopleoftheworld.net/plan-to-end-poverty/chapter-04-introduction-the-scope-of-the-problem-and-the-path-to-human-/) | [file](sources/chapter-04-introduction-the-scope-of-the-problem-and-the-path-to-human-.md) |
| The Civic Charter and Civic Credits | 16,443 | [open](https://peopleoftheworld.net/plan-to-end-poverty/chapter-05-the-civic-charter-and-civic-credits/) | [file](sources/chapter-05-the-civic-charter-and-civic-credits.md) |
| Poverty Elimination Centers (PECs) | 16,202 | [open](https://peopleoftheworld.net/plan-to-end-poverty/chapter-06-poverty-elimination-centers-pecs/) | [file](sources/chapter-06-poverty-elimination-centers-pecs.md) |
| LifeLink Tablets: The Capability and Verification Rail | 12,731 | [open](https://peopleoftheworld.net/plan-to-end-poverty/chapter-07-lifelink-tablets-the-capability-and-verification-rail/) | [file](sources/chapter-07-lifelink-tablets-the-capability-and-verification-rail.md) |
| The Civic Credit Treasury and Global Economic Framework | 8,502 | [open](https://peopleoftheworld.net/plan-to-end-poverty/chapter-08-the-civic-credit-treasury-and-global-economic-framework/) | [file](sources/chapter-08-the-civic-credit-treasury-and-global-economic-framework.md) |
| Implementation | 5,924 | [open](https://peopleoftheworld.net/plan-to-end-poverty/chapter-09-implementation/) | [file](sources/chapter-09-implementation.md) |
| Civic Charter for Resources | 671 | [open](https://peopleoftheworld.net/plan-to-end-poverty/civic-credits/civic-charter-for-resources/) | [file](sources/civic-credits__civic-charter-for-resources.md) |
| Civic Credits: A Debt-Free Employment and Settlement System for Essential Work | 1,720 | [open](https://peopleoftheworld.net/plan-to-end-poverty/civic-credits/civic-credits-a-debt-free-employment-and-settlement-system-f/) | [file](sources/civic-credits__civic-credits-a-debt-free-employment-and-settlement-system-f.md) |
| Civic Credits, Simply | 925 | [open](https://peopleoftheworld.net/plan-to-end-poverty/civic-credits/civic-credits-simply/) | [file](sources/civic-credits__civic-credits-simply.md) |
| Civic Credits System Proposal | 4,119 | [open](https://peopleoftheworld.net/plan-to-end-poverty/civic-credits/civic-credits-system-proposal/) | [file](sources/civic-credits__civic-credits-system-proposal.md) |
| Ending Poverty by 2050: Civic Credits, Explained | 1,708 | [open](https://peopleoftheworld.net/plan-to-end-poverty/civic-credits/ending-poverty-by-2050-civic-credits-explained/) | [file](sources/civic-credits__ending-poverty-by-2050-civic-credits-explained.md) |
| Funding and Operations for Civic Credits | 1,309 | [open](https://peopleoftheworld.net/plan-to-end-poverty/civic-credits/funding-and-operations-for-civic-credits/) | [file](sources/civic-credits__funding-and-operations-for-civic-credits.md) |
| National Integration of Civic Credits into Existing Payment Systems | 705 | [open](https://peopleoftheworld.net/plan-to-end-poverty/civic-credits/national-integration-of-civic-credits-into-existing-payment-/) | [file](sources/civic-credits__national-integration-of-civic-credits-into-existing-payment-.md) |
| Introduction – People of the World: Ending Poverty by 2050 | 847 | [open](https://peopleoftheworld.net/plan-to-end-poverty/introduction/) | [file](sources/introduction.md) |
| LifeLink, Civic Credits and Poverty Elimination Centers: Synergy Proposal | 893 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-civic-credits-and-poverty-elimination-centers-syner/) | [file](sources/lifelink__lifelink-civic-credits-and-poverty-elimination-centers-syner.md) |
| LifeLink Community and Social Impact Strategy | 754 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-community-and-social-impact-strategy/) | [file](sources/lifelink__lifelink-community-and-social-impact-strategy.md) |
| LifeLink Core Specification | 926 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-core-specification/) | [file](sources/lifelink__lifelink-core-specification.md) |
| LifeLink Cultural and Ethical Adoption Strategy | 818 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-cultural-and-ethical-adoption-strategy/) | [file](sources/lifelink__lifelink-cultural-and-ethical-adoption-strategy.md) |
| LifeLink Daily Implementation and Quality of Life | 993 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-daily-implementation-and-quality-of-life/) | [file](sources/lifelink__lifelink-daily-implementation-and-quality-of-life.md) |
| LifeLink Development and Execution Plan | 684 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-development-and-execution-plan/) | [file](sources/lifelink__lifelink-development-and-execution-plan.md) |
| LifeLink Economic and Market Integration Strategy | 874 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-economic-and-market-integration-strategy/) | [file](sources/lifelink__lifelink-economic-and-market-integration-strategy.md) |
| LifeLink Education and Digital Literacy Strategy | 861 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-education-and-digital-literacy-strategy/) | [file](sources/lifelink__lifelink-education-and-digital-literacy-strategy.md) |
| LifeLink Environmental Sustainability and Climate Action Plan | 765 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-environmental-sustainability-and-climate-action-pla/) | [file](sources/lifelink__lifelink-environmental-sustainability-and-climate-action-pla.md) |
| LifeLink Funding and Sustainability Model | 635 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-funding-and-sustainability-model/) | [file](sources/lifelink__lifelink-funding-and-sustainability-model.md) |
| LifeLink Global Civic Adoption Plan | 846 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-global-civic-adoption-plan/) | [file](sources/lifelink__lifelink-global-civic-adoption-plan.md) |
| LifeLink Global Expansion and Strategic Scaling Plan | 903 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-global-expansion-and-strategic-scaling-plan/) | [file](sources/lifelink__lifelink-global-expansion-and-strategic-scaling-plan.md) |
| LifeLink Hardware and Infrastructure Deployment Plan | 734 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-hardware-and-infrastructure-deployment-plan/) | [file](sources/lifelink__lifelink-hardware-and-infrastructure-deployment-plan.md) |
| LifeLink Health and Wellness Strategy | 769 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-health-and-wellness-strategy/) | [file](sources/lifelink__lifelink-health-and-wellness-strategy.md) |
| LifeLink Hear Buds | 1,685 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-hear-buds/) | [file](sources/lifelink__lifelink-hear-buds.md) |
| LifeLink Humanitarian and Global Aid Strategy | 788 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-humanitarian-and-global-aid-strategy/) | [file](sources/lifelink__lifelink-humanitarian-and-global-aid-strategy.md) |
| LifeLink Impact Assessment and Measurement Plan | 581 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-impact-assessment-and-measurement-plan/) | [file](sources/lifelink__lifelink-impact-assessment-and-measurement-plan.md) |
| LifeLink Interoperability and Cross-Platform Integration Plan | 833 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-interoperability-and-cross-platform-integration-pla/) | [file](sources/lifelink__lifelink-interoperability-and-cross-platform-integration-pla.md) |
| LifeLink Legal and Ethical Safeguards Framework | 864 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-legal-and-ethical-safeguards-framework/) | [file](sources/lifelink__lifelink-legal-and-ethical-safeguards-framework.md) |
| LifeLink Look Smart Glasses | 1,215 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-look-smart-glasses/) | [file](sources/lifelink__lifelink-look-smart-glasses.md) |
| LifeLink Policy and Regulatory Compliance Framework | 826 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-policy-and-regulatory-compliance-framework/) | [file](sources/lifelink__lifelink-policy-and-regulatory-compliance-framework.md) |
| LifeLink Public Communications and Media Strategy | 800 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-public-communications-and-media-strategy/) | [file](sources/lifelink__lifelink-public-communications-and-media-strategy.md) |
| LifeLink Smartwatch | 1,298 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-smartwatch/) | [file](sources/lifelink__lifelink-smartwatch.md) |
| LifeLink Strategic Partnership and Outreach Plan | 877 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-strategic-partnership-and-outreach-plan/) | [file](sources/lifelink__lifelink-strategic-partnership-and-outreach-plan.md) |
| LifeLink Technical Development Roadmap | 921 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-technical-development-roadmap/) | [file](sources/lifelink__lifelink-technical-development-roadmap.md) |
| LifeLink Touch Smart Ring | 1,224 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-touch-smart-ring/) | [file](sources/lifelink__lifelink-touch-smart-ring.md) |
| LifeLink User Experience and Public Training Guide | 660 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-user-experience-and-public-training-guide/) | [file](sources/lifelink__lifelink-user-experience-and-public-training-guide.md) |
| The Future Begins with LifeLink | 645 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/the-future-begins-with-lifelink/) | [file](sources/lifelink__the-future-begins-with-lifelink.md) |
| The LifeLink Tablet | 1,874 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/the-lifelink-tablet/) | [file](sources/lifelink__the-lifelink-tablet.md) |
| Poverty Elimination Centers | 4,173 | [open](https://peopleoftheworld.net/plan-to-end-poverty/poverty-elimination-centers/poverty-elimination-centers/) | [file](sources/poverty-elimination-centers__poverty-elimination-centers.md) |
| The Integration of Civic Credits and Poverty Elimination Centers | 1,525 | [open](https://peopleoftheworld.net/plan-to-end-poverty/poverty-elimination-centers/the-integration-of-civic-credits-and-poverty-elimination-cen/) | [file](sources/poverty-elimination-centers__the-integration-of-civic-credits-and-poverty-elimination-cen.md) |
| LifeLink Crisis Management and Security Protocols | 803 | [open](https://peopleoftheworld.net/plan-to-end-poverty/lifelink/lifelink-crisis-management-and-security-protocols/) | [file](sources/lifelink__lifelink-crisis-management-and-security-protocols.md) |
