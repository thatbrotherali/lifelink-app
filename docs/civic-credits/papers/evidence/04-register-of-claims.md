---
id: X4
title: "Register of the plan's claims: shown, arguable, not shown"
group: evidence
version: 0.1
status: Draft by a simulated working group
summary: 49 checkable claims from the plan, each with a finding, whether it matters, and a repair that keeps the argument as strong as it truthfully can be.
audience: The owner, when updating the documents, and anyone who wants to check them
plan: Chapter 5, 5.3 to 5.51; chapter 6; chapter 8; chapter 9, Appendix A; Appendices C, E, K and N
---

## In short
- We checked 49 claims: 3 are supported, 17 partly, 13 are not shown, and 16 are errors.
- 29 change the argument. 17 are slips: fix the text and nothing else moves.
- We chose claims that looked important or doubtful. So these counts are not a score for the whole plan.
- The core survives: pay for useful public work, show who backs it, make every credit end, and check the work.
- What must go is certainty. The plan has not been tested. Saying so is what makes a pilot worth paying for.

## How to read this
1. **Supported**: a source or a sum backs it. **Partly**: right in part, or right sum with a weak base. **Not shown**: no source found, or values are missing. **Error**: a source or a sum says otherwise.
2. "Not shown" does not mean false. It means the reader cannot check it yet.
3. The claims are in our words, shortened. Read the section before changing it.
4. The reason for each finding is in `data/claims.json`, under `why`.

## The five repairs to make first
1. **K01 to K03. The BIS papers.** They are about other subjects. Take them out before anyone outside opens them. Then call the 25% reserve a choice.
2. **K22 and K23. Poverty by 2050.** Use the plan's own equation: 2.3% at 5% taking part, and under 1% at about 9.4%. This is stronger, because the reader can check it.

   *Worked sum:* rate = 0.5 x 0.035 + 0.8 x 0.05 = 0.0575 a year. 9.3 x e^(-0.0575 x 24) = 9.3 x 0.2516 = 2.34%.
3. **K16 to K19. The model results.** Rename section 5.21 "Targets a pilot and an open model must test". Each figure may stay with the word "target".
4. **K25 and K26. Prices and debt.** Say "the risk is small while the total is small" and "owed, but not borrowed".
5. **K05 and K49. Precedents.** Use WIR for slumps, not for money without debt. Add Marica, the best living example.

## Errors
| No | The plan says | Where | Does it matter? | Repair |
|---|---|---|---|---|
| K01 | BIS Working Papers 943, 972 and 1008 are about local currencies. | 8.1.1, 8.4, 8.6, Appendix A in chapter 9 | Yes, changes the argument | Remove all three. For WIR cite Stodder and Lietaer 2016. For numbers that rested only on these papers, write 'chosen by us, to be tested'. |
| K05 | WIR proves that money without debt works. | 5.40, 5.41 (use of WIR as proof) | Yes, changes the argument | Use WIR for what it shows: a second money can grow when ordinary money is short. Say that Civic Credits work differently: they are owed by the Authority, but not borrowed. |
| K09 | Bolsa Familia cut poverty by 55% and the Gini index from 0.58 to 0.51. | 5.40, 5.41, chapter 6 table | Yes, changes the argument | Use IPEA's figures. They are still strong: that much for under 0.5% of GDP. |
| K17 | The jobs equation (5.18 and 5.21) links growth to employment correctly. | 5.18, 5.22 | Yes, changes the argument | Subtract normal growth: change in jobs = 0.6 x (growth - normal growth) - 0.2 x (inflation - target). |
| K22 | Poverty falls under 1% by 2048, with 95% certainty. | 8.6, Appendix A in chapter 9 | Yes, changes the argument | '2.3% by 2050 at 5% taking part. Under 1% by 2050 needs about 9.4% taking part.' The aim survives, with a clear price. |
| K23 | The 10,000 runs give an average of 0.93% in 2050. | Appendix A in chapter 9 | Yes, changes the argument | Publish the code. Until then remove the certainty figure. |
| K24 | The plan's price rule keeps prices within 1.5% when reserves are at least 25%. | 8.6, Appendix A in chapter 9 | Yes, changes the argument | Drop the rule. Watch a basket of 100 local prices against a comparison town, as the treasury group proposes. |
| K25 | Credits cannot cause inflation because they match output. | 5.4.3, 5.14, 5.16, white paper | Yes, changes the argument | 'The risk is small while the total is small and shops have room. We will measure it and stop if it moves.' |
| K27 | Two equations in 8.4 agree on how many credits there are. | 8.4 (equations 3 and 4) | Yes, changes the argument | Use one rule: confirmed hours times the rate. Treat speed as something to measure. |
| K28 | The system becomes unstable if lambda is under 0.15 or gamma over 1.3. | 8.4 | No, a slip | Remove them. Real danger comes from cash running short, which this equation does not contain. |
| K31 | A 1% rise in verified civic output raises GDP by 0.68%, from 50 countries, 2010 to 2022. | 8.6, Appendix A in chapter 9 | Yes, changes the argument | Name the real series used, or withdraw it. A fair sentence: 'studies link better health and schooling to growth; the size varies'. |
| K37 | The world's swings in growth fall 30%. | 5.51, 8.6 | Yes, changes the argument | Say 'about 2.5% at one worker in ten, if the equation is right'. Or leave it out. |
| K40 | Poverty falls 0.45 per 1% rise in credits in use, from Banerjee and others 2021. | Appendix E | Yes, changes the argument | Remove the number. For cash payments use the Bolsa Familia and Alaska results above. |
| K42 | GDP grows 3.3% a year in all projections. | Appendix A in chapter 9 (table C) | No, a slip | Make the table and the text use one rate. |
| K45 | Version 2.0 was certified in March 2026 by a Global Review Council. | Appendix N | Yes, changes the argument | Mark the register as an example of how versions would be kept. Leave approval empty until someone real gives it. |
| K46 | The plan has UNDP and OECD endorsement. | 5.42 (heading) | Yes, changes the argument | Change the heading to 'Fits with UNDP and OECD themes'. |

