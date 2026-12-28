---
id: E1
title: Privacy impact assessment
group: ethics
version: 0.1
status: Draft by a simulated working group
summary: What the framework would need to know about a person, who may see it, what could go wrong, and what must be fixed before anyone real takes part.
audience: The owner, the body that would run a pilot, a privacy adviser, and anyone deciding whether to join
plan: Chapter 5, sections 5.6, 5.13, 5.14, 5.28, 5.31 A; Chapter 7, enrolment; Chapter 8, sections 8.5 and 8.7; LifeLink Ethical AI and Data Privacy Framework
---

## In short
- The plan promises open books and private people. Both are possible if the rules and totals are open and each person's lines are closed.
- Names, work and money are kept in three separate places. Help is kept apart from all three.
- No face, finger or voice scans. No location trail. No score.
- Five risks are still high. No real person should be signed up until they are closed.
- The steps below follow the ten steps of Australia's privacy regulator, the OAIC. Nobody real has been consulted yet, so step 4 is not done.

## The assessment

### Step 1. Is a full assessment needed?
1.1 Yes. The pilot would hold names, work and spending for up to 250 workers, and records on 40 shops. The plan also asks for scans and location, which raises the risk. The OAIC tells government agencies to do an assessment for any high-risk project, and encourages other bodies to do the same.

### Step 2. Plan
2.1 This version covers the example pilot, Wattlemere, and the practice app. It is a desk exercise by invented members.
2.2 A real one needs an independent privacy adviser, and must finish before contracts for software are signed.

### Step 3. The project in plain words
3.1 A person does agreed work. Two other people confirm it. Credits go into the person's wallet. The person spends them, or a shop swaps them for cash.
3.2 The practice app uses invented people. It must never ask for a real identity paper, and its practice records stay on the device.

### Step 4. Who must be asked
4.1 **Nobody has been asked yet.** Needed: workers, shopkeepers, First Nations community-controlled organisations, family violence workers, disabled people's organisations, people with a guardian, unions, the regulator, and people who do not want this at all.

### Step 5. Where information goes
5.1 The full list, item by item, is in `data/privacy.json`. In short:

| Store | Holds | Held by | Cannot see |
|---|---|---|---|
| Name register | Name, how to reach the person, how identity was checked, a random account number | Enrolment desk | Work and spending |
| Work records | Account number, job, day, hours, who confirmed | Work office | Spending |
| Money ledger | Account number, amounts, shop number | Clearinghouse | Names, jobs |
| Help and care | Whatever that service needs | That service | All of the above |

5.2 A payroll clerk must join a name to pay. That join is limited to one employer's own workers, and every look is written in a log that the worker can read.
5.3 The person's own app shows the person everything held about them.
5.4 Example of size: the pilot group plans 52,200 hours in shifts of 4 hours. That is 52,200 / 4 = **13,050 work records**. With full-time work it would be about 50,000. In one town, that is a detailed picture of 250 lives. This is why the stores are split.

### Step 6. Risks, and the check against the Australian Privacy Principles (APPs)
"Left over" means after the repair. Ratings are the group's own judgement.

| No | What could go wrong | Repair | Left over |
|---|---|---|---|
| R1 | Records become a tool to judge people (a social credit system) | No score field, no lookup of a person, use limited by law, end date (paper E2) | **High** until there is a law |
| R2 | A violent partner finds someone through work or shops | Hidden account mode, no site shown, checks never confirm that an account exists (E3) | **High** until tested by family violence workers |
| R3 | Totals reveal a person in a small town | No figure for fewer than 10 people, and hide a second figure so nobody can subtract | Medium |
| R4 | People "agree" because they need the money | Do not call it consent. Say which facts the pay needs. Ask separately for everything else | **High**: need is real |
| R5 | Staff look up neighbours | Split stores, log that the person can read, dismissal for misuse | Medium |
| R6 | Records can never be corrected, because the plan writes them on a chain that cannot change | No personal data on any public chain, not even in coded form. The clearinghouse's closed log holds account numbers and amounts only. Mistakes are fixed by a new line, and when the keeping time ends the link from number to name is destroyed | Medium |
| R7 | The name register is stolen | Copy no documents, keep little, short keeping times | **High** until an outside security test is passed |
| R8 | Wrong fraud flag hurts an honest person | A flag can only ask a person to look (E6) | Medium |
| R9 | Police, immigration or welfare ask for lists | Only as the law requires, each request checked by a lawyer, person told unless the law forbids it, number of requests published | **High**: a rule cannot beat a statute |

