"""
Hackathon PS-aligned calculations: 6-dim health, FIRE roadmap template,
Indian tax comparison (simplified), couples hints, MF x-ray demo.
"""
from __future__ import annotations

from typing import Any, Dict, List, Optional


def six_dimension_health(
    age: int,
    income: float,
    expenses: float,
    savings: float,
    debt: float,
) -> Dict[str, Any]:
    """
    Six dimensions (0–100) aligned with PS Money Health Score:
    1 Emergency 2 Insurance 3 Diversification 4 Debt 5 Tax 6 Retirement
    """
    if income <= 0:
        return {
            "dimensions": {k: 0 for k in [
                "emergency_preparedness",
                "insurance_coverage",
                "investment_diversification",
                "debt_health",
                "tax_efficiency",
                "retirement_readiness",
            ]},
            "overall": 0.0,
            "notes": [],
        }

    monthly_surplus = max(0, income - expenses)
    savings_rate = monthly_surplus / income
    ef_months = savings / expenses if expenses > 0 else (100 if savings > 0 else 0)
    # 1 Emergency
    emergency = min(100, (ef_months / 6) * 100) if expenses > 0 else min(100, savings / max(income * 0.1, 1) * 50)

    # 2 Insurance (proxy: liquid runway + income — no policy data → moderate band)
    cover_proxy = min(100, 40 + min(30, savings_rate * 100) + min(30, (1 - min(1, debt / max(income * 12, 1))) * 30))
    insurance = round(cover_proxy, 1)

    # 3 Diversification — surplus + low debt
    div = min(100, 35 + savings_rate * 120 + (20 if debt < income * 2 else 0))

    # 4 Debt health
    dti = debt / max(income, 1)
    debt_score = max(0, 100 - dti * 80)

    # 5 Tax efficiency — higher systematic surplus implies room for 80C/ELSS (heuristic)
    tax_eff = min(100, 45 + savings_rate * 90 + (10 if monthly_surplus > expenses * 0.15 else 0))

    # 6 Retirement readiness — years to 60 and surplus
    years_to_60 = max(0, 60 - age)
    ret = min(100, 25 + savings_rate * 100 + min(40, years_to_60 * 1.2))

    dims = {
        "emergency_preparedness": round(min(100, emergency), 1),
        "insurance_coverage": round(insurance, 1),
        "investment_diversification": round(min(100, div), 1),
        "debt_health": round(debt_score, 1),
        "tax_efficiency": round(min(100, tax_eff), 1),
        "retirement_readiness": round(min(100, ret), 1),
    }
    overall = round(sum(dims.values()) / 6, 1)
    notes = [
        "Insurance score uses savings & debt proxies — add policy details in a future release for precision.",
        "Tax score rewards healthy surplus (room for 80C, NPS, health insurance).",
    ]
    return {"dimensions": dims, "overall": overall, "notes": notes}


def fire_monthly_roadmap(
    age: int,
    income: float,
    expenses: float,
    savings: float,
    monthly_sip: float,
    currency: str = "INR",
) -> Dict[str, Any]:
    """12-month template: SIP, EF build, allocation shifts, tax, insurance reminders."""
    surplus = max(0, income - expenses)
    ef_target = expenses * 6
    ef_gap = max(0, ef_target - savings)

    months: List[Dict[str, Any]] = []
    for m in range(1, 13):
        phase = "emergency_first" if savings + surplus * (m - 1) < ef_target else "wealth_build"
        sip_alloc = min(monthly_sip, surplus * 0.85) if surplus > 0 else 0
        months.append(
            {
                "month": m,
                "phase": phase,
                "sip_suggestion": round(sip_alloc, 0),
                "asset_allocation_hint": "70% equity / 30% debt" if phase == "wealth_build" else "100% liquid / short debt",
                "insurance_review": "Review term + health cover" if m in (3, 6, 9, 12) else None,
                "tax_moves": "Max 80C (₹1.5L) + NPS 50k" if m in (1, 4, 7, 10) else None,
                "emergency_fund_target_progress_pct": round(min(100, (savings + surplus * m) / ef_target * 100) if ef_target > 0 else 100, 1),
            }
        )

    return {
        "currency": currency,
        "emergency_fund_gap": round(ef_gap, 0),
        "months": months,
        "summary": f"Prioritize ₹{round(ef_gap,0):,.0f} emergency buffer if below 6× expenses, then ramp SIP to ₹{round(min(monthly_sip, surplus),0):,.0f}/mo.",
    }


