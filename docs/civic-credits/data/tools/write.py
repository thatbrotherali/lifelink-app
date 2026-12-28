import sys,json,os,re
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from roles import *
def w(p,t):
    p=B+p; os.makedirs(os.path.dirname(p),exist_ok=True); open(p,'w').write(t.strip()+'\n')
def fm(i,t,s,a,p): return f'---\nid: {i}\ntitle: {t}\ngroup: rates\nversion: 0.1\nstatus: Draft by a simulated working group\nsummary: {s}\naudience: {a}\nplan: {p}\n---\n\n'
SRC={
'nmw':f'- [Fair Work Commission, Annual Wage Review 2026 announcement]({FWC}). Minimum wage 26.44 an hour from 1 July 2026. Opened 29 December 2026.',
'fwo':f'- [Fair Work Ombudsman, media release, 1 July 2026]({FWO}). Casual minimum 33.05, with a 25% loading. Opened 29 December 2026.',
'ndis':f'- [NDIA Disability Support Worker Cost Model 2026-27]({NDIS}). Valid from 1 July 2026. Opened 29 December 2026.',
'nur':f'- [Nurses Award 2020]({NUR}), changes to 1 August 2026. Opened 29 December 2026.',
'hga':f'- [Department of Health, aged care nurse wages from 1 August 2026]({HGA}). Opened 29 December 2026.',
'abs':f'- [ABS Employee earnings, August 2025]({ABS}). Median hourly pay: labourers 32.00, professionals 59.50. Opened 29 December 2026.',
'op':f'- [Queensland Health, operational stream wage rates]({OP}). Rates of 1 September 2026. Opened 29 December 2026.',
'pr':f'- [Queensland Health, professional stream wage rates]({PR}). Rates of 1 September 2026. Opened 29 December 2026.',
'lga':f'- [Local Government Industry Award 2020]({LGA}), changes to 1 July 2026. Second look only. Opened 29 December 2026.'}
def src(*k): return '\n'.join(SRC[x] for x in k)+'\n- Some of these pages reached us as stored copies. Check the live page before use.'
G='groups/rates.json'
mem=[('teuila','Teuila','Hospital cleaner and workplace delegate','Low paid work is skilled work. The rate must show in the hand, not in a speech.','Hours taken from paid cleaners'),
('dougal','Dougal','Electrician with a small firm','A charge-out price pays for a van, insurance and unpaid quoting time.','Free credit work that undercuts local firms'),
('nirmala','Nirmala','Nurse in aged care','Care must be safe before it is plentiful.','Untrained people doing licensed work'),
('costa','Costa','Retired council finance officer, the convinced sceptic','A credit wage is a cost that someone meets in money later. Calling it value does not pay for it.','Promises with no payer named'),
('odette','Odette','Full-time carer for an adult child','Family care is work, and nobody should have to film it to prove it.','Checks that reach into the home'),
('haruto','Haruto','Labour statistician','Use figures that can be opened and checked. Say what they do not cover.','Averages used as if they were facts about one job'),
('wendell','Wendell','Recycling worker who has been homeless','People at the start need a real wage and no strings on a bed.','Help that turns into a test')]
w(G,json.dumps(dict(id='rates',name='Jobs and rates',simulated=True,remit='Lists the jobs that can earn credits, works out what an hour of each is worth, and says how a job is added, changed or moved to credits. Leads on C9, C10 and C11.',
 bodies=[dict(name=a,source=b) for a,b in [('Role Standards Board','Ending Poverty by 2050, Part IV'),('SVB Review Committee','Chapter 5, 5.13'),('Civic Payroll Board','Chapter 5, 5.13'),('Civic Value Audit oversight board','Chapter 5, 5.9'),('Citizen Review Panels','Chapter 5, 5.9')]],
 members=[dict(id=a,name=n,role=r,viewpoint=v,watches_for=x) for a,n,r,v,x in mem]),indent=1))
