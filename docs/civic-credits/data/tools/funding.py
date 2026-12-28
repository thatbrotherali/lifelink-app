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
RATE, HOMES = 46.90, 12_000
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
r = dict(version='0.1', as_of='2026-12-29', currency='AUD', status='Practice. Real public figures, shared out as an example. Nobody has agreed to this use of them.',
 population=dict(australia=AUS, queensland=QLD, town=TOWN), sources={k: dict(name=a, url=b, date=c) for k, (a, b, c) in src.items()},
 income=rows, town_total=town,
 totals=dict(queensland=sum(x['year'] for x in qld), queensland_per_person=round(sum(x['year'] for x in qld)/QLD, 2), national_extra=sum(x['year'] for x in nat), national_extra_per_person=round(sum(x['year'] for x in nat)/AUS, 2),
   australia=round(18_400*M + sum(x['year'] for x in nat)), australia_per_person=round((18_400*M + sum(x['year'] for x in nat))/AUS, 2), states_royalties=18_400*M),
 split=split, work_hours=round(split['work']/RATE), rate=RATE, full_time_jobs=round(split['work']/RATE/(38*46)), share_per_person=round(share, 2),
 leaving=dict(left_rate=LEFT, left_why='5.3% of people who lodged a tax return had a taxable income of 180,001 or more in 2022-23. The example supposes that all of them leave their share. Nobody has asked them.', left=round(left),
   giver_rate=round(GIVERS, 7), giver_why='4,625,076 of 16,584,287 people claimed a gift to charity in 2023-24.', gift_share=GIFT, gift_why='Chosen by us: each gives a tenth of the share.', given=round(given), extra_care_hours=round((left+given)/52.0)),
 homes=HOMES, homes_why='Chosen by us: 2.5 people to a home.', use=use, use_total=outlet, gap=town-outlet)
OUT.write_text(json.dumps(r, indent=1))
print(json.dumps({k: r[k] for k in ('totals','town_total','split','work_hours','full_time_jobs','share_per_person','use_total','gap')}, indent=1)); print(r['leaving']['left'], r['leaving']['given'], r['leaving']['extra_care_hours']); print([(x['id'], x['town']) for x in rows])
