"""Makes the treasury group's numbers. Python standard library only.

Run:  python3 docs/civic-credits/data/tools/treasury_model.py
Writes data/parameters.json and data/journal_examples.json, and prints the sums used in papers T1 to T6.
Practice figures. Nothing here has been trialled.
"""
import json
import pathlib

DATA = pathlib.Path(__file__).resolve().parents[1]
RATE = 46.90                 # council-2
CAP = 1000                   # council-1, every holder
HOURS = [150] * 8 + [600] * 10 + [1800] * 25 + [0] * 9          # per week, pilot paper B1
GROUPS = [(20, 0, 150), (80, 8, 450), (150, 18, 1200)]           # people, first week, hours a week together
SHOPS = [(15, 0), (25, 18)]                                      # shops, first week
DEPOSITS = {0: 1200, 4: 6000, 14: 45000}                         # week: hours paid for. First step on day 1, the others 4 weeks ahead
BILL_SHARE = 0.04
PROMISES = 150000            # council 100,000 + water service 50,000, as in pilot papers B5 and B8
LAST_EARNING_DAY, PAYOUT_DAY = 43 * 7, 43 * 7 + 45               # council-3
CREATED = round(sum(HOURS) * RATE)
HOLDERS = 250 + 40
assert sum(HOURS) == sum(DEPOSITS.values()) == 52200 and CREATED == 2448180
assert all(sum(h for _, s, h in GROUPS if w >= s) == HOURS[w] for w in range(43))


def run(spend, person_swap, shop_swap):
    """One year in days. Shares are of the balance held that day. Everyone in a group is treated as average."""
    people, shops = [0.0] * 3, [0.0] * 2
    reserve = held = created = cash_out = bills = over = peak = shop_over = 0.0
    weekly, lowest = {}, 99.0
    for day in range(1, PAYOUT_DAY + 1):
        week = (day - 1) // 7
        if day % 7 == 1 and week in DEPOSITS:
            reserve += DEPOSITS[week] * RATE
            held += DEPOSITS[week] * RATE
        booked = sum(HOURS[week:week + 4]) * RATE - (HOURS[week] * RATE * ((day - 1) % 7) / 7)
        assert reserve + 1e-6 >= sum(people) + sum(shops) + booked, day
        for i, (n, start, hours) in enumerate(GROUPS):
            pay = hours * RATE / 7 if start <= week < 43 else 0.0
            created += pay
            held -= pay
            bill = pay * BILL_SHARE
            bills += bill
            held += bill
            people[i] += pay - bill
            extra = max(0.0, people[i] - n * CAP)               # over the cap: cash the same night
            people[i] -= extra
            over += extra
            out = people[i] * person_swap
            people[i] -= out
            cash_out += out + extra
            reserve -= out + extra
        spent = [p * spend for p in people]
        people = [p - s for p, s in zip(people, spent)]
        open_shops = [(j, n) for j, (n, start) in enumerate(SHOPS) if week >= start]
        total = sum(n for _, n in open_shops)
        for j, n in open_shops:
            shops[j] += sum(spent) * n / total
            extra = max(0.0, shops[j] - n * CAP)                # over the cap: swapped the same day
            shops[j] -= extra
            shop_over += extra
            out = shops[j] * shop_swap
            shops[j] -= out
            cash_out += out + extra
            reserve -= out + extra
        if day == PAYOUT_DAY:
            left = sum(people) + sum(shops)
            cash_out += left
            reserve -= left
            people, shops = [0.0] * 3, [0.0] * 2
        now = sum(people) + sum(shops)
        peak = max(peak, now)
        assert abs(reserve - held - now) < 1e-5
        if now > 1:
            lowest = min(lowest, reserve / now)
        if day % 7 == 0:
            weekly[week + 1] = dict(reserve=round(reserve), held=round(now), bills=round(bills),
                                    booked=round(sum(HOURS[week + 1:week + 5]) * RATE))
    assert abs(created - CREATED) < 1e-5 and abs(created - cash_out - bills) < 1e-5 and abs(held - bills) < 1e-5
    assert bills <= PROMISES and peak <= HOLDERS * CAP
    return dict(created=CREATED, paid_out_in_cash=round(cash_out), public_bills_given_up=round(bills),
                returned_to_sponsors=round(held), highest_outstanding=round(peak),
                people_paid_in_cash_over_cap=round(over), shops_swapped_over_cap=round(shop_over)), weekly


CASES = dict(middle=(.08, .005, .15), slow_spending=(.03, 0, .03), everything_at_once=(.9, 0, 1.0))


