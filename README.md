# FinLake AI / sniffl

This repository is a merged FinLake AI scaffold for Snowflake finance workflows, dashboarding, and lightweight CI checks.

## Layout

- `backend/` - FastAPI service with live or synthetic finance and cashflow endpoints
- `frontend/` - Next.js App Router dashboard for portfolio and liquidity views
- `snowflake/` - SQL and Snowpark assets for the Snowflake finance layer
- `.github/workflows/` - GitHub Actions CI for backend syntax and frontend build checks

## What it does

- Loads finance summaries from Snowflake when credentials are present.
- Falls back to a synthetic leadership-grade operating model when Snowflake is unavailable.
- Serves a chart-first command center with monthly run-rate telemetry, budget pressure, alerts, accounts, and transactions.
- Serves an executive control room with a health score, board notes, priorities, risks, and a live stream feed.
- Includes Snowflake setup scripts for the workspace, CDC stream, task pipeline, dynamic tables, Iceberg archive, and Snowpark helpers.

## Run locally

1. Copy `.env.example` to `.env` and fill in Snowflake values if you have them.
2. In `backend/`, install Python packages and run `uvicorn src.main:app --reload --port 8000`.
3. In `frontend/`, install Node packages and run `npm run dev`.
4. Open `http://localhost:3000` for the dashboard or `http://localhost:8000/docs` for the API docs.

## Executive surfaces

- `/api/v1/analytics/executive-summary` returns the leadership packet used by the dashboard.
- `/api/v1/analytics/stream` streams executive-summary updates as Server-Sent Events.
- `/api/v1/finance/overview` returns the balance-sheet and transaction snapshot.

## Snowflake finance workflow

- Run `snowflake/setup_workspace.sql` to create the role, database, schema, warehouse, and raw stage.
- Run `snowflake/pipelines/dynamic_tables.sql` to create the stream, ledger, task, and monthly aggregate dynamic table.
- Run `snowflake/pipelines/iceberg_setup.sql` to provision the external volume and historical Iceberg archive table.
- The backend will query Snowflake when `SNOWFLAKE_ACCOUNT`, `SNOWFLAKE_USER`, and `SNOWFLAKE_PASSWORD` are set; otherwise it uses synthetic operating data.

## GitHub

This repo is already initialized and pushed to `origin` on `main`.
