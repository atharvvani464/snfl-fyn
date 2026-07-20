"""Offline/local fallback forecaster.

Mirrors the live Snowpark ML stored procedure in
snowflake/pipelines/cortex_intelligence.sql (FORECAST_NEXT_MONTH_BURN_RATE,
which uses snowflake.ml.modeling.linear_model.LinearRegression). This module
implements the same simple linear regression in pure Python -- no numpy,
pandas, or scikit-learn -- so the backend can forecast in synthetic/offline
mode. The identical closed-form OLS math is implemented directly in
backend/src/core/forecast.py (where it actually runs, in the FastAPI
process); this file is kept in sync by hand as the documented reference
implementation for the Snowflake-side equivalent.
"""


def _ols_fit_predict(x: list[float], y: list[float]) -> tuple[float, float]:
    n = len(x)
    mean_x = sum(x) / n
    mean_y = sum(y) / n
    covariance = sum((xi - mean_x) * (yi - mean_y) for xi, yi in zip(x, y))
    variance = sum((xi - mean_x) ** 2 for xi in x)
    slope = covariance / variance if variance else 0.0
    intercept = mean_y - slope * mean_x
    return slope, intercept


def forecast_local_ols(monthly_outflows: list[float]) -> dict[str, float]:
    if len(monthly_outflows) < 2:
        predicted = monthly_outflows[-1] if monthly_outflows else 0.0
        return {"predicted_value": float(predicted)}

    x = [float(i) for i in range(len(monthly_outflows))]
    slope, intercept = _ols_fit_predict(x, monthly_outflows)
    predicted = max(0.0, slope * len(monthly_outflows) + intercept)
    return {"predicted_value": float(predicted)}


if __name__ == "__main__":
    print(forecast_local_ols([14340000.0, 18300000.0, 14780000.0]))
