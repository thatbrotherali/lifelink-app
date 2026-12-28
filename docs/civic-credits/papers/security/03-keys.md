---
id: S3
title: Keys: who holds them and how they are used
group: security
version: 0.1
status: Draft by a simulated working group
summary: Says who holds each secret key, how two people approve a night's credits, what happens when a key is lost, and when to move to quantum-ready codes.
audience: Key holders, the board, the clearinghouse, the auditor
plan: Chapter 5, 5.28, 5.29 and 5.31 C; Chapter 7, 7.2 and 7.8; Chapter 8, 8.2; Appendix I.7
---

## In short
- A key is a secret number that lets a machine sign. Whoever can use the creation key can make credits.
- Creating credits needs two people from two organisations. One key makes nothing.
- The founder, the auditor and the reserve trustee hold no creation key.
- Two keys still cannot pass the night's ceiling or a failed recount.
- Quantum-ready codes: use them where good products already have them. Do not delay a pilot for them.

## 1. The keys

| No | Key | Kept where | Used by | If lost |
|---|---|---|---|---|
| 1.1 | Creation key | Inside a hosting supplier's locked key machine (HSM). It never comes out | The signing service, after two approvals | Stop creation. Make a new one (part 5) |
| 1.2 | Three approval keys | One small security key for each seat, plus one for each deputy | The people in part 2 | Cancel that one. The other two carry on |
| 1.3 | Keeper keys, for the daily seal | Each keeper's own machine | Clearinghouse, auditor, citizens' council | New key, announced in the next seal |
| 1.4 | Update key | A second locked key machine | Two people from the app team | Stop updates, tell the app stores |
| 1.5 | Back-up key | Five parts, any three rebuild it | Only for a restore | Make a new one and new back-ups |
| 1.6 | A person's own key | Their phone or small security key | That person | Cancelled and replaced. Never copied |

## 2. The three seats
2.1 Seat A: a duty clerk at the clearinghouse. Seat B: a duty officer at the integrity office. Seat C: a paid duty person for the citizens' council.
2.2 Any two of the three may approve. They must be from different seats. A seat and its deputy count as one.
2.3 No seat goes to the founder, the founder's family or business partners, a board member, anyone who writes the software, the reserve trustee, or the auditor. The auditor checks approvals, so must not make them. The trustee guards the cash and gives a cover notice each day. Whoever holds the cash must not also make credits (law group, L3).
2.4 The clearinghouse chooses A. The integrity office chooses B. The council chooses C. **No one person may choose two.** Three holders picked by one person are one holder.
2.5 A holder serves six months, then may be renewed once. Holders are paid for the time.
2.6 A person asked to approve under threat can press "I need help". The approval fails with the same message as an ordinary fault, and the other seats are told. This paper is public, so a thief may know about the button. The need for a second seat does the real work.

## 3. Each night
3.1 At 20:15 the system lists the work records that are ready.
3.2 The auditor's own program works out the total from the same records.
3.3 At 22:00 two holders each see: number of shifts, total credits, recount total, tonight's ceiling, the trustee's cover notice, and any open incident. No names.
3.4 If the two totals differ by even 0.01 credit, the approve button is off. Follow the audit group's ladder.
3.5 Each holder plugs in the security key and approves on their own device. Not on one shared computer, not by phone, not by reading out a code.
3.6 The signing service checks both approvals, the two seats, the recount and the ceiling. Then it signs.
3.7 If two holders cannot be reached, nothing is created. The trustee pays confirmed work in dollars by noon on the next working day, from the money set aside for it, when two keys say so (council-10). Deputies are called for that. **Gap:** if two seats still cannot be reached by noon, nobody has said who may release the pay. Nobody lends a key.

**Now the same elsewhere.** We asked for two different organisations, not two people from one. The clearinghouse day (P1), the ledger (P2) and the law group's table (L3) now say so too. Each `created` entry carries both approvals.

## 4. The ceiling

| Stage | Workers | Pilot plan, average weekday | Ceiling a night |
|---|---|---|---|
| First | 20 | 1,299 | 2,000 |
| Second | 100 | 6,494 | 8,000 |
| Full | 250 | 16,235 | 20,000 |

