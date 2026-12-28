---
id: B6
title: Results form
group: pilot
version: 0.1
status: Draft by a simulated working group
summary: Sets the one-page monthly form for pilot results, in totals only, and says which of the plan's measures were left out and why.
audience: The bookkeeper who fills it in, the auditor who checks it, and anyone in the town who reads it
plan: appendix F; appendix C, Data Collection; appendix I, I.7
---

## In short
- One form a month. Totals only. No names, wallets, places visited or scores.
- It is built from the variables in appendix F. Five measures were left out because they would break the safeguards. Two were added in their place, and two more about free choice and help.
- Any count that stands on fewer than 10 people is written "hidden", even when it is none. So "hidden" may mean 0.
- Bad news has its own box, and the box may not be empty.
- The computer version is `data/results.schema.json` (JSON Schema 2020-12). It refuses extra fields.

## 1. Who fills it in, and when
1.1 The bookkeeper fills it in by the 5th working day of the next month.

1.2 The outside auditor checks it by the 10th working day. The two roles are never the same person.

1.3 It is made public on the 11th working day, whether the news is good or bad, on paper at the desk and online. Appendix F allows 90 days. In a twelve-month pilot that is too late to act.

1.4 If a number is corrected later, the old number stays visible beside the new one, with the reason.

## 2. What is on the form
| Part | Main lines | From appendix F |
|---|---|---|
| Credits | Created, ended for bills, ended for cash, still held, for each earner and for each resident | cc_issued |
| Money | Trust account, cash cover, pay account, gap and its reason | ledger_variance |
| Work | Earners, hours, shifts confirmed and not, re-checks, lowest rate, paid jobs replaced | active_participants |
| Choice | Asked, said no, stopped, swapped some pay for credits, felt pushed | New |
| Help | People helped, people helped with no wallet, help refused over credits | New |
| Learning | Offered, started, finished | training_completion |
| Everyone can use it | Paper cards, "could you do it without help?" | In place of lifelink_proficiency_score |
| Fairness | Clear yes on signed records, complaints, appeals | consent_audit_rate |
| Service | Rating of the service from 1 to 5, shops, late swaps | ux_feedback_score |
| Power | Share of time on renewable power, only if the pilot runs its own building | renewable_uptime |
| What went wrong | At least one line | New |

## 3. What was left out, and why
| Left out | Why | Instead |
|---|---|---|
| preventive_attendance (share who had check-ups) | Beside a pay record it turns health into conduct | Nothing. Health results belong in health studies, with their own consent |
| lifelink_proficiency_score (test of a person, 0 to 100) | It is a score of a person | "Could you do what you came to do without help?" This tests the tool |
| Equity Distribution Ratio (low earners against high earners) | People may earn little through illness, care or free choice. The ratio calls that unfair | Largest gap in the rate for the same job. It should be 0 |
| Capability Growth Rate and Sustainability Balance Index | They are built from the scores above, or on scores with no stated method | The plain numbers |
| Rankings between places and maps of "compliance" | They reward good-looking numbers and shame small places | Each place beside its own last month |

3.1 Appendix F's **Economic Efficiency Index** is the value of confirmed work divided by credits created. In the plan's design credits are created to match confirmed work, so it is 1 by design. In a pilot where people swap their own pay it would only show how many chose to swap. Either way it says nothing about whether the work did good. The form shows the gap in the books instead.

3.2 Appendix F removes numbers that are far from the average before anyone sees them. **Repair:** never remove them. Mark them and look. A number far from the rest may be the one that shows theft or harm.

## 4. Rules a computer check cannot do alone
- **R1** Created, minus ended for bills, minus ended for cash, equals still held.
- **R2** The trust account is at least the credits held. The pay account is at least the work done and not paid, plus the work booked for four weeks.
- **R3** Credits created this month equal the dollars that people handed over for them this month.
- **R4** The people who prepare and check are different.
- **R5** If one hidden number could be worked out from the others, hide a second one.
- **R6** "Paid jobs replaced" and "help refused over credits" must be 0. If either is 1 or more, new work stops until it is put right. These two are never hidden, because they are alarms and count events, not people.

## 5. Worked example (practice figures, month 5)
In this example people swapped 30 dollars in every 100 of pay for credits.

| Line | Sum | Result |
|---|---|---|
| Pay up to now | 56,280 + 281,400 + 351,750 | 689,430 |
| Credits created up to now | 689,430 x 30% | 206,829 |
| Ended for bills | | 18,000 |
| Ended for cash | | 140,000 |
| Still held | 206,829 - 18,000 - 140,000 | 48,829 |
| In the trust account | | 48,829 |
| Cash cover | 48,829 / 48,829 | 100% |
| Work done, not paid | 250 hours x 46.90 | 11,725 |
| Work booked, next four weeks | 7,500 hours x 46.90 | 351,750 |
| In the pay account | 11,725 + 351,750 | 363,475 |
| Credits created this month | 7,500 x 46.90 x 30% | 105,525 |
| For each earner | 105,525 / 250 | 422.10 |
| For each resident | 105,525 / 30,000 | 3.52 |

The schema file holds this whole month as its example. The example, like everything here, is made up. In it one person or a few felt pushed, so the line says "hidden". It would say the same if nobody had. The chair must still act on it.

## 6. A short written page goes with it
6.1 At most one page: what we learned, what went wrong, what we changed.

6.2 A person's story is used only if they ask to tell it, read it first, and can take it back. Appendix F calls these "vignettes". No pay is given for them.

6.3 Personal records behind the form are kept only as long as the law and the Ethics group's rules say. Appendix F keeps raw data for 10 and 20 years. For a pilot that is too long, except where tax or wage law asks for it. The council of groups set 90 days for the place and times of a shift, or until a dispute ends.

## Where the group disagreed
- **Kiet** first wanted the low-to-high earner ratio kept, because funders ask for it. **Bronwyn** showed that a sick person would drag it down for being sick. It went.
- **Gus** wanted a line for each shop's sales. Other shopkeepers might not. It stays a total.

## What a real expert must check
- A statistician: whether hiding everything under 10 is enough in a town this size, and rule R5.
- A privacy adviser: storage times.
- An evaluator: that the monthly form is not mistaken for proof. The surveys and the comparison town do that work.

## Sources
- From the plan: appendix F table 7, formulas and retention; appendix C indicators; appendix I.7.
- Chosen by the group: 9 as the hiding limit, working-day limits, labour force of 15,000 in the example. The Audit group's figure for the smallest group shown takes over if it differs.
