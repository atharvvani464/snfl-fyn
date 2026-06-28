# FinLake AI Scaffold

This workspace contains a working scaffold based on `finlake_instructions.pdf`.

## Layout

- `backend/` - FastAPI service with finance overview endpoints
- `frontend/` - Next.js App Router dashboard
- `snowflake/` - SQL and Snowpark assets for the Snowflake finance layer

## Run locally

1. Copy `.env.example` to `.env` and fill in Snowflake values if you have them.
2. In `backend/`, install Python packages and run `uvicorn src.main:app --reload --port 8000`.
3. In `frontend/`, install Node packages and run `npm run dev`.
4. Open `http://localhost:3000` for the dashboard or `http://localhost:8000/docs` for the API docs.

## Snowflake finance workflow

- Run `snowflake/setup_workspace.sql` to create the database, schema, warehouse, and stage.
- Use the files in `snowflake/pipelines/` as the starting point for transactions, budgets, and storage-layer work.
- Replace the demo data in `backend/src/core/finance_demo.py` with live Snowflake queries once credentials are configured.

## GitHub deployment

This folder is not a Git repository yet. To publish it to GitHub, initialize Git here, add your remote, and push the main branch after you create the repository on GitHub.
