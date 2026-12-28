"""Budget for the Wattlemere practice pilot (paper B8). Standard library only.
Run: python3 pilot_budget.py          prints the three budgets
     python3 pilot_budget.py --write  also puts them into pilot.json
Every number here is an assumption chosen by the simulated group unless it says otherwise. Change it and run again."""
import json, os, sys

RATE = 46.90         # council-2: the middle casual rate of the 55 jobs in roles.json. Legal casual minimum is 33.05 (Fair Work, 1 July 2026)
LEGAL_CASUAL = 33.05
SUPER = 0.12         # planning figure for superannuation. Not opened at source: accountant to confirm
WORK_INJURY = 0.03   # planning figure for work injury insurance: insurer to quote
CONTINGENCY = 0.10   # on everything except pay
CHECKS_A_MONTH, CHECK_HOURS = 200, 0.5   # council-4 and paper A2, in months with work
OFFLINE_LOSS_FUND = 10000                # council-4 and paper P7
KEY_SEATS, KEY_NIGHTS, KEY_HOURS = 3, 304, 0.5   # paper S3: three paid seats, each night of the 10 earning months
ON_CALL_PEOPLE, ON_CALL_NIGHTS, ON_CALL_FEE = 2, 365, 60   # paper S5: two people on call. The fee is the group's guess
CALL_OUT_HOURS, CALL_OUT_RATE = 40, 100          # group's guess
# Lines added after the independent review. Every one is the group's guess until somebody gives a price.
TRUSTEE_MONTHS, TRUSTEE_FEE, TRUSTEE_SMALL = 19, 2500, 5000      # 1 month before, 12 live, 6 for claims. No firm was asked
COUNCIL = dict(full=(12, 5, 12), small=(4, 2, 3))                # paper A6: members, hours a month, months. Small: four residents
NOTE_HOURS, COUNCIL_TRAVEL = 5 * 12, 30 * 12 * 12                # note-taker; $30 a member a meeting
DISPUTED_SHARE, DISPUTE_HOURS = 0.02, 2                          # council-9: 1 shift in 50, two people for an hour each. Pure guess
OTHER_CASES, APPEALS = 20 * 5, 10 * 3 * 5                        # paper A5: 20 other cases of 5 hours; 10 appeals, 3 people, 5 hours
TRIO_CHECKS = 50 * 10                                            # paper V1: 50 a month for 10 months, 30 minutes each
TESTERS, TEST_HOURS = 12, 8                                      # paper E7: twelve testers, 8 hours a round
SECURITY_DAY, SECURITY_DAYS = 1800, 10                           # papers S2, S7: price of a tester's day and number of days
HOST_MONTH, DRILL_RATE = 600, 100                                # paper S6: a second hosting supplier and restore drills
SMALL_NIGHTS = 91                                                # three months
# stage: (people, months, hours a person a month)
STAGES = {"full": [(20, 2, 30), (100, 2, 30), (250, 6, 30)],
          "small": [(20, 3, 10)],
          "practice": [(20, 3, 10)]}

def hours(v): return sum(p * m * h for p, m, h in STAGES[v])

