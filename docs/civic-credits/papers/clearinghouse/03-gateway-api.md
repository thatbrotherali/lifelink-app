---
id: P3
title: Gateway for employers, shops and public bodies (API)
group: clearinghouse
version: 0.1
status: Draft by a simulated working group
summary: How another computer system talks to the clearinghouse, in plain words, with the exact messages in data/openapi.yaml. Practice only, with no real server.
audience: Makers of payroll, till and billing software; app builders
plan: 5.14 (gateway and API documentation); White paper, Interoperability with Existing Rails; LifeLink Interoperability Plan 4.1, 4.2, 5.1; Funding and Operations 2.2
---

## In short

- An API is a fixed list of messages that one computer may send to another. This is the list.
- The exact form is in `data/openapi.yaml` (OpenAPI 3.1). Where this page and that file differ, the file counts.
- Employers send finished work. Shops ask for payment. Public bodies send bills. None of them can see a person's balance or history.
- Every answer says `practice: true`. The address `example.invalid` does not exist, on purpose.
- Sending the same message twice does the thing once.

## 1. Who may do what

| Who | May send | May see | May never see |
|---|---|---|---|
| Employer or project lead | Work records, requests to correct them | Records it sent | Balance, spending, other jobs |
| Confirmer | Yes or no on one piece of work | That one record | Anything else |
| Shop | Payment requests, refunds, offline sales, swaps | Its own sales | Who the shopper is |
| Public body | Bills | Whether its bills are paid | How the person earned |
| Person | Payments, bills, swaps, disputes | Everything on their own account | Other people's accounts |
| Anyone | Nothing | Daily totals, seals, system status | Single lines |

## 2. Rules for every message

2.1 **Send once.** Each new request carries a new random `Idempotency-Key`. If no answer comes, send the same request with the same key. The first answer is given again and nothing happens twice.

2.2 **Same key, different content** is refused with code 409.

2.3 **Amounts** are whole hundredths. 12.50 credits is `1250`.

2.4 **Times** are UTC. The civic day is worked out in Queensland time by the clearinghouse.

2.5 **Signed content.** A message that moves credits carries a signature over its content, so the ledger can show who caused it.

2.6 **No personal details.** There is no field for a name, a place, a diagnosis or a note about a person. Two fields take a shop's or body's own reference number. Neither goes on the ledger.

2.7 **The amount for work is not sent by the employer.** The clearinghouse works it out from the schedule of rates. This stops one kind of mistake and one kind of fraud.

2.8 **Errors are sentences.** Each error has a short code and a plain sentence. The person's own wallet gets the reason, such as "Not enough credits. Nothing was taken."

2.9 **A till never gets the reason.** When a payment is refused, the shop's system gets one code, `not_completed`, and one sentence: "The payment did not go through." This is the same for every cause (council-5). A person with a card or voucher can ask a helper or the desk for the reason.

2.10 **Shift times** are needed to work out pay. They are deleted after 90 days, or when a dispute ends if that is later. The amount, the job and the date stay (council-7). There is no field for a place. An employer's own legal records are its own duty.

| Code | Meaning | What to do |
|---|---|---|
| 400 | Wrong form | Fix the software |
| 401, 403 | No key, or key may not do this | Sign in, or ask for the right key |
| 404 | Not found, or not yours | Check the number |
| 409 | Key used before with other content | Make a new key |
| 422 | A rule was broken. A till sees only `not_completed` | Read the sentence; do not send again unchanged |
| 429 | Too many requests | Wait |
| 503 | System stopped or down | Nothing moved. Use another way to pay |

## 3. Three journeys

### 3.1 Work to wallet

1. `POST /work-records` after the work is done. State: `recorded`.
2. `POST /work-records/{ref}/confirmations`, twice, by two different people. State: `confirmed`.
3. The night run. State: `created`. Or `held`, with a reason and a date for an answer.

Example: 10 hours at 40 credits is 400 credits, sent back as `40000`.

### 3.2 A sale

1. The till sends `POST /payment-requests` for `4000`. It shows the QR code.
2. The person's wallet shows the shop and 40.00. They agree. The wallet sends `POST /payments`.
3. The till checks `GET /payment-requests/{ref}`, or gets a `payment.paid` notice. It must check the notice's signature.
4. The till says "Paid" only when the state is `paid`. A picture on the shopper's phone is not proof.

### 3.3 A bill

1. The council's system sends `POST /bills` for `18000` (180.00).
2. The person pays part, `5000`, with `POST /bills/{ref}/payments`. State: `part_paid`. Owed: 130.00.
3. The person pays the rest in ordinary money in the usual way. The council's system must bring the two together.

## 4. Trying it out

4.1 A practice gateway should give each tester a made-up worker, shop and public body, with buttons for: no answer, late answer, double answer, system stopped.

4.2 A system is ready for a pilot only when it passes these tests:

- The same payment sent five times takes the money once.
- The network is cut after sending and before the answer. The till ends in the right state.
- A refund larger than the payment is refused.
- One person tries to confirm twice, and a worker tries to confirm their own work. Both are refused.
- A notice with a bad signature is ignored.

## 5. Changes

5.1 New fields may be added at any time. Software must ignore fields it does not know in an answer.

5.2 Anything that would break existing software gets a new version number and at least six months of both running side by side. In the pilot nothing is broken on purpose.

## 6. What the plan asks for and this does not do

6.1 **Fingerprint, face or voice checks** (5.14). None. People use a code. This follows LifeLink's safeguards.

6.2 **Link to national ID** (Interoperability Plan 3.1). Not here. The gateway holds account numbers only.

6.3 **"Dual-anchored" records**, copied into the national financial messaging system (5.14). No such system takes them today, as far as this group knows. Daily seals do the job of outside proof.

6.4 **Credits shown in people's bank apps** (5.14). This needs each bank to agree. The gateway does not stop it, but nobody has asked a bank.

## Where the group disagreed

- **Talia** asked why the till must check back when the shopper can show their screen. Dev showed a copied picture of a "Paid" screen. Talia withdrew.
- **Kofi** wanted workers to be able to send their own work record when an employer is slow. The group liked it but could not agree who then confirms. Left for the verification group.
- **Petra** wanted notes on payments, as bank apps have. Linh said notes are used to send threats. No notes: agreed without a vote.

## What a real expert must check

- A security tester: sign-in, keys, and whether a stolen shop key can do harm.
- A privacy lawyer: what each party can work out by putting its own records beside these.
- A payroll maker and a till maker: whether these messages fit how their systems work.
- The two card and voucher limits in the file, once P7 has been tried with real people.

## Sources

- Plan section 5.14; White paper, Interoperability with Existing Rails; Funding and Operations 2.2; LifeLink Interoperability Plan 3.1, 4.1, 4.2, 5.1.
- The 40 credits an hour and 10 hours: White paper, A Nurse's Day. Other amounts: invented examples.
- `data/openapi.yaml` was checked as valid OpenAPI 3.1 with the tool openapi-spec-validator on 29 December 2026. That checks its form, not whether it is safe.
- Six months of overlap: chosen by the group.