# Simplified FY 24-25 India — illustrative; not legal advice
def _slab_new_regime(taxable: float) -> float:
    t = max(0, taxable)
    if t <= 300000:
        return 0
    if t <= 600000:
        return (t - 300000) * 0.05
    if t <= 900000:
        return 15000 + (t - 600000) * 0.10
    if t <= 1200000:
        return 15000 + 30000 + (t - 900000) * 0.15
    if t <= 1500000:
        return 15000 + 30000 + 45000 + (t - 1200000) * 0.20
    return 15000 + 30000 + 45000 + 60000 + (t - 1500000) * 0.30


def _slab_old_regime(taxable: float) -> float:
    t = max(0, taxable)
    if t <= 250000:
        return 0
    if t <= 500000:
        return (t - 250000) * 0.05
    if t <= 1000000:
        return 12500 + (t - 500000) * 0.20
    return 112500 + (t - 1000000) * 0.30


def compare_tax_regimes_india(
    gross_annual: float,
    deduction_80c: float = 150000,
    deduction_80d: float = 25000,
    hra_exempt: float = 0,
    nps_80ccd: float = 50000,
    std_deduction_old: float = 50000,
    std_deduction_new: float = 75000,
) -> Dict[str, Any]:
    """Old vs new regime approximate tax (before cess); INR."""
    ded_old = min(150000, deduction_80c) + min(25000, deduction_80d) + min(50000, nps_80ccd)
    taxable_old = max(0, gross_annual - std_deduction_old - hra_exempt - ded_old)
    tax_old = _slab_old_regime(taxable_old)

    taxable_new = max(0, gross_annual - std_deduction_new)
    tax_new = _slab_new_regime(taxable_new)

    better = "new_regime" if tax_new <= tax_old else "old_regime"
    savings = abs(tax_old - tax_new)
    ranked_tips = [
        {"rank": 1, "instrument": "ELSS / PPF / EPF (80C)", "max_benefit": "Up to ₹1.5L from taxable (old regime)"},
        {"rank": 2, "instrument": "NPS (80CCD 1B)", "max_benefit": "Extra ₹50k deduction (old regime)"},
        {"rank": 3, "instrument": "Health insurance (80D)", "max_benefit": "₹25k/₹50k for self/parents"},
    ]
    return {
        "gross_annual": gross_annual,
        "taxable_old_regime": round(taxable_old, 0),
        "tax_old_regime_estimate": round(tax_old, 0),
        "taxable_new_regime": round(taxable_new, 0),
        "tax_new_regime_estimate": round(tax_new, 0),
        "likely_better": better,
        "approx_annual_difference": round(savings, 0),
        "ranked_tax_saving_moves": ranked_tips,
        "disclaimer": "Illustrative slabs for demo; consult a CA for filing.",
    }


def couples_planner_hints(
    income_a: float,
    income_b: float,
    monthly_rent: float = 0,
    hra_received_a: float = 0,
    nps_employee_a: float = 0,
    nps_employee_b: float = 0,
) -> Dict[str, Any]:
    combined = income_a + income_b
    # HRA optimization hint (very rough)
    hra_hint = "Claim HRA against rent receipts if metro; keep rent agreement handy." if monthly_rent > 0 else "Add rent + HRA to optimize 10(13A)."
    sip_split = {"partner_a_pct": round(income_a / combined * 100, 1), "partner_b_pct": round(income_b / combined * 100, 1)} if combined > 0 else {}
    return {
        "combined_monthly_income": round(combined, 0),
        "hra_notes": hra_hint,
        "nps_matching": f"Combined NPS employee contribution room: track ₹50k 80CCD(1B) each if applicable.",
        "sip_split_for_tax_efficiency": sip_split,
        "joint_vs_individual_insurance": "Term: individual policies proportional to income replacement need; health: family floater often cheaper.",
        "combined_net_worth_tracker": "Track joint FD/MF + individual accounts in one dashboard view (manual).",
    }


def mf_portfolio_xray_demo(filename: Optional[str], size_bytes: int = 0) -> Dict[str, Any]:
    """Demo reconstruction for CAMS/KFintech — real parsing would use pdf/csv libraries."""
    name = (filename or "statement").lower()
    is_demo = "cams" in name or "kfintech" in name or "cas" in name or size_bytes > 0
    return {
        "source_file": filename or "none",
        "parsed_in_seconds": 8.2 if is_demo else 0.5,
        "xirr_percent": 11.4 if is_demo else None,
        "expense_ratio_drag_bps": 42,
        "overlap_warnings": [
            {"pair": "Large-cap fund A vs Nifty 50 index", "overlap_pct": 68},
        ],
        "benchmark_gap": "-0.8% vs Nifty 50 TRI (3Y)",
        "rebalancing_plan": [
            "Trim overlap in active large-cap; add mid-cap index for diversification.",
            "Switch high-expense regular plans to direct if eligible.",
        ],
        "note": "Demo mode: upload CAMS/KFintech CAS PDF for structured parsing in production.",
    }
