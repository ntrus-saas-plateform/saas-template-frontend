"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shell/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeForbiddenState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import { EdgeContextModeBanner } from "@/components/edge/edge-context-mode-banner";
import { G11ProductBadge } from "@/components/edge/g11-product-badge";
import { edgeApi } from "@/lib/api/edge";
import { badgeToneFromStatus } from "@/lib/design-system/status";
import { PRODUCT_LIFECYCLE_STATUSES } from "@/lib/edge/product-lifecycle";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { isCommerciallyPresentable } from "@/lib/edge/public-acquisition";
import { fieldControlClass } from "@/components/ui/field-control";
import { Select } from "@/components/ui/form";
import { FilterBar } from "@/components/ui/filter-bar";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type { EdgeProductLifecycleStatus } from "@/types/edge";

const STATUS_OPTIONS: Array<EdgeProductLifecycleStatus | ""> = [
  "",
  ...PRODUCT_LIFECYCLE_STATUSES,
];

function statusTone(
  status?: string,
): "default" | "success" | "warning" | "danger" | "info" {
  if (status === "PUBLISHED") return "success";
  if (status === "READY_FOR_PUBLICATION" || status === "TECHNICAL_VALIDATION") {
    return "info";
  }
  if (status === "DEPRECATED" || status === "RETIRED") return "warning";
  if (status === "ARCHIVED") return "danger";
  return badgeToneFromStatus(status);
}

