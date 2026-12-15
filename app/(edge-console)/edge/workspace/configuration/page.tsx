"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { edgeApi } from "@/lib/api/edge";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { PageHeader } from "@/components/shell/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { KeyValueList } from "@/components/ui/key-value";
import { DomainStatusBadge } from "@/components/edge/tenant-management/tenant-management-shared";
import { StatusBadge } from "@/components/ui/status-badge";
import { useEdgePlatform } from "@/providers/edge-platform-provider";

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function pickString(
  record: Record<string, unknown> | null,
  keys: string[],
): string | null {
  if (!record) return null;
  for (const key of keys) {
    const v = record[key];
    if (typeof v === "string" && v.trim()) return v;
  }
  return null;
}

export default function EdgeWorkspaceConfigurationPage() {
  const { activeVerticalId, activeWorkspace } = useEdgePlatform();
  const verticalId =
    activeVerticalId ??
    activeWorkspace?.vertical?.id ??
    activeWorkspace?.session?.verticalId ??
    null;
  const workspaceLabel =
    activeWorkspace?.vertical?.displayName ??
    activeWorkspace?.vertical?.name ??
    activeWorkspace?.vertical?.code ??
    null;

  const query = useQuery({
    queryKey: ["edge", "workspace", "configuration", verticalId],
    enabled: Boolean(verticalId),
    queryFn: async () => {
      const { data } = await edgeApi.getWorkspaceConfiguration(verticalId!);
      return data;
    },
  });

  const record = useMemo(() => asRecord(query.data), [query.data]);
  const status =
    pickString(record, ["status", "lifecycleStatus", "state"]) ?? null;
  const version =
    pickString(record, ["version", "configVersion", "revision"]) ?? null;
  const updatedAt =
    pickString(record, ["updatedAt", "activatedAt", "modifiedAt"]) ?? null;

  if (!verticalId) {
    return (
      <EdgeEmptyState
        title="Sélectionnez un espace de travail"
        description="Entrez dans un espace de travail avant de modifier la configuration."
      />
    );
  }

  return (
    <div className="ds-page">
      <PageHeader
        title="Configuration de l’espace"
        description="Configuration brouillon et activée de la verticale active."
        status={
          status ? (
            <DomainStatusBadge status={status} />
          ) : workspaceLabel ? (
            <StatusBadge tone="primary" label={workspaceLabel} />
          ) : undefined
        }
      />

      {query.isLoading ? <EdgeLoadingState label="Chargement de la configuration…" /> : null}
      {query.isError ? (
        <EdgeErrorState
          description={
            query.error instanceof Error
              ? query.error.message
              : "Impossible de charger la configuration"
          }
          onRetry={() => void query.refetch()}
        />
      ) : null}

      {query.isSuccess ? (
        <>
          <Card>
            <CardHeader title="Résumé" />
            <CardBody>
              <KeyValueList
                columns={2}
                items={[
                  {
                    label: "Espace de travail",
                    value: workspaceLabel ?? verticalId,
                  },
                  {
                    label: "Statut",
                    value: status ?? "—",
                  },
                  {
                    label: "Version",
                    value: version ?? "—",
                  },
                  {
                    label: "Mis à jour",
                    value: updatedAt
                      ? new Date(updatedAt).toLocaleString()
                      : "—",
                  },
                ]}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Configuration brute (API)" />
            <CardBody>
              <pre className="overflow-auto rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-[var(--space-4)] type-mono text-[var(--text-secondary)]">
                {JSON.stringify(query.data, null, 2)}
              </pre>
            </CardBody>
          </Card>
        </>
      ) : null}
    </div>
  );
}
