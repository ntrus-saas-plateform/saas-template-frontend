"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shell/page-header";
import { NumberValue } from "@/components/ui/money-value";
import { fieldControlClass } from "@/components/ui/field-control";
import { Select } from "@/components/ui/form";
import { FilterBar } from "@/components/ui/filter-bar";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import { EdgeContextModeBanner } from "@/components/edge/edge-context-mode-banner";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeForbiddenState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { DomainStatusBadge } from "@/components/edge/tenant-management/tenant-management-shared";
import { edgeApi } from "@/lib/api/edge";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";

type ProvisioningRequestRow = {
  id: string;
  requestNumber: string;
  accountId: string;
  productId: string;
  subscriptionId: string;
  operation: string;
  environmentSlot: string;
  authorizationVersion: number;
  requestStatus: string;
  receivedAt: string;
  lastTransitionAt: string;
};

function unwrap<T>(payload: unknown): T | undefined {
  if (payload == null) return undefined;
  if (typeof payload === "object" && payload !== null && "data" in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

function errMessage(err: unknown): string {
  return err instanceof Error ? err.message : "La requête a échoué";
}

export default function ProvisioningRequestsPage() {
  const { permissions, isLoading: platformLoading, activeVerticalId } =
    useEdgePlatform();
  const canRead = hasEdgePermission(
    permissions,
    "platform:provisioning_requests:read",
  );
  const [status, setStatus] = useState("");
  const [accountId, setAccountId] = useState("");
  const [productId, setProductId] = useState("");
  const [subscriptionId, setSubscriptionId] = useState("");
  const [environmentSlot, setEnvironmentSlot] = useState("");
  const [offset, setOffset] = useState(0);
  const limit = 20;

  const statsQuery = useQuery({
    queryKey: ["edge", "provisioning-requests", "stats", activeVerticalId],
    queryFn: () =>
      edgeApi.getProvisioningRequestStats({
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled: canRead,
  });

  const listQuery = useQuery({
    queryKey: [
      "edge",
      "provisioning-requests",
      { status, accountId, productId, subscriptionId, environmentSlot, offset },
      activeVerticalId,
    ],
    queryFn: () =>
      edgeApi.listProvisioningRequests({
        status: status || undefined,
        accountId: accountId || undefined,
        productId: productId || undefined,
        verticalId: activeVerticalId ?? undefined,
        subscriptionId: subscriptionId || undefined,
        environmentSlot: environmentSlot || undefined,
        limit,
        offset,
      }),
    enabled: canRead,
  });

  const stats = unwrap<{
    total: number;
    requested: number;
    accepted: number;
    rejected: number;
    cancelled: number;
    failed: number;
  }>(statsQuery.data);

  const list = useMemo(() => {
    const raw = unwrap<{ items: ProvisioningRequestRow[]; total: number }>(
      listQuery.data,
    );
    if (raw && Array.isArray(raw.items)) return raw;
    const asUnknown = listQuery.data as unknown;
    if (
      asUnknown &&
      typeof asUnknown === "object" &&
      Array.isArray((asUnknown as { items?: unknown }).items)
    ) {
      return asUnknown as { items: ProvisioningRequestRow[]; total: number };
    }
    return { items: [] as ProvisioningRequestRow[], total: 0 };
  }, [listQuery.data]);

  if (platformLoading) return <EdgeLoadingState />;
  if (!canRead) {
    return (
      <EdgeForbiddenState
        description="Les demandes de provisionnement nécessitent platform:provisioning_requests:read"
      />
    );
  }

  return (
    <div className="ds-page">
      <EdgeContextModeBanner domainLabel="Demandes de provisionnement" />
      <PageHeader
        title="Demandes de provisionnement"
        description="Demandes autorisées de création de locataire. Une demande acceptée n’est pas encore un locataire en service : suivez-la dans Exécutions de provisionnement."
        status={<DomainStatusBadge status="PENDING" label="File des autorisations" />}
      />

      <EdgePermissionGate permission="platform:provisioning_requests:read">
        {statsQuery.isLoading ? (
          <EdgeLoadingState label="Chargement des statistiques…" />
        ) : statsQuery.isError ? (
          <EdgeErrorState
            description={errMessage(statsQuery.error)}
            onRetry={() => void statsQuery.refetch()}
          />
        ) : !stats ? (
          <p className="type-sm text-[var(--text-muted)]">Indisponible</p>
        ) : (
          <div className="grid gap-[var(--space-3)] sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {(
              [
                ["Total", stats.total],
                ["Demandé", stats.requested],
                ["Acceptée", stats.accepted],
                ["Rejetée", stats.rejected],
                ["Annulée", stats.cancelled],
                ["Échec", stats.failed],
              ] as const
            ).map(([label, value]) => (
              <div
                key={label}
                className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-[var(--space-4)]"
              >
                <p className="type-overline">{label}</p>
                <p className="type-lg font-semibold text-[var(--text-primary)]">
                  <NumberValue
                    value={typeof value === "number" ? value : null}
                    empty="Indisponible"
                  />
                </p>
              </div>
            ))}
          </div>
        )}
      </EdgePermissionGate>

      <section className="space-y-[var(--space-3)]">
        <FilterBar
          search={accountId}
          onSearchChange={(v) => {
            setOffset(0);
            setAccountId(v.trim());
          }}
          searchPlaceholder="ID du compte…"
          chips={[
            ...(status
              ? [
                  {
                    id: "status",
                    label: `Statut : ${status}`,
                    onRemove: () => {
                      setOffset(0);
                      setStatus("");
                    },
                  },
                ]
              : []),
            ...(productId
              ? [
                  {
                    id: "product",
                    label: `Verticale : ${productId}`,
                    onRemove: () => {
                      setOffset(0);
                      setProductId("");
                    },
                  },
                ]
              : []),
            ...(subscriptionId
              ? [
                  {
                    id: "subscription",
                    label: `Abonnement : ${subscriptionId}`,
                    onRemove: () => {
                      setOffset(0);
                      setSubscriptionId("");
                    },
                  },
                ]
              : []),
            ...(environmentSlot
              ? [
                  {
                    id: "slot",
                    label: `Emplacement : ${environmentSlot}`,
                    onRemove: () => {
                      setOffset(0);
                      setEnvironmentSlot("");
                    },
                  },
                ]
              : []),
          ]}
          onClearAll={
            status || accountId || productId || subscriptionId || environmentSlot
              ? () => {
                  setOffset(0);
                  setStatus("");
                  setAccountId("");
                  setProductId("");
                  setSubscriptionId("");
                  setEnvironmentSlot("");
                }
              : undefined
          }
          actions={
            <>
              <Select
                className={fieldControlClass}
                value={status}
                onChange={(e) => {
                  setOffset(0);
                  setStatus(e.target.value);
                }}
                aria-label="Filtrer par statut"
              >
                <option value="">Tous les statuts</option>
                <option value="REQUESTED">REQUESTED</option>
                <option value="ACCEPTED">ACCEPTED</option>
                <option value="REJECTED">REJECTED</option>
                <option value="CANCELLED">CANCELLED</option>
                <option value="FAILED">FAILED</option>
              </Select>
              <input
                className={fieldControlClass}
                placeholder="ID de la verticale"
                value={productId}
                onChange={(e) => {
                  setOffset(0);
                  setProductId(e.target.value.trim());
                }}
              />
              <input
                className={fieldControlClass}
                placeholder="ID de l’abonnement"
                value={subscriptionId}
                onChange={(e) => {
                  setOffset(0);
                  setSubscriptionId(e.target.value.trim());
                }}
              />
              <Select
                className={fieldControlClass}
                value={environmentSlot}
                onChange={(e) => {
                  setOffset(0);
                  setEnvironmentSlot(e.target.value);
                }}
                aria-label="Emplacement d’environnement"
              >
                <option value="">Tous les emplacements</option>
                <option value="PROD">PROD</option>
                <option value="STAGING">STAGING</option>
                <option value="DR">DR</option>
                <option value="TEMP_TEST">TEMP_TEST</option>
              </Select>
            </>
          }
        />

        {listQuery.isLoading ? (
          <EdgeLoadingState label="Chargement des demandes…" />
        ) : listQuery.isError ? (
          <EdgeErrorState
            description={errMessage(listQuery.error)}
            onRetry={() => void listQuery.refetch()}
          />
        ) : list.items.length === 0 ? (
          <EdgeEmptyState
            title="Aucune demande de provisionnement"
            description="Une demande apparaît ici dès que son abonnement est autorisé."
          />
        ) : (
          <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--border)]">
            <table className="min-w-full text-left type-sm">
              <thead className="bg-[var(--surface-muted)] text-[var(--text-muted)]">
                <tr>
                  <th className="px-3 py-2 font-medium">Demande</th>
                  <th className="px-3 py-2 font-medium">Compte</th>
                  <th className="px-3 py-2 font-medium">Verticale</th>
                  <th className="px-3 py-2 font-medium">Abonnement</th>
                  <th className="px-3 py-2 font-medium">Opération</th>
                  <th className="px-3 py-2 font-medium">Emplacement</th>
                  <th className="px-3 py-2 font-medium">Vers. d’autor.</th>
                  <th className="px-3 py-2 font-medium">Statut</th>
                  <th className="px-3 py-2 font-medium">Reçue</th>
                </tr>
              </thead>
              <tbody>
                {list.items.map((row) => (
                  <tr
                    key={row.id}
                    className="border-t border-[var(--border)] hover:bg-[var(--surface-muted)]"
                  >
                    <td className="px-3 py-2">
                      <Link
                        href={`/edge/provisioning-requests/${row.id}`}
                        className="font-medium text-[var(--primary)] underline-offset-2 hover:underline"
                      >
                        {row.requestNumber || row.id.slice(0, 8)}
                      </Link>
                    </td>
                    <td className="px-3 py-2 font-mono type-xs">
                      {row.accountId?.slice(0, 8)}…
                    </td>
                    <td className="px-3 py-2 font-mono type-xs">
                      {row.productId?.slice(0, 8)}…
                    </td>
                    <td className="px-3 py-2 font-mono type-xs">
                      {row.subscriptionId?.slice(0, 8)}…
                    </td>
                    <td className="px-3 py-2">{row.operation}</td>
                    <td className="px-3 py-2">{row.environmentSlot}</td>
                    <td className="px-3 py-2">{row.authorizationVersion}</td>
                    <td className="px-3 py-2">
                      <DomainStatusBadge status={row.requestStatus} />
                    </td>
                    <td className="px-3 py-2 type-xs text-[var(--text-secondary)]">
                      {row.receivedAt
                        ? new Date(row.receivedAt).toLocaleString()
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center gap-[var(--space-2)]">
          <Button
            type="button"
            variant="outline"
            disabled={offset <= 0}
            onClick={() => setOffset(Math.max(0, offset - limit))}
          >
            Précédent
          </Button>
          <span className="type-xs text-[var(--text-muted)]">
            {offset + 1}–{Math.min(offset + limit, list.total)} sur {list.total}
          </span>
          <Button
            type="button"
            variant="outline"
            disabled={offset + limit >= list.total}
            onClick={() => setOffset(offset + limit)}
          >
            Suivant
          </Button>
        </div>
      </section>
    </div>
  );
}
