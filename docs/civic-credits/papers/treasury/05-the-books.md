---
id: T5
title: "The books: how each event is entered, and debt or not"
group: treasury
version: 0.1
status: Draft by a simulated working group
summary: Shows the entry for each event with sums that balance, and says plainly that a credit is owed by the Authority but is not a loan.
audience: Bookkeepers, council finance officers, auditors, critics
plan: White paper, Executive Summary and Accounting; 5.16; Chapter 8, 8.1.2, 8.3; Appendix I.5; Civic Credits, Simply
---

## In short

- An outstanding credit **is** an obligation. The Authority owes it to the holder.
- It is **not** a bank loan. There is no lender, no interest and no date when it grows.
- Those who ordered the work stand behind the Authority: with cash in the pilot, and with cash and signed promises later.
- Work already done is the reason for the credit. It is not an asset that can pay a shop.
- Every event has an entry that balances. All 25 examples are in `data/journal_examples.json`.

## Debt or not?

The plan gives three answers. The white paper says credits "do not create liabilities". 5.16 calls them issued obligations. 8.1.2 books them as "Verified Service Liabilities". The last two are right.

Here is the test. A shop hands in 80 credits and asks for 80 dollars. If somebody must pay, there is an obligation. If nobody must, the credit has no floor. A plan that promises swapping has already chosen.

**Why this need not sink the plan:**

1. **Money that people trust is often somebody's obligation.** Australian banknotes are a liability of the Reserve Bank, and bank deposits are liabilities of banks. Being owed is what makes them worth holding.
2. **There is no interest.** 281.40 credits owed in March are 281.40 in October.
3. **There are two ways to settle it.** Cash is one. Cancelling a public bill is the other, and that needs no cash at that moment. The council has less cash afterwards, though.
4. **Something real came first.** The work was done before the obligation began.
5. **It is capped by what has been signed for** (T6).

**What must change in the plan's words:**

| Now | Better |
|---|---|
| "Do not create liabilities" | "Create an obligation of the public to the person who worked, with no lender and no interest" |
| "No IOUs" (everyday guide) | "No bank loan. The Authority owes you, and the money is set aside" (true of the pilot) |
| "Without adding debt" | "Without bank borrowing for the credits themselves" |
| "Capability Assets" offset the liability | Cash and signed promises offset it. The good done is reported beside the accounts, not in them |
| Redeemed credits are "equivalent to tax receipts" (5.16) | The bill is settled, but no cash arrives. The body shows a cost |

This changes a claim that the plan leans on. It does not change the design. A reader who finds the obligation alone will stop trusting the rest. A reader who is told first can judge it fairly.

## The rules

1. The Authority's books and each public body's books are kept apart. Both sides of a promise must match.
2. The reserve account, the running costs account, upkeep and the dividend are separate bank accounts.
3. Nothing is erased. A mistake gets a second, opposite entry. One that takes credits back needs two keys and can be appealed.
4. Each night three numbers must agree: credits owed in the books, credits in all wallets, and credits created less credits ended.
5. "Held for future civic work" is sponsors' money until work is confirmed. If the pilot stops, it goes back.

### The accounts, in plain words

- **Reserve bank account:** dollars that can only pay holders of credits, or go back to those who paid in.
- **Held for future civic work:** dollars promised to work that has not been done.
- **Credits owed to workers / to shops:** what the Authority owes.
- **Signed promises owed by the council** (later stage): what the council still has to accept or pay.
- **Running costs fund:** pays staff, systems, checkers' hours and honest mistakes. Losses on payments made without internet have their own line of 10,000 (council decision 4). They never touch the reserve.

### The entries

"Debit" and "credit" here are the bookkeeper's two sides. They are not Civic Credits.

| Event | Debit | Amount | Credit | Amount |
|---|---|---|---|---|
| Sponsor pays in | Reserve bank account | 1,000 | Held for future civic work | 1,000 |
| Six hours confirmed at 46.90 | Held for future civic work | 281.40 | Credits owed to workers | 281.40 |
| Groceries | Credits owed to workers | 80 | Credits owed to shops | 80 |
| Shop swaps | Credits owed to shops | 80 | Reserve bank account | 80 |
| Resident pays 50 of rates (Authority) | Credits owed to workers | 50 | Held for future civic work | 50 |
| The same (council's own books) | Council share of civic work, a cost | 50 | Rates owed by residents | 50 |
| Resource income, 1,000 net | Reserve 600, Upkeep bank 200, Dividend bank 200 | 1,000 | Held for future civic work 600, Upkeep fund 200, Dividend fund 200 | 1,000 |
| Shift entered twice, 2 hours | Held for future civic work | 93.80 | Credits owed to workers | 93.80 |
| Put right | Credits owed to workers | 93.80 | Held for future civic work | 93.80 |
| 46.90 too many found after it was spent | Running costs fund 46.90, Reserve bank account 46.90 | 93.80 | Held for future civic work 46.90, Running costs bank account 46.90 | 93.80 |
| Wind-down, all swapped | Credits owed to workers 151.40, to shops 46.90 | 198.30 | Reserve bank account | 198.30 |
| Wind-down, the rest returned | Held for future civic work | 1,368.60 | Reserve bank account | 1,368.60 |

In the data file the reserve ends at zero, and so does everything owed.

**Look at the council line.** The resident's bill is gone, and the council got no cash. That 50 is the council's share of the cost of the work. In the pilot the reserve still holds the 50 dollars. They can pay for more work, or go back to sponsors.

### Appendix I, repaired

The sample entry there is: debit Credit Issuance 100, credit Citizen Wallet 100, then debit the social services budget 100. The third line has no partner, so the entry does not balance. It is a slip with a useful truth in it: the plan itself charges a government budget. Repaired:

- When money is set aside: debit Reserve bank account 100, credit Held for future civic work 100. In the government's books: debit Social services budget 100, credit Government bank account 100.
- When the work is confirmed: debit Held for future civic work 100, credit Credits owed to workers 100.

### The later stage, with a promise

A council orders 1,000 of work. It pays 250 and signs for 750. Shops swap 250. Residents pay 500 of bills with credits. The other 250 of the promise is unused, so the council pays it in cash, and the last 250 credits are swapped. The council has paid 500 in cash and given up 500 in bills: **1,000 for 1,000 of work**. Nothing was free. What it gained was time: 750 was not needed on the first day, and nobody charged interest.

## Where the group disagreed

- **Bronwyn** first wanted to keep "no debt", because it gives people hope. They changed their mind when Tavita, the grocer, said that a credit nobody owes is one they would refuse.
- **Owen** would call it debt and stop there. Others kept "obligation", and say every time that there is no lender and no interest. Vote on the substance: 8 to 0.

## What a real expert must check

- An accountant: whether sponsor money is income or a liability on the day it arrives, and whether the Authority should show the work as its own cost. We chose the simplest entries.
- A public sector auditor: how a signed promise appears in council accounts, and if it counts toward a borrowing limit.
- A tax adviser: tax and superannuation on pay in credits, GST on sales. These are likely to need real cash on top of the credits.

## Sources

- Banknotes and deposits as liabilities: Reserve Bank of Australia, Bulletin, September 2018, opened 29 December 2026. <https://www.rba.gov.au/publications/bulletin/2018/sep/money-in-the-australian-economy.html>
- From the plan: the documents in the heading.
- Chosen by the group: all amounts. The rate of 46.90 is council decision 2. Every entry was checked by script (`data/tools/treasury_model.py`).
