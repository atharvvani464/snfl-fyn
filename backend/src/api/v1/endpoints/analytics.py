from __future__ import annotations

import asyncio
import json
from collections import defaultdict

from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from src.core.executive_insights import (
    CategoryInsight,
    ExecutiveItem,
    build_risks,
    health_score,
    health_status,
    headline as executive_headline,
)
from src.core.finance_service import build_finance_overview
from src.core.finance_service import build_cashflow_series
from src.core.forecast import CashflowPoint, ForecastResponse, build_forecast

router = APIRouter()


class FinancialAggregateResponse(BaseModel):
    budget_month: str
    clean_category: str
    total_spent: float
    transaction_count: int
    total_income: float
    total_expenses: float


class ExecutiveSummaryResponse(BaseModel):
    snapshot_date: str
    data_mode: str
    health_status: str
    health_score: int
    headline: str
    subheadline: str
    assets: float
    income: float
    spend: float
    net_flow: float
    savings_rate: float
    monthly_cashflow: list[CashflowPoint]
    top_categories: list[CategoryInsight]
    priorities: list[ExecutiveItem]
    risks: list[ExecutiveItem]
    opportunities: list[ExecutiveItem]
    board_notes: list[str]
    stream_status: str


def _coerce_month(value: object) -> str:
    text = str(value)
    return text[:7]


def _overview() -> dict[str, object]:
    return build_finance_overview()


def _data_mode(overview: dict[str, object]) -> str:
    mode = overview.get("data_mode")
    if isinstance(mode, str) and mode:
        return mode
    alerts = overview.get("alerts", [])
    if alerts and isinstance(alerts[0], str) and alerts[0].startswith("Live Snowflake data loaded"):
        return "live"
    return "synthetic"


def _build_aggregates(overview: dict[str, object]) -> list[FinancialAggregateResponse]:
    buckets: dict[tuple[str, str], dict[str, float | int | str]] = defaultdict(
        lambda: {
            "budget_month": "",
            "clean_category": "",
            "total_spent": 0.0,
            "transaction_count": 0,
            "total_income": 0.0,
            "total_expenses": 0.0,
        }
    )

    for transaction in overview.get("transactions", []):
        month = _coerce_month(transaction["date"])
        category = str(transaction["category"]).replace("_", " ").title()
        amount = float(transaction["amount"])
        bucket = buckets[(month, category)]
        bucket["budget_month"] = month
        bucket["clean_category"] = category
        bucket["transaction_count"] = int(bucket["transaction_count"]) + 1
        bucket["total_spent"] = float(bucket["total_spent"]) + abs(amount)
        if amount >= 0:
            bucket["total_income"] = float(bucket["total_income"]) + amount
        else:
            bucket["total_expenses"] = float(bucket["total_expenses"]) + abs(amount)

    return [FinancialAggregateResponse(**bucket) for bucket in sorted(buckets.values(), key=lambda row: (row["budget_month"], row["clean_category"]))]


def _build_executive_payload() -> ExecutiveSummaryResponse:
    overview = _overview()
    summary = overview["summary"]
    monthly_cashflow = build_cashflow_series(list(overview["transactions"]))
    categories = [CategoryInsight(**row) for row in sorted(overview["category_breakdown"], key=lambda item: item["spent"], reverse=True)]
    top_categories = categories[:5]
    data_mode = _data_mode(overview)
    score = health_score(float(summary["savings_rate"]), float(summary["net_flow"]), float(summary["assets"]))
    status = health_status(score, float(summary["savings_rate"]), float(summary["net_flow"]))
    headline_text = executive_headline(status, summary)

    priorities = _build_priorities(top_categories, summary)
    risks = build_risks(top_categories, summary, score)
    opportunities = _build_opportunities(top_categories, summary)
    board_notes = _build_board_notes(data_mode, summary, top_categories)

    return ExecutiveSummaryResponse(
        snapshot_date=str(overview["snapshot_date"]),
        data_mode=data_mode,
        health_status=status,
        health_score=score,
        headline=headline_text,
        subheadline="Board packet synthesized from live Snowflake telemetry or synthetic leadership data.",
        assets=float(summary["assets"]),
        income=float(summary["income"]),
        spend=float(summary["spend"]),
        net_flow=float(summary["net_flow"]),
        savings_rate=float(summary["savings_rate"]),
        monthly_cashflow=[CashflowPoint(**point) for point in monthly_cashflow],
        top_categories=top_categories,
        priorities=priorities,
        risks=risks,
        opportunities=opportunities,
        board_notes=board_notes,
        stream_status="streaming" if data_mode == "live" else "synthetic-stream",
    )


