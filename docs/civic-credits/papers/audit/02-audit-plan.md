---
id: A2
title: Audit plan and sample sizes
group: audit
version: 0.1
status: Draft by a simulated working group
summary: How many shifts to check, how to pick them, and what the result can and cannot tell the town.
audience: Auditors, confirmers, the oversight council
plan: Chapter 8, 8.5; Chapter 5, 5.9; Chapter 5, 5.36; Appendix D; Appendix J.2
---

## In short
- With 250 people in full-time work there would be about 5,000 shifts a month. We check 5% at random: 250 a month, 3,000 a year.
- The pilot group plans far fewer (1.3). Then check at least 200 a month. If there are fewer than 200, check them all.
- The plan's formula gives 753, not 1,500, with its own numbers.
- One month's sample can spot a big problem. It cannot show that errors are under 0.5%, and it can easily miss a few fake shifts.
- Random checks measure. Targeted checks hunt. Keep the two lists apart.

## 1. How many shifts are there?
1.1 250 workers x 5 shifts a week x 48 working weeks / 12 months = **5,000 shifts a month**. With no holidays it would be 5,417. This assumes everyone is full time.
1.2 The plan's Appendix C expects 100 credits a person a month, which is only a few hours. Then there would be far fewer shifts, and rule 2.2 matters.
1.3 **The smaller pilot.** The pilot group's draft budget (29 December 2026) plans 13,050 shifts of 4 hours in the year, or about 1,088 a month on average. That is much closer to what may be tried first. There, 5% is only 55 checks, with a margin of 3.6 points, so the floor applies: 200 a month, margin 1.8 points. Work runs for 10 months: about 150 shifts a month in the first two, so all are checked, and up to 1,875 in the last six. That makes about 1,900 checks in all, margin 0.6 points. At 30 minutes each that is 100 hours a month. The draw is then 46 or 47 a week, not 58, and the limits in 6 become 6 wrong records to investigate and 17 to stop bookings.

## 2. How many to check
2.1 Check 5% of shifts, picked at random (starting position S8, and 5.9 of the plan).
2.2 Never fewer than 200 a month. If there are fewer than 200 shifts, check them all.
2.3 The number checked matters far more than the percentage.

| Shifts in the month | Rule | Checked | Margin if about 2% are wrong |
|---|---|---|---|
| 1,000 | 5% only | 50 | plus or minus 3.8 points |
| 1,000 | at least 200 | 200 | plus or minus 1.7 points |
| 5,000 | 5% | 250 | plus or minus 1.7 points |
| 15,000 (three months) | 5% | 750 | plus or minus 1.0 point |
| 60,000 (a year) | 5% | 3,000 | plus or minus 0.5 point |

2.4 **The plan's formula.** Section 8.5 uses n = Z x Z x p x (1 - p) / (E x E), with Z = 1.96, p = 0.98 and E = 0.01. That is 3.8416 x 0.98 x 0.02 / 0.0001 = 752.95, so **753**. The plan says about 1,500. This is a slip in the sum, and checking 1,500 would do no harm: the margin would be about 0.7 of a point. But the formula and the answer do not match, so one should be corrected.
2.5 For the pilot's 5,000 shifts, a margin of 1 point needs 655 checks in a month. We chose 250 a month and the 1-point margin each quarter. What would change this: money for more checkers, or a bad month.
2.6 The plan's three rates (2%, 5%, and a fixed number) clash. For one town, 5% with a floor works. For a nation, use a fixed number for each area. 5% of a million is 50,000 checks, but about 753 gives a 1-point margin for the whole million.

## 3. How to pick
3.1 Each Monday the clerk closes last week's list, about 1,154 shifts, and numbers it from 1. The auditor gets a copy at once. Nothing can be changed after that.
3.2 Then, and not before, two council members roll a dice ten times and write the numbers down in order.
3.3 The app picks 58 shifts using those numbers. Anyone with the list count and the dice numbers can run it again and get the same record numbers:

```
import random
random.Random("4 1 6 2 2 5 3 6 1 4").sample(range(1, 1154 + 1), 58)
```

3.4 A person or place checked last week can be picked again. The plan says not to repeat (5.9). That would tell someone just checked that they are safe.
3.5 Being picked is not a suspicion. Tell people so, in those words.
3.6 The whole week's list is used, including any record marked as odd.

## 4. How to check one shift
4.1 Check within 7 days. After that, memories and evidence fade.
4.2 The checker is neither the worker nor either confirmer. They do not see who confirmed until they have written down what they found.
4.3 Use at least one source that the worker and confirmers did not make. Examples: see the finished work; a delivery docket; the room booking; the building's own opening record; a question to the person served.
4.4 For care in a home, ask the person cared for or someone they choose, only if they agree. Ask "Did someone come on Tuesday, and about how long?" Never inspect the person. If they say no, use another source and never count it against anyone.
4.5 Write one result: **right**, **wrong, too much**, **wrong, too little**, or **cannot tell**.
4.6 "Cannot tell" is not left out. Report its number beside the result. If it is more than 5% of the sample, the month's result is marked "not good enough to rely on".
4.7 At about 30 minutes a check, 250 checks take 125 hours a month. That is most of one full-time job. The time is our guess: measure it in the first month.

