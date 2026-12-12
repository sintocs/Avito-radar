import { CheckCircle2, Info, ShieldAlert, TriangleAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { severityLabel } from "@/components/ui/tone";
import type { ListingWarning, RiskSeverity } from "@/lib/types";
import { cn } from "@/lib/utils";

const warningMeta: Record<
  RiskSeverity,
  { icon: typeof Info; className: string }
> = {
  info: { icon: Info, className: "border-border bg-surface-muted/50 text-muted" },
  low: { icon: Info, className: "border-border bg-surface-muted/50 text-muted" },
  medium: {
    icon: TriangleAlert,
    className: "border-warning/30 bg-warning-soft/55 text-warning",
  },
  high: { icon: ShieldAlert, className: "border-danger/30 bg-danger-soft/55 text-danger" },
};

export interface WarningsListProps {
  warnings: ListingWarning[];
  className?: string;
}

/** Предупреждения объявления с честной формулировкой «признак, не доказательство». */
export function WarningsList({ warnings, className }: WarningsListProps) {
  if (warnings.length === 0) {
    return (
      <Card className={cn("border-success/25 bg-success-soft/35 p-5", className)}>
        <div className="flex gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
          <div>
            <h2 className="font-display text-base font-semibold tracking-tight">Серьёзных предупреждений нет</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Автоматическая проверка не нашла выраженных сигналов риска. Это не заменяет личную проверку
              товара и продавца.
            </p>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className={cn("p-5 sm:p-6", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-base font-semibold tracking-tight">На что стоит обратить внимание</h2>
        <Badge tone="neutral" size="sm">
          {warnings.length} {warnings.length === 1 ? "предупреждение" : warnings.length < 5 ? "предупреждения" : "предупреждений"}
        </Badge>
      </div>

      <ul className="mt-4 space-y-2.5">
        {warnings.map((warning) => {
          const meta = warningMeta[warning.severity];
          const Icon = meta.icon;
          return (
            <li key={warning.code} className={cn("rounded-2xl border p-3.5", meta.className)}>
              <div className="flex items-start gap-2.5">
                <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[0.82rem] font-semibold">{warning.title}</p>
                    <span className="text-[0.7rem] font-semibold uppercase tracking-[0.08em]">
                      {severityLabel[warning.severity]}
                    </span>
                  </div>
                  <p className="mt-1 text-[0.78rem] leading-relaxed text-foreground/75">{warning.description}</p>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-4 text-[0.68rem] leading-relaxed text-muted">
        Это признаки, которые стоит проверить, а не доказательство недобросовестности продавца.
      </p>
    </Card>
  );
}
