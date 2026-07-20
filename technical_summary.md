# Technical Summary

## Architecture

The application is split into three main areas:

- `backend/` contains the FastAPI service and Snowflake-facing logic.
- `frontend/` contains the Next.js App Router dashboard.
- `snowflake/` contains setup SQL, pipeline definitions, and Snowpark helpers.

## Backend structure

- `backend/src/main.py` creates the FastAPI app, configures CORS (origins from `CORS_ALLOW_ORIGINS`), and mounts the API routers.
- `backend/src/api/v1/endpoints/analytics.py` builds executive metrics, board notes, risks, opportunities, the forecast route, and the SSE executive stream.
- `backend/src/api/v1/endpoints/finance.py` exposes the finance overview, accounts, and transactions endpoints (live-aware, via `finance_service`).
- `backend/src/api/v1/endpoints/chat.py` exposes the "Ask FinLake" chat endpoint.
- `backend/src/core/finance_service.py` is the data source selector. It uses Snowflake when credentials exist and falls back to synthetic operating data otherwise, logging a warning if a live load fails.
- `backend/src/core/finance_demo.py` contains the synthetic operating model used for fallback and presentation mode.
- `backend/src/core/executive_insights.py` holds the shared health-scoring and risk logic used by both the executive summary and the chat engine (single source of truth).
- `backend/src/core/chat_engine.py` implements "Ask FinLake": a Cortex-backed live path and a genuinely grounded local rule-based reasoning engine (savings rate, top category, health/risk, cash flow trend + forecast, accounts, budget variance) used offline.
- `backend/src/core/forecast.py` implements the next-month burn-rate forecast: a live Snowpark ML stored-procedure call, or a local closed-form OLS regression (no numpy dependency) offline.
- `backend/src/core/snowflake_client.py` owns the lazy Snowpark session lifecycle.
- `backend/src/core/rate_limit.py` enforces request limits per client IP for API routes.
- `backend/tests/` — pytest suite covering the finance/executive/forecast/chat endpoints and the offline categorizer, all exercised in synthetic mode (no live Snowflake account was available to test the live-mode code paths in this environment; they are architecturally complete but unexercised end-to-end).

## API behavior

- `/api/v1/finance/overview`, `/accounts`, `/transactions` return the account, transaction, and category snapshot.
- `/api/v1/analytics/executive-summary` returns the leadership packet.
- `/api/v1/analytics/forecast` returns the next-month burn-rate forecast.
- `/api/v1/analytics/stream` emits Server-Sent Events with executive-summary updates.
- `/api/v1/chat/ask` answers a natural-language leadership question grounded in the current snapshot.
- `/health` is a simple health probe and is exempt from rate limiting.

## Frontend structure

- `frontend/src/app/layout.tsx` sets the global shell, fonts, and page metadata.
- `frontend/src/app/globals.css` provides the dark Snowflake-style visual system.
- `frontend/src/app/page.tsx` redirects users into the dashboard.
- `frontend/src/app/dashboard/page.tsx` is a client component that owns state, subscribes to the SSE stream, and composes the panel components below.
- `frontend/src/lib/types.ts`, `lib/format.ts`, `lib/api.ts` hold shared TypeScript types, formatters, and fetch helpers (including `askFinLake` and `fetchForecast`).
- `frontend/src/components/` — one component per dashboard panel: `HeroHeader`, `KpiTiles`, `CashflowChart`, `BoardPacket`, `PriorityPanel`, `RiskOpportunityPanel`, `BudgetPressure`, `AccountsList`, `TransactionsList`, plus `AskFinLakePanel` (the GenAI chat UI) and `ForecastTile` (the burn-rate forecast chart).

## Data flow

1. The dashboard loads finance and executive summary data from the backend.
2. The backend decides whether to query Snowflake or return synthetic operating data.
3. The executive stream updates the live packet through SSE.
4. The dashboard derives charts, board notes, and decision panels from the returned data.
5. The Ask FinLake panel and forecast tile call their own endpoints independently, each reporting `data_mode`/`engine` so the UI never implies live AI when the local fallback answered.

## Snowflake AI assets

- `snowflake/pipelines/cortex_intelligence.sql` — `CLASSIFY_TRANSACTION_LLM` (Cortex COMPLETE), `RECONCILE_AI_CATEGORIES` (batch categorization), `FORECAST_NEXT_MONTH_BURN_RATE` (Snowpark ML `LinearRegression`), and `LEDGER_SEARCH_SERVICE` (Cortex Search over transaction ledger rows). Depends on `pipelines/dynamic_tables.sql`'s `MONTHLY_BUDGET_AGGREGATES` using the positive-income sign convention.
- `snowflake/snowpark/udf_categorize.py` and `sp_forecast.py` are the honestly-labeled offline counterparts the backend actually runs in synthetic mode — not decorative stubs.

## Deployment and validation

- The frontend can be built with `npm run build` and served with `next start`; `npm run lint` is part of CI.
- The backend runs with `uvicorn src.main:app`; `pytest` is part of CI.
- The app is designed to work with live Snowflake data when configured, but still supports local presentation without credentials. AI features are architecturally complete for live Snowflake Cortex/Snowpark ML but have only been exercised in synthetic mode in this environment — validate the live path against a real account before relying on it in a demo.