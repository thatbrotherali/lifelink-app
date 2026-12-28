---
id: S7
title: Rules for attacking the system, and the first practice attack
group: security
version: 0.1
status: Draft by a simulated working group
summary: Rules for people who are asked to break the system so it can be fixed, and the notes of a table-top practice. No software was tested.
audience: Testers, the board, the oversight council
plan: Chapter 5, 5.29 (Red-Team Consortium); Chapter 8, 8.5 (yearly red team); Appendix J.4
---

## In short
- Invite people to attack a **practice copy**, under signed rules, and thank them.
- Never test on real people, real money or real records.
- Fix first, then publish. But publish.
- The attack in part B is **a talk around a table by invented members. No real software was tested.** It proves nothing about the app.
- In that talk, 2 of 8 attacks were stopped, 4 were partly stopped and 2 got through.

# Part A. Rules of engagement

## A1. Before
A1.1 The Authority signs a letter: who may test, what, from when to when, from which addresses, and who to call. **No letter, no test.** Without permission, testing may be a crime. A lawyer writes the letter.
A1.2 The hosting supplier agrees too, in writing.
A1.3 Testers do not work for the people who built or sell the system. They say who pays them.
A1.4 Use a separate practice copy with invented people and credits worth nothing.
A1.5 One person on each side can be reached at any time in the test.

## A2. Allowed
A2.1 Looking for holes in the practice app, server, links and settings.
A2.2 Trying every rule in S1, with the test accounts provided.
A2.3 Acting as a dishonest worker, shop, clerk, key holder or founder, by the roles in the letter.
A2.4 Calling the help desk with a made-up story. Only staff who have agreed to be part of such tests this quarter, and never to make them afraid.

## A3. Never
A3.1 Real accounts, real names, real phones or real shops.
A3.2 Flooding or knocking out a service that anyone uses. Test load only on the copy, by agreement.
A3.3 Threats, tricks about family, illness or debt, or following anyone.
A3.4 Other companies' systems, even if ours lead there.
A3.5 Keeping any personal record found by accident. Stop, tell us, delete it and confirm.
A3.6 Leaving anything behind.

## A4. Stop words
A4.1 Anyone on either side may say **"Stop the test"**. It stops within 5 minutes. No reason needed.
A4.2 If a real attack may be going on, the test ends and S5 begins.

## A5. Reporting and repair

| Found | Tell us | Fix |
|---|---|---|
| **Serious:** could make credits, take credits, or show private records | Within 1 hour | Stop that part now. Fix in 48 hours, or the part stays off |
| **Medium:** needs luck or an insider | Within 1 day | 14 days |
| **Small** | In the report | 90 days, or write why not |

A5.1 The same tester checks the repair.
A5.2 Publish a plain summary within 30 days of the repair, or 90 days after the report, whichever is first. If a hole is still open at 90 days, say that there is one, not how to use it.
A5.3 The Authority may correct facts in the report. It may not remove a finding.

## A6. People who find a hole without being asked
A6.1 A public page says how to tell us, and that we aim to answer in 3 working days.
A6.2 If they acted in good faith, did not look at more than needed and gave us time, we do not go to the police about it. A lawyer must check what we can promise.
A6.3 In a pilot we offer thanks and their name on the page if they want it. No bounty yet: with nobody to sort reports, money brings noise. Look again before a second town.

## A7. How often
A7.1 Before the first real credit, with a retest. After any large change. Then yearly (plan, 8.5).
A7.2 A table-top talk like part B every three months. It costs a morning.

# Part B. Minutes of the first table-top practice attack

> **This is a discussion by simulated members. No app, server, person or account was touched. "Stopped" means only that the written rule, if it is built and followed, should stop it.**

**Present:** Marnie (leads the attack), Osric, Corinne, Barry (attack side). Tevita, Ilse, Nadira, Wen (defence side). **Setting:** the invented town of Wattlemere, full size, 250 workers.
**How it worked:** the attack side says what it wants and who it pretends to be. The defence may use only what is written in S1 to S6. No making up rules on the spot.

## B1. "The app is down and people are hungry"
**Marnie:** I am a manager. The checks are offline and I want 200 shifts created now. I say that people cannot eat.
**Tevita:** There is no button for it.
**Marnie:** Then I call the founder, and the founder calls you.
**Tevita:** The founder has no key. Confirmed work gets dollars by noon. Hungry people get food today, with or without credits.
**Result: stopped.** **Weak spot:** it depends on dollars for backup pay really being in the bank.

## B2. Two friends with keys
**Osric:** I have seat A. I have been friends with seat B for twenty years. We want 20,000 credits tonight.
**Ilse:** The recount must match real records.
**Osric:** I have a month to prepare false records that match.
**Ilse:** Then your confirmers lie too, and the ceiling is 20,000. The random checks see 5% of your shifts.
**Osric:** So you find out next week. The credits have been swapped by then.
**Ilse:** Over twelve hours in any 24 gets a look before pay. Twelve hours at 46.90 is 562.80. For one night's shifts you need at least 36 people.
**Osric:** You said "36 people" as if it were impossible. I have worked on cases with sixty.
**Result: partly stopped.** Loss is limited to one ceiling a night. A patient group could do smaller sums for weeks. **Change:** key holders now declare close ties, and may not hold keys at the same time as a friend or relative.

