from __future__ import annotations

import logging
from dataclasses import dataclass
from collections import defaultdict

from src.core.config import settings
from src.core.finance_demo import SYNTHETIC_ACCOUNTS, SYNTHETIC_TRANSACTIONS, build_finance_overview_from_rows

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class RowDict:
    data: dict[str, object]

    def get(self, key: str, default: object = None) -> object:
        return self.data.get(key, default)


def _as_dicts(rows: object) -> list[dict[str, object]]:
    return [dict(row) for row in rows]  # type: ignore[arg-type]


def _has_snowflake_settings() -> bool:
    required = [
        settings.snowflake_account,
        settings.snowflake_user,
        settings.snowflake_password,
    ]
    return all(value.strip() for value in required)


def _load_live_overview() -> dict[str, object]:
    from src.core.snowflake_client import close_session, get_session

    session = get_session()
    try:
        account_rows = _as_dicts(
            session.sql(
                """
                SELECT
                  ACCOUNT_NAME AS account,
                  COALESCE(BALANCE, 0) AS balance
                FROM FINLAKE_DB.OPERATIONAL.ACCOUNTS
                ORDER BY ACCOUNT_NAME
                """
            ).collect()
        )

        transaction_rows = _as_dicts(
            session.sql(
                """
                SELECT
                  TO_VARCHAR(POSTED_AT, 'YYYY-MM-DD') AS date,
                  DESCRIPTION AS description,
                  CATEGORY AS category,
                  AMOUNT AS amount
                FROM FINLAKE_DB.OPERATIONAL.TRANSACTIONS
                ORDER BY POSTED_AT DESC
                LIMIT 100
                """
            ).collect()
        )

        category_breakdown = _as_dicts(
            session.sql(
                """
                SELECT
                  CATEGORY AS category,
                  COALESCE(SUM(CASE WHEN AMOUNT < 0 THEN ABS(AMOUNT) ELSE 0 END), 0) AS spent,
                  COALESCE(SUM(CASE WHEN AMOUNT > 0 THEN AMOUNT ELSE 0 END), 0) AS income,
                  MAX(TARGET_AMOUNT) AS budget,
                  MAX(TARGET_AMOUNT) - COALESCE(SUM(CASE WHEN AMOUNT < 0 THEN ABS(AMOUNT) ELSE 0 END), 0) AS variance
                FROM FINLAKE_DB.OPERATIONAL.TRANSACTIONS t
                LEFT JOIN FINLAKE_DB.OPERATIONAL.BUDGETS b
                  ON t.CATEGORY = b.CATEGORY
                 AND DATE_TRUNC('month', t.POSTED_AT) = b.MONTH_START
                GROUP BY CATEGORY
                ORDER BY spent DESC, income DESC
                """
            ).collect()
        )

        summary_row = session.sql(
            """
            WITH account_totals AS (
                SELECT COALESCE(SUM(balance), 0) AS assets
                FROM FINLAKE_DB.OPERATIONAL.ACCOUNTS
            ),
            transaction_totals AS (
                SELECT
                    COALESCE(SUM(CASE WHEN amount > 0 THEN amount ELSE 0 END), 0) AS income,
                    COALESCE(ABS(SUM(CASE WHEN amount < 0 THEN amount ELSE 0 END)), 0) AS spend,
                    COALESCE(SUM(amount), 0) AS net_flow
                FROM FINLAKE_DB.OPERATIONAL.TRANSACTIONS
            )
            SELECT
                CURRENT_DATE()::STRING AS snapshot_date,
                account_totals.assets AS assets,
                transaction_totals.income AS income,
                transaction_totals.spend AS spend,
                transaction_totals.net_flow AS net_flow,
                CASE
                    WHEN transaction_totals.income = 0 THEN 0
                    ELSE transaction_totals.net_flow / transaction_totals.income
                END AS savings_rate
            FROM account_totals, transaction_totals
            """
        ).collect()[0]

        return {
            "snapshot_date": str(summary_row["SNAPSHOT_DATE"]),
            "data_mode": "live",
            "summary": {
                "assets": float(summary_row["ASSETS"]),
                "income": float(summary_row["INCOME"]),
                "spend": float(summary_row["SPEND"]),
                "net_flow": float(summary_row["NET_FLOW"]),
                "savings_rate": float(summary_row["SAVINGS_RATE"] or 0),
            },
            "accounts": account_rows,
            "transactions": transaction_rows,
            "category_breakdown": category_breakdown,
            "alerts": [
                "Live Snowflake data loaded from OPERATIONAL.ACCOUNTS and OPERATIONAL.TRANSACTIONS.",
                "Review the budget variance table before making allocations.",
            ],
        }
    finally:
        close_session()


def build_cashflow_series(transactions: list[dict[str, object]]) -> list[dict[str, object]]:
    monthly_totals: dict[str, dict[str, float]] = defaultdict(lambda: {"inflow": 0.0, "outflow": 0.0, "net_flow": 0.0})

    for transaction in transactions:
        month_key = str(transaction["date"])[0:7]
        amount = float(transaction["amount"])
        monthly_totals[month_key]["net_flow"] += amount
        if amount >= 0:
            monthly_totals[month_key]["inflow"] += amount
        else:
            monthly_totals[month_key]["outflow"] += abs(amount)

    return [
        {
            "month_start": month_start,
            "inflow": values["inflow"],
            "outflow": values["outflow"],
            "net_flow": values["net_flow"],
        }
        for month_start, values in sorted(monthly_totals.items())
    ]


def build_finance_overview() -> dict[str, object]:
    if _has_snowflake_settings():
        try:
            return _load_live_overview()
        except Exception:
            logger.warning("Live Snowflake load failed; falling back to synthetic finance data.", exc_info=True)

    return build_finance_overview_from_rows(SYNTHETIC_ACCOUNTS, SYNTHETIC_TRANSACTIONS, data_mode="synthetic")


def build_cashflow_overview() -> list[dict[str, object]]:
    overview = build_finance_overview()
    return build_cashflow_series(list(overview["transactions"]))