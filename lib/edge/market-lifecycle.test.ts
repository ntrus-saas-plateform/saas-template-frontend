import { describe, expect, it } from "vitest";
import {
  allowedMarketStatusTargets,
  canTransitionMarketStatus,
} from "@/lib/edge/market-lifecycle";

describe("market-lifecycle (BE parity)", () => {
  it("allows DRAFT → RESEARCHING and rejects ACTIVE → DRAFT", () => {
    expect(canTransitionMarketStatus("DRAFT", "RESEARCHING")).toBe(true);
    expect(canTransitionMarketStatus("ACTIVE", "DRAFT")).toBe(false);
  });

  it("lists legal targets only", () => {
    expect(allowedMarketStatusTargets("ACTIVE")).toEqual([
      "SUSPENDED",
      "DEPRECATED",
    ]);
    expect(allowedMarketStatusTargets("ARCHIVED")).toEqual([]);
  });
});
