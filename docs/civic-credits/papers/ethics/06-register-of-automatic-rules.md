---
id: E6
title: Register of automatic rules, and the impact form
group: ethics
version: 0.1
status: Draft by a simulated working group
summary: Every rule that a computer applies by itself, what it may do, what it may never do, and which person answers for it.
audience: Anyone affected by an automatic rule; staff; the ethics board; designers who want to add a rule
plan: Chapter 5, sections 5.15, 5.32 and 5.35; Chapter 8, sections 8.5 and 8.7 (algorithmic transparency); Appendix D (Ethical Impact Assessment)
---

## In short
- 27 automatic rules are listed. A rule that is not listed may not run.
- A machine may add up, remind, hold one entry, or ask a person to look. It may not judge a person.
- Every rule has one role that answers for it. None of these roles is filled today.
- There is no AI that decides anything. The plan's risk scores and automatic blocks are not used.
- A new or changed rule needs the form at the end.

## Rules about rules
1. **Three powers only.** *Add up* (sums anyone can repeat), *hold* (one entry or one transfer waits for a person), *point* (tell a person to look). 
2. **Never automatic:** closing or freezing an account, cutting pay, taking credits back, refusing a person work, calling someone dishonest, or anything about help.
3. **A hold has an end.** A person looks within 2 working days. If not, the held item goes to the desk lead, and hours nobody disputes are paid in money within 5 working days (verification rule VR-25). Disputed hours are decided by two uninvolved people within 5 working days, or paid in dollars (council-9).
4. **Say it.** The affected person gets: what is held, why in plain words, who is looking, by when, how to object. "The system flagged you" is not a reason.
5. **No hidden rule.** If a limit must stay unknown to thieves, the public register says that a rule exists, what it looks at and who answers. The ethics board and the auditor see the exact number.
6. **Nothing about who you are.** No rule may use origin, faith, health, disability, sex, age (except the legal age), address, way of proving identity (except rule A3 below), visa, friends, or an opinion of someone's past work. Counting shifts, as A7 to A10 do, is allowed.
7. **"No" can be said to the machine.** The person who looks may always decide against it, and must write a reason either way.
8. Since 10 December 2026, bodies under the Privacy Act must describe in their privacy policy the computer programs that make, or help a person make, decisions with a big effect on people. Fraud checks and identity checks are among the regulator's examples. This register is meant to feed that policy.

## The register
Numbers belong to the lead group named. "Asks" means the person can ask that role for a second look; after that, the appeal in paper A5.

| No | The rule | Power | Lead and number | Who answers |
|---|---|---|---|---|
| **Joining** | | | | |
| A1 | Looks for a possible second account at sign-up | point | Ethics, E3 rule 11 | Enrolment lead |
| A2 | Stops a key reported lost | hold | Ethics, E3 rule 18 | Enrolment lead |
| A3 | A person who joined on their own word cannot confirm others yet; looked at after 90 days | hold | Ethics, E3 rule 13 | Enrolment lead |
| A4 | New key: 100 credits a day and no swaps for 2 days | hold | Ethics, E3 rule 19 | Enrolment lead |
| **Work** | | | | |
| A5 | Job list in the same order for everyone with the same filters; short jobs drawn by lot after 24 hours | add up | Verification, V5 | Work coordinator |
| A6 | Two different confirmers, neither the worker | hold | Verification, VR-01 | Work coordinator |
| A7 | More than 12 hours in any 24, or 38 a week | point | Verification, VR-10. Hours are never cut | Work coordinator |
| A8 | Two shifts overlap | hold | Verification, VR-09 | Work coordinator |
| A9 | Entry more than 7 days late | point | Verification, VR-11 | Work coordinator |
| A10 | Confirmer passes 20 shifts a day; same pair passes 8 in 28 days | hold (needs another confirmer) | Verification, VR-12, VR-13 | Work coordinator |
| A11 | No answer from a confirmer after 2 working days | point | Verification, VR-14 | Work coordinator |
| A12 | Random draw of 5% of shifts, at least 200 a month, and one early shift of each new trio | point; pay is not held | Audit and verification, VR-19, VR-20 | Audit lead |
| A13 | Organisation with over 1 in 10 shifts unanswered cannot post new jobs | hold (organisation only) | Verification, VR-24 | Work coordinator |
| **Pay and money** | | | | |
| A14 | Hours x rate, never under the legal floor | add up | Rates | Payroll officer |
| A15 | Nightly creation, one entry for each cleared shift | add up | Clearinghouse | Duty clerk |
| A16 | Pay over the wallet cap goes on as cash in the same step. When a shop's takings pass it, the part above is swapped at once | add up | Council-1: 1,000 for every holder | Treasury officer |
| A17 | Payment refused if the account has too little | hold | Clearinghouse | Duty clerk |
| A18 | Offline limits: 20 a payment, 50 a wallet, 24 hours | hold | Clearinghouse | Duty clerk |
| A19 | Swap queue: oldest first | add up | Clearinghouse | Cash clerk |
| A20 | No new booking if cover would fall under 100%, or near the town cap | hold (new booking only) | Treasury, SR1 to SR8 | Treasury officer |
| A21 | Books do not agree: hold the affected batch or all new credits | hold | Audit, ladder; backup pay | Audit lead |
| **Fraud** | | | | |
| A22 | Fraud signals, 16 at present, each listed in `flags.json` | point, or hold one transfer | Security, S4 | Fraud reviewer, never the person who set the signal |
| A23 | At most 20,000 credits created in one night with 250 workers; the rest waits a night, with backup pay | hold | Security, security-3 | Treasury officer |
| **Records and app** | | | | |
| A24 | Figures for fewer than 10 people are hidden | add up | Audit, A3 | Privacy officer |
| A25 | Records deleted when their keeping time ends; stopped if a dispute is open | add up | Ethics, `privacy.json` | Privacy officer |
| A26 | Council members and jurors drawn by lot | add up | Audit, A6 | Council clerk, draw watched by two residents |
| A27 | Messages: one a day at most, none from 8 pm to 8 am | hold | Ethics, E4 rule 19 | App owner |

