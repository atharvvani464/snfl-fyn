import type { ChatAnswer, ExecutiveSummary, FinanceOverview, ForecastResponse } from "./types";
import { syntheticExecutive, syntheticOverview } from "./types";

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export async function loadOverview(): Promise<FinanceOverview> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/finance/overview`, { cache: "no-store" });
    if (!response.ok) {
      return syntheticOverview;
    }
    return (await response.json()) as FinanceOverview;
  } catch {
    return syntheticOverview;
  }
}

export async function loadExecutiveSummary(): Promise<ExecutiveSummary> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/analytics/executive-summary`, { cache: "no-store" });
    if (!response.ok) {
      return syntheticExecutive;
    }
    return (await response.json()) as ExecutiveSummary;
  } catch {
    return syntheticExecutive;
  }
}

export async function fetchForecast(): Promise<ForecastResponse> {
  const response = await fetch(`${API_BASE_URL}/api/v1/analytics/forecast`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error("forecast request failed");
  }
  return (await response.json()) as ForecastResponse;
}

export async function askFinLake(question: string): Promise<ChatAnswer> {
  const response = await fetch(`${API_BASE_URL}/api/v1/chat/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });
  if (!response.ok) {
    throw new Error("chat request failed");
  }
  return (await response.json()) as ChatAnswer;
}
