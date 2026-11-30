import { describe, expect, it } from "vitest";
import { resolveOperationalAlertHref } from "./alert-deep-link";

describe("resolveOperationalAlertHref", () => {
  it("prefers linked incident", () => {
    expect(
      resolveOperationalAlertHref({
        id: "alert-1",
        incidentId: "inc-9",
      }),
    ).toBe("/edge/operations?incident=inc-9");
  });

  it("falls back to alert query", () => {
    expect(
      resolveOperationalAlertHref({
        id: "alert-1",
        incidentId: null,
      }),
    ).toBe("/edge/operations?alert=alert-1");
  });

  it("falls back to operations root without id", () => {
    expect(resolveOperationalAlertHref({ id: "" })).toBe("/edge/operations");
  });
});