9. In the practice app all of these answer to one person: the owner of LifeLink.

## Being drawn is not being suspected
10. Example: 5,000 shifts a month among 250 people is 20 each. At 5 in 100, each person is drawn about once a month: 20 x 0.05 = 1. The chance of not being drawn in a month is 0.95 multiplied by itself 20 times, about 36 in 100. So the message says: "Your shift was drawn by lot. Most people are drawn often. Your pay is not held." In Wattlemere's busiest months there are 1,875 shifts and 200 checks, so each person is drawn a little less than once a month: 7.5 x 200 / 1,875 = 0.8.

## Why fraud signals only point
11. The plan aims for under 0.5 wrong alarms in 100 (8.5). Read as a share of all shifts, that is up to 5,000 x 0.005 = **25 wrong alarms a month**. In a town of 250 workers that could be 25 different honest people. If each alarm stopped a wallet, one worker in ten could be shut out in a month. (At the pilot group's 1,875 shifts in a busy month the sum is about 9 wrong alarms.) So a signal opens a conversation, not a block.
12. Section 5.32 has "hard blocks" and risk scores. The hard block becomes a hold on one transfer. No score is kept about a person. A signal that comes to nothing is deleted after 90 days.
13. Each month two reviewers read all signals (E2, rule 14). If more than half of a signal's alarms were wrong over three months, it is switched off until rewritten.

## AI
14. AI may be used to read a screen aloud, translate a draft, or help staff find a rule. Its output is marked and a person can always be reached. It gets no names or wallet data. It ranks no one.
15. A translated notice about pay or a dispute is checked by a person who speaks the language.

## The impact form
Fill this in before a rule is added or changed. The ethics board says yes, no, or change it. Example answers are for A10 (same pair, 8 times).

| Question | Example answer |
|---|---|
| 1. What does it do, in one sentence? | Asks for a third confirmer when the same two have confirmed one worker 8 times in 28 days |
| 2. What problem does it solve? How big is it? | Two people agreeing to sign false shifts. Size unknown: no pilot yet |
| 3. Add up, hold or point? | Hold, on the ninth shift only |
| 4. What facts does it use? Which could it do without? | Account numbers of worker and confirmers, dates. Not names |
| 5. Who could it hurt by mistake? | Night workers, small teams, remote sites with three people |
| 6. How often will it be wrong? Do the sum | Unknown. In practice, count honest shifts held |
| 7. What does the person see and hear? | "This shift needs a different person to confirm. You did nothing wrong. We are arranging it" |
| 8. How can a person overrule it? | Work coordinator names another confirmer or records why none exists |
| 9. Who answers for it, by role? | Work coordinator |
| 10. Is there a gentler way? | Yes: look at one early shift of each trio (A12). Both are used |
| 11. When does it end or get looked at again? | After 3 months of practice |
| 12. Who was asked, and what did they say? | Nobody real yet |

16. The answers are published. The board has 30 days. No answer means no.

## Where the group disagreed
- Rule 2: 7 for, 0 against, 1 abstaining. Maren abstained: "If money is draining out at 3 in the morning, I want the machine to stop it." The group's answer is that one transfer can be held at once, by A22.
- Tobias asked for no fraud signals at all in the pilot, only the random draw. Lost 2 to 5, one abstaining. Joss joined Tobias: "The letter arrives before the apology."

## What a real expert must check
- A lawyer: rules 2, 3 and 8, and whether the pilot body is covered by the Privacy Act.
- The security group: that every signal in S4 fits rule 1.
- A statistician: rules 11 and 13.

## Sources
- [OAIC, Bringing transparency to invisible decisions](https://www.oaic.gov.au/news/blog/bringing-transparency-to-invisible-decisions), 8 December 2026, opened 29 December 2026.
- From the plan: 0.5 in 100 wrong alarms (8.5), hard and soft blocks (5.32), impact assessment (Appendix D).
- From other groups, as read on 29 December 2026: `verification.json`, `parameters.json`, `ladder.json`, `day.json`, `flags.json` and their decisions. If a number differs, their file counts.
- From the group: rules 1 to 7, 13, 16. 5,000 shifts a month is the audit group's full-time example. The pilot group plans 1,088 a month on average and 1,875 at most.
