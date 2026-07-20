from __future__ import annotations

import logging
from datetime import date

from pydantic import BaseModel

from src.core.finance_service import build_cashflow_series, build_finance_overview

logger = logging.getLogger(__name__)


class CashflowPoint(BaseModel):
    month_start: str
    inflow: float
    outflow: float
    net_flow: float


class ForecastResponse(BaseModel):
    data_mode: str
    engine: str
    predicted_next_month_burn: float
    predicted_month_label: str
    trend_direction: str
    trend_confidence: str
    historical_points_used: int
    basis: list[CashflowPoint]


def _ols_fit_predict(x: list[float], y: list[float]) -> tuple[float, float]:
    """Closed-form simple linear regression (single predictor). Mirrors the
    live Snowpark ML stored procedure's LinearRegression fit in
    snowflake/pipelines/cortex_intelligence.sql, without adding a numpy/pandas
    dependency for a handful of monthly data points."""
    n = len(x)
    mean_x = sum(x) / n
    mean_y = sum(y) / n
    covariance = sum((xi - mean_x) * (yi - mean_y) for xi, yi in zip(x, y))
    variance = sum((xi - mean_x) ** 2 for xi in x)
    slope = covariance / variance if variance else 0.0
    intercept = mean_y - slope * mean_x
    return slope, intercept


def _trend_confidence(n_points: int) -> str:
    if n_points < 3:
        return "low"
    if n_points <= 5:
        return "moderate"
    return "high"


def _trend_direction(slope: float, values: list[float]) -> str:
    spread = (max(values) - min(values)) if values else 0.0
    epsilon = max(1e-6, 0.01 * (spread + 1))
    if slope > epsilon:
        return "increasing"
    if slope < -epsilon:
        return "decreasing"
    return "flat"


def _next_month_label(series: list[dict[str, object]]) -> str:
    if not series:
        return date.today().strftime("%Y-%m")
    last_month = str(series[-1]["month_start"])[:7]
    year_str, month_str = last_month.split("-")
    year, month = int(year_str), int(month_str) + 1
    if month > 12:
        month = 1
        year += 1
    return f"{year:04d}-{month:02d}"


def _forecast_local(series: list[dict[str, object]], data_mode: str) -> ForecastResponse:
    outflows = [float(point["outflow"]) for point in series]

    if len(outflows) < 2:
        predicted = outflows[-1] if outflows else 0.0
        direction = "flat"
    else:
        x = [float(i) for i in range(len(outflows))]
        slope, intercept = _ols_fit_predict(x, outflows)
        predicted = max(0.0, slope * len(outflows) + intercept)
        direction = _trend_direction(slope, outflows)

    return ForecastResponse(
        data_mode=data_mode,
        engine="local-ols",
        predicted_next_month_burn=predicted,
        predicted_month_label=_next_month_label(series),
        trend_direction=direction,
        trend_confidence=_trend_confidence(len(outflows)),
        historical_points_used=len(outflows),
        basis=[CashflowPoint(**point) for point in series],
    )


def _forecast_live(series: list[dict[str, object]]) -> ForecastResponse:
    from src.core.snowflake_client import close_session, get_session

    session = get_session()
    try:
        rows = session.sql("CALL FINLAKE_DB.ANALYTICS.FORECAST_NEXT_MONTH_BURN_RATE()").collect()
        predicted = max(0.0, float(rows[0]["PREDICTED_VALUE"]))
        outflows = [float(point["outflow"]) for point in series]
        if len(outflows) >= 2:
            x = [float(i) for i in range(len(outflows))]
            slope, _ = _ols_fit_predict(x, outflows)
            direction = _trend_direction(slope, outflows)
        else:
            direction = "flat"

        return ForecastResponse(
            data_mode="live",
            engine="snowpark-ml",
            predicted_next_month_burn=predicted,
            predicted_month_label=_next_month_label(series),
            trend_direction=direction,
            trend_confidence=_trend_confidence(len(series)),
            historical_points_used=len(series),
            basis=[CashflowPoint(**point) for point in series],
        )
    finally:
        close_session()


def build_forecast() -> ForecastResponse:
    overview = build_finance_overview()
    data_mode = str(overview.get("data_mode", "synthetic"))
    series = build_cashflow_series(list(overview.get("transactions", [])))

    if data_mode == "live":
        try:
            return _forecast_live(series)
        except Exception:
            logger.warning("Live Snowpark ML forecast failed; falling back to local regression.", exc_info=True)

    return _forecast_local(series, data_mode)
