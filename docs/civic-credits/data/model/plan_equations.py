"""The plan's own equations, run with the plan's own values.
Where a value is missing, the check says so and shows what the answer would depend on."""
import math, random


def results_521():
    """5.17 to 5.22 against the results printed in 5.21."""
    base_g, lam, mult = 0.031, 0.6, 1.3
    out = {"not_given_in_plan": [
        "alpha, the effect of the output gap on prices (5.17, 5.20)",
        "the starting output gap and the inflation target",
        "M2 as a share of GDP, so '5% of M2' cannot be turned into an amount",
        "how many credits are created and handed in each year (CC_redeem in 5.22)",
        "w_cc (credit pay) and E (employment level) in 5.19, and rules for C_f, I, G and NX",
        "r, the interest rate on public debt (5.22)",
        "any equation at all for the Gini index, poverty, median income or volatility",
        "the code, the starting data and the seeds of the 1,000 runs"]}
    # Jobs equation exactly as printed, no credits at all
    out["jobs_equation_as_printed_no_credits"] = {
        "unemployment_after_5_years_pct": round(10 - 5 * lam * base_g * 100, 1),
        "note": "With 3.1% growth and no credits the printed equation already cuts unemployment from 10% to this. "
                "It has no term for a growing workforce or for rising output per worker."}
    # Repaired: only growth above the normal rate cuts unemployment. GDP gain is taken from the plan, not derived.
    rows = {}
    for name, gain, claim in (("moderate", 1.2, 6), ("full", 2.6, 3)):
        at_once = 10 - lam * gain * 5
        slowly = 10 - lam * sum(gain * y / 5 for y in range(1, 6))
        level_once = ((1 + base_g + gain / 100) / (1 + base_g)) ** 5 - 1
        level_slow = math.prod((1 + base_g + gain / 100 * y / 5) / (1 + base_g) for y in range(1, 6)) - 1
        rows[name] = {
            "claimed_unemployment_pct": claim,
            "if_extra_growth_starts_at_once_pct": round(at_once, 1),
            "if_extra_growth_builds_up_over_5_years_pct": round(slowly, 1),
            "extra_output_after_5_years_pct": [round(100 * level_slow, 1), round(100 * level_once, 1)],
            "extra_spending_needed_pct_of_GDP_at_multiplier_1.3": [round(100 * level_slow / mult, 1),
                                                                 round(100 * level_once / mult, 1)]}
    out["jobs_equation_repaired"] = rows
    out["workers_check"] = {
        "more_people_in_work_pct_if_10_to_3": round((97 / 90 - 1) * 100, 1),
        "note": "Going from 90 to 97 people in work out of 100 is 7.8% more workers. 13% more output would need "
                "each worker to produce about 5% more as well."}
    # Debt: r is missing. Assume the rate that keeps the baseline flat at 72.
    debt = {}
    for name, gain, claim, red in (("moderate", .012, 66, None), ("full", .026, 58, None)):
        d5 = d10 = 72.0
        for y in range(1, 11):
            d10 += (base_g - base_g - gain) * d10
            d5 += (base_g - base_g - (gain if y <= 5 else 0)) * d5
        debt[name] = {"claimed": claim, "growth_gain_lasts_10_years": round(d10, 1),
                      "growth_gain_lasts_5_years": round(d5, 1)}
    out["debt_if_r_is_3.1_and_credits_do_nothing"] = debt
    # Prices: how much credit growth uses up the claimed band when alpha is zero
    out["prices"] = {"credits_added_as_pct_of_GDP_that_give_plus_1_point": round(1 / 0.07, 1),
                     "note": "Only the 0.07 term can be run. The claimed plus or minus 1.0 cannot be checked without alpha."}
    return out


def eq_84(seed):
    """8.4: dM = gamma(dQ + eta dGDP) - lambda M, then M V = P Q."""
    gdp0, g, gq, gamma, eta, lam = 4.2, .031, .052, .95, .1, .25
    def run(q_share, years=10):                         # yearly steps, as 8.4 says
        q, y, m = q_share * gdp0, gdp0, 0.0
        for _ in range(years):
            nq, ny = q * (1 + gq), y * (1 + g)
            m += gamma * ((nq - q) + eta * (ny - y)) - lam * m
            q, y = nq, ny
        return m, q, y
    table = []
    for q_share in (.02, .05, .10, .20):
        m, q, y = run(q_share)
        table.append({"start_civic_output_pct_of_GDP": q_share * 100, "credits_after_10y_pct_of_GDP": round(100 * m / y, 2),
                      "speed_the_other_equation_would_need": round(q / m, 1),
                      "share_of_M1_pct_if_M1_is_20_50_100_pct_of_GDP": [round(100 * m / y / k, 1) for k in (.2, .5, 1.)]})
    stable = []
    # compare with civic output growing at the same speed as GDP to see whether the rule itself blows up
    for lam2, gam2 in ((.25, .95), (.14, .95), (.05, .95), (.25, 1.4), (.25, 3.0)):
        q, y, m = .1, 1.0, 0.0
        for _ in range(400):
            m += gam2 * (.031 * q + eta * .031 * y) - lam2 * m
            q *= 1.031; y *= 1.031
        stable.append({"lambda": lam2, "gamma": gam2, "settles_at_pct_of_GDP": round(100 * m / y, 2)})
    return {"not_given_in_plan": ["the starting value of civic output Q", "M1, so the 8 to 12% share cannot be worked out",
                                  "how the reserve grows (27% is typed in, not a result)",
                                  "what makes the credit price level move", "whether lambda 0.25 is per quarter or per year"],
            "after_10_years": table, "stability": stable,
            "stability_note": "The issuing rule is a straight-line rule. It settles for every lambda between 0 and 2 and "
                              "any gamma. So the danger lines 'lambda under 0.15' and 'gamma over 1.3' do not come from it.",
            "two_equations_disagree": "With the issuing rule, credits would have to change hands 3 to 5 times a year to match civic output of 5 to 20% of GDP. The other equation says 1.1."}


