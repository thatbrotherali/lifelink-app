---
id: P1
title: "The clearinghouse day: cut-off, checks, creation, settlement"
group: clearinghouse
version: 0.1
status: Draft by a simulated working group
summary: What happens each day and night, at what time, who does it, and what happens when a step fails. Work confirmed by 20:00 is meant to be in the wallet by 06:00.
audience: Clearinghouse clerks, treasury officers, employers, auditors, app builders
plan: Funding and Operations Part II; National Integration 2 and 6; Civic Credits, Simply; White paper, Employment-Settlement Loop; 5.4.1; 5.14; Appendix I.5
---

## In short

- Work confirmed twice by 20:00 is meant to be in the wallet by 06:00 next morning, every day of the week.
- At 22:00, two people from two different organisations must approve the night's credits. One alone can make nothing.
- In the pilot, each credit needs one dollar of cash behind it **before** it is created. Somebody has to put that dollar in.
- A swap for cash is paid by the end of the next business day. There is no fee.
- A failed night means pay in ordinary money by noon on the next working day.

## 1. The promise on pay

1.1 The plan gives three times: midnight, next morning, and weekly for the teacher. Midnight and next morning fit together. Midnight is when the run starts. Morning is when people can count on it. Weekly pay is dropped, because it brings back the wait the plan wants to end. This is a slip in the plan, not a change to its argument.

1.2 A confirmation signed after 20:00 joins the next night's run. The worker sees which confirmation is missing.

1.3 Known weakness: a night shift ending at 06:00 is paid 24 hours after it ends. A day shift ending at 17:00 is paid 13 hours after it ends. A second run at midday would fix this. It has not been designed.

## 2. The timetable

Times are Queensland time. The full list, with every check, is in `data/day.json`.

| Time | Step | Who |
|---|---|---|
| 06:00 | Pay can be spent. Yesterday's fingerprint is published. On Mondays, last week's totals too | Morning clerk |
| 06:00 to 20:00 | Work recorded, then confirmed by two people | Employer, confirmers |
| All day | Spending, refunds, bills, swap requests. When a shop's takings pass 1,000, the part above is swapped at once | Everyone |
| 14:00 business days | Cut-off for same-day cash | Cash clerk |
| 15:30 business days | Cash paid out through the bank | Cash clerk and a second person |
| 20:00 | Cut-off for confirmed work | System, duty clerk |
| 20:15 | Automatic checks | System |
| 21:00 | A person looks at each held record | Duty clerk |
| 22:00 | Go or stop | Two of three key holders: clearinghouse, integrity office, citizens' council |
| 23:59 | Civic day closes | System |
| 00:15 | Credits taken for bills are retired | System |
| 00:30 | Credits are created. Pay above a wallet's 1,000 goes on as cash | System |
| 02:00 | Sums are matched | System, bookkeeper on call |
| 03:00 | Place and times of shifts older than 90 days are deleted | System |
| 04:00 | Three keepers sign the day's seal | Clearinghouse, auditor, citizens' council |
| 05:00 | Spare hour | Duty clerk |

## 3. Rules for the night run

3.1 A credit is created only when: the work is recorded, two different people have confirmed it, neither is the worker, no hold is open, and that work has not been paid before.

3.2 Retire first, create second. This keeps the total right at every moment.

3.3 Two of the three key holders must approve, each with their own key on their own device. They come from different organisations: the clearinghouse, the integrity office, the citizens' council. The auditor holds no key, but its own program adds up the night's total. If the two totals differ by even 0.01 credit, nobody can approve. If two holders cannot be reached, nothing is created and back-up pay covers confirmed work. Any one holder may stop creation; it takes two to start again. Spending and swapping go on (council-12). Every `created` entry carries both approvals (security paper S3).

The go-or-stop check also asks: after tonight's run, will reserve cash be at least the credits outstanding? If not, no credits are created. The treasury group also counts work already booked for the next four weeks; that is checked when a shift is booked. The law group wants the reserve's trustee to send a notice of the balance each day. No notice, no new credits.

