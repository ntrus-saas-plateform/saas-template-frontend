/**
 * Product version lifecycle — mirrors backend product-version.entity transitions.
 * Publish remains a dedicated endpoint (not offered here).
 */

export const PRODUCT_VERSION_STATUSES = [
  "DRAFT",
  "CONFIGURING",
  "VALIDATION",
  "VALIDATED",
  "PUBLISHED",
  "DEPRECATED",
  "RETIRED",
  "ARCHIVED",
] as const;

export type ProductVersionStatus = (typeof PRODUCT_VERSION_STATUSES)[number];

const TRANSITIONS: Record<string, readonly string[]> = {
  DRAFT: ["CONFIGURING", "ARCHIVED"],
  CONFIGURING: ["DRAFT", "VALIDATION", "ARCHIVED"],
  VALIDATION: ["CONFIGURING", "VALIDATED", "ARCHIVED"],
  VALIDATED: ["VALIDATION", "ARCHIVED"], // PUBLISHED via publish endpoint
  PUBLISHED: ["DEPRECATED", "RETIRED"],
  DEPRECATED: ["RETIRED", "ARCHIVED"],
  RETIRED: ["ARCHIVED"],
  ARCHIVED: [],
};

export function allowedProductVersionTargets(from: string): string[] {
  return [...(TRANSITIONS[from] ?? [])];
}

export function canPublishProductVersion(status: string): boolean {
  return status === "VALIDATED";
}
