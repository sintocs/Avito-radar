import type { FraudLevel } from "@/lib/types";

/**
 * Единые UI-диапазоны риска накрутки.
 * Синхронизированы с порогами в src/server/analysis/review-fraud.ts:
 * riskScore < 30 — low, 30–59 — medium, >= 60 — high.
 */
export const FRAUD_RISK_BANDS = {
  low: { min: 0, max: 29, range: "0–29" },
  medium: { min: 30, max: 59, range: "30–59" },
  high: { min: 60, max: 100, range: "60–100" },
} as const satisfies Record<FraudLevel, { min: number; max: number; range: string }>;

export function fraudRiskRange(level: FraudLevel): string {
  return FRAUD_RISK_BANDS[level].range;
}
