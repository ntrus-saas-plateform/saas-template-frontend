"use client";

import { useCallback, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeForbiddenState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
import { DataTable, type DataTableColumn } from "@/components/data/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type { EdgeVertical, EdgeWorkspaceSession } from "@/types/edge";

type RevocationTarget =
  | { type: "session"; sessionId: string }
  | { type: "all"; count: number };

function errMessage(error: unknown): string {
  if (error instanceof EdgeApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "La requête a échoué";
}

function formatDateTime(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function isSessionActive(session: EdgeWorkspaceSession): boolean {
  return (
    session.status.toUpperCase() === "ACTIVE" &&
    !session.revokedAt &&
    new Date(session.expiresAt).getTime() > Date.now()
  );
}

export function AdministratorSessionsPanel({
  administratorId,
  verticals,
}: {
  administratorId: string;
  verticals: EdgeVertical[];
}) {
  const { permissions } = useEdgePlatform();
  const canRead = hasEdgePermission(permissions, "security:sessions:read");
  const canRevoke = hasEdgePermission(permissions, "security:sessions:revoke");
  const queryClient = useQueryClient();
  const [target, setTarget] = useState<RevocationTarget | null>(null);
  const [reason, setReason] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [revokeError, setRevokeError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const sessionsQuery = useQuery({
    queryKey: ["edge", "security", "sessions", administratorId],
    enabled: canRead && Boolean(administratorId),
    queryFn: async () => {
      const { data } = await edgeApi.listSecuritySessions(administratorId);
      return data;
    },
  });

  const activeSessions = (sessionsQuery.data ?? []).filter(isSessionActive);

  const revokeMutation = useMutation({
    mutationFn: async (input: {
      target: RevocationTarget;
      reason: string;
    }) => {
      if (input.target.type === "session") {
        await edgeApi.revokeSecuritySession(
          input.target.sessionId,
          input.reason,
        );
        return 1;
      }
      const { data } = await edgeApi.revokeAllSecuritySessions({
        administratorId,
        reason: input.reason,
      });
      return data.revoked;
    },
    onSuccess: async (revokedCount) => {
      setMessage(
        `${revokedCount} session d’espace${revokedCount === 1 ? "" : "s"} revoked.`,
      );
      setRevokeError(null);
      setTarget(null);
      setReason("");
      setConfirmation("");
      await queryClient.invalidateQueries({
        queryKey: ["edge", "security", "sessions"],
      });
    },
    onError: (error) => setRevokeError(errMessage(error)),
  });

  const openRevocation = useCallback((nextTarget: RevocationTarget) => {
    setRevokeError(null);
    setMessage(null);
    setReason("");
    setConfirmation("");
    setTarget(nextTarget);
  }, []);

  const verticalNames = useMemo(
    () =>
      new Map(
        verticals.map((vertical) => [
          vertical.id,
          vertical.displayName ?? vertical.name ?? vertical.id,
        ]),
      ),
    [verticals],
  );

  const columns = useMemo<DataTableColumn<EdgeWorkspaceSession>[]>(
    () => [
      {
        id: "vertical",
        header: "Verticale / appartenance",
        cell: (session) => (
          <span className="block min-w-44">
            <span className="block font-medium">
              {verticalNames.get(session.verticalId) ?? session.verticalId}
            </span>
            <span className="type-xs text-[var(--text-muted)]">
              Appartenance {session.membershipId}
            </span>
          </span>
        ),
      },
      {
        id: "status",
        header: "Statut",
        cell: (session) => {
          const label = isSessionActive(session)
            ? "ACTIVE"
            : session.revokedAt || session.status.toUpperCase() === "REVOKED"
              ? "REVOKED"
              : "EXPIRED";
          const tone: "success" | "danger" | "default" =
            label === "ACTIVE"
              ? "success"
              : label === "REVOKED"
                ? "danger"
                : "default";
          return <Badge tone={tone}>{label}</Badge>;
        },
      },
      {
        id: "created",
        header: "Créé",
        cell: (session) => formatDateTime(session.createdAt),
      },
      {
        id: "renewed",
        header: "Dernier renouvellement",
        cell: (session) => formatDateTime(session.lastRenewedAt),
      },
      {
        id: "expires",
        header: "Expire le",
        cell: (session) => formatDateTime(session.expiresAt),
      },
      {
        id: "actions",
        header: "Actions",
        actions: true,
        hideable: false,
        cell: (session) =>
          canRevoke && isSessionActive(session) ? (
            <Button
              size="sm"
              variant="outline"
              disabled={revokeMutation.isPending}
              onClick={() =>
                openRevocation({ type: "session", sessionId: session.id })
              }
            >
              Révoquer
            </Button>
          ) : (
            <span className="type-xs text-[var(--text-muted)]">—</span>
          ),
      },
    ],
    [canRevoke, openRevocation, revokeMutation.isPending, verticalNames],
  );

  if (!canRead) {
    return (
      <EdgeForbiddenState description="Nécessite security:sessions:read." />
    );
  }

  const targetDescription =
    target?.type === "all"
      ? `Tout révoquer ${target.count} sessions d’espace actives pour cet administrateur.`
      : target?.type === "session"
        ? `Révoquer la session d’espace ${target.sessionId}.`
        : "";

  return (
    <section className="space-y-[var(--space-4)]">
      {message ? (
        <p role="status" className="type-sm text-[var(--success)]">
          {message}
        </p>
      ) : null}
      {sessionsQuery.isPending ? <EdgeLoadingState /> : null}
      {sessionsQuery.isError ? (
        <EdgeErrorState
          description={errMessage(sessionsQuery.error)}
          onRetry={() => void sessionsQuery.refetch()}
        />
      ) : null}
      {sessionsQuery.isSuccess ? (
        <DataTable<EdgeWorkspaceSession>
          columns={columns}
          rows={sessionsQuery.data}
          directoryTitle="Sessions d’espace"
          directoryDescription="Examinez et révoquez les sessions de verticale actives de cet administrateur."
          summary={[
            <div
              key="active"
              className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-4)]"
            >
              <p className="type-xs text-[var(--text-muted)]">Sessions actives</p>
              <p className="mt-1 type-lg font-semibold">{activeSessions.length}</p>
            </div>,
            <div
              key="revoked"
              className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-4)]"
            >
              <p className="type-xs text-[var(--text-muted)]">Révoquée</p>
              <p className="mt-1 type-lg font-semibold">
                {
                  sessionsQuery.data.filter(
                    (session) =>
                      session.revokedAt ||
                      session.status.toUpperCase() === "REVOKED",
                  ).length
                }
              </p>
            </div>,
            <div
              key="expired"
              className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-4)]"
            >
              <p className="type-xs text-[var(--text-muted)]">Expirée</p>
              <p className="mt-1 type-lg font-semibold">
                {
                  sessionsQuery.data.filter(
                    (session) =>
                      !isSessionActive(session) &&
                      !session.revokedAt &&
                      session.status.toUpperCase() !== "REVOKED",
                  ).length
                }
              </p>
            </div>,
          ]}
          toolbar={
            canRevoke ? (
              <Button
                size="sm"
                variant="danger"
                disabled={!activeSessions.length || revokeMutation.isPending}
                onClick={() =>
                  openRevocation({
                    type: "all",
                    count: activeSessions.length,
                  })
                }
              >
                Révoquer toutes les actives
              </Button>
            ) : null
          }
          empty={
            <EdgeEmptyState
              title="Aucune session d’espace"
              description="Les sessions créées lorsque cet administrateur entre dans une verticale apparaîtront ici."
            />
          }
          onRefresh={() => void sessionsQuery.refetch()}
          refreshing={sessionsQuery.isFetching}
          fill={false}
        />
      ) : null}

      <EdgeFormModal
        open={target !== null}
        onOpenChange={(open) => {
          if (revokeMutation.isPending) return;
          if (!open) {
            setTarget(null);
            setReason("");
            setConfirmation("");
            setRevokeError(null);
          }
        }}
        title="Confirmer la révocation de la session"
        description={targetDescription}
        onSubmit={() => {
          if (!target) return;
          if (confirmation !== "REVOKE") {
            setRevokeError('Saisissez « REVOKE » pour confirmer cette action.');
            return;
          }
          revokeMutation.mutate({
            target,
            reason: reason.trim(),
          });
        }}
        submitting={revokeMutation.isPending}
        submitLabel="Révoquer la session"
        error={revokeError}
        size="sm"
      >
        <Field label="Motif de la révocation" required>
          <Input
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={500}
            required
          />
        </Field>
        <Field label='Saisissez « REVOKE » pour confirmer' required>
          <Input
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            required
            autoComplete="off"
          />
        </Field>
        <div className="flex items-start gap-2 rounded-[var(--radius-sm)] border border-[var(--danger)]/30 bg-[var(--danger-soft)] p-[var(--space-3)]">
          <Badge tone="danger">Irréversible</Badge>
          <p className="type-xs text-[var(--text-secondary)]">
            L’administrateur devra entrer à nouveau dans la verticale pour créer une nouvelle session d’espace.
          </p>
        </div>
      </EdgeFormModal>
    </section>
  );
}
