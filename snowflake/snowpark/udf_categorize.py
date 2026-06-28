from typing import Any


def categorize_transaction(amount: float, source: str) -> str:
    if amount >= 10000:
        return "large"
    if source.lower() in {"salary", "payroll"}:
        return "income"
    return "general"


def main() -> dict[str, Any]:
    return {"status": "ready"}


if __name__ == "__main__":
    print(main())
