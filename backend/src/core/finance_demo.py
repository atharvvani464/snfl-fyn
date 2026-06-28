from __future__ import annotations

from collections import defaultdict
from datetime import date

DEMO_TRANSACTIONS = [
    {"date": "2026-06-01", "description": "Payroll deposit", "category": "income", "amount": 18450.0},
    {"date": "2026-06-03", "description": "Mortgage payment", "category": "housing", "amount": -4200.0},
    {"date": "2026-06-05", "description": "Treasury bill ladder", "category": "investments", "amount": -12000.0},
    {"date": "2026-06-08", "description": "Airfare reimbursement", "category": "travel", "amount": 1600.0},
    {"date": "2026-06-11", "description": "Brokerage transfer", "category": "investments", "amount": -5800.0},
    {"date": "2026-06-15", "description": "Client payment", "category": "income", "amount": 12600.0},
    {"date": "2026-06-18", "description": "Dining and entertainment", "category": "discretionary", "amount": -980.0},
    {"date": "2026-06-21", "description": "Property tax reserve", "category": "taxes", "amount": -2500.0},
    {"date": "2026-06-24", "description": "Dividend sweep", "category": "income", "amount": 920.0},
]

ACCOUNT_BALANCES = [
    {"account": "Operating cash", "balance": 428000.0},
    {"account": "Brokerage", "balance": 1247000.0},
    {"account": "Tax reserve", "balance": 183500.0},
]

BUDGET_TARGETS = {
    "housing": 4500.0,
    "investments": 18000.0,
    "discretionary": 1600.0,
    "taxes": 3000.0,
}


def build_finance_overview() -> dict[str, object]:
    income = sum(txn["amount"] for txn in DEMO_TRANSACTIONS if txn["amount"] > 0)
    spend = abs(sum(txn["amount"] for txn in DEMO_TRANSACTIONS if txn["amount"] < 0))
    net_flow = income - spend
    total_assets = sum(account["balance"] for account in ACCOUNT_BALANCES)
    savings_rate = (net_flow / income) if income else 0.0

    category_totals: dict[str, float] = defaultdict(float)
    for txn in DEMO_TRANSACTIONS:
        category_totals[txn["category"]] += txn["amount"]

    category_breakdown = []
    for category, value in sorted(category_totals.items()):
        budget = BUDGET_TARGETS.get(category)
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
        "snapshot_date": date(2026, 6, 27).isoformat(),
        "summary": {
            "assets": total_assets,
            "income": income,
            "spend": spend,
            "net_flow": net_flow,
            "savings_rate": savings_rate,
        },
        "accounts": ACCOUNT_BALANCES,
        "transactions": DEMO_TRANSACTIONS,
        "category_breakdown": category_breakdown,
        "alerts": [
            "Cash balance covers 97 days of average spend.",
            "Investment contributions are ahead of the monthly budget by 6%.",
        ],
    }