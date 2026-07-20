from __future__ import annotations

import logging
from typing import Callable

from pydantic import BaseModel

from src.core.executive_insights import CategoryInsight, build_risks, health_score, health_status
from src.core.finance_service import build_cashflow_series, build_finance_overview
from src.core.forecast import build_forecast

logger = logging.getLogger(__name__)

Handler = Callable[[dict[str, object], dict[str, object], list[dict[str, object]], str], tuple[str, list[str]]]


class ChatAnswer(BaseModel):
    answer: str
    data_mode: str
    engine: str
    citations: list[str]


def _money(value: float) -> str:
    return f"-${abs(value):,.0f}" if value < 0 else f"${value:,.0f}"


def _handle_savings(
    overview: dict[str, object], summary: dict[str, object], categories: list[dict[str, object]], question: str
) -> tuple[str, list[str]]:
    rate = float(summary["savings_rate"])
    net_flow = float(summary["net_flow"])
    assets = float(summary["assets"])
    score = health_score(rate, net_flow, assets)
    status = health_status(score, rate, net_flow)
    qualifier = "healthy" if rate >= 0.2 else "tight" if rate >= 0.05 else "under pressure"
    answer = (
        f"Savings rate is {rate:.1%}, which is {qualifier} for the current operating profile. "
        f"Net flow stands at {_money(net_flow)}, putting overall health at '{status}'."
    )
    citations = [f"Savings rate: {rate:.1%}", f"Net flow: {_money(net_flow)}"]
    return answer, citations


def _handle_top_category(
    overview: dict[str, object], summary: dict[str, object], categories: list[dict[str, object]], question: str
) -> tuple[str, list[str]]:
    if not categories:
        return "No category data is available yet.", []
    lead = categories[0]
    answer = f"The largest spend category is {lead['category']} at {_money(float(lead['spent']))}."
    citations = [f"Top category: {lead['category']} ({_money(float(lead['spent']))})"]
    if len(categories) > 1:
        runner_up = categories[1]
        answer += f" {runner_up['category']} follows at {_money(float(runner_up['spent']))}."
        citations.append(f"Runner-up: {runner_up['category']} ({_money(float(runner_up['spent']))})")
    return answer, citations


def _handle_health(
    overview: dict[str, object], summary: dict[str, object], categories: list[dict[str, object]], question: str
) -> tuple[str, list[str]]:
    rate = float(summary["savings_rate"])
    net_flow = float(summary["net_flow"])
    assets = float(summary["assets"])
    score = health_score(rate, net_flow, assets)
    status = health_status(score, rate, net_flow)
    insights = [CategoryInsight(**category) for category in categories]
    risks = build_risks(insights, summary, score)
    risk_text = risks[0].title if risks else "no material risks currently surfaced"
    answer = f"Health score is {score}/100 ({status}). Primary risk to watch: {risk_text}."
    citations = [f"Health score: {score}/100", f"Status: {status}"]
    return answer, citations


def _handle_cashflow(
    overview: dict[str, object], summary: dict[str, object], categories: list[dict[str, object]], question: str
) -> tuple[str, list[str]]:
    series = build_cashflow_series(list(overview.get("transactions", [])))
    if not series:
        return "No cash flow history is available yet.", []

    latest = series[-1]
    if len(series) > 1:
        prior = series[-2]
        if latest["net_flow"] > prior["net_flow"]:
            direction = "improving"
        elif latest["net_flow"] < prior["net_flow"]:
            direction = "softening"
        else:
            direction = "flat"
    else:
        direction = "flat"

    answer = f"Latest month ({latest['month_start']}) net flow is {_money(float(latest['net_flow']))}, {direction} versus the prior month."
    citations = [f"{latest['month_start']} net flow: {_money(float(latest['net_flow']))}"]

    if any(keyword in question for keyword in ("forecast", "next month", "predict")):
        forecast = build_forecast()
        answer += (
            f" Projected next-month burn is {_money(forecast.predicted_next_month_burn)} "
            f"({forecast.trend_direction})."
        )
        citations.append(f"Forecast burn: {_money(forecast.predicted_next_month_burn)}")

    return answer, citations


def _handle_accounts(
    overview: dict[str, object], summary: dict[str, object], categories: list[dict[str, object]], question: str
) -> tuple[str, list[str]]:
    accounts = overview.get("accounts", [])
    if not accounts:
        return "No account data is available yet.", []
    total = sum(float(account["balance"]) for account in accounts)
    largest = max(accounts, key=lambda account: float(account["balance"]))
    answer = (
        f"Total liquidity across {len(accounts)} accounts is {_money(total)}, "
        f"led by {largest['account']} at {_money(float(largest['balance']))}."
    )
    citations = [f"Total liquidity: {_money(total)}", f"Largest account: {largest['account']} ({_money(float(largest['balance']))})"]
    return answer, citations


