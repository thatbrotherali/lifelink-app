---
id: L3
title: Who may do what: separation of duties
group: law
version: 0.1
status: Draft by a simulated working group
summary: Lists every important task, who does it, who answers for it and who must never do it, so that no one person or office can make credits alone.
audience: Everyone who runs a part of the system, and anyone who audits it
plan: 5.28 (3 and 4); 5.29; 5.31; Appendix B; Appendix H.1 and H.2
---

## In short

1. No one person can do work, confirm it, create the credits and pay them out.
2. The people who write the rules do not run the machine. The people who run it do not hold the money. The people who check do none of these.
3. For every task one named office answers for it.
4. The plan breaks its own rule here. We say where and mend it.
5. The full list, with who is asked and who is told, is in `data/duties.json`.

## 1. The five separate houses

| House | It may | It may not |
|---|---|---|
| **Rules**: Authority board | Set rules inside the law | Create credits, hold money, confirm work, audit |
| **Work**: employers and confirmers | Offer and confirm work | Create credits, set rates |
| **Machine**: clearinghouse | Check, create, move and retire credits | Hold the cash, change rules, confirm work |
| **Money**: reserve trustee | Hold cash, pay swaps, say each day what is there | Create credits, lend the money |
| **Checks**: audit, integrity and privacy offices, tribunal | Look at anything, stop wrongdoing, hear appeals | Run any task they later check |

## 2. Rules

**2.1** One person may hold a post in only one house. A close family member of a post holder may not hold the matching post in another house.

**2.2** A worker never confirms their own shift, or a relative's. The two confirmers are two different people.

**2.3** To create credits two people from two different organisations must each unlock a key (paper S3). Each checks two things: confirmed work and the trustee's cover notice for that day. No notice, no credits.

**2.4** The person who writes a software change does not approve it alone.

**2.5** The team that compares the books is not the team that creates credits.

**2.6** The integrity worker who builds a case does not decide it. The office that decides does not hear the appeal.

**2.7** Software may warn. It never decides about a person.

**2.8** If someone is away, a named stand-in from the **same** house steps in. If there is none, the task waits. Confirmed work is paid in money on time (task 18).

**2.9** The board reviews the list each year. The audit office picks three tasks a year and checks who really did them.

**2.10** In a small town one person will be tempted to wear two hats. Allowed: the same person may be the desk helper and the clerk. Never allowed: any pair in the last column of the table.

## 3. The table

"Does it" is the person who carries out the task. "Answers for it" is the one office blamed if it goes wrong.

