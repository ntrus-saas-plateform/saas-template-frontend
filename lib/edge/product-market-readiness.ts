/**
 * Product × Market readiness — frontend mirrors of backend transition rules.
 * Authoritative evaluation stays on the backend.
 */

export const PRODUCT_MARKET_READINESS_STATUSES = [
  "NOT_ASSESSED",
  "IN_PROGRESS",
  "BLOCKED",
  "READY_FOR_REVIEW",
  "APPROVED",
  "REJECTED",
  "EXPIRED",
] as const;

export type ProductMarketReadinessStatus =
  (typeof PRODUCT_MARKET_READINESS_STATUSES)[number];

const TRANSITIONS: Record<string, readonly string[]> = {
  NOT_ASSESSED: ["IN_PROGRESS"],
  IN_PROGRESS: ["BLOCKED", "READY_FOR_REVIEW", "REJECTED"],
  BLOCKED: ["IN_PROGRESS", "REJECTED"],
  READY_FOR_REVIEW: ["APPROVED", "REJECTED", "IN_PROGRESS", "BLOCKED"],
  APPROVED: ["EXPIRED", "IN_PROGRESS"],
  REJECTED: ["IN_PROGRESS"],
  EXPIRED: ["IN_PROGRESS"],
};

export function allowedProductMarketReadinessTargets(
  from: string,
  blockers: readonly string[] = [],
): string[] {
  const targets = [...(TRANSITIONS[from] ?? [])];
  if (blockers.length > 0) {
    return targets.filter((t) => t !== "APPROVED");
  }
  return targets;
}
