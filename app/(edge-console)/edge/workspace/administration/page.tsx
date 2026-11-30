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
        title="Select a workspace"
        description="Switch into a workspace to manage memberships."
      />
    );
  }

  return (
    <div className="ds-page">
      <PageHeader
        title="Workspace administration"
        description="Memberships and operators for the active vertical."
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
              : "Failed to load memberships"
          }
          onRetry={() => void query.refetch()}
        />
      ) : null}

      {query.isLoading ? (
        <EdgeLoadingState label="Loading memberships…" />
      ) : (
        <DataTable
          density="compact"
          rows={rows}
          rowKey={(r) => r.id}
          emptyTitle="No memberships"
          emptyDescription="Invite administrators to this vertical from the Edge API."
          columns={[
            {
              id: "member",
              header: "Member",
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
              header: "Role",
              cell: (r) => r.role,
            },
            {
              id: "status",
              header: "Status",
              cell: (r) =>
                r.status ? (
                  <DomainStatusBadge status={r.status} />
                ) : (
                  <span className="text-[var(--text-muted)]">—</span>
                ),
            },
            {
              id: "id",
              header: "Id",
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
