---
id: P2
title: The ledger
group: clearinghouse
version: 0.1
status: Draft by a simulated working group
summary: The exact rules for writing down every credit, so that a balance can always be worked out again and a changed past can be seen. It is a signed list with three copies, not a blockchain.
audience: App builders, bookkeepers, auditors
plan: 5.4.1; 5.4.2; 5.13; 5.14 Transaction Layer; 8.3 Redemption and Burn; Appendix I.5
---

## In short

- Every event is a new entry at the end of the list. Nothing is changed or deleted.
- Money entries have two sides or more, and always add to zero.
- Each entry holds the hash of the one before. A hash is a short code worked out from the text; change one letter and the code changes.
- There are no names, no places and no free text. Accounts are numbers.
- The ledger shows if someone changed the past. It cannot tell if the first record was a lie.

## 1. Units and accounts

1.1 Amounts are whole numbers of hundredths. 400 credits is `40000`. No decimals are stored.

1.2 There are two units, `CC` (credits) and `AUD` (cash in the reserve). They are never added together.

1.3 A plus sign means value goes into an account. A minus sign means it goes out.

| Account | Unit | What it holds |
|---|---|---|
| `cc:issue` | CC | The other side of every creation. Always zero or below. Its size is the credits outstanding |
| `cc:w:<number>` | CC | A person's wallet |
| `cc:s:<number>` | CC | A shop |
| `cc:p:<number>` | CC | A public body |
| `cc:off:<number>` | CC | A person's money set aside for offline use or paper vouchers |
| `cc:hold:<number>` | CC | An amount in dispute |
| `aud:reserve` | AUD | Cash behind the credits |
| `aud:upkeep`, `aud:community` | AUD | Resource income kept for those uses. Not counted as cover |
| `aud:payable:<number>` | AUD | Cash owed to someone who swapped |
| `aud:outside` | AUD | The other side of cash coming in or going out |

1.4 An account number is eight random letters and digits. The table that links it to a person is kept elsewhere, by different staff. A person may ask for a new number.

## 2. An entry

```
{ seq, recorded_at, prev_hash,
  body: { v, event_id, type, occurred_at, refs, lines: [{account, unit, amount}], reason? },
  signatures: [{ role, key_id, alg, sig }],
  approvals?: { run, signed: [{ seat, key_id, alg, sig }, { seat, key_id, alg, sig }] },
  hash }
```

2.1 `seq` starts at 1 and goes up by 1 with no gaps.

2.2 `event_id` is a random identifier (UUID) made by the sender. The same `event_id` is never accepted twice.

2.3 `occurred_at` is when it happened. `recorded_at` is when it was written. Both are UTC, whole seconds, ending in `Z`.

2.4 `refs` may hold only: `work_ref`, `payment_ref`, `bill_ref`, `swap_ref`, `dispute_ref`, `permit_ref`, `cash_ref`, `corrects`, `channel`. All are random identifiers, except `channel`, which is `online`, `offline`, `card` or `voucher`.

2.5 `reason` is a code from a published list, never a sentence.

2.6 Job, hours, evidence and names of confirmers stay in the work register. The ledger holds only `work_ref`. The register deletes the place and times of a shift after 90 days, or when a dispute about it ends if that is later. It keeps the amount, the job and the date (council-7).

2.7 The ledger cannot delete, so it must never hold shift times. In `work_recorded`, `confirmed`, `held` and `created`, `occurred_at` is the date of the work with the time set to `T00:00:00Z`. These entries are written together after the 20:00 cut-off, in random order, so `recorded_at` gives nothing away either. The true times of signing stay in the register until they are deleted.

## 3. Signing and chaining

3.1 The role that caused the event signs `body`. It writes the body as JSON in the fixed form of RFC 8785 (keys in order, no spaces), then signs those bytes with Ed25519.

3.2 The clearinghouse checks the signature, then adds `seq`, `recorded_at` and `prev_hash`.

3.3 `hash` = SHA-256 of the RFC 8785 form of the whole entry **without** the `hash` field, written as 64 small letters and digits. The signatures are inside the hash.

3.4 **Two approvals.** Every `created` entry must have `approvals`. No other type has them, except a `corrected` entry that adds credits or takes them back (rules 6.2 and 6.4).

