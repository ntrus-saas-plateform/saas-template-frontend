import { describe, expect, it } from "vitest";
import { g11BadgeFromProduct } from "./g11-readiness";

describe("g11BadgeFromProduct", () => {
  it("does not invent PASS from beachhead product codes alone", () => {
    const b = g11BadgeFromProduct({
      code: "SYNTIX_PHARMA",
      commercialAvailability: "AVAILABLE",
    });
    expect(b.tone).toBe("partial");
    expect(b.label).toMatch(/passage légal G11 non enregistré/i);
  });

  it("marks PASS only when metadata records the legal gate", () => {
    const b = g11BadgeFromProduct({
      code: "SYNTIX_PHARMA",
      commercialAvailability: "AVAILABLE",
      metadata: { g11LegalGate: "PASS" },
    });
    expect(b.tone).toBe("pass");
  });

  it("marks INTERNAL_ONLY as PARTIAL", () => {
    const b = g11BadgeFromProduct({
      code: "OKAPI_RETAIL",
      commercialAvailability: "INTERNAL_ONLY",
      metadata: { rgomRoadmapStatus: "PLANNED" },
    });
    expect(b.tone).toBe("partial");
  });
});
