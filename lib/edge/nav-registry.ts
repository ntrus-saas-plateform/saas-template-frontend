/**
 * Central Edge navigation registry — sidebar + command menu + create actions.
 * UX-01 Global Shell IA.
 */
import type { ComponentType } from "react";
import {
  Activity,
  Award,
  Bot,
  Boxes,
  Building2,
  Cable,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileSearch,
  Gauge,
  Globe,
  Handshake,
  Inbox,
  LayoutDashboard,
  Megaphone,
  Package,
  RefreshCw,
  Repeat,
  Rocket,
  Scale,
  ServerCog,
  Settings2,
  Shield,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Store,
  Tags,
  TrendingUp,
  Users,
  Workflow,
} from "lucide-react";

export type EdgeNavIcon = ComponentType<{ className?: string }>;

export type EdgeNavItemDef = {
  id: string;
  href: string;
  label: string;
  icon: EdgeNavIcon;
  group: string;
  scope: "global" | "workspace";
  command?: boolean;
  keywords?: string;
  description?: string;
  requiredAnyPermissions?: string[];
  hrefForVertical?: (verticalId: string) => string;
};

export type EdgeNavGroupDef = {
  title: string;
  icon?: EdgeNavIcon;
  items: EdgeNavItemDef[];
};

/** Global Console navigation — enterprise IA (verified routes only). */
export const EDGE_NAV_GROUPS: EdgeNavGroupDef[] = [
  {
    title: "Overview",
    items: [
      {
        id: "portfolio",
        href: "/edge",
        label: "Overview",
        icon: LayoutDashboard,
        group: "Ecosystem",
        scope: "global",
        command: true,
        description: "Global Ecosystem Command Center",
        keywords: "dashboard overview home portfolio ecosystem command",
      },
    ],
  },
  {
    title: "Verticals & Markets",
    items: [
      {
        id: "catalog",
        href: "/edge/catalog",
        label: "Vertical catalog",
        icon: Package,
        group: "Verticals & Markets",
        scope: "global",
        command: true,
        description: "Vertical catalog and lifecycle governance",
        requiredAnyPermissions: [
          "platform:products:read",
          "platform:products:create",
        ],
      },
      {
        id: "verticals",
        href: "/edge/verticals",
        label: "Verticals studio",
        icon: Building2,
        group: "Verticals & Markets",
        scope: "global",
        command: true,
        keywords: "industry workspace vertical",
        description: "Vertical lifecycle studio",
        requiredAnyPermissions: [
          "platform:verticals:read",
          "platform:verticals:create",
        ],
      },
      {
        id: "markets",
        href: "/edge/markets",
        label: "Markets",
        icon: Store,
        group: "Verticals & Markets",
        scope: "global",
        command: true,
        keywords: "commercial market geography taxonomy segment",
        description:
          "Commercial markets and market taxonomy (segments/profiles)",
        requiredAnyPermissions: [
          "platform:commercial:markets:read",
          "platform:taxonomy:read",
        ],
      },
      {
        id: "industry-classification",
        href: "/edge/classification",
        label: "Sectors & profiles",
        icon: Tags,
        group: "Verticals & Markets",
        scope: "global",
        command: true,
        keywords: "industry sector business profile classification grouping",
        description: "Manage global industry sectors and reusable business profiles",
        requiredAnyPermissions: [
          "platform:taxonomy:read",
          "platform:profiles:manage",
          "platform:verticals:read",
        ],
      },
      {
        id: "market-readiness",
        href: "/edge/readiness",
        label: "Readiness",
        icon: CheckCircle2,
        group: "Verticals & Markets",
        scope: "global",
        command: true,
        keywords: "publication readiness evaluation blockers vertical market",
        description:
          "Publication readiness and Vertical × Market assessments",
        requiredAnyPermissions: [
          "platform:readiness:evaluate",
          "platform:product_market:read",
          "platform:commercial:markets:read",
        ],
      },
      {
        id: "backends",
        href: "/edge/backends",
        label: "Business Backends",
        icon: ServerCog,
        group: "Verticals & Markets",
        scope: "global",
        command: true,
        keywords: "bb registry",
        description: "Business Backend registry",
        requiredAnyPermissions: [
          "platform:backends:read",
          "platform:backends:manage",
        ],
      },
    ],
  },
  {
    title: "Commercial",
    items: [
      {
        id: "commercial",
        href: "/edge/commercial",
        label: "Commercial",
        icon: Tags,
        group: "Commercial Ecosystem",
        scope: "global",
        command: true,
        keywords: "plans offers pricing",
        description:
          "Global Commercial Supervision Center — portfolio, offers, pipeline handoffs",
        requiredAnyPermissions: [
          "platform:commercial:catalog:read",
          "platform:commercial:plans:read",
          "platform:commercial:markets:read",
        ],
      },
      {
        id: "marketing",
        href: "/edge/marketing",
        label: "Marketing",
        icon: Megaphone,
        group: "Commercial Ecosystem",
        scope: "global",
        command: true,
        requiredAnyPermissions: [
          "platform:marketing:campaign:read",
          "platform:marketing:strategy:read",
        ],
      },
      {
        id: "site",
        href: "/edge/site",
        label: "Site",
        icon: Globe,
        group: "Commercial Ecosystem",
        scope: "global",
        command: true,
        keywords: "cms corporate website pages nav content publish",
        description: "Corporate site CMS (adge-site) - not Marketing GTM",
        requiredAnyPermissions: [
          "platform:site:read",
          "platform:site:manage",
          "platform:site:publish",
        ],
      },
      {
        id: "sales",
        href: "/edge/sales",
        label: "Sales",
        icon: Handshake,
        group: "Commercial Ecosystem",
        scope: "global",
        command: true,
        description: "Sales oversight",
        requiredAnyPermissions: [
          "platform:sales:analytics:read",
          "platform:sales:accounts:read",
          "platform:sales:opportunities:read",
        ],
      },
      {
        id: "acquisition",
        href: "/edge/acquisition",
        label: "Acquisition",
        icon: ShoppingBag,
        group: "Commercial Ecosystem",
        scope: "global",
        command: true,
        requiredAnyPermissions: [
          "platform:acquisition:read",
          "platform:acquisition:manage",
        ],
      },
      {
        id: "subscriptions",
        href: "/edge/subscriptions",
        label: "Subscriptions",
        icon: RefreshCw,
        group: "Commercial Ecosystem",
        scope: "global",
        command: true,
        keywords: "plans renewals",
        requiredAnyPermissions: [
          "platform:subscriptions:read",
          "platform:subscriptions:read_analytics",
        ],
      },
      {
        id: "billing",
        href: "/edge/billing",
        label: "Billing",
        icon: CreditCard,
        group: "Commercial Ecosystem",
        scope: "global",
        command: true,
        requiredAnyPermissions: [
          "platform:billing:accounts:read",
          "platform:billing:invoices:read",
          "platform:billing:reports:read",
        ],
      },
      {
        id: "revenue",
        href: "/edge/revenue",
        label: "Revenue",
        icon: TrendingUp,
        group: "Commercial Ecosystem",
        scope: "global",
        command: true,
        description: "Revenue intelligence (read)",
        requiredAnyPermissions: [
          "platform:revenue:read",
          "platform:business:read",
        ],
      },
    ],
  },
  {
    title: "Tenants",
    items: [
      {
        id: "tenants",
        href: "/edge/tenants",
        label: "Tenant Management",
        icon: Building2,
        group: "Tenant Ecosystem",
        scope: "global",
        command: true,
        description: "Cross-vertical tenant directory",
        requiredAnyPermissions: [
          "platform:tenant_management:search",
          "platform:tenant_management:analytics:read",
          "platform:tenant_management:register",
        ],
      },
    ],
  },
  {
    title: "Operations",
    items: [
      {
        id: "work-hub",
        href: "/edge/work",
        label: "Work Hub",
        icon: Inbox,
        group: "Platform Operations",
        scope: "global",
        command: true,
        keywords:
          "workflow action approval exception notification activity tasks",
        description:
          "Cross-workspace workflows, actions, approvals and exceptions",
        requiredAnyPermissions: [
          "platform:workflow:read",
          "platform:workflow_task:read",
          "platform:operations:overview:read",
          "platform:operations:alerts:read",
          "platform:operations:tasks:read",
          "platform:operations:risks:read",
          "platform:operations:changes:read",
          "platform:operations:recovery:read",
          "platform:operations:notifications:read",
          "platform:sales:governance:manage",
          "platform:subscriptions:manage_approvals",
          "platform:billing:reconciliation:execute",
          "audit:read",
        ],
      },
      {
        id: "operations",
        href: "/edge/operations",
        label: "Operations",
        icon: Activity,
        group: "Platform Operations",
        scope: "global",
        command: true,
        keywords: "alerts health status incidents",
        description: "Platform operations center",
        requiredAnyPermissions: [
          "platform:operations:overview:read",
          "platform:service_catalog:read",
          "platform:operations:alerts:read",
        ],
      },
      {
        id: "provisioning-ops",
        href: "/edge/provisioning-requests",
        label: "Provisioning Ops",
        icon: ServerCog,
        group: "Platform Operations",
        scope: "global",
        command: true,
        description: "Provisioning request queue",
        requiredAnyPermissions: ["platform:provisioning_requests:read"],
      },
    ],
  },
  {
    title: "Provisioning",
    icon: Boxes,
    items: [
      {
        id: "prov-overview",
        href: "/edge/provisioning",
        label: "Overview",
        icon: LayoutDashboard,
        group: "Provisioning · Control",
        scope: "global",
        command: true,
        description: "Provisioning & tenant lifecycle dashboard",
        requiredAnyPermissions: ["platform:provisioning_requests:read"],
      },
      {
        id: "prov-tenant-runs",
        href: "/edge/provisioning/tenant-runs",
        label: "Tenant runs",
        icon: ServerCog,
        group: "Provisioning · Control",
        scope: "global",
        command: true,
        description: "End-to-end tenant provisioning, stage by stage",
        requiredAnyPermissions: ["platform:tenant_provisioning:read"],
      },
      {
        id: "prov-tenant-domains",
        href: "/edge/provisioning/tenant-domains",
        label: "Tenant domains",
        icon: Globe,
        group: "Provisioning · Control",
        scope: "global",
        command: true,
        description: "Tenant subdomains and custom domains",
        requiredAnyPermissions: ["platform:tenant_domains:read"],
      },
      {
        id: "prov-registry",
        href: "/edge/provisioning/registry",
        label: "Registry",
        icon: Boxes,
        group: "Provisioning · Control",
        scope: "global",
        command: true,
      },
      {
        id: "prov-capacity",
        href: "/edge/provisioning/capacity",
        label: "Placement & Capacity",
        icon: Gauge,
        group: "Provisioning · Control",
        scope: "global",
      },
      {
        id: "prov-workflows",
        href: "/edge/provisioning/workflows",
        label: "Workflows",
        icon: Workflow,
        group: "Provisioning · Control",
        scope: "global",
      },
      {
        id: "prov-bb",
        href: "/edge/provisioning/product-controls",
        label: "BB · Vertical Control",
        icon: Cable,
        group: "Provisioning · Control",
        scope: "global",
        command: true,
        keywords: "control plane handshake",
      },
    ],
  },
  {
    title: "Infrastructure",
    icon: ServerCog,
    items: [
      {
        id: "prov-infra",
        href: "/edge/provisioning/infrastructure",
        label: "Infrastructure & DB",
        icon: ServerCog,
        group: "Provisioning · Infra",
        scope: "global",
      },
      {
        id: "prov-config",
        href: "/edge/provisioning/configuration",
        label: "Configuration",
        icon: SlidersHorizontal,
        group: "Provisioning · Infra",
        scope: "global",
      },
      {
        id: "prov-experience",
        href: "/edge/provisioning/experience",
        label: "Experience",
        icon: Sparkles,
        group: "Provisioning · Infra",
        scope: "global",
      },
      {
        id: "prov-keycloak",
        href: "/edge/provisioning/keycloak",
        label: "Keycloak topology",
        icon: Shield,
        group: "Provisioning · Infra",
        scope: "global",
        requiredAnyPermissions: [
          "platform:keycloak:read",
          "platform:keycloak:manage",
        ],
      },
    ],
  },
  {
    title: "Activation",
    icon: Rocket,
    items: [
      {
        id: "prov-readiness",
        href: "/edge/provisioning/readiness",
        label: "Readiness",
        icon: CheckCircle2,
        group: "Provisioning · Activation",
        scope: "global",
      },
      {
        id: "prov-lifecycle",
        href: "/edge/provisioning/lifecycle",
        label: "Lifecycle",
        icon: Repeat,
        group: "Provisioning · Activation",
        scope: "global",
      },
      {
        id: "prov-onboarding",
        href: "/edge/provisioning/onboarding",
        label: "Onboarding",
        icon: Rocket,
        group: "Provisioning · Activation",
        scope: "global",
      },
      {
        id: "prov-recon",
        href: "/edge/provisioning/reconciliation",
        label: "Reconciliation",
        icon: Scale,
        group: "Provisioning · Activation",
        scope: "global",
      },
      {
        id: "prov-agents",
        href: "/edge/provisioning/agents",
        label: "Connectivity Agents",
        icon: Bot,
        group: "Provisioning · Activation",
        scope: "global",
      },
      {
        id: "prov-cert",
        href: "/edge/provisioning/certification",
        label: "Certification",
        icon: Award,
        group: "Provisioning · Activation",
        scope: "global",
      },
      {
        id: "prov-evidence",
        href: "/edge/provisioning/evidence",
        label: "Evidence Viewer",
        icon: FileSearch,
        group: "Provisioning · Activation",
        scope: "global",
      },
    ],
  },
  {
    title: "Governance",
    icon: Shield,
    items: [
      {
        id: "administrators",
        href: "/edge/administrators",
        label: "Administrators",
        icon: Users,
        group: "Platform Governance",
        scope: "global",
        command: true,
        requiredAnyPermissions: ["platform:administrators:read"],
      },
      {
        id: "security",
        href: "/edge/security",
        label: "Security",
        icon: Shield,
        group: "Platform Governance",
        scope: "global",
        command: true,
        description: "Platform security",
      },
      {
        id: "audit",
        href: "/edge/audit",
        label: "Audit",
        icon: ClipboardList,
        group: "Platform Governance",
        scope: "global",
        command: true,
        requiredAnyPermissions: ["audit:read"],
      },
      {
        id: "design-system",
        href: "/edge/design-system",
        label: "Design System",
        icon: Sparkles,
        group: "Platform Governance",
        scope: "global",
        command: true,
        description: "Live design system lab",
        keywords: "tokens theme components",
      },
    ],
  },
];

