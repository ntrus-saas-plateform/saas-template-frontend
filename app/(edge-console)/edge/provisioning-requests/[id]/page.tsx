"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fieldControlClass } from "@/components/ui/field-control";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeForbiddenState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";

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

type RequestDetail = {
  id: string;
  requestNumber: string;
  authorizationId: string;
  authorizationVersion: number;
  authorizationRowId: string | null;
  operation: string;
  accountId: string;
  productId: string;
  subscriptionId: string;
  productTenantId: string | null;
  correlationId: string;
  requestStatus: string;
  environmentSlot: string;
  idempotencyKey: string;
  rejectionReasonCode: string | null;
  cancellationReason: string | null;
  receivedAt: string;
  acceptedAt: string | null;
  rejectedAt: string | null;
  cancelledAt: string | null;
  lastTransitionAt: string;
  metadata: Record<string, unknown>;
};

type HistoryEntry = {
  id: string;
  previousStatus: string | null;
  newStatus: string;
  actorType: string;
  actorId: string | null;
  source: string;
  reasonCode: string | null;
  occurredAt: string;
};

export default function ProvisioningRequestDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const queryClient = useQueryClient();
  const { permissions, isLoading: platformLoading } = useEdgePlatform();
  const canRead = hasEdgePermission(
    permissions,
    "platform:provisioning_requests:read",
  );
  const canHistory = hasEdgePermission(
    permissions,
    "platform:provisioning_requests:read_history",
  );
  const canCancel = hasEdgePermission(
    permissions,
    "platform:provisioning_requests:cancel",
  );
  const canAuth = hasEdgePermission(
    permissions,
    "platform:provisioning_authorizations:read",
  );
  const canRuns = hasEdgePermission(
    permissions,
    "platform:tenant_provisioning:read",
  );
  const [reason, setReason] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const detailQuery = useQuery({
    queryKey: ["edge", "provisioning-requests", id],
    queryFn: () => edgeApi.getProvisioningRequest(id),
    enabled: canRead && Boolean(id),
  });

  const historyQuery = useQuery({
    queryKey: ["edge", "provisioning-requests", id, "history"],
    queryFn: () => edgeApi.getProvisioningRequestHistory(id),
    enabled: canHistory && Boolean(id),
  });

  const authQuery = useQuery({
    queryKey: ["edge", "provisioning-requests", id, "authorization"],
    queryFn: () => edgeApi.getProvisioningRequestAuthorization(id),
    enabled: canAuth && Boolean(id),
  });

  // An accepted request is picked up by the provisioning worker, which opens one run for it.
  const runQuery = useQuery({
    queryKey: ["edge", "provisioning", "tenant-runs", "by-request", id],
    queryFn: async () =>
      (await edgeApi.listTenantProvisioningRuns({ provisioningRequestId: id, limit: 1 }))
        .data?.[0] ?? null,
    enabled: canRuns && Boolean(id),
  });

  const cancelMutation = useMutation({
    mutationFn: () => edgeApi.cancelProvisioningRequest(id, reason.trim()),
    onSuccess: async () => {
      setConfirmOpen(false);
      setReason("");
      await queryClient.invalidateQueries({
        queryKey: ["edge", "provisioning-requests", id],
      });
      await queryClient.invalidateQueries({
        queryKey: ["edge", "provisioning-requests"],
      });
    },
  });

  if (platformLoading) return <EdgeLoadingState />;
  if (!canRead) {
    return (
      <EdgeForbiddenState description="Permission de lecture du provisionnement manquante" />
    );
  }

  const request =
    unwrap<RequestDetail>(detailQuery.data) ??
    (detailQuery.data as RequestDetail | undefined);
  const historyRaw = unwrap<HistoryEntry[]>(historyQuery.data);
  const history = Array.isArray(historyRaw)
    ? historyRaw
    : Array.isArray(historyQuery.data)
      ? (historyQuery.data as HistoryEntry[])
      : [];
  const authorization =
    unwrap<Record<string, unknown>>(authQuery.data) ??
    (authQuery.data as Record<string, unknown> | undefined);

  return (
    <div className="space-y-[var(--space-6)] p-[var(--space-4)] md:p-[var(--space-6)]">
      <div className="flex flex-wrap items-center gap-[var(--space-3)]">
        <Link
          href="/edge/provisioning-requests"
          className="type-sm text-[var(--primary)] underline-offset-2 hover:underline"
        >
          ← Demandes de provisionnement
        </Link>
      </div>

      {detailQuery.isLoading ? (
        <EdgeLoadingState />
      ) : detailQuery.isError ? (
        <EdgeErrorState
          description={errMessage(detailQuery.error)}
          onRetry={() => void detailQuery.refetch()}
        />
      ) : !request ? (
        <EdgeEmptyState
          title="Demande introuvable"
          description="Aucune demande de provisionnement ne correspond à cet identifiant."
        />
      ) : (
        <>
          <header className="space-y-[var(--space-2)]">
            <h1 className="type-xl font-semibold text-[var(--text-primary)]">
              {request.requestNumber}
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{request.requestStatus}</Badge>
              <span className="type-xs text-[var(--text-muted)]">
                Pas un locataire technique ACTIVE
              </span>
            </div>
            <p className="flex flex-wrap gap-x-4 gap-y-1 type-sm">
              {request.subscriptionId ? (
                <Link
                  href={`/edge/subscriptions/${encodeURIComponent(request.subscriptionId)}`}
                  className="text-[var(--primary)] underline-offset-2 hover:underline"
                >
                  Espace de l’abonnement →
                </Link>
              ) : null}
              {runQuery.data ? (
                <Link
                  href={`/edge/provisioning/tenant-runs/${encodeURIComponent(runQuery.data.id)}`}
                  className="text-[var(--primary)] underline-offset-2 hover:underline"
                >
                  Suivre l’exécution du provisionnement →
                </Link>
              ) : canRuns && runQuery.isSuccess ? (
                <span className="text-[var(--text-muted)]">
                  Aucune exécution pour l’instant : elle démarre une fois la demande acceptée.
                </span>
              ) : null}
              {request.productTenantId ? (
                <Link
                  href={`/edge/tenants/${encodeURIComponent(request.productTenantId)}`}
                  className="text-[var(--primary)] underline-offset-2 hover:underline"
                >
                  Ouvrir le locataire →
                </Link>
              ) : null}
            </p>
          </header>

          <section className="grid gap-[var(--space-4)] md:grid-cols-2">
            <InfoCard title="Demande">
              <Row label="ID de la demande" value={request.id} mono />
              <Row label="Opération" value={request.operation} />
              <Row label="Emplacement d’environnement" value={request.environmentSlot} />
              <Row label="ID de corrélation" value={request.correlationId} mono />
              <Row label="Clé d’idempotence" value={request.idempotencyKey} mono />
              <Row
                label="Reçue"
                value={new Date(request.receivedAt).toLocaleString()}
              />
              <Row
                label="Dernière transition"
                value={new Date(request.lastTransitionAt).toLocaleString()}
              />
              {request.rejectionReasonCode ? (
                <Row label="Rejet" value={request.rejectionReasonCode} />
              ) : null}
              {request.cancellationReason ? (
                <Row label="Annulation" value={request.cancellationReason} />
              ) : null}
            </InfoCard>

            <InfoCard title="Références">
              <Row label="Compte" value={request.accountId} mono />
              <Row label="Verticale" value={request.productId} mono />
              <Row
                label="Abonnement"
                value={request.subscriptionId}
                mono
                href={
                  request.subscriptionId
                    ? `/edge/subscriptions/${encodeURIComponent(request.subscriptionId)}`
                    : undefined
                }
              />
              <Row
                label="Locataire de la verticale"
                value={request.productTenantId ?? "— (non provisionné)"}
                mono={Boolean(request.productTenantId)}
                href={
                  request.productTenantId
                    ? `/edge/tenants/${encodeURIComponent(request.productTenantId)}`
                    : undefined
                }
              />
              <Row label="ID de l’autorisation" value={request.authorizationId} mono />
              <Row
                label="Version des autorisations"
                value={String(request.authorizationVersion)}
              />
            </InfoCard>
          </section>

          {canAuth ? (
            <section className="space-y-[var(--space-3)]">
              <h2 className="type-md font-semibold">Résumé des autorisations</h2>
              {authQuery.isLoading ? (
                <EdgeLoadingState label="Chargement de l’autorisation…" />
              ) : authQuery.isError ? (
                <EdgeErrorState
                  description={errMessage(authQuery.error)}
                  onRetry={() => void authQuery.refetch()}
                />
              ) : authorization ? (
                <InfoCard title="Autorisation vérifiée (sans secret)">
                  <Row
                    label="Vérification"
                    value={String(authorization.verificationStatus ?? "—")}
                  />
                  <Row
                    label="État d’authentification"
                    value={String(authorization.authorizationStatus ?? "—")}
                  />
                  <Row
                    label="Révocation"
                    value={String(authorization.revocationStatus ?? "—")}
                  />
                  <Row label="Émetteur" value={String(authorization.issuer ?? "—")} />
                  <Row
                    label="Audience"
                    value={String(authorization.audience ?? "—")}
                  />
                  <Row label="ID de clé" value={String(authorization.keyId ?? "—")} mono />
                  <Row
                    label="Algorithme"
                    value={String(authorization.signatureAlgorithm ?? "—")}
                  />
                  <Row
                    label="Empreinte de la charge utile"
                    value={String(authorization.payloadDigest ?? "—")}
                    mono
                  />
                </InfoCard>
              ) : (
                <EdgeEmptyState
                  title="Aucun résumé d’autorisation"
                  description="Cette demande n’a aucune autorisation liée."
                />
              )}
            </section>
          ) : null}

          {canHistory ? (
            <section className="space-y-[var(--space-3)]">
              <h2 className="type-md font-semibold">Historique</h2>
              {historyQuery.isLoading ? (
                <EdgeLoadingState label="Chargement de l’historique…" />
              ) : historyQuery.isError ? (
                <EdgeErrorState
                  description={errMessage(historyQuery.error)}
                  onRetry={() => void historyQuery.refetch()}
                />
              ) : history.length === 0 ? (
                <EdgeEmptyState
                  title="Aucune entrée d’historique"
                  description="Les transitions apparaîtront ici au fil de l’évolution de la demande."
                />
              ) : (
                <ol className="space-y-2 border-l border-[var(--border)] pl-4">
                  {history.map((h) => (
                    <li key={h.id} className="type-sm">
                      <p className="font-medium text-[var(--text-primary)]">
                        {h.previousStatus ?? "∅"} → {h.newStatus}
                      </p>
                      <p className="type-xs text-[var(--text-muted)]">
                        {new Date(h.occurredAt).toLocaleString()} · {h.actorType}
                        {h.actorId ? ` · ${h.actorId}` : ""} · {h.source}
                        {h.reasonCode ? ` · ${h.reasonCode}` : ""}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          ) : null}

          {canCancel &&
          (request.requestStatus === "REQUESTED" ||
            request.requestStatus === "ACCEPTED") ? (
            <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-4)]">
              <h2 className="type-md font-semibold">Annuler la demande</h2>
              <p className="type-sm text-[var(--text-secondary)]">
                Annule uniquement la demande P7. Ne révoque pas l’autorisation P5, ne rembourse pas et ne détruit aucune ressource technique.
              </p>
              {!confirmOpen ? (
                <Button type="button" variant="outline" onClick={() => setConfirmOpen(true)}>
                  Annuler cette demande…
                </Button>
              ) : (
                <div className="space-y-[var(--space-3)]">
                  <textarea
                    className={fieldControlClass}
                    rows={3}
                    placeholder="Justification (obligatoire)"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  />
                  {cancelMutation.isError ? (
                    <p className="type-sm text-[var(--danger)]">
                      {cancelMutation.error instanceof EdgeApiError
                        ? cancelMutation.error.message
                        : "L’annulation a échoué"}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      disabled={!reason.trim() || cancelMutation.isPending}
                      onClick={() => cancelMutation.mutate()}
                    >
                      Confirmer l’annulation
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setConfirmOpen(false)}
                    >
                      Retour
                    </Button>
                  </div>
                </div>
              )}
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}

function InfoCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-[var(--space-4)] space-y-2">
      <h3 className="type-sm font-semibold text-[var(--text-primary)]">{title}</h3>
      <dl className="space-y-1">{children}</dl>
    </div>
  );
}

function Row({
  label,
  value,
  mono,
  href,
}: {
  label: string;
  value: string;
  mono?: boolean;
  href?: string;
}) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
      <dt className="type-xs text-[var(--text-muted)] sm:w-40 shrink-0">{label}</dt>
      <dd
        className={`type-sm text-[var(--text-primary)] break-all ${mono ? "font-mono type-xs" : ""}`}
      >
        {href ? (
          <Link
            href={href}
            className="text-[var(--primary)] underline-offset-2 hover:underline"
          >
            {value}
          </Link>
        ) : (
          value
        )}
      </dd>
    </div>
  );
}
