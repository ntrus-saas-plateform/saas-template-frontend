import { describe, expect, it } from "vitest";
import {
  allowedProductLifecycleTargets,
  canTransitionProductLifecycle,
  isProductMutable,
} from "@/lib/edge/product-lifecycle";

describe("product-lifecycle (BE parity)", () => {
  it("allows DRAFT → CONFIGURING and rejects DRAFT → PUBLISHED", () => {
    expect(canTransitionProductLifecycle("DRAFT", "CONFIGURING")).toBe(true);
    expect(canTransitionProductLifecycle("DRAFT", "PUBLISHED")).toBe(false);
  });

  it("rejects PUBLISHED → DRAFT", () => {
    expect(canTransitionProductLifecycle("PUBLISHED", "DRAFT")).toBe(false);
  });

  it("exposes only legal targets for UI", () => {
    expect(allowedProductLifecycleTargets("PUBLISHED")).toEqual([
      "DEPRECATED",
      "RETIRED",
    ]);
    expect(allowedProductLifecycleTargets("ARCHIVED")).toEqual([]);
  });

  it("treats published/retired/archived as immutable for metadata edits", () => {
    expect(isProductMutable("DRAFT")).toBe(true);
    expect(isProductMutable("PUBLISHED")).toBe(false);
    expect(isProductMutable("ARCHIVED")).toBe(false);
  });
});
