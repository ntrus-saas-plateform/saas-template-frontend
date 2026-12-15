import { describe, expect, it } from "vitest";
import { crumbsFromPath } from "@/lib/edge/route-crumbs";

describe("crumbsFromPath", () => {
  it("prefixes Global scope for ecosystem routes", () => {
    const crumbs = crumbsFromPath("/edge/operations", { chromeMode: "global" });
    expect(crumbs[0]).toEqual({ href: "/edge", label: "Global" });
    expect(crumbs.map((c) => c.label)).toEqual([
      "Global",
      "Plateforme",
      "Centre des opérations",
    ]);
  });

  it("prefixes workspace label and skips workspace root segment", () => {
    const crumbs = crumbsFromPath("/edge/workspace/configuration", {
      chromeMode: "workspace",
      workspaceLabel: "Acme Health",
    });
    expect(crumbs[0]).toEqual({
      href: "/edge/workspace",
      label: "Acme Health",
    });
    expect(crumbs.map((c) => c.label)).toContain("Configuration");
    expect(crumbs.filter((c) => c.label === "Espace de travail")).toHaveLength(0);
  });

  it("masks UUID path segments as Detail", () => {
    const id = "550e8400-e29b-41d4-a716-446655440000";
    const crumbs = crumbsFromPath(`/edge/tenants/${id}`, {
      chromeMode: "global",
    });
    expect(crumbs.at(-1)?.label).toBe("Détail");
  });

  it("labels provisioning nested routes from registry", () => {
    const crumbs = crumbsFromPath("/edge/provisioning/product-controls", {
      chromeMode: "global",
    });
    expect(crumbs.map((c) => c.label)).toEqual([
      "Global",
      "Plateforme",
      "Contrôles produit",
    ]);
  });

  it("keeps detail segments under the owning screen", () => {
    const id = "550e8400-e29b-41d4-a716-446655440000";
    const crumbs = crumbsFromPath(`/edge/provisioning/registry/versions/${id}`, {
      chromeMode: "global",
    });
    expect(crumbs).toEqual([
      { href: "/edge", label: "Global" },
      { href: "/edge/hubs/platform", label: "Plateforme" },
      { href: "/edge/provisioning/registry", label: "Registre des produits" },
      { href: "/edge/provisioning/registry/versions", label: "Versions" },
      { href: `/edge/provisioning/registry/versions/${id}`, label: "Détail" },
    ]);
  });

  it("shows the area alone on a hub page", () => {
    expect(
      crumbsFromPath("/edge/hubs/delivery", { chromeMode: "global" }).map((c) => c.label),
    ).toEqual(["Global", "Locataires"]);
  });
});
