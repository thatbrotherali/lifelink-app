import json,math
from decimal import Decimal as D, ROUND_CEILING, ROUND_HALF_UP
B='/home/claude/lifelink-app/docs/civic-credits/'
def up(x): return (D(x)/D('0.05')).to_integral_value(ROUND_CEILING)*D('0.05')
def c(x): return D(x).quantize(D('0.01'),ROUND_HALF_UP)
SHARE=D('0.039')
FWC='https://www.fwc.gov.au/documents/resources/annual-wage-review-2026-decision-announcement.pdf'
FWO='https://www.fairwork.gov.au/newsroom/media-releases/2026-media-releases/july-2026/20260701-minimum-wage-increase-media-release'
NUR='https://awards.fairwork.gov.au/MA000034.html'; HGA='https://www.health.gov.au/sites/default/files/2026-07/aged-care-worker-wages_0.pdf'
NDIS='https://ndis.gov.au/media/8725/download'
ABS='https://www.abs.gov.au/statistics/labour/earnings-and-working-conditions/employee-earnings/aug-2025'
OP='https://www.health.qld.gov.au/hrpolicies/wage-rates/operational'; PR='https://www.health.qld.gov.au/hrpolicies/wage-rates/professional'
LGA='https://awards.fairwork.gov.au/MA000112.html'
GEN='General floor only: the national minimum wage. We could not open the award rate for this job. The real award minimum may be higher. It must be checked before any real work is offered.'
F={ # key:(amount,name,url,date,general,note)
'nmw':('26.44','National Minimum Wage (Fair Work Commission, Annual Wage Review 2026)',FWC,'2026-07-01',True,GEN),
'na':('29.45','Nurses Award 2020 (MA000034), nursing assistant, experienced, certificate III',NUR,'2026-08-01',False,'Award rate for work outside aged care.'),
'rn':('41.36','Nurses Award 2020, aged care, registered nurse level 1, first year (Department of Health table)',HGA,'2026-08-01',False,'Aged care rate, first step. More years mean a higher step.'),
's24':('40.01','SCHADS Award level 2.4 or 3.1, as printed in the NDIA cost model 2026-27',NDIS,'2026-07-01',False,'Award figure read in the NDIA cost model, not in the award itself. Matching this job to the level is our choice.'),
's32':('41.66','SCHADS Award level 3.2, as printed in the NDIA cost model 2026-27',NDIS,'2026-07-01',False,'Award figure read in the NDIA cost model, not in the award itself. Matching this job to the level is our choice.'),
's44':('50.25','SCHADS Award level 4.4, as printed in the NDIA cost model 2026-27',NDIS,'2026-07-01',False,'Award figure read in the NDIA cost model, not in the award itself. Matching this job to the level is our choice.'),
}
def q(l,a): return (a,None,f'Queensland Health wage rates, {l} (76-hour fortnight). Our match',OP if l.startswith('oper') else PR,'2026-09-01','The table lists levels, not job names. The group matched this job to the level.')
M={
'lab':('32.00',None,'ABS Employee earnings, median hourly, Labourers (whole group)',ABS,'2025-08-01','Middle of a whole occupation group across Australia, casual workers included.'),
'pro':('59.50',None,'ABS Employee earnings, median hourly, Professionals (whole group)',ABS,'2025-08-01','Middle of a whole occupation group across Australia, all years of experience. Not a figure for this one job.'),
'o2':q('operational stream level 2, first step','33.14'),'o3':q('operational stream level 3, first step','36.09'),
'o4':q('operational stream level 4, first step','39.58'),'o5':q('operational stream level 5, first step','44.42'),
'p2':q('professional stream level 2, first step','41.42'),
'ndis':('40.01','79.60','NDIA Disability Support Worker Cost Model 2026-27, level 2, weekday daytime',NDIS,'2026-07-01','Pay and billed price come from the same table.'),
'ndislike':('40.01',None,'NDIA Disability Support Worker Cost Model 2026-27, level 2. Our match: the same kind of hands-on care',NDIS,'2026-07-01','A figure for disability support, used here because the tasks are alike.'),
None:None}
S='sign_in_out';P='second_person';PH='finished_work_photo_no_people';W='work_order_closed';C='class_register';K='client_or_family_ok';L='licence_checked';MT='meter_or_sensor';O='output_count';PB='published_work';T='tool_log';R='roster_match'
BC='Working with children check (blue card)';ND='NDIS worker screening';FA='First aid certificate';WC='Construction induction card (white card)'
X=[
# Health
('clinic-cleaner','Clinic and health centre cleaner','Health','Keeps a health centre clean and safe.',['Clean rooms, toilets and waiting areas','Sort and move waste as shown','Restock soap and paper'],['Infection control training, paid'],'nmw','lab','entry',[S,P,O],'medium','Extra cleaning only. The usual cleaner or cleaning firm keeps every hour they have now.'),
('nursing-assistant','Nursing assistant','Health','Helps people wash, eat, move and settle, guided by a nurse.',['Help with washing, meals and moving','Tell the nurse about changes','Keep the bed area tidy'],['Certificate III in health support',FA,'Police check'],'na','o2','skilled',[S,P,R,L],'high','Counts only above the staff numbers the roster already requires.'),
('community-nurse','Registered nurse, home and aged care','Health','Gives nursing care to older people at home or in a care home.',['Check health and give treatment','Plan care with the person','Guide nursing assistants'],['Current nurse registration'],'rn','pro','professional',[S,P,R,L],'high','Extra visits only. No nurse post may be left empty to save money.'),
('health-educator','Community health educator','Health','Explains health information in plain words to groups.',['Run short group talks','Help people find a clinic','Pass questions to a health worker'],[BC,'Paid training from a health worker'],'nmw','o3','skilled',[S,P,C],'low','New sessions only. Existing health promotion staff agree the topics and keep their hours.'),
# Education
('classroom-helper','Classroom helper','Education','Helps a teacher and small groups of pupils.',['Help pupils with set tasks','Set up and pack away','Support pupils who need more time'],[BC],'nmw','o2','entry',[S,P,C],'medium','An extra pair of hands. Hours of present teacher aides may not fall.'),
('early-childhood-educator','Early childhood educator','Education','Cares for and teaches young children in a licensed centre.',['Lead play and learning','Keep children safe','Talk with families'],['Certificate III in early childhood',BC,FA],'nmw','o3','skilled',[S,P,R,L],'high','Counts above the legal number of staff for each child, never towards it.'),
('literacy-tutor','Reading and adult learning tutor','Education','Helps children or adults read, write and use numbers.',['Teach one person or a small group','Prepare lessons','Note what was covered, not marks'],[BC,'Paid tutor training'],'nmw','o3','skilled',[S,P,C],'low','New places only, checked with the school or college that teaches there now.'),
('school-teacher','Registered teacher','Education','Plans and teaches classes and answers for them.',['Teach extra classes','Plan and mark','Guide helpers and tutors'],['Current teacher registration'],'nmw','pro','professional',[S,P,C,L],'high','Extra classes only. No teaching post may be cut, frozen or left empty.'),
('trade-mentor','Trade skills mentor','Education','Teaches a trade by working beside a learner.',['Show the job safely','Watch and correct','Sign off what the learner can do'],['The trade certificate being taught',BC+' if learners are under 18'],'nmw','o4','licensed',[S,P,T,L],'medium','Learners are extra to the crew. A mentor may not sign for unpaid production work.'),
# Safety
('event-first-aider','Event first aider','Safety','Gives first aid at public events until an ambulance comes.',['Set up a first aid point','Give first aid','Call an ambulance early'],[FA],'nmw','o2','skilled',[S,P,R,L],'medium','For events with no paid first aid today. It does not replace an ambulance crew.'),
('evacuation-centre-worker','Evacuation centre worker','Safety','Gets a safe place ready and looks after people in an emergency.',['Set out beds and food','Welcome people and answer questions','Do paid practice drills'],[FA,'Paid emergency induction'],'nmw','o2','entry',[S,P,R],'medium','Extra help beside paid emergency staff, who stay in charge.'),
('smoke-alarm-checker','Home fire safety checker','Safety','Tests smoke alarms and shows people a way out in a fire.',['Test alarms people ask to have tested','Change batteries','Report faults to an electrician'],['Paid fire safety training','Police check'],'nmw','o2','skilled',[S,K,O],'medium','Testing and battery changes only. Wiring stays with a licensed electrician.'),
('safety-crew-leader','Emergency volunteer coordinator','Safety','Trains and rosters local emergency helpers.',['Keep the call-out list','Run drills','Check equipment'],[FA,'Emergency management training'],'nmw','o4','skilled',[S,P,R,T],'medium','A new post, or extra hours for a present coordinator. Not a cut to emergency service staff.'),
# Utilities
('road-path-worker','Road and footpath worker','Utilities and infrastructure','Fixes paths, signs and small road faults.',['Fill and level','Fix signs and fences','Set up a safe work area'],[WC,'Traffic control ticket where needed'],'nmw','lab','entry',[S,P,PH,W],'high','Repairs from the waiting list that have no money set aside. Contracted repairs stay with the contractor.'),
('building-maintenance','Building maintenance worker','Utilities and infrastructure','Does small repairs to public buildings and housing.',['Fix doors, locks and shelves','Paint and patch','Report trade faults'],[WC],'nmw','o3','skilled',[S,W,PH,K],'medium','Overdue small jobs only. The council or housing body shows the job had no budget this year.'),
('electrician','Licensed electrician','Utilities and infrastructure','Does safe electrical work in public buildings and homes.',['Fix faults','Fit lights, fans and alarms','Test and certify the work'],['Queensland electrical licence'],'nmw','o4','licensed',[W,P,L,T],'high','Jobs no paying customer or insurer covers. Local firms see the job list first.'),
('solar-installer-helper','Solar and insulation installer, trainee','Utilities and infrastructure','Helps a licensed installer save energy in homes.',['Carry and fix frames','Fit insulation and seals','Work under a licensed person'],[WC,'Working at heights ticket'],'nmw','o2','skilled',[S,P,PH,MT],'high','Trainee places on top of the paid crew. Homes that could not pay for the work.'),
('water-crew','Water system operator','Utilities and infrastructure','Keeps drinking water and drains working.',['Read meters and take samples','Clear blocks','Report leaks'],['Water operations certificate'],'nmw','o4','licensed',[S,P,MT,W],'high','Extra leak and drain checks. The number of paid operators may not fall.'),
('civil-engineer','Civil engineer','Utilities and infrastructure','Designs and checks roads, drains and bridges.',['Inspect and measure','Draw up safe repairs','Sign for the design'],['Queensland engineer registration'],'nmw','pro','professional',[W,P,L,PB],'high','Extra checks no one has funded. Not design work already out to tender.'),
# Environment
('tree-planter','Tree planting and land care worker','Environment','Plants native trees and looks after land.',['Clear weeds','Plant and water','Count what is still alive later'],['Paid tool and chemical safety training'],'nmw','lab','entry',[S,P,O,PH],'medium','New planting sites. Present land care contracts carry on.'),
('recycling-sorter','Recycling and reuse worker','Environment','Sorts waste so more of it is used again.',['Sort items by type','Set aside goods to repair','Keep the area safe'],['Paid safety induction'],'nmw','lab','entry',[S,P,O],'medium','New sorting that is not done now. No shift is taken from a waste firm.'),
('creek-monitor','Creek and air quality monitor','Environment','Takes readings so people know if water and air are healthy.',['Take samples the same way each time','Read sensors','Send results in'],['Paid sampling training'],'nmw','o3','skilled',[S,P,MT,O],'low','New sites or more frequent checks. Legal testing stays with the present laboratory.'),
('bushland-team-leader','Land care team leader','Environment','Leads a small team restoring land.',['Plan the day with the landholder','Show safe work','Check the finished area'],[FA,'Chemical use licence where needed'],'nmw','o4','skilled',[S,P,PH,T],'medium','One leader for each new team. Present rangers keep their posts.'),
# Municipal
('front-desk-helper','Public counter helper','Municipal','Helps people fill in forms and find the right desk.',['Greet and direct people','Explain forms','Book appointments'],['Privacy training, paid','Police check'],'nmw','o2','entry',[S,P,R],'medium','A helper beside counter staff. The counter may not close or lose paid hours.'),
('records-clerk','Records clerk','Municipal','Sorts, scans and corrects public records.',['Scan and name files','Fix mistakes found','Keep private papers locked'],['Privacy training, paid','Police check'],'nmw','o3','skilled',[S,P,O],'medium','Old backlogs only. Daily records work stays with present clerks.'),
('playground-inspector','Playground and public space inspector','Municipal','Checks parks and buildings for hazards.',['Use a set checklist','Close off danger','Report repairs'],['Playground inspection certificate'],'nmw','o4','licensed',[S,P,W,L],'high','Extra checks between those already paid for.'),
('town-planner','Town planner','Municipal','Works out how land and streets can be used well.',['Study a site','Write options in plain words','Hear what residents say'],['Planning degree'],'nmw','pro','professional',[P,W,PB],'medium','Community plans with no budget. No decisions on private building approvals.'),
# Social care
('disability-support-worker','Disability support worker','Social care','Helps a person with disability live the way they choose.',['Help with washing, meals and travel','Go along to activities','Follow the person\'s own plan'],[ND,FA],'s24','ndis','skilled',[S,K,P],'high','Hours outside a funded plan. Funded support stays with the provider the person chose.'),
('elder-home-helper','Home helper for older people','Social care','Helps an older person stay safe and in company at home.',['Help with meals and housework','Go to the shops together','Tell the coordinator about worries'],['Police check',FA],'nmw','ndislike','skilled',[S,K,P],'high','People waiting for paid home care. The help ends or changes when their funded care starts, and not before.'),
('family-carer','Approved family carer','Social care','Cares at home for a relative who needs it, after an independent assessor agrees that the care is needed.',['Give the care in the agreed plan','Keep a short daily note of hours, not of private matters','Meet the care coordinator'],['Care need confirmed by an authorised assessor','The qualification that the care plan asks for','Police check'],'s24','ndislike','skilled',[P,K,L],'high','Hours in the care plan that no paid service gives now. Funded services are used first.'),
('respite-carer','Respite carer','Social care','Takes over for a while so a family carer can rest.',['Learn the person\'s routine','Give care for a few hours','Hand back with a short note'],[ND+' or police check',FA],'s24','ndislike','skilled',[S,K,P],'high','Breaks no other scheme pays for. Funded respite is used first.'),
('youth-worker','Youth worker','Social care','Runs safe activities and listens to young people.',['Run sessions','Listen and link to help','Keep to child safety rules'],[BC,FA,'Youth work certificate'],'s24',None,'skilled',[S,P,R],'high','New sessions. Two adults are always there. Present youth workers keep their hours.'),
('care-coordinator','Care coordinator','Social care','Helps a person find and join up the help they ask for.',['Ask what the person wants','Call services with their consent','Follow up until it is sorted'],['Community services diploma','Police check'],'s32',None,'skilled',[S,P,R],'high','People on a waiting list. No present case load is moved across.'),
('social-worker','Social worker','Social care','Works with people through hard times and plans support.',['Listen and assess needs','Plan with the person','Speak up for them'],['Social work degree'],'s44','pro','professional',[S,P,R,L],'high','Extra hours only. No social work post is cut or left empty.'),
# Culture
('community-artist','Community artist','Culture','Makes art with or for the town, to an agreed brief.',['Agree the brief and hours','Run workshops','Finish and show the work'],[BC+' for work with children'],'nmw','o4','skilled',[P,PB,PH,C],'low','New public work. Not a paid commission offered again for credits.'),
('museum-guide','Museum and heritage guide','Culture','Shows visitors around and shares local stories.',['Lead tours','Care for the rooms','Record stories with permission'],['Paid cultural safety training'],'nmw','o2','entry',[S,P,R],'low','More tours or opening hours. Paid guides keep their shifts.'),
('stage-sound-technician','Stage and sound technician','Culture','Sets up sound and light for public events.',['Set up and test','Run the show','Pack down safely'],['Test and tag certificate where needed'],'nmw','o3','skilled',[S,P,T,W],'medium','Free public events with no crew budget. Ticketed shows hire crew in the normal way.'),
('local-archivist','Local story and archive keeper','Culture','Collects, describes and shares public history.',['Record and write up stories','Label photos and papers','Publish with consent'],['Copyright and consent training, paid'],'nmw','o3','skilled',[P,PB,O],'low','Collections nobody is paid to sort now.'),
# Research & technical
('community-tech-helper','Community tech helper','Research and technical','Helps people use phones, tablets and online services.',['Show, not take over','Fix simple faults','Teach safe use'],['Privacy training, paid','Police check'],'nmw','o3','skilled',[S,P,K],'medium','Free help for people who would not buy it. Repair shops are told of, not undercut.'),
('data-collector','Survey and data collector','Research and technical','Gathers facts the town needs, with consent.',['Ask set questions','Enter answers with no names','Check for mistakes'],['Consent and privacy training, paid'],'nmw','o2','entry',[S,P,O],'medium','Questions not already in a paid survey.'),
('data-analyst','Data analyst','Research and technical','Turns numbers into plain findings.',['Clean the data','Work out totals and trends','Publish the method'],['Degree or shown skill'],'nmw','p2','professional',[P,PB,W],'medium','Public questions with no research budget.'),
('accessibility-tester','Accessibility tester','Research and technical','Checks that public places and websites work for disabled people.',['Try set tasks','Write what got in the way','Test again after the fix'],['Lived experience or training'],'nmw','o4','skilled',[P,PB,O],'low','Extra testing. The body tested still pays for its own legal duties.'),
('environment-scientist','Environmental scientist','Research and technical','Plans studies and checks what the results mean.',['Design the sampling','Check results','Write the report'],['Science degree'],'nmw','pro','professional',[P,PB,L],'medium','Studies nobody has funded. Not reports a company must pay for by law.'),
# Agriculture & food
('community-farm-worker','Community farm worker','Agriculture and food','Grows food on public or shared land.',['Prepare beds and plant','Water and weed','Pick and pack'],['Paid tool and heat safety training'],'nmw','lab','entry',[S,P,O],'medium','Public or shared land only. Private farms hire in the normal way.'),
('kitchen-hand','Community kitchen hand','Agriculture and food','Prepares and serves meals and keeps the kitchen clean.',['Wash and cut food','Serve','Clean up'],['Food safety training, paid'],'nmw','lab','entry',[S,P,O],'medium','Free or low cost meals. Not a private cafe or a paid catering contract.'),
('community-cook','Community cook','Agriculture and food','Plans and cooks healthy meals for many people.',['Plan menus and allergies','Cook','Lead the kitchen team'],['Commercial cookery certificate','Food safety supervisor certificate'],'nmw','o4','skilled',[S,P,O,L],'medium','Extra meals. Paid cooks in schools, homes and hospitals keep their hours.'),
('food-packer-driver','Food rescue packer','Agriculture and food','Collects, checks and packs spare food.',['Check dates and cold storage','Sort and pack','Load the van'],['Food safety training, paid'],'nmw','lab','entry',[S,P,O,MT],'medium','Food that would be thrown away. No shop work or shelf filling.'),
# Transport
('community-driver','Community transport driver','Transport','Drives people who have no other way to travel.',['Check the vehicle','Help people in and out','Keep to the booked route'],['Driver licence','Queensland driver authorisation',FA],'nmw','o3','licensed',[S,K,L,MT],'high','Trips with no bus and no affordable taxi. Trips a taxi or bus already serves are not offered.'),
('bus-driver','Bus driver','Transport','Drives a public bus on a set route.',['Check the bus','Drive safely to time','Help passengers'],['Heavy vehicle licence','Queensland driver authorisation'],'nmw','o4','licensed',[S,P,R,L,MT],'high','New routes or later buses. No present shift may be swapped to credits.'),
('delivery-driver','Meals and goods delivery driver','Transport','Takes meals, medicine and library books to people.',['Load in order','Deliver and say hello','Report a worry'],['Driver licence','Police check'],'nmw','o2','entry',[S,K,O],'medium','Free deliveries for people who cannot get out. Not work for a shop or delivery company.'),
('transport-coordinator','Transport coordinator','Transport','Matches trips, drivers and vehicles.',['Take bookings','Plan routes','Handle delays'],['Privacy training, paid'],'nmw','o4','skilled',[S,P,R,W],'medium','A post for the new trips only.'),
# Justice
('court-support-helper','Court and tribunal support helper','Justice','Sits with people and explains where to go and what happens next.',['Meet people at the door','Explain the day in plain words','Never give legal advice'],['Police check','Paid training'],'nmw','o2','entry',[S,P,R],'medium','Extra support. Court staff keep their duties and hours.'),
('community-mediator','Community mediator','Justice','Helps neighbours settle a dispute both want to settle.',['Hear each side','Help them write an agreement','Stop if anyone is unsafe'],['Mediator accreditation'],'nmw','p2','licensed',[S,P,L],'high','Disputes no paid service takes on. Both sides choose to come.'),
('restorative-facilitator','Restorative justice facilitator','Justice','Brings together people harmed and people who caused harm, by choice.',['Prepare each person alone','Run the meeting','Check the agreement later'],['Mediator or facilitator training',BC],'s44','p2','professional',[S,P,L],'high','Extra cases above the present service. Present facilitators keep their work.'),
('legal-clerk','Legal help clerk','Justice','Prepares papers for a lawyer at a free legal clinic.',['Sort documents','Take notes','Book meetings'],['Confidentiality training, paid','Police check'],'nmw','o3','skilled',[S,P,O],'high','More clinic hours. No paid clerk or paralegal loses hours.'),
('community-lawyer','Community lawyer','Justice','Gives free legal advice to people who cannot pay.',['Meet and advise','Write letters','Send people on where needed'],['Queensland practising certificate','Insurance'],'nmw','pro','professional',[S,P,L],'high','People turned away by free services today. Legal aid posts stay in place.'),
]
LGR={'entry':('27.11','level 1'),'skilled':('27.97','level 2'),'licensed':('29.45','level 4, trade entry'),'professional':('34.46','level 7, graduate entry')}
roles=[]
for (i,n,d,pl,do,ne,f,m,lv,pf,ri,ck) in X:
    a=F[f]; mk=M[m]; fl=D(a[0]); pay=D(mk[0]) if mk else None
    base=max(fl,pay) if mk else fl
    add=c(base*SHARE); rate=up(base+add)
    which='market pay' if (mk and pay>fl) else ('legal floor and market pay, which are equal' if mk and pay==fl else 'legal floor')
    w=f'{which[0].upper()+which[1:]} {base} + 3.9% profit share returned {add} = {base+add}, rounded up to the next 0.05 = {rate:.2f}'
    r=dict(id=i,name=n,domain=d,plain=pl,does=do,needs=ne,unit='hour',
      legal_floor=dict(amount=float(fl),source_name=a[1],source_url=a[2],date=a[3],basis='adult, permanent, per ordinary hour, before casual loading',note=a[5]),
      floor_is_general=a[4],
      market=None if not mk else dict(pay=float(pay),billed=float(mk[1]) if mk[1] else None,source_name=mk[2],source_url=mk[3],date=mk[4],note=mk[5]),
      base=float(base),profit_share_returned=float(add),rate=float(rate),working=w,
      casual_rate=float(up(rate*D('1.25'))),level=lv,proofs=pf,risk=ri,replaces_paid_job_check=ck,
      status='practice only: exact award not checked' if a[4] else 'practice only: award level needs an expert check')
    roles.append(r)
