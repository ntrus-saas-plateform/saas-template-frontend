"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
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
} from "@/lib/edge/placement";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type {
  PlacementCandidateEvaluation,
  PlacementDecisionRecord,
} from "@/types/edge-placement";

export default function PlacementDecisionDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { permissions, isLoading: platformLoading } = useEdgePlatform();
  const canRead = hasEdgePermission(permissions, "platform:placement:read");

  const decisionQuery = useQuery({
    queryKey: ["edge", "placement", "decisions", id],
    queryFn: () => placementApi.getDecision(id),
    enabled: Boolean(id) && canRead,
  });

  const candidatesQuery = useQuery({
    queryKey: ["edge", "placement", "decisions", id, "candidates"],
    queryFn: () => placementApi.listCandidates(id),
    enabled: Boolean(id) && canRead,
  });

  if (platformLoading) return <PlacementLoading />;
  if (!canRead) {
    return (
      <PlacementForbidden description="Le détail de la décision nécessite platform:placement:read." />
    );
  }
  if (decisionQuery.isLoading) {
    return <PlacementLoading label="Chargement de la décision…" />;
  }
  if (decisionQuery.isError) {
    return (
      <PlacementError
        description={placementErrMessage(decisionQuery.error)}
        onRetry={() => void decisionQuery.refetch()}
      />
    );
  }

  const decision = unwrapEdgeData<PlacementDecisionRecord>(decisionQuery.data);
  if (!decision) {
    return (
      <PlacementEmpty
        title="Décision introuvable"
        description="Aucune décision de placement n’existe pour cet ID."
      />
    );
  }

  const candidatesRaw = unwrapEdgeData<
    PlacementCandidateEvaluation[] | { items?: PlacementCandidateEvaluation[] }
  >(candidatesQuery.data);
  const candidates = Array.isArray(candidatesRaw)
    ? candidatesRaw
    : (candidatesRaw?.items ?? []);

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
          Décision de placement
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="type-xl font-semibold font-mono">{shortId(decision.id)}</h1>
          <PlacementStatusBadge status={decision.decisionStatus} />
        </div>
      </div>

      <div className="grid gap-[var(--space-4)] lg:grid-cols-2">
        <PlacementInfoCard title="Décision">
          <PlacementRow label="ID complet" value={decision.id} mono />
          <PlacementRow
            label="Demande"
            value={
              <Link
                href={`/edge/provisioning/capacity/requests/${decision.placementRequestId}`}
                className="text-[var(--primary)] underline-offset-2 hover:underline"
              >
                {decision.placementRequestId}
              </Link>
            }
            mono
          />
          <PlacementRow
            label="Version de la politique"
            value={
              decision.policyVersion != null
                ? `v${decision.policyVersion}`
                : "—"
            }
          />
          <PlacementRow
            label="Algorithme"
            value={`${decision.algorithmName}@${decision.algorithmVersion}`}
          />
          <PlacementRow
            label="Environnement sélectionné"
            value={shortId(decision.selectedEnvironmentId)}
            mono
          />
          <PlacementRow
            label="Décidé le"
            value={formatPlacementDate(decision.decidedAt)}
          />
          <PlacementRow
            label="Rejet"
            value={decision.rejectionSummary ?? "—"}
          />
        </PlacementInfoCard>

        <PlacementInfoCard title="Instantanés d’évaluation">
          <PlacementRow
            label="Scoring"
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
          <PlacementRow
            label="Évaluation de la politique"
            value={
              <pre className="whitespace-pre-wrap font-mono type-xs">
                {JSON.stringify(
                  redactPlacementMetadata(decision.policyEvaluationSnapshot),
                  null,
                  2,
                )}
              </pre>
            }
          />
          <PlacementRow
            label="Registre / instantané d’évaluation"
            value={
              <pre className="whitespace-pre-wrap font-mono type-xs">
                {JSON.stringify(
                  redactPlacementMetadata(decision.evaluationSnapshot),
                  null,
                  2,
                )}
              </pre>
            }
          />
        </PlacementInfoCard>
      </div>

      <section className="space-y-[var(--space-3)]">
        <h2 className="type-md font-semibold">Candidats</h2>
        {candidatesQuery.isLoading ? (
          <PlacementLoading label="Chargement des candidats…" />
        ) : candidatesQuery.isError ? (
          <PlacementError
            description={placementErrMessage(candidatesQuery.error)}
            onRetry={() => void candidatesQuery.refetch()}
          />
        ) : candidates.length === 0 ? (
          <PlacementEmpty
            title="Aucun candidat"
            description="Cette décision n’a aucune évaluation de candidat enregistrée."
          />
        ) : (
          <PlacementTableShell
            headers={[
              "Rang",
              "Plateforme",
              "Environnement",
              "Score",
              "Compat.",
              "Éligible",
              "Échecs",
            ]}
          >
            {candidates.map((c) => (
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
                    <PlacementStatusBadge
                      status={String(c.compatibilityResult)}
                    />
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-3 py-2">
                  {c.excluded || !c.passedHardConstraints ? "Non" : "Oui"}
                </td>
                <td className="px-3 py-2 type-xs text-[var(--text-secondary)]">
                  {c.hardConstraintFailures?.join("; ") ||
                    c.exclusionReason ||
                    "—"}
                </td>
              </tr>
            ))}
          </PlacementTableShell>
        )}
      </section>
    </div>
  );
}
