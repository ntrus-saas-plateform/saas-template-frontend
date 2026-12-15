"use client";

/**
 * Global Commercial Ecosystem — cross-vertical supervision center.
 * Aggregates authoritative domain overviews; does not replace workspace execution.
 */
import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { KpiCard } from "@/components/ui/kpi-card";
import { NumberValue } from "@/components/ui/money-value";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  EdgeErrorState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { edgeApi } from "@/lib/api/edge";
import {
  countByStatus,
  metricDisplay,
  parseCommercialCatalog,
  parseSalesOverview,
  pipelineLabel,
  unwrapData,
  type CommercialMetric,
} from "@/lib/edge/commercial-ecosystem";
import {
  parseBillingOverview,
  parseSubscriptionOverview,
} from "@/lib/edge/global-dashboard";
import { hasAnyEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import { cn } from "@/lib/utils";
import type { AcquisitionOverview } from "@/types/edge-acquisition";
import type { RevenueOverview } from "@/types/edge-revenue-operations";

function MetricTile({ metric }: { metric: CommercialMetric }) {
  const body = (
    <div
      className={cn(
        "rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3",
        metric.href && metric.availability === "available" && "hover:bg-[var(--surface-muted)]",
      )}
    >
      <p className="type-overline">{metric.label}</p>
      <p
        className={cn(
          "mt-1 type-md font-semibold tabular-nums",
          metric.availability === "unavailable" && "text-[var(--text-muted)]",
        )}
      >
        {metricDisplay(metric)}
      </p>
      {metric.hint ? <p className="type-caption mt-1">{metric.hint}</p> : null}
    </div>
  );
  if (metric.href && metric.availability === "available") {
    return <Link href={metric.href}>{body}</Link>;
  }
  return body;
}

function Section({
  title,
  description,
  children,
  action,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="ds-section">
      <div className="ds-section-header">
        <div>
          <h2 className="type-md font-semibold text-[var(--text-primary)]">
            {title}
          </h2>
          {description ? (
            <p className="type-sm text-[var(--text-secondary)]">{description}</p>
          ) : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function EdgeCommercialEcosystem() {
  const {
    permissions,
    chromeMode,
    activeVerticalId,
    workspaces,
  } = useEdgePlatform();
  const permissionKnown = permissions.length > 0;
  const allow = (perms: string[]) =>
    !permissionKnown || hasAnyEdgePermission(permissions, perms);

  const canCatalog = allow([
    "platform:commercial:catalog:read",
    "platform:commercial:plans:read",
  ]);
  const canProducts = allow(["platform:products:read"]);
  const canMarkets = allow(["platform:commercial:markets:read"]);
  const canSales = allow([
    "platform:sales:accounts:read",
    "platform:sales:analytics:read",
    "platform:sales:opportunities:read",
  ]);
  const canAcquisition = allow([
    "platform:acquisition:read",
    "platform:acquisition:manage",
  ]);
  const canSubs = allow([
    "platform:subscriptions:read",
    "platform:subscriptions:read_analytics",
  ]);
  const canBilling = allow([
    "platform:billing:accounts:read",
    "platform:billing:invoices:read",
    "platform:billing:reports:read",
  ]);
  const canRevenue = allow(["platform:revenue:read"]);

  const [refreshedAt, setRefreshedAt] = useState<Date | null>(null);

  // Global supervision — omit activeVerticalId so aggregates stay ecosystem-wide.
  const catalogQ = useQuery({
    queryKey: ["edge", "commercial-ecosystem", "catalog"],
    enabled: canCatalog,
    queryFn: () => edgeApi.getCommercialCatalog({ view: "GLOBAL" }),
  });
  const publishedQ = useQuery({
    queryKey: ["edge", "commercial-ecosystem", "catalog-published"],
    enabled: canCatalog,
    queryFn: () => edgeApi.getCommercialCatalog({ view: "PUBLISHED" }),
  });
  const productsQ = useQuery({
    queryKey: ["edge", "commercial-ecosystem", "products"],
    enabled: canProducts,
    queryFn: async () => {
      const { data, pagination } = await edgeApi.listProducts({ limit: 100 });
      return { items: data ?? [], total: pagination?.total ?? data?.length ?? null };
    },
  });
  const marketsQ = useQuery({
    queryKey: ["edge", "commercial-ecosystem", "markets"],
    enabled: canMarkets,
    queryFn: async () => {
      const { data } = await edgeApi.listCommercialMarkets({ limit: 100 });
      return {
        items: data?.items ?? [],
        total: data?.total ?? data?.items?.length ?? null,
      };
    },
  });
  const salesQ = useQuery({
    queryKey: ["edge", "commercial-ecosystem", "sales"],
    enabled: canSales,
    queryFn: () => edgeApi.getSalesOverview(),
  });
  const acquisitionQ = useQuery({
    queryKey: ["edge", "commercial-ecosystem", "acquisition"],
    enabled: canAcquisition,
    queryFn: async () => {
      const res = await edgeApi.getAcquisitionOverview();
      return unwrapData<AcquisitionOverview>(res);
    },
  });
  const subsQ = useQuery({
    queryKey: ["edge", "commercial-ecosystem", "subscriptions"],
    enabled: canSubs,
    queryFn: () => edgeApi.getSubscriptionOverview(),
  });
  const billingQ = useQuery({
    queryKey: ["edge", "commercial-ecosystem", "billing"],
    enabled: canBilling,
    queryFn: () => edgeApi.getBillingOverview(),
  });
  const revenueQ = useQuery({
    queryKey: ["edge", "commercial-ecosystem", "revenue"],
    enabled: canRevenue,
    queryFn: async () => {
      const res = await edgeApi.getRevenueOverview();
      return unwrapData<RevenueOverview>(res);
    },
  });

  const catalog = parseCommercialCatalog(catalogQ.data);
  const published = parseCommercialCatalog(publishedQ.data);
  const sales = parseSalesOverview(salesQ.data);
  const subs = parseSubscriptionOverview(subsQ.data);
  const billing = parseBillingOverview(billingQ.data);

  const portfolioMetrics: CommercialMetric[] = useMemo(() => {
    const productAvail = !canProducts
      ? "forbidden"
      : productsQ.isLoading
        ? "loading"
        : productsQ.isError
          ? "unavailable"
          : "available";
    const marketAvail = !canMarkets
      ? "forbidden"
      : marketsQ.isLoading
        ? "loading"
        : marketsQ.isError
          ? "unavailable"
          : "available";
    return [
      {
        key: "products",
        label: "Catalogue des verticales",
        value: productsQ.data?.total ?? null,
        href: "/edge/catalog",
        availability: productAvail,
        hint: "Registre des verticales",
      },
      {
        key: "workspaces",
        label: "Espaces accessibles",
        value: workspaces.length,
        availability: "available",
        hint: "Un espace par verticale",
      },
      {
        key: "markets",
        label: "Marchés commerciaux",
        value: marketsQ.data?.total ?? marketsQ.data?.items?.length ?? null,
        href: "/edge/markets",
        availability: marketAvail,
      },
      {
        key: "plans-published",
        label: "Plans publiés",
        value: published ? published.plans.length : null,
        availability: !canCatalog
          ? "forbidden"
          : publishedQ.isLoading
            ? "loading"
            : publishedQ.isError || !published
              ? "unavailable"
              : "available",
        hint: "Vue PUBLISHED uniquement",
      },
    ];
  }, [
    canProducts,
    canMarkets,
    canCatalog,
    productsQ,
    marketsQ,
    publishedQ,
    published,
    workspaces.length,
  ]);

  const offerGaps = useMemo(() => {
    if (!catalog) return null;
    return {
      draftPlans: countByStatus(catalog.plans, "DRAFT"),
      draftPackages: countByStatus(catalog.packages, "DRAFT"),
      draftPriceBooks: countByStatus(catalog.priceBooks, "DRAFT"),
      totalPlans: catalog.plans.length,
      totalPackages: catalog.packages.length,
      note: catalog.note,
    };
  }, [catalog]);

  const refreshAll = () => {
    void catalogQ.refetch();
    void publishedQ.refetch();
    void productsQ.refetch();
    void marketsQ.refetch();
    void salesQ.refetch();
    void acquisitionQ.refetch();
    void subsQ.refetch();
    void billingQ.refetch();
    void revenueQ.refetch();
    setRefreshedAt(new Date());
  };

  const anyFetching =
    catalogQ.isFetching ||
    publishedQ.isFetching ||
    productsQ.isFetching ||
    marketsQ.isFetching ||
    salesQ.isFetching ||
    acquisitionQ.isFetching ||
    subsQ.isFetching ||
    billingQ.isFetching ||
    revenueQ.isFetching;

  const coreLoading = canCatalog && catalogQ.isLoading;
  const coreError = canCatalog && catalogQ.isError && !catalogQ.data;

  return (
    <div className="space-y-[var(--space-5)]">
      {/* Context banner + page title live on EdgeStudioShell — keep this toolbar only. */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge
            tone={chromeMode === "workspace" ? "primary" : "neutral"}
            label={
              chromeMode === "workspace"
                ? "Session d’espace · les métriques restent globales"
                : "Périmètre global"
            }
          />
          {refreshedAt ? (
            <span className="type-caption text-[var(--text-muted)]">
              Actualisé {refreshedAt.toLocaleTimeString()}
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={refreshAll}
            disabled={anyFetching}
            data-testid="commercial-ecosystem-refresh"
          >
            <RefreshCw className={cn("size-4", anyFetching && "animate-spin")} />
            Actualiser
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/edge/sales">Ventes</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/edge/customers">Clients</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/edge/subscriptions">Abonnements</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/edge/revenue">Revenus</Link>
          </Button>
        </div>
      </div>

      {chromeMode === "workspace" && activeVerticalId ? (
        <Card>
          <CardBody className="type-sm text-[var(--text-secondary)]">
            Espace actif détecté. Les métriques de supervision ci-dessous restent{" "}
            <strong className="text-[var(--text-primary)]">à l’échelle de l’écosystème</strong>
            . Ouvrir{" "}
            <Link href="/edge/workspace" className="text-[var(--primary)] underline">
              Vue d’ensemble de l’espace
            </Link>{" "}
            pour l’exécution commerciale propre à un produit ou une verticale (même périmètre).
          </CardBody>
        </Card>
      ) : null}

      {coreLoading ? (
        <EdgeLoadingState label="Chargement du portefeuille commercial…" />
      ) : null}
      {coreError ? (
        <EdgeErrorState
          description="Le catalogue commercial n’a pas pu être chargé."
          onRetry={() => void catalogQ.refetch()}
        />
      ) : null}

      <Section
        title="Portefeuille commercial"
        description="Identité de la verticale issue du registre des verticales ; offres issues du catalogue commercial."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {portfolioMetrics.map((m) => (
            <MetricTile key={m.key} metric={m} />
          ))}
        </div>
      </Section>

      <Section
        title="Préparation des offres et des prix"
        description="Brouillon ou publié — une offre non publiée ne doit pas être vendue."
        action={
          <Button asChild variant="ghost" size="sm">
            <Link href="/edge/commercial?section=plans">Gérer les plans</Link>
          </Button>
        }
      >
        {!canCatalog ? (
          <p className="type-sm text-[var(--text-muted)]">Aucune permission sur le catalogue commercial.</p>
        ) : !offerGaps ? (
          <p className="type-sm text-[var(--text-muted)]">
            {catalogQ.isLoading ? "Chargement…" : "Indisponible"}
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard label="Plans (tous statuts)" value={offerGaps.totalPlans} />
            <KpiCard
              label="Plans brouillons"
              value={offerGaps.draftPlans}
              hint="Non visible des clients"
            />
            <KpiCard label="Packs" value={offerGaps.totalPackages} />
            <KpiCard
              label="Grilles tarifaires brouillons"
              value={offerGaps.draftPriceBooks}
              hint={offerGaps.note}
            />
          </div>
        )}
      </Section>

      <Section
        title="Supervision de l’acquisition et des ventes"
        description="Les prospects et opportunités se gèrent dans Acquisition et Ventes."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {canAcquisition ? (
            <KpiCard
              label="Acquisition · candidatures ouvertes"
              value={
                acquisitionQ.isLoading ? (
                  "…"
                ) : acquisitionQ.isError || !acquisitionQ.data ? (
                  <span className="text-[var(--text-muted)]">Indisponible</span>
                ) : (
                  <NumberValue value={acquisitionQ.data.applicationsOpen ?? null} />
                )
              }
              hint={
                <Link href="/edge/acquisition" className="text-[var(--primary)]">
                  Ouvrir l’acquisition
                </Link>
              }
            />
          ) : null}
          {canSales ? (
            <>
              <KpiCard
                label="Comptes clients"
                value={
                  salesQ.isLoading ? (
                    "…"
                  ) : salesQ.isError || !sales ? (
                    <span className="text-[var(--text-muted)]">Indisponible</span>
                  ) : (
                    <NumberValue value={sales.accountsTotal ?? null} />
                  )
                }
                hint={
                  <Link href="/edge/customers" className="text-[var(--primary)]">
                    Ouvrir les clients
                  </Link>
                }
              />
              <KpiCard
                label="Prospects"
                value={
                  salesQ.isLoading ? (
                    "…"
                  ) : salesQ.isError || !sales ? (
                    <span className="text-[var(--text-muted)]">Indisponible</span>
                  ) : (
                    <NumberValue value={sales.leadsTotal ?? null} />
                  )
                }
                hint={
                  <Link href="/edge/sales" className="text-[var(--primary)]">
                    Ouvrir les ventes
                  </Link>
                }
              />
              <KpiCard
                label={pipelineLabel(
                  typeof sales?.currency === "string" ? sales.currency : null,
                )}
                value={
                  salesQ.isLoading ? (
                    "…"
                  ) : salesQ.isError || !sales ? (
                    <span className="text-[var(--text-muted)]">Indisponible</span>
                  ) : sales.pipelineValue == null ? (
                    <span className="text-[var(--text-muted)]">—</span>
                  ) : (
                    <NumberValue value={sales.pipelineValue} />
                  )
                }
                hint="Relève des ventes ; pas de la facturation ni des revenus"
              />
            </>
          ) : null}
          {!canAcquisition && !canSales ? (
            <p className="type-sm text-[var(--text-muted)]">
              Aucune permission sur la vue d’ensemble acquisition/ventes.
            </p>
          ) : null}
        </div>
      </Section>

      <Section
        title="Visibilité sur la passation abonnement et facturation"
        description="Les abonnements et factures se gèrent dans leurs propres espaces ; cette vue suit la conversion."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {canSubs ? (
            <>
              <KpiCard
                label="Abonnements (total)"
                value={
                  subsQ.isLoading ? (
                    "…"
                  ) : subsQ.isError || !subs ? (
                    <span className="text-[var(--text-muted)]">Indisponible</span>
                  ) : (
                    <NumberValue value={subs.total ?? null} />
                  )
                }
                hint={
                  <Link href="/edge/subscriptions" className="text-[var(--primary)]">
                    Ouvrir les abonnements
                  </Link>
                }
              />
              <KpiCard
                label="Abonnements actifs"
                value={
                  subsQ.isLoading ? (
                    "…"
                  ) : subsQ.isError || !subs ? (
                    <span className="text-[var(--text-muted)]">Indisponible</span>
                  ) : (
                    <NumberValue value={subs.active ?? null} />
                  )
                }
              />
            </>
          ) : null}
          {canBilling ? (
            <KpiCard
              label="Factures ouvertes"
              value={
                billingQ.isLoading ? (
                  "…"
                ) : billingQ.isError || !billing ? (
                  <span className="text-[var(--text-muted)]">Indisponible</span>
                ) : (
                  <NumberValue
                    value={billing.openInvoices ?? billing.invoiceCount ?? null}
                  />
                )
              }
              hint={
                <Link href="/edge/billing" className="text-[var(--primary)]">
                  Ouvrir la facturation (autorité P6)
                </Link>
              }
            />
          ) : null}
          {canRevenue ? (
            <KpiCard
              label="Vue d’ensemble des revenus"
              value={
                revenueQ.isLoading ? (
                  "…"
                ) : revenueQ.isError || !revenueQ.data ? (
                  <span className="text-[var(--text-muted)]">Indisponible</span>
                ) : String(revenueQ.data.availability).toUpperCase() ===
                  "UNAVAILABLE" ? (
                  <span className="text-[var(--text-muted)]">Indisponible</span>
                ) : (
                  String(revenueQ.data.availability)
                )
              }
              hint={
                <Link href="/edge/revenue" className="text-[var(--primary)]">
                  Ouvrir les revenus (P11) — aucun cumul inventé
                </Link>
              }
            />
          ) : null}
          {!canSubs && !canBilling && !canRevenue ? (
            <p className="type-sm text-[var(--text-muted)]">
              Aucune permission sur la vue d’ensemble abonnements/facturation/revenus.
            </p>
          ) : null}
        </div>
      </Section>

      <Section title="Destinations de gouvernance">
        <div className="flex flex-wrap gap-2">
          {[
            ["/edge/commercial?section=catalog", "Catalogue des offres"],
            ["/edge/commercial?section=plans", "Plans"],
            ["/edge/commercial?section=pricing", "Tarification"],
            ["/edge/markets", "Marchés"],
            ["/edge/acquisition", "Acquisition"],
            ["/edge/sales", "Pipeline commercial"],
            ["/edge/work", "Centre de tâches"],
            ["/edge/provisioning-requests", "Provisionnement"],
          ].map(([href, label]) => (
            <Button key={href} asChild variant="outline" size="sm">
              <Link href={href}>{label}</Link>
            </Button>
          ))}
        </div>
      </Section>

      <Card>
        <CardHeader title="Rappel des responsabilités" />
        <CardBody className="type-sm text-[var(--text-secondary)] space-y-1">
          <p>Le commercial est responsable des définitions d’offres, plans et prix, et de la gouvernance commerciale.</p>
          <p>Les ventes portent les opportunités, devis et négociations.</p>
          <p>Les abonnements portent le cycle de vie des abonnements ; la facturation porte les factures et paiements.</p>
          <p>Les revenus portent l’analytique du revenu reconnu — le pipeline n’est jamais présenté comme du revenu ici.</p>
        </CardBody>
      </Card>
    </div>
  );
}
