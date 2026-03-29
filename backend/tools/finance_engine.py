import numpy as np

def calculate_health_score(income, expenses, savings, debt):
    """
    Calculates a financial health score from 0-100.
    """
    if income <= 0:
        return 0
    
    # Handle negative delta (expenses > income)
    savings_delta = income - expenses
    savings_rate = savings_delta / income
    
    # Savings rate score (Penalize heavily if negative)
    if savings_rate < 0:
        sr_score = max(0, 20 + (savings_rate * 50)) # 20 base, drops fast
    else:
        sr_score = min(100, max(0, savings_rate * 200)) # 50% savings rate = 100
    
    # Debt-to-income score
    dti_ratio = debt / income
    dti_score = max(0, 100 - (dti_ratio * 200)) # 50% DTI = 0
    
    # Emergency fund score (assuming 6 months is ideal)
    ef_ideal = expenses * 6
    if ef_ideal <= 0:
        ef_score = 100 if savings > 0 else 0
    else:
        ef_score = min(100, (savings / ef_ideal) * 100)
    
    final_score = (sr_score * 0.4) + (dti_score * 0.3) + (ef_score * 0.3)
    return round(final_score, 2)

def calculate_fire_status(age, income, expenses, current_savings, expected_return=0.07, inflation=0.03):
    """
    Calculates years to retirement based on the 4% rule.
    """
    annual_expenses = expenses * 12
    target_corpus = annual_expenses * 25 # 4% rule
    
    real_return = expected_return - inflation
    monthly_savings = income - expenses
    
    if monthly_savings <= 0:
        return {"years_to_fire": float('inf'), "target_corpus": target_corpus}
    
    # Future Value formula to solve for n: FV = P * ((1+r)^n - 1) / r + PV * (1+r)^n
    # This is a bit complex to solve for n directly with monthly contributions, 
    # so we use a simple iterative approach for accuracy.
    
    years = 0
    corpus = current_savings
    while corpus < target_corpus and years < 100:
        corpus = corpus * (1 + real_return) + (monthly_savings * 12)
        years += 1
        
    return {
        "years_to_fire": years,
        "target_corpus": round(target_corpus, 2),
        "current_corpus": round(corpus, 2),
        "fire_age": age + years
    }

def calculate_sip_projections(monthly_investment, years, expected_return=0.12):
    """
    Calculates future wealth from SIP.
    """
    r = expected_return / 12
    n = years * 12
    
    # SIP Formula: FV = P * [((1 + r)^n - 1) / r] * (1 + r)
    future_value = monthly_investment * (((1 + r)**n - 1) / r) * (1 + r)
    
    total_invested = monthly_investment * n
    wealth_gained = future_value - total_invested
    
    return {
        "future_value": round(future_value, 2),
        "total_invested": round(total_invested, 2),
        "wealth_gained": round(wealth_gained, 2)
    }

def calculate_emergency_fund(expenses):
    """
    Calculates recommended emergency fund.
    """
    return {
        "starter": round(expenses * 3, 2),
        "standard": round(expenses * 6, 2),
        "bulletproof": round(expenses * 12, 2)
    }
