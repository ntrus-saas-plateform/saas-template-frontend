import { describe, expect, it } from "vitest";
import {
  buildWorkflowJourneyTimeline,
  isOpenWorkStatus,
  isOverdueDueAt,
  isPendingApprovalTask,
  matchesStatusFilter,
  matchesWorkQuery,
  resolveSubscriptionApprovalTarget,
  summarizeExecutionContext,
  unwrapListItems,
  unwrapListTotal,
  WORK_JOURNEY_TEMPLATES,
  workHubHref,
  workflowStageTone,
} from "./work-hub";

describe("work-hub helpers", () => {
  it("unwraps nested list payloads", () => {
    expect(unwrapListItems([{ id: "a" }])).toEqual([{ id: "a" }]);
    expect(
      unwrapListItems({ data: { items: [{ id: "b" }], total: 1 } }),
    ).toEqual([{ id: "b" }]);
    expect(unwrapListTotal({ data: { items: [], total: 4 } })).toBe(4);
    expect(unwrapListTotal({})).toBeNull();
  });

  it("classifies open vs closed work statuses", () => {
    expect(isOpenWorkStatus("OPEN")).toBe(true);
    expect(isOpenWorkStatus("in_progress")).toBe(true);
    expect(isOpenWorkStatus("RESOLVED")).toBe(false);
    expect(isPendingApprovalTask("PENDING")).toBe(true);
    expect(isPendingApprovalTask("COMPLETED")).toBe(false);
  });

  it("builds section deep-links", () => {
    expect(workHubHref()).toBe("/edge/work");
    expect(workHubHref("approvals")).toBe("/edge/work?section=approvals");
  });

  it("filters by query and status", () => {
    expect(matchesWorkQuery("abc", ["xx", "zz-abc-yy"])).toBe(true);
    expect(matchesWorkQuery("abc", ["nope"])).toBe(false);
    expect(matchesStatusFilter("OPEN", "ALL")).toBe(true);
    expect(matchesStatusFilter("OPEN", "open")).toBe(true);
    expect(matchesStatusFilter("CLOSED", "OPEN")).toBe(false);
  });

  it("resolves subscription approval mutation targets", () => {
    expect(
      resolveSubscriptionApprovalTarget({
        subscriptionId: "s1",
        changeRequestId: "c1",
      }),
    ).toEqual({ kind: "change", subscriptionId: "s1", changeId: "c1" });
    expect(
      resolveSubscriptionApprovalTarget({
        subscriptionId: "s1",
        changeRequestId: null,
      }),
    ).toEqual({ kind: "subscription", subscriptionId: "s1" });
    expect(
      resolveSubscriptionApprovalTarget({
        subscriptionId: null,
        changeRequestId: null,
      }),
    ).toEqual({ kind: "unsupported" });
  });

  it("maps workflow stage tones without inventing progress", () => {
    expect(workflowStageTone("SUCCEEDED")).toBe("completed");
    expect(workflowStageTone("RUNNING")).toBe("current");
    expect(workflowStageTone("FAILED")).toBe("failed");
    expect(workflowStageTone("PENDING")).toBe("pending");
  });

  it("exposes journey templates without fake orchestration", () => {
    expect(WORK_JOURNEY_TEMPLATES.length).toBeGreaterThanOrEqual(5);
    expect(
      WORK_JOURNEY_TEMPLATES.every((j) => j.monitorHref.startsWith("/edge/")),
    ).toBe(true);
  });

  it("builds chronological journey timeline from steps + history", () => {
    const events = buildWorkflowJourneyTimeline({
      instance: {
        id: "w1",
        createdAt: "2026-01-01T10:00:00.000Z",
        startedAt: "2026-01-01T10:01:00.000Z",
        subscriptionId: "sub-1",
        state: "RUNNING",
        updatedAt: "2026-01-01T10:05:00.000Z",
      },
      steps: [
        {
          id: "s1",
          stepKey: "provision",
          status: "SUCCEEDED",
          finishedAt: "2026-01-01T10:02:00.000Z",
          createdAt: "2026-01-01T10:01:30.000Z",
        },
      ],
      history: [
        {
          id: "h1",
          action: "START",
          createdAt: "2026-01-01T10:01:05.000Z",
          toStatus: "RUNNING",
        },
      ],
    });
    expect(events[0]?.label).toMatch(/created/i);
    expect(events.some((e) => e.href?.includes("/subscriptions/sub-1"))).toBe(
      true,
    );
    expect(events.some((e) => e.label.includes("provision"))).toBe(true);
  });

  it("detects overdue due dates and summarizes execution context keys", () => {
    const now = new Date("2026-06-01T12:00:00.000Z");
    expect(isOverdueDueAt("2026-05-01T00:00:00.000Z", now)).toBe(true);
    expect(isOverdueDueAt("2026-07-01T00:00:00.000Z", now)).toBe(false);
    expect(isOverdueDueAt(null, now)).toBe(false);
    expect(summarizeExecutionContext({ sagaId: "s1", step: 2, meta: {} })).toEqual(
      ["sagaId", "step", "meta"],
    );
    expect(summarizeExecutionContext(null)).toEqual([]);
  });
});
