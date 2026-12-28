---
id: V1
title: How work is confirmed, step by step
group: verification
version: 0.1
status: Draft by a simulated working group
summary: Sets out what happens from the offer of a job to the night the credits are made, who says yes, and how many shifts are checked.
audience: Workers, confirmers, help desks, and the people who write the software
plan: Chapter 5, 5.9 annex, 5.14 and 5.31 B; Chapter 6, 6.12; Chapter 8, 8.5; Appendix D; Appendix J
---

## In short
- Two different people say that the work happened. Neither is the worker.
- They are named before the work starts, so nobody has to look for a signature.
- No answer is not a yes and not a no. After 2 working days a person at the desk takes over.
- No map position, no face, no fingerprint. Place and times go after 90 days.
- 5 in 100 shifts are drawn at random for a check. That measures how good the records are. It does not catch every cheat, and we say so.

Special words: a **job card** says what, where, when, how much and who confirms. A **trace** is something the work leaves behind, such as a closed work order. The **desk** is a person who helps when something is stuck. A **trio** is one worker and the same two confirmers. Rule numbers (VR) are in `data/verification.json`.

## The steps

**Before the work**
1. The organisation makes a job card. It names the job, the site, the times, the rate, any licence, the proofs needed and both confirmers (VR-04, VR-05).
2. The worker reads it and says yes or no. A no is not kept (VR-27).
3. If a licence is needed, the organisation looks it up with the body that gave it (VR-07).

**On the day**

4. The worker marks start, finish and unpaid break: a button, a code at the site, or a paper slip.
5. The app works out the minutes: finish minus start minus unpaid break. A break that was missed counts as work (VR-08).
6. The worker presses "I did it". This sends the shift to both confirmers. The worker keeps a copy.

**Confirming, within 2 working days**

7. The first person saw the work or its result. They answer yes, other hours, or no with a reason.
8. The second person knows it another way: they received the work, keep the roster, or worked alongside.
9. If either suggests other hours, the worker must agree. The part that all agree on goes forward at once (VR-16).

**The same evening**

10. The system runs simple tests: two different people, no swapped favours, no overlap, proofs present, licence valid, limits. The limit on hours is 12 in any 24 hours in a row, not in one calendar day, so a shift through midnight counts as one stretch (VR-10). A failed test means that a person looks before pay, never "refused" (VR-21).
11. The audit group draws the random checks. They are looked at after pay, and so are the checks on new trios (VR-19, VR-20).
12. Confirmed shifts go to the clearinghouse, which creates the credits overnight.

**Later**

13. 90 days after pay, the place and the times are removed. If a dispute or check is still open, this waits until it ends. The amount, the job and the date stay (VR-28). An employer may have to keep hours longer by law. It does that in its own records.

## Worked example
The rate is 41.60 credits an hour, the practice casual rate for path work (paper R2).

A path sweeper starts at 07:00, stops at 15:30 and has a 30 minute unpaid break. 510 minutes less 30 is 480 minutes, or 8 hours. 8 x 41.60 = **332.80 credits**.

On Friday the same person works from 07:00 to 14:20 with the same break. 440 less 30 is 410 minutes. 410 / 60 x 41.60 = **284.27 credits**. We round once, at the end, to the cent.

## What we took from LifeLink's local works, and what we changed
The app already lets a helper say "I did it" and an organiser confirm from another phone. We keep these ideas:
- Each message is signed by the device that made it. If a word is changed on the way, the app refuses it.
- Only the organiser's own device can confirm the organiser's job.
- The app says "LifeLink cannot see whether it arrived", so nobody is told more than is known.
- The proof belongs to the worker.

Three things are not enough when credits can be swapped for money:
- **One confirmation.** Local works need one yes. Here there are two.
- **A signature shows the device, not the person.** The ethics group decides how a person proves who they are, without scans.
- **The organiser can set other hours alone.** Here the worker has to agree.

Local works stay as they are. They are a separate thing.

## How many checks? The sum in section 8.5
The plan gives a formula for the size of a monthly sample: n = Z² x p x (1 - p) / E². Its numbers are Z = 1.96, p = 0.98 and E = 0.01.

1.96² = 3.8416. Times 0.98 x 0.02 = 0.0196 gives 0.07530. Divided by 0.0001 gives **752.95, so 753**. The plan says about 1,500.

**What this changes.** The formula is right and the result is a slip in the arithmetic. It is on the careful side: 1,500 gives a margin of about 0.71 points instead of 1, or allows for a sample split in two. Either number can stand if it is explained. The argument that a modest random sample can measure a very large system is correct. In fact the size hardly depends on whether there are one million or ten million records.

What needs repair is what the sample is trusted to do. It is a thermometer, not a guard. Take one million shifts of which 100 are false:

