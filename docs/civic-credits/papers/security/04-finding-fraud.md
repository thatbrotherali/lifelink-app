---
id: S4
title: Finding fraud: signals, limits and human review
group: security
version: 0.1
status: Draft by a simulated working group
summary: Sixteen simple signals, what a person does with each, and why a signal is never proof.
audience: Integrity officer, desk staff, shops, and people who have been asked a question
plan: Chapter 5, 5.31, 5.32 and 5.36; Chapter 8, 8.5; Appendix D
---

## In short
- A signal means "please ask". It does not mean "this person cheated".
- No computer model in the pilot. There is no honest history to teach it with.
- Confirmed work is paid while questions are open.
- Most flags are wrong when fraud is rare. We show the sum.
- We look at records and sums, not at people. Nobody gets a score.

## 1. Three kinds of answer
1.1 **The system says no.** Only when the sum or the rule leaves no doubt: spending more than you have, the same payment twice, a worker confirming their own shift, one key, no work record.
1.2 **The system asks a person to look.** All sixteen signals in `data/flags.json` do this or less.
1.3 **The system does nothing and trains us.** For signals that touch home life, such as several people swapping to one bank account. Only a trained helper sees it.

The plan has "soft" and "hard" blocks (5.32). We keep the idea and limit the hard ones to 1.1.

## 2. The signals

| Signal | When | What happens |
|---|---|---|
| Same worker, same two confirmers | More than 8 shifts in 28 days | One must change |
| No job card | None within 24 hours of the start | Someone outside the site looks |
| Late record | More than 7 days | The desk looks |
| Month-end jump | Last 3 days over 1.5 times the usual, and 20 extra hours | Call two workers, picked at random |
| Long hours | Over 12 in any 24 hours, or 38 in a week | A person looks and asks the worker alone |
| Two places at once | Shifts overlap by 15 minutes | Only the overlap waits |
| Same hours every time | 10 records in a row | Check the roster. Never enough alone |
| Credits in a circle | 200 or more, back through 3 accounts in 7 days | Ask the shop for goods or receipts |
| Swap jump | Twice the shop's usual, or over 2,000 in a day | Look before the cash run |
| New bank account | Any change | Wait 2 days, call the number on file |
| Swap after recovery | Within 2 days | Wait, call the safe contact |
| Many swaps to one bank account | 2 or more people | A trained helper only |
| Many wallets on one phone | More than 3 | Offer cards. Lock nothing |
| Staff browsing | A view with no open task | Privacy officer asks the same day |
| Recount differs | 0.01 credit or more | Hold the batch |
| Log check fails | Any | Serious incident (S5) |

2.1 At full size, pay is 351,750 credits a month, or 81,173 a week. If all of it went to 40 shops, that is 2,029 a week each. So 2,000 in one day is about a whole usual week.
2.2 A shop holds 1,000 credits at most (council decision 1), so the part above that is swapped at once. A look never keeps credits in the wallet over that limit. The credits end at once and only the cash waits.
2.3 If a large swap is still unclear, pay 2,000 on time. Give a written reason and a date for the rest, 2 business days at most. The treasury group's late-swap alarm and stop on new bookings (its rules SR5 and SR6) should count this as *held with a reason*, and show it in public totals.

## 3. What the reviewer does
3.1 Open the case with the signal, the record numbers and nothing else.
3.2 Think of two honest reasons before thinking of a dishonest one. Write them down.
3.3 Ask the easiest question first: "This says 10 hours. Is that right?"
3.4 Talk to the person alone, by a safe contact. They may bring a support person they choose.
3.5 Decide within 2 working days, or tell the person when. The next steps, notice, appeals and penalties are in the audit group's papers A1 and A5.
3.6 Write the reason in one plain sentence. Send it to the person.
3.7 Close it and mark: fine, honest mistake, or still in doubt. "Fine" leaves no mark on the person.
3.8 Do not tell a shop, boss or relative that a question was asked.

## 4. Why most flags are wrong
4.1 The plan wants fewer than 0.5% of honest records flagged (8.5). It also wants leakage of no more than 0.5% (5.36), and it quotes systems that detect more than 98% (8.5). We did not check that 98%.
4.2 Suppose there are 5,000 shifts in a month and all three hold.

| | If 25 are false (0.5%) | If 5 are false (0.1%) |
|---|---|---|
| False shifts flagged (98%) | 24.5 | 4.9 |
| Honest shifts flagged (0.5%) | 4,975 x 0.005 = 24.9 | 4,995 x 0.005 = 25.0 |
| Flags that are right | 24.5 of 49.4 = **50%** | 4.9 of 29.9 = **16%** |

4.3 So even a very good machine would be wrong half the time, or five times in six. That is why a flag must never stop pay by itself. *The plan's targets are not wrong. They need this sum beside them.*

## 5. What random checks can and cannot find
5.1 A worker and two confirmers add 1 false hour to each of three shifts a week. That is 3 hours x 46.90 = 140.70 credits a week.
5.2 Each shift has a 5% chance of being drawn. In 4 weeks there are 12 shifts. The chance that at least one is drawn is 1 - 0.95^12 = **46%**. In 12 weeks and 36 shifts it is **84%**. In Wattlemere the floor of 200 checks a month makes the draw more likely (paper V1). By then 36 x 46.90 = 1,688.40 credits are gone.
5.3 A random draw is looked at after pay and never holds it up (council decision 6). A draw is not a catch either. The checker sees that work was done, and must find out if it took 3 hours or 4. We cannot say how often they would. **This is the largest open hole in our papers.**
5.4 What helps: likely hours on the job card, a change of confirmers, asking those who received the work, and an easy, safe way to speak up.

## 6. Limits on ourselves
6.1 No machine learning, no Benford test (a test of first digits), no "risk score" of people. Pay with fixed rates and capped hours does not follow Benford's pattern.
6.2 No use of health, family, religion, language, suburb, or which help a person used.
6.3 Every three months, the auditor compares flags with results. A signal that is wrong 9 times in 10 is changed or dropped, unless a person can say why it is worth it.
6.4 Publish each quarter: flags raised, share that were fine, average days to close. Follow the audit group's rule on groups under 10.
6.5 No reward for reporting (audit group decision 5). Time spent helping is paid.

## Where the group disagreed
- Osric first wanted to hold any flagged pay. Nadira: "My rent does not wait for your question." The sum in part 4 changed Osric's mind.
- Barry disliked a look at swaps over 2,000: "Saturday before Christmas is my year." Kept, with the first 2,000 paid on time.
- Corinne nearly removed the shared bank account signal. It stayed only because trained helpers alone can see it.

## What a real expert must check
- A fraud examiner: the thresholds, once there are three months of real totals.
- A family violence service: signals about shared accounts and phones.
- A statistician: parts 4 and 5.
- A lawyer: what must be reported to a regulator, and what may be said to the person.

## Sources
- Plan: chapter 5, 5.31, 5.32 and 5.36; chapter 8, 8.5.
- Limits marked in the data as from the verification group: `data/verification.json`.
- 5,000 shifts, 5 false shifts and other thresholds: chosen by the group as examples. 46.90 an hour: council decision 2. Sums checked by program on 29 December 2026.