out=dict(as_of='2026-12-29',country='AU',currency='AUD',version='0.1',status='Practice figures from a simulated working group. Not an offer of pay and not legal advice.',
 method='Take the higher of the legal floor and the market pay. Add 3.9% of it, which is the profit share in one official cost model. Round up to the next 0.05. One rate for the whole country. Running costs are shown apart and are not the worker\'s pay. Rates are for an adult, permanent, ordinary weekday hour. Casual adds 25%.',
 rounding='up to the next 0.05',profit_share=dict(value=0.039,working='1.56 profit / 40.01 pay = 0.039 in the NDIA cost model',source_url=NDIS,kind='chosen by the group: one care sector used for every job until each has its own cost model'),
 loadings=dict(note='Shares of the ordinary rate, added together, not multiplied. If the job\'s own award gives more, the award wins.',casual=.25,evening=.125,night=.15,saturday=.5,sunday=1.0,public_holiday=1.5,
   casual_source_url=FWO,time_source_name='NDIA cost model 2026-27, table 2, disability support',time_source_url=NDIS,kind='Casual 25% is from public sources. The time loadings are a disability support table that the group uses for every job as a practice default.'),
 price_split_example=dict(role='disability-support-worker',billed=79.60,pay=40.01,leave_super_allowances=15.00,running_costs=23.02,profit=1.56,rounding=0.01,date='2026-07-01',source_url=NDIS),
 cross_check=dict(source_name='Local Government Industry Award 2020 (MA000112), hourly minimums from 1 July 2026',source_url=LGA,by_level={k:dict(amount=float(v[0]),award_level=v[1]) for k,v in LGR.items()},note='A second look only, not a legal floor. We think Queensland councils are under state awards, which we did not open.'),
 not_set=[dict(name=n,why=w) for n,w in [('Doctor','No usable pay figure opened. The group median for professionals would be too low.'),('Paramedic and firefighter','The Queensland ambulance table we opened has no job names. The fire table was not opened.'),('Police officer','Powers over other people must not hang on a trial currency.'),('Judge and magistrate','Courts must be independent of whoever sets pay. Needs a constitutional lawyer.')]],
 roles=roles)
