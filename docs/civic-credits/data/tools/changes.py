"""Where the plan and the law meet. Edit ITEMS, run this, then scripts/credits/build.mjs. It writes register/changes.json and paper L7."""
import json
from pathlib import Path
R = Path(__file__).resolve().parents[2]
S = dict(
 fairwork=('Fair Work Act 2009, section 323','https://www5.austlii.edu.au/au/legis/cth/num_act/fwa2009114/s323.html'),
 cash=('Competition and Consumer (Industry Codes, Cash Acceptance) Regulations 2025','https://www.legislation.gov.au/F2025L01580'),
 asic=('ASIC Corporations (Non-cash Payment Facilities) Instrument 2026/167','https://www.legislation.gov.au/F2026L00318/latest'),
 treasury=('The Treasury, payments licensing reforms','https://treasury.gov.au/policy-topics/banking-and-finance/payments-licensing-reforms'),
 austrac=('AUSTRAC, about the reforms','https://www.austrac.gov.au/amlctf-reform/about-reforms'),
 dss=('Social Security Guide 4.3.2.31','https://guides.dss.gov.au/social-security-guide/4/3/2/31'),
 ato=('ATO, addendum to Taxation Ruling IT 2668','https://www.ato.gov.au/law/view/pdf/pbr/it2668a.pdf'),
 currency=('Currency Act 1965','https://www.legislation.gov.au/C1965A00095/2016-10-21/2016-10-21/text/original/epub/OEBPS/document_1/document_1.html'),
 usi=('Unique Student Identifier, who may give recognised training','https://usi.gov.au/node/222'),
 usit=('Unique Student Identifier, transcripts','https://usi.gov.au/transcripts/landing'),
 qhrc=('Queensland Human Rights Commission, Incapacity and Work, 2014','https://www.qhrc.qld.gov.au/__data/assets/pdf_file/0020/4259/Fact-Sheet-Incapacity-and-Work-July-2014.pdf'),
 qbudget=('Queensland Budget 2026-27, Budget Paper 2','https://budget.qld.gov.au/files/2026-27-budget-bp2-budget-strategy-outlook.pdf'),
 ndia=('NDIA cost model 2026-27','https://ndis.gov.au/media/8725/download'),
 oaic=('Office of the Australian Information Commissioner','https://www.oaic.gov.au/privacy/privacy-guidance-for-organisations-and-government-agencies/handling-personal-information/protecting-customers-personal-information'),
 plr=('Public Lending Right Committee, annual report 2024-25','https://www.arts.gov.au/sites/default/files/documents/public-lending-right-committee-annual-report-2024-25.pdf'),
 copyright2026=('Australian National University, on the Copyright Amendment Act 2026','https://anulib.anu.edu.au/news-events/news/copyright-amendment-act-2026-what-changes-mean-anu'),
 pc=('Productivity Commission, measuring healthcare productivity','https://www.pc.gov.au/inquiries-and-research/measuring-healthcare-productivity'))
# kind: letter (ask for a written answer), agreement (sign with a partner), policy (an office can decide), rule (regulation or code), act (Parliament)
def I(title, kind, level, office, goal, today, gap, options, best, now, ask, papers, src=None, precedent=None):
    return dict(title=title, kind=kind, level=level, office=office, goal=goal, today=today, gap=gap, options=options, best=best, now=now, ask=ask, papers=papers, source=(dict(name=S[src][0], url=S[src][1]) if src else None), precedent=precedent, stage='advised')