def dc(n,q,o,d,y,v,ds,s,st): return dict(id=f'rates-{n}',question=q,options=o,decided=d,why=y,votes=dict(zip(('for','against','abstain'),v)),dissent=[dict(member=m,text=t) for m,t in ds],sources=s,status=st)
dec=[
dc(1,'C9. What is an hour of work worth?',['The full billed price','Market pay','The weighted benchmark in 5.9','The median hour of the country'],'The higher of the legal floor and market pay, plus the profit share. The full billed price is shown beside it, split into parts.','The billed price also pays for leave, super, insurance, travel and office costs. If all of it were paid as wages, those costs would still be there, and the true price would pass the market price.',(6,1,0),[('teuila','People will hear that 40 became 20 again. We should show the full split to every worker, each time.')],[NDIS,'Ending Poverty by 2050, Part V','Chapter 5, 5.9'],'expert'),
dc(2,'What happens to the profit in a billed price?',['Stays with the host','Goes to the worker','Goes to the reserve'],'It goes to the worker: 3.9% on top of pay, from 1.56 / 40.01 in the one official cost model we opened.','This keeps the promise in Part V to remove the profit skim, at the size the evidence shows. It would change when a job has its own cost model.',(5,2,0),[('costa','One care sector is being used for electricians and artists. That is a guess with a decimal point.'),('dougal','My margin also covers bad debts and quiet weeks.')],[NDIS],'expert'),
dc(3,'C10. Same pay everywhere, or adjusted by region?',['One rate','A regional factor in the rate','One rate and a separate place top-up'],'One rate for the country. A dear or remote place can add a separate top-up. The top-up is never below zero. Wattlemere: zero.','5.13 promises the same value across regions. 5.7 worries about living costs. A separate line serves both and stops poor towns getting lower pay for the same work.',(6,0,1),[],['Chapter 5, 5.9 (formula 5.7) and 5.13'],'expert'),
dc(4,'C11. What earns credits?',['Any good act','Only listed work','Listed work and paid training for it'],'Listed work, and training that a listed job requires. Not hygiene, treatment, health results, votes, attendance at meetings, or reporting fraud.','9.1 pays for hygiene and "health compliance" on day 1. That turns care into a test. Paying for reports of fraud gives a reason to accuse.',(7,0,0),[],['Chapter 9, 9.1','Ending Poverty by 2050, Part XI'],'settled'),
dc(5,'Does care for your own family earn credits?',['Yes, by the hour','No','Not in 0.1; pay for respite and ask the owner'],'The group left it out of the first draft and asked the author. He has answered: yes, when an authorised assessor says that the care is needed and the carer has the right qualification. See author-2.','Two people cannot confirm private care without watching a home. The work is real, so this is a gap and not a judgement.',(4,2,1),[('odette','The largest unpaid job in the country is left out because it is hard to count.'),('teuila','A flat allowance after an assessed need would need no watching. We should have voted for that.')],['Civic Credits system proposal (names caregiving)','Chapter 5, 5.13','Decision author-2'],'settled'),
dc(6,'What if we could not open the award rate for a job?',['Leave the job out','Guess the award','Use the minimum wage, mark it, and lock the job'],'Use the national minimum wage as a general floor, mark it, and allow practice only. No real work until the exact award is checked.','A guess could underpay someone. 47 of 56 jobs are in this state.',(7,0,0),[],[FWC],'law'),
dc(7,'Should every job named in 5.13 have a rate?',['Yes','Leave some unset'],'No rate for doctors, paramedics, firefighters, police, judges or magistrates.','We opened no usable figure for some. For police and courts, pay must not hang on a trial currency.',(6,0,1),[],['Chapter 5, 5.13'],'law'),
dc(8,'Weekends, nights and casual work?',['Flat rate always','Published loadings','Each job award'],'The award for the job, once checked. Until then: casual 25%, evening 12.5%, night 15%, Saturday 50%, Sunday 100%, public holiday 150%, added together.','A flat rate would undercut the law on a Sunday. The time loadings come from one care table, so they are a practice default.',(6,1,0),[('costa','Sunday at double will use up a small pilot cap quickly.')],[FWO,NDIS],'law'),
dc(9,'How does a present public job move to credits?',['20% on day 1, as in 9.1','30 to 40% in years 1 to 3, as in 5.13','No present wage in the pilot'],'No present wage moves in the pilot. Credits are for extra, chosen hours only. Later steps need a change in law and a vote of the workers.','The two sections give different shares, and a wage swap may not be lawful today. The law group leads on that.',(7,0,0),[],['Chapter 9, 9.1','Chapter 5, 5.13'],'law'),
dc(10,'How often do rates change?',['Quarterly, as in the 2050 paper','Yearly, as in 5.9'],'Yearly on 1 July, with a look at the figures each quarter. A rise in a legal floor counts from its legal date, at once.','People need a rate they can plan with. The law does not wait for a committee.',(7,0,0),[],['Ending Poverty by 2050, Part IV','Chapter 5, 5.9'],'settled'),
dc(11,'Should a nursing assistant get the same as a disability support worker, for like work?',['Yes, now','No, use the figures we have and review'],'Not yet. The rates stay 34.45 and 41.60. An equal-work review comes first in the next version.','The gap comes from different legal instruments and from our own match. Raising it without a job comparison would be a guess.',(4,3,0),[('nirmala','Both jobs wash, lift and feed people. The gap is 7.15 an hour.'),('teuila','We found an unfair gap and printed it.'),('odette','I see both workers in one day. I could not tell you which one earns less.')],[NUR,NDIS,OP],'expert')]
w('decisions/rates.json',json.dumps(dec,indent=1,ensure_ascii=False))
w('minutes/rates.md','''
# Minutes: Jobs and rates (simulated)

All members are invented. The arguments are written to test the plan. No real person or organisation took part.

## Meeting 1: what is an hour worth?

**Present:** Teuila, Dougal, Nirmala, Costa, Odette, Haruto, Wendell.

1. Teuila opened with the plan's example: 40 billed, 20 paid. "Pay the 40. That is the whole point."
2. Dougal said that a firm's hourly price also pays for a van, tools, insurance and time spent on quotes. "Give the worker my full price and I still have to buy the van."
3. Costa said the plan calls the gap a "profit skim" and gives no evidence of its size.
4. Haruto brought the official cost model for disability support. Billed: 79.60. Pay: 40.01. That is almost the plan's two to one. Leave, super and allowances take 15.00. Running costs take 23.02. Profit is 1.56.
5. Teuila had expected a bigger profit. "Then the fight is about the pay, not the margin. But the worker should still see every line."
6. Costa accepted the split, and said one sector proves nothing about the others.
7. **Vote on decision 1:** 6 for, 1 against (Teuila, who feared it would be heard as going back to 20).
8. **Vote on decision 2,** give the profit share to the worker: 5 for, 2 against (Costa, Dougal).

**What changed a mind:** Teuila still voted no, but dropped the call to pay the full price as a wage.

## Meeting 2: what earns, and where?

1. Wendell spoke first about day 1 in chapter 9.1, which pays for hygiene and "health compliance". "I have been the person at that desk. If the shower pays, then not showering costs me. I would have walked out."
2. Nirmala agreed. A nurse who pays for treatment stops hearing the truth.
3. **Vote on decision 4:** 7 for.
4. Odette asked for family care to earn. "I work nights that nobody pays for."
5. Haruto asked who the two people confirming would be. Odette said that was the wrong test: need can be assessed once, and an allowance paid.
6. Costa said that is a welfare payment, and a good one, but it is not a credit made by checked work.
7. **Vote on decision 5,** leave it out of 0.1 and ask the owner: 4 for, 2 against (Odette, Teuila), 1 abstained (Wendell).
8. On regions, Costa wanted lower rates where rent is low. Haruto pointed out that this pays a poor town less for the same work. Costa withdrew the idea and abstained. **Decision 3:** 6 for, 1 abstained.

## Meeting 3: the list

1. Haruto reported that most award pages could not be opened. Only 8 of the 55 jobs have an award figure behind them.
2. Dougal wanted the electrician's rate removed. "41.15 will look like an insult to the trade." Nirmala preferred to print it with a lock. **Decision 6:** 7 for.
3. Costa asked who pays. "The council saves wages and then receives its bills in credits. The money is missing in the second step, not the first." Nobody could answer. It was sent to the treasury group.
4. Nirmala showed the gap between a nursing assistant at 34.45 and a disability support worker at 41.60. Haruto said the first figure rests on a match we made ourselves. **Decision 11,** review before raising: 4 for, 3 against (Nirmala, Teuila, Odette).
5. Costa warned that entry jobs at 33.25 pay more than the 26.44 minimum. Local cafes may lose staff. The group agreed to count this in the pilot.
6. **Other votes:** decision 7, 6 for and 1 abstained (Teuila). Decision 8, 6 for and 1 against (Costa). Decisions 9 and 10, 7 for.

**Left open:** who pays in money, family care, the like-work gap, and 47 award checks.
''')
rs=roles
dt=''
for d in dom:
    dt+=f'\n**{d}:** '+', '.join(r['name'][0].lower()+r['name'][1:] for r in rs if r['domain']==d)+'.\n'
