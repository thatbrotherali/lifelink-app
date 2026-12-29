---
id: E4
title: "Encouragement without pressure: design rules"
group: ethics
version: 0.1
status: Draft by a simulated working group
summary: What the practice app may and may not show, so that people feel thanked and informed but never pushed, ranked or watched.
audience: Designers, writers and testers of the app; centre staff; anyone who writes a message to members
plan: Chapter 5, section 5.14 (behavioural interface) and 5.15; Chapter 6, dashboards; Chapter 7, tiers
---

## In short
- The plan is right that people want thanks, skill and belonging. It asks for these with tools that also bring pressure.
- We keep thanks, visible results and skill. We drop levels, ranks, leaderboards, percentiles and streaks.
- Nobody gets a bigger share of anything for having earned more recognition.
- Every screen must pass five questions before it is used.
- The rules for the app are in `data/design_rules.json`.

## Why (conflict C19)
1. Section 5.15 names three good needs: free choice, skill and belonging. It then adds Bronze, Silver and Gold, a "percentile rank", leaderboards and streaks.
2. These pull against each other. A streak works because stopping feels like a loss. That is fear of loss, which 5.15 says the plan wants to leave behind. Someone who falls ill loses the streak on the same day that they lose their strength.
3. Gold gives "priority in resource allocation". Then help and goods depend on rank. That breaks the plan's own promise of dignity, so this changes the argument and is not just wording.
4. A leaderboard in a small town is a public list of who is well, free of care duties and able to work.
5. **A reference to correct.** For the power of social recognition, 5.15 cites Falk and Kosfeld (2006). As we remember it, that paper is about the hidden costs of *control*: people gave less when they were controlled. It supports this paper better than it supports tiers. We worked from memory and did not open it. The evidence group should check.

## What replaces what

| The plan's tool | The good in it | What we use |
|---|---|---|
| Bronze, Silver, Gold | Skill grows and is seen | Skills badges that say what a person can do (E5) |
| Gold: mentoring | Passing on knowledge | Mentoring is a job with a rate, for anyone who can do it |
| Gold: priority | Thanks | Dropped. Nobody goes first because of credits |
| Leaderboards | Pride in the town | "What we did together": totals, with no names |
| Percentile rank | Knowing how one is doing | The person's own record, if they open it |
| Streaks | A steady habit | A calendar the person fills in |
| Instant praise | Quick feedback | A plain receipt, and a thank-you written by a human |
| "Complete X for next tier" | Finding the next step | A list of open jobs, in the same order for everyone with the same filters |

## The rules

### May show
6. What was confirmed, by whom, and what it pays: "Your 3 hours at the garden are confirmed. 124.80 credits arrive tonight." (The practice casual rate for land care, 41.60 an hour: 3 x 41.60 = 124.80.)
7. A thank-you, typed by the person who was helped or the organiser. It is private. It never mentions amount, speed or how often.
8. Town results, for groups of 10 people or more: "41 ramps repaired since March."
9. The person's own history, in a list, when the person opens it. No graph appears unasked.
10. Dates that protect the person: "You can dispute this until 26 January." A date, never a ticking clock.
11. Problems in calm words, with what to do and who can help. Use an icon and words, not colour alone.
12. "Practice" on every page: "Practice. These credits are not money."

### May not show
13. **No streaks,** chains, or "you have not been here for a while".
14. **No ranks,** levels, points, percentiles, stars for people, or "top" anyone.
15. **No countdowns** and no "only 2 places left". If places are limited, say how many there are and what happens to those who miss out.
16. **No red numbers.** A low or zero balance looks the same as any other. Zero says: "No credits right now. Help does not need credits."
17. **No comparison** with other people, an average, a goal, or the person's own better month.
18. No confetti, sounds, surprise rewards, or progress bars for earning.
19. No message asking someone to work more. Job messages are off until the person turns them on. At most one message a day, and none from 8 pm to 8 am.
20. No guilt: "Your neighbours need you" is not allowed. "The library needs two people on Friday" is.
21. "Not now" and "No thanks" are the same size as "Yes", and need no reason. After a no, do not ask again.
22. No measuring of time spent in the app, and no tests to find which words make people work more.
23. No words that make earning a virtue: not "active citizen", "contributor status" or "good standing".

