from fastapi.testclient import TestClient

from src.core.chat_engine import answer_question
from src.core.finance_demo import SYNTHETIC_ACCOUNTS, SYNTHETIC_TRANSACTIONS, build_finance_overview_from_rows
from src.main import app

client = TestClient(app)


def test_savings_rate_question_is_grounded():
    overview = build_finance_overview_from_rows(SYNTHETIC_ACCOUNTS, SYNTHETIC_TRANSACTIONS)
    expected_rate = overview["summary"]["savings_rate"]

    answer = answer_question("What's our savings rate?")

    assert answer.engine == "local-rules"
    assert answer.data_mode == "synthetic"
    assert f"{expected_rate:.1%}" in answer.answer
    assert len(answer.citations) >= 1


def test_top_category_question():
    answer = answer_question("What is our biggest spend category?")
    assert "category" in answer.answer.lower()
    assert len(answer.citations) >= 1


def test_health_question():
    answer = answer_question("How healthy are we?")
    assert "health score" in answer.answer.lower()


def test_cashflow_question_with_forecast_addendum():
    answer = answer_question("What is the cash flow trend and forecast for next month?")
    assert "net flow" in answer.answer.lower()
    assert "burn" in answer.answer.lower()


def test_accounts_question():
    answer = answer_question("What are our account balances?")
    assert "liquidity" in answer.answer.lower()


def test_budget_question():
    answer = answer_question("Are we over budget anywhere?")
    assert "budget" in answer.answer.lower()


def test_fallback_question_is_dynamic_not_static():
    first = answer_question("asdf random question")
    second = answer_question("asdf random question")
    assert first.answer == second.answer  # deterministic given the same underlying data
    assert "assets" in first.answer.lower()


def test_ask_endpoint_smoke():
    response = client.post("/api/v1/chat/ask", json={"question": "What's our savings rate?"})
    assert response.status_code == 200
    payload = response.json()
    assert payload["engine"] == "local-rules"
    assert payload["data_mode"] == "synthetic"


def test_ask_endpoint_rejects_empty_question():
    response = client.post("/api/v1/chat/ask", json={"question": ""})
    assert response.status_code == 422