def _handle_budget(
    overview: dict[str, object], summary: dict[str, object], categories: list[dict[str, object]], question: str
) -> tuple[str, list[str]]:
    over_budget = [
        category for category in categories if category.get("variance") is not None and float(category["variance"]) < 0
    ]
    if not over_budget:
        return "No categories are currently over budget.", ["Budget status: all categories within target"]
    names = ", ".join(f"{category['category']} ({_money(abs(float(category['variance'])))} over)" for category in over_budget[:3])
    answer = f"{len(over_budget)} categor{'y is' if len(over_budget) == 1 else 'ies are'} running over budget: {names}."
    citations = [f"{category['category']} variance: {_money(float(category['variance']))}" for category in over_budget[:3]]
    return answer, citations


def _handle_fallback(
    overview: dict[str, object], summary: dict[str, object], categories: list[dict[str, object]], question: str
) -> tuple[str, list[str]]:
    rate = float(summary["savings_rate"])
    net_flow = float(summary["net_flow"])
    assets = float(summary["assets"])
    answer = (
        f"Current snapshot: assets of {_money(assets)}, net flow of {_money(net_flow)}, "
        f"and a {rate:.1%} savings rate. Try asking about savings rate, the biggest spend category, "
        "health/risk, the cash flow trend, accounts, or budget variance."
    )
    citations = [f"Assets: {_money(assets)}", f"Net flow: {_money(net_flow)}"]
    return answer, citations


_INTENT_HANDLERS: list[tuple[Callable[[str], bool], Handler]] = [
    (lambda q: any(keyword in q for keyword in ("saving", "margin")), _handle_savings),
    (lambda q: any(keyword in q for keyword in ("biggest", "largest", "top categor", "top spend", "category")), _handle_top_category),
    (lambda q: any(keyword in q for keyword in ("health", "risk", "score", "posture")), _handle_health),
    (lambda q: any(keyword in q for keyword in ("cash flow", "cashflow", "trend", "burn", "forecast")), _handle_cashflow),
    (lambda q: any(keyword in q for keyword in ("account", "balance", "liquidity", "cash on hand")), _handle_accounts),
    (lambda q: any(keyword in q for keyword in ("budget", "variance", "over budget", "under budget")), _handle_budget),
]


def _build_grounded_prompt(question: str, overview: dict[str, object]) -> str:
    summary = overview["summary"]
    categories = sorted(overview.get("category_breakdown", []), key=lambda row: float(row.get("spent", 0.0)), reverse=True)[:3]
    category_lines = ", ".join(f"{c['category']} ({_money(float(c['spent']))})" for c in categories) or "no category data"
    return (
        "You are FinLake AI, a finance copilot for company leadership. "
        "Ground your answer ONLY in the data below. Be concise (2-4 sentences), decision-oriented, no filler.\n\n"
        f"SNAPSHOT ({overview.get('snapshot_date')}):\n"
        f"- Assets: {_money(float(summary['assets']))}\n"
        f"- Income: {_money(float(summary['income']))}, Spend: {_money(float(summary['spend']))}, "
        f"Net flow: {_money(float(summary['net_flow']))}, Savings rate: {float(summary['savings_rate']):.1%}\n"
        f"- Top spend categories: {category_lines}\n\n"
        f"LEADERSHIP QUESTION: {question}"
    )


def _top_category_citations(overview: dict[str, object]) -> list[str]:
    categories = sorted(overview.get("category_breakdown", []), key=lambda row: float(row.get("spent", 0.0)), reverse=True)[:2]
    return [f"{c['category']}: {_money(float(c['spent']))}" for c in categories]


def _answer_live(question: str, overview: dict[str, object]) -> ChatAnswer:
    from src.core.snowflake_client import close_session, get_session

    session = get_session()
    try:
        prompt = _build_grounded_prompt(question, overview)
        result = session.sql(
            "SELECT SNOWFLAKE.CORTEX.COMPLETE(?, ?) AS answer", params=["mixtral-8x7b", prompt]
        ).collect()[0]
        answer_text = str(result["ANSWER"]).strip()
        return ChatAnswer(answer=answer_text, data_mode="live", engine="cortex", citations=_top_category_citations(overview))
    finally:
        close_session()


def _answer_local(question: str, overview: dict[str, object], data_mode: str) -> ChatAnswer:
    summary = overview["summary"]
    categories = sorted(overview.get("category_breakdown", []), key=lambda row: float(row.get("spent", 0.0)), reverse=True)
    lowered = question.lower()

    for matches, handler in _INTENT_HANDLERS:
        if matches(lowered):
            answer_text, citations = handler(overview, summary, categories, lowered)
            return ChatAnswer(answer=answer_text, data_mode=data_mode, engine="local-rules", citations=citations)

    answer_text, citations = _handle_fallback(overview, summary, categories, lowered)
    return ChatAnswer(answer=answer_text, data_mode=data_mode, engine="local-rules", citations=citations)


def answer_question(question: str) -> ChatAnswer:
    overview = build_finance_overview()
    data_mode = str(overview.get("data_mode", "synthetic"))

    if data_mode == "live":
        try:
            return _answer_live(question, overview)
        except Exception:
            logger.warning("Live Cortex chat completion failed; falling back to local reasoning.", exc_info=True)

    return _answer_local(question, overview, data_mode)
