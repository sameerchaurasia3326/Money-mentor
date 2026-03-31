"""
Financial purchase decision engine.

Rules:
- Uses TOTAL LIQUID SAVINGS only — never (income - expenses).
- emergency_months = total_savings / monthly_expenses.

Decision pipeline (in order):
  1. Guard: missing/zero savings              → INSUFFICIENT_DATA
  2. Guard: zero/negative expenses            → NOT_RECOMMENDED
  3. Low savings flag (< 3× expenses)         → warning attached to all responses
  4. Small purchase override (< 5% income)    → SAFE immediately (skip runway math)
  5. Emergency runway categories:
       emergency_after < 1  → NOT_RECOMMENDED
       emergency_after 1–3  → MANAGEABLE
       emergency_after 3–6  → RISKY
       emergency_after > 6  → SAFE
  6. Impact by runway drop (before − after):
       drop < 0.1   → Low
       drop 0.1–0.5 → Moderate
       drop > 0.5   → High
  7. Human-readable summary, explanation, next_step, warning in response.

Response keys (all paths):
  recommendation, summary, explanation, next_step,
  before, after,                 ← primary (Step 7 spec)
  emergency_before, emergency_after,  ← aliases (backward compat)
  before_months, after_months,        ← aliases (backward compat)
  impact, small_purchase, low_savings, warning,
  total_savings, purchase_amount, monthly_expenses, monthly_income
"""

from __future__ import annotations

import logging
from typing import Any, Dict, Literal

Recommendation = Literal["SAFE", "RISKY", "MANAGEABLE", "NOT_RECOMMENDED", "INSUFFICIENT_DATA"]
ImpactLevel    = Literal["Low", "Moderate", "High"]

logger = logging.getLogger(__name__)

# ── Messaging tables ──────────────────────────────────────────────────────────
_LABELS = {
    "SAFE":             "✅ SAFE",
    "MANAGEABLE":       "🟡 MANAGEABLE",
    "RISKY":            "⚠️ RISKY",
    "NOT_RECOMMENDED":  "🚫 NOT RECOMMENDED",
    "INSUFFICIENT_DATA":"ℹ️ INSUFFICIENT DATA",
}

_NEXT_STEPS = {
    "SAFE":             "Keep maintaining your savings habit — you're doing great!",
    "MANAGEABLE":       "Consider setting aside an extra month of expenses before your next big purchase.",
    "RISKY":            "Delay if possible, or reduce the purchase amount. Aim for 6+ months of emergency runway.",
    "NOT_RECOMMENDED":  "Avoid this purchase for now. Focus on building at least 1–3 months of emergency savings first.",
    "INSUFFICIENT_DATA":"Enter your full liquid bank balance (not monthly surplus) to get a decision.",
}


def _explanation(rec: str, before: float, after: float, impact: str) -> str:
    b, a = round(before, 1), round(after, 1)
    imp  = impact.lower()
    return {
        "SAFE": (
            f"Your emergency runway is {b} months before this purchase "
            f"and {a} months after. Impact is {imp}. You're in a solid position."
        ),
        "MANAGEABLE": (
            f"Your emergency runway is {b} months before and {a} months after. "
            f"Impact is {imp}. You can proceed, but prioritize building savings."
        ),
        "RISKY": (
            f"Your emergency runway drops from {b} to {a} months. "
            f"Impact is {imp}. This purchase leaves you with a limited financial cushion."
        ),
        "NOT_RECOMMENDED": (
            f"Your emergency runway is only {b} months and would fall to {a} months. "
            f"Impact is {imp}. This significantly weakens your financial safety net."
        ),
    }.get(rec, "")


def _build_response(
    *,
    recommendation: str,
    before: float,
    after: float,
    impact: str,
    small_purchase: bool,
    low_savings: bool,
    warning: str | None,
    total_savings: float,
    purchase_amount: float,
    monthly_expenses: float,
    monthly_income: float,
    reason: str = "",
) -> Dict[str, Any]:
    """Assemble a consistent response dict for every return path."""
    b = round(before, 2)
    a = round(after, 2)
    summary     = _LABELS.get(recommendation, recommendation)
    expl        = reason or _explanation(recommendation, before, after, impact)
    next_step   = _NEXT_STEPS.get(recommendation, "")

    return {
        # ── Core decision ────────────────────────────────────────────────────
        "recommendation":   recommendation,
        "summary":          summary,
        "explanation":      expl,
        "next_step":        next_step,
        # ── Runway (Step 7 primary keys + backward-compat aliases) ───────────
        "before":           b,
        "after":            a,
        "before_months":    b,   # alias
        "after_months":     a,   # alias
        "emergency_before": b,   # alias
        "emergency_after":  a,   # alias
        # ── Impact & flags ───────────────────────────────────────────────────
        "impact":           impact,
        "small_purchase":   small_purchase,
        "low_savings":      low_savings,
        "warning":          warning,          # Step 7 primary key
        "savings_warning":  warning,          # alias (UI uses this)
        # ── Raw inputs (useful for frontend debugging) ───────────────────────
        "total_savings":    total_savings,
        "purchase_amount":  purchase_amount,
        "monthly_expenses": monthly_expenses,
        "monthly_income":   monthly_income,
    }