### The balance
24. The balance is hidden until it is tapped, because phones are shared and watched. A person can choose to keep it open.

### Thanks in public
25. A community may hold a thank-you event. Ask each person first, in private. Everyone who took part is invited, including those who earned nothing. No amounts, no order of merit.

## Forerunners (author-9)
People who choose pay in credits while the system is new help everyone who comes later. The author wants them thanked with a small bonus and with recognition.

28. **One thank-you of 50 credits.** It is the same for everyone and comes once, with the first confirmed pay in credits. An account without confirmed work earns nothing, so there is no reason to make a false one.
29. **Who pays.** It comes from the town's part of the pool, which hospitals and schools earned over time (T9). No credit is created for it. If all of the example town's 1,058 or so hospital and school staff joined, it would cost 52,900 credits, or 1.3% of one year of that part.
30. **One mark.** "Forerunner" and the year. No levels. Only the person sees it, unless they choose otherwise.
31. **A founders' roll.** People and businesses who want to be named are listed by the alphabet, with no amounts and no order of joining. Anyone can come off it at any time.
32. **A voice.** Forerunners are asked first what works and what does not. While credits are being phased in, two of the twelve seats on the citizens' council are drawn by lot from forerunners who want one.
33. **Backed first.** The dollars behind a forerunner's credits are set aside before any others, all of them, from the first day (L1, section 17A). **Nobody may be offered this before those dollars are really there.**
34. **Swapping changes nothing.** A person who swaps some credits, or goes back to pay in money, stays a forerunner. Needing cash is not a loss of faith.
35. **No mark for waiting.** Nobody is asked why they have not joined. No screen, employer or office may treat them differently. The offer closes 24 months after a real rollout starts, on a date that is known from the start (author-10). After that, and once every swap has been paid on time, pay in credits opens to everyone and is simply normal.

These rules are an exception to rule 14 only in this way: they say what someone did, and never how well.

## Five questions for each screen
36. A tester who did not design it answers. One "no" sends it back.
   1. Would this be fine for someone who was in hospital all month?
   2. Can the person say no in one tap, with no reason?
   3. Is every number one that the person asked for or needs?
   4. Would it be safe if a violent partner looked over their shoulder?
   5. Does it still make sense with no colour, no sound and at double text size?

### Example
37. Draft: "Great work, Sam! 4-week streak! You are in the top 20% of Wattlemere. Do 2 more hours to reach Silver." It fails questions 1, 3 and 4, and rules 13, 14, 17, 18 and 19. New text: "Confirmed: 2 hours, footpath repair, Tuesday. 83.20 credits arrive tonight. Something wrong? Tell us." (2 x 41.60 = 83.20.)

## Where the group disagreed
- Rule 24 passed 5 to 3. Yusuf: "It is my pay. I am not ashamed of it, and I do not want to tap for it." This is why the person can switch it.
- Ilse, who once built streaks for a game: "They work. That is my objection to them." Ilse asked that rule 22 be kept even if sign-ups are slow.
- Tobias wanted no thank-you messages at all: "A kind word from the paymaster is still pressure." Rule 7 passed 7 to 1, with thanks private and without amounts.

## What a real expert must check
- A family violence worker: rules 19 and 24.
- A researcher on motivation: rules 2 and 5, against the real studies.
- Real users, including people who do not earn: the five questions.

## Sources
- From the plan: 5.14, 5.15, and the Chapter 6 and 7 passages on levels and leaderboards.
- From LifeLink: SPEC, section 2, principle 1 (no streaks, endless feeds or nudges).
- From the group: all rules, the limits in rule 19, and the examples. The rate of 41.60 is from paper R2. Groups of 10: audit group, audit-6.
