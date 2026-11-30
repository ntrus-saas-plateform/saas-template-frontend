import { describe, expect, it } from "vitest";
import {
  EDGE_NAV_GROUPS,
  EDGE_WORKSPACE_GROUPS,
  EDGE_WORKSPACE_NAV,
  filterCreateActions,
  isNavHrefActive,
  resolveNavHref,
  workspaceManagedHrefs,
} from "@/lib/edge/nav-registry";

describe("nav-registry UX-01 IA", () => {
  it("exposes distinct Global Console section titles", () => {
    const titles = EDGE_NAV_GROUPS.map((g) => g.title);
    expect(titles).toEqual(
      expect.arrayContaining([
        "Ecosystem",
        "Product & Market",
        "Commercial Ecosystem",
        "Tenant Ecosystem",
        "Platform Operations",
        "Platform Governance",
      ]),
    );
    const gov = EDGE_NAV_GROUPS.find((g) => g.title === "Platform Governance");
    expect(gov?.items.some((i) => i.id === "design-system")).toBe(true);
  });

  it("keeps provisioning hierarchical (not one flat mega-group)", () => {
    const prov = EDGE_NAV_GROUPS.filter((g) =>
      g.title.startsWith("Provisioning"),
    );
    expect(prov.length).toBeGreaterThanOrEqual(3);
    const hrefs = prov.flatMap((g) => g.items.map((i) => i.href));
    expect(hrefs).toContain("/edge/provisioning/registry");
    expect(hrefs).toContain("/edge/provisioning/readiness");
  });

  it("workspace nav resolves product href with vertical id", () => {
    const products = EDGE_WORKSPACE_NAV.find((i) => i.id === "ws-products");
    expect(products).toBeTruthy();
    expect(resolveNavHref(products!, "vert-1")).toBe(
      "/edge/verticals/vert-1/products",
    );
  });

  it("workspaceManagedHrefs hides twins from global groups", () => {
    const managed = workspaceManagedHrefs("vert-1");
    expect(managed.has("/edge/billing")).toBe(true);
    expect(managed.has("/edge/sales")).toBe(true);
    expect(managed.has("/edge/verticals/vert-1/products")).toBe(true);
    expect(managed.has("/edge/catalog")).toBe(false);
  });

  it("isNavHrefActive discriminates sales section deep-links", () => {
    const accounts = new URLSearchParams("section=accounts");
    const pipeline = new URLSearchParams("section=pipeline");
    expect(
      isNavHrefActive("/edge/sales", "/edge/sales?section=accounts", accounts),
    ).toBe(true);
    expect(
      isNavHrefActive("/edge/sales", "/edge/sales?section=pipeline", accounts),
    ).toBe(false);
    expect(
      isNavHrefActive("/edge/sales", "/edge/sales?section=pipeline", pipeline),
    ).toBe(true);
  });

  it("filterCreateActions respects chrome scope", () => {
    const perms = [
      "platform:verticals:create",
      "platform:products:create",
      "platform:backends:manage",
      "platform:tenant_management:register",
    ];
    const allow = (_p: string[], required: string[]) =>
      required.every((r) => perms.includes(r));

    const global = filterCreateActions(perms, "global", allow).map((a) => a.id);
    expect(global).toContain("create-vertical");
    expect(global).toContain("create-backend");

    const ws = filterCreateActions(perms, "workspace", allow).map((a) => a.id);
    expect(ws).not.toContain("create-vertical");
    expect(ws).not.toContain("create-backend");
    expect(ws).toContain("create-product");
    expect(ws).toContain("create-tenant");
  });

  it("workspace groups cover overview commercial tenants admin", () => {
    const titles = EDGE_WORKSPACE_GROUPS.map((g) => g.title);
    expect(titles).toEqual(
      expect.arrayContaining([
        "Workspace",
        "WS · Customers & growth",
        "WS · Commercial",
        "WS · Tenants & delivery",
        "WS · Admin",
      ]),
    );
    expect(EDGE_WORKSPACE_NAV.some((i) => i.id === "ws-provisioning")).toBe(
      true,
    );
    const customers = EDGE_WORKSPACE_NAV.find((i) => i.id === "ws-customers");
    expect(customers?.href).toBe("/edge/customers");
    expect(EDGE_WORKSPACE_NAV.some((i) => i.id === "ws-work-hub")).toBe(true);
  });
});


