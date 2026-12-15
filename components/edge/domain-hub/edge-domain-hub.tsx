"use client";

import Link from "next/link";
import { ArrowRight, Inbox, Lock } from "lucide-react";
import {
  EDGE_DOMAINS,
  edgeDomainHref,
  edgeDomainItems,
  findEdgeDomain,
  type EdgeNavItemDef,
} from "@/lib/edge/nav-registry";
import { hasAnyEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import { EdgeEmptyState, EdgeLoadingState } from "@/components/edge/states";
import { cn } from "@/lib/utils";

/** What each screen is for, in the words of the person using it. */
const PURPOSE: Record<string, string> = {
  verticals: "Créez des verticales et faites-les avancer dans leur cycle de vie.",
  "industry-classification": "Secteurs et profils métier réutilisables à partir desquels les produits sont construits.",
  catalog: "Chaque produit, ses versions et son état de publication.",
  backends: "Enregistrez les backends métier et vérifiez qu’ils sont joignables.",
  markets: "Pays et segments où les produits peuvent être vendus.",
  "market-readiness": "Ce qui empêche encore la publication d’un produit sur un marché.",
  commercial: "Plans, prix et offres par produit et par marché.",
  site: "Pages, navigation et contenu du site public.",
  marketing: "Stratégie, campagnes et leurs résultats.",
  acquisition: "Prospects entrants, inscriptions et entonnoir de conversion.",
  sales: "Comptes, opportunités, devis et pipeline commercial.",
  customers: "Comptes commerciaux, contacts et leur historique.",
  subscriptions: "Abonnements actifs, renouvellements et approbations en attente.",
  billing: "Factures, paiements, règlements, taux de change et rapprochement.",
  revenue: "Revenu récurrent, trésorerie, rétention, prévisions et objectifs.",
  "provisioning-ops": "Demandes reçues en attente de revue ou d’approbation.",
  "prov-overview": "Où en est chaque exécution de provisionnement.",
  "prov-tenant-runs": "Chaque exécution, étape par étape, avec les relances et les échecs.",
  "prov-tenant-domains": "Sous-domaines et domaines personnalisés rattachés aux locataires.",
  "prov-onboarding": "Mise en route qui remet l’environnement au client.",
  "prov-lifecycle": "Suspendre, reprendre, faire évoluer ou retirer un locataire.",
  tenants: "Tous les locataires de toutes les verticales, avec statut et historique.",
  "prov-registry": "Plateformes techniques, versions, environnements et profils.",
  "prov-bb": "Contrats de contrôle, endpoints et échanges avec chaque backend.",
  "prov-config": "Schémas de configuration et valeurs appliquées aux locataires.",
  "prov-experience": "Image de marque et réglages d’expérience fournis aux locataires.",
  "prov-infra": "Clusters, ressources et bases de données qui hébergent les locataires.",
  "prov-capacity": "Où sont placés les nouveaux locataires et la capacité restante.",
  "prov-keycloak": "Realms d’identité, clients et organisations par locataire.",
  "prov-agents": "Agents qui connectent des environnements distants à la plateforme.",
  "prov-workflows": "Définitions de workflow, instances en cours et tâches humaines.",
  "prov-readiness": "Contrôles qu’un locataire doit réussir avant d’être activé.",
  "prov-cert": "Certification des backends et des versions avant leur mise en service.",
  "prov-recon": "Écarts entre l’état attendu et l’état réel.",
  "prov-evidence": "Preuves recueillies pour chaque exécution, contrôle et décision.",
  operations: "Santé, alertes, incidents et niveaux de service.",
  administrators: "Administrateurs, rôles, groupes et permissions.",
  security: "Sessions, délégations, accès privilégiés et revues d’accès.",
  audit: "Chaque action d’administration, consultable.",
};

function ScreenLink({
  item,
  allowed,
}: {
  item: EdgeNavItemDef;
  allowed: boolean;
}) {
  const Icon = item.icon;
  const body = (
    <>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--surface-muted)] text-[var(--text-secondary)]">
        <Icon className="size-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 type-sm font-medium text-[var(--text-primary)]">
          {item.label}
          {!allowed ? (
            <Lock className="size-3.5 text-[var(--text-muted)]" aria-label="Pas d’accès" />
          ) : null}
        </span>
        <span className="mt-0.5 block type-xs text-[var(--text-secondary)]">
          {PURPOSE[item.id] ?? item.description ?? ""}
        </span>
      </span>
      {allowed ? (
        <ArrowRight
          className="mt-1 size-4 shrink-0 text-[var(--text-muted)] transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none"
          aria-hidden
        />
      ) : null}
    </>
  );
  const base =
    "flex items-start gap-[var(--space-3)] rounded-[var(--radius-sm)] border border-[var(--border)] p-[var(--space-3)]";
  if (!allowed) {
    return (
      <div
        className={cn(base, "opacity-60")}
        title="Votre rôle ne donne pas accès à cet écran."
      >
        {body}
      </div>
    );
  }
  return (
    <Link
      href={item.href}
      className={cn(
        base,
        "group cursor-pointer bg-[var(--bg-elevated)] transition-colors duration-150 hover:border-[color-mix(in_oklab,var(--primary)_45%,var(--border))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]",
      )}
      data-testid={`hub-link-${item.id}`}
    >
      {body}
    </Link>
  );
}

