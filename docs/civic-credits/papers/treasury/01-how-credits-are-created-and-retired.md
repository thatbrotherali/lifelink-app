---
id: T1
title: How credits are created and retired
group: treasury
version: 0.1
status: Draft by a simulated working group
summary: One rule creates credits, two ways end them, and at each step this paper says who holds what and who owes whom.
audience: The Authority's clerks, sponsors, councils, and anyone who asks where a credit comes from
plan: 5.1, 5.3, 5.4, 5.7, 5.9, 5.13, 5.16; Chapter 8, 8.1, 8.3, 8.4; White paper; Funding and Operations
---

## In short
- This paper describes the cash-backed design, where work creates each credit. The author has since asked for a second design, a common pool in credits. It is in T7 and T8.

- 1 credit is meant to equal 1 unit of national money (1 AUD in the example).
- One rule: **credits created = confirmed hours x the rate for the job.** The limit is checked before the shift is booked, not after it is worked.
- A credit is owed by the Authority to the person who holds it. It is not a loan.
- A credit ends when it pays a public bill or is swapped for cash. It is never used again after that.
- Every credit is paid for once: a public body gives up a dollar, or the reserve pays out a dollar.

## The rules

**Before the work**

1. A public body or sponsor **orders** the work and says how it is paid for: cash into the reserve, or, in a later stage only, part cash and part signed promise (T2).
2. The Authority checks the limit: credits held + work booked, with this shift added, must not be more than what stands behind them (T6).
3. If there is room, the shift is booked and that cover is set aside. If there is no room, the shift is not booked. Nobody is asked to work in hope.

**Creating**

4. The person does the work. Two people, neither of them the worker, confirm it.
5. That night the Authority creates hours x rate and puts the credits in the worker's wallet. At this moment, and not before, the Authority owes the worker.
6. Nothing else creates a credit: not a kilowatt-hour, a tonne, a tax offset, a patient who got well, a prize, or a shortage in the reserve.

**Moving**

7. When a worker spends at a shop, no credit is created or ended. The Authority now owes the shop instead of the worker.

**Ending**

8. **Bill.** A public body accepts credits for a bill. The credits end that day. The body gives up that cash.
9. **Swap.** A shop or a person hands credits in for cash. The credits end that day. The reserve pays.
10. An ended credit is never put back into use. The white paper's nurse example keeps swapped credits until "a citizen pays taxes". That would count one credit twice: cash has gone out, and a bill is still to be cancelled with it. This is a slip in the books, not in the argument.
11. Credits do not run out with time (decision 12).

**Mistakes**

12. A mistake is put right by a second, opposite entry. The first stays visible. If it takes credits back from someone, two keys must approve it, and the person can appeal.
13. If credits made by mistake were already spent in good faith, the shop keeps them. The running costs fund bears the loss (T5).

### Who holds what, step by step

| Step | Worker | Shop | Council | Reserve | Authority owes |
|---|---|---|---|---|---|
| Sponsor pays in 1,000 | | | | 1,000 | 0 |
| 6 hours at 46.90 confirmed | 281.40 credits | | has the work | 1,000 | 281.40 to the worker |
| Worker buys groceries, 80 | 201.40 credits + food | 80 credits | | 1,000 | 201.40 worker, 80 shop |
| Shop swaps 80 | 201.40 credits | 80 dollars | | 920 | 201.40 worker |
| Worker pays 50 of rates | 151.40 credits, bill gone | | 50 less cash | 920 | 151.40 worker |

What a holder can get for a credit: goods from any shop that agrees to take it; a public bill cancelled at a body that signed; or one dollar.

### What happens to the other formulas (rule 14)

14. These are the issuing formulas found in the plan, and their place in version 0.1.

| Where | What it says | What happens to it |
|---|---|---|
| 5.1, and the flow rule in 8.3 | New total = old total + created - ended | **Kept.** It is bookkeeping and always true. It does not say how many to create. |
| 5.7 and 5.13 | Amount of work x value | **Kept as the rule**, in the form hours x rate. Regional adjustment belongs to the rates group. |
| 5.3 | Create in proportion to demand for work minus credits handed in | **Set aside.** When more credits come back the total already falls. Creating less as well squeezes twice, and workers would be paid less because shoppers were quick. |
| 5.4 | 0.6 x work + 0.2 x upkeep + 0.2 x dividend | **Moved.** Used as written, 100 of work would create 60 for the work. The 60/20/20 split is sound for sharing resource income (T3). |
| 5.5 | Some function of resources, taking part and reserve | **Set aside.** The function is never given. |
| 5.9 | GDP growth + productivity - lost credits | **Set aside.** It takes a number of credits away from a percentage. The units do not match. |
| 8.1.1 | A constant x work / GDP | **Set aside.** The result is a ratio, not a number of credits. |
| 8.3 and 8.4 | Pays for the **change** in work since last quarter, plus a little of GDP growth | **Set aside.** If people do the same work as last quarter, the main term is zero. A nurse with steady hours would hardly be paid. |
| 8.4, M x V = P x Q | Total x speed = prices x work | **Kept for study only.** Credits are spent on groceries, not on Q, so it cannot set the number (T4). |

This repair changes the plan's mechanism for the better but not its aim. Work was always meant to be the source.

### Worked example: the Wattlemere practice year

The pilot group's plan (paper B1) builds up from 20 to 250 workers over 10 months: 52,200 hours. At the council's planning rate of 46.90, 52,200 x 46.90 = **2,448,180 credits**. That is the most there could be, if everyone chooses credits for all their pay. In our model they end like this:

| How they end | Credits | Who gives up the dollar |
|---|---|---|
| Swapped by shops and people | 2,350,253 | The reserve, filled by sponsors |
| Bills to the council and water service (4%, a guess) | 97,927 | The council and water service |
| Still held after month 12 | 0 | |
| **Total** | **2,448,180** | |

These are model results. Hours are the pilot group's and the rate is the council's (decision 2). The shares are ours.

## Where the group disagreed

Owen held that a rule based on work is only safe because of rule 2: "Without the check at booking, confirmed work could create any amount." Bronwyn answered that a limit without rule 3 would fall on tired people. Both rules stayed, by 8 votes to 0.

## What a real expert must check

- An employment lawyer: whether a booked shift is a contract, and what is owed if it is cancelled.
- A payments lawyer: whether an issuer that promises dollars needs a licence.
- An accountant: at what moment the obligation begins.

## Sources

- From the plan: the sections in the heading.
- Chosen by the group: all Wattlemere figures.
- Sums: run by script, `data/tools/treasury_model.py`, daily steps. Results are in `data/parameters.json` under `pilot_model`.
