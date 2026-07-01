# Executive Summary

FinLake AI is a leadership control room for finance and treasury visibility. It combines live Snowflake data when credentials are available with synthetic leadership-grade operating data when Snowflake is unavailable, so the app always renders a usable board packet.

## What leadership sees

- Health score and operating posture at a glance.
- Assets, income, spend, net flow, and savings rate.
- Monthly cash flow trend to show whether momentum is strengthening or weakening.
- Top budget categories with variance context.
- Priority actions, risks, and opportunities translated into decision language.
- A live executive stream feed that updates the board packet over SSE.

## Key guidance captured by the app

- Preserve savings discipline when the current margin is healthy.
- Watch concentration risk in the largest spend categories.
- Reinvest unused budget into reserve coverage or growth capacity.
- Add guardrails when category spend drifts above plan.
- Use the Snowflake pipeline to replace synthetic data with live operational telemetry when available.

## Why it is useful

The dashboard is designed to support fast executive interpretation rather than raw data inspection. It turns finance, cash flow, and governance signals into a short list of actions leadership can review in seconds.

## Current operating mode

- Live Snowflake mode: used when Snowflake settings are present and the backend can query operational tables.
- Synthetic mode: used when Snowflake is unavailable, keeping the app presentation-ready and deterministic.