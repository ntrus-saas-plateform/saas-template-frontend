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
  /** Step of the domain flow this entry belongs to (sidebar sub-heading). */
  subgroup?: string;
  /** Domain hub entry (the group title link). */
  hub?: boolean;
};

export type EdgeNavGroupDef = {
  title: string;
  icon?: EdgeNavIcon;
  items: EdgeNavItemDef[];
};

/**
 * Item catalogue: every global console page, defined once. The sidebar is
 * generated from EDGE_DOMAINS below, never from this list directly.
 */
const NAV_ITEM_SOURCE: EdgeNavGroupDef[] = [
  {
    title: "Vue d’ensemble",
    items: [
      {
        id: "portfolio",
        href: "/edge",
        label: "Vue d’ensemble",
        icon: LayoutDashboard,
        group: "Écosystème",
        scope: "global",
        command: true,
        description: "Centre de pilotage de l’écosystème",
        keywords: "tableau de bord vue d’ensemble accueil portefeuille écosystème dashboard overview home",
      },
    ],
  },
  {
    title: "Verticales et marchés",
    items: [
      {
        id: "catalog",
        href: "/edge/catalog",
        label: "Catalogue des verticales",
        icon: Package,
        group: "Verticales et marchés",
        scope: "global",
        command: true,
        description: "Catalogue des verticales et gouvernance du cycle de vie",
        requiredAnyPermissions: [
          "platform:products:read",
          "platform:products:create",
        ],
      },
      {
        id: "verticals",
        href: "/edge/verticals",
        label: "Espace verticales",
        icon: Building2,
        group: "Verticales et marchés",
        scope: "global",
        command: true,
        keywords: "secteur espace verticale industry workspace vertical",
        description: "Espace cycle de vie des verticales",
        requiredAnyPermissions: [
          "platform:verticals:read",
          "platform:verticals:create",
        ],
      },
      {
        id: "markets",
        href: "/edge/markets",
        label: "Marchés",
        icon: Store,
        group: "Verticales et marchés",
        scope: "global",
        command: true,
        keywords: "marché commercial géographie taxonomie segment market",
        description:
          "Marchés commerciaux et taxonomie des marchés (segments/profils)",
        requiredAnyPermissions: [
          "platform:commercial:markets:read",
          "platform:taxonomy:read",
        ],
      },
      {
        id: "industry-classification",
        href: "/edge/classification",
        label: "Secteurs et profils",
        icon: Tags,
        group: "Verticales et marchés",
        scope: "global",
        command: true,
        keywords: "secteur industrie profil métier classification regroupement industry sector",
        description: "Gérez les secteurs d’activité globaux et les profils métier réutilisables",
        requiredAnyPermissions: [
          "platform:taxonomy:read",
          "platform:profiles:manage",
          "platform:verticals:read",
        ],
      },
      {
        id: "market-readiness",
        href: "/edge/readiness",
        label: "Préparation",
        icon: CheckCircle2,
        group: "Verticales et marchés",
        scope: "global",
        command: true,
        keywords: "préparation publication évaluation blocages verticale marché readiness",
        description:
          "Préparation à la publication et évaluations verticale × marché",
        requiredAnyPermissions: [
          "platform:readiness:evaluate",
          "platform:product_market:read",
          "platform:commercial:markets:read",
        ],
      },
      {
        id: "backends",
        href: "/edge/backends",
        label: "Backends métier",
        icon: ServerCog,
        group: "Verticales et marchés",
        scope: "global",
        command: true,
        keywords: "registre bb registry",
        description: "Registre des backends métier",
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
        group: "Écosystème commercial",
        scope: "global",
        command: true,
        keywords: "plans offres tarifs prix pricing offers",
        description:
          "Centre de supervision commerciale globale — portefeuille, offres, passations du pipeline",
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
        group: "Écosystème commercial",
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
        group: "Écosystème commercial",
        scope: "global",
        command: true,
        keywords: "cms site entreprise pages navigation contenu publier corporate website publish",
        description: "CMS du site d’entreprise (adge-site) — pas le marketing",
        requiredAnyPermissions: [
          "platform:site:read",
          "platform:site:manage",
          "platform:site:publish",
        ],
      },
      {
        id: "sales",
        href: "/edge/sales",
        label: "Ventes",
        icon: Handshake,
        group: "Écosystème commercial",
        scope: "global",
        command: true,
        description: "Supervision des ventes",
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
        group: "Écosystème commercial",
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
        label: "Abonnements",
        icon: RefreshCw,
        group: "Écosystème commercial",
        scope: "global",
        command: true,
        keywords: "plans renouvellements renewals",
        requiredAnyPermissions: [
          "platform:subscriptions:read",
          "platform:subscriptions:read_analytics",
        ],
      },
      {
        id: "billing",
        href: "/edge/billing",
        label: "Facturation",
        icon: CreditCard,
        group: "Écosystème commercial",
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
        label: "Revenus",
        icon: TrendingUp,
        group: "Écosystème commercial",
        scope: "global",
        command: true,
        description: "Analyse des revenus (lecture)",
        requiredAnyPermissions: [
          "platform:revenue:read",
          "platform:business:read",
        ],
      },
    ],
  },
  {
    title: "Locataires",
    items: [
      {
        id: "tenants",
        href: "/edge/tenants",
        label: "Locataires",
        icon: Building2,
        group: "Écosystème des locataires",
        scope: "global",
        command: true,
        description: "Annuaire des locataires, toutes verticales",
        requiredAnyPermissions: [
          "platform:tenant_management:search",
          "platform:tenant_management:analytics:read",
          "platform:tenant_management:register",
        ],
      },
    ],
  },
  {
    title: "Opérations",
    items: [
      {
        id: "work-hub",
        href: "/edge/work",
        label: "Centre de tâches",
        icon: Inbox,
        group: "Opérations de la plateforme",
        scope: "global",
        command: true,
        keywords:
          "workflow action approbation exception notification activité tâches activity tasks",
        description:
          "Workflows, actions, approbations et exceptions inter-espaces",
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
        label: "Opérations",
        icon: Activity,
        group: "Opérations de la plateforme",
        scope: "global",
        command: true,
        keywords: "alertes santé statut incidents alerts health status",
        description: "Centre des opérations de la plateforme",
        requiredAnyPermissions: [
          "platform:operations:overview:read",
          "platform:service_catalog:read",
          "platform:operations:alerts:read",
        ],
      },
      {
        id: "provisioning-ops",
        href: "/edge/provisioning-requests",
        label: "Demandes de provisionnement",
        icon: ServerCog,
        group: "Opérations de la plateforme",
        scope: "global",
        command: true,
        description: "File des demandes de provisionnement",
        requiredAnyPermissions: ["platform:provisioning_requests:read"],
      },
    ],
  },
  {
    title: "Provisionnement",
    icon: Boxes,
    items: [
      {
        id: "prov-overview",
        href: "/edge/provisioning",
        label: "Vue d’ensemble",
        icon: LayoutDashboard,
        group: "Provisionnement · Contrôle",
        scope: "global",
        command: true,
        description: "Tableau de bord du provisionnement et du cycle de vie des locataires",
        requiredAnyPermissions: ["platform:provisioning_requests:read"],
      },
      {
        id: "prov-tenant-runs",
        href: "/edge/provisioning/tenant-runs",
        label: "Exécutions des locataires",
        icon: ServerCog,
        group: "Provisionnement · Contrôle",
        scope: "global",
        command: true,
        description: "Provisionnement des locataires de bout en bout, étape par étape",
        requiredAnyPermissions: ["platform:tenant_provisioning:read"],
      },
      {
        id: "prov-tenant-domains",
        href: "/edge/provisioning/tenant-domains",
        label: "Domaines des locataires",
        icon: Globe,
        group: "Provisionnement · Contrôle",
        scope: "global",
        command: true,
        description: "Sous-domaines et domaines personnalisés des locataires",
        requiredAnyPermissions: ["platform:tenant_domains:read"],
      },
      {
        id: "prov-registry",
        href: "/edge/provisioning/registry",
        label: "Registre",
        icon: Boxes,
        group: "Provisionnement · Contrôle",
        scope: "global",
        command: true,
      },
      {
        id: "prov-capacity",
        href: "/edge/provisioning/capacity",
        label: "Placement et capacité",
        icon: Gauge,
        group: "Provisionnement · Contrôle",
        scope: "global",
      },
      {
        id: "prov-workflows",
        href: "/edge/provisioning/workflows",
        label: "Workflows",
        icon: Workflow,
        group: "Provisionnement · Contrôle",
        scope: "global",
      },
      {
        id: "prov-bb",
        href: "/edge/provisioning/product-controls",
        label: "BB · Contrôle des verticales",
        icon: Cable,
        group: "Provisionnement · Contrôle",
        scope: "global",
        command: true,
        keywords: "plan de contrôle poignée de main control plane handshake",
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
        label: "Infra et BD",
        icon: ServerCog,
        group: "Provisionnement · Infra",
        scope: "global",
      },
      {
        id: "prov-config",
        href: "/edge/provisioning/configuration",
        label: "Configuration",
        icon: SlidersHorizontal,
        group: "Provisionnement · Infra",
        scope: "global",
      },
      {
        id: "prov-experience",
        href: "/edge/provisioning/experience",
        label: "Expérience",
        icon: Sparkles,
        group: "Provisionnement · Infra",
        scope: "global",
      },
      {
        id: "prov-keycloak",
        href: "/edge/provisioning/keycloak",
        label: "Topologie Keycloak",
        icon: Shield,
        group: "Provisionnement · Infra",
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
        label: "Préparation",
        icon: CheckCircle2,
        group: "Provisionnement · Activation",
        scope: "global",
      },
      {
        id: "prov-lifecycle",
        href: "/edge/provisioning/lifecycle",
        label: "Cycle de vie",
        icon: Repeat,
        group: "Provisionnement · Activation",
        scope: "global",
      },
      {
        id: "prov-onboarding",
        href: "/edge/provisioning/onboarding",
        label: "Intégration",
        icon: Rocket,
        group: "Provisionnement · Activation",
        scope: "global",
      },
      {
        id: "prov-recon",
        href: "/edge/provisioning/reconciliation",
        label: "Rapprochement",
        icon: Scale,
        group: "Provisionnement · Activation",
        scope: "global",
      },
      {
        id: "prov-agents",
        href: "/edge/provisioning/agents",
        label: "Agents de connectivité",
        icon: Bot,
        group: "Provisionnement · Activation",
        scope: "global",
      },
      {
        id: "prov-cert",
        href: "/edge/provisioning/certification",
        label: "Certification",
        icon: Award,
        group: "Provisionnement · Activation",
        scope: "global",
      },
      {
        id: "prov-evidence",
        href: "/edge/provisioning/evidence",
        label: "Visionneuse de preuves",
        icon: FileSearch,
        group: "Provisionnement · Activation",
        scope: "global",
      },
    ],
  },
  {
    title: "Gouvernance",
    icon: Shield,
    items: [
      {
        id: "administrators",
        href: "/edge/administrators",
        label: "Administrateurs",
        icon: Users,
        group: "Gouvernance de la plateforme",
        scope: "global",
        command: true,
        requiredAnyPermissions: ["platform:administrators:read"],
      },
      {
        id: "security",
        href: "/edge/security",
        label: "Sécurité",
        icon: Shield,
        group: "Gouvernance de la plateforme",
        scope: "global",
        command: true,
        description: "Sécurité de la plateforme",
      },
      {
        id: "audit",
        href: "/edge/audit",
        label: "Audit",
        icon: ClipboardList,
        group: "Gouvernance de la plateforme",
        scope: "global",
        command: true,
        requiredAnyPermissions: ["audit:read"],
      },
      {
        id: "design-system",
        href: "/edge/design-system",
        label: "Système de design",
        icon: Sparkles,
        group: "Gouvernance de la plateforme",
        scope: "global",
        command: true,
        description: "Atelier du système de design",
        keywords: "jetons thème composants tokens theme components",
      },
    ],
  },
];


