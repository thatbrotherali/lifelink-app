---
id: S1
title: Threat model
group: security
version: 0.1
status: Draft by a simulated working group
summary: Lists 27 ways the practice system could be cheated, broken or used to hurt someone, what stops each one, and what still gets through.
audience: Builders, the board, testers, the oversight council, and anyone who wants to know the risks
plan: Chapter 5, 5.28 to 5.31; Chapter 8, 8.5; Chapter 7, 7.8; LifeLink Crisis Management and Security Protocols
---

## In short
- The plan names ten threats. They are the right kind of list. It misses the ones that happen at home, at the help desk and at the top.
- The highest score goes to pressure from a partner or relative. No computer can stop it alone.
- One threat, blocking the checks, exists because the plan offers emergency credits. We remove the offer.
- A threat with a control beside it is not solved. Each one has a "left over" line in `data/threats.json`.
- Eleven tricks can be tried against the practice engine, to see the rule that stops them.

## 1. What we are protecting, in this order
1.1 People: their safety, pay and privacy.
1.2 The rule that credits come only from confirmed work.
1.3 The cash in the reserve.
1.4 The ledger and its log.
1.5 The keys, phones, apps and links to other systems.

The plan's own list (5.30) starts with the creation keys and does not name people's safety. That is a gap, not a slip. It changes which controls come first.

## 2. Who might do harm
2.1 **Someone close:** a partner, relative, carer, boss or friend. They may already have the phone and the PIN.
2.2 **Someone inside:** a worker, confirmer, clerk, administrator, key holder or founder.
2.3 **Someone far away:** a scam caller, thief or person who breaks into systems.
2.4 **Nobody:** a lost phone, a flood, a bad update, a supplier that closes.
2.5 **The scheme itself:** a rule that treats an honest person as a thief.

## 3. How we score
Likelihood is 1 (rare) to 5 (expect it in a pilot). Harm is 1 (a nuisance) to 5 (ruins lives or ends the scheme). Multiply them. The scores are **chosen by the group**, before any control is in place. They only help to decide what to do first. A year of real reports would replace them.

## 4. The plan's ten threats

