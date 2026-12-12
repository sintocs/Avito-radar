import { cn } from "@/lib/utils";

export interface SkeletonProps {
  className?: string;
}

/** Базовый скелетон загрузки. */
export function Skeleton({ className }: SkeletonProps) {
  return <div aria-hidden="true" className={cn("animate-pulse rounded-lg bg-surface-muted", className)} />;
}

export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div aria-hidden="true" className={cn("space-y-2.5", className)}>
      {Array.from({ length: lines }).map((_, index) => (
        <div
          key={index}
          className={cn("h-3 animate-pulse rounded-full bg-surface-muted", index === lines - 1 ? "w-2/3" : "w-full")}
        />
      ))}
    </div>
  );
}
