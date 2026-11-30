/**
 * Route breadcrumb metadata — single source for topbar crumbs (UX-01).
 * Prefer registry labels over raw path segments / UUIDs.
 */

export type CrumbSegment = { href: string; label: string };

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const EDGE_CRUMB_LABELS: Record<string, string> = {
  edge: "Console",
  catalog: "Catalog",
  verticals: "Verticals",
  backends: "Business Backends",
  tenants: "Tenants",
  billing: "Billing",
  portal: "Portal",
  subscriptions: "Subscriptions",
  acquisition: "Acquisition",
  revenue: "Revenue",
  operations: "Operations",
  work: "Work Hub",
  markets: "Markets",
  readiness: "Readiness",
  administrators: "Administrators",
  security: "Security",
  audit: "Audit",
  commercial: "Commercial",
  marketing: "Marketing",
  site: "Site",
  sales: "Sales",
  customers: "Customers & Accounts",
  provisioning: "Provisioning",
  "product-controls": "Product Control",
  registry: "Registry",
  capacity: "Capacity",
  workflows: "Workflows",
  infrastructure: "Infrastructure",
  configuration: "Configuration",
  experience: "Experience",
  lifecycle: "Lifecycle",
  onboarding: "Onboarding",
  reconciliation: "Reconciliation",
  agents: "Agents",
  certification: "Certification",
  evidence: "Evidence",
  keycloak: "Keycloak",
  workspace: "Workspace",
  workspaces: "Workspaces",
  administration: "Administration",
  "provisioning-requests": "Provisioning Ops",
  new: "New",
  products: "Products",
  opportunities: "Opportunities",
  plans: "Plans",
  apply: "Apply",
};

export function crumbsFromPath(
  pathname: string,
  opts?: { chromeMode?: "global" | "workspace"; workspaceLabel?: string | null },
): CrumbSegment[] {
  const parts = pathname.split("/").filter(Boolean);
  const out: CrumbSegment[] = [];
  let acc = "";

  if (opts?.chromeMode === "workspace" && opts.workspaceLabel) {
    out.push({ href: "/edge/workspace", label: opts.workspaceLabel });
  } else if (opts?.chromeMode === "global") {
    out.push({ href: "/edge", label: "Global" });
  }

  for (const part of parts) {
    acc += `/${part}`;
    if (part === "edge") continue;
    // Skip redundant workspace root when we already injected scope crumb.
    if (
      opts?.chromeMode === "workspace" &&
      (acc === "/edge/workspace" || acc.startsWith("/edge/workspaces/"))
    ) {
      if (acc === "/edge/workspace") continue;
    }
    const isUuid = UUID_RE.test(part);
    out.push({
      href: acc,
      label: isUuid ? "Detail" : (EDGE_CRUMB_LABELS[part] ?? part),
    });
  }

  // Dedupe consecutive identical hrefs.
  return out.filter((c, i, arr) => i === 0 || c.href !== arr[i - 1]!.href);
}
