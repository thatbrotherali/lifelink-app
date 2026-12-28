---
id: X1
title: "The practice model: equations, code and results"
group: evidence
version: 0.1
status: Draft by a simulated working group
summary: A small computer model of one invented town that follows every credit from work to its end, and a fair re-run of the plan's own equations. It shows what must be true for the sums to work, not what people will do.
audience: Anyone who wants to check the sums, and any economist asked to improve them
plan: Chapter 5, 5.16 to 5.26; Chapter 8, 8.4 and 8.6; Chapter 9, Appendix A; Appendices C and E
---

**These are model results. Nothing has been trialled. How people behave in the model is our guess.**

## In short
- The model has two stages. The **pilot** has a dollar in the bank for every credit. The **later** stage lives on income from common resources and on public promises.
- In both, every credit ends in one of two ways: someone pays a dollar for it, or a public body goes without a dollar.
- With full cash behind it, every swap in the pilot was paid on time in every test that kept the stop rules on.
- The results printed in 5.21 cannot be worked out again. Values, data and code are missing. They are targets, not findings.
- One result changes a headline. By the plan's own equation, poverty falls to 2.3% by 2050, not under 1%. About 9.4% taking part, not 5%, would reach the goal.

## How to run it
1. Go to `data/model/`. Run `python3 run.py`. It needs only Python.
2. Change values in `params.json`. Each value says where it came from.
3. Read `results.json`. The same seed gives the same answer. Each case is also run 50 times with other seeds, to show the range.

## The model, step by step
Each month:
1. **Cash arrives.** Sponsor money in the pilot. In the later stage, 60% of the income from common resources.
2. **Shifts are booked.** Stop rules can cut bookings. They can never cut pay for work already done.
3. **People work.** At least 200 shifts, or 5% if that is more, are drawn at random and checked. Then: *credits created = confirmed hours x rate*.
4. **People use credits.** Some go on public bills. The rest go to shops.
5. **Shops** pay other local shops with 15% and swap the rest.
6. **The reserve pays.** What it cannot pay waits, and is still owed.
7. **The books are checked.** The program stops with an error if this is ever untrue:

*created = used for public bills + swapped for cash + cancelled + still held*

## Main values

| Value | Pilot | Later | From |
|---|---|---|---|
| People earning | 20, then 100, then 250 | 250 | pilot group; later: ours |
| Hours, rate | 30 a month, 46.90 credits | same | council of groups |
| Months | 12, with 10 of earning | 60 | pilot group; later: ours |
| Share of a wallet used each month | 70% | 70% | our guess |
| Share of that spent on public bills | 4% | 35% | treasury group; later: ours |
| Most one person may hold | 1,000 | 1,000 | council of groups; pay above it goes on as cash |
| Most public bills take | 100,000 a year | 100,000 a month | pilot group; later: ours |
| Money in | 1 dollar a credit | 470,000 a month, 282,000 of it for swaps, and 400,000 at the start | ours |

We picked the later values so that the sums just work. Nobody has offered that money. It is 5.64 million a year for 90,000 hours of work, which is about 46 full-time jobs at 38 hours a week.

**One difference from the real pilot.** The pilot group pays wages in dollars first, and each person may then swap some for credits. That is what the law allows today. Our model shows the plan's full design, where all pay arrives as credits. If people swapped 30% of their pay, the pilot figures below would be about 30% as large.

## Base results

| | Pilot, 12 months | Later, 60 months |
|---|---|---|
| Credits created | 2,330,555 | 20,062,507 |
| Used for public bills | 50,121 | 3,583,012 |
| Swapped for dollars | 2,280,434 | 16,380,574 |
| Still held at the end | 0 | 98,920 |
| Most held at any month end | 108,257 | 98,922 |

**Worked check, pilot.** 50,121 + 2,280,434 = 2,330,555. That is every credit created.

**Who paid?** In the pilot the sponsor put in 2,330,555 dollars and got back 50,121, because public bodies chose to go without that much. So sponsors paid 2,280,434 and public bodies 50,121. The credits were not borrowed. They were not free.

**Why the treasury group's total is higher.** Papers T1 and B1 say 2,448,180, the ceiling if every booked hour is worked. Here 95 in 100 booked shifts are worked, which is our guess. Paper T1 has 97,927 used for bills, because it takes 4% of all pay. We take 4% of what people use from their wallets, after pay over the 1,000 limit has gone out as cash.

