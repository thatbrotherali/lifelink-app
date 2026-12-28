---
id: S2
title: Security baselines: devices, apps, servers, people
group: security
version: 0.1
status: Draft by a simulated working group
summary: Sets the least that must be true before a pilot starts, what can wait, and which of the plan's security promises are too big for a small town.
audience: Builders, server staff, the board, and the outside tester
plan: Chapter 5, 5.14, 5.31 F and 5.37; Chapter 6, security sections; Chapter 7, 7.8; Appendix E; Appendix I.7
---

## In short
- Twelve things come first. No pilot without all twelve.
- Two or three staff can keep a simple system safe. They cannot keep the plan's full list safe.
- Staff sign in with a security key. A text message never opens an account.
- The plan's fix every three months is too slow. Serious holes need a fix in 48 hours.
- No body scans. The person's own phone lock is the person's business.

## 1. The twelve that come first

| No | Rule | Shown by |
|---|---|---|
| 1.1 | Collect less. No location trail, no body scans, no health notes | Ethics group's privacy paper, signed off |
| 1.2 | Staff sign in with a security key or passkey | No staff account without one |
| 1.3 | Nobody approves their own work, access, change or swap | Refusal test for each role, the founder included |
| 1.4 | Two keys from two organisations create credits | Test with one key |
| 1.5 | The server decides. The phone only asks | Outside test with a changed app |
| 1.6 | Fix serious holes within 48 hours, others within two weeks | Record of dates |
| 1.7 | Two people release each update, to a few phones first | Release record |
| 1.8 | A full restore has been done from back-up, by someone who did not build it | Date and time taken |
| 1.9 | A daily seal is held by three separate keepers | Seals compared |
| 1.10 | Staff see only what their open task needs. The person can see who looked | Sample of 20 views a month |
| 1.11 | A phone line that can shut out a lost phone | Test call |
| 1.12 | An outside test, repairs and a second test | Pilot gate G11 |

## 2. People's phones
2.1 The app uses a passkey: a secret that stays with the phone or a small security key (ethics group, E3).
2.2 The app has its own six-digit PIN. It is separate from the phone's lock, because phones are shared. After 5 wrong tries it waits a minute, then longer. After 10 it needs the desk.
2.3 Six digits are enough only because the phone or server counts the tries. There are 1,000,000 choices. Ten tries is 1 chance in 100,000, unless the PIN is a birthday.
2.4 Text messages carry notices, never codes that open anything. American guidance treats the phone network as a restricted channel for sign-in codes [1].
2.5 The app never reads faces, fingers or voices. If a person uses a fingerprint to unlock their own phone, the app is told only "unlocked". A PIN is always offered. The same guidance says an option without body scans must be there [1].
2.6 Old phones still count. If a phone no longer gets safety fixes, offer a paper card or loan phone. Do not simply lock the person out.
2.7 No check that blocks a phone just because its owner changed the software. It is a signal at most. A clever thief gets round it, and an honest hobbyist does not.

## 3. The app and the server
3.1 Test the app against the OWASP mobile list, MASVS. Its groups cover storage, codes, sign-in, network, platform, program quality, tamper resistance and privacy [2]. We treat tamper resistance as an extra layer, never as the reason to trust a phone.
3.2 Test the server against OWASP ASVS 5.0.0, the stable version when we looked [3]. The tester picks the level and writes why.
3.3 Every payment, swap and approval checks on the server: who is asking, may they, have we seen this request number before, and is there enough?
3.4 All traffic is locked in transit (TLS 1.3, as in 5.14). Back-ups and phones' stored records are locked too (AES-256, as in 5.14).
3.5 Keep a list of every part made by others, with its version. Nobody adds a part without a second person.
3.6 No artificial intelligence may change a balance, a hold or a role.

