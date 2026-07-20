from fastapi import APIRouter

from src.core.finance_service import build_finance_overview

router = APIRouter()


@router.get("/overview")
def overview() -> dict[str, object]:
    return build_finance_overview()


@router.get("/accounts")
def accounts() -> dict[str, object]:
    overview = build_finance_overview()
    return {"accounts": overview["accounts"], "snapshot_date": overview["snapshot_date"]}


@router.get("/transactions")
def transactions() -> dict[str, object]:
    overview = build_finance_overview()
    return {"transactions": overview["transactions"], "snapshot_date": overview["snapshot_date"]}