## The plan's own equations

### Sections 5.17 to 5.22

| Printed result | What we found |
|---|---|
| Unemployment 10% to 3% | As printed, 5.18 takes unemployment to 0.7% in five years **with no credits**, because normal growth of 3.1% counts as new jobs. Subtract normal growth, use the plan's own growth gain, and full use gives 2.2% to 5.3%. Moderate use gives 6.4% to 7.8%, where the plan says 6%. |
| Growth up 2.6 points | Not worked out anywhere. At the plan's multiplier of 1.3 it needs extra spending of 6% to 10% of GDP a year that takes nothing away elsewhere. |
| Debt down 14 points | If interest equals normal growth, the claimed growth alone gives a fall of 9 to 17 points. The size is possible. The credits are not shown to cause it. |
| Prices within 1 point | Cannot be checked: the effect of the output gap is not given. |
| Gini 0.43 to 0.31, poverty down 65%, swings down 38% | No equation for any of them. |

**Missing:** the output gap effect (alpha), the starting gap, the inflation target, M2 as a share of GDP, credits created and handed in each year, credit pay and employment levels in 5.19, the interest rate, any equation for inequality or poverty, the starting data and the code of the 1,000 runs.

One more check. Going from 90 to 97 people in work out of 100 is 7.8% more workers. If growth is 2.6 points higher from year one, output is 13.3% higher after five years. Each worker would also have to produce about 5% more.

### Section 8.4
1. The size of the credit supply cannot be found without the starting civic output and M1. We tried several. Credits came to between 1.4% and 24% of M1. The plan says 8 to 12%.
2. Two equations disagree. By one, credits change hands about 1.1 times a year. By the other, it must be 3 to 5 times, if civic output starts at 5 to 20% of GDP.
3. The danger lines (lambda under 0.15, gamma over 1.3) do not come from the issuing rule. It settles on both sides of them.
4. The 27% reserve is an input, not a result.

### Section 8.6

| Printed | Result |
|---|---|
| Poverty under 1% by 2048 | 9.3 x e^(-0.0575 x 24) = 2.3% in 2050, and 1% in 2065. To reach 1% by 2050, 9.4% must take part. |
| Gini change -0.84 | Right sum, missing unit: 0.84 points out of 100. So 39.0 becomes 38.2 in ten years. |
| 576 jobs a centre | The arithmetic is right. If the multipliers already include the first jobs, it is 120 x 2.5 x 1.3 = 390. |
| Audit sample of 1,500 (8.5) | The formula gives 753. Keeping 1,500 is sensible, because records from one centre are alike. |
| Growth 3.2 to 3.5 points higher | 0.68 x 5 = 3.4 fits. But 0.68 cannot come from data on civic output, because nobody has recorded any. |

## What the model can say
1. Whether the books balance under a rule.
2. How long people wait for cash if money stops.
3. Which stop rule acts first, and what it costs in lost shifts.

## What it cannot say
1. Whether people will take part, or shops will accept credits.
2. Anything about poverty, jobs outside the scheme, or the national economy.
3. Real price effects. The price part is a rough sketch with four guessed values.
4. Whether the work did anyone any good.
5. What happens inside a month. It counts month by month, so it overstates how much pay goes over the 1,000 limit and out as cash.

## Where the group disagreed
- Anselm abstained on publishing: guessed behaviour can look like evidence. The warning at the top is the answer.
- Yusra wanted a repaired national model. The group said no: nobody has the values.
- Linnea asked for "who paid?" to stand in the main results, not a footnote. Agreed.

## What a real expert must check
- An economist: the repaired jobs equation, and whether the later stage is worth modelling at all.
- An accountant: the "who paid" sum.
- A statistician: how false shifts are spread and found.
- The owner: the values that were used for 5.21, if they still exist. If they do, we will gladly run them.

## Sources
- Files: `data/model/params.json`, `town.py`, `plan_equations.py`, `run.py`, `results.json`.
- Values from other groups: `data/pilot.json`, `data/parameters.json`, `decisions/audit.json`, `decisions/council.json`.
- Plan: chapter 5, 5.16 to 5.26; chapter 8, 8.4 to 8.6; chapter 9, Appendix A; Appendix C; Appendix E.
