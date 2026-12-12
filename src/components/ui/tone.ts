import type { FraudLevel, RiskSeverity, ScoreLevel } from "@/lib/types";

/** Семантические тона, общие для бейджей, шкал и колец. */
export type Tone = "accent" | "success" | "warning" | "danger" | "neutral";

export const toneText: Record<Tone, string> = {
  accent: "text-accent-strong",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  neutral: "text-muted",
};

export const toneBadge: Record<Tone, string> = {
  accent: "border-accent/25 bg-accent-soft text-accent-strong",
  success: "border-success/25 bg-success-soft text-success",
  warning: "border-warning/25 bg-warning-soft text-warning",
  danger: "border-danger/25 bg-danger-soft text-danger",
  neutral: "border-border bg-surface-muted text-muted",
};

export const toneBar: Record<Tone, string> = {
  accent: "bg-accent",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  neutral: "bg-muted",
};

export const toneStroke: Record<Tone, string> = {
  accent: "stroke-accent",
  success: "stroke-success",
  warning: "stroke-warning",
  danger: "stroke-danger",
  neutral: "stroke-muted",
};

export const toneSoftBg: Record<Tone, string> = {
  accent: "bg-accent-soft",
  success: "bg-success-soft",
  warning: "bg-warning-soft",
  danger: "bg-danger-soft",
  neutral: "bg-surface-muted",
};

export const toneBorder: Record<Tone, string> = {
  accent: "border-accent/30",
  success: "border-success/30",
  warning: "border-warning/30",
  danger: "border-danger/30",
  neutral: "border-border",
};

/** Тон по числовому баллу 0–100. */
export function scoreTone(score: number): Tone {
  if (score >= 85) return "success";
  if (score >= 70) return "accent";
  if (score >= 50) return "warning";
  return "danger";
}

export function scoreLevelTone(level: ScoreLevel): Tone {
  switch (level) {
    case "excellent":
      return "success";
    case "good":
      return "accent";
    case "fair":
      return "warning";
    case "risky":
      return "danger";
  }
}

export function fraudTone(level: FraudLevel): Tone {
  switch (level) {
    case "low":
      return "success";
    case "medium":
      return "warning";
    case "high":
      return "danger";
  }
}

/** Тон для severity предупреждений объявления. */
export function severityTone(severity: RiskSeverity): Tone {
  switch (severity) {
    case "high":
      return "danger";
    case "medium":
      return "warning";
    case "low":
    case "info":
      return "neutral";
  }
}

export const severityLabel: Record<RiskSeverity, string> = {
  high: "Высокая важность",
  medium: "Средняя важность",
  low: "Низкая важность",
  info: "Информация",
};
