from collections import defaultdict

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from snowflake.snowpark import Session

from src.core.finance_demo import DEMO_TRANSACTIONS
from src.core.snowflake_client import get_db_session

router = APIRouter()


class FinancialAggregateResponse(BaseModel):
    budget_month: str
    clean_category: str
    total_spent: float
    transaction_count: int
    total_income: float
    total_expenses: float


def _build_demo_summary() -> list[FinancialAggregateResponse]:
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

    for transaction in DEMO_TRANSACTIONS:
        month = str(transaction["date"])[:7]
        category = str(transaction["category"]).replace("_", " ").title()
        bucket = buckets[(month, category)]
        amount = float(transaction["amount"])
        bucket["budget_month"] = month
        bucket["clean_category"] = category
        bucket["transaction_count"] = int(bucket["transaction_count"]) + 1
        bucket["total_spent"] = float(bucket["total_spent"]) + abs(amount)
        if amount >= 0:
            bucket["total_income"] = float(bucket["total_income"]) + amount
        else:
            bucket["total_expenses"] = float(bucket["total_expenses"]) + abs(amount)

    return [FinancialAggregateResponse(**bucket) for bucket in sorted(buckets.values(), key=lambda row: (row["budget_month"], row["clean_category"]))]


def _load_live_summary(session: Session) -> list[FinancialAggregateResponse]:
    rows = session.sql(
        """
        SELECT
          TO_VARCHAR(DATE_TRUNC('month', BUDGET_MONTH), 'YYYY-MM') AS budget_month,
          CLEAN_CATEGORY,
          COALESCE(TOTAL_SPENT, 0) AS total_spent,
          COALESCE(TRANSACTION_COUNT, 0) AS transaction_count,
          COALESCE(TOTAL_INCOME, 0) AS total_income,
          COALESCE(TOTAL_EXPENSES, 0) AS total_expenses
        FROM FINLAKE_DB.ANALYTICS.MONTHLY_BUDGET_AGGREGATES
        ORDER BY budget_month, clean_category
        """
    ).collect()

    return [
        FinancialAggregateResponse(
            budget_month=str(row["BUDGET_MONTH"]),
            clean_category=str(row["CLEAN_CATEGORY"]),
            total_spent=float(row["TOTAL_SPENT"]),
            transaction_count=int(row["TRANSACTION_COUNT"]),
            total_income=float(row["TOTAL_INCOME"]),
            total_expenses=float(row["TOTAL_EXPENSES"]),
        )
        for row in rows
    ]


def _metrics_summary(session: Session) -> list[FinancialAggregateResponse]:
    try:
        return _load_live_summary(session)
    except Exception:
        return _build_demo_summary()


@router.get("/summary", response_model=list[FinancialAggregateResponse])
def summary(session: Session = Depends(get_db_session)) -> list[FinancialAggregateResponse]:
    return _metrics_summary(session)


@router.get("/metrics/summary", response_model=list[FinancialAggregateResponse])
def metrics_summary(session: Session = Depends(get_db_session)) -> list[FinancialAggregateResponse]:
    return _metrics_summary(session)