## Not shown
| No | The plan says | Where | Does it matter? | Repair |
|---|---|---|---|---|
| K02 | Evidence from the BIS shows trust holds when reserves are above 20 to 25%. | 8.3 | Yes, changes the argument | Say 25% is a design choice. Use 100% cash in the pilot, and the 90-day cash test later. In our model, when half the income failed, the 25% rule alone left cash late in 50 of 60 months. |
| K03 | Local currencies stay stable when yearly issue is under 8 to 12% of M1, as WIR and BerkShares show. | 8.1.1 | Yes, changes the argument | Say: 'Schemes that lasted were very small beside the national money. Nobody has tested 8 to 12%.' Grow in steps with a stop after each. |
| K04 | WIR turnover is 1.5% of Swiss GDP. | 5.40 | No, a slip | Give the turnover and the year: about 1.6 billion francs in 2005. |
| K07 | WIR speed is 1.04 and its inflation gap is under 0.5% over 30 years. | 8.1.3 | No, a slip | Use 2.58 (2005) with its source, and drop the inflation figure. |
| K11 | M-Pesa reaches 96% of households, moves 50% of GDP, and raised female-led business by 11%. | 5.40 | No, a slip | Use those two figures. They are about poverty, which is the point. |
| K13 | India's programme cut rural poverty by 40%; Ethiopia's by 35%; Korea's by 25%. | Chapter 6 benchmark table | Yes, changes the argument | Remove the ranking column. Keep the list as programmes to learn from, each with its own source. |
| K14 | European pilots raised the chance of a job by 15 to 25%. | 5.40 | No, a slip | Say time banks report better confidence and company, and that effects on jobs are not known. |
| K16 | The model shows unemployment falling from 10% to 3% and growth 2.6 points higher. | 5.21 to 5.23 | Yes, changes the argument | Call these 'targets to test'. Publish the missing values and code, or replace the section with X1. |
| K18 | Public debt falls 14 points in ten years. | 5.21, 5.22, 5.23 | Yes, changes the argument | Say 'if growth rises as hoped, debt would shrink beside the economy'. Do not credit it to the credits. |
| K19 | The Gini index falls from 0.43 to 0.31, poverty falls 65%, median income rises 22%, swings fall 38%. | 5.21 | Yes, changes the argument | Remove, or add an equation and data. A household survey in the pilot can measure income for those who took part. |
| K29 | The simulation gives a share of 8 to 12% of M1 after ten years. | 8.4 | Yes, changes the argument | State both values, or say 'a share we chose as a limit'. |
| K43 | Under current pilot simulations settlement takes under 2 seconds. | 8.2 | No, a slip | Write 'design target: under 2 seconds'. |
| K44 | All data and code are in a public repository. | Appendix A in chapter 9, Appendix K, Appendix N | Yes, changes the argument | Publish the practice model in this folder first. It is small, but it runs, and anyone can check it. |

