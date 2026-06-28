# FinLake AI / sniffl

This repository is a merged FinLake AI scaffold for Snowflake finance workflows, dashboarding, and lightweight CI checks.

## Layout

- `backend/` - FastAPI service with live-or-demo finance and cashflow endpoints
- `frontend/` - Next.js App Router dashboard for portfolio and liquidity views
- `snowflake/` - SQL and Snowpark assets for the Snowflake finance layer
- `.github/workflows/` - GitHub Actions CI for backend syntax and frontend build checks

## What it does

- Loads finance summaries from Snowflake when credentials are present.
- Falls back to demo portfolio and cashflow data when Snowflake is unavailable.
- Presents a dashboard with assets, income, spend, savings rate, alerts, accounts, and recent transactions.
- Includes Snowflake setup scripts for operational tables, budgets, dynamic tables, and analytics views.

## Run locally

1. Copy `.env.example` to `.env` and fill in Snowflake values if you have them.
2. In `backend/`, install Python packages and run `uvicorn src.main:app --reload --port 8000`.
3. In `frontend/`, install Node packages and run `npm run dev`.
4. Open `http://localhost:3000` for the dashboard or `http://localhost:8000/docs` for the API docs.

## Snowflake finance workflow

- Run `snowflake/setup_workspace.sql` to create the database, schema, warehouse, tables, and stage.
- Use the files in `snowflake/pipelines/` as the starting point for transactions, budgets, and dynamic tables.
- The backend will query Snowflake when `SNOWFLAKE_ACCOUNT`, `SNOWFLAKE_USER`, and `SNOWFLAKE_PASSWORD` are set; otherwise it uses demo data.

## GitHub

This repo is already initialized and pushed to `origin` on `main`.
