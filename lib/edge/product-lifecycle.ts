/**
 * Product lifecycle transitions — mirrors backend
 * `saas-templates-backend/.../domain/product/product.entity.ts`
 * Frontend must only offer transitions the backend state machine allows.
 */

import type { EdgeProductLifecycleStatus } from "@/types/edge";

export const PRODUCT_LIFECYCLE_STATUSES: readonly EdgeProductLifecycleStatus[] = [
  "DRAFT",
  "CONFIGURING",
  "TECHNICAL_VALIDATION",
  "READY_FOR_PUBLICATION",
  "PUBLISHED",
  "DEPRECATED",
  "RETIRED",
  "ARCHIVED",
] as const;

const ALLOWED_TRANSITIONS: Readonly<
  Record<EdgeProductLifecycleStatus, readonly EdgeProductLifecycleStatus[]>
> = {
  DRAFT: ["CONFIGURING", "ARCHIVED"],
  CONFIGURING: ["DRAFT", "TECHNICAL_VALIDATION", "ARCHIVED"],
  TECHNICAL_VALIDATION: ["CONFIGURING", "READY_FOR_PUBLICATION", "ARCHIVED"],
  READY_FOR_PUBLICATION: ["TECHNICAL_VALIDATION", "PUBLISHED", "ARCHIVED"],
  PUBLISHED: ["DEPRECATED", "RETIRED"],
  DEPRECATED: ["RETIRED", "ARCHIVED"],
  RETIRED: ["ARCHIVED"],
  ARCHIVED: [],
};

export function canTransitionProductLifecycle(
  from: string,
  to: string,
): boolean {
  if (from === to) return true;
  const allowed = ALLOWED_TRANSITIONS[from as EdgeProductLifecycleStatus];
  if (!allowed) return false;
  return allowed.includes(to as EdgeProductLifecycleStatus);
}

/** Targets offered in UI (excludes current status). */
export function allowedProductLifecycleTargets(
  from: string,
): EdgeProductLifecycleStatus[] {
  const allowed =
    ALLOWED_TRANSITIONS[from as EdgeProductLifecycleStatus] ?? [];
  return [...allowed];
}

export function isProductMutable(status: string): boolean {
  return (
    status !== "PUBLISHED" && status !== "RETIRED" && status !== "ARCHIVED"
  );
}
