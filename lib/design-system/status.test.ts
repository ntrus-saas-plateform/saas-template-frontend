import { describe, expect, it } from "vitest";
import {
  badgeToneFromStatus,
  feedbackToneFromStatus,
  operationalVisual,
  resolveOperationalStatus,
} from "@/lib/design-system/status";

describe("resolveOperationalStatus", () => {
  it("maps healthy synonyms", () => {
    expect(resolveOperationalStatus("ACTIVE")).toBe("healthy");
    expect(resolveOperationalStatus("up")).toBe("healthy");
  });

  it("never maps blank or weird values to healthy", () => {
    expect(resolveOperationalStatus(null)).toBe("unknown");
    expect(resolveOperationalStatus("")).toBe("unknown");
    expect(resolveOperationalStatus("SOMETHING_ELSE")).toBe("unknown");
    expect(operationalVisual("unknown").tone).toBe("neutral");
  });

  it("keeps degraded / unavailable distinct", () => {
    expect(resolveOperationalStatus("PARTIAL")).toBe("degraded");
    expect(resolveOperationalStatus("DOWN")).toBe("unavailable");
    expect(resolveOperationalStatus("DEACTIVATED")).toBe("unavailable");
  });

  it("maps workflow states", () => {
    expect(resolveOperationalStatus("IN_PROGRESS")).toBe("in_progress");
    expect(resolveOperationalStatus("PROVISIONING")).toBe("in_progress");
    expect(resolveOperationalStatus("FAILED")).toBe("failed");
  });
});

describe("feedbackToneFromStatus", () => {
  it("never paints unknown/stale as success", () => {
    expect(feedbackToneFromStatus("UNKNOWN")).toBe("warning");
    expect(feedbackToneFromStatus("STALE")).toBe("warning");
    expect(badgeToneFromStatus(null)).toBe("default");
  });

  it("maps governance and severity", () => {
    expect(badgeToneFromStatus("ACTIVE")).toBe("success");
    expect(badgeToneFromStatus("CRITICAL")).toBe("danger");
    expect(badgeToneFromStatus("WAITING_APPROVAL")).toBe("warning");
  });
});
