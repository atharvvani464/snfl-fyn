from fastapi import APIRouter
from pydantic import BaseModel, Field

from src.core.chat_engine import ChatAnswer, answer_question

router = APIRouter()


class ChatRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=500)


@router.get("/status")
def status() -> dict[str, str]:
    return {"message": "Chat endpoint scaffold"}


@router.post("/ask", response_model=ChatAnswer)
def ask(request: ChatRequest) -> ChatAnswer:
    return answer_question(request.question)