- `run` is `{run_ref, date, count, total, list_hash}`. `total` is in hundredths.
- `list_hash` is the SHA-256 of the RFC 8785 form of the night's list: `[work_ref, account, amount]` for each piece of work, sorted by `work_ref`.
- Two holders each sign the RFC 8785 form of `run` with Ed25519. `seat` is `clearinghouse`, `integrity_office` or `citizens_council`. The two seats must differ.
- The clearinghouse refuses an entry whose work, account and amount are not in the approved list. The keepers work out the list again from the night's entries before they sign the seal.
- `approvals` is inside the entry's hash. Only the signing service, after checking both approvals, uses the creation key to sign the entry itself (security paper S3).

3.5 The first entry's `prev_hash` is 64 zeros.

3.6 Test values. Use the text `EXAMPLE` as the signature. The first entry in fixed form is one line:

```
{"body":{"event_id":"ev-0001","lines":[{"account":"aud:outside","amount":-100000,"unit":"AUD"},{"account":"aud:reserve","amount":100000,"unit":"AUD"}],"occurred_at":"2027-02-01T01:00:00Z","refs":{},"type":"reserve_in","v":1},"prev_hash":"0000000000000000000000000000000000000000000000000000000000000000","recorded_at":"2027-02-01T01:00:00Z","seq":1,"signatures":[{"alg":"Ed25519","key_id":"k-example","role":"reserve_officer","sig":"EXAMPLE"}]}
```

Its hash is `ddb96c780f03e6b4456a9ae51e200249f0f85ffeeba1f682a6dcdf7952e8d17a`. That goes in the second entry as `prev_hash`. (The test identifiers are short so they are easy to read. Real ones are UUIDs.)

## 4. The events

"Memo" means the entry has no lines and moves nothing. X is the amount.

| Type | Signed by | Lines | Must be true first |
|---|---|---|---|
| `work_recorded` | employer | Memo | New `work_ref` |
| `confirmed` | confirmer | Memo | Work recorded. This person is not the worker and has not confirmed it already |
| `held` | clearinghouse or auditor | Memo, with reason | Work recorded, not yet paid |
| `created` | creation key, with two approvals from different seats | issue -X, wallet +X | Two valid approvals, two `confirmed`, no open hold, no earlier `created` for this work |
| `moved` | holder, or clearinghouse when unspent money goes back | wallet -X, own offline account +X, or back | Same owner on both sides |
| `spent` | holder, or the shop for a card or voucher | wallet (or offline account) -X, shop +X | Enough in the account |
| `refunded` | shop | shop -X, wallet +X | Refunds for one payment never pass the payment |
| `bill_paid` | holder | payer -X, public body +X | Bill open, X not above what is owed |
| `retired` | clearinghouse | public body -X, issue +X | Credits came from `bill_paid` |
| `swapped` | holder or shop, or clearinghouse for the part above 1,000 | account -X, issue +X; reserve -X, payable +X | Enough credits and enough reserve |
| `reserve_in` | reserve officer | outside -X, reserve +X | Matches a bank line |
| `reserve_out` | reserve officer and a second signer | payable (or reserve) -X, outside +X | Matches a bank line |
| `resource_income` | reserve officer | outside -X, reserve +60%, upkeep +20%, community +20% | Matches a bank line |
| `dispute_opened` | any party | Memo, or account -X, hold +X | Only the sum in dispute is held |
| `dispute_closed` | dispute officer | Memo, or hold -X, winner +X | A person decided and gave reasons |
| `corrected` | clearinghouse and a second signer. If it adds credits or takes them back: two approvals from different seats | Whatever puts it right | Names the entry in `corrects` |
| `stopped` | any one key holder | Memo, with what is stopped | |
| `restarted` | two key holders from different seats | Memo | Follows a `stopped` |

4.1 `moved` was not in the group's starting list. It was added because setting money aside for offline use had no event.

