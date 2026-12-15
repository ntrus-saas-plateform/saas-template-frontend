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
import { DataTable } from "@/components/ui/data-table";
import { DomainStatusBadge } from "@/components/edge/tenant-management/tenant-management-shared";
import { StatusBadge } from "@/components/ui/status-badge";
import { useEdgePlatform } from "@/providers/edge-platform-provider";

type MembershipRow = {
  id: string;
  label: string;
  role: string;
  status: string | null;
  email: string | null;
};

function toRows(data: unknown[]): MembershipRow[] {
  return data.map((row, index) => {
    const item = (row ?? {}) as Record<string, unknown>;
    const id =
      typeof item.id === "string"
        ? item.id
        : typeof item.administratorId === "string"
          ? item.administratorId
          : `membership-${index}`;
    const email =
      typeof item.email === "string"
        ? item.email
        : typeof item.administratorEmail === "string"
          ? item.administratorEmail
          : null;
    const name =
      typeof item.displayName === "string"
        ? item.displayName
        : typeof item.name === "string"
          ? item.name
          : null;
    const role =
      typeof item.role === "string"
        ? item.role
        : typeof item.roleCode === "string"
          ? item.roleCode
          : "—";
    const status = typeof item.status === "string" ? item.status : null;
    return {
      id,
      label: name ?? email ?? id,
      role,
      status,
      email,
    };
  });
}

export default function EdgeWorkspaceAdministrationPage() {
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
    queryKey: ["edge", "workspace", "memberships", verticalId],
    enabled: Boolean(verticalId),
    queryFn: async () => {
      const { data } = await edgeApi.listVerticalMemberships(verticalId!);
      return Array.isArray(data) ? data : [];
    },
  });

  const rows = useMemo(
    () => (query.data ? toRows(query.data) : []),
    [query.data],
  );

  if (!verticalId) {
    return (
      <EdgeEmptyState
        title="Sélectionnez un espace de travail"
        description="Entrez dans un espace de travail pour gérer les appartenances."
      />
    );
  }

  return (
    <div className="ds-page">
      <PageHeader
        title="Administration de l’espace"
        description="Appartenances et opérateurs de la verticale active."
        status={
          workspaceLabel ? (
            <StatusBadge tone="primary" label={workspaceLabel} />
          ) : undefined
        }
      />

      {query.isError ? (
        <EdgeErrorState
          description={
            query.error instanceof Error
              ? query.error.message
              : "Impossible de charger les appartenances"
          }
          onRetry={() => void query.refetch()}
        />
      ) : null}

      {query.isLoading ? (
        <EdgeLoadingState label="Chargement des appartenances…" />
      ) : (
        <DataTable
          density="compact"
          rows={rows}
          rowKey={(r) => r.id}
          emptyTitle="Aucune appartenance"
          emptyDescription="Invitez des administrateurs dans cette verticale depuis l’API Edge."
          columns={[
            {
              id: "member",
              header: "Membre",
              cell: (r) => (
                <div className="min-w-0">
                  <p className="truncate font-medium text-[var(--text-primary)]">
                    {r.label}
                  </p>
                  {r.email && r.email !== r.label ? (
                    <p className="truncate type-xs text-[var(--text-muted)]">
                      {r.email}
                    </p>
                  ) : null}
                </div>
              ),
            },
            {
              id: "role",
              header: "Rôle",
              cell: (r) => r.role,
            },
            {
              id: "status",
              header: "Statut",
              cell: (r) =>
                r.status ? (
                  <DomainStatusBadge status={r.status} />
                ) : (
                  <span className="text-[var(--text-muted)]">—</span>
                ),
            },
            {
              id: "id",
              header: "ID",
              cell: (r) => (
                <span className="type-mono text-[var(--text-muted)]">
                  {r.id}
                </span>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