| Shifts checked | Margin around 2% wrong | Chance that at least 1 of the 100 is drawn |
|---|---|---|
| 753 | 1.00 point | 7% |
| 1,500 | 0.71 points | 14% |
| 50,000 (5%) | 0.12 points | 99% |

Three more limits:
- If 753 checks find nothing wrong, up to about 0.4% could still be wrong. In a million that is 4,000 shifts.
- Section 5.36 wants no more than 0.5% false credits. A margin of 1 point cannot show that. To see 0.5% give or take 0.25 takes about 3,058 checks.
- 753 is for one statement about one group. To say something about each of the 12 areas takes 753 in each, or 9,036.

**The rule in version 0.1**
- (a) **For catching:** 5 in 100 shifts, and at least 200 a month (the audit group's floor).
- (b) **For new trios:** one of the first 8 shifts of every new trio is also checked (VR-20). These are counted apart, because mixing them in would spoil the measurement.
- (c) **For measuring a whole country:** never fewer than 753 random checks a month for each figure that is published. More if the claim is finer than 1 point.

The pilot group plans about 1,088 shifts of 4 hours a month in Wattlemere, averaged over the year. Five in 100 is about 54, so the floor of 200 counts. That is 18 in 100. In the six busiest months there are up to 1,875 shifts, and 200 is about 11 in 100. The margin around 2% is about 1.8 points in a month either way.

## What a check is
The audit group's paper A2 says how. In short: someone who is neither worker nor confirmer uses at least one source that those three did not make, within 7 days, and takes about 30 minutes. Our part is to make sure that each shift left a trace to look at. New trios are checked in the same way.

## A dishonest pair, honestly
Two people agree to confirm a shift that never happened: 4 hours a week at 46.90, or 187.60 credits. How likely is it that a random draw has picked at least one?

| Weeks | At 5 in 100 | Wattlemere on average, 200 of 1,088 | Wattlemere at its busiest, 200 of 1,875 |
|---|---|---|---|
| 4 | 19% | 56% | 36% |
| 12 | 46% | 91% | 74% |
| 26 | 74% | 99% | 95% |

So 5 in 100 alone is slow. The floor helps a small town a great deal, but not a large one. Rule VR-20 brings the first check forward to the eighth shift at the latest, when at most 8 x 187.60 = 1,500.80 credits are gone. But a check only helps if it sees through the story. Two people who have agreed on their answers may pass. What hurts them most is VR-05: somebody with a budget must have wanted the job. If that person is in it too, we are likely to miss small amounts for months. That is the honest limit of this design.

## What it costs in time
In Wattlemere, in an average month: 1,088 shifts x 10 minutes for both confirmers = 181 hours. 200 checks x 30 minutes = 100 hours. About 50 new trios x 30 minutes = 25 hours. Together **306 hours, or 7% of the 4,352 hours worked**. That is a lot, and it is the price of a small pilot with careful checks. The 10 minutes are the pilot group's budget figure. We hope for 3 minutes each, so 6. The 30 minutes are the audit group's guess, and the 50 trios are ours. The checks on new trios have their own line in the pilot budget: 25 hours a month for 10 months at 46.90 is 11,725.

## Where the group disagreed
- Oyelaran wants random draws to hold the pay for a day, and a third confirmer for new organisations. Outvoted 6 to 1 with one abstention, and 7 to 1. The council also decided that pay goes ahead (8 to 1, one abstention).
- In the council, the audit chair warned that a pattern of false shifts can take longer than 90 days to show. The 90 days passed 8 to 2.
- Oyelaran also wanted 4 repeats instead of 8. The others feared for home care, where few people know the client.

## What a real expert must check
- A statistician: the draw, the floor, and how often a check sees a false shift. Test it with false shifts planted by agreement.
- A payroll specialist: whether three minutes is true.
- A lawyer: whether signed messages meet the rules for wage records, and what the employer must keep after our 90 days.

## Sources
- Plan: Chapter 5, 5.9 annex, 5.14, 5.31 B, 5.36; Chapter 6, 6.12; Chapter 8, 8.5; Appendix D and J.
- LifeLink's code: `src/modules/works` (read, not changed).
- Audit group: paper A2, `decisions/audit.json` (audit-3). Pilot group: paper B8 (shifts and minutes).
- [NIST handbook, ranges for a proportion](https://itl.nist.gov/div898/handbook/prc/section2/prc241.htm): advises an exact method when very few faults are found. We used that for "nothing wrong in 753". The page does not give the sample formula; that is from the plan.
- Council: `decisions/council.json` (council-6, council-7).
- Web pages were read on 29 December 2026. Some came as stored copies, so check them again before relying on them.