/**
 * Workspace management groups — confirmed active vertical only.
 * Omits Platform Security twin (UX00-NAV-001).
 */
export const EDGE_WORKSPACE_GROUPS: EdgeNavGroupDef[] = [
  {
    title: "Workspace",
    items: [
      {
        id: "ws-overview",
        href: "/edge/workspace",
        label: "Overview",
        icon: LayoutDashboard,
        group: "Workspace",
        scope: "workspace",
        command: true,
        description: "Workspace dashboard",
      },
      {
        id: "ws-products",
        href: "/edge/workspace",
        label: "Vertical",
        icon: Package,
        group: "Workspace",
        scope: "workspace",
        hrefForVertical: (id) => `/edge/verticals/${id}/products`,
      },
    ],
  },
  {
    title: "Customers & growth",
    items: [
      {
        id: "ws-customers",
        href: "/edge/customers",
        label: "Customers & accounts",
        icon: Handshake,
        group: "WS · Customers & growth",
        scope: "workspace",
        command: true,
        keywords: "crm customers accounts",
        description: "Commercial accounts — not tenants",
        requiredAnyPermissions: [
          "platform:sales:accounts:read",
          "platform:sales:accounts:create",
          "platform:sales:analytics:read",
        ],
      },
      {
        id: "ws-acquisition",
        href: "/edge/acquisition",
        label: "Acquisition",
        icon: ShoppingBag,
        group: "WS · Customers & growth",
        scope: "workspace",
        command: true,
        requiredAnyPermissions: [
          "platform:acquisition:read",
          "platform:acquisition:manage",
        ],
      },
      {
        id: "ws-sales",
        href: "/edge/sales?section=pipeline",
        label: "Sales pipeline",
        icon: Store,
        group: "WS · Customers & growth",
        scope: "workspace",
        requiredAnyPermissions: [
          "platform:sales:analytics:read",
          "platform:sales:accounts:read",
          "platform:sales:opportunities:read",
        ],
      },
    ],
  },
  {
    title: "Commercial",
    items: [
      {
        id: "ws-commercial",
        href: "/edge/commercial",
        label: "Plans & offers",
        icon: Tags,
        group: "WS · Commercial",
        scope: "workspace",
        requiredAnyPermissions: [
          "platform:commercial:catalog:read",
          "platform:commercial:plans:read",
          "platform:commercial:markets:read",
        ],
      },
      {
        id: "ws-subscriptions",
        href: "/edge/subscriptions",
        label: "Subscriptions",
        icon: RefreshCw,
        group: "WS · Commercial",
        scope: "workspace",
        command: true,
        requiredAnyPermissions: [
          "platform:subscriptions:read",
          "platform:subscriptions:read_analytics",
        ],
      },
      {
        id: "ws-billing",
        href: "/edge/billing",
        label: "Billing",
        icon: CreditCard,
        group: "WS · Commercial",
        scope: "workspace",
        command: true,
        requiredAnyPermissions: [
          "platform:billing:accounts:read",
          "platform:billing:invoices:read",
          "platform:billing:reports:read",
        ],
      },
      {
        id: "ws-revenue",
        href: "/edge/revenue",
        label: "Revenue",
        icon: TrendingUp,
        group: "WS · Commercial",
        scope: "workspace",
        requiredAnyPermissions: [
          "platform:revenue:read",
          "platform:business:read",
        ],
      },
    ],
  },
  {
    title: "Tenants & delivery",
    items: [
      {
        id: "ws-tenants",
        href: "/edge/tenants",
        label: "Tenants",
        icon: Building2,
        group: "WS · Tenants & delivery",
        scope: "workspace",
        command: true,
        requiredAnyPermissions: [
          "platform:tenant_management:search",
          "platform:tenant_management:analytics:read",
          "platform:tenant_management:register",
        ],
      },
      {
        id: "ws-provisioning",
        href: "/edge/provisioning-requests",
        label: "Provisioning",
        icon: ClipboardList,
        group: "WS · Tenants & delivery",
        scope: "workspace",
        command: true,
        requiredAnyPermissions: ["platform:provisioning_requests:read"],
      },
      {
        id: "ws-operations",
        href: "/edge/operations",
        label: "Operations",
        icon: Activity,
        group: "WS · Tenants & delivery",
        scope: "workspace",
        command: true,
        requiredAnyPermissions: [
          "platform:operations:overview:read",
          "platform:service_catalog:read",
          "platform:operations:alerts:read",
        ],
      },
      {
        id: "ws-work-hub",
        href: "/edge/work",
        label: "Work Hub",
        icon: Inbox,
        group: "WS · Tenants & delivery",
        scope: "workspace",
        command: true,
        keywords: "workflow action approval exception notification",
        description: "Workspace-scoped work queues and approvals",
        requiredAnyPermissions: [
          "platform:workflow:read",
          "platform:workflow_task:read",
          "platform:operations:overview:read",
          "platform:operations:alerts:read",
          "platform:operations:tasks:read",
          "platform:operations:risks:read",
          "platform:operations:changes:read",
          "platform:operations:recovery:read",
          "platform:operations:notifications:read",
          "platform:sales:governance:manage",
          "platform:subscriptions:manage_approvals",
          "platform:billing:reconciliation:execute",
          "audit:read",
        ],
      },
    ],
  },
  {
    title: "Administration",
    items: [
      {
        id: "ws-config",
        href: "/edge/workspace/configuration",
        label: "Configuration",
        icon: Settings2,
        group: "WS · Admin",
        scope: "workspace",
        command: true,
      },
      {
        id: "ws-admin",
        href: "/edge/workspace/administration",
        label: "Administration",
        icon: Users,
        group: "WS · Admin",
        scope: "workspace",
        command: true,
      },
    ],
  },
];

