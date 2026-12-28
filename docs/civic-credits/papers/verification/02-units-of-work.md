---
id: V2
title: What counts as one unit of work, by area
group: verification
version: 0.1
status: Draft by a simulated working group
summary: An hour of agreed work is the unit in all 12 areas. Results are written down beside it, but do not set the pay.
audience: Rate setters, organisations that offer work, and workers
plan: Chapter 5, 5.9 annex, 5.8 and 5.13
---

## In short
- One hour is the unit everywhere. We count it in minutes.
- Results are counted too: classes, crates, closed work orders. They explain the hour. They do not replace it.
- Piece work pays the higher of the pieces and the hours, day by day.
- Nobody is paid by the patient, arrest, case or kilowatt hour.
- Required training, handover, waiting on duty and travel between jobs are work.

## Why not the plan's units?
Section 5.9 suggests "verified output units", such as a procedure, a kilowatt hour or a response event. It is good to know those numbers. As a way to pay people they have three problems.

First, people do more of what is paid for. Pay by treatment and there are more treatments, needed or not. Second, many people share one result. A kilowatt hour has no single author. Third, one unit of water and one hour of teaching would both create credits, by different rules, and the same work could be counted twice: once as hours and once as output.

The repair keeps the plan's aim. The hour creates the credit. The result is the evidence that the hour was real, and tells planners what the town got.

## Rules
1. **An hour is 60 minutes of agreed work.** Count minutes. Round only the final amount, to the cent (VR-08).
2. **These count as work:** set-up and cleaning up, handover, notes, required training and meetings, waiting on duty, and travel from one job to the next in the same shift.
3. **These do not:** the trip from home to the first job, and unpaid meal breaks that were really free. An award may be more generous. Then the award counts.
4. **Breaks.** The app suggests a break of 30 minutes in every 5 hours. A missed break is counted as work, and the leader gets a note.
5. **Overtime.** Agree on it first. If the organisation asked for the hours, or knew and let them happen, they are owed. This group hands over the hours. The rate group and the award decide the higher rate.
6. **Long hours.** Over 12 in any 24 hours, or 38 in a week, a person looks before pay (VR-10). The system never cuts the hours. If someone also has another job, we cannot see it and do not ask for proof. The app only reminds them to rest.
7. **Teams.** Each person gets their own hours. The count is for the team.
8. **Long tasks without a shift** (a report, a mural): agree on the hours first, in stages of at most 38 hours. Each stage ends with something handed over. More hours need a new yes from both sides.
9. **Not in version 0.1:** use of police powers, and the work of judges. If someone else must confirm a judge's day, that person has a hold over the judge. A lawyer has to solve that first.
10. **Remote work** counts the same. The proof is what was handed over or the booked session. No screen pictures, no counting of keys, no camera.

## The 12 areas

| Area | One unit | Main proof | Never pay for |
|---|---|---|---|
| Health | Hour on shift, with handover and notes | Roster, licence, coordinator | Patients treated, or getting well |
| Education | Hour of teaching or helping, plus agreed preparation | Class took place | Marks or pass rates |
| Safety | Hour on duty, with training and standby | Duty roster, licence | Arrests, fines, call-outs |
| Utilities and infrastructure | Hour on the job, with set-up | Work order closed, photo, meter | Kilowatt hours or kilometres |
| Environment | Hour of field or sorting work | Photo, count, machine booking | Tonnes of carbon |
| Municipal | Hour at the desk or on inspection | Roster, work order closed | Permits granted or refused |
| Social care | Hour with or for the person, plus travel between clients | The person's yes, roster, licence | Anything about their health |
| Culture | Agreed hour, with rehearsal | Work handed over or event held | Views, likes, sales |
| Research and technical | Agreed hour, in stages | Report or code handed over | A certain result |
| Agriculture and food | Hour in field, shed or kitchen | Count, start and finish | Pieces without hours |
| Transport | Hour on duty, with loading and waiting | Vehicle booking, total kilometres | Speed or drops an hour |
| Justice | Agreed hour of registry, interpreting, mediation | Sitting took place | Cases won or closed |

The table of areas in section 5.13 is scrambled in our copy, so the names above are short ones, the same as in the rate group's list of jobs. The full list, with proof ids, is in `data/verification.json`.

## Worked example: piece work
Public figure: for casual pickers at level 1, Fair Work gives a floor of **32.18 AUD an hour** from 1 July 2026. Our invented bin rate is 2.40 credits. One credit is meant to equal one dollar. The day has 8 hours.

| Day | Bins | Bins x 2.40 | 8 hours x 32.18 | Paid |
|---|---|---|---|---|
| Wet Tuesday | 100 | 240.00 | 257.44 | **257.44** |
| Dry Wednesday | 120 | 288.00 | 257.44 | **288.00** |

The two days are not added together first. A good Wednesday cannot pay for a bad Tuesday.

## Worked example: home care
A carer visits three clients: 60, 45 and 60 minutes, with 20 and 15 minutes of travel between them. That is 165 + 35 = 200 minutes. At the casual rate for a home helper, 52.00 (paper R2): 200 / 60 x 52.00 = **173.33 credits**. We store "travel between jobs, 35 minutes". We do not store the streets. The minutes go too after 90 days, or when a dispute ends. The amount, the job and the date stay.

## Where the group disagreed
- Fenella says an hour can be slow on purpose. Tobiah answered that a leader notices this by lunch, and that a rate for each metre of path gives you bad path. The vote for hours was 8 to 0.
- Dewi wants the results published for each area, or people will not learn what the hours bought. Agreed: totals only, with the audit group's rule on small groups.

## What a real expert must check
- An award specialist, job by job: travel, sleepovers, split shifts, minimum shift length, overtime.
- A lawyer: whether creative and research stages make someone an employee or a contractor.
- Work safety: our limits are not safe hours for every job. The model code on fatigue suggests less for risky work.

## Sources
- Plan: Chapter 5, 5.8, 5.9 annex, 5.13.
- [Fair Work Ombudsman, horticulture pay and piece rates](https://horticulture.fairwork.gov.au/pay-and-piece-rates): the floor for each day, and the 32.18 figure.
- [Fair Work Ombudsman, piecework records](https://horticulture.fairwork.gov.au/piecework-records): hours have to be recorded for piece workers too.
- [Fair Work Ombudsman, maximum weekly hours](https://www.fairwork.gov.au/tools-and-resources/fact-sheets/minimum-workplace-entitlements/maximum-weekly-hours): 38 hours, and what makes extra hours reasonable.
- [Fair Work Ombudsman, unpaid work](https://www.fairwork.gov.au/starting-employment/unpaid-work): compulsory training and meetings are paid time for employees.
- [Safe Work Australia, model code on fatigue, September 2025](https://www.safeworkaustralia.gov.au/sites/default/files/2025-09/modelcop_fatigue_sept2025.pdf): the break in rule 4. We read the first 100,000 characters. We did not find it on the Queensland list of codes, so it is guidance here and not law.
- Council: `decisions/council.json` (council-6, council-7).
- Web pages were read on 29 December 2026. Some came as stored copies, so check them again before relying on them.
