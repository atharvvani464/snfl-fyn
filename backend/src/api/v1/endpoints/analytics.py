from fastapi import APIRouter

router = APIRouter()


@router.get("/summary")
def summary() -> dict[str, str]:
    return {"message": "Analytics endpoint scaffold"}
