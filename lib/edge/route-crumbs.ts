/**
 * Route breadcrumb metadata — single source for topbar crumbs (UX-01).
 * Prefer registry labels over raw path segments / UUIDs.
 */

import {
  EDGE_DOMAINS,
  edgeDomainHref,
  findEdgeDomain,
  navPathname,
  type EdgeDomainDef,
  type EdgeNavItemDef,
} from "@/lib/edge/nav-registry";

export type CrumbSegment = { href: string; label: string };

/** The domain and screen that own a path (longest matching screen route). */
export function owningDomain(
  pathname: string,
): { domain: EdgeDomainDef; item: EdgeNavItemDef; route: string } | null {
  let best: { domain: EdgeDomainDef; item: EdgeNavItemDef; route: string } | null = null;
  for (const domain of EDGE_DOMAINS) {
    for (const step of domain.steps) {
      for (const item of step.items) {
        const route = navPathname(item.href);
        const matches = pathname === route || pathname.startsWith(`${route}/`);
        if (matches && (!best || route.length > best.route.length)) {
          best = { domain, item, route };
        }
      }
    }
  }
  return best;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const EDGE_CRUMB_LABELS: Record<string, string> = {
  edge: "Console",
  catalog: "Catalogue",
  verticals: "Verticales",
  backends: "Backends métier",
  tenants: "Locataires",
  billing: "Facturation",
  portal: "Portail",
  subscriptions: "Abonnements",
  acquisition: "Acquisition",
  revenue: "Revenus",
  operations: "Opérations",
  work: "Centre de tâches",
  markets: "Marchés",
  readiness: "Préparation",
  administrators: "Administrateurs",
  security: "Sécurité",
  audit: "Audit",
  commercial: "Commercial",
  marketing: "Marketing",
  site: "Site",
  sales: "Ventes",
  customers: "Clients et comptes",
  provisioning: "Provisionnement",
  "product-controls": "Contrôle produit",
  registry: "Registre",
  capacity: "Capacité",
  workflows: "Workflows",
  infrastructure: "Infrastructure",
  configuration: "Configuration",
  experience: "Expérience",
  lifecycle: "Cycle de vie",
  onboarding: "Intégration",
  reconciliation: "Rapprochement",
  agents: "Agents",
  certification: "Certification",
  evidence: "Preuves",
  keycloak: "Keycloak",
  workspace: "Espace de travail",
  workspaces: "Espaces",
  administration: "Administration",
  "provisioning-requests": "Demandes de provisionnement",
  new: "Nouveau",
  products: "Produits",
  opportunities: "Opportunités",
  plans: "Plans",
  apply: "Appliquer",
  hubs: "Domaines",
  versions: "Versions",
  platforms: "Plateformes",
  environments: "Environnements",
  profiles: "Profils",
  contracts: "Contrats",
  compatibility: "Compatibilité",
  endpoints: "Endpoints",
  exchanges: "Échanges",
  databases: "Bases de données",
  resources: "Ressources",
  decisions: "Décisions",
  requests: "Demandes",
  definitions: "Définitions",
  tasks: "Tâches",
  "tenant-runs": "Exécutions de provisionnement",
  "tenant-domains": "Domaines",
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

  // Global console: every page sits under its management area.
  if (opts?.chromeMode === "global") {
    if (parts[1] === "hubs" && parts[2]) {
      const domain = findEdgeDomain(parts[2]);
      if (domain) out.push({ href: edgeDomainHref(domain.id), label: domain.title });
      return out;
    }
    const owner = owningDomain(pathname);
    if (owner) {
      out.push({ href: edgeDomainHref(owner.domain.id), label: owner.domain.title });
      out.push({ href: owner.route, label: owner.item.label });
      for (const part of pathname.slice(owner.route.length).split("/").filter(Boolean)) {
        acc = acc ? `${acc}/${part}` : `${owner.route}/${part}`;
        out.push({
          href: acc,
          label: UUID_RE.test(part) ? "Détail" : (EDGE_CRUMB_LABELS[part] ?? part),
        });
      }
      return out;
    }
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
      label: isUuid ? "Détail" : (EDGE_CRUMB_LABELS[part] ?? part),
    });
  }

  // Dedupe consecutive identical hrefs.
  return out.filter((c, i, arr) => i === 0 || c.href !== arr[i - 1]!.href);
}