def build(v):
    h = hours(v); pay = h * RATE; rows = []
    full = v == "full"
    paid = v != "practice"
    shifts = h / 4
    confirm = shifts * 10 / 60 if paid else 0        # two people, 5 minutes each, shifts of 4 hours
    check = (sum(m for _, m, _ in STAGES[v]) * CHECKS_A_MONTH if full else shifts) * CHECK_HOURS if paid else 0
    keys = KEY_SEATS * (KEY_NIGHTS if full else SMALL_NIGHTS) * KEY_HOURS if paid else 0
    m, hm, mo = COUNCIL.get(v, (0, 0, 0))
    council = m * hm * mo + (NOTE_HOURS if full else 0)
    disputes = round(shifts * DISPUTED_SHARE) * DISPUTE_HOURS if paid else 0
    review = disputes + (OTHER_CASES + APPEALS if full else 0)
    trios = TRIO_CHECKS * CHECK_HOURS if full else 0  # in the small version every shift is checked anyway
    access = TESTERS * TEST_HOURS * (2 if full else 1) if paid else 0
    wages = pay + (confirm + check + keys + council + review + trios + access) * RATE    # everyone paid by the hour
    also = ", for everyone paid by the hour" if paid else ""
    add = lambda item, amount, why: rows.append({"item": item, "amount": round(amount), "why": why})
    if v == "practice":
        add("Pay", 0, f"{h} practice hours. Practice credits are worth nothing, so there is nothing to back")
        add("Insurance for volunteers and the public", 900, "Group's guess. Ask first whether the host group's cover already applies")
        add("Room for three evenings", 180, "3 at $60")
        add("Printing: guides, shift slips, paper cards", 230, "20 people, 5 shops")
        add("Phone data for people without it", 100, "5 people at $20")
        add("Shared meal for everyone, earners or not", 300, "The thank-you does not depend on credits")
    else:
        add("Pay, in dollars. The only money that can stand behind credits", pay, f"{h:,} hours at {RATE:.2f} an hour. Spent, not returned")
        add("Superannuation", wages * SUPER, "12% of pay, planning figure" + also)
        add("Work injury insurance", wages * WORK_INJURY, "3% of pay, planning figure" + also)
    if v == "small":
        add("Independent trustee", TRUSTEE_SMALL, "Group's guess. No firm was asked. Many have a lowest fee, so it may be more")
        add("Time for the two people who confirm each shift", confirm * RATE, f"{shifts:,.0f} shifts, 10 minutes a shift for the two together, is {confirm:,.0f} hours at {RATE:.2f}")
        add("Checkers' hours", check * RATE, f"All {shifts:,.0f} shifts, 30 minutes each, is {check:,.0f} hours at {RATE:.2f}")
        add("Key holders", keys * RATE, f"{KEY_SEATS} paid seats, 30 minutes a night for {SMALL_NIGHTS} nights, is {keys:,.1f} hours at {RATE:.2f}")
        add("Residents who watch over it", council * RATE, f"{m} people, {hm} hours a month, {mo} months, is {council} hours at {RATE:.2f}. Stands in for the council of twelve")
        add("Reviewers for disputed shifts", review * RATE, f"Guess: {disputes // 2} disputed shifts, two people for an hour each, is {review} hours at {RATE:.2f}")
        add("Access testers", access * RATE, f"{TESTERS} testers, {TEST_HOURS} hours each, is {access} hours at {RATE:.2f}")
        add("Security testers", SECURITY_DAY * SECURITY_DAYS, f"One outside test and a retest: {SECURITY_DAYS} days at ${SECURITY_DAY:,}. Group's guess")
        add("Two hosting suppliers and a restore drill", 2 * 5 * HOST_MONTH + 16 * DRILL_RATE, f"5 months at ${HOST_MONTH} each, plus 16 drill hours at ${DRILL_RATE}. Group's guess")
        add("Staff on call for security", ON_CALL_PEOPLE * SMALL_NIGHTS * ON_CALL_FEE, f"{ON_CALL_PEOPLE} people, {SMALL_NIGHTS} nights at ${ON_CALL_FEE} each. Group's guess")
        add("Lawyer and tax adviser", 8000, "Short written answers for one small design")
        add("Public liability insurance", 2000, "Group's guess")
        add("Work checks and safety gear", 3000, "20 people at $150")
        add("Bookkeeper", 2000, "50 hours at $40")
        add("Printing and cards", 500, "Guides, paper cards, posters")
        add("Closing-down money, kept apart", 1000, "Final payments and final report")
    if v == "full":
        add("Pilot manager", 140000 * 1.5, "18 months at $140,000 a year with on-costs")
        add("Bookkeeper", 100000 * 1.5, "18 months at $100,000 a year with on-costs")
        add("Three work coordinators", 300000, "3 people, 12 months at $100,000 with on-costs")
        add("Two helpers at the desk and on the phone", 180000, "2 people, 12 months at $90,000 with on-costs")
        add("Time for the two people who confirm each shift", confirm * RATE, f"{h // 4:,} shifts of 4 hours, 10 minutes a shift for the two together, is {confirm:,.0f} hours at {RATE:.2f}. Confirming is work too")
        add("Checkers' hours for random checks", check * RATE, f"{CHECKS_A_MONTH} checks a month for 10 months, 30 minutes each, is {check:,.0f} hours at {RATE:.2f}")
        add("Extra checks on new trios", trios * RATE, f"{TRIO_CHECKS} checks, 30 minutes each, is {trios:,.0f} hours at {RATE:.2f}")
        add("Reviewers and appeal panel", review * RATE, f"Guess: {disputes // 2} disputed shifts (1 in 50), two people for an hour each, is {disputes} hours; 20 other cases, {OTHER_CASES} hours; 10 appeals, {APPEALS} hours. {review} hours at {RATE:.2f}")
        add("Citizens' council", council * RATE + COUNCIL_TRAVEL, f"{m} members, {hm} hours a month, {mo} months, and a note-taker, is {council} hours at {RATE:.2f}, plus {COUNCIL_TRAVEL:,} for travel")
        add("Independent trustee", TRUSTEE_MONTHS * TRUSTEE_FEE, f"{TRUSTEE_MONTHS} months at ${TRUSTEE_FEE:,}, to the end of the claim time. Group's guess. No firm was asked")
        add("Access testers", access * RATE, f"{TESTERS} testers, two rounds of {TEST_HOURS} hours, is {access} hours at {RATE:.2f}")
        add("Security testers after a large change", SECURITY_DAY * SECURITY_DAYS, f"{SECURITY_DAYS} days at ${SECURITY_DAY:,}. The first test and retest are in the software line. Group's guess")
        add("Second hosting supplier and restore drills", 14 * HOST_MONTH + 32 * DRILL_RATE, f"14 months at ${HOST_MONTH}, plus 32 drill hours at ${DRILL_RATE}. Group's guess")
        add("Loss fund for payments made without internet", OFFLINE_LOSS_FUND, "Pays a shop that kept to the limits. Never the reserve")
        add("Key holders", keys * RATE, f"{KEY_SEATS} paid seats, 30 minutes a night for {KEY_NIGHTS} nights, is {keys:,.0f} hours at {RATE:.2f}. A deputy is paid instead when standing in")
        add("Staff on call for security", ON_CALL_PEOPLE * ON_CALL_NIGHTS * ON_CALL_FEE + CALL_OUT_HOURS * CALL_OUT_RATE, f"{ON_CALL_PEOPLE} people, {ON_CALL_NIGHTS} nights at ${ON_CALL_FEE} each, plus {CALL_OUT_HOURS} call-out hours at ${CALL_OUT_RATE}. On-costs included. Group's guess")
        add("Legal, tax and licence advice", 120000, "Letters, agreements, possible licence work")
        add("Software running costs and independent security test", 150000, "Hosting, support, one outside test and a retest")
        add("Independent evaluation", 150000, "Survey before, during and after, and a comparison town")
        add("Outside audit", 40000, "Four checks (months 2, 4, 7 and 10) and a final audit in month 12")
        add("Work checks and safety gear", 250 * 200, "250 people at $200")
        add("Training, translation and printing", 40000, "People, shops, public bodies")
        add("Public liability and theft insurance", 30000, "Group's guess, insurer to quote")
        add("Paper cards and loan phones", 15000, "50 loan phones at $250, plus cards")
        add("Room and running costs", 40000, "One shopfront, power, phone")
        add("Fund for our own mistakes", pay * 0.01, "1% of pay, so a wrong entry is fixed without taking from a worker")
        add("Closing-down money, kept apart", 60000, "Two months of desk staff, final audit, final report")
    rest = sum(r["amount"] for r in rows) - (0 if v == "practice" else pay)
    add("Unplanned costs", rest * CONTINGENCY, "10% of everything except pay")
    return {"hours": h, "pay": 0 if v == "practice" else pay, "rows": rows, "total": sum(r["amount"] for r in rows)}

