---
id: T6
title: The yearly limit and the stop rules
group: treasury
version: 0.1
status: Draft by a simulated working group
summary: How many credits may be promised, who decides, and what happens step by step when a limit is near or crossed.
audience: The Authority, the elected body, sponsors, the audit and pilot groups
plan: 5.4.3, 5.5.1, 5.9, 5.16; Chapter 8, 8.1.1, 8.3; Appendix E; Appendix I.8
---

## In short

- The true limit is what has been paid in or signed for. Not GDP, not M1, not how many people are willing.
- It is checked when a shift is **booked**. Work done or booked is always paid.
- An elected body also votes a ceiling in dollars each year. It may lower the limit. It may not raise it above the cover.
- Nine stop rules say what is watched and what follows. A person decides, gives reasons, and can be appealed to.
- No stop rule ever touches help: food, bed, care, SOS or information.

## The limit

1. **Room to book = cash in the reserve + unused signed promises - credits held - work already booked.** In the pilot, promises count as zero.
2. A shift may be booked only if its cost is no more than the room.
3. Total created in the year may not pass the ceiling voted by the elected body. In the pilot this is 2,448,180.
4. Credits held at one time may not pass the town cap. In the pilot the wallet cap does this by itself: 250 people and 40 shops at 1,000 each can never hold more than 290,000.
5. The Authority prints the sum each week, so that anyone can check it.

### Worked example: end of week 20 in the practice model

| | |
|---|---|
| Cash in the reserve | 2,096,947 |
| Less credits held | 135,027 |
| Less work booked for the next 4 weeks | 337,680 |
| **Room to book** | **1,624,240** |

At 46.90 credits an hour that is about 34,632 hours. The 23 weeks of work still to come cost 84,420 a week, 1,941,660 in all. Of that, 337,680 is booked and 1,603,980 is not. The room covers it, with 20,260 over. That is what public bodies have accepted for bills so far without being paid (to the nearest dollar). By the end it is 97,927 in the model, and it goes back to sponsors.

### Why the plan's four caps are set aside

| Cap | Where | Problem |
|---|---|---|
| 10% of last year's M1 | 8.1.1 | M1 is a count of money. It does not say who will honour a credit |
| 5% of GDP | Appendix E | The same, and it does not agree with the one above (T4) |
| Productivity growth + 2% | Appendix E | A growth rate. The first year has nothing to grow from |
| GDP growth + productivity - lost credits | 5.9 | Mixes percentages with a number of credits |

They may still be useful as warnings at national size. An economist would have to say at what level.

## The stop rules

| No | When | Then |
|---|---|---|
| G1 | Booking a shift would take cover under 100% | Do not book it |
| G2 | Cover is under 100% for any reason | Stop all new booking that day and say so in public. Sponsors have 5 business days to top up. If they do not, wind-down starts |
| G3 | Later stage: full cover under 110% | Book only work that keeps a present service going. Report weekly |
| G4 | Later stage: the 90-day cash test fails, or cash cover is under 25% | No new booking until cash is in the bank or owed under contract |
| G5 | A swap is 1 business day late | Public notice. A named person finds the cause in 2 business days |
| G6 | A swap is 2 business days late | Stop new booking. Pay the oldest swaps first |
| G7 | Later stage: credits held reach 90% of the area cap | Each week, book no more than the credits that ended the week before |
| G8 | The local basket rises more than 2 points faster than next door over 3 months | Hold booking at last month's level. A person reports on the cause in 10 business days |
| G9 | The books and the wallets do not agree | No new creation until it is explained. The audit group sets the steps by size |

G9 needs care. If creation waits, a worker's pay waits. So the person is told the same day, and if it lasts more than 1 business day, pay for confirmed work goes out in cash from the reserve.

**Never, under any rule:** refuse or delay pay for work done or booked; limit help; lock a person's wallet because of a general problem; create credits to pay for swaps.

## How a stop is made and lifted

1. The system may raise a flag. It may not stop anything by itself except G1, which is only a sum.
2. The duty treasurer decides within one business day and writes the reason.
3. A second person, who does not report to the duty treasurer, confirms it.
4. The notice says what stopped, why, what goes on as before, and when it will be looked at again.
5. Anyone affected can appeal. The audit group's paper on disputes says how.
6. The stop ends when the test has passed 5 business days in a row.

## Wind-down

1. New booking stops. Booked shifts go ahead and are paid, or are cancelled with pay in cash if the person prefers.
2. Credits can be spent for 30 days after public notice. They can be swapped all the way through.
3. By day 45, everybody who can be reached is paid out, without having to ask.
4. What is left stays with the trustee in cash and can be claimed for at least 6 months. After that it goes to the public unclaimed money office in the owner's name. Nobody loses a credit (council decision 3).
5. When every holder is paid or provided for, what is left goes back to those who paid in.

Because G2 acts at 100%, the money for steps 1 to 4 should still be there. That holds only if the reserve account is truly separate, and if G2 is acted on the same day.

## Where the group disagreed

- **Owen** abstained. "It is a good safety rule. It stops a broken promise. It does not stop a badly timed one. And a voted ceiling can be raised before an election." The group added rule 3: a vote can never lift the limit above the cover.
- **Bronwyn** fought for the words "or booked". A cancelled shift is a missed bus and a lost day.
- **Idris** thought G2's five days too short for a council, which may need a meeting. The answer was to pay in earlier, not to wait longer.

## What a real expert must check

- An economist: G8, and what replaces it at national size.
- A lawyer: which body may vote the ceiling, notice periods, and unclaimed money rules in Queensland.
- An operations person: whether next-day swaps hold over public holidays.

## Sources

- From the plan: caps and sections as shown. 25% is from 8.3.
- Chosen by the group: every other number here, including 110%, 90% of the cap, the days that are not the council's, and the basket trigger. Real swap records would change them.
- Model figures: daily model run, "middle" case, made by `data/tools/treasury_model.py` and kept in `data/parameters.json`. The rate of 46.90, the wallet cap and the final swap times are council decisions 1 to 3.