/** Flat list for command menu / managed-href helpers. */
export const EDGE_WORKSPACE_NAV: EdgeNavItemDef[] =
  EDGE_WORKSPACE_GROUPS.flatMap((g) => g.items);

/** Pathname only — strip query so managed twins and active matching stay stable. */
export function navPathname(href: string): string {
  const q = href.indexOf("?");
  return q >= 0 ? href.slice(0, q) : href;
}

/** Optional `section` query from a nav href (studio deep-link). */
export function navSection(href: string): string | null {
  const q = href.indexOf("?");
  if (q < 0) return null;
  return new URLSearchParams(href.slice(q + 1)).get("section");
}

/**
 * Active nav match — path equality, with optional `?section=` discrimination
 * so Customers vs Sales pipeline do not dual-highlight.
 */
export function isNavHrefActive(
  pathname: string,
  href: string,
  searchParams?: URLSearchParams | { get(name: string): string | null },
): boolean {
  const path = navPathname(href);
  if (path === "/edge") return pathname === "/edge";
  if (path === "/edge/workspace") {
    return (
      pathname === "/edge/workspace" ||
      pathname.startsWith("/edge/workspace/")
    );
  }
  const pathMatches =
    pathname === path || pathname.startsWith(`${path}/`);
  if (!pathMatches) return false;
  const section = navSection(href);
  if (!section) return true;
  const current = searchParams?.get("section");
  return current === section;
}

