# Independent review of the 63 papers

29 December 2026. One reviewer, an AI, who did not write the papers. All 63 papers, the data, the decisions and the minutes were read. This is not legal, tax or financial advice, and no real expert has looked at it.

**In one paragraph.** The papers hold together well. The rate, the pay total, the ceiling of 290,000, the closing periods, the nine governors and the public promises agree nearly everywhere. The budget, the money model, the town model and the ledger's test value were run again and gave the same numbers. The work left is mostly at the joins, where two groups promised slightly different things. Each item below is an improvement to make. "Argument" means that it changes what is claimed, promised or allowed. "Cosmetic" means a slip that changes nothing else.

**Second pass, same day.** The council of groups then took decisions 9 to 13 and changed council-1. They were applied through the papers and data, and the last column shows the result. Still open for real people: R1, R6, R7, R14, R15 and R20.

## 1. What needed a decision, and where it stands

| No | Where | What | Why it matters | Kind | Proposed repair | State |
|---|---|---|---|---|---|---|
| R1 | T2 rule 14, T6 rule G4, X2 | The later-stage 90-day cash rule is a switch. In the model, with half the income gone, it shuts booking in 25 of 60 months. A slope shuts it in none, but cash is late in 1 to 5 months over 50 runs. X2 had said only "1 month" | Workers carry one form, shops the other. In all 25 closed months the reserve held 4 times or more the credits still held, so the switch stops work because of last year's rush. The model never gets near 25% cash, so neither form is tested where it would be used | Argument, for the later stage only. The pilot is not touched | Now an explicit open question in T2 and T6, with a third form (book only what cash in the reserve already covers). My own trial run of that form, not in the group's files: no closed month, 0 to 3 late months over 50 runs. Run all three near 25% cash, then let Treasury decide with an economist, workers and shops | **Open for real people.** Set out in T2 and T6 |
| R2 | council-1, L4 5.5, T2 rule 10, B4, P1 | L4 says a shop never passes 1,000. The council lets a till pass it by day and swaps at night | The exemption that gave us 1,000 counts what one holder has "at any one time". A busy Saturday could take the pilot outside it | Argument | Swap at the moment the till reaches 1,000 and send the dollars once a day. Ask the lawyer first | **Fixed** (council-1). The part above 1,000 is swapped in the same step as the sale. A lawyer must still say if that is enough |
| R3 | B8, against A5, A6, V1, E7, S6, L5, B7 | The budget has no line for the trustee, the citizens' council (about 33,768), reviewers and appeal panel, checks on new trios (about 11,725), 12 paid testers, or a second hosting supplier | 4,846,562 is too low. A funder who finds this alone will doubt the rest | Argument (the size of the ask, not the idea) | Price the six lines and run `pilot_budget.py` again | **Fixed** as guesses. The full pilot is now 5,054,425 and the small version 118,111. Costs that nobody could fairly guess are listed as not known in B8 |
| R4 | L5 W9 and B3, against V4 part B and A5 2.3 | One promises pay on the usual day even when confirmers disagree. The other lets disputed hours wait up to 10 days | A worker would sign the first and live under the second | Argument | Pay all hours on the usual day and recover by agreement if the claim fails, or change W9 and B3 | **Fixed** (council-9). Agreed hours on the usual day; two uninvolved people decide the rest in 5 working days, or it is paid in dollars |
| R5 | A1 3.3, L3 task 18, P1 8.2, V4 A4 | Four papers name four payers for backup pay | On a bad night nobody would know who acts | Argument (a missing "who") | The trustee pays from the pay account, on the bookkeeper's list, by noon the next working day | **Fixed** (council-10). The trustee pays from the money set aside, when two keys say so. One gap is left: see R20 |
| R6 | A1 rung 3, S5 part 2, against T2 rule 7, L1 s 14, L5 S5 | Swaps can be held for 2 days when the books are badly out. The agreements promise next-day dollars | A shop has a supplier to pay | Argument | Say so in the agreement, or keep paying each holder up to an agreed sum during a hold | **Open for real people.** council-12 says that swapping goes on when new credits are stopped, which points to never holding swaps. A1 and S5 still allow 2 days and say that it is open |
| R7 | S3 and P1, against L3 | The integrity office holds an approval key. L3 puts it in the Checks house, which may not run what it later checks | The plan's own first rule is that these stay apart | Argument | Give seat B to another independent office, or say why this exception is safe | **Open for real people.** Noted in L3 and S3 |
| R8 | A3 4.1, against P1, P2 7.2, P3, L1 s 25, L3 task 28, `openapi.yaml` | A3 moved public totals from daily to weekly to protect people on quiet days. Five other places still publish daily | With 20 earners, one day's total can point to one person | Argument (privacy) | Publish only the seal's code each day, and the totals each week. Change all six together | **Fixed** (council-11). Totals weekly, only the fingerprint daily, in all six places |
| R9 | B1 and every pilot paper | "Riverbend" is called an invented town. There is a real suburb of that name in Logan City, Queensland | Its residents could think that their area was offered up. The papers promise never to do that | Cosmetic, but it could hurt | Choose a name that is on no Queensland map | **Fixed** (council-13). The town is Wattlemere |
| R10 | B5 part 5, against R4 test 4 and R6 rule 14 | A job is not eligible if someone was paid for it in the last two years (B5) or in the last 12 months (R4, R6) | This is the rule a union reads first | Argument | Use two years in all three | **Fixed**, as proposed |
| R11 | B8 1.2 | In the small real version volunteers confirm shifts and do every check. The full budget says "confirming is work too" | It asks for free work beside paid work | Argument | Add about 25 hours of confirming and 75 hours of checks: 100 x 46.90 = 4,690 before super | **Fixed**. Confirming, checks and keys are paid in the small version too |
| R12 | P4 3.2 and P6 1.2, against S4 and `flags.json` | A changed bank account waits 24 hours, or 2 days | A thief needs only the shorter one | Argument (a rule) | 2 days in all | **Fixed**, as proposed |
| R13 | B6 and `results.schema.json`, against A3 2.1 | B6 hides counts from 1 to 9 but prints 0. A3 prints "fewer than 10", which may mean none | A printed 0 beside a hidden number says that the hidden one is not 0 | Argument (privacy) | Follow A3 | **Fixed** in B6 and the schema. "Hidden" may now mean none |
| R14 | `privacy.json`, against council-7 | The pay record keeps hours for 7 years. The council kept amount, job and date | Hours are not a map of a life, but the texts differ, and wage law may ask for hours | Argument (a rule) | Ask the lawyer. If the law wants hours, the council's words should say so | **Open for real people.** E1 and ethics-7 follow council-7; `privacy.json` still keeps hours |
| R15 | A6 3.8 and 3.9 | The citizens' council holds a key seat and a ledger copy, and its handbook did not say so | Twelve people chosen by lot need help to do this | Argument (a missing "who") | Name who trains and pays the keeper | **Open for real people.** The rules are in A6; who trains and pays the keeper is not known |
| R16 | Gates G1 to G22 (B2) and stop rules G1 to G9 (T6) | Two lists use the same labels | "G2" means a lawyer's letter in one and a full stop in the other | Cosmetic | Call the stop rules SR1 to SR9 | **Fixed**, as proposed |
| R17 | V1, V4, V5, P3 | Examples at 35 and 40 credits an hour are under the lowest casual rate, 41.60 | They are marked as made up, or come from the white paper, and are above the legal casual floor of 33.05 | Cosmetic | Use a rate from R2 next time | **Fixed**, as proposed |
| R18 | `pilot.json` months, B8, A2 | The budget pays for four outside checks and a final audit. The month list shows three and a final | A clerk would ask when the fourth is | Cosmetic | Name the month | **Fixed**. Months 2, 4, 7 and 10, and a final audit in month 12 |
| R19 | clearinghouse-9 | "Over 1,000 by a person" can never happen now, since nobody holds more than 1,000 | Left over from the old limit | Cosmetic | Drop the words | Fixed in P1 and `day.json`; the decision record is left as it was voted |
| R20 | council-10, S3 3.7, P1 | Dollars go out only when two keys say so. One reason for a stopped night is that two key holders could not be reached | The same absence could then hold up the pay | Argument (a missing "who") | Name who may release the pay if two seats cannot be reached by noon, such as the trustee and one seat | **Open.** Noted in S3 |
| R21 | VR-10 (V1, V2, `verification.json`) | Hours were counted by the day a shift starts, so 24 hours in a row across midnight passed without a look. Found after the first review | A tired person gets hurt | Argument (a rule) | 12 hours in any 24 hours in a row | **Fixed** |
| R22 | A1, A5, P2, T1, T5, S5, L1, VR-26 | A correction that takes credits back needed no second key in most papers | One person could empty a wallet and call it a mistake | Argument (a rule) | Two keys, the person told first, and an appeal | **Fixed** |

