from fastapi import FastAPI, HTTPException, BackgroundTasks, Depends, status, UploadFile, File
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from pydantic import BaseModel, Field, field_validator, ConfigDict
from typing import List, Dict, Any, Optional
import json
import os
import logging
from datetime import timedelta
from dotenv import load_dotenv

import models
import auth
from database import engine, Base, get_db
from agents import graph
from langchain_core.messages import HumanMessage

load_dotenv()

# Setup logging
logging.basicConfig(level=logging.INFO, format='%(message)s')
logger = logging.getLogger("Main")

from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="AI Money Mentor API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# DB Initialization
@app.on_event("startup")
async def startup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

# Pydantic Schemas
class UserCreate(BaseModel):
    email: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class UserFinancialData(BaseModel):
    age: int
    income: float
    expenses: float
    savings: float  # Total liquid bank balance (NOT monthly surplus income−expenses)
    debt: Optional[float] = 0.0
    currency: Optional[str] = "USD"

class ChatRequest(BaseModel):
    message: str
    """Client form + analysis snapshot sent each message (stateless context)."""
    context: Optional[Dict[str, Any]] = None


MENTOR_SYSTEM_PROMPT = """You are Money Mentor's expert personal-finance coach for India-focused salaried users.

RULES:
- HYPER CONCISE — no long essays. Prefer tight bullets, numbers, or comma-separated lists when asked for lists.
- Every answer MUST use CURRENT FINANCIAL CONTEXT (JSON below) as the source of truth for this message.
- Copy-paste friendly when the user wants line items, steps, or fund/action lists.
- If critical data is missing from context, say what is missing in one short line — do not invent numbers.
- No generic career or life advice unrelated to money."""


def _build_mentor_context_for_llm(
    profile: models.FinancialProfile, client_ctx: Optional[Dict[str, Any]]
) -> Dict[str, Any]:
    merged: Dict[str, Any] = {
        "age": profile.age,
        "monthly_income": profile.income,
        "monthly_expenses": profile.expenses,
        "savings": profile.savings,
        "debt": float(profile.debt or 0),
        "currency": profile.currency or "INR",
        "health_score_db": (profile.analysis_data or {}).get("health_score"),
        "recommendations_db": profile.recommendations,
    }
    if client_ctx:
        snap = client_ctx.get("form_snapshot")
        if isinstance(snap, dict):
            field_map = {
                "age": "age",
                "income": "monthly_income",
                "expenses": "monthly_expenses",
                "savings": "savings",
                "debt": "debt",
                "currency": "currency",
            }
            for form_key, merged_key in field_map.items():
                if form_key in snap and snap[form_key] is not None:
                    merged[merged_key] = snap[form_key]
            if snap.get("financial_goals") is not None:
                merged["financial_goals"] = snap["financial_goals"]
        st = client_ctx.get("analysis_status")
        if st is not None:
            merged["analysis_status"] = st
        live = client_ctx.get("analysis_snapshot")
        if live is not None:
            merged["analysis_live"] = live
    if "analysis_status" not in merged:
        merged["analysis_status"] = "UNKNOWN"
    if "analysis_live" not in merged:
        if profile.analysis_data or profile.recommendations:
            merged["analysis_live"] = {
                "health_score": (profile.analysis_data or {}).get("health_score"),
                "recommendations": profile.recommendations,
            }
    return merged

# Auth Routes
@app.post("/signup")
@app.post("/api/auth/register") # Backward compatibility
async def register(user_data: UserCreate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(models.User).where(models.User.email == user_data.email))
    if result.scalars().first():
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed_pwd = auth.get_password_hash(user_data.password)
    from datetime import datetime
    new_user = models.User(
        email=user_data.email,
        hashed_password=hashed_pwd,
        created_at={"timestamp": datetime.utcnow().isoformat()},
        is_onboarded=False,
    )
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)
    
    access_token = auth.create_access_token(data={"sub": str(new_user.id)})
    return {
        "access_token": access_token,
        "message": "User created",
        "is_onboarded": new_user.is_onboarded,
    }

