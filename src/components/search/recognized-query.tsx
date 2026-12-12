import { Sparkles } from "lucide-react";

import type { ParsedQuery } from "@/lib/types";

export interface RecognizedQueryProps {
  parsed: ParsedQuery;
}

/** Объясняет, как Радар разобрал естественно-языковой запрос. */
export function RecognizedQuery({ parsed }: RecognizedQueryProps) {
  const chips = [
    ...(parsed.keywords.length > 0 ? [`Ключевые слова: ${parsed.keywords.join(", ")}`] : []),
    ...parsed.notes,
  ];

  if (chips.length === 0) return null;

  return (
    <div className="rounded-2xl border border-border bg-surface/65 px-3.5 py-3 backdrop-blur-sm">
      <p className="flex items-center gap-1.5 text-[0.72rem] font-semibold text-foreground">
        <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
        Радар понял запрос
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {chips.slice(0, 6).map((chip) => (
          <span
            key={chip}
            className="rounded-full border border-border bg-background/60 px-2.5 py-1 text-[0.68rem] leading-snug text-muted"
          >
            {chip}
          </span>
        ))}
        {chips.length > 6 ? (
          <span className="rounded-full border border-border px-2.5 py-1 text-[0.68rem] text-muted">
            +{chips.length - 6}
          </span>
        ) : null}
      </div>
    </div>
  );
}
