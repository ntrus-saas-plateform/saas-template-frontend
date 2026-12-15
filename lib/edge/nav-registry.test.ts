import { describe, expect, it } from "vitest";
import {
  EDGE_DOMAINS,
  EDGE_NAV_GROUPS,
  EDGE_WORKSPACE_GROUPS,
  edgeCommandNavItems,
  edgeDomainHref,
  navPathname,
  EDGE_WORKSPACE_NAV,
  filterCreateActions,
  isNavHrefActive,
  resolveNavHref,
  workspaceManagedHrefs,
} from "@/lib/edge/nav-registry";

describe("nav-registry UX-01 IA", () => {
  it("groups the global console into management domains", () => {
    const titles = EDGE_NAV_GROUPS.map((g) => g.title);
    expect(titles).toEqual([
      "Vue d’ensemble",
      "Centre de tâches",
      "Portefeuille",
      "Mise sur le marché",
      "Clients",
      "Locataires",
      "Plateforme",
      "Gouvernance",
    ]);
    // Design system is a developer tool: command menu only, not the sidebar.
    const sidebar = EDGE_NAV_GROUPS.flatMap((g) => g.items.map((i) => i.id));
    expect(sidebar).not.toContain("design-system");
    expect(edgeCommandNavItems().some((i) => i.id === "design-system")).toBe(true);
  });

  it("places every page in exactly one domain (no scattered twins)", () => {
    const routes = EDGE_DOMAINS.flatMap((d) =>
      d.steps.flatMap((s) => s.items.map((i) => navPathname(i.href))),
    );
    expect(new Set(routes).size).toBe(routes.length);
    for (const route of [
      "/edge/provisioning/registry",
      "/edge/provisioning/readiness",
      "/edge/readiness",
      "/edge/customers",
      "/edge/provisioning-requests",
      "/edge/operations",
    ]) {
      expect(routes).toContain(route);
    }
  });

  it("opens each domain from its hub, listed first in its group", () => {
    for (const domain of EDGE_DOMAINS) {
      const group = EDGE_NAV_GROUPS.find((g) => g.title === domain.title);
      expect(group?.items[0]).toMatchObject({
        hub: true,
        label: domain.title,
        href: edgeDomainHref(domain.id),
      });
      expect(domain.steps.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("orders platform pages by flow step", () => {
    const platform = EDGE_NAV_GROUPS.find((g) => g.title === "Plateforme")!;
    const steps = [...new Set(platform.items.map((i) => i.subgroup).filter(Boolean))];
    expect(steps).toEqual(["Modéliser", "Exécuter", "Garantir", "Surveiller"]);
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
        "Espace de travail",
        "Clients et croissance",
        "Commercial",
        "Locataires",
        "Administration",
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


