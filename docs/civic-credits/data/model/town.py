"""Practice model of one invented town. Standard library only.

Each month, in this order:
  1 money due arrives in the reserve; the stop rules decide how many shifts may be BOOKED
    (work already done is always paid: no rule here can take that away)
  2 people work; shifts are drawn at random and checked; credits are created
  3 people use credits: public bills and shops
  4 shops pay each other a little and swap the rest for cash
  5 the reserve pays swaps; what it cannot pay waits and is still owed
  6 the books are checked: every credit ever created is retired, cancelled, or held by someone
"""
import math
import random


def plain_values(d):
    return {k: (x["value"] if isinstance(x, dict) and "value" in x else x) for k, x in d.items()}


def low_end(bad, n, z=1.96):
    """Low end of the 95% range for a share (Wilson)."""
    if not n:
        return 0.0
    p = bad / n
    return (p + z * z / (2 * n) - z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / (1 + z * z / n)


def simulate(params, base, stress=None, seed=1):
    t, r, b = plain_values(params["town"]), plain_values(params["rules"]), params["bases"][base]
    s = params["stress"][stress] if stress else {}
    rng = random.Random(seed)
    first, length = s.get("from_month", 1), s.get("months", 10 ** 6)
    rules_on = not s.get("rules_off", False)
    k = s.get("workers_factor", 1)
    plan = b["earners_by_month"]
    earners = lambda m: k * (plan[m - 1] if len(plan) > 1 else plan[0])
    n = max(earners(m) for m in range(1, b["months"] + 1))
    shops = t["shops"]
    pay = t["hours_per_shift"] * t["credits_per_hour"]
    sales = t["shop_cash_sales_month"] * shops
    room_now = sales * s.get("spare", t["spare_room_share"])

    ghost = s.get("ghost_share", 0.0)
    crooked = set(rng.sample(range(n), round(n * ghost / 0.5))) if ghost else set()
    false_paid, closed = [0.0] * n, set()
    own = [min(1.0, max(0.0, t["share_of_wallet_used_month"] + rng.uniform(-1, 1) * t["share_spread"]))
           for _ in range(n)]
    if "use" in s:
        own = [s["use"]] * n

    wallet, till = [0.0] * n, [0.0] * shops
    waiting, reserve = 0.0, float(b["start_reserve"])
    price, prices, pause, last_created = 1.0, [1.0, 1.0, 1.0], False, 0.0
    swaps_asked, sponsor_left = [], b["sponsor_ceiling"]
    T = dict.fromkeys("created bills swapped cancelled false_created false_found paid_in resource sent_back wanted booked worked checked late".split(), 0.0)
    rows, reasons = [], {}

    for m in range(1, b["months"] + 1):
        hit = stress is not None and first <= m < first + length
        income_factor = s.get("income_factor", 1.0) if hit else 1.0
        bills_open = not (hit and stress in ("council_stops", "all_shops_swap"))
        promise = 0.0 if (hit and stress == "council_stops") else 12 * b["signed_promise_month"]
        people = earners(m)
        held = sum(wallet) + sum(till) + waiting

        # 1 money in, then stop rules on booking
        inflow = b["resource_income_month"] * b["income_share_for_swaps"] * income_factor
        T["resource"] += b["resource_income_month"] * income_factor
        reserve += inflow
        full = people * t["shifts_per_worker_month"] * pay
        allowed, why = full, None
        limits = []
        if b["sponsor_ceiling"] is not None:
            # the sponsor pays for booked work before it starts
            money = min(sponsor_left, full * income_factor)
            limits.append(("sponsor money", money))
        if rules_on:
            if b["sponsor_ceiling"] is None:
                limits.append(("full cover", (reserve + promise) / r["full_cover_min"] - held))
                limits.append(("cash cover", reserve / b["cash_cover_min"] - held))
                q = r["cash_test_months"]
                past = swaps_asked[-12:]
                most = max((sum(past[i:i + q]) for i in range(max(1, len(past) - q + 1))), default=0)
                ready = reserve + (q - 1) * inflow - waiting
                if s.get("slope"):                      # book what the coming month's cash can pay
                    if ready < most:
                        year = rows[-12:]
                        part = sum(swaps_asked[-12:]) / max(1, sum(x["created"] for x in year))
                        limits.append(("90-day cash", max(0.0, inflow - waiting) / part))
                elif not s.get("no_cash_test") and ready < most:
                    limits.append(("90-day cash", 0.0))
            if prices[-1] / prices[-4 if len(prices) > 3 else 0] - 1 > r["price_gap_3_months"]:
                limits.append(("prices", last_created))
            if pause:
                limits.append(("false work", 0.0))
        elif b["sponsor_ceiling"] is not None:
            limits = []
        for name, x in limits:
            if max(0.0, x) < allowed - 0.005:
                allowed, why = max(0.0, x), name
        share = allowed / full if full else 0.0
        if why:
            reasons[why] = reasons.get(why, 0) + 1

        # 2 work, checks, creation
        logged = []
        for i in range(people):
            c = t["shifts_per_worker_month"]
            c = int(c) + (rng.random() < c - int(c))
            T["wanted"] += c
            for _ in range(c):
                if i in closed or rng.random() > share:
                    continue
                T["booked"] += 1
                if rng.random() < t["chance_worker_turns_up"]:
                    logged.append((i, i in crooked and rng.random() < 0.5))
        room_for = int((allowed + 1e-6) // pay)       # never more than was paid for or covered
        if rules_on and len(logged) > room_for:
            rng.shuffle(logged)
            logged = logged[:room_for]
        T["worked"] += len(logged)
        size = min(len(logged), max(r["sample_least_a_month"], math.ceil(r["sample_rate"] * len(logged))))
        drawn = set(rng.sample(range(len(logged)), size)) if logged else set()
        T["checked"] += size
        bad, created, caught = 0, 0.0, set()
        for j, (i, false) in enumerate(logged):
            if false and j in drawn and rng.random() < s.get("check_spots", r["check_spots_false"]):
                bad += 1
                caught.add(i)
                continue                                # found false: no credits stand
            wallet[i] += pay
            created += pay
            if false:
                false_paid[i] += pay
                T["false_created"] += pay
        for i in caught:                                # look at that account's past
            closed.add(i)
            found = false_paid[i] * r["past_review_finds"]
            T["false_found"] += found
            back = min(found, wallet[i])
            wallet[i] -= back
            T["cancelled"] += back
            false_paid[i] -= found
        pause = low_end(bad, size) >= r["false_work_pause"]
        T["created"] += created
        last_created = created
        if b["sponsor_ceiling"] is not None:
            x = created if rules_on else min(created * income_factor, sponsor_left)
            reserve += x
            sponsor_left -= x
            T["paid_in"] += x

        # 3 people use credits. Pay above the wallet cap goes out as cash.
        bills = asked = shop_buys = 0.0
        for i in range(n):
            if wallet[i] > r["wallet_cap"]:
                asked += wallet[i] - r["wallet_cap"]
                wallet[i] = r["wallet_cap"]
            use = wallet[i] * own[i]
            x = use * b["share_of_use_on_public_bills"] if bills_open else 0.0
            x = min(x, b["signed_promise_month"] - bills)
            bills += x
            wallet[i] -= use
            till[rng.randrange(shops)] += use - x
            shop_buys += use - x
        hard = shop_buys * t["hard_to_increase_share"]
        push = t["price_sensitivity"] * (hard / room_now - 1)
        price = max(1.0, price * (1 + max(-0.02, min(t["price_max_rise_month"], push))))
        prices.append(price)
        if hard > room_now:
            room_now += (hard - room_now) * t["spare_catches_up_month"]

        # 4 shops
        run = hit and stress == "all_shops_swap"
        passed = [0.0] * shops
        for j in range(shops):
            keep = 0.0 if run else till[j] * t["shop_passes_on_share"]
            passed[rng.randrange(shops)] += keep
            asked += till[j] - keep
            till[j] = 0.0
        for j in range(shops):
            till[j] += passed[j]
        if m == b["months"] and len(plan) > 1:          # closing day: every balance is paid out
            asked += sum(wallet) + sum(till)
            wallet, till = [0.0] * n, [0.0] * shops
        swaps_asked.append(asked)
        waiting += asked

        # 5 the reserve pays
        paid = min(waiting, reserve)
        reserve -= paid
        waiting -= paid
        T["bills"] += bills
        T["swapped"] += paid
        if b["sponsor_ceiling"] is not None:            # dollars behind retired credits go back to the sponsor
            back = min(reserve, bills)
            reserve -= back
            T["sent_back"] += back
        if waiting > 0.005:
            T["late"] += 1

        # 6 books
        held = sum(wallet) + sum(till) + waiting
        gap = T["created"] - T["bills"] - T["swapped"] - T["cancelled"] - held
        assert abs(gap) < 0.01, ("books do not balance", m, gap)
        rows.append(dict(month=m, created=round(created), bills=round(bills), swapped=round(paid),
                         waiting=round(waiting), held=round(held), reserve=round(reserve),
                         cash_cover=round(reserve / held, 3) if held > 1 else None,
                         full_cover=round((reserve + promise) / held, 3) if held > 1 else None,
                         price=round(price, 4), booked_share=round(share, 3), held_back_by=why))

    covers = [x["cash_cover"] for x in rows if x["cash_cover"] is not None]
    return dict(
        months=b["months"], people_who_want_shifts=n,
        created=round(T["created"]), used_for_public_bills=round(T["bills"]),
        swapped_for_cash=round(T["swapped"]), cancelled=round(T["cancelled"]),
        still_held=round(held), still_waiting_for_cash=round(waiting), reserve_at_end=round(reserve),
        sponsor_paid_in=round(T["paid_in"]), sent_back_to_sponsor=round(T["sent_back"]),
        resource_income=round(T["resource"]),
        cost_to_someone=round(T["swapped"] + T["bills"]),
        lowest_cash_cover=min(covers, default=None), cash_cover_at_end=rows[-1]["cash_cover"],
        most_held=max(x["held"] for x in rows),
        most_waiting=max(x["waiting"] for x in rows), months_with_waiting=int(T["late"]),
        highest_price=max(x["price"] for x in rows), price_at_end=rows[-1]["price"],
        share_of_wanted_shifts_booked=round(T["booked"] / T["wanted"], 3),
        months_with_no_booking=sum(1 for x in rows if x["held_back_by"] and x["booked_share"] == 0),
        shifts_paid=round(T["created"] / pay), shifts_checked=int(T["checked"]),
        false_credits_created=round(T["false_created"]), false_credits_found_later=round(T["false_found"]),
        false_credits_never_found=round(sum(false_paid)),
        false_value_not_recovered=round(T["false_created"] - T["cancelled"]) if ghost else 0,
        crooked_accounts=len(crooked), crooked_accounts_closed=len(closed),
        months_held_back_by=reasons), rows