def _build_priorities(categories: list[CategoryInsight], summary: dict[str, object]) -> list[ExecutiveItem]:
    priorities: list[ExecutiveItem] = []
    for category in categories[:3]:
        if category.budget is not None and category.variance is not None and category.variance < 0:
            priorities.append(
                ExecutiveItem(
                    title=f"Trim {category.category} spend",
                    detail=f"Budget is exceeded by {abs(category.variance):,.0f}. Keep this category under watch.",
                    impact="Avoids preventable leakage before month end.",
                )
            )
        else:
            priorities.append(
                ExecutiveItem(
                    title=f"Scale {category.category} signal",
                    detail=f"Spending sits at {category.spent:,.0f} with no active budget breach.",
                    impact="Reinforces healthy allocation and forecasting accuracy.",
                )
            )

    if float(summary["savings_rate"]) > 0.15:
        priorities.append(
            ExecutiveItem(
                title="Preserve savings discipline",
                detail=f"Current savings rate is {float(summary['savings_rate']):.1%}.",
                impact="Protects cash generation and operational optionality.",
            )
        )
    return priorities[:3]


def _build_opportunities(categories: list[CategoryInsight], summary: dict[str, object]) -> list[ExecutiveItem]:
    opportunities: list[ExecutiveItem] = []
    if categories:
        lead = categories[0]
        if lead.budget is not None and lead.variance is not None:
            if lead.variance > 0:
                opportunities.append(
                    ExecutiveItem(
                        title=f"Reinvest {lead.variance:,.0f} from {lead.category}",
                        detail="Reallocate unused budget toward strategic growth or reserve coverage.",
                        impact="Turns budget slack into measurable capacity.",
                    )
                )
            else:
                opportunities.append(
                    ExecutiveItem(
                        title=f"Automate guardrails for {lead.category}",
                        detail="Use Snowflake dynamic tables or alerting to prevent further drift.",
                        impact="Improves control without manual review overhead.",
                    )
                )
    if float(summary["savings_rate"]) >= 0.2:
        opportunities.append(
            ExecutiveItem(
                title="Use the surplus as fuel",
                detail="Positive savings can be redeployed into reserve growth or forecasted investments.",
                impact="Improves long-term resilience and creates room for experimentation.",
            )
        )
    return opportunities[:2]


def _build_board_notes(data_mode: str, summary: dict[str, object], categories: list[CategoryInsight]) -> list[str]:
    notes = [
        f"Data mode: {data_mode}.",
        f"Assets stand at {float(summary['assets']):,.0f} with a {float(summary['savings_rate']):.1%} savings rate.",
        f"Top spend category is {categories[0].category if categories else 'n/a'}.",
    ]
    return notes


@router.get("/summary", response_model=list[FinancialAggregateResponse])
def summary() -> list[FinancialAggregateResponse]:
    return _build_aggregates(_overview())


@router.get("/metrics/summary", response_model=list[FinancialAggregateResponse])
def metrics_summary() -> list[FinancialAggregateResponse]:
    return _build_aggregates(_overview())


@router.get("/executive-summary", response_model=ExecutiveSummaryResponse)
def executive_summary() -> ExecutiveSummaryResponse:
    return _build_executive_payload()


@router.get("/forecast", response_model=ForecastResponse)
def forecast() -> ForecastResponse:
    return build_forecast()


@router.get("/stream")
async def stream() -> StreamingResponse:
    async def event_stream() -> object:
        sequence = 0
        while True:
            payload = _build_executive_payload().model_dump()
            payload["sequence"] = sequence
            payload["stream_timestamp"] = asyncio.get_event_loop().time()
            yield f"event: executive-summary\ndata: {json.dumps(payload, separators=(',', ':'))}\n\n"
            sequence += 1
            await asyncio.sleep(5)

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "Connection": "keep-alive"},
    )