/** Hrefs Workspace nav already covers — hide from Global groups in workspace mode. */
export function workspaceManagedHrefs(
  activeVerticalId: string | null,
): Set<string> {
  return new Set(
    EDGE_WORKSPACE_NAV.map((def) =>
      navPathname(resolveNavHref(def, activeVerticalId)),
    ),
  );
}

export type EdgeCreateAction = {
  id: string;
  label: string;
  href: string | ((activeVerticalId: string | null) => string);
  requiredAnyPermissions: string[];
  /** When set, only show in that chrome mode (or both if omitted). */
  scope?: "global" | "workspace" | "both";
  description?: string;
};

export const EDGE_CREATE_ACTIONS: EdgeCreateAction[] = [
  {
    id: "create-product",
    label: "Vertical",
    href: "/edge/verticals?create=1",
    requiredAnyPermissions: ["platform:verticals:create"],
    scope: "global",
    description: "Create a vertical",
  },
  {
    id: "create-vertical",
    label: "Vertical",
    href: (vid) =>
      vid ? `/edge/catalog/new?verticalId=${vid}` : "/edge/catalog/new",
    requiredAnyPermissions: ["platform:products:create"],
    scope: "both",
  },
  {
    id: "create-backend",
    label: "Business Backend",
    href: "/edge/backends",
    requiredAnyPermissions: ["platform:backends:manage"],
    scope: "global",
  },
  {
    id: "create-tenant",
    label: "Tenant",
    href: "/edge/tenants",
    requiredAnyPermissions: ["platform:tenant_management:register"],
    scope: "both",
    description: "Register a tenant in tenant management",
  },
  {
    id: "create-customer",
    label: "Customer account",
    href: "/edge/customers",
    requiredAnyPermissions: ["platform:sales:accounts:create"],
    scope: "both",
    description: "Register a SaaS commercial account (not a tenant)",
  },
];

export function resolveNavHref(
  item: EdgeNavItemDef,
  activeVerticalId: string | null,
): string {
  if (item.hrefForVertical && activeVerticalId) {
    return item.hrefForVertical(activeVerticalId);
  }
  return item.href;
}

export function edgeCommandNavItems(): EdgeNavItemDef[] {
  return [
    ...EDGE_NAV_GROUPS.flatMap((g) => g.items),
    ...EDGE_WORKSPACE_NAV,
  ].filter((i) => i.command);
}

export function filterCreateActions(
  permissions: string[],
  chromeMode: "global" | "workspace",
  hasPermission: (perms: string[], required: string[]) => boolean,
): EdgeCreateAction[] {
  return EDGE_CREATE_ACTIONS.filter((a) => {
    if (!hasPermission(permissions, a.requiredAnyPermissions)) return false;
    const scope = a.scope ?? "both";
    if (scope === "both") return true;
    return scope === chromeMode;
  });
}