## 4. Servers
4.1 Start from the Australian Essential Eight: update programs, update operating systems, extra proof at sign-in, few administrators, only approved programs, limits on office macros, safer browsers and tools, and regular back-ups.
4.2 For the pilot, aim for **Maturity Level Two on staff computers and servers**. We chose Level Two because Level One was written for less determined attackers, and this system can turn records into cash. A specialist may argue for more.
4.3 Fix times follow the November 2023 change paper: 48 hours when a maker calls a hole critical or an attack already works, two weeks for high-risk programs [4].
4.4 Administrators have a separate login for admin work, open for one task at a time.
4.5 Four separate places: work records, ledger, names, and back-ups. One stolen login must not open all four.
4.6 Logs of admin work go at once to a store the administrators cannot change.

## 5. Staff and helpers
5.1 Extra proof means a passkey or key, so that a false website gets nothing useful.
5.2 If a password is still needed: 15 letters or more when used alone, 8 or more beside a second proof. Do not force odd symbols or regular changes. Refuse passwords known to be stolen [1].
5.3 On the day someone leaves, access ends before the farewell.
5.4 One hour of training before starting, then a short practice every three months: the angry caller, the crying caller, the "director" in a hurry.
5.5 Staff may always say, "I need a second person for this." Nobody may be told off for it, by anyone.

## 6. What to say to people
> We never phone to ask for your PIN, a code or a payment. If someone does, hang up. Call the number printed on your card.

Print it on the card, the shop poster and the screen before a swap.

## 7. The plan's list, judged for a small pilot

| Plan says | Pilot | Later |
|---|---|---|
| AES-256, TLS 1.3 (5.14) | Yes. Normal and cheap | Yes |
| Kyber and Dilithium everywhere (App. I.7; 7.8) | Where trusted products already offer the new standard. See S3 | Planned change |
| Face, finger, iris, voice; pulse checks (5.14; 7.8) | No | No |
| 24-hour security centre (5.34) | No. Alarms and two people on call | When numbers justify it |
| Blockchain, three or more nodes (5.14; 7.2) | No. Signed log and three keepers | Look again if several bodies must write |
| Tier IV sites, 99.995% (7.8) | No. That is 26 minutes down in a year | Two live sites first |
| Updates every three months (ch. 7); phone-to-phone updates | No. 48 hours for serious holes, from the signed store only | Same |
| ISO 27001 certificate (ch. 6; 8.5) | Follow the habits, skip the certificate | Yes, before a second town |
| Outside test every year (8.5) | Before start, and after any large change | Yearly and more |
| Tracking fences on devices (5.31 F) | No. It makes a location trail | No |

7.1 **"Tamper-proof" and "incorruptible" (chapters 6 and 7).** Nothing is. Say "changes can be noticed". *This is a slip in wording, but an attacker or a journalist will use it. Worth fixing in the plan.*

## Where the group disagreed
- Tevita voted against Level Two: "Level One done well beats Level Two on paper." Marnie: "Then prove One on the way to Two." Vote: 6 to 1, Barry not voting.
- Wen asked for a four-digit PIN. The group kept six, and lets people practise at the desk.

## What a real expert must check
- A security specialist: the whole of parts 2 to 4 and the choice of level.
- Someone who fixes phones for older people: 2.2 and 2.6.
- The pilot group: whether its new line of 47,800 for two people on call is enough. It is a guess.

## Sources
1. [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html), page dated 26 August 2025. Opened 29 December 2026 from a stored copy, in part. It is American guidance for federal services, used here as good practice.
2. [OWASP MASVS](https://mas.owasp.org/MASVS/), opened 29 December 2026 from a stored copy. We saw the list of groups. It showed no version number.
3. [OWASP ASVS](https://asvs.owasp.org/), version 5.0.0, 30 May 2025. Opened 29 December 2026 from a stored copy. The page did not explain the levels.
4. [Australian Signals Directorate, Essential Eight maturity model changes](https://www.cyber.gov.au/business-government/asds-cyber-security-frameworks/essential-eight/essential-eight-maturity-model-changes), 27 November 2023. Opened 29 December 2026 from a stored copy. **The maturity model itself would not open.** The list in 4.1 and the reason in 4.2 are from the group's general knowledge and must be checked against it.
- PIN tries, on-call model and training times: chosen by the group.
