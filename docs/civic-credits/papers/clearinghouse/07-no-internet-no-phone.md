---
id: P7
title: Paying without internet or without a phone
group: clearinghouse
version: 0.1
status: Draft by a simulated working group
summary: How to pay with no signal, no phone, or neither. Says plainly that spending the same credits twice cannot be fully stopped offline, how small the loss is kept, and who pays for it.
audience: Shops, help desks, app builders, people without a phone
plan: 5.14 (Resilience and Offline Capability); Funding and Operations 2.4; National Integration 2.1; LifeLink User Experience Guide; LifeLink Humanitarian Strategy
---

## In short

- With no signal, a shop cannot know if the same credits were spent next door. **Nobody can fully prevent that.**
- So we do three things: a small limit, a short time, and a clear answer on who bears the loss.
- Up to 20 a payment and 50 a wallet, for 24 hours. A shop may hold 250 of unsent sales.
- If the shop kept to the limits, a loss fund pays. The shop does not, and nor do other people's credits.
- No phone? Use a card, paper vouchers or a person at a desk. No fingerprints.

## 1. Why it cannot be fully stopped

1.1 Online, the ledger is asked first. If the credits are gone, the answer is no.

1.2 Offline, the shop can check that the wallet's promise is real: it carries a signature the shop can test without a signal. What it cannot check is whether the same promise was shown at another shop ten minutes ago. That news is on another device with no signal either.

1.3 The plan says credits work offline and that double spending is stopped in real time. Both cannot be true at once. This is not a slip. It needs a rule about loss, and here it is.

1.4 Special chips make copying a wallet harder. They do not make it impossible. LifeLink is a web app that runs on old phones, so this paper assumes a copy can be made.

## 2. How offline payment works

1. **While online**, the person sets aside up to 50. The ledger moves it out of the wallet into their offline account. It cannot be spent online as well.
2. The clearinghouse sends the phone a signed **permit**: its number, the amount, the end time 24 hours later, and the key that may use it.
3. **At the shop, no signal.** The till shows a code. The phone answers with a signed note: permit, amount, shop, and a counter that goes up by one each time.
4. The till checks the signatures, the end time and the limits. It says "Offline limit OK". The goods are handed over. If any check fails, it says only "The payment did not go through". The phone tells its owner why.
5. **When the shop has signal**, within 72 hours, it sends the notes in. They are booked in the order they arrive.
6. What is left goes back to the wallet four days after it was set aside: 24 hours for the permit and 72 hours for shops.

2.1 If only one side has no signal, it is not an offline sale. The shop's connection is enough to ask the ledger.

2.2 The till needs an up-to-date list of the clearinghouse's public keys, no more than seven days old.

## 3. The limits

| Limit | Amount | Set by |
|---|---|---|
| One offline payment | 20 | Group. About one small shop |
| One wallet, set aside at one time | 50 | Group. A day or two of basics |
| Permit lasts | 24 hours | Group |
| One shop's unsent offline sales | 250 | Group. 12 full payments |
| Time to send in | 72 hours | Matches the 72 hours the plan gives centre tablets (chapter 6) |
| Loss fund | 10,000 AUD | 40 shops × 250 |

3.1 In a declared emergency the permit may be made longer, up to 72 hours, by two named officers. The amounts do not go up.

## 4. Who bears the loss

4.1 **The shop kept to the limits:** the loss fund pays the shop, in dollars. The fund is part of the pilot's running budget.

4.2 **The shop went past the limits, or sent late:** the shop bears the part that does not clear.

4.3 **Never the reserve,** because it belongs to everyone holding credits. **Never new credits,** because no work was done for them.

4.4 **The person who paid twice:** a counter number used twice shows that a wallet was copied. It does not show who copied it. A person looks and asks. Until then only offline use is paused. The person may owe the money back. It is not taken from pay without agreement or a proper decision. Food, beds, care and SOS are not touched.

### Worked example

Sam sets aside 50. Someone copies the phone. During an outage:

