"""
QA / unit tests: financial decision engine (evaluate_purchase_decision).

Run from repo root:
  cd backend && python -m pytest tests/test_financial_decision.py -v

Cases 2–3 fix expenses / income / purchase so runway lands in the expected band
(savings alone is not enough to determine the outcome).
"""

import pytest

from tools.financial_decision import evaluate_purchase_decision


class TestFinancialDecisionEngine:
    def test_case_1_small_purchase_safe(self):
        """
        TC1: income=60000, expenses=40000, savings=150000, purchase=500
        Purchase < 5% of income -> SAFE (small-purchase rule).
        emergency_after ~ 3.74 mo (would be RISKY without small-purchase rule).
        """
        out = evaluate_purchase_decision(
            total_savings=150_000,
            monthly_expenses=40_000,
            monthly_income=60_000,
            purchase_amount=500,
        )
        assert out["recommendation"] == "SAFE"
        assert out["small_purchase"] is True
        # API returns rounded months (2 dp)
        assert out["emergency_before"] == round(150_000 / 40_000, 2)
        assert out["emergency_after"] == round((150_000 - 500) / 40_000, 2)

    def test_case_2_runway_risky_savings_20k(self):
        """
        TC2: savings=20000 (plus fixed context to force RISKY band).
        expenses=4000, income=100000, purchase=5000
        -> emergency_after = 15000/4000 = 3.75 (3–6) and not small purchase.
        """
        out = evaluate_purchase_decision(
            total_savings=20_000,
            monthly_expenses=4_000,
            monthly_income=100_000,
            purchase_amount=5_000,
        )
        assert out["recommendation"] == "RISKY"
        assert out["small_purchase"] is False
        assert 3 <= out["emergency_after"] <= 6

    def test_case_3_runway_not_recommended_savings_5k(self):
        """
        TC3: savings=5000 (plus fixed context to force NOT RECOMMENDED).
        expenses=4000, income=20000, purchase=2000
        -> emergency_after = 3000/4000 = 0.75 (<3), not small purchase (2000 >= 5% of 20000).
        """
        out = evaluate_purchase_decision(
            total_savings=5_000,
            monthly_expenses=4_000,
            monthly_income=20_000,
            purchase_amount=2_000,
        )
        assert out["recommendation"] == "NOT_RECOMMENDED"
        assert out["small_purchase"] is False
        assert out["emergency_after"] < 3


class TestFinancialDecisionEdgeExpensesZero:
    def test_zero_expenses_returns_not_recommended(self):
        out = evaluate_purchase_decision(
            total_savings=10_000,
            monthly_expenses=0,
            monthly_income=50_000,
            purchase_amount=100,
        )
        assert out["recommendation"] == "NOT_RECOMMENDED"
        assert out["emergency_before"] == 0.0
        assert out["emergency_after"] == 0.0


class TestInsufficientSavings:
    def test_zero_savings_insufficient_data(self):
        out = evaluate_purchase_decision(
            total_savings=0,
            monthly_expenses=40_000,
            monthly_income=60_000,
            purchase_amount=100,
        )
        assert out["recommendation"] == "INSUFFICIENT_DATA"