4.1 How the middle column is worked out: workers x 30 hours x 46.90 credits x 12 months / 260 weekdays. For 250: 351,750 a month, 4,221,000 at a yearly pace, 16,235 a weekday. (46.90 is council decision 2.)
4.2 That leaves 3,765 credits of room, or 23%, on an average weekday at full size. If busy nights often reach the ceiling, look at it again.
4.3 20,000 is less than the 24,482 set aside for mistakes in the pilot group's budget. So one full false night, caught next morning, could be covered, with 4,482 left. A second one could not.
4.4 A real night over the ceiling is split. The rest waits one night, or is paid in dollars and then creates no credits.
4.5 **The limit of this rule:** thieves who stay under it night after night are caught by the record match and random checks, not by the ceiling.

## 5. Making a new creation key
5.1 Two holders, the auditor and one member of the public chosen by lot are in the room. The founder may watch.
5.2 Read each step aloud from a printed sheet. One person does, another ticks.
5.3 The key machine makes the key. Nobody sees it.
5.4 Make one credit in the *practice* system with two approvals. Then show that one approval fails.
5.5 Publish the public half of the key and its check number. Everyone signs the sheet.
5.6 Split the back-up key into five sealed parts: trustee, auditor, council, a lawyer, and a bank box. Any three rebuild it.
5.7 Do this at the start, once a year, and at once if there is doubt. Cancel the old key the same hour.

## 6. Changes to rules
6.1 A new rate, ceiling, key holder or version of the rules needs two seats and a public notice, then 7 days before it starts.
6.2 There is no master key and no override. If an emergency needs a faster stop, any one seat can **stop** creation. Only two can start it again. Spending and swapping go on (council-12).

## 7. Copies of people's keys
7.1 The plan speaks of spare keys held by an ethics council (8.2) and "emergency decryption keys" held by data trusts (7.8). For a person's own key, the answer is no. Whoever has a spare can sign as that person, and the person cannot prove otherwise.
7.2 It is also not needed. The balance is in the ledger. A lost key is cancelled and a new one joined to the same account.
7.3 *This is a design flaw in the plan, not a slip. The repair keeps its aim: nobody loses their credits.*

## 8. Codes that a quantum computer could break
8.1 Some of today's codes might be broken by a large quantum computer one day. Records copied today could be read then.
8.2 The plan's names are now out of date. Kyber became **ML-KEM** (FIPS 203). Dilithium became **ML-DSA** (FIPS 204). Both were published on 13 August 2024 [1, 2, 3]. *A slip, easy to update.*
8.3 They do different jobs. ML-KEM helps two machines agree on a shared secret. ML-DSA signs. Neither one locks the message itself; an ordinary code such as AES does that. So "encrypted using Kyber/Dilithium" (App. I.7) needs rewording. *A slip.*
8.4 NIST's advice in 2024 was to start the move early, as it takes a long time [3].

| | Pilot | Later |
|---|---|---|
| Shared secrets between phone and server | ML-KEM beside today's method, if host and phone already have it | Required |
| Signatures on ledger and seals | Today's method (Ed25519). Leave room to sign again with a new one | Sign with both, then change |
| Security keys and phones | What the makers support | Follow the makers |
| Home-made codes | Never | Never |

8.5 Keep a one-page list: each place a code is used, which code, who can change it, and how long the data must stay private.

## Where the group disagreed
- Tevita voted against "no key for the founder": in a tiny pilot, the founder is the one who answers the phone. Corinne did not vote. Six were for. The owner must decide.
- Nadira wanted a ceiling of 30,000, so that a busy week never changes how anyone is paid.
- Marnie: "Paying three people to be awake at 22:00 is a real cost. If it is not in the budget, someone will tape the keys to the monitor." The pilot budget now has a line for it: 21,386.

## What a real expert must check
- A cryptographer: parts 1, 5 and 8, and that the chosen key machine can enforce 3.6.
- An accountant and the pilot group: whether 21,386 is enough for three paid seats and deputies.
- A lawyer: whether the integrity office may hold an approval key and still look into false work. If not, seat B needs another independent office.

## Sources
1. [NIST FIPS 203](https://csrc.nist.gov/pubs/fips/203/final), 13 August 2024, opened from a stored copy on 29 December 2026.
2. [NIST FIPS 204](https://csrc.nist.gov/pubs/fips/204/final), 13 August 2024, opened from a stored copy on 29 December 2026.
3. [NIST news, first three finished standards](https://www.nist.gov/news-events/news/2024/08/nist-releases-first-3-finalized-post-quantum-encryption-standards), 13 August 2024, opened from a stored copy on 29 December 2026.
- We read the summary pages, not the full standards.
- Example amounts: pilot group's `data/pilot.json` and council decision 2. Who may never hold a key: law group, `data/duties.json`. Seats, terms, ceilings and days: chosen by the group.
