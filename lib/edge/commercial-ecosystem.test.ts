import { describe, expect, it } from "vitest";
import {
  countByStatus,
  metricDisplay,
  parseCommercialCatalog,
  parseSalesOverview,
  pipelineLabel,
} from "@/lib/edge/commercial-ecosystem";

describe("commercial-ecosystem helpers", () => {
  it("never fakes zero on unavailable metrics", () => {
    expect(
      metricDisplay({
        key: "x",
        label: "X",
        value: null,
        availability: "unavailable",
      }),
    ).toBe("Unavailable");
  });

  it("parses commercial catalog projection", () => {
    const cat = parseCommercialCatalog({
      data: {
        view: "GLOBAL",
        plans: [{ status: "PUBLISHED" }, { status: "DRAFT" }],
        packages: [],
        addons: [],
        priceBooks: [{ status: "PUBLISHED" }],
        enterpriseTemplates: [],
      },
    });
    expect(cat?.plans).toHaveLength(2);
    expect(countByStatus(cat!.plans, "PUBLISHED")).toBe(1);
  });

  it("labels pipeline as not revenue", () => {
    expect(pipelineLabel("USD")).toMatch(/not recognized revenue/i);
  });

  it("parses sales overview without inventing fields", () => {
    expect(parseSalesOverview(null)).toBeNull();
    expect(
      parseSalesOverview({ data: { accountsTotal: 3, leadsTotal: 1 } }),
    ).toMatchObject({ accountsTotal: 3, leadsTotal: 1 });
  });
});
