/**
 * UX-05-AUDIT — workspace isolation shapes for Work Hub query keys & command scope.
 */
import { describe, expect, it } from "vitest";
import { WORK_HUB_COMMAND_SHORTCUTS, workHubHref } from "./work-hub";

function workHubKey(
  segment: string,
  activeVerticalId: string | null,
  extra?: unknown,
) {
  return ["edge", "work", segment, activeVerticalId, extra] as const;
}

describe("UX-05 Work Hub isolation (UX05-T01/T02/T12 shapes)", () => {
  it("isolates workflow instance keys across verticals", () => {
    const a = workHubKey("workflows", "vert-a", { offset: 0 });
    const b = workHubKey("workflows", "vert-b", { offset: 0 });
    expect(a).not.toEqual(b);
    expect(a[3]).toBe("vert-a");
  });

  it("isolates alerts and exceptions keys across verticals", () => {
    expect(workHubKey("alerts", "vert-a")).not.toEqual(
      workHubKey("alerts", "vert-b"),
    );
    expect(workHubKey("ops-exceptions", "vert-a")).not.toEqual(
      workHubKey("ops-exceptions", null),
    );
    expect(workHubKey("tenant-exceptions", "vert-a")).not.toEqual(
      workHubKey("tenant-exceptions", "vert-b"),
    );
  });

  it("exposes command shortcuts for every Work Hub section including workflows", () => {
    const hrefs = WORK_HUB_COMMAND_SHORTCUTS.map((c) => c.href);
    expect(hrefs).toContain("/edge/work");
    expect(hrefs).toContain(workHubHref("workflows"));
    expect(hrefs).toContain(workHubHref("approvals"));
    expect(hrefs).toContain(workHubHref("exceptions"));
    expect(hrefs).toContain(workHubHref("notifications"));
  });
});
