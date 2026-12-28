---
id: P5
title: Fitting into today's payment systems
group: clearinghouse
version: 0.1
status: Draft by a simulated working group
summary: Which parts of today's Australian and American payment systems a pilot can use, and which it cannot. Credits stay on their own ledger. Only the cash side uses banks.
audience: Pilot planners, treasury officers, payroll and till makers, bank partners
plan: 5.4.3 (D); 5.14; National Integration 2; White paper, Interoperability with Existing Rails; LifeLink Interoperability Plan 4.1
---

## In short

- Credits do not travel through banks. They move from one line to another on the clearinghouse's own ledger.
- Banks are needed for three things: cash into the reserve, cash out for swaps, and ordinary wages if the system is down.
- "Just a software upgrade" on card terminals is not a small step. A pilot should start with a QR code beside the till.
- Pay still has to be reported to the tax office, in dollars, by the employer.
- Nobody has asked a bank, a card scheme or a tax office about any of this.

## 1. Who hands what to whom

A shopper pays 30 credits at a shop. The clearinghouse takes 30 from one account and adds 30 to another. No bank is involved.

The shop asks to swap 30 credits. The clearinghouse retires them. It then tells its own bank: pay this shop 30 dollars from the reserve account. The bank sends an ordinary payment. The bank does not need to know what a credit is.

That second step is the only place where the two worlds touch.

## 2. The plan's words, checked

2.1 Section 5.14 says credits run on "a dual-rail model". That is right if it means two separate systems with a gate between them. It is wrong if it means credits travel on bank systems.

2.2 Section 5.4.3 says following ISO 20022 allows "instant interoperability". ISO 20022 is a shared language for payment messages. Speaking it does not give a right to join. Joining needs a licence or a partner, contracts and tests. This does not change the plan's argument, but it changes its cost and its dates.

2.3 Bank messages name a currency by a three-letter code from the ISO 4217 list. Credits have no such code. So a bank message should show only the dollar amount of a swap.

2.4 National Integration 2.1 says terminals need a "software upgrade". Each terminal belongs to a payment company with its own rules. Each company would have to agree, build and test.

## 3. Australia

| System | What it does today | What a pilot could use it for | What it cannot do |
|---|---|---|---|
| **NPP** | Fast bank payments, day and night, each settled on its own [1] | Paying out swaps, through a bank partner | Carry credits. Let the clearinghouse join by itself without meeting entry rules |
| **PayID** | Finds an NPP account from an easier address [2] | Checking a shop's payout account. The bank account can be used too | Prove who earned the credits |
| **PayTo** | Lets a payer agree in advance that someone may start payments from their account [2] | A public body or backer topping up the reserve on agreed dates | Put money in an empty account |
| **BECS** (Direct Entry) | Sends large files of payments in groups, on business days [2] | Back-up for payouts | Be counted on for ever. Industry set a target end of June 2030, and that date is under review [2] |
| **EFTPOS** and cards | Card payments at the till | Nothing in the pilot. It keeps working beside credits | Take credits without the agreement in 2.4 |
| **BPAY** | Bill payments using a biller's code and a customer's number [3] | Nothing in the pilot. The council's own bill number links the two parts of a bill | Carry credits |
| **Single Touch Payroll** | Employers report pay to the tax office [4] | The employer keeps reporting through its own software | Accept credits as a unit. Report dollars |

3.1 **Keep two roads out.** The Reserve Bank's 2025 study found that more than a quarter of NPP members had a serious unplanned outage in each three-month period it looked at [2]. A payout plan should have a second way: another bank, or a next-day file.

3.2 **Cards.** In March 2026 the Reserve Bank decided that surcharges on eftpos, Mastercard and Visa should end on 1 October 2026 [5]. If that has happened as planned, shoppers see no price difference between cards and credits. A shop's saving from credits is its own card cost. Each shop must look that up on its own bill.

## 4. Pay, tax and super in Australia

4.1 The law group's reading is that wages cannot lawfully be paid in credits in Australia today. So a real pilot would pay the full wage in dollars, and the person could then turn some into credits. The rest of this section shows why that is also simpler.

4.2 If the work is employment, the employer has the duties, however the pay is made. The clearinghouse does not report wages for it.

4.3 The tax office asks for a payroll report on or before **each payday** [4]. Credits land every day. If each landing counts as a payday, an employer may owe a report every day. The plan does not mention this. It is a real gap. Three ways out to ask about: reports made by software each night; a weekly payday with daily part-payments; or pay in dollars as usual, with credits kept to things outside employment.