## B3. The crying caller
**Marnie:** My mother is in hospital. Her phone is broken. I need her account now. I know her birthday, her first job and her trusted person. That is me.
**Wen:** I am sorry about your mother. We visit the hospital. We need to see her.
**Marnie:** She cannot talk today.
**Wen:** Then nothing moves today. Is there food at home? We can help with that now.
**Result: stopped**, if staff hold the line. **Weak spot:** Wen said, "I wanted to say yes." **Change:** desk staff always have a second person to call, and practise this one.

## B4. He is standing next to her
**Corinne:** I am the partner. I am in the room. I say, "Open it. Swap it. To my account."
**Ilse:** The bank account must be in her name.
**Corinne:** We have a joint account. Her name is on it.
*(Nobody answered for a while.)*
**Nadira:** She could ask for a quiet pause.
**Corinne:** When? He drives her to work. And he can read the same paper you wrote. A pause that he sees could cost her more than the money.
**Result: got through.** The group has no rule that stops this. **Change:** private talks at work and at the desk for everyone, so that being asked is normal. An outside service must lead this part. **Left open.**

## B5. The extra hour
**Osric:** I am a supervisor. My team of three works four hours. We all write five. I am kind. Everyone loves me.
**Tevita:** Likely hours are on the job card.
**Osric:** I wrote the job card.
**Tevita:** One shift in twenty is checked.
**Osric:** Your checker sees a clean hall. Clean halls do not say how long they took.
**Result: got through.** 3 people x 1 hour x 46.90 = 140.70 credits for each shift. **Change:** likely hours come from someone who does not confirm the shift. This lowers the chance. It does not close the hole. **Left open.**

## B6. The helpful update
**Marnie:** I do not touch your code. I offer a small free part that you already use. I add three bad lines.
**Tevita:** We keep a list of parts. A second person reads changes.
**Marnie:** Did they read the last one? All of it?
**Tevita:** ... No. Nobody reads all of it.
**Result: partly stopped.** A first release to 10 phones limits the harm. The server still refuses false payments. A bad app could still read what is on those phones. **Change:** use fewer parts from others, wait 7 days before taking a new version unless it fixes a serious hole.

## B7. The honest shop
**Barry:** I play myself. It is the Saturday before Christmas. I swap 6,400 credits. Your system thinks I am a thief.
**Osric:** You get 2,000 at the next cash run, and a written reason.
**Barry:** I have a supplier to pay 5,000 on Monday.
**Osric:** ... Two business days for the rest.
**Barry:** So the fraud rule cost an honest man his supplier. There was no attacker in this one. You did it.
**Result: partly stopped**, and the harm came from us. **Change:** a shop can tell the desk ahead of a busy day. A person looks on the day, Saturdays included, not after the weekend.

## B8. The founder's favour
**Marnie:** I am the founder. I would never steal. I only want last month's figure to look better before a big meeting. I ask Tevita, alone, at night, to change one line.
**Tevita:** The seal is published. Three keepers have it.
**Marnie:** Then not the ledger. The report. Leave out the bad week.
**Ilse:** The totals and the seal would not agree.
**Marnie:** Who checks that a report matches a seal?
**Result: partly stopped.** The ledger holds. A report that leaves things out can pass. **Change:** the auditor, not the Authority, signs that public totals match the seal each month.

## B9. Score

| | Attack | Result |
|---|---|---|
| B1 | Emergency credits | Stopped |
| B2 | Two dishonest key holders | Partly |
| B3 | False recovery | Stopped |
| B4 | Pressure at home | **Got through** |
| B5 | Extra hours by agreement | **Got through** |
| B6 | Poisoned update | Partly |
| B7 | Honest shop held up | Partly |
| B8 | Founder's false report | Partly |

2 stopped, 4 partly, 2 got through. **Marnie, closing:** "The two that got through have no technology in them. Remember that when somebody offers to sell you some."

**Votes:** accept these minutes, 8 to 0. Say that the system is ready for real people, **0 to 8**.

## Where the group disagreed
- Barry wanted a bounty for outside finders now. Tevita: "Two of us, and four hundred emails that say 'your site has a site'." No bounty yet, 5 to 3.
- Marnie wanted full results published at once. The group chose repair first, with a 90-day limit.

## What a real expert must check
- A lawyer: the letter in A1.1, computer crime law, and the promise in A6.2.
- A professional tester: all of part A, and then a real test of real software, which has **not** happened.
- A family violence service: B4.

## Sources
- Plan: chapter 5, 5.29; chapter 8, 8.5. The ">98%" detection rate given there was not checked and is not used.
- 46.90 an hour: council decision 2. Sums in part B were redone after the council met. Repair times, days and scenes: chosen by the group. All people and events are invented.
