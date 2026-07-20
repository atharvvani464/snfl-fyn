# FinLake AI — CLI Demo Verification

Verified by running the real backend and frontend via CLI, end to end, on 2026-07-18. All output below is captured directly from the running app in synthetic/offline mode (no live Snowflake credentials configured in this environment) — no numbers are invented. This record is the source of truth for every figure quoted in the slide deck.

## How it was run

```bash
# Backend (port 8001 — port 8000 was occupied by an unrelated local project)
cd backend && source ../.venv/bin/activate
uvicorn src.main:app --port 8001

# Frontend (pointed at the backend above)
cd frontend
NEXT_PUBLIC_API_BASE_URL=http://localhost:8001 npm run dev -- --port 3001
```

## Health check

```
$ curl http://localhost:8001/health
{"status":"ok"}
```

## Dashboard

```
$ curl -o /dev/null -w "%{http_code}" http://localhost:3001/dashboard
200
```
Next.js compiled and served `/dashboard` cleanly; no runtime errors in the dev server log.

## Finance overview (`/api/v1/finance/overview`, via the Next.js API proxy)

- Assets: **$2,123,500,000**
- Income: **$93,390,000**, Spend: **$47,420,000**, Net flow: **$45,970,000**
- Savings rate: **49.2%**
- 4 accounts, led by Treasury reserve at $1,247,000,000

## Executive summary (`/api/v1/analytics/executive-summary`)

- `data_mode`: `synthetic`
- Health score: **100/100**, status **Healthy**
- Headline: *"Healthy operating profile with 49.2% savings rate and positive net flow."*
- 3 months of cash flow history (Apr–Jun 2026)

## Forecast (`/api/v1/analytics/forecast`)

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
Confirms the offline linear-regression forecast engine runs and produces a sane, trend-consistent prediction with no external ML dependency.

## Ask FinLake (`POST /api/v1/chat/ask`) — real answers, six distinct intents

| Question | Answer | Engine |
|---|---|---|
| What is our savings rate? | "Savings rate is 49.2%, which is healthy for the current operating profile. Net flow stands at $45,970,000, putting overall health at 'Healthy'." | `local-rules` |
| What is our biggest spend category? | "The largest spend category is cloud_infra at $13,350,000. people follows at $12,100,000." | `local-rules` |
| How healthy are we and what risks should we watch? | "Health score is 100/100 (Healthy). Primary risk to watch: Concentration in cloud_infra." | `local-rules` |
| What is the cash flow trend and forecast for next month? | "Latest month (2026-06) net flow is $9,590,000, softening versus the prior month. Projected next-month burn is $16,246,667 (increasing)." | `local-rules` |
| What are our account balances? | "Total liquidity across 4 accounts is $2,123,500,000, led by Treasury reserve at $1,247,000,000." | `local-rules` |
| Are we over budget anywhere? | "2 categories are running over budget: tax ($1,600,000 over), treasury ($1,890,000 over)." | `local-rules` |

Every response also carries a `data_mode` and per-answer `citations` (e.g. `"Savings rate: 49.2%"`, `"Forecast burn: $16,246,667"`), so an answer is always traceable to the exact figures it used — confirmed by inspecting the raw JSON, not just the prose.

An unrecognized question ("tell me something interesting") still returned a dynamically computed summary rather than a static string, and an empty question was correctly rejected with `HTTP 422` by request validation.

## Live executive stream (`/api/v1/analytics/stream`, Server-Sent Events)

```
$ curl -N --max-time 7 http://localhost:3001/api/v1/analytics/stream
event: executive-summary
data: {"snapshot_date":"2026-06-27","data_mode":"synthetic","health_status":"Healthy",...}
```
Confirmed the stream opens and pushes a live executive-summary event over SSE.

## Fix made during this verification pass

While reviewing the budget-variance chat citations, found a cosmetic formatting bug: negative dollar amounts rendered as `$-1,600,000` instead of `-$1,600,000` in citation chips (`backend/src/core/chat_engine.py::_money`). Fixed and re-verified — citations now read `-$1,600,000` / `-$1,890,000`, matching the correctly-formatted prose answer.

## Regression suite

```
$ cd backend && pytest -q
21 passed in 0.44s

$ cd frontend && npm run lint
✔ No ESLint warnings or errors

$ cd frontend && npm run build
✓ Compiled successfully
✓ Generating static pages (5/5)
```

## Conclusion

The full stack — dashboard, live SSE stream, forecast, and GenAI chat — runs and responds correctly end to end in synthetic/offline mode via plain CLI commands, with all 21 backend tests, lint, and the production build passing. The live-Snowflake code paths (Cortex COMPLETE, Snowpark ML stored procedure) are architecturally complete but were not exercised here, since no live Snowflake account is available in this environment — call this out explicitly if asked in the demo.