const NAV_ITEM_BY_ID = new Map(
  NAV_ITEM_SOURCE.flatMap((g) => g.items).map((item) => [item.id, item]),
);

function navItem(
  id: string,
  overrides: Partial<EdgeNavItemDef> = {},
): EdgeNavItemDef {
  const base = NAV_ITEM_BY_ID.get(id);
  if (!base) throw new Error(`Élément de navigation Edge inconnu : ${id}`);
  return { ...base, ...overrides };
}

export type EdgeDomainStep = {
  title: string;
  description: string;
  items: EdgeNavItemDef[];
};

export type EdgeDomainDef = {
  id: string;
  title: string;
  icon: EdgeNavIcon;
  summary: string;
  steps: EdgeDomainStep[];
  /** Show step titles as sub-headings in the sidebar (large domains). */
  stepsInNav?: boolean;
};

/**
 * Management domains — one place per responsibility, each a flow from start
 * to finish. A page belongs to exactly one domain.
 */
export const EDGE_DOMAINS: EdgeDomainDef[] = [
  {
    id: "portfolio",
    title: "Portefeuille",
    icon: Package,
    summary:
      "Définissez ce que la plateforme propose : verticales, produits, marchés où ils sont vendus et backends métier qui les font tourner.",
    steps: [
      {
        title: "Structure",
        description: "Organisez l’offre en verticales, secteurs et profils métier.",
        items: [
          navItem("verticals", { label: "Verticales" }),
          navItem("industry-classification", { label: "Secteurs et profils" }),
        ],
      },
      {
        title: "Construire",
        description: "Créez les produits et connectez les backends métier qui les servent.",
        items: [
          navItem("catalog", { label: "Produits" }),
          navItem("backends", { label: "Backends métier" }),
        ],
      },
      {
        title: "Lancer",
        description: "Ouvrez des marchés et vérifiez ce qui bloque la publication.",
        items: [
          navItem("markets", { label: "Marchés" }),
          navItem("market-readiness", { label: "Préparation à la publication" }),
        ],
      },
    ],
  },
  {
    id: "go-to-market",
    title: "Mise sur le marché",
    icon: Megaphone,
    summary:
      "Packagez l’offre, publiez-la et transformez l’intérêt en affaires gagnées.",
    steps: [
      {
        title: "Offre",
        description: "Plans, prix et offres pour chaque produit et marché.",
        items: [navItem("commercial", { label: "Plans et offres" })],
      },
      {
        title: "Attirer",
        description: "Publiez le site web et menez les campagnes marketing.",
        items: [
          navItem("site", { label: "Site web" }),
          navItem("marketing", { label: "Marketing" }),
        ],
      },
      {
        title: "Convertir",
        description: "Qualifiez les prospects et faites avancer les opportunités dans le pipeline.",
        items: [
          navItem("acquisition", { label: "Acquisition" }),
          navItem("sales", { label: "Ventes" }),
        ],
      },
    ],
  },
  {
    id: "customers",
    title: "Clients",
    icon: CreditCard,
    summary:
      "Suivez chaque client du compte à l’abonnement, à la facture, au paiement et au revenu reconnu.",
    steps: [
      {
        title: "Comptes",
        description: "Comptes commerciaux et leurs contacts (un client n’est pas un locataire).",
        items: [
          {
            id: "customers",
            href: "/edge/customers",
            label: "Comptes",
            icon: Handshake,
            group: "Clients",
            scope: "global",
            command: true,
            keywords: "crm clients comptes contacts customers accounts",
            description: "Comptes commerciaux — pas des locataires",
            requiredAnyPermissions: [
              "platform:sales:accounts:read",
              "platform:sales:accounts:create",
              "platform:sales:analytics:read",
            ],
          },
        ],
      },
      {
        title: "Souscrire",
        description: "Abonnements, renouvellements et approbations.",
        items: [navItem("subscriptions", { label: "Abonnements" })],
      },
      {
        title: "Facturer et encaisser",
        description: "Factures, paiements, règlements et rapprochement.",
        items: [navItem("billing", { label: "Facturation" })],
      },
      {
        title: "Mesurer",
        description: "Revenu récurrent, prévisions, objectifs et commissions.",
        items: [navItem("revenue", { label: "Revenus" })],
      },
    ],
  },
  {
    id: "delivery",
    title: "Locataires",
    icon: Building2,
    summary:
      "Menez un locataire de la demande à un environnement activé et en service, puis gérez-le tout au long de sa vie.",
    steps: [
      {
        title: "Demande",
        description: "Examinez et approuvez les demandes de provisionnement.",
        items: [
          navItem("provisioning-ops", {
            label: "Demandes de provisionnement",
            icon: Inbox,
          }),
        ],
      },
      {
        title: "Provisionner",
        description: "Suivez chaque exécution étape par étape et rattachez les domaines.",
        items: [
          navItem("prov-overview", { label: "Tableau de bord du provisionnement" }),
          navItem("prov-tenant-runs", { label: "Exécutions de provisionnement" }),
          navItem("prov-tenant-domains", { label: "Domaines" }),
        ],
      },
      {
        title: "Activer",
        description: "Intégrez le locataire et faites-le avancer dans son cycle de vie.",
        items: [
          navItem("prov-onboarding", { label: "Intégration" }),
          navItem("prov-lifecycle", { label: "Cycle de vie" }),
        ],
      },
      {
        title: "Exploiter",
        description: "Tous les locataires de toutes les verticales, avec leur statut et leur historique.",
        items: [navItem("tenants", { label: "Annuaire des locataires" })],
      },
    ],
  },
  {
    id: "platform",
    title: "Plateforme",
    icon: ServerCog,
    stepsInNav: true,
    summary:
      "Modélisez techniquement les produits, faites tourner l’infrastructure nécessaire et prouvez que chaque environnement est correct.",
    steps: [
      {
        title: "Modéliser",
        description: "Registre technique, contrats de contrôle, configuration et expérience.",
        items: [
          navItem("prov-registry", { label: "Registre des produits" }),
          navItem("prov-bb", { label: "Contrôles produit" }),
          navItem("prov-config", { label: "Configuration" }),
          navItem("prov-experience", { label: "Expérience" }),
        ],
      },
      {
        title: "Exécuter",
        description: "Infrastructure, placement, realms d’identité, agents et workflows.",
        items: [
          navItem("prov-infra", { label: "Infrastructure et bases de données" }),
          navItem("prov-capacity", { label: "Placement et capacité" }),
          navItem("prov-keycloak", { label: "Realms d’identité" }),
          navItem("prov-agents", { label: "Agents de connectivité" }),
          navItem("prov-workflows", { label: "Workflows" }),
        ],
      },
      {
        title: "Garantir",
        description: "Préparation à l’activation, certification, rapprochement et preuves.",
        items: [
          navItem("prov-readiness", { label: "Préparation à l’activation" }),
          navItem("prov-cert", { label: "Certification" }),
          navItem("prov-recon", { label: "Rapprochement" }),
          navItem("prov-evidence", { label: "Preuves" }),
        ],
      },
      {
        title: "Surveiller",
        description: "Santé, alertes, incidents et niveaux de service.",
        items: [navItem("operations", { label: "Centre des opérations" })],
      },
    ],
  },
  {
    id: "governance",
    title: "Gouvernance",
    icon: Shield,
    summary:
      "Décidez qui peut faire quoi, faites revoir les accès et tracez chaque action.",
    steps: [
      {
        title: "Accès",
        description: "Administrateurs, rôles, groupes et leurs permissions.",
        items: [navItem("administrators", { label: "Administrateurs" })],
      },
      {
        title: "Protéger",
        description: "Sessions, délégations, accès privilégiés et revues d’accès.",
        items: [navItem("security", { label: "Sécurité" })],
      },
      {
        title: "Tracer",
        description: "La piste d’audit de chaque action d’administration.",
        items: [navItem("audit", { label: "Audit" })],
      },
    ],
  },
];

