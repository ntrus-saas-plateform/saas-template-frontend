"use client";

import { humanizeCode } from "@/lib/edge/labels";
import { cn } from "@/lib/utils";
import {
  feedbackToneClasses,
  operationalVisual,
  resolveOperationalStatus,
  type FeedbackTone,
  type OperationalStatus,
} from "@/lib/design-system/status";

const OPERATIONAL_KEYS = new Set<string>([
  "healthy",
  "degraded",
  "unavailable",
  "unknown",
  "pending",
  "in_progress",
  "completed",
  "failed",
  "cancelled",
]);

function toOperational(
  status?: OperationalStatus | string | null,
): OperationalStatus {
  if (!status) return "unknown";
  if (OPERATIONAL_KEYS.has(status)) return status as OperationalStatus;
  return resolveOperationalStatus(status);
}

type Size = "sm" | "md";

export function StatusDot({
  status,
  className,
  title,
}: {
  status: OperationalStatus | string;
  className?: string;
  title?: string;
}) {
  const resolved = toOperational(status);
  const visual = operationalVisual(resolved);
  return (
    <span
      className={cn(
        "inline-block size-2 shrink-0 rounded-full",
        resolved === "unknown" && "opacity-70",
        className,
      )}
      style={{ backgroundColor: visual.fgVar }}
      title={title ?? visual.label}
      aria-label={title ?? visual.label}
      role="img"
    />
  );
}

/** API codes ("PENDING_REVIEW") read as words ("Pending review"); written labels are kept. */
function readable(label: string | undefined): string | undefined {
  return label && /^[A-Z][A-Z0-9_]*$/.test(label) ? humanizeCode(label) : label;
}

export function StatusBadge({
  status,
  label,
  tone,
  size = "sm",
  withDot = true,
  className,
}: {
  /** Operational status key or raw API string */
  status?: OperationalStatus | string | null;
  /** Override label */
  label?: string;
  /** Force feedback tone (skips operational mapping) */
  tone?: FeedbackTone;
  size?: Size;
  withDot?: boolean;
  className?: string;
}) {
  if (tone) {
    const classes = feedbackToneClasses(tone);
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-[var(--radius-full)] font-medium",
          size === "sm"
            ? "px-[var(--space-2)] py-[var(--space-1)] type-xs"
            : "px-[var(--space-3)] py-[var(--space-1)] type-sm",
          classes.soft,
          classes.fg,
          className,
        )}
      >
        {withDot ? (
          <span className="size-1.5 rounded-full bg-current" aria-hidden />
        ) : null}
        {readable(label) ?? tone}
      </span>
    );
  }

  const resolved = toOperational(status);
  const visual = operationalVisual(resolved);
  const classes = feedbackToneClasses(visual.tone);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[var(--radius-full)] font-medium",
        size === "sm"
          ? "px-[var(--space-2)] py-[var(--space-1)] type-xs"
          : "px-[var(--space-3)] py-[var(--space-1)] type-sm",
        classes.soft,
        classes.fg,
        className,
      )}
      aria-label={readable(label) ?? visual.label}
    >
      {withDot ? (
        <span className="size-1.5 rounded-full bg-current" aria-hidden />
      ) : null}
      {readable(label) ?? visual.label}
    </span>
  );
}
