import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Trend = "up" | "down" | "flat";

export function KpiCard({
  label,
  value,
  hint,
  trend,
  trendLabel,
  icon,
  className,
  compact = false,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  trend?: Trend;
  trendLabel?: ReactNode;
  icon?: ReactNode;
  className?: string;
  compact?: boolean;
}) {
  const tone =
    trend === "down" ? "danger" : trend === "up" ? "success" : "info";
  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-4)] shadow-[var(--elevation-1-shadow)] transition-shadow hover:shadow-[var(--elevation-2-shadow)]",
        compact && "p-[var(--space-3)]",
        className,
      )}
    >
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 h-1 bg-[linear-gradient(90deg,var(--primary),var(--accent))]"
      />
      <div className={cn("flex items-start justify-between gap-3 pt-1", compact && "pt-0")}>
        <p className="type-label text-[var(--text-muted)]">{label}</p>
        {icon ? (
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--primary-soft)] text-[var(--primary)] [&_svg]:size-5"
          >
            {icon}
          </span>
        ) : null}
      </div>
      <p className={cn(
        compact
          ? "type-xl mt-[var(--space-1)] tabular-nums text-[var(--text-primary)]"
          : "type-2xl mt-[var(--space-2)] tabular-nums text-[var(--text-primary)]",
      )}>
        {value}
      </p>
      {trendLabel ? (
        <p className="mt-[var(--space-3)] inline-flex items-center gap-[var(--space-1)]">
          <span
            className={cn(
              "inline-flex items-center rounded-[var(--radius-full)] px-[var(--space-2)] py-[var(--space-1)] type-xs",
              tone === "success" && "bg-[var(--success-soft)] text-[var(--success)]",
              tone === "danger" && "bg-[var(--danger-soft)] text-[var(--danger)]",
              tone === "info" && "bg-[var(--primary-soft)] text-[var(--primary)]",
            )}
          >
            {trend === "down" ? "↓" : trend === "up" ? "↑" : null} {trendLabel}
          </span>
        </p>
      ) : null}
      {hint ? (
        <div className="mt-[var(--space-3)] border-t border-[var(--border-subtle)] pt-[var(--space-2)] type-xs text-[var(--text-muted)]">
          {hint}
        </div>
      ) : null}
    </section>
  );
}
