from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi import Depends

from src.api.v1.endpoints.analytics import router as analytics_router
from src.api.v1.endpoints.chat import router as chat_router
from src.api.v1.endpoints.finance import router as finance_router
from src.core.config import settings
from src.core.rate_limit import enforce_rate_limit

app = FastAPI(title="FinLake AI API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in settings.cors_allow_origins.split(",") if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

rate_limit_dependency = [Depends(enforce_rate_limit)]

app.include_router(analytics_router, prefix="/api/v1/analytics", tags=["analytics"], dependencies=rate_limit_dependency)
app.include_router(chat_router, prefix="/api/v1/chat", tags=["chat"], dependencies=rate_limit_dependency)
app.include_router(finance_router, prefix="/api/v1/finance", tags=["finance"], dependencies=rate_limit_dependency)


@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}
