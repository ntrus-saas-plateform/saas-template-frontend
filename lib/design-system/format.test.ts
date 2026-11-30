import { describe, expect, it } from "vitest";
import {
  formatGrowth,
  formatMoney,
  formatNumber,
  formatPercent,
} from "@/lib/design-system/format";

describe("design-system formatters", () => {
  it("formats money with explicit currency and empty placeholder", () => {
    expect(formatMoney(12.5, { currency: "USD", locale: "en-US" })).toBe(
      "$12.50",
    );
    expect(formatMoney(null, { currency: "EUR" })).toBe("—");
    expect(formatMoney(undefined, { currency: "EUR", empty: "n/a" })).toBe(
      "n/a",
    );
  });

  it("formats percent and growth without inventing values", () => {
    expect(formatPercent(0.125, { locale: "en-US", digits: 1 })).toMatch(
      /12\.5%/,
    );
    expect(formatGrowth(null).direction).toBe("unknown");
    expect(formatGrowth(0.02).direction).toBe("up");
    expect(formatGrowth(-0.01).direction).toBe("down");
  });

  it("formats integers", () => {
    expect(formatNumber(1280, { locale: "en-US" })).toBe("1,280");
    expect(formatNumber(NaN)).toBe("—");
  });
});