# ─────────────────────────────────────────────────────────────────────────────
def evaluate_purchase_decision(
    total_savings:    float,
    monthly_expenses: float,
    monthly_income:   float,
    purchase_amount:  float,
) -> Dict[str, Any]:
    """
    Evaluate whether a purchase is financially advisable.

    Args:
        total_savings:    Full liquid bank balance (NOT monthly surplus).
        monthly_expenses: Regular monthly outgoings.
        monthly_income:   Gross monthly income.
        purchase_amount:  One-time cost being evaluated.

    Returns:
        Structured decision dict (see module docstring for keys).
    """

    # ── Guard 1: Missing / zero savings ──────────────────────────────────────
    if not total_savings or total_savings <= 0:
        logger.warning(
            "[decision] INSUFFICIENT_DATA — total_savings=%r (must be full liquid balance)",
            total_savings,
        )
        return _build_response(
            recommendation  = "INSUFFICIENT_DATA",
            before          = 0.0,
            after           = 0.0,
            impact          = "High",
            small_purchase  = False,
            low_savings     = True,
            warning         = "Total savings is missing or zero. Enter your full liquid bank balance.",
            total_savings   = total_savings or 0.0,
            purchase_amount = purchase_amount,
            monthly_expenses= monthly_expenses,
            monthly_income  = monthly_income,
            reason          = "Total savings is missing or zero. Enter your full liquid bank balance (not monthly surplus).",
        )

    # ── Guard 2: Zero / negative expenses ────────────────────────────────────
    if monthly_expenses <= 0:
        logger.warning(
            "[decision] monthly_expenses=%s — cannot compute runway", monthly_expenses
        )
        return _build_response(
            recommendation  = "NOT_RECOMMENDED",
            before          = 0.0,
            after           = 0.0,
            impact          = "High",
            small_purchase  = False,
            low_savings     = True,
            warning         = "Monthly expenses must be greater than zero to compute emergency runway.",
            total_savings   = total_savings,
            purchase_amount = purchase_amount,
            monthly_expenses= monthly_expenses,
            monthly_income  = monthly_income,
            reason          = "Monthly expenses must be greater than zero to compute emergency runway.",
        )

    # ── Low savings detection (attaches to ALL subsequent paths) ─────────────
    low_savings = total_savings < 3 * monthly_expenses
    warning     = (
        "Your emergency fund is below 3 months. Focus on building savings."
        if low_savings else None
    )
    if low_savings:
        logger.warning(
            "[decision] LOW_SAVINGS — total_savings=%s < 3× monthly_expenses=%s",
            total_savings, monthly_expenses,
        )

    # ── Step 4: Small purchase override ──────────────────────────────────────
    # Trivial purchases (≤ 5 % of income) are SAFE without full runway analysis.
    if monthly_income > 0 and purchase_amount <= 0.05 * monthly_income:
        before = total_savings / monthly_expenses
        after  = (total_savings - purchase_amount) / monthly_expenses
        logger.info(
            "[decision] SMALL_PURCHASE — amount=%s ≤ 5%% of income=%s → SAFE",
            purchase_amount, monthly_income,
        )
        return _build_response(
            recommendation  = "SAFE",
            before          = before,
            after           = after,
            impact          = "Low",
            small_purchase  = True,
            low_savings     = low_savings,
            warning         = warning,
            total_savings   = total_savings,
            purchase_amount = purchase_amount,
            monthly_expenses= monthly_expenses,
            monthly_income  = monthly_income,
            reason          = "Small purchase (< 5% of monthly income) — automatically approved.",
        )

    # ── Step 5: Emergency runway calculation ──────────────────────────────────
    before        = total_savings / monthly_expenses
    after_savings = total_savings - purchase_amount
    after         = after_savings / monthly_expenses

    logger.info(
        "[decision] runway before=%.2f after=%.2f (savings=%s expenses=%s purchase=%s)",
        before, after, total_savings, monthly_expenses, purchase_amount,
    )

    if after < 1:
        recommendation: Recommendation = "NOT_RECOMMENDED"
    elif after < 3:
        recommendation = "MANAGEABLE"
    elif after <= 6:
        recommendation = "RISKY"
    else:
        recommendation = "SAFE"

    # ── Step 4 (impact): based on actual runway drop ──────────────────────────
    drop = before - after
    if drop < 0.1:
        impact: ImpactLevel = "Low"
    elif drop <= 0.5:
        impact = "Moderate"
    else:
        impact = "High"

    result = _build_response(
        recommendation  = recommendation,
        before          = before,
        after           = after,
        impact          = impact,
        small_purchase  = False,
        low_savings     = low_savings,
        warning         = warning,
        total_savings   = total_savings,
        purchase_amount = purchase_amount,
        monthly_expenses= monthly_expenses,
        monthly_income  = monthly_income,
    )

    logger.info(
        "[decision] OUTPUT rec=%s impact=%s drop=%.2f before=%.2f after=%.2f warning=%s",
        result["recommendation"],
        result["impact"],
        drop,
        result["before"],
        result["after"],
        result["warning"],
    )
    return result
