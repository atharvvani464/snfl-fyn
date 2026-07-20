# FinLake AI / sniffl

This repository is a merged FinLake AI scaffold for Snowflake finance workflows, dashboarding, and lightweight CI checks. (GitHub repo: `snfl-fyn`.)

## Layout

- `backend/` - FastAPI service with live or synthetic finance, cashflow, forecast, and AI chat endpoints
- `frontend/` - Next.js App Router dashboard for portfolio and liquidity views
- `snowflake/` - SQL and Snowpark assets for the Snowflake finance layer, including Cortex AI and Snowpark ML
- `.github/workflows/` - GitHub Actions CI for backend tests, frontend lint/build, and syntax checks

## What it does

- Loads finance summaries from Snowflake when credentials are present.
- Falls back to a synthetic leadership-grade operating model when Snowflake is unavailable.
- Serves a chart-first command center with monthly run-rate telemetry, budget pressure, alerts, accounts, and transactions.
- Serves an executive control room with a health score, board notes, priorities, risks, and a live stream feed.
- Answers natural-language leadership questions ("Ask FinLake") using Snowflake Cortex when live, or a grounded local reasoning engine when running offline.
- Forecasts next-month burn rate using a Snowpark ML stored procedure when live, or a local linear regression when running offline.
- Includes Snowflake setup scripts for the workspace, CDC stream, task pipeline, dynamic tables, Iceberg archive, and Cortex/Snowpark ML assets.

## Run locally

1. Copy `.env.example` to `.env` and fill in Snowflake values if you have them.
2. In `backend/`, install Python packages and run `uvicorn src.main:app --reload --port 8000`.
3. In `frontend/`, install Node packages and run `npm run dev`.
4. Open `http://localhost:3000` for the dashboard or `http://localhost:8000/docs` for the API docs.

## Executive surfaces

- `/api/v1/analytics/executive-summary` returns the leadership packet used by the dashboard.
- `/api/v1/analytics/stream` streams executive-summary updates as Server-Sent Events.
- `/api/v1/finance/overview` returns the balance-sheet and transaction snapshot.
- `/api/v1/analytics/forecast` returns the next-month burn-rate forecast.
- `/api/v1/chat/ask` answers a leadership question grounded in the current snapshot.

## AI features

**`POST /api/v1/chat/ask`** — `{"question": "What's our savings rate?"}` in, a grounded natural-language answer out. The response always reports which engine produced it, so a demo never implies live AI when it wasn't used:

```json
// live mode (Snowflake Cortex COMPLETE)
{"answer": "...", "data_mode": "live", "engine": "cortex", "citations": [...]}

// offline mode (local rule-based reasoning engine, same data shape it would see live)
{"answer": "Savings rate is 49.2%, which is healthy...", "data_mode": "synthetic", "engine": "local-rules", "citations": ["Savings rate: 49.2%", "Net flow: $45,970,000"]}
```

**`GET /api/v1/analytics/forecast`** — next-month burn-rate prediction:

```json
{
  "data_mode": "synthetic",
  "engine": "local-ols",
  "predicted_next_month_burn": 16246666.67,
  "predicted_month_label": "2026-07",
  "trend_direction": "increasing",
  "trend_confidence": "moderate",
  "historical_points_used": 3
}
```
`engine` is `"snowpark-ml"` (a real `snowflake-ml-python` `LinearRegression` stored procedure) in live mode, or `"local-ols"` (a hand-rolled closed-form regression, no extra dependency) offline.

## Snowflake finance workflow

- Run `snowflake/setup_workspace.sql` to create the role, database, schema, warehouse, and raw stage.
- Run `snowflake/pipelines/dynamic_tables.sql` to create the stream, ledger, task, and monthly aggregate dynamic table.
- Run `snowflake/pipelines/iceberg_setup.sql` to provision the external volume and historical Iceberg archive table.
- Run `snowflake/pipelines/cortex_intelligence.sql` (after the two pipelines above) to create the Cortex LLM classification function, the AI category reconciliation procedure, the Snowpark ML forecast stored procedure, and the Cortex Search service. This depends on `dynamic_tables.sql`'s income/expense columns using the positive-income sign convention.
- The backend will query Snowflake when `SNOWFLAKE_ACCOUNT`, `SNOWFLAKE_USER`, and `SNOWFLAKE_PASSWORD` are set; otherwise it uses synthetic operating data and the local offline AI engines.

## Tests

- Backend: `cd backend && pytest -q` (covers the finance/executive/forecast/chat endpoints and the offline categorizer, all in synthetic mode).
- Frontend: `cd frontend && npm run lint && npm run build`.
- Both run in CI on every push and pull request.

## GitHub

This repo is already initialized and pushed to `origin` on `main`.
