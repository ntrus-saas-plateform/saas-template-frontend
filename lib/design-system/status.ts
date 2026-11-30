/**
 * Typed semantic status model for Okapi Edge (UX-02).
 * Operational / provisioning / subscription / financial statuses stay distinct.
 */

export type OperationalStatus =
  | "healthy"
  | "degraded"
  | "unavailable"
  | "unknown"
  | "pending"
  | "in_progress"
  | "completed"
  | "failed"
  | "cancelled";

export type FeedbackTone =
  | "neutral"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "primary";

export type StatusVisual = {
  tone: FeedbackTone;
  label: string;
  /** CSS color token for the foreground */
  fgVar: string;
  /** CSS soft background token */
  softVar: string;
  /** Never treat unknown as healthy */
  assertive: boolean;
};

const OPERATIONAL: Record<OperationalStatus, StatusVisual> = {
  healthy: {
    tone: "success",
    label: "Healthy",
    fgVar: "var(--status-healthy)",
    softVar: "var(--status-healthy-soft)",
    assertive: false,
  },
  degraded: {
    tone: "warning",
    label: "Degraded",
    fgVar: "var(--status-degraded)",
    softVar: "var(--status-degraded-soft)",
    assertive: true,
  },
  unavailable: {
    tone: "danger",
    label: "Unavailable",
    fgVar: "var(--status-unavailable)",
    softVar: "var(--status-unavailable-soft)",
    assertive: true,
  },
  unknown: {
    tone: "neutral",
    label: "Unknown",
    fgVar: "var(--status-unknown)",
    softVar: "var(--status-unknown-soft)",
    assertive: false,
  },
  pending: {
    tone: "info",
    label: "Pending",
    fgVar: "var(--status-pending)",
    softVar: "var(--status-pending-soft)",
    assertive: false,
  },
  in_progress: {
    tone: "primary",
    label: "In progress",
    fgVar: "var(--status-in-progress)",
    softVar: "var(--status-in-progress-soft)",
    assertive: false,
  },
  completed: {
    tone: "success",
    label: "Completed",
    fgVar: "var(--status-completed)",
    softVar: "var(--status-healthy-soft)",
    assertive: false,
  },
  failed: {
    tone: "danger",
    label: "Failed",
    fgVar: "var(--status-failed)",
    softVar: "var(--status-unavailable-soft)",
    assertive: true,
  },
  cancelled: {
    tone: "neutral",
    label: "Cancelled",
    fgVar: "var(--status-cancelled)",
    softVar: "var(--status-unknown-soft)",
    assertive: false,
  },
};

/** Normalize free-form API status strings into operational semantics. */
export function resolveOperationalStatus(
  raw?: string | null,
): OperationalStatus {
  if (!raw) return "unknown";
  const s = raw.trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (
    ["ACTIVE", "HEALTHY", "UP", "OK", "ONLINE", "READY", "NOMINAL"].includes(s)
  ) {
    return "healthy";
  }
  if (
    ["DEGRADED", "PARTIAL", "WARNING", "SUSPENDED", "THROTTLED"].includes(s)
  ) {
    return "degraded";
  }
  if (
    [
      "DOWN",
      "UNAVAILABLE",
      "OFFLINE",
      "CRITICAL",
      "ERROR",
      "DEACTIVATED",
      "RETIRED",
      "ARCHIVED",
    ].includes(s)
  ) {
    return "unavailable";
  }
  if (
    ["PENDING", "QUEUED", "SCHEDULED", "DRAFT", "CONFIGURING"].includes(s)
  ) {
    return "pending";
  }
  if (
    [
      "IN_PROGRESS",
      "RUNNING",
      "PROCESSING",
      "PROVISIONING",
      "SYNCING",
      "ACTIVATING",
    ].includes(s)
  ) {
    return "in_progress";
  }
  if (["COMPLETED", "DONE", "SUCCESS", "SUCCEEDED"].includes(s)) {
    return "completed";
  }
  if (["FAILED", "FAILURE", "REJECTED"].includes(s)) return "failed";
  if (["CANCELLED", "CANCELED", "ABORTED"].includes(s)) return "cancelled";
  return "unknown";
}

export function operationalVisual(status: OperationalStatus): StatusVisual {
  return OPERATIONAL[status];
}

export function feedbackToneClasses(tone: FeedbackTone): {
  fg: string;
  soft: string;
} {
  switch (tone) {
    case "success":
      return { fg: "text-[var(--success)]", soft: "bg-[var(--success-soft)]" };
    case "warning":
      return { fg: "text-[var(--warning)]", soft: "bg-[var(--warning-soft)]" };
    case "danger":
      return { fg: "text-[var(--danger)]", soft: "bg-[var(--danger-soft)]" };
    case "info":
      return { fg: "text-[var(--info)]", soft: "bg-[var(--info-soft)]" };
    case "primary":
      return { fg: "text-[var(--primary)]", soft: "bg-[var(--primary-soft)]" };
    default:
      return {
        fg: "text-[var(--text-secondary)]",
        soft: "bg-[var(--surface-muted)]",
      };
  }
}

/**
 * Domain / governance / severity string → feedback tone for Badge/StatusBadge.
 * UNKNOWN / STALE map to warning|neutral — never success.
 */
export function feedbackToneFromStatus(
  status: string | undefined | null,
): FeedbackTone {
  if (!status) return "neutral";
  const s = status.toUpperCase().replace(/[\s-]+/g, "_");
  if (
    [
      "ACTIVE",
      "APPROVED",
      "COMPLETED",
      "FRESH",
      "HEALTHY",
      "OK",
      "SUCCESS",
      "SUCCEEDED",
      "RESOLVED",
      "OPERATIONAL",
      "DONE",
      "VERIFIED",
    ].includes(s)
  ) {
    return "success";
  }
  if (
    [
      "FAILED",
      "REJECTED",
      "NON_COMPLIANT",
      "CRITICAL",
      "TERMINATED",
      "ERROR",
      "DOWN",
      "UNAVAILABLE",
      "MAJOR",
      "HIGH",
      "SEV0",
      "SEV1",
      "MAJOR_OUTAGE",
      "CANCELLED",
      "CANCELED",
    ].includes(s)
  ) {
    return "danger";
  }
  if (
    [
      "STALE",
      "UNKNOWN",
      "WAITING_APPROVAL",
      "PENDING",
      "DEGRADED",
      "SUSPENDED",
      "REQUESTED",
      "PARTIAL",
      "WARNING",
      "MEDIUM",
      "LOW",
      "DRAFT",
      "ACKNOWLEDGED",
    ].includes(s)
  ) {
    return "warning";
  }
  if (["INFO", "INFORMATIONAL", "OPEN", "SCHEDULED"].includes(s)) {
    return "info";
  }
  return "info";
}

/** Badge-compatible tone (excludes primary/neutral aliases used by Badge). */
export function badgeToneFromStatus(
  status: string | undefined | null,
): "default" | "success" | "warning" | "danger" | "info" {
  const tone = feedbackToneFromStatus(status);
  if (tone === "neutral" || tone === "primary") return "default";
  return tone;
}
