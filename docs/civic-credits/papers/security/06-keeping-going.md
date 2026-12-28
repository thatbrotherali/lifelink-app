---
id: S6
title: Keeping going: back-ups, outages and disasters
group: security
version: 0.1
status: Draft by a simulated working group
summary: Says how much may be lost, how fast the service comes back, and how work, shops and help carry on by hand in the meantime.
audience: Server staff, desk staff, shops, the board
plan: Chapter 5, 5.14 D, 5.34 and 5.36; Chapter 6, data recovery section; Chapter 7, 7.8; Chapter 8, 8.2; Appendix I.8
---

## In short
- Lose at most 5 minutes of the ledger. The plan's figure is sensible, even now.
- Back within 8 hours in the day, 24 hours at worst. The plan's 1 hour is for later.
- A back-up that has not been restored is a hope.
- An outage never makes new credits, and never stops help.
- Shops are told these times before they join.

## 1. Two questions
- **How much can we lose?** (The plan calls this RPO.) The last few minutes of entries may be gone after a disaster.
- **How long are we down?** (RTO.) The time until people can use it again.

## 2. The targets

| | Plan | Pilot | Later |
|---|---|---|---|
| Ledger entries lost, worst case | 5 minutes (5.34) | **5 minutes** | Less than 1 minute |
| Work records lost | not stated | 5 minutes. Phones keep a signed copy | Same |
| Back after a fault, 07:00 to 21:00 | 1 hour (5.34) | **8 hours** | 1 hour |
| Back after a fault, any time | 1 hour (5.34); 24 hours (ch. 6) | **24 hours** | 4 hours |
| Share of the year it is up | 99.9% (5.36) | 99.5% | 99.9% |
| Practise a full restore | twice a year (ch. 6) | **Every month** | Every month |

2.1 **Why 5 minutes is easy.** A database can send each change to a second place as it happens. Hosting firms sell this.
2.2 **Why 1 hour is hard.** Someone has to be awake, know what to do and have a second copy ready to run. One chair staffed all week takes 4.4 full-time people before leave. A pilot has two people on call.
2.3 **What the shares mean.** 99.9% allows 8.8 hours down in a year. One bad day uses it all. 99.5% allows 43.8 hours. We would rather keep a smaller promise.
2.4 **The plan disagrees with itself.** Chapter 5 allows 5 minutes of loss. Chapter 6 has a full back-up each week and changes once a day. That can lose a whole day: about 16,235 credits of new pay on an average weekday at full pilot size. *This changes the design. Use the chapter 5 figure.*
2.5 **What moves us to 1 hour:** a second town, or more than 1,000 people who depend on it for weekly shopping, and a budget for staff at night.

## 3. Back-ups
3.1 **Three copies.** The live one. One at a second site, updated all the time. One that the usual administrators cannot change or delete for 35 days.
3.2 The auditor and council also hold ledger copies as keepers. They hold no names. They do not replace a back-up.
3.3 Names are backed up apart from the ledger, with another key.
3.4 A copy that updates all the time also copies mistakes. That is why 3.1 has a third one.
3.5 Back-ups are locked. The key is in five parts, three to open (S3).
3.6 Personal records follow the ethics group's time limits, in back-ups too. Old copies run out after 35 days.

## 4. The monthly restore
4.1 Someone who did not build the system follows the printed steps on an empty machine.
4.2 Restore to a time picked by lot in the last 30 days.
4.3 Check: the last seal matches, all lines add to zero, credits held equal credits outstanding.
4.4 Write how long it took and which step was unclear. Fix the steps the same week.
4.5 Twice a year, do it at a **second hosting supplier** with only our own copies. This is the test for the threat "the supplier fails".
4.6 If two restores in a row fail, new credits stop until one works. The board is told.

## 5. When the service is down

**People at work**
5.1 Use the numbered paper slip: job card number, start, finish, break, three names. Each confirmer signs by hand. Keep one part each.
5.2 Type them in later by the usual rules. The clerk who types a slip is not one of its confirmers.
5.3 Nothing is created faster because of an outage. Confirmed work held up gets backup pay by noon the next working day.

**People at shops**
5.4 Credits set aside earlier can be spent without internet: up to 20 a payment and 50 in all, for 24 hours. A shop can hold up to 250 of these and send them within 72 hours. These are the clearinghouse group's limits.
5.5 A person with no set-aside credits cannot pay in credits. The shop takes another payment, or waits. **This is a real gap.** The desk may pay an advance in dollars on confirmed work.
5.6 The desk opens for people with no food today. That help does not ask about credits.

**Our own work**
5.7 Keep in a box at the desk: 200 numbered slips, phone lists, this plan, the notice from S5, pens, a charged phone, a torch.

## 6. Bigger trouble: flood, fire, long power cut
6.1 People first. Staff who have lost their home are not on the roster.
6.2 If the town is cut off, the service can run from its host elsewhere, but local phones may not. Go straight to paper.
6.3 After 24 hours down, the Authority head tells the town each morning and evening, even with no news.
6.4 After 3 days with no return in sight, the trustee starts paying out balances in dollars from the last sealed copy. Each person must have been shown their last sealed balance. **How to pay people who have lost phone and papers needs a plan from the desk and the bank. It does not exist yet.**

## 7. Plan promises to leave for later
7.1 Copies on five continents (8.2), Tier IV halls (7.8), satellite and phone-to-phone networks (7.8; crisis paper), 72 hours on local stores (ch. 6). Each adds parts to guard and staff to pay. None solves the pilot's likely faults: a bad update, an expired certificate, an unpaid bill, a cut cable.
7.2 Records spread across countries may also raise privacy law questions. Keep the pilot's data in Australia unless a lawyer agrees.
7.3 "Credit compensation automatically issued" after long outages (7.8). No. Credits come from work. If we owe someone, pay dollars. *This changes a rule, and keeps the plan's own main one.*

## 8. Worked example (invented)
The service stops at 11:20 on Friday after a bad update. The duty person starts a roll-back at 11:45. It fails. A restore starts at 12:30.

| | |
|---|---|
| Back up at | 16:05 |
| Time down | 4 hours 45 minutes. Inside 8 hours |
| Last copied entry | 11:18. So 2 minutes at risk |
| Payments in those 2 minutes | 3. All found again from signed receipts |
| Offline payments that day | 14, total 212 credits. All within 72 hours |
| Used of the 99.5% allowance | 4.75 of 43.8 hours, or 11% |

What they changed: updates no longer go out on a Friday.

## Where the group disagreed
- Barry voted against 8 hours: "That is a whole trading day." The group could not find an honest way to promise less with two people on call. It added: tell shops before they join.
- Marnie wanted new credits to stop after *one* failed restore. Lost, 3 to 5.
- Tevita did not vote on the target: "I would be the one on call."

## What a real expert must check
- A server specialist: whether two people can meet 8 and 24 hours, by timing it.
- A lawyer: where data may be kept, and payout under 6.4.
- The pilot group: money for a second supplier and drills, and whether 47,800 for people on call is enough.

## Sources
- Plan sections named in the text.
- Offline limits: clearinghouse decision 3. Backup pay: audit group, `data/ladder.json`.
- 8 hours, 99.5%, 35 days, 1,000 people and 3 days: chosen by the group. Sums checked by program on 29 December 2026.
