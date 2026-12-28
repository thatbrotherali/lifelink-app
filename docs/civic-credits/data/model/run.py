"""Run everything and write results.json. Usage: python3 run.py"""
import json, os, statistics
from town import simulate
import plan_equations

HERE = os.path.dirname(os.path.abspath(__file__))


def spread(params, base, stress):
    seeds = range(params["seed"], params["seed"] + params["runs_for_ranges"])
    out = [simulate(params, base, stress, s)[0] for s in seeds]
    keys = ["created", "used_for_public_bills", "swapped_for_cash", "lowest_cash_cover", "most_held",
            "most_waiting", "months_with_waiting", "still_waiting_for_cash", "highest_price",
            "share_of_wanted_shifts_booked", "months_with_no_booking", "false_value_not_recovered",
            "false_credits_never_found", "crooked_accounts_closed"]
    res = {}
    for k in keys:
        x = sorted(o[k] for o in out if o[k] is not None)
        if x:
            res[k] = dict(low=x[0], middle=round(statistics.median(x), 3), high=x[-1])
    return res


def main():
    params = json.load(open(os.path.join(HERE, "params.json")))
    results = {"what_this_is": "Model results for an invented town. Nothing here has been trialled.",
               "seed": params["seed"], "runs_for_ranges": params["runs_for_ranges"], "town": {}}
    for base in params["bases"]:
        results["town"][base] = {}
        for stress in [None] + list(params["stress"]):
            one, rows = simulate(params, base, stress, params["seed"])
            results["town"][base][stress or "base"] = {
                "plain": params["stress"][stress]["plain"] if stress else params["bases"][base]["why"],
                "result": one, "range_over_runs": spread(params, base, stress), "months": rows}
    results["plan_equations"] = plan_equations.all_checks(params["seed"])
    with open(os.path.join(HERE, "results.json"), "w") as f:
        json.dump(results, f, separators=(",", ":"))
    for base, d in results["town"].items():
        for k, x in d.items():
            r = x["result"]
            print(f"{base:6}{k:22}", *(f"{q}={r[q]}" for q in ("created", "used_for_public_bills",
                  "swapped_for_cash", "still_held", "reserve_at_end", "lowest_cash_cover", "most_waiting",
                  "months_with_waiting", "highest_price", "share_of_wanted_shifts_booked", "months_with_no_booking",
                  "false_value_not_recovered", "crooked_accounts", "crooked_accounts_closed", "months_held_back_by")))


if __name__ == "__main__":
    main()
