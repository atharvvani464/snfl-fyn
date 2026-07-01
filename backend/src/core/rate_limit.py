from __future__ import annotations

from asyncio import Lock
from collections import defaultdict, deque
from time import monotonic

from fastapi import HTTPException, Request, status

from src.core.config import settings

RATE_LIMIT_WINDOW_SECONDS = 60.0
RATE_LIMIT_EXEMPT_PATHS = {"/health"}

_requests_by_client: dict[str, deque[float]] = defaultdict(deque)
_rate_limit_lock = Lock()


def _client_identifier(request: Request) -> str:
    forwarded_for = request.headers.get("x-forwarded-for")
    if forwarded_for:
        return forwarded_for.split(",", 1)[0].strip() or "unknown"

    client = request.client
    if client and client.host:
        return client.host

    return "unknown"


async def enforce_rate_limit(request: Request) -> None:
    if request.method == "OPTIONS" or request.url.path in RATE_LIMIT_EXEMPT_PATHS:
        return

    max_requests = max(0, settings.api_rate_limit_requests_per_minute)
    if max_requests == 0:
        return

    now = monotonic()
    client_id = _client_identifier(request)

    async with _rate_limit_lock:
        bucket = _requests_by_client[client_id]
        cutoff = now - RATE_LIMIT_WINDOW_SECONDS

        while bucket and bucket[0] <= cutoff:
            bucket.popleft()

        if len(bucket) >= max_requests:
            retry_after = max(1, int(RATE_LIMIT_WINDOW_SECONDS - (now - bucket[0])))
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Rate limit exceeded. Please retry shortly.",
                headers={"Retry-After": str(retry_after)},
            )

        bucket.append(now)