| APP | What it asks, in our words | Where we stand |
|---|---|---|
| 1 | Be open, and publish a policy | Draft policy needed. Since 10 December 2026 it must also cover computer programs used in decisions that matter to people. E6 supplies the list |
| 2 | Let people be unnamed where possible | Help, information and looking around need no name. Earning does |
| 3, 4 | Collect only what is needed | Scans, location, health and faith are refused. Anything sent by mistake is deleted |
| 5 | Tell people when collecting | One page at sign-up, read aloud on request |
| 6 | Keep to the purpose | Purpose is pay, checks and refunds. Nothing else |
| 7 | Marketing | None |
| 8 | Sending overseas | None in a pilot |
| 9 | Government numbers | Never used as our account number. See rule 7.4 |
| 10 | Keep it accurate | The person sees each entry the next day and can dispute it |
| 11 | Keep it safe, then destroy it | Keeping times are in `privacy.json` |
| 12, 13 | See it and correct it | In the app, on paper, or at a centre. Free |

### Step 7. The rules that lower the risk
7.1 **Identity.** The plan says a "zero-knowledge proof" can show that a person is unique without storing a scan (Chapter 7). This is an error. To know that a finger has not been seen before, it must be compared with something kept from earlier fingers. A scan also cannot be changed after a leak. The aim, one person and one account, is good and stays. Paper E3 gets there another way.
7.2 **Open books (C22).** Open to all: every job, its rate, the sum behind the rate, town totals and audit results. Closed: every person's lines. "Every wage ledger open" (5.13) becomes "every wage *rule* open".
7.3 **How a person checks the books.** Each night the ledger makes one short code from all of that night's lines. The code is published. Each line has a random number in it, known to the person's app. The app can show that the person's own line is inside the published code. If anyone later changes a line, the code no longer fits. The **auditor**, not the public, checks that all lines add up. That is a real limit: the public must trust the auditor for the total.
7.4 **Document numbers** are not stored as written. A keyed code is stored, to notice the same paper being used twice. The key is held by a different body. Whoever holds both could work the number out, so a lawyer must approve this under APP 9.
7.5 **Place.** The plan stores coordinates with each record (8.5). We do not. A confirmer says "this was done". The work site and shift times are kept for 90 days after pay, or until a dispute or check ends, then removed. The job, the date and the amount remain (council-7).
7.6 **The public lookup** in 8.5, where anyone types a transaction number and sees its status and place, is dropped. The person can show a receipt to whom they choose.
7.7 **Small groups.** Example: 23 people did care work this month and 15 of them worked in the north. If "23" and "15" are printed, anyone can see that 8 worked in the south. So the "15" is hidden too.

### Step 8. Recommendations
| No | Do this | Who answers | When |
|---|---|---|---|
| P1 | Real consultation (step 4) | Pilot manager | Before design is fixed |
| P2 | Legal limit on use, with penalties | Lawmakers | Before any real name |
| P3 | Test by family violence workers | Enrolment lead | Before any real name |
| P4 | Outside security test | Security lead | Before any real name |
| P5 | Written answer on keeping times | Lawyer | Before any real name |
| P6 | Privacy policy with the list of automatic rules | Privacy officer | Before any real name |

### Step 9. Report
9.1 Publish this report. Withhold only details that would help a thief, and say that something was withheld.

### Step 10. Answer and review
10.1 The body running the pilot answers each recommendation in public: yes, no, or how else.
10.2 Review after 3 months, after any leak, and before any new use of the data. A new use without a new review is a breach.

## Where the group disagreed
- Tobias: "You have rated the biggest risk High and carried on writing." The group agreed to make the high risks a barrier to signing up real people, not a footnote.
- Maren wanted work sites kept for a year so that an auditor can look back. The vote was 6 to 1 for 90 days, with one abstaining.

## What a real expert must check
- A privacy lawyer: which law applies (federal, Queensland, or both), keeping times for pay records, and APP 9. We believe pay records must be kept for 7 years. We did not open the law to check.
- A statistician: whether 10 is enough in a town of 30,000.
- A cryptographer: rule 7.3.

## Sources
- [OAIC, Guide to undertaking privacy impact assessments](https://www.oaic.gov.au/privacy/privacy-guidance-for-organisations-and-government-agencies/privacy-impact-assessments/guide-to-undertaking-privacy-impact-assessments), opened 29 December 2026. Only the first part of this long page was read; its detail on step 9 was not.
- [OAIC, Australian Privacy Principles quick reference](https://www.oaic.gov.au/privacy/australian-privacy-principles/australian-privacy-principles-quick-reference), opened 29 December 2026.
- [OAIC, Bringing transparency to invisible decisions](https://www.oaic.gov.au/news/blog/bringing-transparency-to-invisible-decisions), 8 December 2026, opened 29 December 2026.
- From the plan: sections named at the top. From the group: risk ratings, 90 days, account split. The smallest group of 10 matches the audit group's decision audit-6.
