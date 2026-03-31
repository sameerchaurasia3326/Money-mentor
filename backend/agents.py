from typing import TypedDict, List, Dict, Any, Optional
import json
import re
import logging
import math
from pydantic import BaseModel, Field
from langgraph.graph import StateGraph, END
from tools.llm_factory import get_llm
from langchain_core.messages import BaseMessage, HumanMessage, AIMessage
from tools import finance_engine

logger = logging.getLogger("Agents")

# Structured Output Schemas
class FinancialAnalysis(BaseModel):
    health_score: float
    years_to_fire: int
    summary: str

class InvestmentStrategy(BaseModel):
    strategy_type: str
    monthly_sip: float
    reasoning: str

class ImpactMetrics(BaseModel):
    annual_savings_improvement: float
    projected_wealth_30y: float
    savings_rate_improvement: float # Percentage point increase

class AgentState(TypedDict):
    messages: List[BaseMessage]
    user_data: Dict[str, Any]
    analysis: Optional[FinancialAnalysis]
    recommendation: Optional[InvestmentStrategy]
    impact: Optional[ImpactMetrics]

async def profile_analyzer_node(state: AgentState):
    """Processes user data and generates a financial health summary."""
    user_data = state["user_data"]
    logger.info("⚡ [profile_analyzer] Node triggered!")
    
    health_score = finance_engine.calculate_health_score(
        user_data["income"], user_data["expenses"], user_data["savings"], user_data.get("debt", 0)
    )
    fire_status = finance_engine.calculate_fire_status(
        user_data["age"], user_data["income"], user_data["expenses"], user_data["savings"]
    )
    ytf = fire_status["years_to_fire"]
    ytf_int = 999 if (isinstance(ytf, float) and math.isinf(ytf)) else int(ytf)
    
    analysis = FinancialAnalysis(
        health_score=health_score,
        years_to_fire=ytf_int,
        summary=f"Your health score is {health_score}/100. You are {ytf_int if ytf_int < 900 else 'many'} years away from FIRE."
    )
    
    state["analysis"] = analysis
    return state

def _heuristic_investment_strategy(user_data: Dict[str, Any]) -> InvestmentStrategy:
    """Deterministic fallback when LLM has no structured output (e.g. Ollama ChatOllama)."""
    income = float(user_data.get("income") or 0)
    expenses = float(user_data.get("expenses") or 0)
    sav = float(user_data.get("savings") or 0)
    surplus = income - expenses
    if surplus <= 0:
        return InvestmentStrategy(
            strategy_type="Recovery / Survival Mode",
            monthly_sip=0.0,
            reasoning="Monthly surplus is not positive — cut expenses and stabilize debt before starting SIPs.",
        )
    if sav <= 0:
        step = min(surplus * 0.5, expenses, surplus)
        return InvestmentStrategy(
            strategy_type="Starter Emergency Fund",
            monthly_sip=round(step, 0),
            reasoning="Zero savings — route half of surplus toward a starter emergency buffer (≈1 month expenses) first.",
        )
    sip = min(surplus * 0.35, income * 0.2)
    return InvestmentStrategy(
        strategy_type="Equity SIP Growth",
        monthly_sip=round(sip, 0),
        reasoning="Positive runway — systematic SIP from surplus while keeping 6-month expense cover as goal.",
    )


async def strategy_generator_node(state: AgentState):
    """Generates investment strategy; uses structured output when supported (OpenAI etc.), else JSON or heuristic."""
    logger.info("⚡ [strategy_generator] Node triggered!")
    user_data = state["user_data"]
    
    income = float(user_data.get("income") or 0)
    expenses = float(user_data.get("expenses") or 0)
    surplus = income - expenses
    sip_floor = round(min(surplus * 0.35, income * 0.2), 0) if surplus > 0 else 0

    prompt = (
        f"Analyze this user's financial data: {user_data}.\n"
        f"Monthly surplus (income - expenses) = {surplus:.0f}.\n"
        "Rules:\n"
        "- If surplus <= 0: strategy_type='Recovery / Survival Mode', monthly_sip=0.\n"
        f"- If surplus > 0: monthly_sip MUST be > 0. Suggested minimum: {sip_floor:.0f} (35% of surplus or 20% of income, whichever is lower).\n"
        "- If savings are zero: strategy_type='Starter Emergency Fund', monthly_sip = half of surplus.\n"
        "- NEVER return monthly_sip=0 when surplus is positive.\n"
        "Return a precise strategy_type and monthly_sip as a number (not 0 if surplus > 0)."
    )
    
    llm = get_llm()
    recommendation: Optional[InvestmentStrategy] = None
    
    try:
        structured = llm.with_structured_output(InvestmentStrategy)
        recommendation = await structured.ainvoke(prompt)
    except Exception as e:
        logger.warning(f"[strategy_generator] structured output failed ({e}); trying plain JSON from model")
        try:
            json_prompt = (
                prompt
                + "\n\nReply with ONLY a JSON object, no markdown: "
                '{"strategy_type": "<short label>", "monthly_sip": <number>, "reasoning": "<one sentence>"}'
            )
            raw = await llm.ainvoke(json_prompt)
            text = raw.content if hasattr(raw, "content") else str(raw)
            m = re.search(r"\{[\s\S]*\}", text)
            if m:
                recommendation = InvestmentStrategy.model_validate_json(m.group())
            else:
                recommendation = None
        except Exception as e2:
            logger.warning(f"[strategy_generator] JSON path failed ({e2})")
            recommendation = None
        
        if recommendation is None:
            recommendation = _heuristic_investment_strategy(user_data)
            logger.info("[strategy_generator] Using heuristic InvestmentStrategy (Ollama / local friendly)")

    # ── Sanity guard: LLM said SIP=0 but user has positive surplus → override ──
    if recommendation is not None and recommendation.monthly_sip == 0 and surplus > 0:
        logger.warning(
            "[strategy_generator] LLM returned monthly_sip=0 despite surplus=%.0f — overriding with heuristic",
            surplus,
        )
        heuristic = _heuristic_investment_strategy(user_data)
        recommendation = InvestmentStrategy(
            strategy_type=recommendation.strategy_type,  # keep LLM's strategy label
            monthly_sip=heuristic.monthly_sip,           # use heuristic's SIP amount
            reasoning=recommendation.reasoning,
        )

    state["recommendation"] = recommendation
    return state

