"use client";

/** P7 — Tenant provisioning runs: list of end-to-end provisioning sagas. */
import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeForbiddenState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { Select } from "@/components/ui/select";
import { edgeApi } from "@/lib/api/edge";
import { RUNS_READ_PERMISSION, RunStatusBadge, STAGE_LABELS, formatRunDate, isTerminalRun } from "./shared";

const PAGE_SIZE = 50;
const FILTERS = [
  { value: "", label: "Tous les états" },
  { value: "RUNNING", label: "En cours d'exécution" },
  { value: "WAITING", label: "En attente d’un workflow" },
  { value: "FAILED", label: "En échec" },
  { value: "SUCCEEDED", label: "Provisionnés" },
  { value: "CANCELLED", label: "Annulés" },
];

function RunsContent() {
  const [status, setStatus] = useState("");
  const runs = useQuery({
    queryKey: ["edge", "provisioning", "tenant-runs", { status }],
    queryFn: async () =>
      (await edgeApi.listTenantProvisioningRuns({ status: status || undefined, limit: PAGE_SIZE })).data,
    refetchInterval: (q) => (q.state.data?.some((r) => !isTerminalRun(r.status)) ? 3_000 : 15_000),
  });
  const items = runs.data ?? [];

  return (
    <div className="space-y-4">
      <label className="flex w-fit flex-col gap-1 type-xs text-[var(--text-secondary)]">
        État
        <Select value={status} onChange={(e) => setStatus(e.target.value)}>
          {FILTERS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </Select>
      </label>

      {runs.isLoading ? (
        <EdgeLoadingState label="Chargement des provisionings…" />
      ) : runs.isError ? (
        <EdgeErrorState title="Provisionnements indisponibles" error={runs.error} onRetry={() => runs.refetch()} />
      ) : items.length === 0 ? (
        <EdgeEmptyState
          title="Aucun provisioning"
          description="Un provisioning démarre automatiquement dès qu'une demande autorisée par P5 est acceptée."
        />
      ) : (
        <div className="overflow-x-auto rounded-[var(--radius-sm)] border border-[var(--border)]">
          <table className="w-full type-sm">
            <thead className="text-left type-xs text-[var(--text-secondary)]">
              <tr>
                {["Locataire produit", "État", "Étape", "Progression", "Démarré"].map((h) => (
                  <th key={h} scope="col" className="px-3 py-2 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((run) => {
                const stages = Object.values(run.stages);
                return (
                  <tr key={run.id} className="border-t border-[var(--border)] align-top">
                    <td className="px-3 py-2">
                      <Link
                        href={`/edge/provisioning/tenant-runs/${run.id}`}
                        className="font-mono type-xs text-[var(--primary)] underline-offset-2 hover:underline"
                      >
                        {run.productTenantId}
                      </Link>
                    </td>
                    <td className="px-3 py-2">
                      <RunStatusBadge status={run.status} />
                    </td>
                    <td className="max-w-md px-3 py-2">
                      {run.currentStage ? (STAGE_LABELS[run.currentStage]?.label ?? run.currentStage) : "—"}
                      {run.lastErrorMessage ? (
                        <span className="block type-xs text-[var(--danger)]">{run.lastErrorMessage}</span>
                      ) : null}
                    </td>
                    <td className="px-3 py-2 tabular-nums">
                      {stages.filter((s) => s.status === "DONE").length} / {stages.length}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">{formatRunDate(run.createdAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {items.length === PAGE_SIZE ? (
            <p className="border-t border-[var(--border)] px-3 py-2 type-xs text-[var(--text-muted)]">
              Seuls les {PAGE_SIZE} provisionings les plus récents sont affichés.
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}

export function EdgeTenantRunsModule() {
  return (
    <EdgePermissionGate
      permission={RUNS_READ_PERMISSION}
      fallback={<EdgeForbiddenState description={`La permission ${RUNS_READ_PERMISSION} est requise.`} />}
    >
      <RunsContent />
    </EdgePermissionGate>
  );
}