export default function EdgeCatalogPage() {
  const router = useRouter();
  const { permissions, activeVerticalId } = useEdgePlatform();
  const permissionKnown = permissions.length > 0;
  const allowed =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:products:read");
  const canCreate = hasEdgePermission(permissions, "platform:products:create");
  const [status, setStatus] = useState<EdgeProductLifecycleStatus | "">("");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [allVerticals, setAllVerticals] = useState(false);

  const query = useQuery({
    queryKey: ["edge", "products", status || "all", allVerticals ? "all" : (activeVerticalId ?? "none")],
    enabled: allowed,
    queryFn: async () => {
      const { data } = await edgeApi.listProducts({
        status: status || undefined,
        verticalId: allVerticals ? undefined : (activeVerticalId ?? undefined),
        limit: 100,
      });
      return data ?? [];
    },
  });

  const rows = useMemo(() => {
    const data = query.data ?? [];
    if (!availableOnly) return data;
    return data.filter((p) => isCommerciallyPresentable(p.commercialAvailability));
  }, [availableOnly, query.data]);

  if (!allowed) {
    return (
      <EdgeForbiddenState description="Vous n’avez pas la permission de consulter le catalogue des verticales." />
    );
  }

  return (
    <div className="ds-page">
      <EdgeContextModeBanner domainLabel="Catalogue des verticales" />
      <PageHeader
        title="Catalogue des verticales"
        description="Pilotez et révisez les verticales. Chaque verticale est le périmètre d’identité métier ; son cycle de vie, sa configuration technique, ses marchés, sa préparation et ses backends se gèrent ici."
        status={<StatusBadge tone="neutral" label="Catalogue global" />}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/edge/verticals">Espace verticales</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/edge/markets">Marchés</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/edge/readiness">Préparation</Link>
            </Button>
            <EdgePermissionGate permission="platform:products:create">
              <Button asChild>
                <Link href="/edge/verticals?create=1">Nouvelle verticale</Link>
              </Button>
            </EdgePermissionGate>
          </>
        }
      />

      <FilterBar
        chips={[
          ...(status
            ? [
                {
                  id: "status",
                  label: `Statut : ${status}`,
                  onRemove: () => setStatus(""),
                },
              ]
            : []),
          ...(availableOnly
            ? [
                {
                  id: "available",
                  label: "Disponibles uniquement",
                  onRemove: () => setAvailableOnly(false),
                },
              ]
            : []),
          ...(activeVerticalId && allVerticals
            ? [
                {
                  id: "all-verticals",
                  label: "Toutes les verticales",
                  onRemove: () => setAllVerticals(false),
                },
              ]
            : []),
        ]}
        onClearAll={
          status || availableOnly || (activeVerticalId && allVerticals)
            ? () => {
                setStatus("");
                setAvailableOnly(false);
                setAllVerticals(false);
              }
            : undefined
        }
        actions={
          <>
            <Select
              className={`${fieldControlClass} min-w-[14rem]`}
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as EdgeProductLifecycleStatus | "")
              }
              aria-label="Filtrer par statut de verticale"
            >
              <option value="">Tous les statuts</option>
              {STATUS_OPTIONS.filter(Boolean).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
            <label className="flex cursor-pointer items-center gap-2 type-sm text-[var(--text-secondary)]">
              <input
                type="checkbox"
                className="size-4 accent-[var(--primary)]"
                checked={availableOnly}
                onChange={(e) => setAvailableOnly(e.target.checked)}
              />
              Disponibles uniquement
            </label>
            {activeVerticalId ? (
              <label className="flex cursor-pointer items-center gap-2 type-sm text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  className="size-4 accent-[var(--primary)]"
                  checked={allVerticals}
                  onChange={(e) => setAllVerticals(e.target.checked)}
                />
                Toutes les verticales
              </label>
            ) : null}
          </>
        }
      />

      {query.isLoading ? <EdgeLoadingState /> : null}
      {query.isError ? (
        <EdgeErrorState
          description={
            query.error instanceof Error
              ? query.error.message
              : "Impossible de charger les verticales"
          }
          onRetry={() => void query.refetch()}
        />
      ) : null}
      {query.isSuccess && !rows.length ? (
        <EdgeEmptyState
          title="Aucune verticale"
          description="Créez une verticale ou ajustez le filtre de statut."
          actionLabel={canCreate ? "Nouvelle verticale" : undefined}
          onAction={
            canCreate ? () => router.push("/edge/verticals?create=1") : undefined
          }
        />
      ) : null}
      {query.isSuccess && rows.length ? (
        <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)]">
          <table className="w-full min-w-[40rem] text-left type-sm">
            <thead className="border-b border-[var(--border)] bg-[var(--surface-muted)] type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
              <tr>
                <th className="px-[var(--space-4)] py-[var(--space-3)] font-medium">
                  Nom
                </th>
                <th className="px-[var(--space-4)] py-[var(--space-3)] font-medium">
                  Code
                </th>
                <th className="px-[var(--space-4)] py-[var(--space-3)] font-medium">
                  Statut
                </th>
                <th className="px-[var(--space-4)] py-[var(--space-3)] font-medium">
                  G11
                </th>
                <th className="px-[var(--space-4)] py-[var(--space-3)] font-medium">
                  Verticale
                </th>
                <th className="px-[var(--space-4)] py-[var(--space-3)] font-medium">
                  {" "}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {rows.map((vertical) => (
                <tr key={vertical.id} className="hover:bg-[var(--surface-muted)]">
                  <td className="px-[var(--space-4)] py-[var(--space-3)] font-medium text-[var(--text-primary)]">
                    {vertical.name}
                  </td>
                  <td className="px-[var(--space-4)] py-[var(--space-3)] text-[var(--text-secondary)]">
                    {vertical.code}
                  </td>
                  <td className="px-[var(--space-4)] py-[var(--space-3)]">
                    <Badge tone={statusTone(vertical.lifecycleStatus)}>
                      {vertical.lifecycleStatus}
                    </Badge>
                  </td>
                  <td className="px-[var(--space-4)] py-[var(--space-3)]">
                    <G11ProductBadge product={vertical} compact />
                  </td>
                  <td className="px-[var(--space-4)] py-[var(--space-3)] type-xs text-[var(--text-muted)]">
                    {vertical.verticalId}
                  </td>
                  <td className="px-[var(--space-4)] py-[var(--space-3)] text-right">
                    <Link
                      href={`/edge/verticals/${vertical.id}`}
                      className="type-xs font-semibold text-[var(--primary)]"
                    >
                      Ouvrir
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