| Shop | Offline sale | Arrives | Booked | Short |
|---|---|---|---|---|
| A | 20 | First | 20 | 0 |
| B | 20 | Second | 20 | 0 |
| C | 20 | Third | 10 | 10 |
| **Total** | **60** | | **50** | **10** |

Shop C gets 10 credits, and 10 dollars from the loss fund. No wallet goes below zero.

**The worst case.** If every one of 40 shops took 250 and all of it was false, the loss is 40 × 250 = 10,000. The fund covers one such outage. A second before the fund is refilled is not covered, so offline sales stop until it is.

## 5. No phone

| Way | How it works | Limit | If lost |
|---|---|---|---|
| **Card** | Plastic or paper card with a random code. The shop scans it. The shop must have signal | 20 a payment, 40 a day | Call or visit. It is closed at once |
| **Paper vouchers** | Printed at a desk in 5s and 10s. The value leaves the wallet when they are printed | 50 at a time | Like cash, unless you still have the numbers and they have not been used |
| **Desk** | A trained person looks up your account with you, pays a bill or starts a swap | Your balance | |
| **Phone call** | Any phone, landline included. Hear your balance, close a card, start a swap to the bank account on file | Swaps only to your own bank account | |
| **Helper** | Someone you name, with a daily limit you set | Your choice | Stop it by phone or at a desk |

5.1 A card has no code to type at the till. A shop's device could copy a code. This means a stolen card can lose up to 40 in a day. The person is told this before choosing it. The person is not charged for spending after they report it.

5.2 A voucher checked **online** works once. Taken **offline**, a photocopy could be used in two shops. The first to arrive is booked. The shop's limits and the loss fund work as in section 4.

**Vouchers wait for a lawyer.** The law group found a rule in the Currency Act (section 22) against issuing tokens for money (paper L4, 2.4). A paper voucher for a fixed 5 or 10 may come too close. Until a lawyer clears them, a real pilot uses only the card, which opens an account and is not money itself.

5.3 Voucher rules: random code of at least 20 characters, a mark that is hard to copy, an end date 90 days away. At the end date the value goes back to the wallet. It is never lost.

5.4 The person proves who they are at a desk in one of the ways in paper E3. No fingerprint, face or voice. Being unable to prove it never stops help with food, a bed, care or SOS.

5.5 The plan's radio tags (National Integration 2.1) could do the same job as the card later. They cost more and need readers. A printed code works today.

## 6. Work with no signal

6.1 Work may be recorded and confirmed offline, on a device or on a paper sheet with a number.

6.2 **Credits are not created offline.** Section 5.14 lets centres issue credits in an emergency. If two centres cannot talk, both could pay the same work, or go past the night's limit, and nobody would see it. Records wait, and join the first run after the signal is back.

6.3 If the wait is longer than a day, the trustee pays in ordinary money from what was set aside for the shift (P1, rule 8.2).

6.4 Meanwhile help does not wait. A centre gives out food because people are hungry, not because the ledger is up.

## 7. What staff say

> "There is no signal, so I can take up to 20 credits today, if you set some aside. If not, any other way of paying is fine."

They do not say "your wallet is refused". They do not ask why the person has no phone.

## Where the group disagreed

- **Dev** voted against the offline wallet. Vouchers alone do the job with less to go wrong.
- **Linh** voted against 24 hours. In a flood, power can be out for days. The emergency rule in 3.1 is a partial answer: it helps only if someone can reach the ledger to get a longer permit.
- **Talia** agreed only after the size of the fund was written down.

## What a real expert must check

- A lawyer: whether printed vouchers are allowed at all, before any are printed.
- A security engineer: the permit, the counter, and how easily a web wallet can be copied.
- An insurer or actuary: whether 10,000 is far too much or too little. The worst case is not the likely case.
- Disaster services: section 6 and the 72 hours.
- People without phones, and people who cannot see a printed code: section 5.

## Sources

- Plan sections 5.14 and chapter 6 (72 hours without network); Funding and Operations 2.4; National Integration 2.1.
- 40 shops: the example pilot in `BRIEF.md`.
- All other limits: chosen by the group. A trial with real outages would change them.
- No figure here comes from a trial. Sums were checked.