export function edgeDomainHref(domainId: string): string {
  return `/edge/hubs/${domainId}`;
}

export function findEdgeDomain(domainId: string): EdgeDomainDef | null {
  return EDGE_DOMAINS.find((d) => d.id === domainId) ?? null;
}

/** All items of a domain, in flow order. */
export function edgeDomainItems(domain: EdgeDomainDef): EdgeNavItemDef[] {
  return domain.steps.flatMap((step) => step.items);
}

function domainHubItem(domain: EdgeDomainDef): EdgeNavItemDef {
  const items = edgeDomainItems(domain);
  const ungated = items.some((i) => !i.requiredAnyPermissions?.length);
  return {
    id: `hub-${domain.id}`,
    href: edgeDomainHref(domain.id),
    label: domain.title,
    icon: domain.icon,
    group: domain.title,
    scope: "global",
    command: true,
    hub: true,
    description: domain.summary,
    keywords: `hub parcours vue d’ensemble flow overview ${domain.title.toLowerCase()}`,
    requiredAnyPermissions: ungated
      ? undefined
      : [...new Set(items.flatMap((i) => i.requiredAnyPermissions ?? []))],
  };
}

/** Global Console navigation — generated from the domains (verified routes only). */
export const EDGE_NAV_GROUPS: EdgeNavGroupDef[] = [
  { title: "Vue d’ensemble", items: [navItem("portfolio", { label: "Vue d’ensemble" })] },
  { title: "Centre de tâches", items: [navItem("work-hub", { label: "Centre de tâches" })] },
  ...EDGE_DOMAINS.map((domain) => ({
    title: domain.title,
    icon: domain.icon,
    items: [
      domainHubItem(domain),
      ...domain.steps.flatMap((step) =>
        step.items.map((item) => ({
          ...item,
          group: domain.title,
          subgroup: domain.stepsInNav ? step.title : undefined,
        })),
      ),
    ],
  })),
];

