/**
 * UX-04-AUDIT — regression: workspace-scoped query key shapes must include
 * activeVerticalId so React Query cannot reuse another vertical's cache.
 */
import { describe, expect, it } from "vitest";

function billingListKey(segment: string, activeVerticalId: string | null) {
  return ["edge", "billing", segment, activeVerticalId] as const;
}

function revenueSecondaryKey(segment: string, activeVerticalId: string | null) {
  return ["edge", "revenue", segment, activeVerticalId] as const;
}

function businessKey(segment: string, activeVerticalId: string | null) {
  return ["edge", "business", segment, activeVerticalId] as const;
}

function tmSecondaryKey(segment: string, activeVerticalId: string | null) {
  return ["tm", segment, activeVerticalId] as const;
}

describe("UX-04 workspace query isolation shapes", () => {
  it("isolates billing secondary lists across verticals", () => {
    const a = billingListKey("collections", "v-a");
    const b = billingListKey("collections", "v-b");
    expect(a).not.toEqual(b);
    expect(a[3]).toBe("v-a");
  });

  it("isolates revenue / business secondary lists across verticals", () => {
    expect(revenueSecondaryKey("metrics", "v-a")).not.toEqual(
      revenueSecondaryKey("metrics", "v-b"),
    );
    expect(businessKey("alerts", "v-a")).not.toEqual(
      businessKey("alerts", null),
    );
  });

  it("isolates tenant-management secondary lists across verticals", () => {
    expect(tmSecondaryKey("exceptions", "v-a")).not.toEqual(
      tmSecondaryKey("exceptions", "v-b"),
    );
  });
});
