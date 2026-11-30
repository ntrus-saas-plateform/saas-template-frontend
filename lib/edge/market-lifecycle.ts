/**
 * Commercial market status transitions — mirrors backend
 * `commercial.entity.ts` CommercialMarketStatus state machine.
 */

export const MARKET_STATUSES = [
  "DRAFT",
  "RESEARCHING",
  "ACTIVE",
  "SUSPENDED",
  "DEPRECATED",
  "ARCHIVED",
] as const;

export type MarketStatus = (typeof MARKET_STATUSES)[number];

const ALLOWED: Readonly<Record<MarketStatus, readonly MarketStatus[]>> = {
  DRAFT: ["RESEARCHING", "ARCHIVED"],
  RESEARCHING: ["DRAFT", "ACTIVE", "ARCHIVED"],
  ACTIVE: ["SUSPENDED", "DEPRECATED"],
  SUSPENDED: ["ACTIVE", "DEPRECATED"],
  DEPRECATED: ["ARCHIVED"],
  ARCHIVED: [],
};

export function allowedMarketStatusTargets(from: string): MarketStatus[] {
  return [...(ALLOWED[from as MarketStatus] ?? [])];
}

export function canTransitionMarketStatus(from: string, to: string): boolean {
  if (from === to) return true;
  return allowedMarketStatusTargets(from).includes(to as MarketStatus);
}