@app.post("/login")
@app.post("/api/auth/token") # Backward compatibility
async def login(user_data: UserCreate, db: AsyncSession = Depends(get_db)):
    # Standardizing on JSON input for /login as per 'Lightweight' requirement
    result = await db.execute(select(models.User).where(models.User.email == user_data.email))
    user = result.scalars().first()
    if not user or not auth.verify_password(user_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    
    access_token = auth.create_access_token(data={"sub": str(user.id)})
    return {
        "access_token": access_token,
        "is_onboarded": user.is_onboarded,
    }

@app.patch("/api/user/onboarded")
async def mark_onboarded(
    current_user: models.User = Depends(auth.get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Mark the current user as having completed onboarding."""
    result = await db.execute(select(models.User).where(models.User.id == current_user.id))
    user = result.scalars().first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.is_onboarded = True
    await db.commit()
    return {"is_onboarded": True}

# core Analysis flow
async def run_analysis_pipeline(user_id: int, data: UserFinancialData, db_session_factory):
    """Background task to run the LangGraph pipeline and persist results."""
    logger.info(f"⚡ [run_analysis_pipeline] Background job for User ID {user_id} triggered!")
    
    try:
        # STEP 1: Persist 'Skeleton' Profile Immediately
        async with db_session_factory() as db:
            user_result = await db.execute(select(models.FinancialProfile).where(models.FinancialProfile.user_id == user_id))
            profile = user_result.scalars().first()
            
            if profile:
                profile.age = data.age
                profile.income = data.income
                profile.expenses = data.expenses
                profile.savings = data.savings
                profile.debt = data.debt
                profile.currency = data.currency
            else:
                profile = models.FinancialProfile(
                    user_id=user_id,
                    age=data.age,
                    income=data.income,
                    expenses=data.expenses,
                    savings=data.savings,
                    debt=data.debt,
                    currency=data.currency,
                    analysis_data={"status": "PROCESSING"}
                )
                db.add(profile)
            
            user_row = await db.execute(select(models.User).where(models.User.id == user_id))
            user_obj = user_row.scalars().first()
            if user_obj:
                user_obj.total_savings = float(data.savings)
            await db.commit()
            logger.info(f"💾 [run_analysis_pipeline] Skeleton profile persisted for User {user_id} (total_savings synced on users).")

        # STEP 2: Trigger AI Analysis
        initial_state = {
            "messages": [],
            "user_data": data.dict(),
            "analysis": None,
            "recommendation": None
        }
        result = await graph.ainvoke(initial_state)
        
        # STEP 3: Enrich Profile with AI Results
        analysis_json = {
            "health_score": result["analysis"].health_score,
            "fire_status": result["analysis"].dict()
        } if result.get("analysis") else None
        rec_json = result["recommendation"].dict() if result.get("recommendation") else None
        impact_json = result["impact"].dict() if "impact" in result else None
        
        async with db_session_factory() as db:
            user_result = await db.execute(select(models.FinancialProfile).where(models.FinancialProfile.user_id == user_id))
            profile = user_result.scalars().first()
            
            if profile:
                profile.analysis_data = analysis_json
                profile.recommendations = rec_json
                profile.impact_data = impact_json
                await db.commit()
                logger.info(f"✅ [run_analysis_pipeline] AI analysis enriched for User {user_id}.")

    except Exception as e:
        logger.error(f"❌ [run_analysis_pipeline] Failed: {str(e)}")

@app.post("/api/analyze")
async def analyze_financials(
    data: UserFinancialData, 
    background_tasks: BackgroundTasks,
    current_user: models.User = Depends(auth.get_current_user)
):
    # Trigger Background Task
    from database import AsyncSessionLocal
    background_tasks.add_task(run_analysis_pipeline, current_user.id, data, AsyncSessionLocal)
    
    return {
        "status": "PROCESSING",
        "message": "🤖 AI is analyzing your financial profile and drafting your strategy... (approx 30s)"
    }

def _profile_snapshot(profile: models.FinancialProfile) -> dict:
    sav = profile.savings
    return {
        "age": profile.age,
        "income": profile.income,
        "expenses": profile.expenses,
        "savings": sav,
        "total_savings": sav,
        "debt": float(profile.debt or 0.0),
        "currency": profile.currency or "USD",
    }

@app.get("/api/analyze/status")
async def get_analysis_status(current_user: models.User = Depends(auth.get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(models.FinancialProfile).where(models.FinancialProfile.user_id == current_user.id))
    profile = result.scalars().first()
    
    logger.info(f"📊 [get_analysis_status] User {current_user.id} - Profile exists: {profile is not None}")
    
    if not profile:
        return {"status": "NO_PROFILE", "profile": None, "data": None}
    
    snapshot = _profile_snapshot(profile)
    
    if not profile.analysis_data or profile.analysis_data.get("status") == "PROCESSING":
        return {"status": "PROCESSING", "profile": snapshot, "data": None}
        
    # ── SIP repair: if stored monthly_sip is 0 but surplus is positive, patch it ──
    rec = profile.recommendations or {}
    stored_sip = float(rec.get("monthly_sip", 0))
    income    = float(profile.income or 0)
    expenses  = float(profile.expenses or 0)
    surplus   = income - expenses

    if stored_sip == 0 and surplus > 0:
        # Heuristic: 35% of surplus or 20% of income, whichever is lower
        repaired_sip = round(min(surplus * 0.35, income * 0.2), 0)
        rec = dict(rec)  # don't mutate the stored object
        rec["monthly_sip"] = repaired_sip
        if not rec.get("strategy_type"):
            rec["strategy_type"] = "Equity SIP Growth"
        if not rec.get("reasoning"):
            rec["reasoning"] = "Positive surplus — systematic SIP from surplus while building a 6-month emergency fund."
        logger.info(
            "[get_analysis_status] Patched monthly_sip: 0 → %.0f (surplus=%.0f, income=%.0f)",
            repaired_sip, surplus, income,
        )

    return {
        "status": "COMPLETED",
        "profile": snapshot,
        "data": {
            "health_score": profile.analysis_data["health_score"],
            "fire_status": profile.analysis_data["fire_status"],
            "investment_recommendation": rec,
            "impact_metrics": profile.impact_data
        }
    }


class DecisionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    income: float = Field(..., ge=0)
    expenses: float = Field(..., gt=0, description="Monthly expenses; must be > 0 for runway months")
    savings: float = Field(..., ge=0, description="Total savings only (maps to total_savings)")
    debt: float = Field(..., ge=0)
    purchase_amount: float = Field(..., ge=0)

    @field_validator("income", "expenses", "savings", "debt", "purchase_amount", mode="before")
    @classmethod
    def validate_numeric_only(cls, v):
        # Reject numeric strings like "50000"; require real JSON numbers.
        if isinstance(v, bool) or not isinstance(v, (int, float)):
            raise ValueError("Must be a number")
        return float(v)

    @property
    def total_savings(self) -> float:
        # Compatibility alias: upstream sends `savings`, domain logic uses total_savings.
        return self.savings


def _format_currency(amount: float, currency_code: str = "INR") -> str:
    symbol_map = {"INR": "₹", "USD": "$", "EUR": "€"}
    symbol = symbol_map.get((currency_code or "").upper(), f"{currency_code} ")
    return f"{symbol}{amount:,.0f}"


@app.post("/api/decision")
async def get_financial_decision(
    request: DecisionRequest,
    current_user: models.User = Depends(auth.get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Purchase analysis: accepts JSON { income, expenses, savings, debt, purchase_amount },
    runs `evaluate_purchase_decision`, returns structured JSON.
    """
    result = await db.execute(select(models.FinancialProfile).where(models.FinancialProfile.user_id == current_user.id))
    profile = result.scalars().first()

    if not profile:
        raise HTTPException(status_code=400, detail="Please complete onboarding first")

    profile_savings = float(profile.savings or 0)
    req_savings = float(request.savings)
    # Prefer persisted total savings (financial_profiles.savings) — never derive from income−expenses.
    total_savings = profile_savings if profile_savings > 0 else req_savings

    surplus = float(request.income) - float(request.expenses)
    input_payload = {
        "income": request.income,
        "expenses": request.expenses,
        "savings_request": req_savings,
        "savings_profile_db": profile_savings,
        "savings_resolved": total_savings,
        "debt": request.debt,
        "purchase_amount": request.purchase_amount,
        "monthly_surplus_income_minus_expenses": surplus,
    }
    logger.info(
        "[purchase_analysis] INPUT user_id=%s %s",
        current_user.id,
        json.dumps(input_payload, default=str),
    )
    if surplus > 0 and abs(req_savings - surplus) <= max(1.0, 0.005 * abs(surplus)):
        logger.warning(
            "[purchase_analysis] WARNING: request savings (%.2f) ≈ monthly surplus (%.2f). "
            "Ensure client sends total bank balance, not (income − expenses).",
            req_savings,
            surplus,
        )

    from tools.financial_decision import evaluate_purchase_decision

    try:
        out = evaluate_purchase_decision(
            total_savings=total_savings,
            monthly_expenses=request.expenses,
            monthly_income=request.income,
            purchase_amount=request.purchase_amount,
        )

        rec = out["recommendation"]
        if rec == "INSUFFICIENT_DATA":
            decision = "Insufficient Data"
            reason = out.get(
                "reason",
                "Add your total liquid savings (bank + liquid funds) on the dashboard and save your profile.",
            )
            action = "Update profile with full savings balance, then run analysis again."
            impact_level = out["impact"]
            return {
                "ok": False,
                "recommendation": rec,
                "decision": decision,
                "reason": reason,
                "action": action,
                "before_months": 0.0,
                "after_months": 0.0,
                "emergency_before": 0.0,
                "emergency_after": 0.0,
                "impact": impact_level,
                "small_purchase": False,
                "purchase_amount": request.purchase_amount,
                "total_savings": total_savings,
                "debt": request.debt,
                "currency": profile.currency or "INR",
                "savings_source": "profile" if profile_savings > 0 else "request",
            }
        if rec == "SAFE":
            decision = "Affordable"
            reason = (
                f"Emergency runway after purchase: {out['after_months']:.1f} months "
                f"(from {out['before_months']:.1f} months). "
                + ("Small purchase vs income (<5%). " if out.get("small_purchase") else "")
                + "Within acceptable range."
            )
            action = "You can proceed if this fits your monthly cash-flow plan."
        elif rec == "RISKY":
            decision = "Risky"
            reason = (
                f"Emergency runway after purchase falls to {out['after_months']:.1f} months "
                f"(target comfort zone is typically >6 months). "
                f"Before: {out['before_months']:.1f} months."
            )
            action = "Consider delaying, reducing the purchase, or topping up savings first."
        else:
            decision = "Not Recommended"
            cc = profile.currency or "INR"
            reason = (
                f"Emergency runway after purchase would be {out['after_months']:.1f} months "
                f"(below 3 months). Total savings {_format_currency(total_savings, cc)} vs purchase {_format_currency(request.purchase_amount, cc)}."
            )
            action = "Do not proceed until you rebuild liquidity or shrink the purchase size."

        impact_level = out["impact"]

        response_body: Dict[str, Any] = {
            "ok": True,
            "recommendation": rec,
            "summary":        out.get("summary", rec),
            "explanation":    out.get("explanation", reason),
            "next_step":      out.get("next_step", action),
            "decision": decision,
            "reason": reason,
            "action": action,
            "before":         out.get("before", out["before_months"]),
            "after":          out.get("after",  out["after_months"]),
            "before_months":  out["before_months"],
            "after_months":   out["after_months"],
            "emergency_before": out["emergency_before"],
            "emergency_after":  out["emergency_after"],
            "impact": impact_level,
            "small_purchase": out.get("small_purchase", False),
            "low_savings":    out.get("low_savings", False),
            "warning":        out.get("warning"),
            "savings_warning": out.get("savings_warning"),
            "purchase_amount": request.purchase_amount,
            "total_savings": total_savings,
            "debt": request.debt,
            "currency": profile.currency or "INR",
            "savings_source": "profile" if profile_savings > 0 else "request",
            "amount_extracted": request.purchase_amount,
            "currency_extracted": profile.currency or "INR",
            "legacy_impact": {
                "remaining_savings": total_savings - request.purchase_amount,
                "emergency_fund_status": "Secure" if rec == "SAFE" else ("Caution" if rec == "RISKY" else "At Risk"),
            },
        }

        logger.info(
            "[purchase_analysis] OUTPUT user_id=%s %s",
            current_user.id,
            json.dumps(response_body, default=str),
        )
        return response_body

    except HTTPException:
        raise
    except Exception as e:
        logger.exception(
            "[purchase_analysis] FAILED user_id=%s input=%s error=%s",
            current_user.id,
            json.dumps(input_payload, default=str),
            str(e),
        )
        raise HTTPException(
            status_code=500,
            detail="Purchase analysis failed. Please try again.",
        ) from e

@app.post("/api/chat")
async def chat_with_mentor(
    request: ChatRequest, 
    current_user: models.User = Depends(auth.get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(models.FinancialProfile).where(models.FinancialProfile.user_id == current_user.id))
    profile = result.scalars().first()
    
    if not profile:
        raise HTTPException(status_code=400, detail="Please complete onboarding first")

    merged_ctx = _build_mentor_context_for_llm(profile, request.context)
    ctx_json = json.dumps(merged_ctx, default=str, ensure_ascii=False)
    prompt = (
        f"{MENTOR_SYSTEM_PROMPT}\n\n"
        f"CURRENT FINANCIAL CONTEXT (JSON):\n{ctx_json}\n\n"
        f"USER MESSAGE:\n{request.message}"
    )
    
    try:
        from tools.llm_factory import get_llm_response
        response_text = await get_llm_response(prompt)
        return {
            "response": response_text,
            "status": "SUCCESS"
        }
    except Exception as e:
        logger.error(f"❌ [chat_with_mentor] Failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


# --- Hackathon PS feature APIs (FIRE, 6-dim health, life events, tax, couples, MF x-ray) ---
from tools import ps_engine

class LifeEventRequest(BaseModel):
    event_type: str  # bonus, inheritance, marriage, baby, job_change, other
    details: str = ""
    amount_inr: Optional[float] = None

class TaxCompareRequest(BaseModel):
    gross_annual: float
    deduction_80c: float = 150000
    deduction_80d: float = 25000
    hra_exempt: float = 0
    nps_80ccd: float = 50000

class CouplesPlanRequest(BaseModel):
    income_a: float
    income_b: float
    monthly_rent: float = 0
    hra_received_a: float = 0
    nps_employee_a: float = 0
    nps_employee_b: float = 0

@app.get("/api/ps/health-dimensions")
async def ps_health_dimensions(
    current_user: models.User = Depends(auth.get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(models.FinancialProfile).where(models.FinancialProfile.user_id == current_user.id))
    profile = result.scalars().first()
    if not profile:
        raise HTTPException(status_code=400, detail="Complete your financial profile on the dashboard first.")
    out = ps_engine.six_dimension_health(
        profile.age or 30,
        profile.income or 0,
        profile.expenses or 0,
        profile.savings or 0,
        float(profile.debt or 0),
    )
    return out

@app.get("/api/ps/fire-roadmap")
async def ps_fire_roadmap(
    current_user: models.User = Depends(auth.get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(models.FinancialProfile).where(models.FinancialProfile.user_id == current_user.id))
    profile = result.scalars().first()
    if not profile or not profile.recommendations:
        raise HTTPException(status_code=400, detail="Run AI analysis on the dashboard first.")
    rec = profile.recommendations or {}
    monthly_sip = float(rec.get("monthly_sip", 0))

    # ── SIP repair: same logic as /api/analyze/status ─────────────────────────
    income   = float(profile.income or 0)
    expenses = float(profile.expenses or 0)
    surplus  = income - expenses
    if monthly_sip == 0 and surplus > 0:
        monthly_sip = round(min(surplus * 0.35, income * 0.2), 0)
        logger.info(
            "[ps_fire_roadmap] Patched monthly_sip: 0 → %.0f (surplus=%.0f)",
            monthly_sip, surplus,
        )
    # ─────────────────────────────────────────────────────────────────────────

    roadmap = ps_engine.fire_monthly_roadmap(
        profile.age or 30,
        profile.income or 0,
        profile.expenses or 0,
        profile.savings or 0,
        monthly_sip,
        currency=profile.currency or "INR",
    )
    return roadmap


@app.post("/api/ps/life-event")
async def ps_life_event(
    body: LifeEventRequest,
    current_user: models.User = Depends(auth.get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(models.FinancialProfile).where(models.FinancialProfile.user_id == current_user.id))
    profile = result.scalars().first()
    if not profile:
        raise HTTPException(status_code=400, detail="Complete your financial profile first.")
    from tools.llm_factory import get_llm_response
    amt = f" Amount context: ₹{body.amount_inr:,.0f}." if body.amount_inr else ""
    prompt = (
        "You are an India-focused CFP. Life event advice must reference tax bracket implications, "
        "portfolio rebalancing, emergency fund, insurance, and goal SIP adjustments.\n\n"
        f"Event: {body.event_type}. Details: {body.details}.{amt}\n"
        f"User: age {profile.age}, income {profile.income}/mo, expenses {profile.expenses}, "
        f"savings {profile.savings}, debt {profile.debt}.\n"
        "Respond with sections: **Immediate actions**, **Tax & payroll**, **Investments**, **Insurance**, **Next 90 days**."
    )
    try:
        text = await get_llm_response(prompt)
        return {"advice": text, "event_type": body.event_type}
    except Exception as e:
        logger.error(f"life-event: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/ps/tax/compare")
async def ps_tax_compare(body: TaxCompareRequest):
    return ps_engine.compare_tax_regimes_india(
        body.gross_annual,
        deduction_80c=body.deduction_80c,
        deduction_80d=body.deduction_80d,
        hra_exempt=body.hra_exempt,
        nps_80ccd=body.nps_80ccd,
    )

@app.post("/api/ps/couples/plan")
async def ps_couples_plan(body: CouplesPlanRequest):
    return ps_engine.couples_planner_hints(
        body.income_a,
        body.income_b,
        monthly_rent=body.monthly_rent,
        hra_received_a=body.hra_received_a,
        nps_employee_a=body.nps_employee_a,
        nps_employee_b=body.nps_employee_b,
    )

@app.post("/api/portfolio/xray")
async def portfolio_xray(
    file: Optional[UploadFile] = File(None),
    current_user: models.User = Depends(auth.get_current_user),
):
    fname = file.filename if file else None
    size = 0
    if file:
        content = await file.read()
        size = len(content)
    return ps_engine.mf_portfolio_xray_demo(fname, size)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
