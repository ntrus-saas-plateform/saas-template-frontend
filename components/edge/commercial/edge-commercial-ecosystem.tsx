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
        label: "Catalog products",
        value: productsQ.data?.total ?? null,
        href: "/edge/catalog",
        availability: productAvail,
        hint: "Product = vertical (commercial vs technical name)",
      },
      {
        key: "workspaces",
        label: "Accessible workspaces",
        value: workspaces.length,
        availability: "available",
        hint: "One workspace per product / vertical",
      },
      {
        key: "markets",
        label: "Commercial markets",
        value: marketsQ.data?.total ?? marketsQ.data?.items?.length ?? null,
        href: "/edge/markets",
        availability: marketAvail,
      },
      {
        key: "plans-published",
        label: "Published plans",
        value: published ? published.plans.length : null,
        availability: !canCatalog
          ? "forbidden"
          : publishedQ.isLoading
            ? "loading"
            : publishedQ.isError || !published
              ? "unavailable"
              : "available",
        hint: "PUBLISHED view only",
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
                ? "Workspace session · metrics remain global"
                : "Global scope"
            }
          />
          {refreshedAt ? (
            <span className="type-caption text-[var(--text-muted)]">
              Refreshed {refreshedAt.toLocaleTimeString()}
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
            Refresh
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/edge/sales">Sales</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/edge/customers">Customers</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/edge/subscriptions">Subscriptions</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/edge/revenue">Revenue</Link>
          </Button>
        </div>
      </div>

      {chromeMode === "workspace" && activeVerticalId ? (
        <Card>
          <CardBody className="type-sm text-[var(--text-secondary)]">
            Active workspace detected. Supervision metrics below stay{" "}
            <strong className="text-[var(--text-primary)]">ecosystem-wide</strong>
            . Open{" "}
            <Link href="/edge/workspace" className="text-[var(--primary)] underline">
              Workspace overview
            </Link>{" "}
            for product/vertical-scoped commercial execution (same scope).
          </CardBody>
        </Card>
      ) : null}

      {coreLoading ? (
        <EdgeLoadingState label="Loading commercial portfolio…" />
      ) : null}
      {coreError ? (
        <EdgeErrorState
          description="Could not load commercial catalog projection."
          onRetry={() => void catalogQ.refetch()}
        />
      ) : null}

      <Section
        title="Commercial portfolio"
        description="Product identity from Product & Market; offers from Commercial catalog projection."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {portfolioMetrics.map((m) => (
            <MetricTile key={m.key} metric={m} />
          ))}
        </div>
      </Section>

      <Section
        title="Offers & pricing readiness"
        description="Draft vs published — unpublished offers must not be sold."
        action={
          <Button asChild variant="ghost" size="sm">
            <Link href="/edge/commercial?section=plans">Manage plans</Link>
          </Button>
        }
      >
        {!canCatalog ? (
          <p className="type-sm text-[var(--text-muted)]">No commercial catalog permission.</p>
        ) : !offerGaps ? (
          <p className="type-sm text-[var(--text-muted)]">
            {catalogQ.isLoading ? "Loading…" : "Unavailable"}
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard label="Plans (all statuses)" value={offerGaps.totalPlans} />
            <KpiCard
              label="Draft plans"
              value={offerGaps.draftPlans}
              hint="Not customer-facing"
            />
            <KpiCard label="Packages" value={offerGaps.totalPackages} />
            <KpiCard
              label="Draft price books"
              value={offerGaps.draftPriceBooks}
              hint={offerGaps.note}
            />
          </div>
        )}
      </Section>

      <Section
        title="Acquisition & sales supervision"
        description="Owned by Acquisition and Sales domains — Commercial does not store a second lead/opportunity ledger."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {canAcquisition ? (
            <KpiCard
              label="Acquisition · open applications"
              value={
                acquisitionQ.isLoading ? (
                  "…"
                ) : acquisitionQ.isError || !acquisitionQ.data ? (
                  <span className="text-[var(--text-muted)]">Unavailable</span>
                ) : (
                  <NumberValue value={acquisitionQ.data.applicationsOpen ?? null} />
                )
              }
              hint={
                <Link href="/edge/acquisition" className="text-[var(--primary)]">
                  Open acquisition
                </Link>
              }
            />
          ) : null}
          {canSales ? (
            <>
              <KpiCard
                label="Customer accounts"
                value={
                  salesQ.isLoading ? (
                    "…"
                  ) : salesQ.isError || !sales ? (
                    <span className="text-[var(--text-muted)]">Unavailable</span>
                  ) : (
                    <NumberValue value={sales.accountsTotal ?? null} />
                  )
                }
                hint={
                  <Link href="/edge/customers" className="text-[var(--primary)]">
                    Open customers
                  </Link>
                }
              />
              <KpiCard
                label="Leads"
                value={
                  salesQ.isLoading ? (
                    "…"
                  ) : salesQ.isError || !sales ? (
                    <span className="text-[var(--text-muted)]">Unavailable</span>
                  ) : (
                    <NumberValue value={sales.leadsTotal ?? null} />
                  )
                }
                hint={
                  <Link href="/edge/sales" className="text-[var(--primary)]">
                    Open sales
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
                    <span className="text-[var(--text-muted)]">Unavailable</span>
                  ) : sales.pipelineValue == null ? (
                    <span className="text-[var(--text-muted)]">—</span>
                  ) : (
                    <NumberValue value={sales.pipelineValue} />
                  )
                }
                hint="Sales-owned; not Billing or Revenue"
              />
            </>
          ) : null}
          {!canAcquisition && !canSales ? (
            <p className="type-sm text-[var(--text-muted)]">
              No acquisition/sales overview permissions.
            </p>
          ) : null}
        </div>
      </Section>

      <Section
        title="Subscription & billing handoff visibility"
        description="Subscriptions and Billing remain systems of record. Commercial only supervises conversion signals."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {canSubs ? (
            <>
              <KpiCard
                label="Subscriptions (total)"
                value={
                  subsQ.isLoading ? (
                    "…"
                  ) : subsQ.isError || !subs ? (
                    <span className="text-[var(--text-muted)]">Unavailable</span>
                  ) : (
                    <NumberValue value={subs.total ?? null} />
                  )
                }
                hint={
                  <Link href="/edge/subscriptions" className="text-[var(--primary)]">
                    Open subscriptions
                  </Link>
                }
              />
              <KpiCard
                label="Active subscriptions"
                value={
                  subsQ.isLoading ? (
                    "…"
                  ) : subsQ.isError || !subs ? (
                    <span className="text-[var(--text-muted)]">Unavailable</span>
                  ) : (
                    <NumberValue value={subs.active ?? null} />
                  )
                }
              />
            </>
          ) : null}
          {canBilling ? (
            <KpiCard
              label="Open invoices"
              value={
                billingQ.isLoading ? (
                  "…"
                ) : billingQ.isError || !billing ? (
                  <span className="text-[var(--text-muted)]">Unavailable</span>
                ) : (
                  <NumberValue
                    value={billing.openInvoices ?? billing.invoiceCount ?? null}
                  />
                )
              }
              hint={
                <Link href="/edge/billing" className="text-[var(--primary)]">
                  Open billing (P6 authority)
                </Link>
              }
            />
          ) : null}
          {canRevenue ? (
            <KpiCard
              label="Revenue overview"
              value={
                revenueQ.isLoading ? (
                  "…"
                ) : revenueQ.isError || !revenueQ.data ? (
                  <span className="text-[var(--text-muted)]">Unavailable</span>
                ) : String(revenueQ.data.availability).toUpperCase() ===
                  "UNAVAILABLE" ? (
                  <span className="text-[var(--text-muted)]">Unavailable</span>
                ) : (
                  String(revenueQ.data.availability)
                )
              }
              hint={
                <Link href="/edge/revenue" className="text-[var(--primary)]">
                  Open revenue (P11) — no invented rollups
                </Link>
              }
            />
          ) : null}
          {!canSubs && !canBilling && !canRevenue ? (
            <p className="type-sm text-[var(--text-muted)]">
              No subscription/billing/revenue overview permissions.
            </p>
          ) : null}
        </div>
      </Section>

      <Section title="Governance destinations">
        <div className="flex flex-wrap gap-2">
          {[
            ["/edge/commercial?section=catalog", "Offer catalog"],
            ["/edge/commercial?section=plans", "Plans"],
            ["/edge/commercial?section=pricing", "Pricing"],
            ["/edge/markets", "Markets"],
            ["/edge/acquisition", "Acquisition"],
            ["/edge/sales", "Sales pipeline"],
            ["/edge/work", "Work Hub"],
            ["/edge/provisioning-requests", "Provisioning"],
          ].map(([href, label]) => (
            <Button key={href} asChild variant="outline" size="sm">
              <Link href={href}>{label}</Link>
            </Button>
          ))}
        </div>
      </Section>

      <Card>
        <CardHeader title="Boundary reminder" />
        <CardBody className="type-sm text-[var(--text-secondary)] space-y-1">
          <p>Commercial owns offer/plan/pricing definitions and commercial governance.</p>
          <p>Sales owns opportunities, quotes and negotiations.</p>
          <p>Subscriptions owns subscription lifecycle; Billing owns invoices/payments.</p>
          <p>Revenue owns recognized revenue analytics — pipeline is never labeled revenue here.</p>
        </CardBody>
      </Card>
    </div>
  );
}
