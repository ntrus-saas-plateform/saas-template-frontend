"use client";

/**
 * P7 — One tenant provisioning run: stage timeline, references, errors, journal.
 * The console only asks the backend to retry or cancel; it executes nothing itself.
 */
import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Circle, Loader2, X } from "lucide-react";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import { DOMAINS_READ_PERMISSION, TenantDomainsPanel } from "@/components/edge/tenant-domains/tenant-domains-panel";
import { EdgeErrorState, EdgeForbiddenState, EdgeLoadingState } from "@/components/edge/states";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { edgeApi } from "@/lib/api/edge";
import type { TenantProvisioningRun, TenantRunStageState } from "@/types/edge-tenant-provisioning";
import {
  RUNS_OPERATE_PERMISSION,
  RUNS_READ_PERMISSION,
  RunStatusBadge,
  STAGE_LABELS,
  formatRunDate,
  isTerminalRun,
} from "./shared";

const ACTION_LABELS: Record<string, string> = {
  CREATED: "Provisioning créé",
  STAGE_PROGRESS: "Progression",
  STAGE_DONE: "Étape terminée",
  STAGE_FAILED: "Échec de l'étape",
  RETRY: "Relance par un opérateur",
  CANCEL: "Annulation par un opérateur",
};

function StageIcon({ status }: { status: TenantRunStageState["status"] }) {
  if (status === "DONE") return <Check className="size-4 text-[var(--success)]" aria-hidden />;
  if (status === "FAILED") return <X className="size-4 text-[var(--danger)]" aria-hidden />;
  if (status === "RUNNING" || status === "WAITING")
    return <Loader2 className="size-4 animate-spin text-[var(--primary)] motion-reduce:animate-none" aria-hidden />;
  return <Circle className="size-4 text-[var(--text-muted)]" aria-hidden />;
}

