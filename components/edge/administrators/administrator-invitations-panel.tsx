"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DataTable, type DataTableColumn } from "@/components/data/data-table";
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type { EdgeAdministratorInvitation } from "@/types/edge";

const PAGE_SIZE = 20;

function messageFor(error: unknown): string {
  if (error instanceof EdgeApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Request failed";
}

function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

export function AdministratorInvitationsPanel() {
  const { permissions } = useEdgePlatform();
  const canManage = hasEdgePermission(permissions, "platform:administrators:invite");
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [revokeTarget, setRevokeTarget] =
    useState<EdgeAdministratorInvitation | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const invitationsQuery = useQuery({
    queryKey: ["edge", "administrator-invitations", page, status],
    queryFn: async () => {
      const { data, pagination } = await edgeApi.listAdministratorInvitations({
        page,
        limit: PAGE_SIZE,
        status: status || undefined,
      });
      return { items: data, total: pagination?.total ?? data.length };
    },
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["edge", "administrator-invitations"],
    });
    await queryClient.invalidateQueries({ queryKey: ["edge", "administrators"] });
  };

  const resendMutation = useMutation({
    mutationFn: (id: string) => edgeApi.resendAdministratorInvitation(id),
    onSuccess: async () => {
      setErrorMessage(null);
      setSuccessMessage("Invitation resent. The previous invitation link is no longer valid.");
      await refresh();
    },
    onError: (error) => {
      setSuccessMessage(null);
      setErrorMessage(messageFor(error));
    },
  });

  const revokeMutation = useMutation({
    mutationFn: (id: string) => edgeApi.revokeAdministratorInvitation(id),
    onSuccess: async () => {
      setErrorMessage(null);
      setSuccessMessage("Invitation revoked.");
      setRevokeTarget(null);
      await refresh();
    },
    onError: (error) => {
      setSuccessMessage(null);
      setErrorMessage(messageFor(error));
    },
  });

  const columns = useMemo<DataTableColumn<EdgeAdministratorInvitation>[]>(
    () => [
      {
        id: "email",
        header: "Invitee",
        cell: (invitation) => (
          <span className="block min-w-44">
            <span className="block font-medium">{invitation.email}</span>
            <span className="type-xs text-[var(--text-muted)]">
              Invited {formatDate(invitation.createdAt)}
            </span>
          </span>
        ),
      },
      {
        id: "status",
        header: "Status",
        cell: (invitation) => <Badge>{invitation.status}</Badge>,
      },
      {
        id: "access",
        header: "Initial access",
        cell: (invitation) => (
          <span className="block min-w-36">
            <span className="block">
              {invitation.roleCodes.length
                ? invitation.roleCodes.join(", ")
                : "No roles"}
            </span>
            <span className="type-xs text-[var(--text-muted)]">
              {invitation.verticalIds.length} vertical
              {invitation.verticalIds.length === 1 ? "" : "s"}
            </span>
          </span>
        ),
      },
      {
        id: "delivery",
        header: "Delivery",
        cell: (invitation) => (
          <span className="block">
            {invitation.deliveryStatus ?? "—"}
            {invitation.workflowState ? (
              <span className="block type-xs text-[var(--text-muted)]">
                {invitation.workflowState}
              </span>
            ) : null}
          </span>
        ),
      },
      {
        id: "expires",
        header: "Expires",
        cell: (invitation) => formatDate(invitation.expiresAt),
      },
      {
        id: "actions",
        header: "Actions",
        actions: true,
        hideable: false,
        cell: (invitation) =>
          canManage && invitation.canResend ? (
            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={resendMutation.isPending || revokeMutation.isPending}
                onClick={() => {
                  setErrorMessage(null);
                  setSuccessMessage(null);
                  resendMutation.mutate(invitation.id);
                }}
              >
                Resend
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={resendMutation.isPending || revokeMutation.isPending}
                onClick={() => {
                  setErrorMessage(null);
                  setSuccessMessage(null);
                  setRevokeTarget(invitation);
                }}
              >
                Revoke
              </Button>
            </div>
          ) : (
            <span className="type-xs text-[var(--text-muted)]">—</span>
          ),
      },
    ],
    [canManage, resendMutation, revokeMutation],
  );

  return (
    <section className="space-y-[var(--space-3)]">
      {successMessage ? (
        <p role="status" className="type-sm text-[var(--success)]">
          {successMessage}
        </p>
      ) : null}
      {errorMessage ? (
        <p role="alert" className="type-sm text-[var(--danger)]">
          {errorMessage}
        </p>
      ) : null}
      <label className="flex max-w-xs flex-col gap-1">
        <span className="type-xs text-[var(--text-muted)]">Invitation status</span>
        <Select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
        >
          <option value="">All invitations</option>
          <option value="PENDING">Pending</option>
          <option value="ACCEPTED">Accepted</option>
          <option value="EXPIRED">Expired</option>
          <option value="REVOKED">Revoked</option>
          <option value="CANCELLED">Cancelled</option>
        </Select>
      </label>

      {invitationsQuery.isPending ? <EdgeLoadingState /> : null}
      {invitationsQuery.isError ? (
        <EdgeErrorState
          description={messageFor(invitationsQuery.error)}
          onRetry={() => void invitationsQuery.refetch()}
        />
      ) : null}
      {invitationsQuery.isSuccess && invitationsQuery.data.items.length === 0 ? (
        <EdgeEmptyState
          title="No invitations"
          description="Invitations matching this status will appear here."
        />
      ) : null}
      {invitationsQuery.isSuccess && invitationsQuery.data.items.length > 0 ? (
        <DataTable<EdgeAdministratorInvitation>
          columns={columns}
          rows={invitationsQuery.data.items}
          directoryTitle="Administrator invitations"
          directoryDescription="Track onboarding delivery, initial access, expiry, and invitation actions."
          pagination={{
            page,
            pageSize: PAGE_SIZE,
            total: invitationsQuery.data.total,
            pageSizeOptions: [PAGE_SIZE],
            onPageChange: setPage,
            onPageSizeChange: () => setPage(1),
          }}
          onRefresh={() => void invitationsQuery.refetch()}
          refreshing={invitationsQuery.isFetching}
          resourceKey="edge-administrator-invitations"
          fill={false}
        />
      ) : null}

      <EdgeFormModal
        open={revokeTarget !== null}
        onOpenChange={(open) => {
          if (!revokeMutation.isPending && !open) setRevokeTarget(null);
        }}
        title="Revoke administrator invitation"
        description={
          revokeTarget
            ? `Revoke the invitation for ${revokeTarget.email}? The invite link will stop working and the provisioned identity will be disabled.`
            : ""
        }
        onSubmit={() => {
          if (revokeTarget) revokeMutation.mutate(revokeTarget.id);
        }}
        submitting={revokeMutation.isPending}
        submitLabel="Revoke invitation"
        error={errorMessage ?? undefined}
        size="sm"
      >
        <p className="type-sm text-[var(--text-secondary)]">
          This action is recorded in the Edge audit trail.
        </p>
      </EdgeFormModal>
    </section>
  );
}
