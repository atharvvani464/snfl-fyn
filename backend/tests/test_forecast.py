from src.core.forecast import _forecast_local, _ols_fit_predict


def test_ols_fit_predict_exact_on_perfect_line():
    x = [0.0, 1.0, 2.0]
    y = [10.0, 20.0, 30.0]
    slope, intercept = _ols_fit_predict(x, y)
    assert slope == 10.0
    assert intercept == 10.0
    assert slope * 3 + intercept == 40.0


def test_forecast_local_predicts_next_point_on_linear_series():
    series = [
        {"month_start": "2026-01", "inflow": 0.0, "outflow": 10.0, "net_flow": -10.0},
        {"month_start": "2026-02", "inflow": 0.0, "outflow": 20.0, "net_flow": -20.0},
        {"month_start": "2026-03", "inflow": 0.0, "outflow": 30.0, "net_flow": -30.0},
    ]
    forecast = _forecast_local(series, "synthetic")
    assert forecast.predicted_next_month_burn == 40.0
    assert forecast.predicted_month_label == "2026-04"
    assert forecast.trend_direction == "increasing"
    assert forecast.engine == "local-ols"
    assert forecast.historical_points_used == 3


def test_forecast_local_handles_single_point():
    series = [{"month_start": "2026-01", "inflow": 0.0, "outflow": 5.0, "net_flow": -5.0}]
    forecast = _forecast_local(series, "synthetic")
    assert forecast.predicted_next_month_burn == 5.0
    assert forecast.trend_confidence == "low"
    assert forecast.predicted_month_label == "2026-02"


def test_forecast_local_handles_empty_series():
    forecast = _forecast_local([], "synthetic")
    assert forecast.predicted_next_month_burn == 0.0
    assert forecast.historical_points_used == 0