function Refs({ refs, links = {} }: { refs: Record<string, unknown>; links?: Record<string, string> }) {
  const entries = Object.entries(refs).filter(([, v]) => v !== null && v !== undefined && v !== "");
  if (entries.length === 0) return null;
  return (
    <dl className="mt-1 grid gap-x-3 type-xs text-[var(--text-secondary)] sm:grid-cols-[max-content_1fr]">
      {entries.map(([k, v]) => (
        <div key={k} className="contents">
          <dt>{k}</dt>
          <dd className="break-all font-mono">
            {links[k] ? (
              <Link href={links[k]} className="text-[var(--primary)] underline-offset-2 hover:underline">
                {String(v)}
              </Link>
            ) : typeof v === "object" ? (
              JSON.stringify(v)
            ) : (
              String(v)
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function RunActions({ run }: { run: TenantProvisioningRun }) {
  const [reason, setReason] = useState("");
  const client = useQueryClient();
  const canRetry = run.status === "FAILED";
  const action = useMutation({
    mutationFn: () =>
      canRetry
        ? edgeApi.retryTenantProvisioningRun(run.id, reason.trim())
        : edgeApi.cancelTenantProvisioningRun(run.id, reason.trim()),
    onSuccess: async () => {
      setReason("");
      await client.invalidateQueries({ queryKey: ["edge", "provisioning", "tenant-runs"] });
    },
  });
  if (isTerminalRun(run.status) && !canRetry) return null;
  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        action.mutate();
      }}
    >
      <label className="flex min-w-64 flex-1 flex-col gap-1 type-xs text-[var(--text-secondary)]">
        {canRetry ? "Motif de la relance" : "Motif de l’annulation"}
        <input
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          minLength={3}
          maxLength={500}
          required
          className="h-9 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg-surface)] px-3 type-sm text-[var(--text-primary)]"
        />
      </label>
      <Button
        type="submit"
        variant={canRetry ? undefined : "outline"}
        disabled={action.isPending || reason.trim().length < 3}
      >
        {canRetry ? "Relancer l'étape en échec" : "Annuler le provisioning"}
      </Button>
      {canRetry ? null : (
        <p className="w-full type-xs text-[var(--text-muted)]">
          L&apos;annulation arrête la suite ; les étapes déjà terminées ne sont pas défaites.
        </p>
      )}
      {action.isError ? (
        <p role="alert" className="w-full type-sm text-[var(--danger)]">
          {action.error instanceof Error ? action.error.message : "L'action a échoué."}
        </p>
      ) : null}
    </form>
  );
}

function DetailContent({ id }: { id: string }) {
  const query = useQuery({
    queryKey: ["edge", "provisioning", "tenant-runs", id],
    queryFn: async () => (await edgeApi.getTenantProvisioningRun(id)).data,
    refetchInterval: (q) => (q.state.data && isTerminalRun(q.state.data.run.status) ? 15_000 : 2_000),
  });
  if (query.isLoading) return <EdgeLoadingState label="Chargement du provisioning…" />;
  if (query.isError || !query.data)
    return <EdgeErrorState title="Provisionnement indisponible" error={query.error} onRetry={() => query.refetch()} />;
  const { run, events, stageOrder } = query.data;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="Locataire produit" />
        <CardBody>
          <div className="mb-3 flex flex-wrap items-center gap-3" aria-live="polite">
            <span className="break-all font-mono type-sm">{run.productTenantId}</span>
            <RunStatusBadge status={run.status} />
          </div>
          <Refs
            refs={{
              "Demande P7": run.provisioningRequestId,
              Abonnement: run.subscriptionId,
              Compte: run.accountId,
              "Autorisation P5": `${run.authorizationId} v${run.authorizationVersion}`,
              Corrélation: run.correlationId,
              Démarré: formatRunDate(run.createdAt),
              Terminé: run.completedAt ? formatRunDate(run.completedAt) : null,
            }}
            links={{
              "Demande P7": `/edge/provisioning-requests/${encodeURIComponent(run.provisioningRequestId)}`,
              ...(run.subscriptionId
                ? { Abonnement: `/edge/subscriptions/${encodeURIComponent(run.subscriptionId)}` }
                : {}),
              ...(run.accountId ? { Compte: `/edge/customers/${encodeURIComponent(run.accountId)}` } : {}),
            }}
          />
        </CardBody>
      </Card>

      <EdgePermissionGate permission={RUNS_OPERATE_PERMISSION}>
        <RunActions run={run} />
      </EdgePermissionGate>

      <EdgePermissionGate permission={DOMAINS_READ_PERMISSION}>
        <TenantDomainsPanel tenantId={run.productTenantId} />
      </EdgePermissionGate>

      <Card>
        <CardHeader title="Étapes" />
        <CardBody>
          <ol className="divide-y divide-[var(--border)]">
            {stageOrder.map((key) => {
              const stage = run.stages[key];
              if (!stage) return null;
              const meta = STAGE_LABELS[key] ?? { label: key, hint: "" };
              return (
                <li key={key} className="flex gap-3 py-3" data-testid={`run-stage-${key}`}>
                  <span className="pt-0.5">
                    <StageIcon status={stage.status} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="type-sm font-medium">{meta.label}</span>
                      <RunStatusBadge status={stage.status} />
                    </div>
                    <p className="type-xs text-[var(--text-muted)]">
                      {meta.hint}
                      {stage.completedAt ? ` · ${formatRunDate(stage.completedAt)}` : ""}
                    </p>
                    {stage.errorMessage && stage.status !== "DONE" ? (
                      <p className="mt-1 type-sm text-[var(--danger)]">
                        <span className="font-mono type-xs">{stage.errorCode}</span> — {stage.errorMessage}
                      </p>
                    ) : null}
                    <Refs refs={stage.refs} />
                  </div>
                </li>
              );
            })}
          </ol>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Journal" />
        <CardBody>
          <ol className="space-y-1 type-xs">
            {events.map((e) => (
              <li key={e.id} className="flex flex-wrap gap-x-3">
                <time dateTime={e.createdAt} className="tabular-nums text-[var(--text-muted)]">
                  {formatRunDate(e.createdAt)}
                </time>
                <span>{e.stage ? (STAGE_LABELS[e.stage]?.label ?? e.stage) : "—"}</span>
                <span className={e.action === "STAGE_FAILED" ? "text-[var(--danger)]" : "text-[var(--text-secondary)]"}>
                  {ACTION_LABELS[e.action] ?? e.action}
                  {typeof e.details.errorMessage === "string" ? ` : ${e.details.errorMessage}` : ""}
                  {typeof e.details.reason === "string" ? ` : ${e.details.reason}` : ""}
                </span>
              </li>
            ))}
          </ol>
        </CardBody>
      </Card>
    </div>
  );
}

export function EdgeTenantRunDetailModule({ id }: { id: string }) {
  return (
    <EdgePermissionGate
      permission={RUNS_READ_PERMISSION}
      fallback={<EdgeForbiddenState description={`La permission ${RUNS_READ_PERMISSION} est requise.`} />}
    >
      <DetailContent id={id} />
    </EdgePermissionGate>
  );
}
