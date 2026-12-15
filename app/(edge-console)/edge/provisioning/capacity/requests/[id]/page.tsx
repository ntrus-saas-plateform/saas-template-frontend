"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { fieldControlClass } from "@/components/ui/field-control";
import {
  PlacementEmpty,
  PlacementError,
  PlacementForbidden,
  PlacementInfoCard,
  PlacementLoading,
  PlacementRow,
  PlacementStatusBadge,
  PlacementTableShell,
  formatPlacementDate,
  shortId,
} from "@/components/edge/placement/shared";
import {
  placementApi,
  placementErrMessage,
  redactPlacementMetadata,
  unwrapEdgeData,
  unwrapPlacementList,
} from "@/lib/edge/placement";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type {
  CapacityReservationRecord,
  EvaluatePlacementResult,
  PlacementCandidateEvaluation,
  PlacementDecisionRecord,
  PlacementRequestRecord,
} from "@/types/edge-placement";

function newIdempotencyKey() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `idem-${Date.now()}`;
}

export default function PlacementRequestDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { permissions, isLoading: platformLoading } = useEdgePlatform();
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [evalResult, setEvalResult] = useState<EvaluatePlacementResult | null>(
    null,
  );

  const canRead = hasEdgePermission(permissions, "platform:placement:read");
  const canEvaluate = hasEdgePermission(
    permissions,
    "platform:placement:evaluate",
  );
  const canConfirm = hasEdgePermission(
    permissions,
    "platform:placement:confirm",
  );
  const canCancel = hasEdgePermission(permissions, "platform:placement:cancel");

  const requestQuery = useQuery({
    queryKey: ["edge", "placement", "requests", id],
    queryFn: () => placementApi.getRequest(id),
    enabled: Boolean(id) && canRead,
  });

  const reservationsQuery = useQuery({
    queryKey: ["edge", "capacity", "reservations", { placementRequestId: id }],
    queryFn: () =>
      placementApi.listReservations({ placementRequestId: id, limit: 50 }),
    enabled: Boolean(id) && canRead,
  });

  const decisionIdFromReservation = useMemo(() => {
    const list = unwrapPlacementList<CapacityReservationRecord>(
      reservationsQuery.data,
    );
    const withDecision = list.items.find((r) => r.placementDecisionId);
    return withDecision?.placementDecisionId ?? null;
  }, [reservationsQuery.data]);

  const activeDecisionId =
    evalResult?.decision.id ?? decisionIdFromReservation ?? null;

  const decisionQuery = useQuery({
    queryKey: ["edge", "placement", "decisions", activeDecisionId],
    queryFn: () => placementApi.getDecision(activeDecisionId!),
    enabled: Boolean(activeDecisionId) && canRead && !evalResult,
  });

  const candidatesQuery = useQuery({
    queryKey: [
      "edge",
      "placement",
      "decisions",
      activeDecisionId,
      "candidates",
    ],
    queryFn: () => placementApi.listCandidates(activeDecisionId!),
    enabled: Boolean(activeDecisionId) && canRead && !evalResult,
  });

  const decision: PlacementDecisionRecord | null =
    evalResult?.decision ??
    unwrapEdgeData<PlacementDecisionRecord>(decisionQuery.data) ??
    null;

  const candidates: PlacementCandidateEvaluation[] =
    evalResult?.candidates ??
    (() => {
      const raw = unwrapEdgeData<
        PlacementCandidateEvaluation[] | { items?: PlacementCandidateEvaluation[] }
      >(candidatesQuery.data);
      if (Array.isArray(raw)) return raw;
      return raw?.items ?? [];
    })();

  const invalidate = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["edge", "placement"],
    });
    await queryClient.invalidateQueries({
      queryKey: ["edge", "capacity"],
    });
  };

  const evaluate = useMutation({
    mutationFn: () =>
      placementApi.evaluateRequest(id, {
        idempotencyKey: newIdempotencyKey(),
      }),
    onSuccess: async (res) => {
      const payload = unwrapEdgeData<EvaluatePlacementResult>(res);
      if (payload?.decision) setEvalResult(payload);
      setActionError(null);
      await invalidate();
    },
    onError: (err) => setActionError(placementErrMessage(err)),
  });

  const confirm = useMutation({
    mutationFn: () =>
      placementApi.confirmRequest(id, {
        decisionId: decision?.id,
      }),
    onSuccess: async () => {
      setActionError(null);
      await invalidate();
    },
    onError: (err) => setActionError(placementErrMessage(err)),
  });

  const cancel = useMutation({
    mutationFn: () =>
      placementApi.cancelRequest(id, {
        reason: cancelReason.trim() || "Annulé depuis le détail",
      }),
    onSuccess: async () => {
      setActionError(null);
      await invalidate();
    },
    onError: (err) => setActionError(placementErrMessage(err)),
  });

  if (platformLoading) return <PlacementLoading />;
  if (!canRead) {
    return (
      <PlacementForbidden description="Le détail de la demande de placement nécessite platform:placement:read." />
    );
  }
  if (requestQuery.isLoading) {
    return <PlacementLoading label="Chargement de la demande de placement…" />;
  }
  if (requestQuery.isError) {
    return (
      <PlacementError
        description={placementErrMessage(requestQuery.error)}
        onRetry={() => void requestQuery.refetch()}
      />
    );
  }

  const request = unwrapEdgeData<PlacementRequestRecord>(requestQuery.data);
  if (!request) {
    return (
      <PlacementEmpty
        title="Demande introuvable"
        description="Cet ID de demande de placement n’a renvoyé aucun enregistrement."
      />
    );
  }

  const registrySnapshot = {
    productRegistryId: request.productRegistryId,
    technicalVersionId: request.technicalVersionId,
    contractId: request.contractId,
    deploymentProfileId: request.deploymentProfileId,
    platformId: request.platformId,
  };

  const eligible = candidates.filter((c) => !c.excluded && c.passedHardConstraints);
  const excluded = candidates.filter((c) => c.excluded || !c.passedHardConstraints);

  return (
    <div className="space-y-[var(--space-6)] p-[var(--space-4)] md:p-[var(--space-6)]">
      <div className="space-y-[var(--space-2)]">
        <Link
          href="/edge/provisioning/capacity"
          className="type-xs text-[var(--primary)] underline-offset-2 hover:underline"
        >
          ← Placement et capacité
        </Link>
        <p className="type-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
          Demande de placement
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="type-xl font-semibold font-mono">
            {shortId(request.id)}
          </h1>
          <PlacementStatusBadge status={request.requestStatus} />
        </div>
      </div>

      {actionError ? (
        <p className="type-sm text-[var(--danger)]" role="alert">
          {actionError}
        </p>
      ) : null}

      <div className="grid gap-[var(--space-4)] lg:grid-cols-2">
        <PlacementInfoCard title="Demande">
          <PlacementRow label="ID complet" value={request.id} mono />
          <PlacementRow
            label="Demande de provisionnement"
            value={request.provisioningRequestId}
            mono
          />
          <PlacementRow
            label="Autorisation"
            value={`${shortId(request.authorizationId)} v${request.authorizationVersion}`}
            mono
          />
          <PlacementRow
            label="Compte / Abonnement"
            value={`${shortId(request.accountId)} / ${shortId(request.subscriptionId)}`}
            mono
          />
          <PlacementRow
            label="Type d’environnement"
            value={request.requestedEnvironmentType}
          />
          <PlacementRow
            label="Modèle de déploiement"
            value={request.requestedDeploymentModel}
          />
          <PlacementRow
            label="Région"
            value={request.requestedRegion ?? "—"}
          />
          <PlacementRow
            label="Besoins en capacité"
            value={
              <pre className="whitespace-pre-wrap font-mono type-xs">
                {JSON.stringify(request.capacityRequirements ?? {}, null, 2)}
              </pre>
            }
          />
          <PlacementRow
            label="Métadonnées"
            value={
              <pre className="whitespace-pre-wrap font-mono type-xs">
                {JSON.stringify(
                  redactPlacementMetadata(request.metadata),
                  null,
                  2,
                )}
              </pre>
            }
          />
          <PlacementRow
            label="Mis à jour"
            value={formatPlacementDate(request.updatedAt)}
          />
        </PlacementInfoCard>

        <PlacementInfoCard title="Références d’instantané du registre">
          {Object.entries(registrySnapshot).map(([k, v]) => (
            <PlacementRow key={k} label={k} value={v ?? "—"} mono />
          ))}
        </PlacementInfoCard>
      </div>

      <div className="flex flex-wrap gap-2 rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-4)]">
        {canEvaluate ? (
          <Button
            type="button"
            disabled={evaluate.isPending}
            onClick={() => evaluate.mutate()}
          >
            {evaluate.isPending ? "Évaluation…" : "Évaluer"}
          </Button>
        ) : null}
        {canConfirm ? (
          <Button
            type="button"
            variant="outline"
            disabled={confirm.isPending || !decision}
            onClick={() => confirm.mutate()}
          >
            {confirm.isPending ? "Confirmation…" : "Confirmer le placement"}
          </Button>
        ) : null}
        {canCancel ? (
          <div className="flex flex-wrap items-center gap-2">
            <input
              className={fieldControlClass}
              placeholder="Motif de l’annulation"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              aria-label="Motif de l’annulation"
            />
            <Button
              type="button"
              variant="ghost"
              disabled={cancel.isPending}
              onClick={() => cancel.mutate()}
            >
              {cancel.isPending ? "Annulation…" : "Annuler"}
            </Button>
          </div>
        ) : null}
      </div>

      <section className="space-y-[var(--space-3)]">
        <h2 className="type-md font-semibold">Panneau de décision</h2>
        {!decision && !decisionQuery.isLoading ? (
          <PlacementEmpty
            title="Aucune décision pour l’instant"
            description="Lancez l’évaluation pour produire une décision de placement et les scores des candidats."
          />
        ) : decisionQuery.isLoading && !decision ? (
          <PlacementLoading label="Chargement de la décision…" />
        ) : decision ? (
          <div className="grid gap-[var(--space-4)] lg:grid-cols-2">
            <PlacementInfoCard title="Décision">
              <PlacementRow
                label="ID de la décision"
                value={
                  <Link
                    href={`/edge/provisioning/capacity/decisions/${decision.id}`}
                    className="text-[var(--primary)] underline-offset-2 hover:underline"
                  >
                    {decision.id}
                  </Link>
                }
                mono
              />
              <PlacementRow
                label="Statut"
                value={<PlacementStatusBadge status={decision.decisionStatus} />}
              />
              <PlacementRow
                label="Version de la politique"
                value={
                  decision.policyVersion != null
                    ? `v${decision.policyVersion} (${shortId(decision.policyId)})`
                    : "—"
                }
              />
              <PlacementRow
                label="Algorithme"
                value={`${decision.algorithmName}@${decision.algorithmVersion}`}
              />
              <PlacementRow
                label="Plateforme sélectionnée"
                value={shortId(decision.selectedPlatformId)}
                mono
              />
              <PlacementRow
                label="Environnement sélectionné"
                value={shortId(decision.selectedEnvironmentId)}
                mono
              />
              <PlacementRow
                label="Profil sélectionné"
                value={shortId(decision.selectedProfileId)}
                mono
              />
              <PlacementRow
                label="Contrat sélectionné"
                value={
                  decision.selectedContractId
                    ? `${shortId(decision.selectedContractId)}@${decision.selectedContractVersion ?? "?"}`
                    : "—"
                }
                mono
              />
              <PlacementRow
                label="Réservation"
                value={shortId(decision.capacityReservationId)}
                mono
              />
              <PlacementRow
                label="Rejet"
                value={decision.rejectionSummary ?? "—"}
              />
              <PlacementRow
                label="Détail du scoring"
                value={
                  <pre className="whitespace-pre-wrap font-mono type-xs">
                    {JSON.stringify(
                      redactPlacementMetadata(decision.scoringBreakdown),
                      null,
                      2,
                    )}
                  </pre>
                }
              />
            </PlacementInfoCard>

            <div className="space-y-[var(--space-3)]">
              <h3 className="type-sm font-semibold">
                Candidats éligibles ({eligible.length})
              </h3>
              {eligible.length === 0 ? (
                <p className="type-sm text-[var(--text-muted)]">
                  Aucun candidat éligible dans cette évaluation.
                </p>
              ) : (
                <CandidateTable rows={eligible} />
              )}
              <h3 className="type-sm font-semibold">
                Exclus / échecs bloquants ({excluded.length})
              </h3>
              {excluded.length === 0 ? (
                <p className="type-sm text-[var(--text-muted)]">
                  Aucun candidat exclu.
                </p>
              ) : (
                <CandidateTable rows={excluded} showFailures />
              )}
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}

function CandidateTable({
  rows,
  showFailures,
}: {
  rows: PlacementCandidateEvaluation[];
  showFailures?: boolean;
}) {
  return (
    <PlacementTableShell
      headers={[
        "Rang",
        "Plateforme",
        "Environnement",
        "Score",
        "Compat.",
        showFailures ? "Échecs / motif" : "Statut",
      ]}
    >
      {rows.map((c) => (
        <tr key={c.id} className="border-t border-[var(--border)]">
          <td className="px-3 py-2">{c.rank ?? "—"}</td>
          <td className="px-3 py-2 font-mono type-xs">
            {shortId(c.platformId)}
          </td>
          <td className="px-3 py-2 font-mono type-xs">
            {shortId(c.environmentId)}
          </td>
          <td className="px-3 py-2">{c.score ?? "—"}</td>
          <td className="px-3 py-2">
            {c.compatibilityResult ? (
              <PlacementStatusBadge status={String(c.compatibilityResult)} />
            ) : (
              "—"
            )}
          </td>
          <td className="px-3 py-2 type-xs text-[var(--text-secondary)]">
            {showFailures
              ? c.hardConstraintFailures?.length
                ? c.hardConstraintFailures.join("; ")
                : (c.exclusionReason ?? "excluded")
              : c.excluded
                ? "excluded"
                : "eligible"}
          </td>
        </tr>
      ))}
    </PlacementTableShell>
  );
}
