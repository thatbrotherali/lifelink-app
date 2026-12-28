# Brief for every working group

Civic Credits is part of Shareef Ali Rashada's Plan to End Poverty. The plan names the bodies that would run it and the
papers they owe. None of those bodies exists yet. Here, **simulated** working groups write version 0.1 of those papers, so
that LifeLink can run a practice version and real experts have something exact to correct.

## Honesty rules (no exceptions)
1. Members are invented. First name, role and viewpoint only: no real people, no real employers, no claim that any
   organisation took part, agreed or was consulted. Never write "experts confirmed".
2. A figure is one of three things, and says which: **from the plan** (give document and section), **from a public source**
   (link that you opened, with date), or **chosen by the group** (say why, and what would change it). Never invent a source.
   If you could only read a search result and not the page, say so.
3. Results of a model are model results. Nothing has been trialled. Do not write "will" where "is meant to" is true.
4. Where the plan is wrong, contradicts itself or cannot be done under today's law, say so plainly and kindly, say whether it
   changes the argument or is a slip, and give the repair. Aim: the strongest true version of the plan.
5. Explain mechanisms, not names. "Backed by work" is a description: say who hands over what, to whom, and what they can
   get for it. If nobody can say that, it is a gap: write it as one.
6. Not legal, tax or financial advice. Mark what needs a lawyer, an accountant, an economist or a regulator.

## Fixed ground (from the owner's decisions and LifeLink's safeguards)
- Help (food, bed, care, SOS, information) never depends on work, credits, conduct or verification.
- Patients earn nothing for being well, treated or compliant. People who do health work are paid for the work.
- No person has a public score, rank or rating. No leaderboard of people. Work history belongs to the person.
- Governments and employers see totals, not a person's record. No location trail is kept.
- No face, finger or voice scans in the app. If the plan asks for them, describe the alternative and record the difference.
- Work done for credits must not replace someone's paid job or undercut a legal wage.
- One person, one vote. Votes never follow credits earned.
- AI may point things out. A person decides, gives reasons, and can be appealed to.
- Everything can be stopped, corrected and wound down without anyone losing what they earned.
- LifeLink's present "local works" credits (one hour is the same for everyone, no money value) are a **separate thing** and stay
  as they are. This framework is the plan's full system, run as practice with practice credits.

## Starting positions, so that ten groups fit together
Argue with these if you have a reason; record the vote. The lead group in `register/conflicts.md` has the last word in 0.1.
- **S1 Unit.** 1 credit is meant to equal 1 unit of national currency (1 AUD in the example pilot). "One service hour = 23 USD"
  is a yardstick between countries, not the unit.
- **S2 Two questions, two answers.** *How many credits are created?* Only verified work decides. *What makes a credit worth
  having?* What you can hand it in for: public bills paid with it, shops that take it, and a cash reserve. Income from common
  resources goes into the reserve and is split 60/20/20 there. It does not create credits by itself.
- **S3 Two covers.** Cash cover = cash reserve / credits outstanding. Full cover = (cash reserve + signed public promises to
  accept credits in the next 12 months) / credits outstanding. Full cover must be at least 100%. Cash cover: 100% in a pilot,
  never under 25% later.
- **S4 Life of a credit.** Work done, two people confirm, checks pass, created overnight, spent, and then either handed in for a
  public bill (retired) or swapped for cash (retired, and the cash leaves the reserve). Every credit ends.
- **S5 Free choice.** In a pilot nobody has to earn, pay or accept credits.
- **S6 Pilot limits.** One town, capped total, capped wallets, fixed end date, everything redeemable to the end.
- **S7 Pay.** The rate for a job is never under the legal minimum or award for that job.
- **S8 Two confirmations** by different people, neither the worker, plus random checks on 5%.
- Example pilot: an invented town, "Riverbend", 30,000 people, Queensland rules, 250 workers, 40 shops, 12 months. Never name a
  real council, library or company as taking part.

## What each group hands in (write only inside these paths; `<g>` is your group id)
- `groups/<g>.json` : `{id,name,remit,bodies:[{name,source}],members:[{id,name,role,viewpoint,watches_for}]}`; 6 to 8 members.
  Mix of trades and lives: people who would do the work, live with it, pay for it, and a convinced sceptic. No stereotypes.
- `minutes/<g>.md` : two or three short meetings. Real arguments between named members, what changed someone's mind, votes.
- `decisions/<g>.json` : `[{id:"<g>-1",question,options:[..],decided,why,votes:{for,against,abstain},dissent:[{member,text}],
  sources:[..],status:"settled"|"owner"|"expert"|"law"}]`. Status says who must confirm it in real life.
- `papers/<g>/<nn>-<slug>.md` : one file for each paper in `register/papers.json`, starting with
  ```
  ---
  id: <id from the register>
  title: <plain title>
  group: <g>
  version: 0.1
  status: Draft by a simulated working group
  summary: <one or two plain sentences: what this paper settles>
  audience: <who uses it>
  plan: <documents and sections it answers, separated by ;>
  ---
  ```
  Then: `## In short` (at most 5 points), the rules/procedure/template itself (numbered so that people can point at a rule),
  `## Where the group disagreed`, `## What a real expert must check`, `## Sources`.
  Length: what the job needs, usually 700 to 1,600 words. Usable, not decorative: a clerk could follow it. Worked example with
  numbers wherever there are numbers, and the sum must be right (run it).
- `data/*.json` as listed for your group in the register. Valid JSON; the app reads it.

## Style
Plain English, short sentences, for someone who left school at 14. No em dashes. No hype. "Credits", "person", "shop". Explain any
special word once. Say "practice" or "example" for anything not real.

Read first: this brief, `register/conflicts.md`, `register/papers.json`, then the source sections named for your group (in full), then
the source index `sources.json` and search the rest with Python (grep fails on some long lines). Do not commit, do not touch other
groups' files or the app's code, do not start other agents. When done, reply in under 250 words: what you decided that others must
know, any number you changed from the starting positions, and the weakest point of your papers.