/** Reachable from the command menu only, not from the sidebar. */
const COMMAND_ONLY_ITEMS: EdgeNavItemDef[] = [navItem("design-system")];

/**
 * Workspace management groups — confirmed active vertical only.
 * Omits Platform Security twin (UX00-NAV-001).
 */
export const EDGE_WORKSPACE_GROUPS: EdgeNavGroupDef[] = [
  {
    title: "Espace de travail",
    items: [
      {
        id: "ws-overview",
        href: "/edge/workspace",
        label: "Vue d’ensemble",
        icon: LayoutDashboard,
        group: "Espace de travail",
        scope: "workspace",
        command: true,
        description: "Tableau de bord de l’espace",
      },
      {
        id: "ws-product-space",
        href: "/edge/workspace/product",
        label: "Espace produit",
        icon: Sparkles,
        group: "Espace de travail",
        scope: "workspace",
        command: true,
        keywords:
          "produit identité marque pages site contenu média seo publication website branding",
        description: "Identité, site web, médias et publication de ce produit",
        requiredAnyPermissions: ["platform:product_workspace:read"],
      },
      {
        id: "ws-products",
        href: "/edge/workspace",
        label: "Verticale",
        icon: Package,
        group: "Espace de travail",
        scope: "workspace",
        hrefForVertical: (id) => `/edge/verticals/${id}/products`,
      },
    ],
  },
  {
    title: "Clients et croissance",
    items: [
      {
        id: "ws-customers",
        href: "/edge/customers",
        label: "Clients et comptes",
        icon: Handshake,
        group: "ES · Clients et croissance",
        scope: "workspace",
        command: true,
        keywords: "crm clients comptes customers accounts",
        description: "Comptes commerciaux — pas des locataires",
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
        group: "ES · Clients et croissance",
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
        label: "Pipeline commercial",
        icon: Store,
        group: "ES · Clients et croissance",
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
        label: "Plans et offres",
        icon: Tags,
        group: "ES · Commercial",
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
        label: "Abonnements",
        icon: RefreshCw,
        group: "ES · Commercial",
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
        label: "Facturation",
        icon: CreditCard,
        group: "ES · Commercial",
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
        label: "Revenus",
        icon: TrendingUp,
        group: "ES · Commercial",
        scope: "workspace",
        requiredAnyPermissions: [
          "platform:revenue:read",
          "platform:business:read",
        ],
      },
    ],
  },
  {
    title: "Locataires",
    items: [
      {
        id: "ws-tenants",
        href: "/edge/tenants",
        label: "Locataires",
        icon: Building2,
        group: "ES · Locataires et livraison",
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
        label: "Provisionnement",
        icon: ClipboardList,
        group: "ES · Locataires et livraison",
        scope: "workspace",
        command: true,
        requiredAnyPermissions: ["platform:provisioning_requests:read"],
      },
      {
        id: "ws-operations",
        href: "/edge/operations",
        label: "Opérations",
        icon: Activity,
        group: "ES · Locataires et livraison",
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
        label: "Centre de tâches",
        icon: Inbox,
        group: "ES · Locataires et livraison",
        scope: "workspace",
        command: true,
        keywords: "workflow action approbation exception notification",
        description: "Files de travail et approbations de l’espace",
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
        group: "ES · Admin.",
        scope: "workspace",
        command: true,
      },
      {
        id: "ws-admin",
        href: "/edge/workspace/administration",
        label: "Administration",
        icon: Users,
        group: "ES · Admin.",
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
    // A page with its own entry must not light up the overview as well.
    return (
      pathname === "/edge/workspace" ||
      (pathname.startsWith("/edge/workspace/") &&
        !pathname.startsWith("/edge/workspace/product"))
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
    id: "create-vertical",
    label: "Verticale",
    href: "/edge/verticals?create=1",
    requiredAnyPermissions: ["platform:verticals:create"],
    scope: "global",
    description: "Créer une verticale",
  },
  {
    id: "create-product",
    label: "Produit",
    href: (vid) =>
      vid ? `/edge/catalog/new?verticalId=${vid}` : "/edge/catalog/new",
    requiredAnyPermissions: ["platform:products:create"],
    scope: "both",
    description: "Ajouter un produit au catalogue",
  },
  {
    id: "create-backend",
    label: "Backend métier",
    href: "/edge/backends",
    requiredAnyPermissions: ["platform:backends:manage"],
    scope: "global",
  },
  {
    id: "create-tenant",
    label: "Locataire",
    href: "/edge/tenants",
    requiredAnyPermissions: ["platform:tenant_management:register"],
    scope: "both",
    description: "Enregistrer un locataire dans la gestion des locataires",
  },
  {
    id: "create-customer",
    label: "Compte client",
    href: "/edge/customers",
    requiredAnyPermissions: ["platform:sales:accounts:create"],
    scope: "both",
    description: "Enregistrer un compte commercial SaaS (pas un locataire)",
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
    ...COMMAND_ONLY_ITEMS,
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