4.4 From 1 July 2026 the report also carries each worker's earnings that count for super, and the super owed [4]. Super goes to a fund in dollars. Credits cannot pay it. So the employer needs dollars even when all wages are in credits.

4.5 Tax held back from pay is also owed in dollars, unless the law is changed. The plan's promise that "the tax office accepts the credits" is not true today.

4.6 Example, with a made-up tax figure. Pay is 400 for the day and 80 of it is tax. If tax must be in dollars, the worker can get at most 320 in credits, and the employer sends 80 dollars. Super comes on top. The white paper's "400 CC appear in the wallet" leaves this out.

## 5. The United States, briefly

| System | What it does | Use |
|---|---|---|
| **FedNow** | The Federal Reserve's instant payments, all day every day, using ISO 20022. It is offered through banks and similar institutions [6] | Paying out swaps through a bank partner |
| **ACH** (FedACH) | Payments and collections sent in batches, with a same-day service. Institutions or their agents connect [7] | Payouts that can wait; topping up the reserve |

Wage, tax and money-transfer rules differ by state. The law group covers them.

## 6. Steps for a pilot

1. Open two separate accounts at one bank: reserve, and running costs. Never mix them.
2. Agree with the bank how payout files are sent, and who approves them. Two people, always.
3. Pay ten made-up swaps of one dollar each from the running costs account. Match each to the ledger.
4. Test the second road out. Switch the first one off for a day.
5. Put a QR card beside each till. Leave the card terminal alone.
6. Only after six months, ask one terminal company what a credits button would need.

### Matching the bank to the ledger

| Ledger | Bank |
|---|---|
| `reserve_in` 5,000 | One line in, 5,000 |
| `reserve_out` 20 | One line out, 20, with the swap's number |
| Swap still owed 30 | No line yet. Listed as "on the way" |

Start 30,000. In 5,000. Out 20. The bank should show 34,980. The ledger's reserve shows 34,950, because 30 more is already promised to a shop. 34,950 + 30 = 34,980. They meet.

## Where the group disagreed

- **Dev** said that in a fully cash-backed pilot, a bank transfer could do most of the job. The group accepted this. What a bank transfer cannot do is let a public body take work as payment for a bill.
- **Petra** wanted the terminal button first, because nobody likes a second device at the till. Talia said a second code is fine; a second contract is not.

## What a real expert must check

- A payments lawyer: whether the clearinghouse needs a licence to hold value for people, before anything else here.
- A bank: whether it would open the reserve account at all.
- The tax office or a tax agent: section 4, above all what counts as a payday.
- Someone from eftpos and BPAY operations: the two rows this group could not check from the operators' own pages.

## Sources

Opened 29 December 2026 through a web reading tool that returned extracts, not the whole page.

1. Reserve Bank of Australia, The New Payments Platform: https://www.rba.gov.au/payments-and-infrastructure/new-payments-platform/
2. Reserve Bank of Australia, Decommissioning of the Bulk Electronic Clearing System: RBA Risk Assessment, March 2025: https://www.rba.gov.au/payments-and-infrastructure/new-payments-platform/bulk-electronic-clearing-system/decommissioning-of-the-becs-rba-risk-assessment/pdf/becs-decommissioning-risk-assessment.pdf (the outage finding is on page 22)
3. BPAY: **not opened.** Only search result titles were seen. The row, and the general words on eftpos, are from the group's general knowledge.
4. Australian Taxation Office, Single Touch Payroll reporting under Payday Super, updated 27 June 2026: https://www.ato.gov.au/businesses-and-organisations/super-for-employers/paying-super-on-payday/single-touch-payroll-reporting-under-payday-super
5. Reserve Bank of Australia, Review of Merchant Card Payment Costs and Surcharging: At a Glance, March 2026: https://www.rba.gov.au/payments-and-infrastructure/review-of-retail-payments-regulation/2026-03/non-tech-summary.html (the page gave the decision and date; whether it began on time was not checked)
6. Federal Reserve Financial Services, About the FedNow Service: https://www.frbservices.org/financial-services/fednow/about.html
7. Federal Reserve Financial Services, FedACH Services: https://www.frbservices.org/financial-services/ach

The points on ISO 4217 codes and on terminal companies are from general knowledge. The 80 in tax, and the steps in section 6, were chosen by the group.
