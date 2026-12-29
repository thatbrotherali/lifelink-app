"""Broad figures for the common credits pool. Public figures in, sums out. Run: python3 funding.py"""
import json, pathlib
OUT = pathlib.Path(__file__).resolve().parents[1] / 'funding.json'
AUS, QLD, TOWN = 27_990_000, 5_712_124, 30_000
src = {
 'pop_au': ['ABS, population at 30 June 2026', 'https://www.abs.gov.au/media-centre/media-releases/australias-population-14-279-million-june', '2026-12-17'],
 'pop_qld': ['Queensland Government Statistician, population at 31 December 2025', 'https://www.qgso.qld.gov.au/issues/3091/population-growth-qld-202512.pdf', '2026-06-18'],
 'qld_budget': ['Queensland Budget 2026-27, Budget Paper 2, tables 3.4 and 8.1', 'https://budget.qld.gov.au/files/2026-27-budget-bp2-budget-strategy-outlook.pdf', '2026-06-23'],
 'states': ['Centre for Independent Studies, Riches from Royalties, average for 2024-25 to 2027-28', 'https://www.cis.org.au/wp-content/uploads/2025/05/PP61-Royalties.pdf', '2025-05-01'],
 'myefo': ['Australian Government, Mid-Year Outlook 2026-27, table 3.12', 'https://budget.gov.au/content/myefo/download/myefo-2026-27.pdf', '2026-12-11'],
 'ato': ['ATO, Taxation statistics 2023-24, individuals, table 6', 'https://www.ato.gov.au/about-ato/research-and-statistics/in-detail/taxation-statistics/taxation-statistics-2023-24/statistics-in-taxation-statistics-2023-24/individuals-statistics-for-taxation-statistics-2023-24', '2026-06-17'],
 'ato2': ['ATO, Taxation statistics 2022-23, individuals, net tax by bracket', 'https://www.ato.gov.au/about-ato/research-and-statistics/in-detail/taxation-statistics/taxation-statistics-previous-editions/taxation-statistics-2022-23/statistics/individuals-statistics', '2025-06-01'],
 'power': ['Australian Energy Regulator, Default Market Offer 2026-27, South East Queensland', 'https://www.aer.gov.au/system/files/2026-05/Information%20Kit%20-%20Default%20Market%20Offer%20-%202026-27_0.pdf', '2026-05-26'],
 'sds_health': ['Queensland Budget 2026-27, Service Delivery Statement, Queensland Health: 121,477 full-time jobs', 'https://budget.qld.gov.au/files/2026-27-budget-sds-queensland-health.pdf', '2026-06-23'],
 'sds_education': ['Queensland Budget 2026-27, Service Delivery Statement, Department of Education: 79,944 full-time jobs', 'https://budget.qld.gov.au/files/2026-27-budget-sds-department-of-education.pdf', '2026-06-23'],
 'health_budget': ['Queensland Government, health budget 2026-27: 35.5 billion', 'https://statements.qld.gov.au/statements/105392', '2026-06-23'],
 'pc': ['Productivity Commission, Advances in measuring healthcare productivity', 'https://www.pc.gov.au/inquiries-and-research/measuring-healthcare-productivity', '2024-04-23'],
 'mitchell': ['Mitchell Institute, Counting the costs of lost opportunity in Australian education', 'https://www.vu.edu.au/sites/default/files/counting-the-costs-of-lost-opportunity-in-Aus-education-mitchell-institute.pdf', '2017-06-15'],
 'ndia': ['NDIA, Disability Support Worker Cost Model 2026-27, level 2, weekday daytime', 'https://ndis.gov.au/media/8725/download', '2026-07-01'],
 'births': ['Queensland Government Statistician, births 2024-25: 58,849', 'https://www.qgso.qld.gov.au/issues/3071/population-growth-highlights-trends-qld-2026-edn.pdf', '2026-01-01'],
}
M = 1_000_000
qld = [
 dict(id='coal', name='Coal royalties', year=6_948*M, source='qld_budget'),
 dict(id='gas', name='Gas and oil royalties', year=1_863*M, source='qld_budget'),
 dict(id='minerals', name='Royalties on other minerals', year=676*M, source='qld_budget'),
 dict(id='land', name='Rent for public land', year=206*M, source='qld_budget'),
 dict(id='owned', name='Dividends and tax payments from businesses the state owns, such as power, ports and water', year=1_085*M, source='qld_budget'),
]
nat = [
 dict(id='prrt', name='National tax on offshore oil and gas profits', year=2_360*M, source='myefo'),
 dict(id='natdiv', name='Dividends and distributions to the national government', year=8_028*M, source='myefo'),
]
for x in qld: x['town'] = round(x['year'] * TOWN / QLD); x['per_person'] = round(x['year'] / QLD, 2); x['scope'] = 'Queensland'
for x in nat: x['town'] = round(x['year'] * TOWN / AUS); x['per_person'] = round(x['year'] / AUS, 2); x['scope'] = 'Australia'
rows = qld + nat
town = sum(x['town'] for x in rows)
split = dict(work=round(town*.6), upkeep=round(town*.2)); split['share'] = town - split['work'] - split['upkeep']
# The whole price of an hour (author-8). The one official price that can be opened in full: NDIA cost model 2026-27, level 2, weekday.
BILL = dict(billed=79.60, pay=40.01, later=15.00, support=23.02, profit=1.56, rounding=0.01, now=41.58)
NOW = 37.50                                       # the middle permanent rate of the practice list; it already holds the profit share
def bill(now):                                    # the same parts for another rate. An example, not a price that anyone has set.
    b = round(now * BILL['billed'] / BILL['now'], 2); l = round(now * BILL['later'] / BILL['now'], 2)
    return dict(now=now, later=l, support=round(b - now - l, 2), billed=b)