## 5. Checking the checkers
5.1 Each month the independent auditor redoes 25 of the 250, picked by dice.
5.2 Targeted checks come from signals, safe reports and hunches. They are listed separately and **never** added to the random result. Mixing them would make the town look worse than it is, or let someone make it look better.

## 6. Reading the result

| Wrong in 250 | Best estimate | 95% range | Rung in A1 |
|---|---|---|---|
| 0 | 0% | 0 to 1.5% | 1 |
| 2 | 0.8% | 0.1 to 2.9% | 1 |
| 3 | 1.2% | 0.2 to 3.5% | 2 |
| 7 | 2.8% | 1.1 to 5.7% | 2, and investigate |
| 13 | 5.2% | 2.8 to 8.7% | 3 |
| 21 | 8.4% | 5.3 to 12.6% | 3, and no new bookings in the affected areas |

"95% range" means: a method that catches the true figure at least 95 times in 100.

## 7. What a sample can show
7.1 Roughly how common wrong records are across the whole town.
7.2 That something is badly wrong. If 5% of records were wrong, three or more would turn up in almost every month.

## 8. What a sample cannot show
8.1 **It cannot show there is no fraud.** If 10 of the 5,000 shifts are fake, a sample of 250 misses all ten 60 times in 100. If 25 are fake, it misses them all 28 times in 100. Finding rare fraud needs signals, safe reports and two honest confirmers.
8.2 **It cannot show the plan's 0.5% limit in a month.** Even with no wrong records at all, it takes about 600 checks to say "probably under 0.5%". Over a year of 3,000 checks, at most 8 wrong records would support that claim.
8.3 **It cannot judge one person, one shop or one small area.** In a 20-shift month, a full-time worker has about a 36% chance of not being checked at all.
8.4 **It cannot see past a lie that everyone tells.** If the worker, both confirmers and the person served all agree to a false story, the check passes.
8.5 It says whether the work was done. It does not say whether the work was worth doing.

## 9. Why the plan's alarms would ring by luck
9.1 Section 8.5 expects 98% of records to be right, so 2% wrong. Section 5.36 allows only 0.5%. Section 5.9 investigates above 1%. These cannot all hold.
9.2 If 2% really are wrong, a month's 250 checks would pass 1% about 88 times in 100. Appendix D would then suspend new credits almost every month.
9.3 If only 0.5% are wrong, which meets the plan's own aim, luck alone would pass 1% about 13 times in 100. That is one or two months a year.
9.4 This changes the rule, not the argument. The repair is the "sure test" in A1. At a true 0.5%, it would ring falsely about 3 times in 10,000 months.

## 10. The audit year

| When | What | Who |
|---|---|---|
| Daily | Comparisons C-A to C-D | Clearinghouse; auditor can repeat |
| Weekly | Draw and check 58 shifts | Checkers |
| Monthly | Result with margin; 25 redone | Auditor |
| Quarterly | Report on books, reserve, checks, late pay, privacy; list of repairs | Auditor to council, then public within 30 days |
| Twice a year | Surprise count: bank reserve, keys, one full day traced from work to wallet to shop to cash | Auditor |
| End of pilot | Full audit before wind-down, and again after the last credit is redeemed | Outside auditor |

10.1 Each repair has an owner and a date. Overdue repairs are read out at the council meeting.

## Where the group disagreed
- Noreen: "Two hundred and fifty honest checks beat a thousand ticks. I would rather halve the number and double the care." The group kept 250 but added rules 4.2, 4.3 and 5.1. Noreen abstained.
- Luca did not want care checked at all. Rule 4.4 changed Luca's mind.

## What a real expert must check
- Statistician: weekly draws are treated here as one monthly draw, and "cannot tell" results need a proper method.
- Auditor: whether this meets the auditing standards that apply. We make no such claim. The plan says its figures follow "established international audit standards" (8.5). We could not confirm that from the plan.
- Privacy expert: what checkers may see and keep.

## Sources
- From the plan: 8.5, 5.9, 5.36, Appendices C, D and J.2.
- Chosen by the group: 48 weeks, the floor of 200, the 7 days, 30 minutes, 25 redone checks.
- Worked out by script, Python standard library only: margins use the usual formula with a correction for a small town. Ranges are exact (Clopper-Pearson). Chances of missing fakes are exact for 250 drawn from 5,000.
