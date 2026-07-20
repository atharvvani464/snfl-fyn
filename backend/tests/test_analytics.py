from fastapi.testclient import TestClient

from src.main import app

client = TestClient(app)


def test_executive_summary_synthetic_mode():
    response = client.get("/api/v1/analytics/executive-summary")
    assert response.status_code == 200
    payload = response.json()
    assert payload["data_mode"] == "synthetic"
    assert 0 <= payload["health_score"] <= 100
    assert payload["stream_status"] == "synthetic-stream"


def test_forecast_synthetic_mode():
    response = client.get("/api/v1/analytics/forecast")
    assert response.status_code == 200
    payload = response.json()
    assert payload["data_mode"] == "synthetic"
    assert payload["engine"] == "local-ols"
    assert payload["predicted_next_month_burn"] >= 0
    assert payload["historical_points_used"] >= 1
