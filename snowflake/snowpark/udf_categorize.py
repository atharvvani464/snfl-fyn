from typing import Any


def classify_transaction_llm(merchant: str) -> str:
    merchant_text = merchant.lower()
    if any(token in merchant_text for token in {"grocery", "restaurant", "coffee", "cafe"}):
        return "Food"
    if any(token in merchant_text for token in {"utility", "electric", "water", "internet"}):
        return "Utilities"
    if any(token in merchant_text for token in {"movie", "ticket", "streaming", "concert"}):
        return "Entertainment"
    if any(token in merchant_text for token in {"mortgage", "rent", "lease"}):
        return "Housing"
    if any(token in merchant_text for token in {"brokerage", "etf", "stock", "dividend"}):
        return "Investment"
    if any(token in merchant_text for token in {"payroll", "salary", "deposit"}):
        return "Salary"
    if any(token in merchant_text for token in {"amazon", "store", "shop", "market"}):
        return "Shopping"
    if any(token in merchant_text for token in {"flight", "air", "hotel", "travel"}):
        return "Travel"
    return "UNASSIGNED"


def main() -> dict[str, Any]:
    return {"status": "ready", "sample": classify_transaction_llm("Payroll deposit")}


if __name__ == "__main__":
    print(main())