| No | Task | Does it | Answers for it | Must never do it |
|---|---|---|---|---|
| 1 | Make or change the law and the yearly limit | Parliament | Parliament | Clearinghouse operator, Employer, Software supplier |
| 2 | Set the rules inside the law | Authority board | Authority board | Clearinghouse operator, Reserve trustee, Audit office |
| 3 | Work out a job's rate | Rates panel | Authority board | Employer, Clearinghouse operator |
| 4 | Offer listed work and keep the workplace safe | Employer | Employer | Clearinghouse operator, Audit office |
| 5 | Do the work and enter the shift | Worker | Worker | First confirmer, Second confirmer |
| 6 | Confirm the shift the first time | First confirmer | Employer | Worker, Close family of the worker, Clearinghouse operator, Second confirmer |
| 7 | Confirm the shift the second time | Second confirmer | Employer | Worker, Close family of the worker, Clearinghouse operator, First confirmer |
| 8 | Check 5% of shifts at random, at least 200 a month | Random checker | Integrity office | First confirmer, Second confirmer, Worker, Clearinghouse operator |
| 9 | Run the nightly checks and create credits | Clearinghouse operator | Clearinghouse chief | Authority board, Employer, First confirmer, Second confirmer, Reserve trustee, Audit office |
| 10 | Unlock the key that creates credits | Two key holders from different organisations | Clearinghouse chief | Any one person alone, Authority board, Reserve trustee |
| 11 | Confirm in writing each day that the cover is there | Reserve trustee | Reserve trustee | Clearinghouse operator, Authority board, Employer |
| 12 | Hold the reserve money | Reserve trustee | Reserve trustee | Clearinghouse operator, Authority board, Ministry of finance, Employer |
| 13 | Pay cash for swapped credits | Reserve trustee | Reserve trustee | Authority board, Employer |
| 14 | Retire credits handed in for bills or cash | Clearinghouse operator | Clearinghouse chief | Shop, Authority board |
| 15 | Sign a promise to accept credits for bills | Public body | Public body | Clearinghouse operator, Employer |
| 16 | Compare the books every night | Clearinghouse books team | Clearinghouse chief | Clearinghouse team that creates credits |
| 17 | Stop new credits, and start them again | Any one key holder to stop. Two from different organisations to start again (council-12) | Authority board | Software acting alone, Shop |
| 18 | Pay confirmed work in money when credits are stopped, from the money set aside for the shift | Reserve trustee, when two key holders say so | Reserve trustee | Worker, First confirmer, Second confirmer, Any one key holder alone |
| 19 | Look into a warning flag about a person | Integrity case worker | Integrity office | Software acting alone, First confirmer, Second confirmer, Employer |
| 20 | Decide a penalty | Integrity office | Integrity office | Integrity case worker on the same case, Authority board, Employer, Clearinghouse operator |
| 21 | Hear an appeal | Appeals tribunal | Appeals tribunal | Integrity office, Authority board, Clearinghouse operator, Employer |
| 22 | Audit the money and the rules | Audit office | Audit office | Authority board, Clearinghouse operator, Reserve trustee, Anyone who sold the system software |
| 23 | Check privacy and approve the privacy assessment | Privacy regulator | Privacy regulator | Clearinghouse operator, Software supplier |
| 24 | Review automatic rules for unfairness | Ethics board | Ethics board | Software supplier, Clearinghouse operator |
| 25 | Change the software in use | Software team | Clearinghouse chief | The person who wrote the change, as its only approver |
| 26 | Try to break in, under agreed rules | Outside security testers | Security lead | Software team, Clearinghouse operator |
| 27 | Run the vote for elected governors | Public election office | Public election office | Authority board, Clearinghouse operator, LifeLink |
| 28 | Publish the daily fingerprint, and the totals each week | Clearinghouse operator | Clearinghouse chief | Anyone wanting to publish a named person's record |
| 29 | Give food, a bed, care, safety or information | The help service | The help service | Anyone who asks to see credits, work or checks first |
| 30 | Close the system and pay holders out | Reserve trustee | Authority board | Clearinghouse operator, Employer |

## 4. Worked example: three false shifts (practice)

A supervisor invents 3 shifts of 4 hours at 46.90 credits. That is 3 x 4 x 46.90 = **562.80** credits.

1. The supervisor can confirm once only. A second person must agree (tasks 6 and 7).
2. If the second person is in on it, the 5% random check may catch it. For any one shift the chance is 5%. For three shifts it is 1 - 0.95 x 0.95 x 0.95 = **14.3%**. So this control alone is weak.
3. The clearinghouse sees the same pair confirming again and again, and sends a flag to a person (task 19).
4. The trustee will not cover more than the pay the employer has put in for that month.

**Lesson:** separation makes one thief fail. It does not stop two friends. Pair limits and random checks are needed as well. Those belong to the Proof of work and Security groups.

## 5. Where the plan breaks its own rule

**5.1** 5.28 says issuing, confirming, settling and auditing belong to separate bodies. But 5.29 gives the Authority the clearinghouse, the rules **and** issuing. H.2 adds the limits, the fund and audits of another body.

**5.2** Appendix B says the body that runs the centers also issues credits. H.2 says the Authority does. Then each of the two is told to audit the other (H.1 and H.2). Two bodies that audit each other have a reason to be gentle.

**5.3 Repair.** Keep the plan's rule and change the map. The Authority makes rules. A separate clearinghouse runs. A trustee holds the money. The national audit office audits them all. This changes the structure, and it does not weaken the argument. The plan's own principle asked for it.

**5.4** 5.29 says a table like this one "is published". None was in the documents we read. This is version 0.1 of it.

## Where the group disagreed

- **Colm:** five houses is a lot for 250 workers. He proposed that the council's finance office hold the reserve. Lost 2 to 6. If the council is short of money, the reserve would be the first place it looked.
- **Walter:** wants the trustee able to stop creation without asking anyone. The group agreed: no notice, no credits.

## What a real expert must check

Trust law and who may be a trustee; whether the national audit office may audit such a body before an Act; employment law for people who may not hold two posts; whether two key holders are enough; whether the integrity office, which sits in the Checks house, may also hold one of the three approval keys (paper S3 gives it one).

## Sources

**From the plan**
- Chapter 5, 5.28, 5.29 and 5.31
- Appendix B
- Appendix H.1 and H.2
- `data/duties.json` (made by this group)

**Chosen by the group:** every other figure. The reason is beside it or in `decisions/law.json`.