def eq_86(seed):
    rng = random.Random(seed)
    P = lambda g, c, t1=.5, t2=.8, y=24: 9.3 * math.exp(-(t1 * g + t2 * c) * y)
    years = lambda g, c: math.log(9.3) / (.5 * g + .8 * c)
    sims = []
    for _ in range(10000):
        z = lambda x: x * (1 + rng.gauss(0, .10))
        sims.append(P(z(.035), z(.05), z(.5), z(.8)))
    mean = sum(sims) / len(sims)
    sd = (sum((x - mean) ** 2 for x in sims) / len(sims)) ** .5
    infl = lambda dm, rho: 100 * (.15 * dm - .12 * rho)
    return {
        "poverty": {"start_pct": 9.3, "claimed": "under 1% by 2048, average 0.93% in 2050",
                    "equation_2050_pct_plan_baseline": round(P(.035, .05), 2),
                    "year_it_passes_1_pct": 2026 + math.ceil(years(.035, .05)),
                    "conservative_2050_pct": round(P(.025, .03), 2), "accelerated_2050_pct": round(P(.038, .07), 2),
                    "participation_rate_needed_for_1_pct_by_2050": round(((math.log(9.3) / 24) - .5 * .035) / .8, 4),
                    "participation_rate_needed_for_1_pct_by_2048": round(((math.log(9.3) / 22) - .5 * .035) / .8, 4),
                    "our_10000_runs_mean_pct": round(mean, 2), "our_10000_runs_sd": round(sd, 2),
                    "share_of_our_runs_under_1_pct": sum(x < 1 for x in sims) / len(sims)},
        "gini": {"sum_as_printed": round(-.12 * .7 * 10, 2),
                 "meaning": "0.84 points on a 0 to 100 scale in ten years, so 39.0 becomes 38.2",
                 "needed_points_for_0.39_to_0.27_0.30": [9, 12],
                 "decades_at_that_pace": [round(9 / .84, 1), round(12 / .84, 1)]},
        "jobs_per_centre": {"as_printed": 120 * (1 + 3.8), "network": 250000 * 576,
                            "if_2.5_and_1.3_are_whole_multipliers": round(120 * 2.5 * 1.3),
                            "network_then": round(250000 * 120 * 2.5 * 1.3),
                            "running_cost_per_direct_job_usd": round(1.5e6 / 120)},
        "gdp": {"beta1_times_5_pct": round(.68 * 5, 2),
                "ratio_2050_if_gain_builds_over_10y_then_holds": round(math.exp(.034 * 5 + .034 * 14), 2),
                "growth_2035_to_2050_implied_by_table_pct": round(100 * ((302.5 / 232.5) ** (1 / 15) - 1), 2)},
        "employment": {"0.35_times_5_pct": .35 * 5},
        "price_rule": {"reserve_25_no_new_credits": round(infl(0, .25), 2), "reserve_100_no_new_credits": round(infl(0, 1), 2),
                       "new_credit_growth_that_keeps_within_1.5_at_reserve_25_pct": [round(100 * (-.015 + .03) / .15), round(100 * (.015 + .03) / .15)],
                       "note": "At a 100% reserve the printed rule gives prices falling 12 points."}}


def others():
    n = 1.96 ** 2 * .98 * .02 / .01 ** 2
    eta, theta = .10, .5
    return {
        "sample_size_85": {"formula_gives": math.ceil(n), "claimed": 1500,
                           "error_with_1500_pct": round(100 * 1.96 * math.sqrt(.98 * .02 / 1500), 2),
                           "after_design_effect_2": math.ceil(n) * 2},
        "volatility_551": {"variance_cut_pct_at_10_pct_workforce": eta * theta * 100,
                           "swing_cut_pct_at_10_pct_workforce": round(100 * (1 - math.sqrt(1 - eta * theta)), 1),
                           "workforce_share_needed_for_30_pct_smaller_swing": round((1 - .7 ** 2) / theta, 2),
                           "workforce_share_needed_for_30_pct_smaller_variance": .3 / theta},
        "pilot_budget_appC": {"budget": 7500000, "devices_from_appE_prices": 5000 * 115 + 8000 * 65, "device_line": 2250000,
                              "building_from_appE_prices": 3000 * 750 + 275000, "building_line": 3375000,
                              "running_costs_2y_from_appE": 3000000, "running_cost_line": 0,
                              "credits_5000_people_100_a_month_18_months": 5000 * 100 * 18},
        "ch6_growth": {"middle": round(1.95 + 1.0 - 1, 2), "range": [round(1.85 + .9 - 1, 2), round(2.05 + 1.1 - 1, 2)]},
        "smallest_difference_250_v_250_in_sd": round(2.8 * math.sqrt(2 / 250), 2),
        "smallest_difference_5000_v_2000_in_sd_power_90": round(3.242 * math.sqrt(1 / 5000 + 1 / 2000), 3)}


def all_checks(seed):
    return {"section_5_17_to_5_22": results_521(), "section_8_4": eq_84(seed), "section_8_6": eq_86(seed), "other_sums": others()}
