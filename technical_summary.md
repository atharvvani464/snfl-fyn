# Technical Summary

## Architecture

The application is split into three main areas:

- `backend/` contains the FastAPI service and Snowflake-facing logic.
- `frontend/` contains the Next.js App Router dashboard.
- `snowflake/` contains setup SQL, pipeline definitions, and Snowpark helpers.

## Backend structure

- `backend/src/main.py` creates the FastAPI app, configures CORS, and mounts the API routers.
- `backend/src/api/v1/endpoints/analytics.py` builds executive metrics, board notes, risks, opportunities, and the SSE executive stream.
- `backend/src/api/v1/endpoints/finance.py` exposes the finance overview endpoint.
- `backend/src/core/finance_service.py` is the data source selector. It uses Snowflake when credentials exist and falls back to synthetic operating data otherwise.
- `backend/src/core/finance_demo.py` contains the synthetic operating model used for fallback and presentation mode.
- `backend/src/core/snowflake_client.py` owns the lazy Snowpark session lifecycle.
- `backend/src/core/rate_limit.py` enforces request limits per client IP for API routes.

## API behavior

- `/api/v1/finance/overview` returns the account, transaction, and category snapshot.
- `/api/v1/analytics/executive-summary` returns the leadership packet.
- `/api/v1/analytics/stream` emits Server-Sent Events with executive-summary updates.
- `/health` is a simple health probe and is exempt from rate limiting.

## Frontend structure

- `frontend/src/app/layout.tsx` sets the global shell and fonts.
- `frontend/src/app/globals.css` provides the dark Snowflake-style visual system.
- `frontend/src/app/page.tsx` redirects users into the dashboard.
- `frontend/src/app/dashboard/page.tsx` is a client component that fetches the backend APIs, subscribes to the SSE stream, and renders the executive control room.

## Data flow

1. The dashboard loads finance and executive summary data from the backend.
2. The backend decides whether to query Snowflake or return synthetic operating data.
3. The executive stream updates the live packet through SSE.
4. The dashboard derives charts, board notes, and decision panels from the returned data.

## Deployment and validation

- The frontend can be built with `npm run build` and served with `next start`.
- The backend runs with `uvicorn src.main:app`.
- The app is designed to work with live Snowflake data when configured, but still supports local presentation without credentials.