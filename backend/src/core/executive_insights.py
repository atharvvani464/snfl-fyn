from __future__ import annotations

from pydantic import BaseModel


class ExecutiveItem(BaseModel):
    title: str
    detail: str
    impact: str


class CategoryInsight(BaseModel):
    category: str
    spent: float
    income: float
    budget: float | None
    variance: float | None


def health_score(savings_rate: float, net_flow: float, assets: float) -> int:
    base = 48 + int(savings_rate * 120)
    if net_flow > 0:
        base += 10
    if assets > 1_000_000:
        base += 8
    return max(0, min(100, base))


def health_status(score: int, savings_rate: float, net_flow: float) -> str:
    if score >= 80 and savings_rate >= 0.2 and net_flow > 0:
        return "Healthy"
    if score >= 62 and net_flow >= 0:
        return "Stable"
    return "Watch"


def headline(status: str, summary: dict[str, object]) -> str:
    savings_rate = float(summary["savings_rate"])
    net_flow = float(summary["net_flow"])
    if net_flow >= 0 and savings_rate >= 0.2:
        return f"Healthy operating profile with {savings_rate:.1%} savings rate and positive net flow."
    if status == "Watch":
        return "Cash discipline needs attention before the next allocation cycle."
    return "Operating state is balanced but benefits from tighter category control."


def build_risks(categories: list[CategoryInsight], summary: dict[str, object], score: int) -> list[ExecutiveItem]:
    risks: list[ExecutiveItem] = []
    if score < 70:
        risks.append(
            ExecutiveItem(
                title="Operating margin tightening",
                detail=f"Net flow is {float(summary['net_flow']):,.0f}, so the margin buffer is not yet generous.",
                impact="Leadership should watch the next allocation cycle closely.",
            )
        )
    if categories:
        lead = categories[0]
        risks.append(
            ExecutiveItem(
                title=f"Concentration in {lead.category}",
                detail=f"This category accounts for the largest spend block at {lead.spent:,.0f}.",
                impact="A single category can distort the monthly plan if it accelerates unexpectedly.",
            )
        )
    return risks[:2]