export function EdgeDomainHub({ domainId }: { domainId: string }) {
  const { permissions, isLoading } = useEdgePlatform();
  const domain = findEdgeDomain(domainId);
  if (!domain) {
    return <EdgeEmptyState title="Domaine inconnu" description="Ce domaine de gestion n’existe pas." />;
  }
  if (isLoading) return <EdgeLoadingState label="Chargement…" />;

  const allowed = (item: EdgeNavItemDef) =>
    !item.requiredAnyPermissions?.length ||
    hasAnyEdgePermission(permissions, item.requiredAnyPermissions);
  const reachable = edgeDomainItems(domain).filter(allowed).length;
  const DomainIcon = domain.icon;

  return (
    <div className="space-y-[var(--space-6)]" data-testid={`domain-hub-${domain.id}`}>
      <header className="flex flex-wrap items-start justify-between gap-[var(--space-4)]">
        <div className="flex items-start gap-[var(--space-3)]">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--primary-soft)] text-[var(--primary)]">
            <DomainIcon className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="type-2xl font-semibold tracking-tight">{domain.title}</h1>
            <p className="mt-1 max-w-2xl type-sm text-[var(--text-secondary)]">
              {domain.summary}
            </p>
          </div>
        </div>
        <Link
          href="/edge/work"
          className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface-muted)] px-3 type-sm font-medium transition-colors duration-150 hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
        >
          <Inbox className="size-4" aria-hidden />
          Tâches à traiter
        </Link>
      </header>

      {reachable === 0 ? (
        <EdgeEmptyState
          title="Aucun accès dans ce domaine"
          description="Votre rôle ne donne accès à aucun écran de ce domaine. Demandez à un administrateur si vous en avez besoin."
        />
      ) : null}

      <ol
        className="grid gap-[var(--space-4)] lg:grid-cols-2 2xl:grid-cols-4"
        aria-label={`${domain.title} flow`}
      >
        {domain.steps.map((step, index) => (
          <li
            key={step.title}
            className="flex flex-col gap-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-[var(--space-4)]"
          >
            <div className="flex items-start gap-[var(--space-3)]">
              <span
                className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[var(--primary-soft)] type-xs font-semibold tabular-nums text-[var(--primary)]"
                aria-hidden
              >
                {index + 1}
              </span>
              <div>
                <h2 className="type-md font-semibold">
                  <span className="sr-only">Étape {index + 1}: </span>
                  {step.title}
                </h2>
                <p className="type-xs text-[var(--text-secondary)]">{step.description}</p>
              </div>
            </div>
            <div className="flex flex-col gap-[var(--space-2)]">
              {step.items.map((item) => (
                <ScreenLink key={item.id} item={item} allowed={allowed(item)} />
              ))}
            </div>
          </li>
        ))}
      </ol>

      <nav aria-label="Autres domaines de gestion" className="border-t border-[var(--border)] pt-[var(--space-4)]">
        <p className="mb-[var(--space-2)] type-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
          Autres domaines
        </p>
        <div className="flex flex-wrap gap-[var(--space-2)]">
          {EDGE_DOMAINS.filter((d) => d.id !== domain.id).map((d) => {
            const Icon = d.icon;
            return (
              <Link
                key={d.id}
                href={edgeDomainHref(d.id)}
                className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-full border border-[var(--border)] px-3 type-sm text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
              >
                <Icon className="size-4" aria-hidden />
                {d.title}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