ITEMS = [
 I('A small pilot that people can really pay with','letter','National','ASIC, and the Treasury (payments)','Credits work in real shops, for a small group.','Credits that people pay with look like a payment facility. Relief exists for small ones: at most 1,000 dollars a person at any time and 10 million in all, with clear terms and a way to complain. New licensing rules were released as a draft in March 2026.','We do not know for sure that a pilot fits the relief, or when the new rules start.',['Fit inside the relief for small facilities','Work with a partner that has a licence','Get our own licence'],'Fit inside the relief: no more than 1,000 credits for any holder. Have a licensed partner ready in case the answer is no.','Practice with credits that have no value.','Does a pilot of 250 workers and 40 shops, with at most 1,000 credits each, fit the present relief, and what changes under the new rules?',['L4'],'asic'),
 I('Swapping credits for cash and the money laundering rules','letter','National','AUSTRAC','Anyone can swap credits for dollars.','The rules changed in March and July 2026. The page does not say how a town credit is treated.','A pilot may have to register and check identities.',['Swap only when someone leaves or the pilot ends','Register, and check identities','Swap through a bank or licensed partner'],'Ask first. Until there is a written yes, everyday swaps go through a partner that already does the checks.','Prepare the letter and a one-page picture of how a swap works.','Are we a reporting business, and does an everyday swap for cash change the answer?',['L4','T2'],'austrac'),
 I('Tax on credits','letter','National','Australian Taxation Office','People know what they owe before they join.','The ATO generally values barter credits at one dollar each. Credits from an employer may be a fringe benefit.','A gift, a share, a bonus and pay may each be taxed differently.',['Ask for a private ruling for the pilot','Ask for a class ruling for everyone who joins'],'A class ruling, so that nobody has to work it out alone.','Pay in money first, so that tax is ordinary.','Will you give a class ruling on a swap from net pay, on the monthly share and on the 50 credit thank-you?',['L4'],'ato'),
 I('Paper credits and cards','letter','National','The Treasury, and a lawyer','People without a phone can pay too.','Section 22 of the Currency Act forbids tokens for money made of metal or other material.','Paper credits worth a fixed sum may be against the law.',['A card that only opens an account','Paper vouchers with a name on them','A change to section 22'],'A card that only opens an account. No change in law is needed.','Use cards only.','Do you agree that a card that opens an account, and has no value itself, is not a token for money?',['P7','L4'],'currency'),
 I('Fit for this task, this week','letter','State','Queensland Human Rights Commission','Work is safe, and nobody is shut out for a disability or an illness.','A medical check must be about the essential requirements of the job. General medical examinations are usually not appropriate.','None, if the check stays about the task.',['A weekly question that the person answers','A medical check for every worker'],'The weekly question. A medical check only where the law or the issuer asks for one.','It is in LifeLink now.','Would you read our six questions and tell us if one of them goes too far?',['V6'],'qhrc'),
 I('Who may join','letter','National','Attorney-General, and the Australian Human Rights Commission','Citizens of a country that recognises credits, people lawfully moving between two of them, and refugees with protection can earn.','Discrimination law protects people because of national origin, among other things. We have not read how it applies here.','A rule about citizenship may treat some lawful residents worse.',['Pay everyone else in dollars for the same work','Open earning to every lawful resident','Write the rule into an Act'],'In a pilot, the same work gets the same value: in credits, or in dollars.','Keep help open to everyone, whatever their papers.','Is it lawful to offer credits to some workers and the same amount in dollars to others?',['E3'],None),
 I('Records without a score','letter','National','Office of the Australian Information Commissioner','People trust LifeLink with their record.','Personal information must be protected and used only for its purpose.','Nothing in law today names a civic record, or forbids turning one into a score.',['Follow the privacy law as it is','Ask for a privacy assessment before the pilot','Write a ban on scores into the Act'],'All three, in this order.','The record stays on the person\'s own device.','Will you look at our privacy assessment before a pilot starts?',['E1','E6'],'oaic'),
 I('LifeLink tests that count as real training','agreement','National','A registered training organisation, then ASQA','People train and test on their device, and the certificate is real.','Only registered training organisations can give nationally recognised training.','LifeLink cannot give recognised certificates itself.',['Work under a registered trainer','Become a registered training organisation','Ask for a change in law'],'Work under a registered trainer first. No change in law is needed.','Use the six practice tests, and ask a trainer to check all 48 questions.','Which of these six tests could count towards a national unit, and what would you need to see in person?',['V6'],'usi'),
 I('Asking the issuer if a certificate is valid','agreement','National and state','Student Identifiers Registrar, Ahpra, Blue Card Services, Transport and Main Roads','One tap shows that a certificate is real.','Most issuers have a public register or a transcript that the person can share.','There is no single door, and each issuer has its own rules.',['The person shares a transcript or a link','An agreement with each issuer','One consent service for all of them'],'Start with what the person can share today. Then sign one agreement at a time, the busiest first.','Link to every register. Show clearly that nothing is connected yet.','What do you need from an app before it may ask you, with the person\'s consent, if a certificate is valid?',['V6'],'usit'),
 I('Paying council and public bills in credits','agreement','Council, then state','Councils, and public power and water companies','Credits come back into the pool.','A public body can agree by contract to take vouchers or credits. We have not read the local government rules on this.','No public body has promised to take credits.',['A promise with a yearly limit','A trial for one kind of bill, such as pools or libraries','A duty in an Act'],'One small bill, one year, with a signed limit.','Prepare the model agreement in paper L5.','Would you take credits for one small service for a year, up to a limit that you choose?',['L5','T1'],None),
 I('Everyone sees the whole price of an hour','agreement','State, then national','Government buyers, then the Minister for Employment and Workplace Relations','The full billed price is paid out, and nobody keeps a hidden part.','A price list with every part exists for disability support. Most other work has none.','No rule makes an employer show what the customer pays.',['Ask for it in our own contracts','Ask for it in government contracts','A duty for every labour hire firm'],'Start with public contracts. Government is the customer there and can ask for it today.','Show the parts on every LifeLink job page.','Could a trial contract ask the supplier to show who gets which part of the hourly price?',['R3'],'ndia','The disability scheme already publishes its price in parts.'),
 I('Credits and Centrelink','policy','National','Department of Social Services, and Services Australia','Nobody loses a payment because they joined.','Credits from an exchange scheme count as income, unless the scheme is approved. It must be local, not for profit, and mainly help people keep their work skills.','Most credits would reduce a payment. Cash always counts as income, even in an approved scheme, so our swap for dollars may not fit. A company run for profit cannot run an approved scheme.',['Ask for approval as an exchange scheme','A time-limited exemption for a pilot','A change in the Act'],'Ask for approval first. The door exists already. Form a not-for-profit association to run it, and ask openly about the swap.','No one on a payment joins with real credits yet.','Can a local pilot be approved under Social Security Guide 4.3.2.31, and what must we change to fit?',['L4'],'dss','One scheme had current approval when we read the guide.'),
 I('Care for a relative','policy','National and state','Minister for Social Services, the disability scheme and aged care','Family care earns when an assessor says it is needed and the carer is qualified.','Carers may get a payment. The disability and aged care schemes have their own rules on paying relatives. We have not read them yet.','Credits may clash with a carer payment.',['Credits beside the payment, up to a limit','Credits in place of the payment','A pilot with a few families'],'A pilot with a few families, and a promise that nobody is worse off.','List the present rules side by side.','What would let a qualified family carer earn for assessed hours and not lose the carer payment?',['R5'],None),
 I('Counting what a hospital or school does over time','policy','State','Queensland Treasury, Queensland Health and the Department of Education','Services earn credits for the community, apart from their workers.','Results are measured in part. For about a third of health spending, results for the money were measured.','No agreed yearly measure exists for one town.',['Use national figures, shared out','Measure one town with an independent body','Wait for a national measure'],'One town, a starting point written down first, and an independent body that measures.','Show the sum as an example in LifeLink.','Which yearly figures could you share for one area, so that an independent body can measure the change?',['T9'],'pc'),
 I('Every registered business accepts credits','rule','National','The Treasury (competition and payments)','Credits can be spent everywhere.','No business has to accept them. Since 1 January 2026 many supermarkets and fuel sellers must accept cash, under an industry code.','There is no such code for credits, and a duty for something that is not national money has not been tested.',['Shops join by choice','A code for some businesses first','A duty for all in an Act'],'Shops join by choice in a pilot. Then a code, first for large grocery and fuel businesses, starting on the day when they can use or swap every credit.','Sign up shops that want to be first.','If a pilot worked, could the cash acceptance code be a model for credits?',['L1','L4'],'cash','The cash acceptance code: some businesses, a top amount, certain hours, small businesses exempt.'),
 I('Pay in credits','act','National','Minister for Employment and Workplace Relations','People can choose to be paid in credits.','Wages must be paid in full and in money.','A wage paid in credits still counts as unpaid.',['Pay in money, and let the person swap afterwards','A narrow exception for people who choose it, with an end date','A general change'],'Swap afterwards now. Then a narrow exception for forerunners: by choice, fully backed, for 24 months, with an independent review.','Pay in money, then choose (route B).','Would you support a narrow, time-limited exception to section 323 for workers who choose it, if a pilot shows that every swap was paid?',['L1','L4'],'fairwork'),
 I('Dollars locked behind the credits','act','National','The Treasury','One credit is always worth one dollar.','A trust deed can lock money away for a pilot. No law locks public wage or resource dollars behind credits.','A later government could spend them.',['A trust with an independent trustee','A special account in the budget','A reserve under its own Act'],'A trust for the pilot. A reserve under its own Act before any public wage moves.','Draft the trust deed with a lawyer.','What is the strongest way to lock public money for one purpose, so that a later budget cannot take it?',['T2','L1'],'treasury'),
 I('Resource income for the pool','act','State','Queensland Treasury, and the minister for resources','Income from what everyone owns also pays for work and a share for everyone.','Royalties go into the general budget and help to pay for services.','Moving them leaves a hole, unless the income is new.',['Only future increases','A small fixed part','All of it'],'Only future increases, so that no hospital or school loses. First Nations people agree, and have a fair part, before any split.','Show the figures openly.','Could part of any future rise in royalties go to a pool for one region, as a trial?',['T3','T7','L6'],'qbudget'),
 I("One door to the library's media","agreement","Council, then state","Council library, state library, and library suppliers","Everyone reaches library films and books from LifeLink.","Each supplier has its own app and contract.","We have not read whether another app may show or play the works.",["A plain link", "Search in LifeLink, play in the supplier's app", "Play inside LifeLink"],"Search in LifeLink, play in the supplier's app.","Plain links.","May we show your catalogue, and what would one more play a month for each member cost?",["M1"],None),
 I("Music at home without a price","letter","National","APRA AMCOS, PPCA, and record companies","A town listens on demand, and musicians are paid.","Songs and recordings have separate rights.","We do not know who can license a free, ad-free service for homes, or the price.",["Local musicians sign directly", "A trial licence for one town"],"Local musicians first, then the trial.","Draft the one-page agreement.","Could you license one town for a year at a fixed sum, with totals as the only report?",["M1"],None),
 I("Lending right for music and film","act","National","Office for the Arts","All makers are paid when the public uses their work for free.","Lending rights pay for books, ebooks and audiobooks.","We found no such payment for music or film.",["A trial grant", "Widen the scheme by law"],"A trial grant first, then the law.","Test the rule with practice credits.","Could a trial copy your split and sampling for local music and film?",["M1"],'plr'),
 I("One licence for a national shelf","act","National","Attorney-General's Department","Everyone can read and watch older works at home.","The Copyright Amendment Act 2026 lets universities and cultural institutions use a work when a careful search finds no owner (source 11).","It does not cover large collections with known owners.",["Sign owner by owner", "One licence for all owners by law, with a right to leave"],"Use the 2026 scheme first, then seek the law.","List 100 local works nobody can buy.","Would you study a licence for older works that covers all owners unless they leave?",["M1"],'copyright2026'),
 I('An Authority that nobody controls alone','act','National','Attorney-General, and the Treasury','Credits are run in the open, with a citizens\' council that can ask questions.','A pilot can give these powers by contract only.','A contract cannot make a public body answer.',['Contracts for the pilot','A small public body under an Act','A job for a body that exists'],'Contracts first. Then a small body under its own Act, which ends after five years unless Parliament keeps it.','Use the model Act in paper L1 as a talking paper.','Which body that exists today comes closest to this job, and what is missing?',['L1','A6'],None),
]
for n, x in enumerate(ITEMS, 1): x['id'] = f'change-{n}'
KIND = dict(letter='A written answer', agreement='An agreement', policy='A decision by an office', rule='A rule or code', act='A new law')
assert all(x['kind'] in KIND for x in ITEMS)
(R/'register/changes.json').write_text(json.dumps(ITEMS, indent=1, ensure_ascii=False) + '\n')
n = {k: sum(x['kind'] == k for x in ITEMS) for k in KIND}
none = n['letter'] + n['agreement']
rows = '\n'.join(f"| {i} | {x['title']} | {KIND[x['kind']]} | {x['office']} | {x['best']} |" for i, x in enumerate(ITEMS, 1))
asks = '\n'.join(f"{i}. **{x['office']}.** {x['ask']}" for i, x in enumerate(ITEMS, 1))
refs = '\n'.join(f"- {a}: <{b}>" for a, b in S.values())
(R/'papers/law/07-changes-to-discuss-with-government.md').write_text(f"""---
id: L7
title: "Changes to discuss with government"
group: law
version: 0.1
status: Draft by a simulated working group
summary: The running list of every place where the plan and today's law meet. For each one it names the gap, the ways across, the best practice we advise, and the office to talk to.
audience: The plan's author, lawyers, members of government and their advisers
plan: Chapter 5, 5.29; National Integration 1 to 5; Chapter 9; Appendices B and H
---

## In short
- The author asked for one place that keeps track of where existing law and the aim of ending poverty meet, and of the mechanisms that have to be created. This is it.
- There are {len(ITEMS)} entries. **{none} of them need only an answer or an agreement**: {n['letter']} need a written answer, and {n['agreement']} an agreement. {n['policy']} can be decided by an office, {n['rule']} needs a rule or code, and {n['act']} need an Act.
- So the first year is letters and agreements. The Acts come after a pilot has shown something.
- **None of these has been discussed with government yet.** Naming an office here does not mean that it knows about us or agrees.

## Five kinds of change, the easiest first

| Kind | Who can do it | How many |
|---|---|---|
| A written answer | An office tells us how today's law applies | {n['letter']} |
| An agreement | We sign with a partner | {n['agreement']} |
| A decision by an office | A department or minister, inside today's law | {n['policy']} |
| A rule or code | A minister makes it under an Act that exists | {n['rule']} |
| A new law | Parliament | {n['act']} |

**Rule: always try the easiest kind first.** A change that needs no Parliament can start this year, and it gives the evidence that Parliament will ask for.

## The list

| No | Where they meet | Kind | Who to talk to | Best practice we advise |
|---|---|---|---|---|
{rows}

## How an entry moves
1. **Found.** Any working group writes down a place where a law and the plan meet. Every new paper must ask this question before it is finished.
2. **Advised.** The law group reads the source, compares at least two ways across, and names the best practice. All {len(ITEMS)} entries are here.
3. **Checked.** A real lawyer agrees or corrects us.
4. **Discussed.** Someone has met the office. We write down the date, the answer, and what was promised, and nothing that was said in confidence.
5. **Settled.** We have the written answer, the signature, or the law.

An entry never skips "Checked". A minister's time is short, and one wrong claim about the law costs the next meeting.

## What we would ask
{asks}

## Before any meeting
- Check who holds the office on that day. Ministers change, so this list names offices and not people.
- Meet advisers and the office first, then the minister. Speak with every side of Parliament, in the same words. Ending poverty belongs to no party.
- Bring one page, one question and one thing they can say yes to that day.
- Some meetings with government count as lobbying and have rules. Ask a lawyer if they apply to a founder who speaks for his own company.

## What is not here yet
- The United States. It needs its own list, because wage, money and benefit laws differ by state (L4, part 3).
- Places where we have not read the law: local government rules on payments, carer payments, and discrimination law on citizenship. The entries say so.

## What a real expert must check
- Every line under "today" in each entry. Most were read through a search or page-reading tool on 29 December 2026, and laws change.
- If an entry could use an easier kind of change than we think.

## Sources
{refs}
""")
print(len(ITEMS), n, none)
