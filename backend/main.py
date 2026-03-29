from fastapi import FastAPI, HTTPException, BackgroundTasks, Depends, status, UploadFile, File
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from pydantic import BaseModel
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
    savings: float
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
            
            await db.commit()
            logger.info(f"💾 [run_analysis_pipeline] Skeleton profile persisted for User {user_id}.")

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
    return {
        "age": profile.age,
        "income": profile.income,
        "expenses": profile.expenses,
        "savings": profile.savings,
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
        
    return {
        "status": "COMPLETED",
        "profile": snapshot,
        "data": {
            "health_score": profile.analysis_data["health_score"],
            "fire_status": profile.analysis_data["fire_status"],
            "investment_recommendation": profile.recommendations,
            "impact_metrics": profile.impact_data
        }
    }

class DecisionRequest(BaseModel):
    query: str

@app.post("/api/decision")
async def get_financial_decision(
    request: DecisionRequest,
    current_user: models.User = Depends(auth.get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(models.FinancialProfile).where(models.FinancialProfile.user_id == current_user.id))
    profile = result.scalars().first()
    
    if not profile:
        raise HTTPException(status_code=400, detail="Please complete onboarding first")

    # 1. AI Extraction (Extract amount from query)
    from langchain_openai import ChatOpenAI
    from langchain_core.prompts import ChatPromptTemplate
    from pydantic import Field
    
    class ExtractedAmount(BaseModel):
        amount: float = Field(description="The numeric value of the purchase mentioned")
        currency: str = Field(description="The currency code or symbol")

    llm = ChatOpenAI(model="gpt-4o", temperature=0)
    structured_llm = llm.with_structured_output(ExtractedAmount)
    
    prompt = ChatPromptTemplate.from_template(
        "Extract the purchase amount and currency from this financial query: {query}"
    )
    chain = prompt | structured_llm
    
    try:
        extraction = await chain.ainvoke({"query": request.query})
        purchase_amount = extraction.amount
        
        # 2. Rule-Based Logic
        total_savings = profile.savings
        monthly_expenses = profile.expenses
        emergency_fund_target = 6 * monthly_expenses
        
        reasons = []
        is_affordable = True
        
        # Rule 1: 50% Savings Check
        if purchase_amount > 0.5 * total_savings:
            is_affordable = False
            reasons.append(f"This purchase exceeds 50% of your total savings ({profile.currency} {total_savings}).")
            
        # Rule 2: Emergency Fund Check
        remaining_savings = total_savings - purchase_amount
        if remaining_savings < emergency_fund_target:
            is_affordable = False
            months_covered = remaining_savings / monthly_expenses if monthly_expenses > 0 else 0
            reasons.append(f"Your emergency runway would drop to {months_covered:.1f} months (minimum 6 required).")
            
        if is_affordable:
            decision = "Affordable"
            reason = "This purchase fits within your safety margins and doesn't compromise your 6-month emergency fund."
        else:
            decision = "Not Recommended"
            reason = " ".join(reasons)
            
        return {
            "decision": decision,
            "reason": reason,
            "amount_extracted": purchase_amount,
            "currency_extracted": extraction.currency,
            "impact": {
                "remaining_savings": remaining_savings,
                "emergency_fund_status": "Secure" if is_affordable else "At Risk"
            }
        }
        
    except Exception as e:
        logger.error(f"❌ [get_financial_decision] Failed: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to analyze decision. Please try again.")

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