| No | Threat (plan's name) | Score | Main thing that stops it | Try it in practice |
|---|---|---|---|---|
| 4.1 | Ghost work (ghost issuance) | 4 x 4 = 16 | Two confirmers, random checks | `ghost_shift` |
| 4.2 | Stolen identity (identity replay) | 3 x 4 = 12 | Key in the phone, PIN, one account each | none |
| 4.3 | Fake sales (wash trading) | 2 x 2 = 4 | A person asks for goods or receipts | `circle_trading` |
| 4.4 | Month-end padding (quota gaming) | 4 x 2 = 8 | Entries over 7 days late go to the desk | `late_padding` |
| 4.5 | Swap-for-cash abuse | 3 x 3 = 9 | Large swaps get a look, wallets hold 1,000 at most | `over_swap` |
| 4.6 | Credits leaking out of the town | 2 x 3 = 6 | Only registered shops and local bills | none |
| 4.7 | A dishonest insider | 3 x 5 = 15 | Two keys, recount, nightly ceiling | `one_key_only` |
| 4.8 | Changing or delaying the ledger | 2 x 5 = 10 | Chained log, copies held outside | `edit_ledger` |
| 4.9 | A broken-into phone or tablet | 3 x 3 = 9 | The server decides, not the phone | `double_spend` |
| 4.10 | Blocking checks to force emergency credits | 2 x 5 = 10 | There is no emergency route | `create_without_work` |

## 5. The seventeen that the plan misses

| No | Threat | Score | Main thing that stops it | Try it |
|---|---|---|---|---|
| 5.1 | Pressure from a partner or relative | 4 x 5 = 20 | A talk alone, a quiet pause, a safe contact | none |
| 5.2 | Abuse of an older person | 4 x 4 = 16 | A helper with limits and an own login | none |
| 5.3 | Supervisor and worker working together | 4 x 4 = 16 | Random checks, change of confirmers | `ghost_shift` |
| 5.4 | Taking over an account through recovery | 4 x 4 = 16 | A visit, two checkers, two slow days | none |
| 5.5 | Staff looking at private records | 4 x 4 = 16 | Collect less, show who looked | none |
| 5.6 | Fraud checks that hurt honest people | 4 x 4 = 16 | A person decides, pay continues | none |
| 5.7 | Pressure from a boss | 3 x 5 = 15 | Limit on hours, a talk alone | `too_many_hours` |
| 5.8 | Scammers who phone people | 5 x 3 = 15 | "We never ask", no sending to people | none |
| 5.9 | A poisoned update | 2 x 5 = 10 | Two people release, small first step | none |
| 5.10 | A lost phone | 5 x 2 = 10 | Shut out the phone, credits stay in the ledger | `double_spend` |
| 5.11 | A dishonest founder or administrator | 2 x 5 = 10 | No key for the founder, keys in other hands | `one_key_only` |
| 5.12 | The audit log itself is changed | 2 x 5 = 10 | A daily seal held by three keepers | `edit_ledger` |
| 5.13 | The supplier fails | 2 x 5 = 10 | Tested back-ups, a move that was practised | none |
| 5.14 | Confirming your own work | 3 x 3 = 9 | Three different names or it is refused | `self_confirm` |
| 5.15 | One person signs up twice | 3 x 3 = 9 | Two checkers look for a match | `same_person_twice` |
| 5.16 | Stolen phone number (SIM swap) | 3 x 3 = 9 | A phone number opens nothing | none |
| 5.17 | A false payment code on the counter | 3 x 2 = 6 | The shop's name shows before you pay | none |

"None" is honest. A practice screen that let people act out abuse or a scam call would teach the wrong thing. Those belong in training with a skilled helper.

## 6. What each practice trick should show

| Try | The rule that answers |
|---|---|
| `ghost_shift` | No credits without a job card and two confirmers. If all agree to lie, a random check may draw it. Show that "may" |
| `self_confirm` | The worker cannot confirm. Neither person may be the worker |
| `same_person_twice` | A match at sign-up goes to two checkers. It is a question, not a refusal |
| `double_spend` | A payment number works once, and a balance cannot go below zero |
| `edit_ledger` | One changed line breaks every check number after it |
| `create_without_work` | A new credit must point to a confirmed work record |
| `too_many_hours` | Over 12 in any 24 hours, or 38 in a week, a person looks. Real hours are still owed |
| `late_padding` | More than 7 days late goes to the desk |
| `circle_trading` | The circle is shown to a person. No new credits were made |
| `over_swap` | You cannot swap more than you hold. A large swap gets a look |
| `one_key_only` | One key makes nothing |

The practice engine must not claim more than this. If a trick works, say so on the screen.

## 7. Three findings about the plan
7.1 **Emergency credits (5.34).** The plan lists blocking the checks "to force emergency issuance" as an attack, then promises "emergency earn rules". That gives the attacker a prize. Repair: no emergency route. Confirmed work gets backup pay in ordinary money (audit group). *This changes a rule. The argument of the plan stays.*
7.2 **A proof that proves less than it says (Appendix J.3).** The check shows that somebody knows some data that matches a code. It does not show that the work happened. Also, if the data is easy to guess, such as a name and a date, people can try guesses until the code matches. Repair: two people confirm the work, and guessable personal data never goes in a public record. *This changes the claim, not the aim.*
7.3 **Fake sales (5.31).** In a pilot where anyone may swap for free at 1 to 1, a circle of false sales earns nothing by itself. It matters because it can hide stolen credits. *We lowered the score.*

## 8. When to look again
8.1 Every three months, after any serious incident, and before adding a new feature.
8.2 Look at once if credits may be sent between people. That would raise 5.1, 5.2 and 5.8.

## Where the group disagreed
- Osric wanted collusion at the top: "It is the one we will actually see." Corinne answered that a padded shift costs money, while pressure at home can cost a life. Vote for 5.1 at the top: 6 to 2.
- Marnie objected to 47 controls: "Two staff cannot run 47 of anything." S2 now names twelve that come first.

## What a real expert must check
- A threat specialist: whether anything large is missing, and all scores.
- Family violence and elder abuse services: 5.1, 5.2 and 5.7, before anything is built.
- A lawyer: rules on money laundering for 4.5 and 4.6.

## Sources
- Plan: chapter 5, 5.28 to 5.34; chapter 7, 7.8; chapter 8, 8.5; Appendix J.3. LifeLink Crisis Management and Security Protocols, in `sources/`.
- Limits on hours, late entries and repeated pairs: verification group, `data/verification.json`. Swaps and sending between people: treasury and clearinghouse decisions.
- Scores: chosen by the group.
