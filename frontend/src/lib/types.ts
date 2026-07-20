export type FinanceOverview = {
  snapshot_date: string;
  summary: {
    assets: number;
    income: number;
    spend: number;
    net_flow: number;
    savings_rate: number;
  };
  accounts: Array<{ account: string; balance: number }>;
  transactions: Array<{ date: string; description: string; category: string; amount: number }>;
  category_breakdown: Array<{ category: string; spent: number; income: number; budget: number | null; variance: number | null }>;
  alerts: string[];
};

export type CashflowPoint = {
  month_start: string;
  inflow: number;
  outflow: number;
  net_flow: number;
};

export type CategoryInsight = {
  category: string;
  spent: number;
  income: number;
  budget: number | null;
  variance: number | null;
};

export type ExecutiveItem = {
  title: string;
  detail: string;
  impact: string;
};

export type ExecutiveSummary = {
  snapshot_date: string;
  data_mode: string;
  health_status: string;
  health_score: number;
  headline: string;
  subheadline: string;
  assets: number;
  income: number;
  spend: number;
  net_flow: number;
  savings_rate: number;
  monthly_cashflow: CashflowPoint[];
  top_categories: CategoryInsight[];
  priorities: ExecutiveItem[];
  risks: ExecutiveItem[];
  opportunities: ExecutiveItem[];
  board_notes: string[];
  stream_status: string;
};

export type ChatAnswer = {
  answer: string;
  data_mode: string;
  engine: string;
  citations: string[];
};

export type ForecastResponse = {
  data_mode: string;
  engine: string;
  predicted_next_month_burn: number;
  predicted_month_label: string;
  trend_direction: string;
  trend_confidence: string;
  historical_points_used: number;
  basis: CashflowPoint[];
};

export const syntheticOverview: FinanceOverview = {
  snapshot_date: "2026-06-27",
  summary: { assets: 0, income: 0, spend: 0, net_flow: 0, savings_rate: 0 },
  accounts: [],
  transactions: [],
  category_breakdown: [],
  alerts: [],
};

export const syntheticExecutive: ExecutiveSummary = {
  snapshot_date: "2026-06-27",
  data_mode: "synthetic",
  health_status: "Watch",
  health_score: 0,
  headline: "Synthetic executive stream starting up.",
  subheadline: "Waiting for the backend executive summary.",
  assets: 0,
  income: 0,
  spend: 0,
  net_flow: 0,
  savings_rate: 0,
  monthly_cashflow: [],
  top_categories: [],
  priorities: [],
  risks: [],
  opportunities: [],
  board_notes: [],
  stream_status: "synthetic-stream",
};
