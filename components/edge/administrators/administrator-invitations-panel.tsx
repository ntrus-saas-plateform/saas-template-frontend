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
  return "La requête a échoué";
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
      setSuccessMessage("Invitation renvoyée. Le lien de l’invitation précédente n’est plus valide.");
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
      setSuccessMessage("Invitation révoquée.");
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
        header: "Invité",
        cell: (invitation) => (
          <span className="block min-w-44">
            <span className="block font-medium">{invitation.email}</span>
            <span className="type-xs text-[var(--text-muted)]">
              Invité {formatDate(invitation.createdAt)}
            </span>
          </span>
        ),
      },
      {
        id: "status",
        header: "Statut",
        cell: (invitation) => <Badge>{invitation.status}</Badge>,
      },
      {
        id: "access",
        header: "Accès initial",
        cell: (invitation) => (
          <span className="block min-w-36">
            <span className="block">
              {invitation.roleCodes.length
                ? invitation.roleCodes.join(", ")
                : "Aucun rôle"}
            </span>
            <span className="type-xs text-[var(--text-muted)]">
              {invitation.verticalIds.length} verticale
              {invitation.verticalIds.length === 1 ? "" : "s"}
            </span>
          </span>
        ),
      },
      {
        id: "delivery",
        header: "Envoi",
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
        header: "Expire le",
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
                Renvoyer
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
                Révoquer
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
        <span className="type-xs text-[var(--text-muted)]">Statut de l’invitation</span>
        <Select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
        >
          <option value="">Toutes les invitations</option>
          <option value="PENDING">En attente</option>
          <option value="ACCEPTED">Acceptée</option>
          <option value="EXPIRED">Expirée</option>
          <option value="REVOKED">Révoquée</option>
          <option value="CANCELLED">Annulée</option>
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
          title="Aucune invitation"
          description="Les invitations ayant ce statut apparaîtront ici."
        />
      ) : null}
      {invitationsQuery.isSuccess && invitationsQuery.data.items.length > 0 ? (
        <DataTable<EdgeAdministratorInvitation>
          columns={columns}
          rows={invitationsQuery.data.items}
          directoryTitle="Invitations d’administrateurs"
          directoryDescription="Suivez l’envoi des invitations, l’accès initial, l’expiration et les actions sur les invitations."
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
        title="Révoquer l’invitation de l’administrateur"
        description={
          revokeTarget
            ? `Révoquer l’invitation de ${revokeTarget.email} ? Le lien d’invitation ne fonctionnera plus et l’identité provisionnée sera désactivée.`
            : ""
        }
        onSubmit={() => {
          if (revokeTarget) revokeMutation.mutate(revokeTarget.id);
        }}
        submitting={revokeMutation.isPending}
        submitLabel="Révoquer l’invitation"
        error={errorMessage ?? undefined}
        size="sm"
      >
        <p className="type-sm text-[var(--text-secondary)]">
          Cette action est enregistrée dans la piste d’audit Edge.
        </p>
      </EdgeFormModal>
    </section>
  );
}
