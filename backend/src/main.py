from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.api.v1.endpoints.analytics import router as analytics_router
from src.api.v1.endpoints.chat import router as chat_router
from src.api.v1.endpoints.finance import router as finance_router

app = FastAPI(title="FinLake AI API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analytics_router, prefix="/api/v1/analytics", tags=["analytics"])
app.include_router(chat_router, prefix="/api/v1/chat", tags=["chat"])
app.include_router(finance_router, prefix="/api/v1/finance", tags=["finance"])


@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}
