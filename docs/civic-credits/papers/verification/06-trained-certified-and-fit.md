---
id: V6
title: "Trained, certified and fit: who may do which job"
group: verification
version: 0.1
status: Draft by a simulated working group
summary: Two doors stand before every paid job. The person is trained and certified for the task, and fit for it that week. LifeLink teaches, tests, keeps the certificates and asks the issuer.
audience: People who want work, organisations, trainers, health workers and app designers
plan: Chapter 7, 7.3 (Micro-Credentials, Credential Chain) and 7.4 (Health); Chapter 5, 5.15 C; Chapter 6, 6.3
---

## In short
- The author's rule: **a person can only choose tasks that they are trained and certified for.** Certificates stand at the front of what LifeLink checks and confirms.
- **Training and tests are within reach on the device.** Six short ones work today, also with no connection. They open 11 of the 56 jobs. Two more jobs ask for nothing.
- The other 43 jobs ask for something that somebody else must give: a licence, a check, or a skill that a trainer has to see.
- **Fit for work** is asked once a week, in Health. Only the answer is kept, never the reason.
- "Fit" means fit **for this task, this week**. It never means "healthy people only".

## Two doors

| Door | The question | Who answers | What the work side sees |
|---|---|---|---|
| Certified | Is this person trained for this task, and is the certificate still valid? | A test, or the issuer | Yes, or what is missing |
| Fit | Can this person do this task safely this week, with a change if needed? | The person. For a few tasks, a clinician too | "Ready" or "not this week" |

A shift is booked only when both are open. The engine refuses a booking without the certificate, whatever the screen says (rule `not_certified`). Neither door closes a shift that has begun: hours that were worked are always paid.

## Three kinds of proof
1. **Passed here.** Read six to eight points, then answer eight questions. Seven must be right, and every question about life or safety. The order changes each time. It is valid for 12 months.
2. **The issuer said yes.** A licence, a check or a course from a registered trainer. LifeLink asks the issuer, or the person shares a transcript.
3. **The person says so.** Kept, with the words "not checked yet". It opens nothing.

LifeLink keeps the name of the certificate, how it was proved, the day and the end date. It does not keep the number on a card, a mark, or a test that somebody did not pass.

## What a screen can and cannot do

| Can be learned and tested on a device | Needs a person to see it |
|---|---|
| Food safety, infection control, privacy, tools and heat, fire and emergency, working with people | CPR and first aid, driving, heights, electrical work, nursing, cooking, care of a child |

- In Australia **only registered training organisations** can give nationally recognised training and certificates. So LifeLink's own tests are practice until a registered trainer stands behind them. That trainer is the first partner to look for.
- In Queensland the construction card is taught face to face. A course that someone does alone on a screen does not count.
- For the practical part, a centre can bring the trainer to town: theory at home, one day together.

## How LifeLink would check with the issuer
All of these exist today. None is connected yet.
- **Training since 2015:** the free transcript of the Unique Student Identifier. Only the person can share it.
- **Health professions:** Ahpra's public register. Ahpra also has a service for organisations with an agreement.
- **Electricians:** the public licence search in Queensland.
- **Working with children:** an organisation can validate a blue card online, and must link the person before the start.

In this version the answer is invented and always yes. The page says so.

## Fit for work
1. The check takes a minute and lasts seven days. It asks about six things: stomach illness, fever or something to pass on, tiredness, a new pain or injury, a medicine that slows, and things that feel too heavy.
2. **Nothing that is ticked is kept**, not even on the device. The answer is one of three: fit, fit if something is changed, or I need to rest.
3. "Rest" costs nothing. The place, the certificates and all help stay. The page leads to help and to what the person is due.
4. Each job page says what the body must be able to do that day. In the kitchen: no vomiting, diarrhoea or fever in the last 48 hours. Behind the wheel: rested.
5. For driving passengers, traffic control and work at heights, the law or the issuer may ask for a medical check. The issuer sees it, and LifeLink only sees "valid".

## Why not "healthy people only"
The author asked that work be for healthy people, and that Health be used and kept up to date. The second half is in rule 1. For the first half the group advises the narrower words, **fit for this task this week**:
- **The law.** The Queensland Human Rights Commission says that a medical check must be about the essential requirements of the job, and that general medical examinations are usually not appropriate. Refusing someone because of a disability or illness that does not stop them from doing the job is likely to be unlawful.
- **The plan.** A person with diabetes, one leg or a history of depression can do most of these 56 jobs well. A rule for "healthy people" would shut out many of those the plan is for.
- **Safety.** If an honest answer costs the income, people stop being honest. Then the sick cook comes to work.

This is the group's reading, and the author can change it.

## Rules
1. No paid job without the certificates on its job card. The site looks them up before it books.
2. Everyone may **see** every job and what is missing. Only jobs that are open can be chosen (V5, rule 1).
3. A certificate is asked for only if the law asks for it, or the task is unsafe without it (E5, rule 17).
4. Training that a job asks for is free, and the time for it is paid at the training rate once a real pilot runs.
5. A test can be taken again at any time. "Not yet" is not kept and nobody sees it.
6. LifeLink says 60 days before a certificate ends.
7. Skills learned at home, abroad or in prison count: show them to a trainer (recognition of prior learning).
8. A police record does not close a job by itself. Only what matters for the task may count.
9. Help never depends on a certificate, a test or an answer about health.

## Where the group disagreed
- **Oyelaran** wanted an online test to count only after someone has seen the person work. The group kept it for the 11 jobs with low or medium risk, because two people confirm every shift anyway.
- One member wanted the weekly check to be daily for kitchens. It stays weekly, and the job page repeats the 48 hours.

## What a real expert must check
- A registered trainer: all 48 questions, and which of them could count towards a national unit.
- A clinician: the six questions and the advice beside them.
- An employment lawyer: rules 1 to 3 and 8, and the words "fit for work".
- Each issuer: how long its certificate lasts. We have a source for first aid (3 years, CPR every year), blue card (3), NDIS screening (5), traffic control (3) and food safety supervisor (5). The other years are from general knowledge.

## Sources
Read on 29 December 2026 through a search or page-reading tool. The links stand beside each certificate in `data/qualifications.json`.
- Unique Student Identifier (who may give recognised training; transcripts), Ahpra, Electrical Safety Office, Blue Card Services, Worker Screening Queensland, WorkSafe Queensland, Transport and Main Roads, Queensland Government (first aid; food handlers), WA Health (food safety supervisor, 5 years).
- Queensland Human Rights Commission, *Incapacity and Work*, 2014: <https://www.qhrc.qld.gov.au/__data/assets/pdf_file/0020/4259/Fact-Sheet-Incapacity-and-Work-July-2014.pdf>. It is old and must be checked again.
- Food Standards Code 3.2.2, Safe Work Australia, Comcare, OAIC, Australian Commission on Safety and Quality in Health Care, for the test questions.
- Chosen by the group: 8 questions, 7 right, 12 months, 7 days, 60 days.