VERSIONS = {"practice": "Practice only: 20 people, 3 months, credits worth nothing",
            "small": "Small and real: 20 people, 10 hours a month, 3 months, fully cash-backed",
            "full": "Wattlemere: up to 250 people, 30 hours a month, 10 earning months, fully cash-backed"}

def sums():
    """The sums used as examples in papers B1 to B8."""
    step = [p * m * h * RATE for p, m, h in STAGES["full"]]; pay = sum(step); first = step[0]
    month = 250 * 30 * RATE; to_now = step[0] + step[1] + month; made = to_now * 0.30; waiting = 250 * RATE
    return {"pay_steps": step, "pay_all": pay, "swapped_30_in_100": pay * 0.30, "less_promises": pay - 150000,
            "gate_G6": [first, first * SUPER, first * WORK_INJURY, 60000, first * (1 + SUPER + WORK_INJURY) + 60000],
            "month5": {"pay_to_now": to_now, "created": made, "held": made - 18000 - 140000, "waiting": waiting, "booked": month,
                       "pay_account": waiting + month, "created_month": month * 0.30, "per_earner": month * 0.30 / 250, "per_resident": month * 0.30 / 30000},
            "terri": [30 * RATE, 30 * RATE - 157, 30 * RATE - 157 - 480], "hours_for_200": 200 / RATE,
            "small_at_legal_floor": hours("small") * LEGAL_CASUAL, "at_50_an_hour": hours("full") * 50}

if __name__ == "__main__":
    out = {k: dict(name=n, **build(k)) for k, n in VERSIONS.items()}
    for k, b in out.items():
        print(f"\n{b['name']}")
        for r in b["rows"]: print(f"| {r['item']} | {r['amount']:,} | {r['why']} |")
        print(f"| **Total** | **{b['total']:,}** | {b['hours']:,} hours |")
    print("\nSums used in the papers"); print(json.dumps({k: (round(v, 2) if isinstance(v, float) else v) for k, v in sums().items()}, indent=1))
    if "--write" in sys.argv:
        f = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "pilot.json")
        d = json.load(open(f)); d["budget"] = out["full"]["rows"]
        d["budget_total"] = out["full"]["total"]
        d["budget_versions"] = [dict(id=k, name=b["name"], hours=b["hours"], pay=b["pay"], total=b["total"], rows=b["rows"]) for k, b in out.items()]
        json.dump(d, open(f, "w"), indent=1, ensure_ascii=False); open(f, "a").write("\n")
