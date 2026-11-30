"use client";

import Link from "next/link";
import type { ComponentType } from "react";
import {
  Activity,
  Building2,
  ClipboardList,
  CreditCard,
  Handshake,
  RefreshCw,
  Settings2,
  ShoppingBag,
  Tags,
  TrendingUp,
  Users,
} from "lucide-react";
import { EdgeWorkspaceDashboard } from "@/components/edge/workspace-console/edge-workspace-dashboard";
import { EdgeEmptyState } from "@/components/edge/states";
import { hasAnyEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import { cn } from "@/lib/utils";

type HubLink = {
  href: string;
  label: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
  requiredAnyPermissions?: string[];
};

const HUB_LINKS: HubLink[] = [
  {
    href: "/edge/sales",
    label: "Customers & accounts",
    description: "CRM accounts and commercial relationships (not tenants)",
    icon: Handshake,
    requiredAnyPermissions: [
      "platform:sales:analytics:read",
      "platform:sales:accounts:read",
      "platform:sales:opportunities:read",
    ],
  },
  {
    href: "/edge/acquisition",
    label: "Acquisition",
    description: "Customer entry and acquisition (P10)",
    icon: ShoppingBag,
    requiredAnyPermissions: [
      "platform:acquisition:read",
      "platform:acquisition:manage",
    ],
  },
  {
    href: "/edge/commercial",
    label: "Offers & plans",
    description: "Commercial packaging for this vertical",
    icon: Tags,
    requiredAnyPermissions: [
      "platform:commercial:catalog:read",
      "platform:commercial:plans:read",
      "platform:commercial:markets:read",
    ],
  },
  {
    href: "/edge/subscriptions",
    label: "Subscriptions",
    description: "Contracts and entitlements (P5)",
    icon: RefreshCw,
    requiredAnyPermissions: [
      "platform:subscriptions:read",
      "platform:subscriptions:read_analytics",
    ],
  },
  {
    href: "/edge/billing",
    label: "Billing",
    description: "Invoices and financial operations (P6)",
    icon: CreditCard,
    requiredAnyPermissions: [
      "platform:billing:accounts:read",
      "platform:billing:invoices:read",
      "platform:billing:reports:read",
    ],
  },
  {
    href: "/edge/tenants",
    label: "Tenants",
    description: "Tenant directory for the active vertical",
    icon: Building2,
    requiredAnyPermissions: [
      "platform:tenant_management:search",
      "platform:tenant_management:analytics:read",
      "platform:tenant_management:register",
    ],
  },
  {
    href: "/edge/provisioning-requests",
    label: "Provisioning",
    description: "Authorization requests and activation pipeline (P7)",
    icon: ClipboardList,
    requiredAnyPermissions: ["platform:provisioning_requests:read"],
  },
  {
    href: "/edge/operations",
    label: "Operations",
    description: "Health, alerts, and incidents (P9)",
    icon: Activity,
    requiredAnyPermissions: [
      "platform:operations:overview:read",
      "platform:service_catalog:read",
      "platform:operations:alerts:read",
    ],
  },
  {
    href: "/edge/revenue",
    label: "Revenue",
    description: "Analytics consumer — not financial ledger (P11)",
    icon: TrendingUp,
    requiredAnyPermissions: [
      "platform:revenue:read",
      "platform:business:read",
    ],
  },
  {
    href: "/edge/workspace/configuration",
    label: "Configuration",
    description: "Draft and activated workspace configuration",
    icon: Settings2,
  },
  {
    href: "/edge/workspace/administration",
    label: "Administration",
    description: "Memberships and operators for this vertical",
    icon: Users,
  },
];

function WorkspaceDomainLinks() {
  const { permissions } = useEdgePlatform();
  const links = HUB_LINKS.filter(
    (link) =>
      !link.requiredAnyPermissions?.length ||
      hasAnyEdgePermission(permissions, link.requiredAnyPermissions),
  );

  return (
    <section aria-label="Workspace domains" className="ds-section">
      <h2 className="type-md font-semibold text-[var(--text-primary)]">
        Management domains
      </h2>
      {links.length === 0 ? (
        <EdgeEmptyState
          title="No permitted domains"
          description="Your effective permissions do not include workspace management modules."
        />
      ) : (
        <ul className="grid gap-[var(--space-3)] sm:grid-cols-2 lg:grid-cols-3">
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <li key={link.href + link.label}>
                <Link
                  href={link.href}
                  className={cn(
                    "flex h-full flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-4)] transition-colors",
                    "hover:border-[var(--border-strong)] hover:bg-[var(--surface-muted)]",
                  )}
                >
                  <span className="flex items-center gap-2">
                    <Icon
                      className="size-4 shrink-0 text-[var(--primary)]"
                      aria-hidden
                    />
                    <span className="type-sm font-semibold text-[var(--text-primary)]">
                      {link.label}
                    </span>
                  </span>
                  <span className="type-xs text-[var(--text-muted)]">
                    {link.description}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default function EdgeWorkspaceOverviewPage() {
  return <EdgeWorkspaceDashboard domainLinks={<WorkspaceDomainLinks />} />;
}