4.2 If a real pilot pays wages in dollars first (the law group's route B), `created` must also carry a `cash_ref`. It points to the `reserve_in` that holds the person's own dollars. The credits may not pass the pay for that work.

4.3 A hold ends with a `corrected` entry signed by a person. Its reason is either `hold_lifted`, and the work can then be paid, or `work_refused`. If the trustee paid the worker in ordinary money (council-10), the reason is `paid_in_aud`.

4.4 **The 1,000 limit holds after every entry.** If a `created`, `spent` or `refunded` entry would leave a holder above 1,000, the same step also writes a `swapped` entry for the part above. The entries are accepted together or not at all.

4.5 In the 60/20/20 split, any odd cent goes to the reserve. Only the 60% counts as cover. The treasury group's books do the same.

## 5. Always true

5.1 Lines in each entry add to zero, for each unit.

5.2 No wallet, shop, public body, offline, hold, payable or reserve account is ever below zero.

5.3 Credits held by everyone = credits outstanding = the size of `cc:issue`.

5.4 `created` never happens twice for one `work_ref`.

5.5 A balance is never stored as a fact. It is the sum of that account's lines. A saved balance may be used for speed, and is thrown away if it differs.

## 6. Corrections

6.1 A mistake stays visible. A `corrected` entry reverses it, and a new entry does it properly.

6.2 If the system paid too much and the person still has it, the extra may be reversed after the person has been told and heard. Taking credits back needs two approvals from different seats, the same as `created`, and the person can appeal (paper A5). Only what is there can be taken.

6.3 If it is already spent, those credits are now a shop's and stay good. The project pays the same sum into the reserve. It may ask the person for it. It may not take it from later pay without agreement or a proper decision.

6.4 A `corrected` entry may add credits only when it points to confirmed work that was underpaid. It needs two approvals, the same as `created`. Otherwise it would be a back door.

## 7. Keepers and the daily seal

7.1 Three keepers hold full copies: the clearinghouse, the auditor and the citizens' council. Each uses its own staff, machines and keys.

7.2 At 04:00 each keeper checks every hash and the day's totals, then signs `{date, last_hash}`. This is the **seal**, or daily fingerprint. It is published at 06:00 every day. It shows that nothing was changed and says nothing about anyone. The day's totals and the number of entries are not published. Totals come out once a week, and never for fewer than 10 people (council-11).

7.3 Each person gets a signed receipt for each request. If the entry is missing later, the receipt proves it.

7.4 To rewrite last month unseen, someone would have to change three copies and every published seal that other people have saved.

7.5 The public sees weekly totals and daily seals, not lines. In a small town, a number with shops and times can point to a person. Section 5.13 of the plan wants every ledger open. This is the safer repair.

## 8. Why not a blockchain?

| Question | Signed list, three copies | Permissioned blockchain |
|---|---|---|
| Who decides what is written next? | One clearinghouse | The members agree together |
| Can the past be changed unseen? | Not if copies and seals are kept apart | Not if members are truly separate |
| Can the operator refuse to write something? | Yes. Receipts show it | Harder, if members are truly separate |
| Works if the main operator is down? | Spending stops until a copy takes over | Can carry on if enough members are up |
| Work to run | One service and two checkers | Software, keys and upgrades for each member |
| Undoing a mistake | New entry | New entry |
| Stops false work being entered? | **No** | **No** |

8.1 The plan asks for a blockchain in 5.4.1 and a "permissioned distributed ledger" in 5.14. Appendix I.5 asks for a hash chain checked by outside bodies. This paper builds the last one. The aim, a past nobody can quietly change, is kept. The argument does not change.

8.2 A blockchain helps when several bodies must all write and none is trusted to put entries in order. In the plan, one authority creates credits. If two countries ever share one ledger, look again.

8.3 The plan asks for 10,000 payments a second. A pilot of 250 workers making four payments a day is 1,000 a **day**.

## 9. Worked example

Amounts in credits. Reserve starts with 1,000 AUD.

| Entry | Wallet | Shop | Public body | Outstanding | Reserve |
|---|---|---|---|---|---|
| `created` 400 | 400 | 0 | 0 | 400 | 1,000 |
| `spent` 40 | 360 | 40 | 0 | 400 | 1,000 |
| `refunded` 5 | 365 | 35 | 0 | 400 | 1,000 |
| `bill_paid` 50 | 315 | 35 | 50 | 400 | 1,000 |
| `retired` 50 | 315 | 35 | 0 | 350 | 1,000 |
| `swapped` 20 | 315 | 15 | 0 | 330 | 980 |

Check: 315 + 15 + 0 = 330. Then `reserve_out` sends the shop its 20 AUD.

## Where the group disagreed

- **Petra** voted against closing the blockchain question. If a second authority must write, the answer changes.
- **Noor** abstained: "I care that it adds up, not what it is called."
- **Dev** warned that three keepers chosen by the same person are one keeper.

## What a real expert must check

- A cryptographer: signing, fixed form, and key changes.
- A privacy lawyer: account numbers are likely still personal information. A list that cannot be deleted must fit the right to correction.
- An auditor: whether three keepers are truly independent.
- An accountant: whether these accounts match the treasury group's books.

## Sources

- Plan sections 5.4.1, 5.4.2, 5.13, 5.14, 8.3; Appendix I.5.
- RFC 8785, SHA-256 and Ed25519 are named from the group's general knowledge. The documents were not opened for this draft.
- Test values and example sums: worked out by running a small program on 29 December 2026.
- Three keepers, the event `moved`, and four payments a day: chosen by the group.