## Partly right
| No | The plan says | Where | Does it matter? | Repair |
|---|---|---|---|---|
| K08 | WIR has 60,000 firms (5.40) and 30,000 firms (Appendix E). | 5.40, Appendix E | No, a slip | Write 'about 60,700 client firms in 2005' in both places, and look up today's number. |
| K10 | Alaska's dividend cut poverty by 20%, or about 2 points a year. | 5.40, 5.41, 8.1.3 | No, a slip | Write '2.5 to 4 points lower each year than it would have been'. This is better for the plan than the printed 20%. |
| K12 | India's work guarantee is 100 days, 2005 to present. | 5.40 | No, a slip | Update the text and the date. Add the lesson on who pays above the limit. A lawyer should check the start date. |
| K15 | Every step has already proven feasible and able to grow. | 5.42, 5.44 | Yes, changes the argument | 'Each part has been tried somewhere, with mixed results. Joining them is new, so it must be tested.' That is a better reason for a pilot. |
| K20 | The Gini change is -0.12 x 0.7 x 10 = -0.84. | 8.6 | Yes, changes the argument | Write '0.84 points'. To reach 30 by this route takes about 107 years, so the target needs another cause: a floor of income, services and fair tax. |
| K21 | Global inequality starts at 0.39 (8.6) and at 0.62 (chapter 6). | 8.6, chapter 6 | No, a slip | Name the measure each time and use one in all tables. |
| K26 | Credits are debt-free and leave the budget neutral. | 5.16, 8.1.2, white paper | Yes, changes the argument | 'Owed, but not borrowed.' Say who pays, and in which year. |
| K30 | Reserve cover of 27% comes out of the model. | 8.4 | No, a slip | Call it an assumption. X1 has a reserve that fills and empties. |
| K32 | 5% growth in civic output gives 3.2 to 3.5 points more growth. | 8.6 | No, a slip | Keep the sum as an example only, marked 'if'. |
| K33 | Each centre supports 576 jobs. | 8.6 | Yes, changes the argument | Say '120 direct jobs, and perhaps up to 390 in all, before counting jobs lost elsewhere'. |
| K34 | 250,000 centres give 144 million jobs. | 8.6 | No, a slip | Use '30 million direct jobs' as the firm number: 250,000 x 120. |
| K35 | A centre costs 1.5 million USD a year to run and has 120 to 180 staff. | Appendix E, 8.6 | Yes, changes the argument | Give a cost for each country group, and show pay apart from other costs. |
| K36 | The audit sample needs 1,500 records in a million. | 8.5 | No, a slip | Keep 1,500 and give a reason: records in one centre are alike, so doubling is a sensible allowance. Or say the margin is 0.7. |
| K38 | The two-year pilot fits in 7.5 million USD. | Appendix C with Appendix E | Yes, changes the argument | Add both lines, or start smaller. The pilot group's Wattlemere budget does this. |
| K39 | The pilot can detect a 10% change in income with 90% power. | Appendix C | No, a slip | Use a lottery for places and a comparison town, and say what one town cannot show. See X5. |
| K41 | Global median output per hour is 23 USD, from World Bank series NY.GDP.PCAP.PP.CD. | 8.1.1, 8.4 | No, a slip | Say 'a yardstick of about 23 USD an hour, our estimate', and show the division. It is not the unit, so nothing else moves. |
| K47 | 1% of GDP spent on centres gives a net gain of about 1.95%. | Chapter 6, impact section | Yes, changes the argument | Give a range that starts at zero, and name the source of each multiplier. |

## Supported
| No | The plan says | Where | Does it matter? | Repair |
|---|---|---|---|---|
| K06 | WIR use rises in slumps and falls in booms. | 5.16, 5.40 | Keep | Keep. Add: 'this is a finding about trade credit between firms, not about pay for public work'. |
| K48 | The weights in 5.9, 8.2 and 8.4 add up to one. | 5.9, 8.2, 8.4 | Keep | Keep. Add that the weights were chosen, and who may change them. |
| K49 | Income from common resources can pay for a local money. | 5.8, civic charter for resources | Keep | Add Marica to 5.40. It is the plan's best living example and it is missing. |

## Where the group disagreed
- **Anselm** wanted "error" for every unsourced number. **Teodora** kept "not shown" apart: a missing source is a gap, not a mistake.
- **Dell** asked that repairs be written as sentences the plan can use. The group agreed.
- **Kavita** thought K05 (WIR) was only a slip. Anselm showed that the plan uses WIR to say money without debt works. It was changed to "changes the argument".

## What a real expert must check
- An economist: K16 to K19, K24, K25, K27, K28, K33.
- A statistician: K22, K23, K36, K37, K39.
- The owner: any working papers behind sections 5.21, 8.4 and 8.6. One missing file could move a claim from "not shown" to "supported".

## Sources
- Findings, reasons and places: `data/claims.json`. Sums: `data/model/plan_equations.py` and `results.json`.
- Precedents and links: paper X3 and `data/precedents.json`.
- BIS: [943](https://www.bis.org/publ/work943.htm), [972](https://www.bis.org/publ/work972.htm), [1008](https://www.bis.org/publ/work1008.htm), opened 29 December 2026.
- K40: only a [search result list](https://www.nber.org/papers/w26346) was read, not the paper.
- The editor's notes of October 2026 at the top of chapter 5 had already corrected several of these. We agree with them.