## 2. Fixed in the papers

| Where | What was improved | Kind |
|---|---|---|
| E6, A16 | Wallet limits of 2,000 and 10,000 became the council's 1,000 | Argument |
| L4, L5, L6, L3, R2 rule 13 | 40 an hour became 46.90, and each sum was worked again (L6: 1,500 hours became about 1,279) | L4 and R2: argument. Others cosmetic |
| A1, A5, A6, E4 | Examples at 30 and 32 an hour were under the legal casual minimum of 33.05. They now use rates from R2 | Argument: no example should show pay below the law |
| A5 part 7 | 4,320 credits "stay in the wallet" broke the 1,000 limit. The rest is now cash in the bank | Cosmetic |
| A1 backup pay | About 111,000 became 33,768 for two days, from the pilot's own busiest week. After council-10 no new money is needed | Argument (cash needed) |
| L4 opening | "A pilot can run now" became "looks open, once a lawyer and the regulators agree" | Argument |
| E2 | The locks made misuse "unlawful". No such law exists, and it now says so | Argument |
| E3 rule 8 | "Lying is an offence" became "may be", for a lawyer | Argument |
| R6 | It said that pilot hours are paid in credits. Under route B they are paid in dollars first | Argument |
| P7, L4 | Paper vouchers in 5s and 10s now wait for a lawyer, because of the Currency Act rule in L4 | Argument |
| P4 | Offline money and vouchers count inside the 1,000 | Argument (a rule) |
| P6 10.1 | A shop could leave the same day. The agreement says 14 days | Argument (a rule) |
| T2, B4, L5 | The look at swaps over 2,000 is now told to shops before they join. T2 also says that everyday swapping needs a lawyer's yes | Argument |
| T2 rule 6, `parameters.json` | The first deposit is there on day 1, not 4 weeks before | Cosmetic |
| T6 | Backup pay by noon the next working day (A1). Cancelled booked shifts are paid (B7) | Argument (a rule) |
| X1 | Says why its total is 2,330,555 and T1's is 2,448,180 | Cosmetic |
| X2 | Late months over 50 runs, and what the test does not cover | Argument |
| X3 | "Cut deep poverty" became "studies link" | Cosmetic |
| V1 | The chance of catching a dishonest pair is lower in the busy months: 36%, not 56%, in 4 weeks | Argument |
| A2 | 2,400 checks a year became about 1,900, because work runs for 10 months. Margin 0.6 points, not 0.5 | Cosmetic |
| E1, E6, ethics-7 | 50,000 records and 5,000 shifts were given as the pilot's plan. It is 13,050 records and at most 1,875 shifts a month | Cosmetic |
| B1 | 2,448,180 is a ceiling in dollars. Weekend extras mean fewer hours, not more money | Argument |
| B4 | 33.05 is the national minimum. A shop's award may be higher, and super is extra | Cosmetic |
| B7 | "The 'stop' step" had no match in the audit ladder. It now says rung 3. The pilot group should confirm this | Argument (a rule) |
| B8, `pilot_budget.py` | "10 minutes each" is 10 minutes for both confirmers together. The total does not change | Cosmetic |
| L1 s 33 | After 7 years unclaimed money goes to the public office in the holder's name (council-3) | Argument |
| L3, S3, `duties.json` | Two different organisations, and a floor of 200 checks | Argument (a rule) |
| L6 | A payment to everyone is made in money, since only work creates credits | Argument |
| V4 | Wages sit in the pay account, not the trust account | Cosmetic |
| P1 | Two rows of the timetable were in the wrong order | Cosmetic |

The script that writes the rates papers (`data/tools/write.py`) was changed too, so that running it again does not undo R2 and R6.

## 3. What was checked

- **By script:** every rate in R2 (55 of 55 right), the budget, both models (the town model again after the town was renamed: same numbers), 25 book entries, the ledger's test code, sample margins and ranges, and plain sums in all papers.
- **The fixed ground.** No paper ties help to work, scores a person, keeps a location trail or takes scans. The only breaches were the example pay rates above.
- **Real organisations.** None is shown as taking part. The gates name Services Australia as having to answer, and say that nobody has asked.
- **Eight sourced facts opened on the web**, through a tool that summarises stored copies. All eight matched: the ASIC relief of 2 April 2026; the 1,000 and 10 million limits in its 2016 version; Fair Work Act s 323; Currency Act s 22; the JobSeeker income test; 26.44 and 33.05 an hour; BIS paper 972; the social security rule on exchange credits. The limits in the 2026 ASIC text are still unread. That is the first thing for a lawyer.
- **The real suburb** in R9 came up in a web search that listed [Logan City Council's page](https://logan.qld.gov.au/riverbend). The page itself was not opened.
- **Not checked:** the other sources, whether the plan's sections are quoted rightly in every case, and the law in any country.
