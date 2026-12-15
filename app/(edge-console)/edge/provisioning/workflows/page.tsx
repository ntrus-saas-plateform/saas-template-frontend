"use client";

import {
  Suspense,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { fieldControlClass } from "@/components/ui/field-control";
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import {
  WorkflowCountCard,
  WorkflowDependencyGraph,
  WorkflowEmpty,
  WorkflowError,
  WorkflowFilters,
  WorkflowForbidden,
  WorkflowLoading,
  WorkflowPagination,
  WorkflowStatusBadge,
  WorkflowTableShell,
  formatWorkflowDate,
  shortId,
} from "@/components/edge/workflow/shared";
import {
  EdgeStudioShell,
  useStudioSectionParam,
  type StudioSectionGroup,
} from "@/components/edge/studio";
import {
  WORKFLOW_DEFINITION_STATUS_OPTIONS,
  WORKFLOW_INSTANCE_STATUS_OPTIONS,
  WORKFLOW_TASK_STATUS_OPTIONS,
  WORKER_STATUS_OPTIONS,
  aggregateDashboardCounts,
  canApproveRejectTask,
  defaultDraftSnapshot,
  emptyDashboardCounts,
  isPublishedImmutable,
  redactWorkflowMetadata,
  unwrapEdgeData,
  unwrapWorkflowList,
  workflowApi,
  workflowErrMessage,
} from "@/lib/edge/workflow";
import {
  hasAnyEdgePermission,
  hasEdgePermission,
} from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type {
  WorkflowDefinitionRecord,
  WorkflowHistoryEntry,
  WorkflowHumanTaskRecord,
  WorkflowInstanceRecord,
  WorkflowStepRecord,
  WorkflowWorkerRecord,
} from "@/types/edge-workflow";

type TabId =
  | "dashboard"
  | "definitions"
  | "instances"
  | "tasks"
  | "workers";

const TABS: { id: TabId; label: string; permissions: string[] }[] = [
  {
    id: "dashboard",
    label: "Tableau de bord",
    permissions: ["platform:workflow:read"],
  },
  {
    id: "definitions",
    label: "Définitions",
    permissions: ["platform:workflow_definition:read"],
  },
  {
    id: "instances",
    label: "Instances",
    permissions: ["platform:workflow:read"],
  },
  {
    id: "tasks",
    label: "Tâches",
    permissions: ["platform:workflow_task:read"],
  },
  {
    id: "workers",
    label: "Workers",
    permissions: ["platform:workflow:read"],
  },
];

const LIMIT = 20;

const WF_SECTION_IDS = TABS.map((t) => t.id) as TabId[];

const WF_STUDIO_GROUPS: { title: string; itemIds: TabId[] }[] = [
  { title: "Vue d’ensemble", itemIds: ["dashboard"] },
  { title: "Définitions", itemIds: ["definitions"] },
  { title: "Exécution", itemIds: ["instances", "tasks", "workers"] },
];

function unwrapArrayOrList<T>(payload: unknown): T[] {
  const raw = unwrapEdgeData<T[] | { items?: T[] }>(payload);
  if (Array.isArray(raw)) return raw;
  return raw?.items ?? [];
}

export default function WorkflowOperationsPage() {
  return (
    <Suspense fallback={<WorkflowLoading />}>
      <WorkflowOperationsStudio />
    </Suspense>
  );
}

function WorkflowOperationsStudio() {
  const { permissions, isLoading: platformLoading } = useEdgePlatform();
  const queryClient = useQueryClient();

  const canReadAny = useMemo(
    () => TABS.some((t) => hasAnyEdgePermission(permissions, t.permissions)),
    [permissions],
  );

  const [tab, setTab] = useStudioSectionParam<TabId>("dashboard", WF_SECTION_IDS);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [offset, setOffset] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const [taskReason, setTaskReason] = useState<Record<string, string>>({});
  const [assignTo, setAssignTo] = useState<Record<string, string>>({});
  const [defFormOpen, setDefFormOpen] = useState(false);

  const [defForm, setDefForm] = useState({
    code: "",
    name: "",
    description: "",
    domain: "provisioning",
  });

  useEffect(() => {
    const allowed = TABS.find((t) =>
      hasAnyEdgePermission(permissions, t.permissions),
    )?.id;
    if (
      allowed &&
      !hasAnyEdgePermission(
        permissions,
        TABS.find((t) => t.id === tab)?.permissions ?? [],
      )
    ) {
      setTab(allowed);
    }
  }, [permissions, tab]);

  const canPublishDef = hasEdgePermission(
    permissions,
    "platform:workflow_definition:publish",
  );
  const canAssignTask = hasEdgePermission(
    permissions,
    "platform:workflow_task:assign",
  );
  const canApproveTask = hasEdgePermission(
    permissions,
    "platform:workflow_task:approve",
  );
  const canRejectTask = hasEdgePermission(
    permissions,
    "platform:workflow_task:reject",
  );

  const resetOffset = () => setOffset(0);

  const instancesDashQuery = useQuery({
    queryKey: ["edge", "workflows", "instances", "dashboard"],
    queryFn: () => workflowApi.listInstances({ limit: 100, offset: 0 }),
    enabled:
      canReadAny &&
      tab === "dashboard" &&
      hasEdgePermission(permissions, "platform:workflow:read"),
  });

  const deadLettersQuery = useQuery({
    queryKey: ["edge", "workflows", "dead-letters"],
    queryFn: () => workflowApi.listDeadLetters({ limit: 1, offset: 0 }),
    enabled:
      canReadAny &&
      tab === "dashboard" &&
      hasEdgePermission(permissions, "platform:workflow:read"),
    retry: false,
  });

  const recentActivityQuery = useQuery({
    queryKey: ["edge", "workflows", "recent-activity"],
    queryFn: async () => {
      const list = unwrapWorkflowList<WorkflowInstanceRecord>(
        instancesDashQuery.data,
      );
      const first = list.items[0];
      if (!first) return { items: [] as WorkflowHistoryEntry[], total: 0 };
      const hist = await workflowApi.listHistory(first.id, {
        limit: 10,
        offset: 0,
      });
      return unwrapWorkflowList<WorkflowHistoryEntry>(hist);
    },
    enabled:
      canReadAny &&
      tab === "dashboard" &&
      Boolean(instancesDashQuery.data) &&
      hasEdgePermission(permissions, "platform:workflow:read"),
  });

  const definitionsQuery = useQuery({
    queryKey: ["edge", "workflows", "definitions", { q, status, offset }],
    queryFn: () =>
      workflowApi.listDefinitions({
        q: q || undefined,
        status: status || undefined,
        limit: LIMIT,
        offset,
      }),
    enabled:
      canReadAny &&
      tab === "definitions" &&
      hasEdgePermission(permissions, "platform:workflow_definition:read"),
  });

  const instancesQuery = useQuery({
    queryKey: ["edge", "workflows", "instances", { q, status, offset }],
    queryFn: () =>
      workflowApi.listInstances({
        q: q || undefined,
        status: status || undefined,
        limit: LIMIT,
        offset,
      }),
    enabled:
      canReadAny &&
      tab === "instances" &&
      hasEdgePermission(permissions, "platform:workflow:read"),
  });

  const tasksQuery = useQuery({
    queryKey: ["edge", "workflows", "tasks", { status, offset }],
    queryFn: () =>
      workflowApi.listTasks({
        status: status || undefined,
        limit: LIMIT,
        offset,
      }),
    enabled:
      canReadAny &&
      tab === "tasks" &&
      hasEdgePermission(permissions, "platform:workflow_task:read"),
  });

  const workersQuery = useQuery({
    queryKey: ["edge", "workflows", "workers", { status, offset }],
    queryFn: () =>
      workflowApi.listWorkers({
        status: status || undefined,
        limit: LIMIT,
        offset,
      }),
    enabled:
      canReadAny &&
      tab === "workers" &&
      hasEdgePermission(permissions, "platform:workflow:read"),
    retry: false,
  });

  const workerLeasesQuery = useQuery({
    queryKey: ["edge", "workflows", "worker-leases"],
    queryFn: async () => {
      const list = unwrapWorkflowList<WorkflowInstanceRecord>(
        await workflowApi.listInstances({
          status: "RUNNING",
          limit: 20,
          offset: 0,
        }),
      );
      const leases: Array<{
        workerId: string;
        stepId: string;
        stepKey: string;
        workflowId: string;
        leaseExpiresAt: string | null;
        status: string;
      }> = [];
      for (const wf of list.items) {
        const steps = unwrapArrayOrList<WorkflowStepRecord>(
          await workflowApi.listSteps(wf.id),
        );
        for (const step of steps) {
          if (step.ownerWorkerId) {
            leases.push({
              workerId: step.ownerWorkerId,
              stepId: step.id,
              stepKey: step.stepKey,
              workflowId: wf.id,
              leaseExpiresAt: step.leaseExpiresAt,
              status: step.status,
            });
          }
        }
      }
      return leases;
    },
    enabled:
      canReadAny &&
      tab === "workers" &&
      hasEdgePermission(permissions, "platform:workflow:read"),
    retry: false,
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ["edge", "workflows"] });
  };

  const createDefinition = useMutation({
    mutationFn: () =>
      workflowApi.createDefinition({
        code: defForm.code.trim(),
        name: defForm.name.trim(),
        description: defForm.description.trim() || undefined,
        domain: defForm.domain.trim() || "provisioning",
        snapshot: defaultDraftSnapshot(),
      }),
    onSuccess: async () => {
      setFormError(null);
      setDefForm({
        code: "",
        name: "",
        description: "",
        domain: "provisioning",
      });
      setDefFormOpen(false);
      await invalidate();
    },
    onError: (err) => setFormError(workflowErrMessage(err)),
  });

  const validateDefinition = useMutation({
    mutationFn: (id: string) => workflowApi.validateDefinition(id),
    onSuccess: async () => {
      setFormError(null);
      await invalidate();
    },
    onError: (err) => setFormError(workflowErrMessage(err)),
  });

  const publishDefinition = useMutation({
    mutationFn: (id: string) => workflowApi.publishDefinition(id),
    onSuccess: async () => {
      setFormError(null);
      await invalidate();
    },
    onError: (err) => setFormError(workflowErrMessage(err)),
  });

  const deprecateDefinition = useMutation({
    mutationFn: (id: string) =>
      workflowApi.deprecateDefinition(id, {
        reason: "Dépréciée depuis la console",
      }),
    onSuccess: async () => {
      setFormError(null);
      await invalidate();
    },
    onError: (err) => setFormError(workflowErrMessage(err)),
  });

  const assignTask = useMutation({
    mutationFn: ({ id, assignee }: { id: string; assignee: string }) =>
      workflowApi.assignTask(id, { assignee }),
    onSuccess: async () => {
      setFormError(null);
      await invalidate();
    },
    onError: (err) => setFormError(workflowErrMessage(err)),
  });

  const approveTask = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      workflowApi.approveTask(id, { reason }),
    onSuccess: async () => {
      setFormError(null);
      await invalidate();
    },
    onError: (err) => setFormError(workflowErrMessage(err)),
  });

  const rejectTask = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      workflowApi.rejectTask(id, { reason }),
    onSuccess: async () => {
      setFormError(null);
      await invalidate();
    },
    onError: (err) => setFormError(workflowErrMessage(err)),
  });

  const studioGroups: StudioSectionGroup[] = useMemo(() => {
    return WF_STUDIO_GROUPS.map((g) => ({
      title: g.title,
      items: g.itemIds
        .filter((id) => {
          const t = TABS.find((x) => x.id === id);
          return t
            ? hasAnyEdgePermission(permissions, t.permissions)
            : false;
        })
        .map((id) => {
          const t = TABS.find((x) => x.id === id)!;
          return { id: t.id, label: t.label };
        }),
    })).filter((g) => g.items.length > 0);
  }, [permissions]);

  if (platformLoading) return <WorkflowLoading />;
  if (!canReadAny) {
    return (
      <WorkflowForbidden description="Les opérations de workflow nécessitent platform:workflow:read, platform:workflow_definition:read ou platform:workflow_task:read." />
    );
  }

  const dashInstances = unwrapWorkflowList<WorkflowInstanceRecord>(
    instancesDashQuery.data,
  );
  const deadLetterTotal = deadLettersQuery.isError
    ? 0
    : unwrapWorkflowList(deadLettersQuery.data).total;
  const dashCounts =
    tab === "dashboard"
      ? aggregateDashboardCounts(dashInstances.items, deadLetterTotal)
      : emptyDashboardCounts();

  const onCreateDefinition = (e: FormEvent) => {
    e.preventDefault();
    if (!defForm.code.trim() || !defForm.name.trim()) {
      setFormError("Le code et le nom sont obligatoires.");
      return;
    }
    createDefinition.mutate();
  };

  return (
    <EdgeStudioShell
      title="Espace workflows"
      description="Définitions de workflow, instances en cours, tâches en attente d’une personne et workers."
      groups={studioGroups}
      section={tab}
      onSectionChange={(id) => {
        setTab(id as TabId);
        setQ("");
        setStatus("");
        resetOffset();
        setFormError(null);
      }}
      actions={
        formError ? (
          <p className="type-sm text-[var(--danger)]" role="alert">
            {formError}
          </p>
        ) : null
      }
    >
      {tab === "dashboard" ? (
        <section className="space-y-[var(--space-4)]" aria-label="Tableau de bord">
          {instancesDashQuery.isLoading ? (
            <WorkflowLoading label="Chargement du tableau de bord…" />
          ) : instancesDashQuery.isError ? (
            <WorkflowError
              description={workflowErrMessage(instancesDashQuery.error)}
              onRetry={() => void instancesDashQuery.refetch()}
            />
          ) : (
            <>
              <div className="grid gap-[var(--space-3)] sm:grid-cols-2 lg:grid-cols-4">
                <WorkflowCountCard label="Actif" count={dashCounts.active} />
                <WorkflowCountCard label="En cours" count={dashCounts.running} />
                <WorkflowCountCard
                  label="En attente d’approbation"
                  count={dashCounts.waitingApproval}
                />
                <WorkflowCountCard
                  label="Relance en attente"
                  count={dashCounts.retryPending}
                />
                <WorkflowCountCard label="Échec" count={dashCounts.failed} />
                <WorkflowCountCard
                  label="Compensation"
                  count={dashCounts.compensating}
                />
                <WorkflowCountCard
                  label="Lettre morte"
                  count={dashCounts.deadLetter}
                />
                <WorkflowCountCard
                  label="Délai dépassé"
                  count={dashCounts.timedOut}
                />
              </div>

              <div className="space-y-[var(--space-3)]">
                <h2 className="type-md font-semibold">Activité récente</h2>
                {recentActivityQuery.isLoading ? (
                  <WorkflowLoading label="Chargement de l’activité…" />
                ) : (recentActivityQuery.data?.items.length ?? 0) === 0 &&
                  dashInstances.items.length === 0 ? (
                  <WorkflowEmpty
                    title="Aucune activité de workflow"
                    description="Aucune instance ni historique pour l’instant. Créez une définition publiée et démarrez une instance le moment venu."
                  />
                ) : (
                  <WorkflowTableShell
                    headers={["Quand", "Action", "De → Vers", "Workflow", "Acteur"]}
                  >
                    {(recentActivityQuery.data?.items ?? []).map((h) => (
                      <tr
                        key={h.id}
                        className="border-t border-[var(--border)]"
                      >
                        <td className="px-3 py-2">
                          {formatWorkflowDate(h.createdAt)}
                        </td>
                        <td className="px-3 py-2">{h.action}</td>
                        <td className="px-3 py-2">
                          {h.fromStatus ?? "—"} → {h.toStatus ?? "—"}
                        </td>
                        <td className="px-3 py-2 font-mono type-xs">
                          {h.workflowId ? (
                            <Link
                              href={`/edge/provisioning/workflows/${h.workflowId}`}
                              className="text-[var(--primary)] underline"
                            >
                              {shortId(h.workflowId)}
                            </Link>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-3 py-2">{h.actorId}</td>
                      </tr>
                    ))}
                    {dashInstances.items.slice(0, 5).map((wf) => (
                      <tr
                        key={`wf-${wf.id}`}
                        className="border-t border-[var(--border)]"
                      >
                        <td className="px-3 py-2">
                          {formatWorkflowDate(wf.updatedAt)}
                        </td>
                        <td className="px-3 py-2">INSTANCE</td>
                        <td className="px-3 py-2">
                          <WorkflowStatusBadge status={wf.state} />
                        </td>
                        <td className="px-3 py-2 font-mono type-xs">
                          <Link
                            href={`/edge/provisioning/workflows/${wf.id}`}
                            className="text-[var(--primary)] underline"
                          >
                            {shortId(wf.id)}
                          </Link>
                        </td>
                        <td className="px-3 py-2">
                          {wf.initiatingActor ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </WorkflowTableShell>
                )}
              </div>
            </>
          )}
        </section>
      ) : null}

      {tab === "definitions" ? (
        <section className="space-y-[var(--space-4)]" aria-label="Définitions">
          <WorkflowFilters
            q={q}
            status={status}
            statusOptions={WORKFLOW_DEFINITION_STATUS_OPTIONS}
            onQChange={(v) => {
              setQ(v);
              resetOffset();
            }}
            onStatusChange={(v) => {
              setStatus(v);
              resetOffset();
            }}
            searchLabel="Rechercher des définitions"
          />

          <EdgePermissionGate
            permission="platform:workflow_definition:manage"
            fallback={null}
          >
            <div className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-4)]">
              <h2 className="type-sm font-semibold">Créer une définition brouillon</h2>
              <p className="type-xs text-[var(--text-muted)]">
                Utilise uniquement noop:checkpoint → noop:approve (pas de handlers P7.5+).
              </p>
              <Button
                size="sm"
                onClick={() => {
                  setFormError(null);
                  setDefFormOpen(true);
                }}
                data-testid="create-definition-open"
              >
                Créer une définition brouillon
              </Button>
            </div>
          </EdgePermissionGate>

          {definitionsQuery.isLoading ? (
            <WorkflowLoading label="Chargement des définitions…" />
          ) : definitionsQuery.isError ? (
            <WorkflowError
              description={workflowErrMessage(definitionsQuery.error)}
              onRetry={() => void definitionsQuery.refetch()}
            />
          ) : (
            (() => {
              const list =
                unwrapWorkflowList<WorkflowDefinitionRecord>(
                  definitionsQuery.data,
                );
              if (list.items.length === 0) {
                return (
                  <WorkflowEmpty
                    title="Aucune définition"
                    description="Créez une définition brouillon pour commencer."
                  />
                );
              }
              return (
                <>
                  <WorkflowTableShell
                    headers={[
                      "Code",
                      "Nom",
                      "Statut",
                      "Version",
                      "Mis à jour",
                      "Actions",
                    ]}
                  >
                    {list.items.map((def) => {
                      const immutable = isPublishedImmutable(
                        def.definitionStatus,
                      );
                      return (
                        <tr
                          key={def.id}
                          className="border-t border-[var(--border)]"
                        >
                          <td className="px-3 py-2">
                            <Link
                              href={`/edge/provisioning/workflows/definitions/${def.id}`}
                              className="font-medium text-[var(--primary)] underline"
                            >
                              {def.code}
                            </Link>
                          </td>
                          <td className="px-3 py-2">{def.name}</td>
                          <td className="px-3 py-2">
                            <WorkflowStatusBadge
                              status={def.definitionStatus}
                            />
                            {immutable ? (
                              <span className="ml-2 type-xs text-[var(--text-muted)]">
                                lecture seule
                              </span>
                            ) : null}
                          </td>
                          <td className="px-3 py-2 tabular-nums">
                            {def.version}
                          </td>
                          <td className="px-3 py-2">
                            {formatWorkflowDate(def.updatedAt)}
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex flex-wrap gap-1">
                              {!immutable && canPublishDef ? (
                                <>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={validateDefinition.isPending}
                                    onClick={() =>
                                      validateDefinition.mutate(def.id)
                                    }
                                  >
                                    Valider
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    disabled={publishDefinition.isPending}
                                    onClick={() =>
                                      publishDefinition.mutate(def.id)
                                    }
                                  >
                                    Publier
                                  </Button>
                                </>
                              ) : null}
                              {def.definitionStatus === "PUBLISHED" &&
                              canPublishDef ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={deprecateDefinition.isPending}
                                  onClick={() =>
                                    deprecateDefinition.mutate(def.id)
                                  }
                                >
                                  Déprécier
                                </Button>
                              ) : null}
                              {immutable &&
                              def.definitionStatus !== "PUBLISHED" ? (
                                <span className="type-xs text-[var(--text-muted)]">
                                  Immuable
                                </span>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </WorkflowTableShell>
                  <WorkflowPagination
                    offset={offset}
                    limit={LIMIT}
                    total={list.total}
                    onOffsetChange={setOffset}
                  />
                </>
              );
            })()
          )}
        </section>
      ) : null}

      {tab === "instances" ? (
        <section className="space-y-[var(--space-4)]" aria-label="Instances">
          <WorkflowFilters
            q={q}
            status={status}
            statusOptions={WORKFLOW_INSTANCE_STATUS_OPTIONS}
            onQChange={(v) => {
              setQ(v);
              resetOffset();
            }}
            onStatusChange={(v) => {
              setStatus(v);
              resetOffset();
            }}
            searchLabel="Rechercher des instances"
          />
          {instancesQuery.isLoading ? (
            <WorkflowLoading label="Chargement des instances…" />
          ) : instancesQuery.isError ? (
            <WorkflowError
              description={workflowErrMessage(instancesQuery.error)}
              onRetry={() => void instancesQuery.refetch()}
            />
          ) : (
            (() => {
              const list = unwrapWorkflowList<WorkflowInstanceRecord>(
                instancesQuery.data,
              );
              if (list.items.length === 0) {
                return (
                  <WorkflowEmpty
                    title="Aucune instance"
                    description="Aucune instance de workflow ne correspond aux filtres actuels."
                  />
                );
              }
              return (
                <>
                  <WorkflowTableShell
                    headers={[
                      "ID",
                      "Type",
                      "État",
                      "Version de la déf.",
                      "P7.1",
                      "P7.3",
                      "Mis à jour",
                    ]}
                  >
                    {list.items.map((wf) => (
                      <tr
                        key={wf.id}
                        className="border-t border-[var(--border)]"
                      >
                        <td className="px-3 py-2 font-mono type-xs">
                          <Link
                            href={`/edge/provisioning/workflows/${wf.id}`}
                            className="text-[var(--primary)] underline"
                          >
                            {shortId(wf.id)}
                          </Link>
                        </td>
                        <td className="px-3 py-2">{wf.workflowType}</td>
                        <td className="px-3 py-2">
                          <WorkflowStatusBadge status={wf.state} />
                        </td>
                        <td className="px-3 py-2 tabular-nums">
                          {wf.definitionVersion}
                        </td>
                        <td className="px-3 py-2 font-mono type-xs">
                          {wf.provisioningRequestId ? (
                            <Link
                              href={`/edge/provisioning-requests/${wf.provisioningRequestId}`}
                              className="text-[var(--primary)] underline"
                            >
                              {shortId(wf.provisioningRequestId)}
                            </Link>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-3 py-2 font-mono type-xs">
                          {wf.placementDecisionId ? (
                            <Link
                              href={`/edge/provisioning/capacity/decisions/${wf.placementDecisionId}`}
                              className="text-[var(--primary)] underline"
                            >
                              {shortId(wf.placementDecisionId)}
                            </Link>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-3 py-2">
                          {formatWorkflowDate(wf.updatedAt)}
                        </td>
                      </tr>
                    ))}
                  </WorkflowTableShell>
                  <WorkflowPagination
                    offset={offset}
                    limit={LIMIT}
                    total={list.total}
                    onOffsetChange={setOffset}
                  />
                </>
              );
            })()
          )}
        </section>
      ) : null}

      {tab === "tasks" ? (
        <section className="space-y-[var(--space-4)]" aria-label="Tâches">
          <WorkflowFilters
            q={q}
            status={status}
            statusOptions={WORKFLOW_TASK_STATUS_OPTIONS}
            onQChange={(v) => {
              setQ(v);
              resetOffset();
            }}
            onStatusChange={(v) => {
              setStatus(v);
              resetOffset();
            }}
            searchLabel="Rechercher des tâches"
          />
          {tasksQuery.isLoading ? (
            <WorkflowLoading label="Chargement des tâches…" />
          ) : tasksQuery.isError ? (
            <WorkflowError
              description={workflowErrMessage(tasksQuery.error)}
              onRetry={() => void tasksQuery.refetch()}
            />
          ) : (
            (() => {
              const list = unwrapWorkflowList<WorkflowHumanTaskRecord>(
                tasksQuery.data,
              );
              if (list.items.length === 0) {
                return (
                  <WorkflowEmpty
                    title="Aucune tâche en attente"
                    description="Aucune tâche humaine ne correspond aux filtres actuels."
                  />
                );
              }
              return (
                <>
                  <WorkflowTableShell
                    headers={[
                      "Tâche",
                      "Type",
                      "Statut",
                      "Responsable",
                      "Échéance",
                      "Workflow",
                      "Actions",
                    ]}
                  >
                    {list.items.map((task) => {
                      const actionable = canApproveRejectTask(task.status);
                      const reason = taskReason[task.id] ?? "";
                      return (
                        <tr
                          key={task.id}
                          className="border-t border-[var(--border)] align-top"
                        >
                          <td className="px-3 py-2 font-mono type-xs">
                            <Link
                              href={`/edge/provisioning/workflows/tasks/${task.id}`}
                              className="text-[var(--primary)] underline"
                            >
                              {shortId(task.id)}
                            </Link>
                          </td>
                          <td className="px-3 py-2">{task.taskType}</td>
                          <td className="px-3 py-2">
                            <WorkflowStatusBadge status={task.status} />
                          </td>
                          <td className="px-3 py-2">
                            {task.assignee ?? "—"}
                          </td>
                          <td className="px-3 py-2">
                            {formatWorkflowDate(task.dueAt)}
                          </td>
                          <td className="px-3 py-2 font-mono type-xs">
                            <Link
                              href={`/edge/provisioning/workflows/${task.workflowId}`}
                              className="text-[var(--primary)] underline"
                            >
                              {shortId(task.workflowId)}
                            </Link>
                          </td>
                          <td className="px-3 py-2">
                            {actionable ? (
                              <div className="flex min-w-[14rem] flex-col gap-2">
                                {canAssignTask ? (
                                  <div className="flex gap-1">
                                    <input
                                      className={fieldControlClass}
                                      placeholder="Responsable"
                                      aria-label={`Responsable pour ${task.id}`}
                                      value={assignTo[task.id] ?? ""}
                                      onChange={(e) =>
                                        setAssignTo((m) => ({
                                          ...m,
                                          [task.id]: e.target.value,
                                        }))
                                      }
                                    />
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      disabled={
                                        assignTask.isPending ||
                                        !(assignTo[task.id] ?? "").trim()
                                      }
                                      onClick={() =>
                                        assignTask.mutate({
                                          id: task.id,
                                          assignee: (assignTo[task.id] ?? "").trim(),
                                        })
                                      }
                                    >
                                      Affecter
                                    </Button>
                                  </div>
                                ) : null}
                                <textarea
                                  className={fieldControlClass}
                                  rows={2}
                                  placeholder="Motif de la décision (obligatoire pour rejeter)"
                                  aria-label={`Motif pour ${task.id}`}
                                  value={reason}
                                  onChange={(e) =>
                                    setTaskReason((m) => ({
                                      ...m,
                                      [task.id]: e.target.value,
                                    }))
                                  }
                                />
                                <div className="flex flex-wrap gap-1">
                                  {canApproveTask ? (
                                    <Button
                                      type="button"
                                      size="sm"
                                      disabled={approveTask.isPending}
                                      onClick={() =>
                                        approveTask.mutate({
                                          id: task.id,
                                          reason: reason.trim() || undefined,
                                        })
                                      }
                                    >
                                      Approuver
                                    </Button>
                                  ) : null}
                                  {canRejectTask ? (
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      disabled={
                                        rejectTask.isPending || !reason.trim()
                                      }
                                      onClick={() => {
                                        if (!reason.trim()) {
                                          setFormError(
                                            "Le rejet exige un motif.",
                                          );
                                          return;
                                        }
                                        rejectTask.mutate({
                                          id: task.id,
                                          reason: reason.trim(),
                                        });
                                      }}
                                    >
                                      Rejeter
                                    </Button>
                                  ) : null}
                                </div>
                              </div>
                            ) : (
                              <span className="type-xs text-[var(--text-muted)]">
                                {task.decisionReason ?? "Aucune action"}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </WorkflowTableShell>
                  <WorkflowPagination
                    offset={offset}
                    limit={LIMIT}
                    total={list.total}
                    onOffsetChange={setOffset}
                  />
                </>
              );
            })()
          )}
        </section>
      ) : null}

      {tab === "workers" ? (
        <section className="space-y-[var(--space-4)]" aria-label="Workers">
          <WorkflowFilters
            q={q}
            status={status}
            statusOptions={WORKER_STATUS_OPTIONS}
            onQChange={(v) => {
              setQ(v);
              resetOffset();
            }}
            onStatusChange={(v) => {
              setStatus(v);
              resetOffset();
            }}
            searchLabel="Rechercher des workers"
          />
          {workersQuery.isLoading ? (
            <WorkflowLoading label="Chargement des workers…" />
          ) : workersQuery.isError ? (
            <WorkflowEmpty
              title="Registre des workers indisponible"
              description="La liste des workers n’est pas disponible. La propriété des baux des étapes en cours est affichée ci-dessous lorsqu’elle existe."
            />
          ) : (
            (() => {
              const list = unwrapWorkflowList<WorkflowWorkerRecord>(
                workersQuery.data,
              );
              if (list.items.length === 0) {
                return (
                  <WorkflowEmpty
                    title="Aucun worker enregistré"
                    description="Aucun worker n’a encore envoyé de signal de vie. Les baux d’étapes actifs apparaissent ci-dessous lorsqu’ils sont réservés."
                  />
                );
              }
              return (
                <>
                  <WorkflowTableShell
                    headers={[
                      "ID du worker",
                      "Identité",
                      "Statut",
                      "Version",
                      "Dernier signal de vie",
                      "Métadonnées",
                    ]}
                  >
                    {list.items.map((w) => {
                      const safeMeta = redactWorkflowMetadata(w.metadata);
                      return (
                        <tr
                          key={w.id}
                          className="border-t border-[var(--border)]"
                        >
                          <td className="px-3 py-2 font-mono type-xs">
                            {w.workerId}
                          </td>
                          <td className="px-3 py-2">{w.identity}</td>
                          <td className="px-3 py-2">
                            <WorkflowStatusBadge status={w.status} />
                          </td>
                          <td className="px-3 py-2">{w.workerVersion}</td>
                          <td className="px-3 py-2">
                            {formatWorkflowDate(w.lastHeartbeatAt)}
                          </td>
                          <td className="px-3 py-2 font-mono type-xs">
                            {JSON.stringify(safeMeta)}
                          </td>
                        </tr>
                      );
                    })}
                  </WorkflowTableShell>
                  <WorkflowPagination
                    offset={offset}
                    limit={LIMIT}
                    total={list.total}
                    onOffsetChange={setOffset}
                  />
                </>
              );
            })()
          )}

          <div className="space-y-[var(--space-2)]">
            <h2 className="type-md font-semibold">Baux en cours</h2>
            {workerLeasesQuery.isLoading ? (
              <WorkflowLoading label="Chargement des baux…" />
            ) : (workerLeasesQuery.data?.length ?? 0) === 0 ? (
              <WorkflowEmpty
                title="Aucun bail actif"
                description="Aucune étape réservée par un worker parmi les instances RUNNING récentes."
              />
            ) : (
              <WorkflowTableShell
                headers={[
                  "Worker",
                  "Étape",
                  "Workflow",
                  "Statut",
                  "Expiration du bail",
                ]}
              >
                {(workerLeasesQuery.data ?? []).map((lease) => (
                  <tr
                    key={`${lease.stepId}-${lease.workerId}`}
                    className="border-t border-[var(--border)]"
                  >
                    <td className="px-3 py-2 font-mono type-xs">
                      {lease.workerId}
                    </td>
                    <td className="px-3 py-2">
                      {lease.stepKey}{" "}
                      <span className="font-mono type-xs text-[var(--text-muted)]">
                        ({shortId(lease.stepId)})
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono type-xs">
                      <Link
                        href={`/edge/provisioning/workflows/${lease.workflowId}`}
                        className="text-[var(--primary)] underline"
                      >
                        {shortId(lease.workflowId)}
                      </Link>
                    </td>
                    <td className="px-3 py-2">
                      <WorkflowStatusBadge status={lease.status} />
                    </td>
                    <td className="px-3 py-2">
                      {formatWorkflowDate(lease.leaseExpiresAt)}
                    </td>
                  </tr>
                ))}
              </WorkflowTableShell>
            )}
          </div>
        </section>
      ) : null}

      {/* Modal form lives outside the section conditionals so draft state
          survives section changes (cf. administrators studio). */}
      <EdgePermissionGate
        permission="platform:workflow_definition:manage"
        fallback={null}
      >
        <EdgeFormModal
          open={defFormOpen}
          onOpenChange={setDefFormOpen}
          title="Créer une définition brouillon"
          onSubmit={onCreateDefinition}
          submitting={createDefinition.isPending}
          submitLabel="Créer un brouillon"
          error={formError}
          testId="create-definition-form"
        >
          <div className="grid gap-[var(--space-3)] md:grid-cols-2">
            <input
              className={fieldControlClass}
              placeholder="Code"
              value={defForm.code}
              onChange={(e) =>
                setDefForm((f) => ({ ...f, code: e.target.value }))
              }
              aria-label="Code de la définition"
              required
            />
            <input
              className={fieldControlClass}
              placeholder="Nom"
              value={defForm.name}
              onChange={(e) =>
                setDefForm((f) => ({ ...f, name: e.target.value }))
              }
              aria-label="Nom de la définition"
              required
            />
            <input
              className={fieldControlClass}
              placeholder="Description"
              value={defForm.description}
              onChange={(e) =>
                setDefForm((f) => ({ ...f, description: e.target.value }))
              }
              aria-label="Description de la définition"
            />
            <input
              className={fieldControlClass}
              placeholder="Domaine"
              value={defForm.domain}
              onChange={(e) =>
                setDefForm((f) => ({ ...f, domain: e.target.value }))
              }
              aria-label="Domaine de la définition"
            />
          </div>
          <WorkflowDependencyGraph
            steps={defaultDraftSnapshot().steps}
            label="Graphe de dépendances du brouillon"
          />
        </EdgeFormModal>
      </EdgePermissionGate>
    </EdgeStudioShell>
  );
}
