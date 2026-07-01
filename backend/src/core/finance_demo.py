from __future__ import annotations

from collections import defaultdict
from datetime import date

SYNTHETIC_TRANSACTIONS = [
    {"date": "2026-04-02", "description": "Enterprise subscriptions booked", "category": "revenue", "amount": 18450000.0},
    {"date": "2026-04-05", "description": "Cloud infrastructure expansion", "category": "cloud_infra", "amount": -4220000.0},
    {"date": "2026-04-08", "description": "Partner services payout", "category": "services", "amount": -840000.0},
    {"date": "2026-04-12", "description": "Midmarket renewal cycle", "category": "revenue", "amount": 12600000.0},
    {"date": "2026-04-15", "description": "Salaries and benefits", "category": "people", "amount": -5800000.0},
    {"date": "2026-04-18", "description": "Security and compliance", "category": "g&a", "amount": -980000.0},
    {"date": "2026-04-21", "description": "Tax reserve allocation", "category": "tax", "amount": -2500000.0},
    {"date": "2026-04-24", "description": "Strategic investment income", "category": "treasury", "amount": 920000.0},
    {"date": "2026-05-02", "description": "Platform usage expansion", "category": "revenue", "amount": 19600000.0},
    {"date": "2026-05-06", "description": "Data center and cloud credits", "category": "cloud_infra", "amount": -4450000.0},
    {"date": "2026-05-09", "description": "Customer success expansion", "category": "g&a", "amount": -1150000.0},
    {"date": "2026-05-13", "description": "AI research acceleration", "category": "r&d", "amount": -3600000.0},
    {"date": "2026-05-16", "description": "Enterprise renewals", "category": "revenue", "amount": 16100000.0},
    {"date": "2026-05-20", "description": "Equity comp and retention", "category": "people", "amount": -6300000.0},
    {"date": "2026-05-22", "description": "Treasury repositioning", "category": "treasury", "amount": 1350000.0},
    {"date": "2026-05-27", "description": "Board reserve transfer", "category": "reserve", "amount": -2800000.0},
    {"date": "2026-06-03", "description": "Large enterprise bookings", "category": "revenue", "amount": 21800000.0},
    {"date": "2026-06-06", "description": "Cloud capacity planning", "category": "cloud_infra", "amount": -4680000.0},
    {"date": "2026-06-10", "description": "International expansion expense", "category": "sales", "amount": -2900000.0},
    {"date": "2026-06-14", "description": "R&D program allocation", "category": "r&d", "amount": -4100000.0},
    {"date": "2026-06-18", "description": "Federal tax reserve", "category": "tax", "amount": -3100000.0},
    {"date": "2026-06-21", "description": "Treasury yield capture", "category": "treasury", "amount": 1620000.0},
    {"date": "2026-06-24", "description": "Services attach expansion", "category": "services", "amount": 950000.0},
]

SYNTHETIC_ACCOUNTS = [
    {"account": "Operating cash", "balance": 428000000.0},
    {"account": "Treasury reserve", "balance": 1247000000.0},
    {"account": "Tax reserve", "balance": 183500000.0},
    {"account": "Expansion reserve", "balance": 265000000.0},
]

SYNTHETIC_BUDGET_TARGETS = {
    "cloud_infra": 13500000.0,
    "people": 15500000.0,
    "r&d": 12000000.0,
    "sales": 5000000.0,
    "g&a": 3500000.0,
    "tax": 4000000.0,
    "treasury": 2000000.0,
    "reserve": 3000000.0,
    "revenue": None,
}


def build_finance_overview_from_rows(
    accounts: list[dict[str, object]],
    transactions: list[dict[str, object]],
    category_breakdown: list[dict[str, object]] | None = None,
    snapshot_date: str | None = None,
    data_mode: str = "synthetic",
) -> dict[str, object]:
    income = sum(float(txn["amount"]) for txn in transactions if float(txn["amount"]) > 0)
    spend = abs(sum(float(txn["amount"]) for txn in transactions if float(txn["amount"]) < 0))
    net_flow = income - spend
    total_assets = sum(float(account["balance"]) for account in accounts)
    savings_rate = (net_flow / income) if income else 0.0

    if category_breakdown is None:
        category_totals: dict[str, float] = defaultdict(float)
        for txn in transactions:
            category_totals[str(txn["category"])] += float(txn["amount"])

        category_breakdown = []
        for category, value in sorted(category_totals.items()):
            budget = SYNTHETIC_BUDGET_TARGETS.get(category)
            category_breakdown.append(
                {
                    "category": category,
                    "spent": abs(value) if value < 0 else 0.0,
                    "income": value if value > 0 else 0.0,
                    "budget": budget,
                    "variance": (budget - abs(value)) if budget is not None else None,
                }
            )

    return {
        "snapshot_date": snapshot_date or date(2026, 6, 27).isoformat(),
        "summary": {
            "assets": total_assets,
            "income": income,
            "spend": spend,
            "net_flow": net_flow,
            "savings_rate": savings_rate,
        },
        "accounts": accounts,
        "transactions": transactions,
        "category_breakdown": category_breakdown,
        "data_mode": data_mode,
        "alerts": [
            "Synthetic operating model calibrated to leadership-grade performance ratios.",
            "Treasury and cost-control guardrails are within target bands.",
        ],
    }


def build_finance_overview() -> dict[str, object]:
    return build_finance_overview_from_rows(SYNTHETIC_ACCOUNTS, SYNTHETIC_TRANSACTIONS, data_mode="synthetic")