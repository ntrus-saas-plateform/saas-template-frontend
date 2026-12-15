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
  Sparkles,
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
    href: "/edge/workspace/product",
    label: "Espace produit",
    description: "Identité, site web, médias et publication de ce produit",
    icon: Sparkles,
    requiredAnyPermissions: ["platform:product_workspace:read"],
  },
  {
    href: "/edge/sales",
    label: "Clients et comptes",
    description: "Comptes CRM et relations commerciales (pas les locataires)",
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
    description: "Formulaires, candidatures et nouveaux clients",
    icon: ShoppingBag,
    requiredAnyPermissions: [
      "platform:acquisition:read",
      "platform:acquisition:manage",
    ],
  },
  {
    href: "/edge/commercial",
    label: "Offres et plans",
    description: "Offre commerciale de cette verticale",
    icon: Tags,
    requiredAnyPermissions: [
      "platform:commercial:catalog:read",
      "platform:commercial:plans:read",
      "platform:commercial:markets:read",
    ],
  },
  {
    href: "/edge/subscriptions",
    label: "Abonnements",
    description: "Contrats et droits",
    icon: RefreshCw,
    requiredAnyPermissions: [
      "platform:subscriptions:read",
      "platform:subscriptions:read_analytics",
    ],
  },
  {
    href: "/edge/billing",
    label: "Facturation",
    description: "Factures et paiements",
    icon: CreditCard,
    requiredAnyPermissions: [
      "platform:billing:accounts:read",
      "platform:billing:invoices:read",
      "platform:billing:reports:read",
    ],
  },
  {
    href: "/edge/tenants",
    label: "Locataires",
    description: "Annuaire des locataires de la verticale active",
    icon: Building2,
    requiredAnyPermissions: [
      "platform:tenant_management:search",
      "platform:tenant_management:analytics:read",
      "platform:tenant_management:register",
    ],
  },
  {
    href: "/edge/provisioning-requests",
    label: "Provisionnement",
    description: "Création et activation des locataires",
    icon: ClipboardList,
    requiredAnyPermissions: ["platform:provisioning_requests:read"],
  },
  {
    href: "/edge/operations",
    label: "Opérations",
    description: "Santé, alertes et incidents",
    icon: Activity,
    requiredAnyPermissions: [
      "platform:operations:overview:read",
      "platform:service_catalog:read",
      "platform:operations:alerts:read",
    ],
  },
  {
    href: "/edge/revenue",
    label: "Revenus",
    description: "Analyse et prévisions des revenus",
    icon: TrendingUp,
    requiredAnyPermissions: [
      "platform:revenue:read",
      "platform:business:read",
    ],
  },
  {
    href: "/edge/workspace/configuration",
    label: "Configuration",
    description: "Configuration brouillon et activée de l’espace",
    icon: Settings2,
  },
  {
    href: "/edge/workspace/administration",
    label: "Administration",
    description: "Appartenances et opérateurs de cette verticale",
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
    <section aria-label="Domaines de l’espace" className="ds-section">
      <h2 className="type-md font-semibold text-[var(--text-primary)]">
        Domaines de gestion
      </h2>
      {links.length === 0 ? (
        <EdgeEmptyState
          title="Aucun domaine autorisé"
          description="Vos permissions effectives n’incluent aucun module de gestion de l’espace."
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