async def impact_evaluator_node(state: AgentState):
    """Calculates the tangible financial benefit of the recommended strategy."""
    logger.info("⚡ [impact_evaluator] Node triggered!")
    user_data = state["user_data"]
    rec = state["recommendation"]
    
    income = user_data["income"]
    current_monthly_savings = max(0, income - user_data["expenses"])
    recommended_sip = rec.monthly_sip
    
    # 1. Annual Savings Improvement
    monthly_diff = recommended_sip - current_monthly_savings
    annual_improvement = monthly_diff * 12
    
    # 2. Savings Rate Improvement (Percentage Points)
    current_rate = (current_monthly_savings / income) * 100 if income > 0 else 0
    new_rate = (recommended_sip / income) * 100 if income > 0 else 0
    rate_delta = new_rate - current_rate
    
    # 3. 30Y Projected Wealth (FV of SIP at 12% annually)
    # FV = P * [((1 + r)^n - 1) / r] * (1 + r)
    r = 0.12 / 12 # Monthly rate
    n = 30 * 12    # Months
    projected_wealth = recommended_sip * (((1 + r)**n - 1) / r) * (1 + r)
    
    state["impact"] = ImpactMetrics(
        annual_savings_improvement=max(0, annual_improvement),
        projected_wealth_30y=projected_wealth,
        savings_rate_improvement=max(0, rate_delta)
    )
    return state

async def advisor_chat_node(state: AgentState):
    """Answers user queries based on analysis and recommendation with high quantitative precision."""
    logger.info("⚡ [advisor_chat] Node triggered!")
    
    # We use a standard LLM call here to allow for more natural conversational flow,
    # but with heavy system prompting for persona enforcement.
    llm = get_llm()
    
    user_data = state['user_data']
    analysis = state['analysis']
    recommendation = state['recommendation']
    impact = state.get('impact')
    
    system_prompt = (
        "You are a Senior Financial Advisor for the AI Money Mentor platform. "
        "Your goal is to provide elite, data-driven financial guidance. "
        "\n\nUSER PROFILE:\n"
        f"- Age: {user_data.get('age')}\n"
        f"- Monthly Income: {user_data.get('income')}\n"
        f"- Monthly Expenses: {user_data.get('expenses')}\n"
        f"- Total Savings: {user_data.get('savings')}\n"
        f"- Financial Health Score: {analysis.health_score if analysis else 'N/A'}/100\n"
        f"- Years to FIRE: {analysis.years_to_fire if analysis else 'N/A'}\n"
        "\nSTRATEGIC RECOMMENDATION:\n"
        f"- Target Monthly SIP: {recommendation.monthly_sip if recommendation else 'N/A'}\n"
        f"- Strategy Type: {recommendation.strategy_type if recommendation else 'N/A'}\n"
        "\nESTIMATED IMPACT:\n"
        f"- Annual Savings Boost: {impact.annual_savings_improvement if impact else 'N/A'}\n"
        f"- 30Y Project Wealth: {impact.projected_wealth_30y if impact else 'N/A'}\n"
        "\nSTRICT RULES:\n"
        "1. ALWAYS use the user's specific numbers in your response.\n"
        "2. JUSTIFY every piece of advice with numeric reasoning (e.g., 'By saving X, you reach Y in Z years').\n"
        "3. provide ACTIONABLE NEXT STEPS for every query.\n"
        "4. DO NOT be generic. If a user asks 'Can I afford X?', calculate the impact on their 6-month emergency fund.\n"
        "5. Format your response into: **Analysis**, **Reasoning**, and **Action Plan**."
    )
    
    messages = [
        {"role": "system", "content": system_prompt},
        * [{"role": "user" if isinstance(m, HumanMessage) else "assistant", "content": m.content} for m in state["messages"]]
    ]
    
    from tools.llm_factory import get_llm_response
    response_text = await get_llm_response(system_prompt + "\n\nUser Messages:\n" + "\n".join([m.content for m in state["messages"]]))
    
    state["messages"].append(AIMessage(content=response_text))
    return state

# Define the graph
builder = StateGraph(AgentState)
builder.add_node("analyzer", profile_analyzer_node)
builder.add_node("strategist", strategy_generator_node)
builder.add_node("impact", impact_evaluator_node)
builder.add_node("advisor", advisor_chat_node)

builder.set_entry_point("analyzer")
builder.add_edge("analyzer", "strategist")
builder.add_edge("strategist", "impact")
builder.add_edge("impact", "advisor")
builder.add_edge("advisor", END)

graph = builder.compile()
