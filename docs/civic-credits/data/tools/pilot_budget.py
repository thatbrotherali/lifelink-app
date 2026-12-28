"""Budget for the Riverbend practice pilot (paper B8). Standard library only.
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
# stage: (people, months, hours a person a month)
STAGES = {"full": [(20, 2, 30), (100, 2, 30), (250, 6, 30)],
          "small": [(20, 3, 10)],
          "practice": [(20, 3, 10)]}

def hours(v): return sum(p * m * h for p, m, h in STAGES[v])

def build(v):
    h = hours(v); pay = h * RATE; rows = []
    full = v == "full"
    confirm = h / 4 * 10 / 60 if full else 0         # two people, 5 minutes each, shifts of 4 hours
    check = sum(m for _, m, _ in STAGES[v]) * CHECKS_A_MONTH * CHECK_HOURS if full else 0
    keys = KEY_SEATS * KEY_NIGHTS * KEY_HOURS if full else 0
    wages = pay + (confirm + check + keys) * RATE    # everyone paid by the hour
    also = ", with confirmers, checkers and key holders included" if full else ""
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
        add("Lawyer and tax adviser", 8000, "Short written answers for one small design")
        add("Public liability insurance", 2000, "Group's guess")
        add("Work checks and safety gear", 3000, "20 people at $150")
        add("Bookkeeper", 2000, "50 hours at $40, everything else run by volunteers")
        add("Printing and cards", 500, "Guides, paper cards, posters")
        add("Closing-down money, kept apart", 1000, "Final payments and final report")
    if v == "full":
        add("Pilot manager", 140000 * 1.5, "18 months at $140,000 a year with on-costs")
        add("Bookkeeper", 100000 * 1.5, "18 months at $100,000 a year with on-costs")
        add("Three work coordinators", 300000, "3 people, 12 months at $100,000 with on-costs")
        add("Two helpers at the desk and on the phone", 180000, "2 people, 12 months at $90,000 with on-costs")
        add("Time for the two people who confirm each shift", confirm * RATE, f"{h // 4:,} shifts of 4 hours, 10 minutes each, is {confirm:,.0f} hours at {RATE:.2f}. Confirming is work too")
        add("Checkers' hours for random checks", check * RATE, f"{CHECKS_A_MONTH} checks a month for 10 months, 30 minutes each, is {check:,.0f} hours at {RATE:.2f}")
        add("Loss fund for payments made without internet", OFFLINE_LOSS_FUND, "Pays a shop that kept to the limits. Never the reserve")
        add("Key holders", keys * RATE, f"{KEY_SEATS} paid seats, 30 minutes a night for {KEY_NIGHTS} nights, is {keys:,.0f} hours at {RATE:.2f}. A deputy is paid instead when standing in")
        add("Staff on call for security", ON_CALL_PEOPLE * ON_CALL_NIGHTS * ON_CALL_FEE + CALL_OUT_HOURS * CALL_OUT_RATE, f"{ON_CALL_PEOPLE} people, {ON_CALL_NIGHTS} nights at ${ON_CALL_FEE} each, plus {CALL_OUT_HOURS} call-out hours at ${CALL_OUT_RATE}. On-costs included. Group's guess")
        add("Legal, tax and licence advice", 120000, "Letters, agreements, possible licence work")
        add("Software running costs and independent security test", 150000, "Hosting, support, one outside test and a retest")
        add("Independent evaluation", 150000, "Survey before, during and after, and a comparison town")
        add("Outside audit", 40000, "Four checks and a final audit")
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
            "full": "Riverbend: up to 250 people, 30 hours a month, 10 earning months, fully cash-backed"}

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
