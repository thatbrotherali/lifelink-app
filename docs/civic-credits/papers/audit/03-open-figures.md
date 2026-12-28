---
id: A3
title: What the public can see: open figures
group: audit
version: 0.1
status: Draft by a simulated working group
summary: Which totals are published, how often, and how small numbers are hidden so nobody can be picked out.
audience: The public, reporters, the app, the auditor
plan: Chapter 5, 5.6; Chapter 5, 5.28; Chapter 5, 5.36; Chapter 8, 8.5; Appendix F; Appendix J.5
---

## In short
- The town sees totals about the system. Nobody sees a list of people.
- No figure is shown if fewer than 10 people stand behind it.
- Hidden numbers must not be easy to work out from other numbers.
- Figures about the books and the reserve are always shown, good or bad.
- The plan's public search by transaction number is not built. In a small town it would show who worked where.

## 1. The figures
The full list is in `data/public_figures.json`: 20 figures, with how each is counted.

| About | Shown | How often |
|---|---|---|
| Money | Credits created, retired, outstanding; cash cover; full cover | Weekly; full cover monthly |
| Books | The ledger's fingerprint | Daily |
| Books | Largest unexplained gap, even if zero, and hours to explain it | Monthly |
| Checks | Shifts checked; band of wrong records, with its margin | Monthly |
| Work | People who earned; hours by kind of work | Monthly |
| Shops | Shops taking part; total spent; wait for cash | Monthly |
| Fairness | Disputes, late pay, sanctions, safe reports | Monthly to yearly |

## 2. Rules for hiding small numbers
2.1 **Ten people.** If fewer than 10 people stand behind a figure, print "fewer than 10". Do not print the number, and do not print zero in its place. "Fewer than 10" may mean none.
2.2 **No working back.** If one number in a table is hidden, hide or join a second one. Otherwise people subtract.
2.3 **No subtracting over time.** If this week's running total less last week's would show fewer than 10 people, wait until it covers 10.
2.4 **Shops.** Show a type of shop only if it has at least 10 shops, no shop has more than half the total, and no two have more than 67% of it.
2.5 **No small places.** Whole town only. No street, site, employer or team.
2.6 **No crossing.** Never publish two personal facts together, such as age by job.
2.7 No list or rank of people, workers, shops, teams or areas.

The figure 10 is our choice. The national statistics office uses 10 in one research service. It also has rules like 2.2 and 2.4. Its service is not the same as a town website, so this is a guide and not proof that 10 is enough here.

**Example.** Hours in March (invented): gardening 2,400 (61 people), care 3,900 (88 people), tutoring 310 (7 people), all work 6,610. Tutoring has 7 people, so it is hidden. But 6,610 - 2,400 - 3,900 = 310, so anyone could work it out. Repair: join tutoring with gardening and print "gardening and tutoring, 2,710 hours, 68 people". The total still adds up: 2,710 + 3,900 = 6,610. And do not print the split later that year.

## 3. Showing bad news
3.1 Figures that are not about people are never hidden: the reserve, cover, the gap in the books, the number of checks.
3.2 Nobody may delay a figure because it is bad. A late figure is shown as "late", with the reason and the new date.
3.3 A corrected figure shows the old number, the new one and why.
3.4 Wrong records found are shown as a band until the running total reaches 10. The auditor and council always see the exact number.
3.5 Print the margin beside any estimate, in words: "Our best guess is 1.6%. The true figure is probably between 1.2% and 2.1%." (That is 48 wrong in 3,000 checks.)

## 4. What we changed from the plan
4.1 **Daily to weekly (council-11).** The plan publishes created credits daily (5.6). On a quiet day in Wattlemere a handful of people might work. Weekly is safer. The books are still checked daily, and the ledger's fingerprint is published daily. It is a code that says nothing about anyone. A stop is announced the same day.
4.2 **Transaction search dropped.** Section 8.5 offers a public address that returns the time and "anonymized location" of one record. A time and a place are often enough to name a neighbour. Instead a person can look up **their own** records, and the auditor can look up any.
4.3 **Rankings dropped.** Appendix F ranks regions. A town with honest checks finds more mistakes and would rank lower.
4.4 **One integrity score dropped** (8.5 and Appendix J.8). A single score lets a good mark in one place cover a bad one in another.

These are changes to the method. The plan's aim, that anyone can check the system without seeing people, is kept.

## 5. The clerk's list before publishing
1. Does each figure about people have 10 or more behind it?
2. Can a hidden number be found by subtracting, here or from an earlier page?
3. Does one shop make up more than half of any shop total?
4. Does each estimate show its margin and sample size?
5. Has a second person redone the sums?
6. Would someone in the town know who this is about? If yes, stop.

## Where the group disagreed
- The band in 3.4 passed 5 to 3. Noreen: "'Under 1%' is how bad news learns to hide." Adaeze would publish the count. Hana: "Three wrong shifts in March. Everyone at my work would have known whose." The owner should look at this one again.

## What a real expert must check
- Privacy expert: try to pick out invented people from a practice month of figures before anything real is published.
- Lawyer: duties to publish and to give out records if a public body runs this.

## Sources
- [Australian Bureau of Statistics, DataLab clearance](https://www.abs.gov.au/statistics/microdata-tablebuilder/datalab/datalab-clearance), released 19 November 2021.
- From the plan: 5.6, 5.28, 5.36, 8.5, Appendices F and J.
- Chosen by the group: weekly instead of daily, the band. Web pages were opened on 29 December 2026 with a page reader that returns a summary, sometimes from a stored copy. Someone must read the full pages before relying on them.