HOUR = bill(NOW); RATE = HOUR['billed']; OWN = round(HOUR['now'] + HOUR['later'], 2); CARE = bill(41.60)['billed']
HOMES = 12_000
share = split['share'] / TOWN
LEFT, GIVERS, GIFT = 0.053, 4_625_076 / 16_584_287, 0.10
left = split['share'] * LEFT; given = (split['share'] - left) * GIVERS * GIFT
use = [
 dict(id='power', name='Electricity', home=1_988, source='power', kind='public'),
 dict(id='water', name='Water and sewerage', home=1_160, source=None, kind='group'),
 dict(id='rates', name='Council rates', home=1_900, source=None, kind='group'),
]
for x in use: x['town'] = x['home'] * HOMES
outlet = sum(x['town'] for x in use)
# Hospitals and schools: two separate things. (1) Staff hours create credits for the staff. (2) What the service does for the town
# over the years creates credits for the town. Only what somebody has measured is counted, and the hours are not in (2).
YEAR_HOURS = 38 * 46
# Supervisors and office staff are in these job numbers, so each job gets the worker's own part (now and later). Adding the
# supporting part as well would count those people twice. Insurance and buildings are therefore left out.
staff = []
for i, n, jobs, s in (('hospital', 'Hospital and ambulance staff', 121_477, 'sds_health'), ('school', 'School and education staff', 79_944, 'sds_education')):
    staff.append(dict(id=i, name=n, year=round(jobs * YEAR_HOURS * OWN), jobs=jobs, town_jobs=round(jobs*TOWN/QLD), town=round(jobs*TOWN/QLD*YEAR_HOURS*OWN), source=s))
health_q = 35_500*M * 0.03 / 3
born = 58_849; finish = born * 7/8; school_q = finish * 8_400
benefit = [
 dict(id='hospital', name='Better health, over time', year=round(health_q), town=round(health_q*TOWN/QLD), source='pc',
      how='Quality-adjusted results grew about 3% a year, measured for about a third of health spending. So 1% of the health budget is counted, and nothing for the part that nobody has measured.'),
 dict(id='school', name='Finishing school, over time', year=round(school_q), town=round(school_q*TOWN/QLD), source='mitchell', town_finish=round(finish*TOWN/QLD), each=8_400,
      how='Someone who finishes school costs the public about 8,400 dollars a year less than someone who does not (2014 prices): more tax, less spent on health, courts and support. Their own higher pay is not counted, because they already receive it.'),
]
r = dict(version='0.1', as_of='2026-12-29', currency='AUD', status='Practice. Real public figures, shared out as an example. Nobody has agreed to this use of them.',
 population=dict(australia=AUS, queensland=QLD, town=TOWN), sources={k: dict(name=a, url=b, date=c) for k, (a, b, c) in src.items()},
 income=rows, town_total=town,
 staff=staff, staff_town=sum(x['town'] for x in staff), benefit=benefit, benefit_town=sum(x['town'] for x in benefit),
 totals=dict(queensland=sum(x['year'] for x in qld), queensland_per_person=round(sum(x['year'] for x in qld)/QLD, 2), national_extra=sum(x['year'] for x in nat), national_extra_per_person=round(sum(x['year'] for x in nat)/AUS, 2),
   australia=round(18_400*M + sum(x['year'] for x in nat)), australia_per_person=round((18_400*M + sum(x['year'] for x in nat))/AUS, 2), states_royalties=18_400*M),
 split=split, work_hours=round(split['work']/RATE), rate=RATE, own_rate=OWN, care_rate=CARE, hour=HOUR, bill=BILL, full_time_jobs=round(split['work']/RATE/(38*46)), share_per_person=round(share, 2),
 leaving=dict(left_rate=LEFT, left_why='5.3% of people who lodged a tax return had a taxable income of 180,001 or more in 2022-23. The example supposes that all of them leave their share. Nobody has asked them.', left=round(left),
   giver_rate=round(GIVERS, 7), giver_why='4,625,076 of 16,584,287 people claimed a gift to charity in 2023-24.', gift_share=GIFT, gift_why='Chosen by us: each gives a tenth of the share.', given=round(given), extra_care_hours=round((left+given)/CARE)),
 homes=HOMES, homes_why='Chosen by us: 2.5 people to a home.', use=use, use_total=outlet, gap=town-outlet, gap_all=town+sum(x['town'] for x in staff)+sum(x['town'] for x in benefit)-outlet)
OUT.write_text(json.dumps(r, indent=1))
print(json.dumps({k: r[k] for k in ('totals','town_total','split','work_hours','full_time_jobs','share_per_person','use_total','gap')}, indent=1)); print(r['leaving']['left'], r['leaving']['given'], r['leaving']['extra_care_hours']); print([(x['id'], x['town']) for x in rows])