def journal():
    """Every entry in cents, so that sums are exact."""
    out, bal = [], {}
    c = lambda x: round(x * 100)
    d = lambda x: x // 100 if x % 100 == 0 else x / 100

    def e(event, books, stage, lines, plain):
        assert sum(c(x[1]) for x in lines) == sum(c(x[2]) for x in lines), event
        for a, dr, cr in lines:
            bal[(stage, books, a)] = bal.get((stage, books, a), 0) + c(dr) - c(cr)
        out.append(dict(id=f"J{len(out) + 1}", event=event, books=books, stage=stage,
                        entries=[dict(account=a, debit=d(c(x)), credit=d(c(y))) for a, x, y in lines], plain=plain))

    old = json.loads((DATA / "journal_examples.json").read_text())
    six, two, one = 6 * RATE, 2 * RATE, RATE
    swap = {210: six, 70: two, 35: one}
    names = ("Credits owed to workers", "Credits owed to shops", "Reserve bank account", "Held for future civic work")
    for x in old:
        lines = [(l["account"], l["debit"], l["credit"]) for l in x["entries"]]
        plain, event = x["plain"], x["event"]
        if x["stage"] == "pilot" and not event.startswith("Wind-down"):
            lines = [(a, swap.get(p, p), swap.get(q, q)) for a, p, q in lines]
            event = event.replace("6 hours at 35", f"6 hours at {RATE:.2f}")
            for a, b in (("210", f"{six:.2f}"), ("70 credits", f"{two:.2f} credits"),
                         ("35 credits", f"{one:.2f} credits"), ("the 35 and moves 35", f"the {one:.2f} and moves {one:.2f}")):
                plain = plain.replace(a, b)
        elif event.startswith("Wind-down: every"):
            w, s = (-bal[("pilot", "authority", n)] / 100 for n in names[:2])
            lines = [(names[0], w, 0), (names[1], s, 0), (names[2], 0, w + s)]
            plain = (f"The end date comes. {w:.2f} dollars go to the worker and {s:.2f} to the shop, by day 45 at the latest. "
                     "Money for anyone not found stays with the trustee.")
        elif event.startswith("Wind-down: what"):
            h = -bal[("pilot", "authority", names[3])] / 100
            lines = [(names[3], h, 0), (names[2], 0, h)]
            plain = f"With every credit paid, {h:,.2f} dollars remain. They go back to those who paid in, as the agreements say."
        e(event, x["books"], x["stage"], lines, plain)
    for (stage, books, a), v in bal.items():
        if books == "authority" and (stage == "later" or a in names):
            assert v == 0, (stage, a, v)
    return out


def parameters(runs):
    p = json.loads((DATA / "parameters.json").read_text())

    def put(box, key, value, why, source="group"):
        box[key] = dict(value=value, source=source, why=why)
    why = ("Council decision 1. The law group found this limit in the present Australian exemption for small payment "
           "schemes (paper L4). ")
    put(p["wallet_cap"], "person", CAP, why + "Pay over it goes on as cash in the same step and is never refused.")
    put(p["wallet_cap"], "shop", CAP, why + "When a sale takes a shop past it, the part above is swapped at once.")
    put(p["town_cap"], "outstanding", HOLDERS * CAP, "250 people and 40 shops at 1,000 each. The wallet cap makes this the most there can be.")
    put(p["town_cap"], "created_12_months", CREATED, "52,200 hours (pilot paper B1) x 46.90. The most there could be, if everyone chooses credits for all their pay.")
    put(p["pilot_assumptions"], "average_rate", RATE, "Council decision 2: the middle casual rate in the jobs list (paper R2).")
    put(p["pilot_assumptions"], "share_used_for_public_bills", BILL_SHARE, "A guess, kept under the 150,000 signed. Many workers rent and get no rates bill.")
    p["pilot_sponsor_deposits"] = dict(value=[dict(week=w + 1, amount=round(h * RATE)) for w, h in DEPOSITS.items()], source="group",
                                      why="Pay for each step of pilot paper B1. The first is there when the pilot starts, the others 4 weeks before their step.")
    put(p, "public_body_promises_pilot", PROMISES, "Council 100,000 and water service 50,000, as in pilot papers B5 and B8: the most they accept without being repaid.")
    p["final_swap"] = {}
    put(p["final_swap"], "pay_out_by_day", 45, "Council decision 3. Everybody who can be reached is paid by then.")
    put(p["final_swap"], "claims_open_months_at_least", 6, "Council decision 3. The trustee holds what is left.")
    put(p["final_swap"], "after_that", "public unclaimed money office, in the owner's name", "Council decision 3. Needs a lawyer.")
    put(p["expiry"], "unclaimed_at_close", "held in cash by the trustee, then the public unclaimed money office, in the owner's name", "Council decision 3. Nobody loses a credit.")
    put(p, "offline_loss_fund", 10000, "Council decision 4. A line in running costs, never the reserve.")
    for t in p["throttle"]:
        if t["id"] == "SR7":
            t.update(when="Later stage: credits held reach 90% of the area cap",
                     why="In the pilot the wallet cap already keeps the total at or under 290,000.")
    p["pilot_model"] = dict(note="Model results, not a trial. Daily steps, everyone in a group treated as average. "
                                 "Shares are of the balance held each day. All pay is taken in credits.", runs=[
        dict(name=n, daily_share_spent=a[0], daily_share_people_swap=a[1], daily_share_shops_swap=a[2], **runs[n][0])
        for n, a in CASES.items()])
    return p


if __name__ == "__main__":
    runs = {n: run(*a) for n, a in CASES.items()}
    j, p = journal(), parameters(runs)
    for name, obj in (("journal_examples.json", j), ("parameters.json", p)):
        (DATA / name).write_text(json.dumps(obj, indent=1, ensure_ascii=False) + "\n")
    for n, (r, _) in runs.items():
        print(n, r)
    w = runs["middle"][1][20]
    room = w["reserve"] - w["held"] - w["booked"]
    left = sum(HOURS[20:]) * RATE
    print("week 20", w, "room", room, "hours", room / RATE, "still to come", left, "not booked", left - w["booked"])
    print("deposits", p["pilot_sponsor_deposits"]["value"])
    print("share of 500m", CREATED / 5e8, "hours in 12m", 12e6 / RATE)
    for x in j[2:15]:
        print(x["id"], x["event"], [(l["debit"], l["credit"]) for l in x["entries"]])
