---
id: P4
title: The wallet
group: clearinghouse
version: 0.1
status: Draft by a simulated working group
summary: What the wallet shows, what it must never show, how a person gets in without a fingerprint or face scan, and what happens when a phone is lost or shared.
audience: App designers and builders, helpers, people who will use it
plan: 5.14 (Lifelink Wallet Specifications, User Layer); National Integration 2.1; Funding and Operations Part III; 5.15
---

## In short

- The wallet shows what you have, what is on the way, and why anything is late.
- The credits are not in the phone. They are on the ledger. Losing the phone does not lose the credits.
- The one exception is a small amount you set aside for offline use.
- No fingerprint, face or voice. No score, no rank, no streaks.
- The rest of LifeLink works fully for someone who never opens a wallet.

## 1. The first screen

1.1 In this order, in large type, able to be read aloud:

1. **You can spend:** 315.00 practice credits
2. **On the way:** 400.00, expected by 06:00 tomorrow
3. **Set aside for no signal:** 20.00
4. **In question:** 0.00
5. Buttons: Pay, Bills, Swap for cash, Something is wrong

1.2 The word "practice" is always on the screen while it is practice.

1.3 "On the way" opens a list. Each line says what stage the work is at: recorded, one confirmation, two confirmations, held. A held line gives the reason, the name of the role dealing with it, and the date an answer is due.

1.4 If the phone has no signal, the screen says so and gives the time of the last update. It never shows an old balance as if it were new.

## 2. Paying

2.1 Scan the shop's code. The wallet shows the shop's name and the amount. The person agrees.

2.2 Up to 50.00: a tap to agree, once the wallet is open. Above 50.00: the wallet code again.

2.3 The answer is one of three: **Paid**, **Not paid, nothing was taken**, or **Not sure yet, do not pay again**. The third appears when the signal drops halfway. It changes by itself when the answer comes.

2.4 If a payment is refused, the reason shows here and only here. The shop's till says only that it did not go through.

2.5 Each payment has a receipt that can be kept, and a "Something is wrong" button.

2.6 In the pilot, wallets cannot pay each other. See section 6 for helpers.

## 3. Swapping for cash

3.1 Type an amount or press "All of it". The wallet shows the credits, the fee (0) and the cash, and the last day it should arrive.

3.2 The bank account is set up in advance, in person or through a proper bank check. Changing it sends a notice and takes 2 days, with a call to the number on file, so that a thief cannot empty a wallet in a minute.

3.3 A swap needs no reason. The wallet does not ask "Are you sure you want to leave?"

## 4. Limits

| Limit | Amount | Why |
|---|---|---|
| Kept by one holder, with offline money and vouchers counted in | 1,000 (council-1) | Keeps any one loss small, and stays inside the limit the law group found |
| One payment without the code again | 50 | Speed at the till |
| Offline, one payment | 20 | See P7 |
| Offline, whole wallet | 50 for 24 hours | See P7 |

4.1 **A limit never blocks earned pay.** At the plan's example of 400 credits a day for a nurse, a limit of 1,000 is passed on the third day (400, 800, 1,200). Nothing is refused. The part above, here 200, goes to the person's bank account as cash in the same step, and the wallet says so.

4.2 The person may set lower limits for themselves, and may undo them.

## 5. Getting in, and getting back in

5.1 Each wallet has a code of six digits or more, or a longer phrase. After five wrong tries there is a wait. The wait grows. The wallet never wipes itself.

5.2 The app does not ask for, receive or store a fingerprint, face or voice. The plan asks for these in 5.14. The difference is recorded here: a stolen code can be changed, a stolen fingerprint cannot.

5.3 **Lost phone.** The person calls or visits a help desk. The desk closes the old phone's access at once. The person shows who they are in one of the ways set by the ethics group (paper E3). New access starts on the new phone. For the first two days it can spend up to 100 a day and cannot swap (security group's rule). All credits on the ledger are there. Money set aside offline comes back after four days: 24 hours for the permit, then 72 hours for shops to send in sales.

5.4 **Shared phone.** Two wallets can be on one phone, each with its own code. Neither shows that the other exists except by the name its owner picks.

## 6. Helpers

6.1 A person may name a helper, with a limit for each day, an end date, and what they may do: see only, or pay up to the limit.

6.2 A helper cannot swap for cash, change the bank account, or name another helper.

6.3 The person sees everything the helper does, and can stop it in one tap or one phone call.

## 7. When someone is being pushed

7.1 Balance and history can be hidden behind the code, even when the wallet is open.

7.2 A help desk can freeze outgoing payments quietly when the owner asks. The wallet then says "Not available just now", with no mention of the request.

7.3 This does not solve money control at home. A person who is watched all day needs people, not an app.

## 8. What the wallet never does

8.1 No percentile, tier, badge for spending, leaderboard or streak. Section 5.15 of the plan asks for some of these. LifeLink's safeguards rule them out.

8.2 No adverts, and no "people like you earn more".

8.3 The place and times of a shift are gone after 90 days, or when a dispute ends if that is later. The wallet keeps the amount, the job and the date.

8.4 No map, and no record of where a payment was made beyond the shop's own number.

8.5 No sharing of history with an employer, landlord or public body. The person may print or save their own.

## 9. Closing a wallet

9.1 Spend, pay bills with, or swap the whole balance. Then close. There is no closing fee and no reason is asked for.

9.2 An unused wallet keeps its balance. Credits do not run out from lack of use in this version. The end of a pilot has its own rules, set by the pilot group.

9.3 If someone dies, the balance belongs to their estate. How it is claimed is a question for a lawyer.

## Where the group disagreed

- **Kofi**, **Linh** and **Petra** voted against the ban on wallets paying each other. Families share money, and the ban makes that look wrong. It passed 5 to 3, for the pilot only.
- **Dev** thinks a wallet limit is mostly for show when the pilot promises a full swap. Marguerite answered that it limits what a thief can take in one night.
- **Linh** wanted a printed statement posted on request. Agreed, if the pilot pays the postage.

## What a real expert must check

- A security engineer: LifeLink is a web app. A web app has weaker places to keep a secret key than a phone's own secure chip. The offline limits in P7 exist partly for this reason.
- People who use screen readers, and people who find reading hard: the first screen, with the real words.
- A family violence service: section 7. The quiet freeze might put someone at risk if the other person knows about it.
- A financial services lawyer: identity checks for wallets that hold value.

## Sources

- Plan sections 5.14, 5.15; National Integration 2.1; Funding and Operations Part III; White paper, A Nurse's Day.
- LifeLink safeguards: `BRIEF.md`, Fixed ground.
- All limits and waiting times: chosen by the group. Real loss and complaint figures from a trial would change them.
