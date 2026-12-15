import { describe, expect, it } from "vitest";
import {
  aggregateBackendLifecycleCounts,
  aggregateVerticalStatusCounts,
  ecosystemHealthFromOps,
  filterQuickNav,
  metricDisplay,
  normalizeOperationalAlerts,
  parseBillingOverview,
  parseProvisioningStats,
  parseSalesOverview,
  parseSubscriptionOverview,
  pickNumber,
  unwrapData,
  unwrapListTotal,
} from "@/lib/edge/global-dashboard";

describe("global-dashboard helpers", () => {
  it("unwraps { data } envelopes without inventing fields", () => {
    expect(unwrapData<{ total: number }>({ data: { total: 3 } })).toEqual({
      total: 3,
    });
    expect(unwrapData(null)).toBeNull();
    expect(unwrapData({ data: undefined })).toBeNull();
    expect(
      unwrapData<{ availability: string }>({ availability: "PARTIAL" }),
    ).toEqual({ availability: "PARTIAL" });
  });

  it("pickNumber ignores missing keys", () => {
    expect(pickNumber({ a: 1 }, ["b", "a"])).toBe(1);
    expect(pickNumber({}, ["x"])).toBeNull();
  });

  it("parses subscription and billing overviews", () => {
    expect(
      parseSubscriptionOverview({ data: { total: 10, active: 7 } }),
    ).toMatchObject({ total: 10, active: 7 });
    expect(parseBillingOverview({ openInvoices: 2 })).toMatchObject({
      openInvoices: 2,
    });
  });

  it("parses sales overview without inventing zeros", () => {
    expect(
      parseSalesOverview({ data: { accountsTotal: 4, leadsTotal: 2 } }),
    ).toMatchObject({ accountsTotal: 4, leadsTotal: 2 });
    expect(parseSalesOverview(null)).toBeNull();
  });

  it("parses provisioning stats and rejects empty payloads", () => {
    expect(
      parseProvisioningStats({
        total: 5,
        requested: 1,
        accepted: 2,
        rejected: 0,
        cancelled: 0,
        failed: 2,
      }),
    ).toEqual({
      total: 5,
      requested: 1,
      accepted: 2,
      rejected: 0,
      cancelled: 0,
      failed: 2,
    });
    expect(parseProvisioningStats({})).toBeNull();
  });

  it("aggregates vertical status counts", () => {
    expect(
      aggregateVerticalStatusCounts([
        { status: "ACTIVE" },
        { status: "active" },
        { status: "DRAFT" },
        {},
      ]),
    ).toEqual({ ACTIVE: 2, DRAFT: 1, UNKNOWN: 1 });
  });

  it("normalizes operational alerts with deep-link fields", () => {
    const alerts = normalizeOperationalAlerts(
      {
        data: {
          items: [
            {
              id: "a1",
              title: "Disk",
              severity: "HIGH",
              status: "OPEN",
              incidentId: "inc-1",
              serviceId: "svc-9",
            },
          ],
        },
      },
      6,
    );
    expect(alerts).toEqual([
      {
        id: "a1",
        title: "Disk",
        severity: "HIGH",
        status: "OPEN",
        incidentId: "inc-1",
        serviceId: "svc-9",
      },
    ]);
  });

  it("metricDisplay never fakes zero on unavailable", () => {
    expect(
      metricDisplay({
        key: "x",
        label: "X",
        value: null,
        availability: "unavailable",
      }),
    ).toBe("Indisponible");
    expect(
      metricDisplay({
        key: "x",
        label: "X",
        value: 0,
        availability: "available",
      }),
    ).toBe("0");
  });

  it("derives ecosystem health without inventing healthy", () => {
    expect(
      ecosystemHealthFromOps({ availability: "UNKNOWN" }).tone,
    ).toBe("neutral");
    expect(
      ecosystemHealthFromOps({
        availability: "HEALTHY",
        activeAlerts: 2,
      }).tone,
    ).toBe("warning");
    expect(
      ecosystemHealthFromOps({
        availability: "UNAVAILABLE",
        majorIncidents: 1,
      }).tone,
    ).toBe("danger");
  });

  it("aggregates backend lifecycle without inventing connectivity", () => {
    expect(
      aggregateBackendLifecycleCounts([
        { lifecycleStatus: "ACTIVE" },
        { status: "DRAFT" },
        {},
      ]),
    ).toEqual({ ACTIVE: 1, DRAFT: 1, UNKNOWN: 1 });
  });

  it("unwraps list totals without inventing zero", () => {
    expect(unwrapListTotal({ total: 4 })).toBe(4);
    expect(unwrapListTotal({ data: { total: 9 } })).toBe(9);
    expect(unwrapListTotal({})).toBeNull();
  });

  it("filters quick nav by permission and excludes workspace scope", () => {
    const items = filterQuickNav(
      [
        { href: "/edge/catalog", label: "Catalogue", requiredAnyPermissions: ["a"] },
        { href: "/edge/workspace", label: "WS", scope: "workspace" },
        { href: "/edge/audit", label: "Audit" },
      ],
      ["a"],
      (perms, req) => req.every((r) => perms.includes(r)),
    );
    expect(items.map((i) => i.label)).toEqual(["Catalogue", "Audit"]);
  });
});