w('papers/rates/R1-register-of-civic-roles.md',fm('R1','Register of civic roles','Lists 56 practice jobs in 12 areas of public benefit and says what a job entry must hold before anyone can book work.','People choosing work, coordinators, the Role Standards Board','Chapter 5, 5.13; Ending Poverty by 2050, Part IV; Chapter 6, roles table; Chapter 9, 9.1')+f'''
## In short
- There are {len(rs)} jobs, at least four in each of the 12 areas in section 5.13.
- Every job says what you do, what you need, how it is confirmed and what it pays.
- All jobs are practice only. Nobody can earn real pay from this list.
- {sum(r['floor_is_general'] for r in rs)} jobs are locked for a second reason: we could not open their award rate.
- Some jobs named in the plan have no rate, on purpose.

## What a job entry holds
1. **Name and plain description.** One sentence a new person can understand.
2. **Tasks.** What you do. A task not on the list is not part of the job.
3. **Tickets and checks.** What the law or safety asks for. Paid training is marked "paid".
4. **Level.** Entry, skilled, licensed or professional. This describes the job, never the person.
5. **Rate.** Credits for one ordinary hour. See paper R2.
6. **Proof.** At least two signs that the work was done. One comes from a person who is not the worker.
7. **Risk.** Low, medium or high harm if the job is done badly.
8. **Paid job check.** What stops this job from replacing paid work.

## Rules for using the register
9. Only work on this register can create credits.
10. A coordinator checks tickets before the first shift. The app stores "checked", the date and who checked. It does not need a copy of the ticket.
11. A high risk job needs a named, paid supervisor on every shift.
12. In jobs with legal staff numbers, such as child care and nursing, credit workers count above that number and never towards it.
13. Refusing a job, or leaving one, never affects food, a bed, care or safety help.
14. No photo proof may show a person. If a photo would show someone, use another proof.
15. If the paid job check stops being true, new bookings stop that day. Confirmed hours are still paid.

## The jobs
{dt}
Details of each job are in `data/roles.json`.

## Jobs with no rate in 0.1
16. **Doctor.** We opened no usable pay figure. The middle pay for all professionals would be too low.
17. **Paramedic and firefighter.** The ambulance pay table we opened does not name jobs. We did not open the fire table.
18. **Police officer.** Police hold power over other people. Their pay must not hang on a trial currency.
19. **Judge and magistrate.** Courts must not depend on a body that sets their pay. This needs a constitutional lawyer.

These people keep their ordinary pay in money. This is a repair to section 5.13, which lists them all. It does not change the plan's main argument.

## Worked example
Someone picks "tree planting and land care worker".
1. The entry shows paid tool and chemical safety training, so they do that first and it counts as work.
2. They sign in at the site at 8:00 and out at 12:00.
3. The team leader confirms the hours and the count of trees. A second person, such as the landholder, confirms as well.
4. A photo shows the planted ground and no people.
5. Four ordinary hours at 33.25 make 133.00 practice credits, before any casual loading.

## Where the group disagreed
- Dougal wanted licensed trades left out until the trade award is checked. The group kept them, with a lock.
- Odette wanted family carer on the list. It was added after the author decided. See paper R5.
- Costa said a list of 56 jobs for 250 workers is too long to supervise. The pilot group may choose 10 to 15.

## What a real expert must check
- Tickets and licences. We wrote these from general knowledge and did not open the Queensland rules.
- Insurance for each job, and who is the employer in law.
- Whether each paid job check would hold up with the local workers and firms.

## Sources
- The plan, sections named above. The job list also uses the roles table in chapter 6.
{src('nmw')}
''')
tb='| Job | Area | Legal floor | Market pay | Rate | Casual rate |\n|---|---|---|---|---|---|\n'
for r in rs: tb+=f"| {r['name']} | {r['domain']} | {r['legal_floor']['amount']:.2f}{'*' if r['floor_is_general'] else ''} | {'%.2f'%r['market']['pay'] if r['market'] else 'none found'} | **{r['rate']:.2f}** | {r['casual_rate']:.2f} |\n"
w('papers/rates/R2-credit-schedule.md',fm('R2','Credit schedule: what each job pays','Gives the practice rate in credits for one hour of each of 56 jobs, and says what changes at night, at weekends and for casual work.','Workers, coordinators, payroll clerks, the pilot and treasury groups','Chapter 5, 5.9 and 5.13; Ending Poverty by 2050, Parts IV and V; Appendix C')+f'''
## In short
- Rates run from 33.25 to 61.85 credits an hour. The middle job pays 37.50.
- One credit is meant to equal one Australian dollar.
- Every rate is above the national minimum wage of 26.44 and above the legal floor we list for that job.
- Rates marked with a star rest on a general floor only. The exact award must be checked first.
- Casual, night and weekend hours pay more.

## Rules
1. The rate is for one ordinary weekday hour of an adult in a permanent job. It is before tax.
2. A casual worker gets 25% more, in place of paid leave. Short pilot shifts are treated as casual.
3. Until the job's own award is checked, use these extra shares of the rate:

| When | Extra |
|---|---|
| Evening | 12.5% |
| Night | 15% |
| Saturday | 50% |
| Sunday | 100% |
| Public holiday | 150% |

4. Add the shares together. Do not multiply one by another. Round the result up to the next 0.05.
5. If the job's award gives more, pay the award. The start and end of "evening" and "night" also come from the award.
6. No overtime in the pilot. Nobody is booked past an ordinary full-time day or week, counting any other job they choose to tell us about.
7. Part hours count in steps of 15 minutes, rounded up for the worker.
8. If the worker's own experience gives a higher legal step, use the higher step and work the rate out again. Nurse example: the step after four years is 47.40. Add 3.9%, which is 1.85. That makes 49.25. Here the listed 61.85 is higher, so it stays.
9. The same adult rate counts for everyone who may work. There is no lower rate for youth, disability or being new.
10. Leave, super, insurance, tools and travel are not inside the rate. The host body meets them in money. See paper R3.

## The schedule
Figures are for each hour. Dollars for floor and market pay, credits for rates. A star means general floor only.

{tb}
## Worked example
A clinic cleaner works as a casual. The rate is 33.25.
- **Tuesday, 4 hours:** 33.25 x 1.25 = 41.5625, rounded up to 41.60. Four hours make 166.40.
- **Saturday, 4 hours:** 33.25 x (1 + 0.25 + 0.50) = 58.1875, rounded up to 58.20. Four hours make 232.80.
- **Both shifts:** 399.20 credits.

## Two warnings about size
11. Appendix C expects about 100 credits a person each month. At 33.25 that is only about 3 hours a month. So the figure in Appendix C describes a very small trial, not a living income. It should be corrected, but the argument stands.
12. An example for the budget: 250 workers x 4 hours a week x 50 weeks = 50,000 hours. At a casual rate of 41.60 that is 2,080,000 credits. The pilot group sets the hours and the cap. This sum shows why the cap must come first.
13. The pilot group first planned with 40 credits an hour. That was under every casual rate in this schedule. The council of groups changed it to 46.90, the middle casual rate (council-2). So 52,200 hours cost 2,448,180 credits. Evening and weekend extras are not in that sum. If they are worked, fewer hours fit inside it.

## Where the group disagreed
- Nirmala, Teuila and Odette voted to raise the nursing assistant from 34.45 to match the disability support worker at 41.60. They lost, 4 to 3. A review comes first.
- Dougal says 41.15 looks low for an electrician. It is a public pay level we matched, not a trade survey.
- Costa thinks 33.25 for entry work will draw staff from shops that pay near the minimum. The pilot is meant to count this.
- Seven professional jobs share the rate of 61.85. That comes from one group figure. It is not a finding that the jobs are equal.

## What a real expert must check
- The award, level and step for every job, starting with the {sum(r['floor_is_general'] for r in rs)} starred ones.
- Loadings, minimum shift length and meal breaks for each award.
- How tax and super apply to credits.
- The matches to Queensland Health levels. The tables do not name jobs, so the matches are our own.
- The ABS medians include casual workers. Adding a casual loading may count some of it twice.

## Sources
{src('nmw','fwo','ndis','nur','hga','abs','op','pr')}
- `data/roles.json` holds the source, date and full sum for every job.
''')
w('papers/rates/R3-how-a-rate-is-worked-out.md',fm('R3','How a rate is worked out (Social Value Benchmark)','Sets one way to work out an hourly rate, and shows the full billed price split into the worker\'s part and the running costs.','The SVB Review Committee, rate clerks, workers and host bodies who want to check a sum','Chapter 5, 5.7 and 5.9 (formulas 5.6 to 5.10) and 5.13; Ending Poverty by 2050, Part V; Chapter 8, 8.1.1')+f'''
## In short
- Rate = the higher of legal floor and market pay, plus 3.9%, rounded up to the next 0.05.
- The 3.9% is the profit in one official price, handed to the worker.
- The full billed price is shown beside the rate, split so that everyone can see who gets what.
- One rate for the whole country. A place top-up is separate and never negative.
- The plan's five-part benchmark becomes a check on the price of a service. It does not set a person's pay.

## What we found about "40 billed, 20 paid"
Part V of the 2050 paper says the worker should get the full 40 and that the rest is a "profit skim". We tested this on the one official price we could open in full: an hour of disability support on a weekday.

| Part of the price | Dollars | Who gets it |
|---|---|---|
| Hourly pay | 40.01 | The worker, now |
| Leave, super and allowances | 15.00 | The worker, later or when needed |
| Running costs | 23.02 | Insurance, supervision, unbilled time, office |
| Profit | 1.56 | The provider |
| Rounding in the source | 0.01 | |
| **Billed price** | **79.60** | |

The plan is right about the size of the gap: pay is about half of the price. It is wrong about the reason, at least here. The worker's part is about 69% when leave and super are counted. Running costs are about 29%. Profit is about 2%.

Now pay the full 79.60 as a wage. Someone must still buy the insurance and pay the supervisor. That adds 23.02, so the hour costs at least 102.62. No customer pays that price, so it is not the "true market charge".

This changes the argument. The strongest true version is: **show every part of the price, give the profit to the worker, and raise the pay where like work is paid less.**

## The method
1. **Find the legal floor.** Use the award or agreement for the job, at the adult full-time hourly figure. If you cannot open it, use the national minimum wage, mark the floor as general, and lock the job.
2. **Find market pay.** Use an official figure for pay, not for price. Note the date and what group it covers.
3. **Take the higher one.** This is the base. If there is no market figure, the base is the legal floor.
4. **Add the profit share.** Multiply the base by 0.039 and round to the nearest cent. The share is 1.56 / 40.01.
5. **Round up** to the next 0.05. Never round down.
6. **Check.** The rate may not be below the legal floor. If it is, stop.
7. **Write the sum in words** in the job entry, so that anyone can repeat it.
8. **Show the billed price** if an official one exists. Split it into the worker's part and running costs. If none exists, leave it empty. Do not estimate it.

## Who hands over what
9. The worker gives an hour. Two people confirm it. The worker gets the rate in credits.
10. The host body, such as a council or charity, meets leave, super, insurance and tools **in money**. An insurer cannot be made to take credits.
11. So an hour paid in credits still costs money. For the example above it is about 38.02 (15.00 + 23.02). The host must show where that money comes from before the job opens.

## Market pay in this version
12. We used three kinds of official figure:
   - the ABS middle pay for labourers (32.00) and for professionals (59.50);
   - Queensland Health pay levels for jobs in between;
   - the NDIA cost model for hands-on care.
13. Registered or licensed professionals who carry full responsibility use the ABS figure. Other professional jobs use Queensland Health professional level 2, which is 41.42. This is our choice. A figure for the exact job should replace it.

## Worked examples
- **Disability support worker.** Floor 40.01, market pay 40.01. Add 1.56. That makes 41.57, rounded up to **41.60**.
- **Tree planter.** Floor 26.44, general. Market pay 32.00. Add 1.25. That makes 33.25, so the rate is **33.25**.
- **Care coordinator.** Floor 41.66. No market figure. Add 1.62. That makes 43.28, rounded up to **43.30**.

## The plan's Social Value Benchmark
Section 5.9 mixes five things: private billing 40%, public spending 25%, world figures 15%, local living costs 10% and citizen demand 10%.

14. **The units do not match.** The first two can be dollars for an hour. A cost of living index and a survey rank are not dollars, so they cannot be added to dollars.
15. **It can lower pay for work people overlook.** If few people rank cleaning highly, the cleaner's rate drops. That is the unfairness the plan wants to end.
16. **It is a price for a service, not a wage.** Formula 5.8 then shares it among workers, but the plan gives no values for the shares.

With only the two dollar parts, for disability support: (0.40 x 79.60 + 0.25 x 40.01) / 0.65 = 64.37. We used pay as the public figure, only to show the sum. The answer is neither the pay nor the price.

**Repair:** use the benchmark once a year to ask whether a service is priced fairly. World figures and citizen demand help choose *which* services to grow. They do not set pay.

## Regions
17. Section 5.13 promises the same value in every region. Formula 5.7 adjusts by region. We keep one rate, and leave the adjustment out.
18. If living in a place costs much more, the board may add a **place top-up**. It is a separate line, the same for every job there, and never below zero. In Wattlemere it is zero.
19. "Uniform across roles" in 5.13 cannot mean the same rate for each role, since 5.9 gives different values. We read it as: the same *method* for each role.
20. Each country needs its own schedule. The yardstick of 23 US dollars an hour in 8.1.1 compares countries. It sets no wage.
21. LifeLink's local works credits stay separate. There, one hour is the same for everyone and has no money value.

## Where the group disagreed
- Teuila voted against rule 3. They fear people will hear "back to 20".
- Costa and Dougal voted against the 3.9%. It comes from one care sector, and other trades have other margins.
- Haruto accepts the method but calls the market figures "a first ruler, not a good one".

## What a real expert must check
- An economist: the profit share for each sector, and the effect on local wages.
- A labour statistician: pay figures for each job in place of group figures.
- An accountant: who carries leave and super, and how the host records them.

## Sources
{src('ndis','nmw','abs','op','pr')}
''')
w('papers/rates/R4-adding-or-changing-a-job.md',fm('R4','Adding a job or changing a rate','Gives the steps, form and time limits for adding a job, changing a rate, or appealing.','Anyone with an idea for a job, the Role Standards Board, coordinators','Ending Poverty by 2050, Part IV; Chapter 5, 5.9 and 5.13')+'''
## In short
- Anyone in the town can propose a job on one page.
- Four tests decide: public benefit, proof, safety, and no harm to a paid job.
- People get a written answer with reasons in 30 days.
- Rates change once a year, on 1 July. A rise in the law counts from its legal date.
- Nobody loses credits already earned when a job or rate changes.

## Who decides
1. The **Role Standards Board** decides on jobs. For a pilot we suggest seven seats: three workers from listed jobs, two residents, one local business and one host body. This number is our choice.
2. The **SVB Review Committee** works out the rate with paper R3. It may not decide whether the job is allowed.
3. A member with something to gain says so and does not vote on that item.
4. AI may check a sum or point out a missing part. It has no vote.

## Adding a job
5. **Day 0.** Hand in the form. A coordinator helps anyone who wants help.
6. **By day 5.** A clerk checks that the form is complete. The clerk may not judge the idea.
7. **Days 6 to 20.** The proposal is public for 14 days, without the name of the person if they prefer. Local workers and firms who do similar work are asked directly.
8. **By day 25.** The Review Committee works out the rate and writes the sum.
9. **By day 30.** The Board votes, using the four tests. It answers yes, no, or "change this first".
10. A yes starts as a trial of 90 days with no more than 10 workers. Then the Board looks again.

## The four tests
11. **Benefit.** Who is better off, and how would they know? A business that gains must pay for the work in the normal way.
12. **Proof.** Can two people confirm the work without watching anyone's private life?
13. **Safety.** Are tickets, training, insurance and a supervisor in place?
14. **Paid jobs.** Did anyone do this for pay in the last two years? If so, the answer is no, unless the paid hours stay and this adds to them.

All four must be met. A high score on one does not make up for another.

## The form
```
Job name:
What the person does (three to five tasks):
Who is better off:
Where, and how many hours a week:
Tickets or training needed:
Two ways to confirm the work:
What could go wrong, and who supervises:
Who does this for pay now, near here:
Who pays for tools, insurance, leave and super, in money:
Your name (kept private if you wish):
```

## Changing a rate
15. **Each year.** On 1 April the Committee gathers new figures. On 1 June it publishes draft rates and every sum. New rates start on 1 July.
16. **When the law changes.** If a legal floor rises, work out the rate again and use it from the legal date. If the notice is late, pay the difference back to that date.
17. **Each quarter.** Look at the figures and publish what has moved. Do not change rates, unless rule 16 applies. This joins the "quarterly" of the 2050 paper with the "yearly" of section 5.9.
18. **A lower figure.** If new figures would lower a rate, hold it where it is until the sum catches up. The legal floor still counts.
19. A shift is paid at the rate on the day it was worked.
20. We do not use formula 5.10, which adds a change in demand and a gain in output. If output rises because workers do more in an hour, it is not clear who should gain, and the plan does not say.

## Closing a job
21. Give 28 days' notice, unless it is unsafe. Honour booked shifts or offer similar work at the same rate.
22. If a paid job was lost, stop at once and tell the workers involved.

## Appeal
23. Anyone affected can appeal within 28 days, in writing or by talking to a coordinator.
24. Three people who did not take the first decision hear it within 21 days. They give reasons in plain words.
25. An appeal never delays credits already earned.

## Worked example
Someone proposes "toy and tool library repairer".
- **Benefit:** families borrow goods for free. Yes.
- **Proof:** a closed repair order and a second person testing the item. Yes.
- **Safety:** plug-in tools need testing by a trained person. Added.
- **Paid jobs:** one repair shop is asked. It does not repair toys and wants power tools kept off the list. Agreed.
- **Rate:** floor 26.44, general. Matched to Queensland Health operational level 3, which is 36.09. Add 1.41. That makes 37.50, so the rate is 37.50.
- **Result:** a practice trial of 90 days. The award must be checked before real work.

## Where the group disagreed
- Dougal wanted local firms to have a veto. The group refused. Firms are asked, and their facts count under test 4.
- Wendell wanted answers in 14 days, because people without income cannot wait. The group kept 30 days for safety, and lets people start on listed jobs at once.
- Costa thinks rule 18 makes rates go up and never down. That is a fair cost to watch.

## What a real expert must check
- Time limits and notice periods under employment law.
- Duties to consult workers under their award or agreement.
- Insurance for a trial job.

## Sources
- The plan, sections named above.
- Time limits, seats and trial size were chosen by the group. A pilot would show if they work.
'''+src('nmw','op')+'\n')
w('papers/rates/R5-unpaid-and-undervalued-work.md',fm('R5','Unpaid and undervalued work: what earns, what does not','Draws the line between work that earns credits, help that is free, and good acts that stay unpaid.','Coordinators, workers, families, people who use a centre','Chapter 9, 9.1; Chapter 5, 5.2, 5.13 and 5.15; Ending Poverty by 2050, Parts IV and XI; Civic Credits system proposal')+'''
## In short
- Work for others, on the register, confirmed by two people, earns credits.
- Training that a listed job requires earns the same rate as the job.
- Washing, eating, taking medicine and getting well earn nothing, and cost nothing.
- Reporting fraud is protected, but it is not paid.
- Care for your own relative earns when an authorised assessor says it is needed and the carer has the right qualification.

## The five questions
Ask them in order. Stop at the first "no".
1. Is it done for someone outside your own household, or is it care that an assessor has approved?
2. Is it on the register, or training that a listed job requires?
3. Can two people confirm it without watching private life?
4. Would the worker be free to say no and lose nothing but the credits?
5. Does it leave paid jobs as they are?

Five times "yes" means it earns.

## What earns and what does not

| Activity | Earns? | Why |
|---|---|---|
| A listed job | Yes | Two people confirm it |
| Required training or induction for a listed job | Yes, at the job's rate | The worker gives time the job needs |
| Confirming or checking other people's work, as a booked duty | Yes | It is work. Pay is for time, whatever the finding |
| Speaking or advising as a person with lived experience, when booked | Yes, once on the register | It is skilled advice |
| Respite care for another family | Yes | A listed job |
| Art made to an agreed public brief | Yes | Hours are agreed first |
| Art made for yourself or for sale | No | It stays yours |
| School, reading classes or a course for yourself | No | It is free help. It never depends on credits |
| Washing, meals, medicine, health checks, being well | No | Paying for it would punish people who are ill or say no |
| Arrival, sign-up or a welcome talk | No | A person must not have to earn the first bed |
| Voting or going to a public meeting | No | Votes must not be bought |
| Reporting fraud | No | See rule 9 |
| Neighbourly help and ordinary volunteering | No | People may keep giving freely |
| Care for a relative that an assessor has approved | Yes | See rules 12a to 12f |
| Ordinary parenting and housework | No | It is family life. The community share is paid to every eligible person |

## Rules
6. **No strings on help.** Staff may never say "do this shift and then you can eat".
7. **Day 1.** Chapter 9.1 gives credits on day 1 for orientation, hygiene and "health compliance". We remove this. A new person gets food, a bed, care and basic supplies free. If they need spending money, that is a grant and it is named a grant.
8. **First work.** Someone who wants to work can start with a paid induction for an entry job. They choose the day. Nobody records why they said no.
9. **Fraud reports.** Part XI of the 2050 paper pays a bonus once fraud is confirmed. We remove it. A reward gives people a reason to accuse, and makes a true report look bought. In its place: a private way to report, protection from revenge, and paid time if a witness is asked to a hearing.
10. **No bonus for conduct.** Chapter 9.1 also gives staff bonuses for openness and community engagement. We remove this. If the work is needed, list it as a job.
11. **Volunteers.** Nobody is told to turn volunteering into a credit job. Nobody may use a volunteer to do a listed job so as to save credits.

Rules 7, 9 and 10 repair the plan. They make its promise of dignity stronger.

## Undervalued work
12. Care, cleaning and food work often pay less than other work with the same demands. A method built on market pay copies that. This is a real weakness of paper R3.
13. We found one case in our own schedule. A nursing assistant gets 34.45 and a disability support worker gets 41.60. Both give hands-on care. The gap is 7.15 an hour.
14. The repair is an **equal-work review**. Compare the two jobs on skill, effort, responsibility and conditions. Workers from both jobs take part. If the work is alike, the lower rate rises to the higher one. It never goes the other way.
15. Care jobs come first, then cleaning, then food.

## Care for your own family
The first version left this out, because two people cannot confirm care by watching a home. **The author of the plan decided on 29 December 2026: it earns, when two things are true.**

12a. **The care is needed and required.** An authorised assessor who is not a relative says so after meeting the person who needs care. The assessor writes a care plan: what, how many hours a week, and when it will be looked at again (at most 12 months).
12b. **The carer has the qualification the plan asks for.** The plan names it. For washing and moving someone safely it may be one short course. For nursing tasks it is a nurse's licence. A carer who does not have it yet can take the course as paid training under rule 1 of the table above. Until then a qualified person gives that part of the care.
12c. **How it is confirmed without watching a home.** The person cared for, or an advocate they chose who does not live there, says each week that the care was given. The care coordinator, who meets both every month, is the second. Nobody in the household can confirm (V1, VR-03).
12d. **Hours.** The plan's hours, not more. No more than 38 a week for one carer, and respite is part of every plan, so that care does not break the carer.
12e. **The person cared for comes first.** They can refuse a carer, also a relative, and ask for another, alone and without a reason. No one gets less care because a relative could be paid.
12f. **What it does not cover.** Ordinary parenting and housework. Care that a funded service already gives. A child under 18 is never a paid carer; a child who cares for a parent gets help instead.

The rate is that of a home helper: 41.60 an hour, or 52.00 casual. Example: a plan of 14 hours a week is 14 x 41.60 = 582.40 credits.

Still open: who authorises assessors, and how this fits with Carer Payment, Carer Allowance and tax. Services Australia must answer that before anyone is paid.

## Worked example
Someone arrives at a centre on Monday. They shower, eat, see a nurse and sleep. They earn nothing and owe nothing. On Thursday they choose a paid induction for recycling work: 2 hours at 33.25 is 66.50 practice credits, before casual loading. On Friday they feel ill and stay in bed. Their bed, meals and care do not change.

## Where the group disagreed
- Odette and Teuila voted against leaving family care out of the first draft. Odette: "The largest unpaid job is left out because it is hard to count." The author has since decided in their favour.
- Costa thinks paid training invites people to collect courses. The answer is that training must belong to a listed job with an open place.

## What a real expert must check
- How credits or an allowance would affect other support payments.
- Whether a trial shift or induction makes someone an employee.
- Laws that protect people who report wrongdoing.
- A method for equal-work reviews that a workplace tribunal would accept.

## Sources
- The plan, sections named above.
'''+src('nur','ndis','op','abs')+'\n')
w('papers/rates/R6-moving-a-public-job-to-credits.md',fm('R6','Moving a public job to credits, step by step (Civic Payroll Board)','Sets gates and stop rules for paying public work in credits. In the pilot, no present wage moves.','Public employers, workers and their unions, the Civic Payroll Board','Chapter 5, 5.10 to 5.13; Chapter 9, 9.1; Chapter 6, municipal employee pathway')+'''
## In short
- In the pilot, every present worker keeps their full wage in money.
- Only extra hours that people choose are linked to credits. In a real pilot those hours are paid in money too. Then the person may swap some for credits (paper L4, route B).
- Any later step needs a change in law, a vote of the workers, and full cover for the credits.
- Anyone can go back to money, without giving a reason.
- The plan has not yet shown who carries the cost in money. This must be answered first.

## What the plan says, and the repair
The plan gives two timetables:

| Time | Chapter 9.1 | Section 5.13 |
|---|---|---|
| Start | 20% of wages, day 1 | Test sums only, year 0 to 1 |
| Year 1 | 50 to 70% | 30 to 40%, years 1 to 3 |
| Later | All, by year 10 | 80 to 100%, years 4 to 7 |

They cannot both be followed. Chapter 9.1 also starts by itself, with a wallet linked to payroll. Chapter 6 says something different again: credits are *added* to the wage. We follow chapter 6 for the pilot, because nobody can lose by it.

Paying part of a wage in credits is not lawful today, on the law group's reading (paper L4). So the worked example below shows the plan's full design, for practice.

## Who sits on the Civic Payroll Board
1. Section 5.13 names Treasury, the centres' authority and unions. We suggest equal numbers from employers and from workers, with one independent chair. No step passes without a majority on the workers' side.

## The steps
**Step 0. Look, on paper.**
2. List the job, its award, hours, vacancies and full cost.
3. Work out the rate with paper R3. Show it beside the present wage.
4. Run a test payroll with practice credits for three months. Nobody is paid from it.

**Step 1. Extra hours only (the pilot).**
5. Present wages stay in money, in full and on time.
6. Extra work is offered to present part-time staff first, in money, if there is a budget. Only work with no budget goes on the credit list.
7. The extra hours are paid in money first. Swapping some of that pay for credits is a separate choice, made after it lands. The employer is not told. Saying no has no effect on anyone's job.
8. The employer signs the paid job check in rule 14.

**Step 2. A small share, by choice. Not in the pilot.**
9. This step opens only when all six gates in rule 10 are met. No more than 20% of a wage, and only for people who ask. The rest must still cover tax, super and any deductions in money.

**Step 3. A larger share.**
10. The gates below are checked again each time the share grows. We set no date and no target. The plan's 80 to 100% may be right one day, but nothing has been tested.
   - The law allows it, in writing from a lawyer.
   - Workers voted for it in a secret ballot.
   - Full cover for credits has been at least 100% for 12 months.
   - Workers in the pilot could spend credits on rent, food and power.
   - Credits were swapped for money on time, every time.
   - An outside audit found no lost paid jobs.

## Going back
11. Any worker can return to full money from the next pay day.
12. If a gate fails, new credits for wages stop and pay returns to money. The employer must hold enough money for two pay periods before step 2 starts.
13. Credits already earned stay good until spent or swapped.

## The paid job check
14. The employer answers these before a job opens, and every three months:
   - Paid hours in this kind of work, two years ago, 12 months ago and now.
   - Posts left empty, and why.
   - Contracts ended or made smaller.
   - Did anyone do these same tasks for pay in the last two years?
   - Do the workers' representatives agree with the answers?
15. If paid hours fell and credit hours rose in the same kind of work, credit bookings stop. The employer then has to show another cause.

## Who pays? The open question
Section 5.9 says treasury spending falls because services "self-finance". Follow one hour to test this.
- A council worker earns 33.25 in credits. The council saves 33.25 in wages.
- The worker pays a council bill with those credits. The council receives 33.25 less in money.
- The saving has gone. The council has gained one hour of work and given up one bill.

That can still be a good trade, if the work was needed and nobody had a job because the budget was empty. But it is not free. And if the worker spends at a shop, and the shop swaps the credits for money, the reserve pays. Leave, super and insurance also stay as costs in money. So a job may move only when the budget names who carries the money side. This changes the argument in 5.9, and the treasury group must complete it.

## Worked example
A council has 10 paid park workers and a waiting list of 400 hours of weeding with no budget.
1. The 10 keep their jobs and wages.
2. The 400 hours go on the list as land care work, at 33.25.
3. As casual weekday work the rate is 41.60. The total is 400 x 41.60 = 16,640 credits.
4. The council promises to accept 16,640 credits for its bills. It also budgets money for insurance, tools, a paid supervisor and super if it is due.
5. After three months, paid park hours are the same as before. Bookings go on. If one park worker had left and not been replaced, they would stop.

## Where the group disagreed
- Costa would end the plan at step 1: "Extra hours for empty budgets is a good idea. Wages in credits is a risk moved onto workers."
- Teuila accepts step 2 only with the secret ballot.
- Haruto notes that rule 15 can stop a good project by accident. The group prefers that mistake to the other one.

## What a real expert must check
- Employment lawyer: payment of wages, deductions, transfer of work, and duties to consult.
- Accountant: how a council records credits it has promised to accept.
- Economist: whether credits add work or only move spending.
- Union and employer bodies: none has been asked.

## Sources
- The plan, sections named above.
- The 20% limit in step 2 uses the first share in chapter 9.1. The gates and time limits were chosen by the group.
'''+src('nmw','fwo','abs')+'\n')
# checks
import glob
for f in sorted(glob.glob(B+'papers/rates/*.md')+[B+'minutes/rates.md',B+'decisions/rates.json',B+G,B+'data/roles.json']):
    t=open(f).read()
    if f.endswith('json'): json.loads(t)
    print(os.path.basename(f),len(t.split()),'emdash' if '\u2014' in t or '\u2013' in t else '')
for d in dec: assert sum(d['votes'].values())==7
D2=D
assert up(c(D2('47.40')*SHARE)+D2('47.40'))==D2('49.25') and c(D('36.09')*SHARE)==D('1.41') and D('36.09')+D('1.41')==D('37.50')
assert c(D('41.66')*SHARE)==D('1.62') and c(D('32')*SHARE)==D('1.25') and D('41.60')*4==D('166.40') and D('58.20')*4==D('232.80') and D('166.4')+D('232.8')==D('399.2') and D('41.6')*400==16640 and D('41.60')-D('34.45')==D('7.15')
assert D('15')+D('23.02')==D('38.02')
