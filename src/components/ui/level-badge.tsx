import { FRAUD_LEVEL_META, SCORE_LEVEL_META, TRUST_LEVEL_META } from "@/lib/constants";
import type { FraudLevel, ScoreLevel } from "@/lib/types";
import { cn } from "@/lib/utils";

import { Badge, type BadgeProps } from "./badge";

export interface LevelBadgeProps extends Omit<BadgeProps, "tone"> {
  tone: BadgeProps["tone"];
}

/** Универсальный статус-бейдж с точкой. */
export function LevelBadge({ className, dot = true, ...props }: LevelBadgeProps) {
  return <Badge dot={dot} className={cn("font-semibold", className)} {...props} />;
}

export interface RiskBadgeProps extends Omit<BadgeProps, "tone" | "children"> {
  level: FraudLevel;
  /** fraud — риск накрутки, trust — надёжность продавца по индексу доверия. */
  kind?: "fraud" | "trust";
  short?: boolean;
}

/** Бейдж уровня риска накрутки или надёжности продавца. */
export function RiskBadge({ level, kind = "fraud", short = false, ...props }: RiskBadgeProps) {
  const meta = kind === "fraud" ? FRAUD_LEVEL_META[level] : TRUST_LEVEL_META[level];
  return (
    <LevelBadge tone={meta.tone} {...props}>
      {short ? meta.short : meta.label}
    </LevelBadge>
  );
}

export interface ScoreBadgeProps extends Omit<BadgeProps, "tone" | "children"> {
  level: ScoreLevel;
  short?: boolean;
}

/** Бейдж уровня общего балла объявления. */
export function ScoreBadge({ level, short = false, ...props }: ScoreBadgeProps) {
  const meta = SCORE_LEVEL_META[level];
  return (
    <LevelBadge tone={meta.tone} {...props}>
      {short ? meta.short : meta.label}
    </LevelBadge>
  );
}