3.4 No more than 20,000 credits may be created in one night with 250 workers (security group's limit). Work over that waits a night or gets back-up pay.

3.5 Pay already created stands even if the run stops halfway. The run can be started again, because no work can be paid twice.

3.6 A computer may hold a record only when something is unusual, such as a very long day. Only a person may refuse it, and must give a reason. The worker can appeal.

3.7 The random 5% check is done after pay, by someone who did not confirm the work. Being drawn never delays pay (council-6).

3.8 **What a real pilot could do under today's law.** The law and pilot groups say wages must first be paid in full in dollars. Then the person may choose to turn some into credits (their "route B"). The night run still works, with one more check: the person's dollars have reached the reserve. The credits made for one piece of work can never pass what that work paid. Under route B the 06:00 promise is about the **choice**, not the wage. The timetable above shows the plan's full system, for practice.

## 4. Swaps for cash

4.1 Anyone with a balance may ask, for any amount up to all of it. The treasury group agreed.

4.2 When a request is accepted, three things happen in one entry: the credits are retired, the reserve goes down, and the cash is marked as owed to that person. The credits cannot then be spent as well.

4.3 Cash is paid by the end of the next business day. If asked for by 14:00 on a business day, the aim is the same day. A shop swap over 2,000 in a day, or twice the shop's usual, gets a look before the 15:30 cash run. If it is still unclear, 2,000 is paid on time. The person gets a written reason and a date for the rest, at most 2 business days later. The rest stays owed and is shown in the weekly public totals as held with a reason (security paper S4).

4.4 No holder keeps more than 1,000 credits (council-1). Pay above it is swapped in the creation run and sent to the bank in the same step. The reserve's cash officer and a second person release it. They are not the 22:00 key holders: whoever makes credits must not also move the cash. It is never refused. A refund that would take a person above 1,000 goes the same way. When a shop's takings pass 1,000, the part above is swapped at once, in the same step as the sale, and paid in the next cash run. If the bank cannot pay at night, the cash stays owed and goes out the next business day.

4.5 If the bank sends the money back, it stays owed to the person until it is paid.

4.6 The white paper takes "a small interchange" from a swap. That would give a shop less than one dollar for one credit, and break the 1:1 promise. The pilot takes nothing.

4.7 Section 5.14 says swaps settle "end-of-day (T+1)". T+1 means the next business day. End of day would be T+0. This is a slip.

## 5. Fees

5.1 There are no fees in the pilot, for anyone.

5.2 Later, no fee may be put on wages, shop sales, refunds, bills or swaps. A fee of up to 5 in 10,000 may be put on large transfers between institutions, after a public decision.

5.3 The plan says this fee "funds oversight". It cannot. On 1,000,000 credits moved, 5 in 10,000 gives 500. Running costs must be a line in the pilot's budget.

## 6. Worked example: one night

An example, not a result. One credit is one Australian dollar.

| Item | Credits |
|---|---|
| Outstanding in the morning | 20,000 |
| Swapped for cash during the day | minus 2,150 |
| Taken for public bills and retired | minus 900 |
| Work confirmed twice by 20:00 | 5,640 |
| Of which held for a question | 180 |
| Created | plus 5,460 |
| **Outstanding next morning** | **22,410** |

Cash started at 30,000. The swaps took out 2,150, leaving 27,850. Cash cover is 27,850 / 22,410 = 124.3%. The answer at 22:00 is **go**.

Now suppose cash had started at 20,000. After swaps there is 17,850. Cover after the run would be 79.7%. The answer is **stop**, until 4,560 AUD is paid into the reserve.

## 7. Two things this shows

7.1 **The pilot needs its pay in cash first.** The white paper says credits expand work "without adding debt". At 100% cash cover that is true only because someone has already paid. The sum to find is the credits to be created, less those that come back through bills. The hope of needing less cash rests on public bodies taking credits as payment. When they do, they receive no cash for that bill. That is a real cost to them and must be in their budget.

7.2 **A floor of 25% cash is not safe on its own.** Say cash is 25,000 and credits are 100,000: 25%. One shop swaps 10,000. Now cash is 15,000 and credits are 90,000: 16.7%. Below 100% cover, every swap lowers the cover. So the reserve must sit well above the floor, or have a promised refill. The treasury group has added a 90-day cash test for this reason, and does not allow the move below 100% in version 0.1.

7.3 When a bill is paid and credits are retired, some reserve cash is no longer needed. The plan does not say who gets it. The treasury group's answer: it is held for more work, or returned at the end (paper T5).

## 8. When a night fails

8.1 By 06:30, a notice says what is late, how many people it affects, and when the next notice comes.

8.2 If pay is not in wallets by 12:00, the work is paid in ordinary money by noon on the next working day at the latest. The trustee pays it from the money set aside when the shifts were booked, when two keys say so (council-10). Those work records are then closed so that they cannot also create credits.

8.3 Food, beds, care and SOS do not depend on this system and carry on.

## Where the group disagreed

- **Kofi** would not vote for a cut-off that makes night workers wait longer.
- **Dev** said "no fees" hides the cost unless the budget shows it on page one.
- **Dev** and **Wayne** voted against paying before the random check. Spent credits are hard to recover. The council settled it: a random draw never delays pay.

## What a real expert must check

- An employment lawyer: whether pay each day, or in credits, is lawful at all.
- A settlement manager: whether six hours is enough, with real failures practised.
- An accountant: how "cash owed" and retired credits appear in the books.
- An economist: how large the reserve must be if cash cover is ever under 100%.

## Sources

- Funding and Operations for Civic Credits, 2.3 and 2.4. Civic Credits, Simply. White paper, Employment-Settlement Loop and A Nurse's Day. Ending Poverty by 2050, Part X.
- Plan sections 5.4.1, 5.4.2, 5.14, 8.3; Appendix G; Appendix I.5.
- All clock times, and the back-up at noon: chosen by the group. A timed practice run would change them.
- Limits marked as another group's: papers and decisions of the treasury, law, security, verification and pilot groups, version 0.1.
- Example amounts: invented by the group.
