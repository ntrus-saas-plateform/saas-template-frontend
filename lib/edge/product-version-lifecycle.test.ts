import { describe, expect, it } from "vitest";
import {
  allowedProductVersionTargets,
  canPublishProductVersion,
} from "@/lib/edge/product-version-lifecycle";

describe("product-version-lifecycle", () => {
  it("advances DRAFT toward VALIDATED without offering PUBLISHED", () => {
    expect(allowedProductVersionTargets("DRAFT")).toEqual([
      "CONFIGURING",
      "ARCHIVED",
    ]);
    expect(allowedProductVersionTargets("VALIDATED")).not.toContain("PUBLISHED");
  });

  it("only allows publish from VALIDATED", () => {
    expect(canPublishProductVersion("DRAFT")).toBe(false);
    expect(canPublishProductVersion("VALIDATED")).toBe(true);
  });
});
