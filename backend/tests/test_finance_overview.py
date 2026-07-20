from fastapi.testclient import TestClient

from src.core.finance_demo import SYNTHETIC_ACCOUNTS, SYNTHETIC_TRANSACTIONS
from src.main import app

client = TestClient(app)


def test_overview_is_synthetic_without_snowflake_settings():
    response = client.get("/api/v1/finance/overview")
    assert response.status_code == 200
    payload = response.json()
    assert payload["data_mode"] == "synthetic"
    assert len(payload["accounts"]) == len(SYNTHETIC_ACCOUNTS)
    assert len(payload["transactions"]) == len(SYNTHETIC_TRANSACTIONS)


def test_overview_summary_is_internally_consistent():
    response = client.get("/api/v1/finance/overview")
    summary = response.json()["summary"]
    assert round(summary["net_flow"], 2) == round(summary["income"] - summary["spend"], 2)


def test_finance_endpoints_use_the_live_aware_selector(monkeypatch):
    """Regression test: finance.py previously imported the always-synthetic
    finance_demo.build_finance_overview instead of finance_service's live-aware one,
    so /api/v1/finance/overview could never reflect live Snowflake data."""
    import src.api.v1.endpoints.finance as finance_endpoint

    called = {"count": 0}

    def fake_overview():
        called["count"] += 1
        return {
            "snapshot_date": "2026-01-01",
            "summary": {"assets": 1.0, "income": 1.0, "spend": 0.0, "net_flow": 1.0, "savings_rate": 1.0},
            "accounts": [],
            "transactions": [],
            "category_breakdown": [],
            "data_mode": "live",
            "alerts": [],
        }

    monkeypatch.setattr(finance_endpoint, "build_finance_overview", fake_overview)
    response = client.get("/api/v1/finance/overview")
    assert response.status_code == 200
    assert response.json()["data_mode"] == "live"
    assert called["count"] == 1