dom=['Health','Education','Safety','Utilities and infrastructure','Environment','Municipal','Social care','Culture','Research and technical','Agriculture and food','Transport','Justice']
ok={S,P,PH,W,C,K,L,MT,O,PB,T,R}
if __name__=='__main__':
    json.dump(out,open(B+'data/roles.json','w'),indent=1,ensure_ascii=False)
    j=json.load(open(B+'data/roles.json')); rs=j['roles']
    assert len(rs)>=40 and len({r['id'] for r in rs})==len(rs) and {r['domain'] for r in rs}==set(dom)
    for r in rs:
        b=max(r['legal_floor']['amount'],(r['market'] or {'pay':0})['pay'])
        x=D(str(b)); t=x+c(x*SHARE)
        assert r['rate']==float(up(t)) and r['rate']>=r['legal_floor']['amount'],r['id']
        assert f"= {t}," in r['working'] and r['working'].endswith(f"{r['rate']:.2f}")
        assert r['rate']>=float(LGR[r['level']][0]) and r['casual_rate']>=33.05
        assert set(r['proofs'])<=ok and len(r['proofs'])>=2 and '\u2014' not in json.dumps(r,ensure_ascii=False)
        assert set(r['proofs'])&{P,K} ,r['id']
    s=j['price_split_example']; assert abs(s['pay']+s['leave_super_allowances']+s['running_costs']+s['profit']+s['rounding']-s['billed'])<.02,s
    print(len(rs),'roles ok',sum(r['floor_is_general'] for r in rs),'general')
    for v in sorted({r['rate'] for r in rs}): print(v,[r['id'] for r in rs if r['rate']==v])
    import statistics as st; print('median',st.median(r['rate'] for r in rs),'mean',round(st.mean(r['rate'] for r in rs),2))
    print({x:sum(r['domain']==x for r in rs) for x in dom},{x:sum(r['level']==x for r in rs) for x in LGR})
