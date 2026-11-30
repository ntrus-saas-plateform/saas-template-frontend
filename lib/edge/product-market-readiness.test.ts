import { describe, expect, it } from "vitest";
import { allowedProductMarketReadinessTargets } from "@/lib/edge/product-market-readiness";

describe("product-market-readiness helpers", () => {
  it("hides APPROVED when blockers remain", () => {
    expect(
      allowedProductMarketReadinessTargets("READY_FOR_REVIEW", [
        "mandatory_dimension_unknown:regulatory",
      ]),
    ).not.toContain("APPROVED");
  });

  it("allows APPROVED when no blockers", () => {
    expect(
      allowedProductMarketReadinessTargets("READY_FOR_REVIEW", []),
    ).toContain("APPROVED");
  });
});
