"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  EdgeStudioShell,
  useStudioSectionParam,
  type StudioSectionGroup,
} from "@/components/edge/studio";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeForbiddenState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { edgeApi } from "@/lib/api/edge";
import {
  hasAnyEdgePermission,
  hasEdgePermission,
} from "@/lib/edge/permissions";
import {
  buildWorkflowJourneyTimeline,
  formatWhen,
  isOpenWorkStatus,
  isOverdueDueAt,
  isPendingApprovalTask,
  matchesStatusFilter,
  matchesWorkQuery,
  resolveSubscriptionApprovalTarget,
  shortId,
  summarizeExecutionContext,
  unwrapListItems,
  unwrapListTotal,
  WORK_HUB_SECTION_IDS,
  WORK_JOURNEY_TEMPLATES,
  type WorkHubSection,
  workHubHref,
  workflowStageTone,
} from "@/lib/edge/work-hub";
import { resolveOperationalAlertHref } from "@/lib/edge/alert-deep-link";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type { OperationalAlertRecord } from "@/types/edge-platform-operations";
import type {
  WorkflowCheckpointRecord,
  WorkflowCompensationRecord,
  WorkflowHistoryEntry,
  WorkflowHumanTaskRecord,
  WorkflowInstanceRecord,
  WorkflowStepRecord,
} from "@/types/edge-workflow";
import { fieldControlClass } from "@/components/ui/field-control";
import { Select } from "@/components/ui/form";
import { cn } from "@/lib/utils";

type SalesApprovalRow = {
  id: string;
  status?: string;
  subjectType?: string;
  subjectId?: string;
  requestedBy?: string;
  createdAt?: string;
  decisionNotes?: string | null;
};

type OpsTaskRow = {
  id: string;
  title: string;
  status: string;
  priority?: string;
  assignedTo?: string | null;
  assignedTeam?: string | null;
  dueAt?: string | null;
  createdAt?: string;
};

type OpsExceptionRow = {
  id: string;
  title: string;
  status: string;
  scope?: string;
  ownerId?: string;
  expiresAt?: string;
  createdAt?: string;
};

type TenantExceptionRow = {
  id: string;
  exceptionType?: string;
  description?: string;
  status?: string;
  tenantRegistryId?: string;
  createdAt?: string;
};

type AuditRow = Record<string, unknown>;

type SubscriptionApprovalRow = {
  id: string;
  subscriptionId?: string | null;
  changeRequestId?: string | null;
  approvalType?: string;
  status?: string;
  requestedBy?: string | null;
  createdAt?: string;
};

type OpsChangeRow = {
  id: string;
  title?: string;
  status: string;
  changeType?: string;
  requestedBy?: string;
  createdAt?: string;
};

const SECTION_GROUPS: StudioSectionGroup[] = [
  {
    title: "Coordination",
    items: [
      { id: "overview", label: "Vue d’ensemble" },
      { id: "journeys", label: "Parcours" },
      { id: "workflows", label: "Workflows" },
      { id: "actions", label: "Centre d’actions" },
      { id: "approvals", label: "Approbations" },
    ],
  },
  {
    title: "Signaux",
    items: [
      { id: "exceptions", label: "Exceptions" },
      { id: "activity", label: "Activité" },
      { id: "notifications", label: "Notifications" },
    ],
  },
];

function DomainChip({ label }: { label: string }) {
  return (
    <span className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-2)] px-1.5 py-0.5 type-xs text-[var(--text-secondary)]">
      {label}
    </span>
  );
}

function CountTile({
  label,
  value,
  href,
  unavailable,
}: {
  label: string;
  value: number | null;
  href?: string;
  unavailable?: boolean;
}) {
  const body = (
    <div
      className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-[var(--space-3)]"
      data-testid={`work-kpi-${label.toLowerCase().replace(/\s+/g, "-")}`}
    >
      <p className="type-xs text-[var(--text-secondary)]">{label}</p>
      <p className="type-lg font-semibold tabular-nums text-[var(--text-primary)]">
        {unavailable ? "Indisponible" : value == null ? "—" : value}
      </p>
    </div>
  );
  if (!href) return body;
  return (
    <Link href={href} className="block transition-opacity hover:opacity-90">
      {body}
    </Link>
  );
}

function RowTable({
  headers,
  children,
  empty,
  caption,
}: {
  headers: string[];
  children: ReactNode;
  empty?: boolean;
  caption?: string;
}) {
  if (empty) return null;
  return (
    <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--border)]">
      <table className="w-full min-w-[40rem] text-left type-sm">
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <thead className="border-b border-[var(--border)] bg-[var(--surface-2)]">
          <tr>
            {headers.map((h) => (
              <th
                key={h}
                scope="col"
                className="px-[var(--space-3)] py-[var(--space-2)] font-medium text-[var(--text-secondary)]"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border)]">{children}</tbody>
      </table>
    </div>
  );
}

function WorkFilters({
  q,
  status,
  statusOptions,
  onQ,
  onStatus,
  createdAfter,
  onCreatedAfter,
  testId,
}: {
  q: string;
  status: string;
  statusOptions: string[];
  onQ: (v: string) => void;
  onStatus: (v: string) => void;
  createdAfter?: string;
  onCreatedAfter?: (v: string) => void;
  testId: string;
}) {
  const searchId = `${testId}-search`;
  const statusId = `${testId}-status`;
  const createdId = `${testId}-created-after`;
  return (
    <div
      className="flex flex-wrap items-end gap-[var(--space-2)]"
      data-testid={testId}
      role="search"
      aria-label="Filtrer les éléments de travail"
    >
      <label htmlFor={searchId} className="type-xs text-[var(--text-secondary)]">
        Rechercher
        <input
          id={searchId}
          className={cn(fieldControlClass, "mt-1 min-w-[12rem]")}
          value={q}
          onChange={(e) => onQ(e.target.value)}
          placeholder="Filtrer les lignes visibles…"
          autoComplete="off"
        />
      </label>
      <label htmlFor={statusId} className="type-xs text-[var(--text-secondary)]">
        Statut
        <Select
          id={statusId}
          className={cn(fieldControlClass, "mt-1")}
          value={status}
          onChange={(e) => onStatus(e.target.value)}
        >
          {statusOptions.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </Select>
      </label>
      {onCreatedAfter ? (
        <label
          htmlFor={createdId}
          className="type-xs text-[var(--text-secondary)]"
        >
          Créé après le
          <input
            id={createdId}
            type="date"
            className={cn(fieldControlClass, "mt-1")}
            value={createdAfter?.slice(0, 10) ?? ""}
            onChange={(e) => {
              const day = e.target.value;
              onCreatedAfter(
                day ? new Date(`${day}T00:00:00.000Z`).toISOString() : "",
              );
            }}
          />
        </label>
      ) : null}
    </div>
  );
}

function StageRail({ steps }: { steps: WorkflowStepRecord[] }) {
  if (!steps.length) {
    return (
      <EdgeEmptyState
        title="Aucune étape renvoyée"
        description="La liste d’étapes de référence est vide pour cette instance."
      />
    );
  }
  return (
    <ol
      className="space-y-[var(--space-2)]"
      data-testid="work-workflow-stages"
    >
      {steps
        .slice()
        .sort((a, b) => (a.executionOrder ?? 0) - (b.executionOrder ?? 0))
        .map((s) => {
          const tone = workflowStageTone(String(s.status));
          return (
            <li
              key={s.id}
              className="flex flex-wrap items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border)] px-[var(--space-3)] py-[var(--space-2)]"
              data-stage-tone={tone}
            >
              <StatusBadge status={String(s.status)} />
              <span className="font-mono type-xs">{s.stepKey}</span>
              <span className="type-xs text-[var(--text-secondary)]">
                {s.stepType} · tentatives {s.attemptCount}/{s.maxAttempts}
              </span>
              {s.errorClass ? (
                <span className="type-xs text-[var(--danger)]">{s.errorClass}</span>
              ) : null}
            </li>
          );
        })}
    </ol>
  );
}

export function EdgeWorkHub() {
  const qc = useQueryClient();
  const {
    me,
    permissions,
    activeVerticalId,
    chromeMode,
    contextSwitchStatus,
    isContextSwitching,
  } = useEdgePlatform();
  const [section, setSection] = useStudioSectionParam<WorkHubSection>(
    "overview",
    WORK_HUB_SECTION_IDS,
  );
  const [decisionNotes, setDecisionNotes] = useState("");
  const [actingId, setActingId] = useState<string | null>(null);
  const [filterQ, setFilterQ] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [listOffset, setListOffset] = useState(0);
  const [assignmentFilter, setAssignmentFilter] = useState<
    "ALL" | "MINE" | "UNASSIGNED" | "OVERDUE" | "TEAM"
  >("ALL");
  const [createdAfter, setCreatedAfter] = useState("");
  const [inspectWorkflowId, setInspectWorkflowId] = useState<string | null>(
    null,
  );
  const PAGE_SIZE = 40;

  const scope = activeVerticalId ?? undefined;
  const canWorkflowRead = hasAnyEdgePermission(permissions, [
    "platform:workflow:read",
    "platform:workflow_task:read",
  ]);
  const canWorkflowTask = hasEdgePermission(
    permissions,
    "platform:workflow_task:read",
  );
  const canOpsTasks = hasAnyEdgePermission(permissions, [
    "platform:operations:tasks:read",
    "platform:operations:overview:read",
  ]);
  const canOpsExceptions = hasAnyEdgePermission(permissions, [
    "platform:operations:risks:read",
    "platform:operations:overview:read",
  ]);
  const canAlerts = hasEdgePermission(
    permissions,
    "platform:operations:alerts:read",
  );
  const canNotifDelivery = hasAnyEdgePermission(permissions, [
    "platform:operations:notifications:read",
    "platform:operations:overview:read",
  ]);
  const canSalesApprovals = hasEdgePermission(
    permissions,
    "platform:sales:governance:manage",
  );
  const canDecideSales = canSalesApprovals;
  const canSubApprovals = hasEdgePermission(
    permissions,
    "platform:subscriptions:manage_approvals",
  );
  const canDecideSubscription = hasEdgePermission(
    permissions,
    "platform:subscriptions:approve",
  );
  const canOpsChanges = hasAnyEdgePermission(permissions, [
    "platform:operations:changes:read",
    "platform:operations:overview:read",
  ]);
  const canDecideOpsChange = hasAnyEdgePermission(permissions, [
    "platform:operations:changes:approve",
    "platform:operations:changes:manage",
  ]);
  const canTenantExceptions = hasAnyEdgePermission(permissions, [
    "platform:tenant_management:exception:request",
    "platform:tenant_management:search",
  ]);
  const canRecon = hasAnyEdgePermission(permissions, [
    "platform:billing:reconciliation:execute",
    "platform:billing:read",
  ]);
  const canAudit = hasEdgePermission(permissions, "audit:read");
  const canApproveWorkflowTask = hasEdgePermission(
    permissions,
    "platform:workflow_task:approve",
  );
  const canAssignWorkflowTask = hasEdgePermission(
    permissions,
    "platform:workflow_task:assign",
  );
  const canAckAlert = hasEdgePermission(
    permissions,
    "platform:operations:alerts:manage",
  );
  const canRetryWorkflow = hasEdgePermission(
    permissions,
    "platform:workflow:retry",
  );
  const canRecoveryRead = hasAnyEdgePermission(permissions, [
    "platform:operations:recovery:read",
    "platform:operations:overview:read",
  ]);
  const canFlagOpsExceptions = hasEdgePermission(
    permissions,
    "platform:operations:risks:manage",
  );
  const canExpireTenantExceptions = hasEdgePermission(
    permissions,
    "platform:tenant_management:exception:approve",
  );
  const canResolveRecon = hasEdgePermission(
    permissions,
    "platform:billing:reconciliation:resolve",
  );

  const anyAccess =
    canWorkflowRead ||
    canOpsTasks ||
    canOpsExceptions ||
    canOpsChanges ||
    canRecoveryRead ||
    canAlerts ||
    canSalesApprovals ||
    canSubApprovals ||
    canTenantExceptions ||
    canRecon ||
    canAudit ||
    canNotifDelivery;

  const instancesQ = useQuery({
    queryKey: [
      "edge",
      "work",
      "workflows",
      "instances",
      activeVerticalId,
      filterStatus,
      filterQ,
      listOffset,
      createdAfter,
    ],
    enabled: canWorkflowRead && (section === "overview" || section === "workflows"),
    queryFn: () =>
      edgeApi.listWorkflowInstances({
        limit: PAGE_SIZE,
        offset: listOffset,
        verticalId: scope,
        status: filterStatus !== "ALL" ? filterStatus : undefined,
        q: filterQ.trim() || undefined,
        createdAfter: createdAfter || undefined,
      }),
  });

  const deadLettersQ = useQuery({
    queryKey: ["edge", "work", "workflows", "dead-letters", activeVerticalId],
    enabled: canWorkflowRead && (section === "overview" || section === "workflows"),
    queryFn: () => edgeApi.listWorkflowDeadLetters({ limit: 20 }),
  });

  const inspectStepsQ = useQuery({
    queryKey: ["edge", "work", "workflows", "steps", inspectWorkflowId],
    enabled: Boolean(inspectWorkflowId) && canWorkflowRead && section === "workflows",
    queryFn: () => edgeApi.listWorkflowSteps(inspectWorkflowId!),
  });

  const inspectHistoryQ = useQuery({
    queryKey: ["edge", "work", "workflows", "history", inspectWorkflowId],
    enabled: Boolean(inspectWorkflowId) && canWorkflowRead && section === "workflows",
    queryFn: () =>
      edgeApi.listWorkflowHistory(inspectWorkflowId!, { limit: 50 }),
  });

  const inspectCheckpointsQ = useQuery({
    queryKey: ["edge", "work", "workflows", "checkpoints", inspectWorkflowId],
    enabled: Boolean(inspectWorkflowId) && canWorkflowRead && section === "workflows",
    queryFn: () => edgeApi.listWorkflowCheckpoints(inspectWorkflowId!),
  });

  const inspectCompensationsQ = useQuery({
    queryKey: ["edge", "work", "workflows", "compensations", inspectWorkflowId],
    enabled: Boolean(inspectWorkflowId) && canWorkflowRead && section === "workflows",
    queryFn: () => edgeApi.listWorkflowCompensations(inspectWorkflowId!),
  });

  const recoveryQ = useQuery({
    queryKey: ["edge", "work", "recovery", activeVerticalId],
    enabled:
      canRecoveryRead &&
      (section === "overview" || section === "exceptions"),
    queryFn: () =>
      edgeApi.listRecoveryOperations({
        limit: 30,
        verticalId: scope,
      }),
  });

  const actionAssignment =
    section === "actions" ? assignmentFilter : "ALL";
  const workflowTasksQ = useQuery({
    queryKey: [
      "edge",
      "work",
      "workflow-tasks",
      activeVerticalId,
      actionAssignment,
      createdAfter,
    ],
    enabled:
      canWorkflowTask &&
      (section === "overview" ||
        section === "actions" ||
        section === "approvals"),
    queryFn: () =>
      edgeApi.listWorkflowTasks({
        limit: 40,
        verticalId: scope,
        assignee:
          actionAssignment === "MINE" && me?.id ? me.id : undefined,
        unassignedOnly: actionAssignment === "UNASSIGNED" ? true : undefined,
        dueBefore:
          actionAssignment === "OVERDUE"
            ? new Date().toISOString()
            : undefined,
        createdAfter:
          section === "actions" || section === "workflows"
            ? createdAfter || undefined
            : undefined,
      }),
  });

  const opsTasksQ = useQuery({
    queryKey: [
      "edge",
      "work",
      "ops-tasks",
      activeVerticalId,
      actionAssignment,
    ],
    enabled: canOpsTasks && (section === "overview" || section === "actions"),
    queryFn: () =>
      edgeApi.listOperationalTasks({
        limit: 40,
        verticalId: scope,
        teamOnly: actionAssignment === "TEAM" ? true : undefined,
      }),
  });

  const salesApprovalsQ = useQuery({
    queryKey: ["edge", "work", "sales-approvals", activeVerticalId],
    enabled:
      canSalesApprovals &&
      (section === "overview" || section === "approvals"),
    queryFn: () =>
      edgeApi.listSalesApprovals({
        status: "PENDING",
        verticalId: scope,
      }),
  });

  const subApprovalsQ = useQuery({
    queryKey: ["edge", "work", "subscription-approvals", activeVerticalId],
    enabled:
      canSubApprovals &&
      (section === "overview" || section === "approvals"),
    queryFn: () =>
      edgeApi.listSubscriptionApprovals({
        limit: 40,
        verticalId: scope,
      }),
  });

  const opsChangesQ = useQuery({
    queryKey: ["edge", "work", "ops-changes", activeVerticalId],
    enabled:
      canOpsChanges &&
      (section === "overview" || section === "approvals"),
    queryFn: () =>
      edgeApi.listChanges({
        limit: 40,
        status: "PENDING_APPROVAL",
        verticalId: scope,
      }),
  });

  const opsExceptionsQ = useQuery({
    queryKey: ["edge", "work", "ops-exceptions", activeVerticalId],
    enabled:
      canOpsExceptions &&
      (section === "overview" || section === "exceptions"),
    queryFn: () =>
      edgeApi.listOperationalExceptions({
        limit: 40,
        verticalId: scope,
      }),
  });

  const tenantExceptionsQ = useQuery({
    queryKey: ["edge", "work", "tenant-exceptions", activeVerticalId],
    enabled:
      canTenantExceptions &&
      (section === "overview" || section === "exceptions"),
    queryFn: () =>
      edgeApi.listTenantExceptions({
        limit: 40,
        verticalId: scope,
      }),
  });

  const reconExceptionsQ = useQuery({
    queryKey: ["edge", "work", "recon-exceptions"],
    enabled:
      canRecon &&
      chromeMode === "global" &&
      (section === "overview" || section === "exceptions"),
    queryFn: () => edgeApi.listReconciliationExceptions({ status: "OPEN" }),
  });

  const alertsQ = useQuery({
    queryKey: ["edge", "work", "alerts", activeVerticalId],
    enabled:
      canAlerts &&
      (section === "overview" || section === "notifications"),
    queryFn: () =>
      edgeApi.listOperationalAlerts({
        limit: 30,
        verticalId: scope,
      }),
  });

  const deliveriesQ = useQuery({
    queryKey: ["edge", "work", "notification-deliveries", activeVerticalId],
    enabled: canNotifDelivery && section === "notifications",
    queryFn: () =>
      edgeApi.listNotificationDeliveries({
        limit: 30,
        verticalId: scope,
      }),
  });

  const auditQ = useQuery({
    queryKey: ["edge", "work", "audit", activeVerticalId],
    enabled: canAudit && (section === "overview" || section === "activity"),
    queryFn: async () => {
      const { data } = await edgeApi.listAuditEvents({
        verticalId: scope,
      });
      return Array.isArray(data) ? data : [];
    },
  });

  const instances = unwrapListItems<WorkflowInstanceRecord>(instancesQ.data);
  const deadLetters = unwrapListItems(deadLettersQ.data);
  const inspectSteps = unwrapListItems<WorkflowStepRecord>(inspectStepsQ.data);
  const inspectHistory = unwrapListItems<WorkflowHistoryEntry>(
    inspectHistoryQ.data,
  );
  const inspectCheckpoints = unwrapListItems<WorkflowCheckpointRecord>(
    inspectCheckpointsQ.data,
  );
  const inspectCompensations = unwrapListItems<WorkflowCompensationRecord>(
    inspectCompensationsQ.data,
  );
  const inspectInstance =
    instances.find((w) => w.id === inspectWorkflowId) ?? null;
  const journeyTimeline = useMemo(
    () =>
      buildWorkflowJourneyTimeline({
        instance: inspectInstance,
        steps: inspectSteps,
        history: inspectHistory,
      }),
    [inspectInstance, inspectSteps, inspectHistory],
  );
  const recoveryOps = unwrapListItems<Record<string, unknown>>(recoveryQ.data);
  const workflowTasks = unwrapListItems<WorkflowHumanTaskRecord>(
    workflowTasksQ.data,
  );
  const opsTasks = unwrapListItems<OpsTaskRow>(opsTasksQ.data);
  const salesApprovals = unwrapListItems<SalesApprovalRow>(salesApprovalsQ.data);
  const subApprovals = unwrapListItems<SubscriptionApprovalRow>(
    subApprovalsQ.data,
  );
  const opsChanges = unwrapListItems<OpsChangeRow>(opsChangesQ.data);
  const opsExceptions = unwrapListItems<OpsExceptionRow>(opsExceptionsQ.data);
  const tenantExceptions = unwrapListItems<TenantExceptionRow>(
    tenantExceptionsQ.data,
  );
  const reconExceptions = unwrapListItems<Record<string, unknown>>(
    reconExceptionsQ.data,
  );
  const alerts = unwrapListItems<OperationalAlertRecord>(alertsQ.data).filter(
    (a) => isOpenWorkStatus(a.status),
  );
  const deliveries = unwrapListItems<Record<string, unknown>>(deliveriesQ.data);
  const auditRows = (auditQ.data ?? []) as AuditRow[];

  const openWorkflowTasks = workflowTasks.filter(
    (t) =>
      isOpenWorkStatus(String(t.status)) &&
      matchesStatusFilter(String(t.status), filterStatus) &&
      matchesWorkQuery(filterQ, [t.id, String(t.taskType), t.assignee]),
  );
  const pendingApprovalTasks = workflowTasks.filter((t) =>
    isPendingApprovalTask(String(t.status)),
  );
  const openOpsTasks = opsTasks.filter((t) => {
    if (!isOpenWorkStatus(t.status)) return false;
    if (!matchesStatusFilter(t.status, filterStatus)) return false;
    if (!matchesWorkQuery(filterQ, [t.title, t.assignedTo, t.id])) return false;
    if (section !== "actions") return true;
    if (assignmentFilter === "MINE" && me?.id) {
      return t.assignedTo === me.id;
    }
    if (assignmentFilter === "UNASSIGNED") {
      return !t.assignedTo;
    }
    if (assignmentFilter === "OVERDUE") {
      return isOverdueDueAt(t.dueAt);
    }
    if (assignmentFilter === "TEAM") {
      return Boolean(t.assignedTeam?.trim());
    }
    return true;
  });
  const filteredInstances = instances.filter(
    (w) =>
      matchesStatusFilter(String(w.state), filterStatus) &&
      matchesWorkQuery(filterQ, [
        w.id,
        w.workflowType,
        w.businessReference,
        w.currentStepKey,
        w.correlationId,
      ]),
  );

  const decideSales = useMutation({
    mutationFn: (input: {
      id: string;
      decision: "APPROVED" | "REJECTED" | "CHANGES_REQUESTED";
    }) =>
      edgeApi.decideSalesApproval(input.id, {
        decision: input.decision,
        decisionNotes: decisionNotes.trim() || null,
      }),
    onSuccess: async () => {
      setActingId(null);
      setDecisionNotes("");
      await qc.invalidateQueries({ queryKey: ["edge", "work", "sales-approvals"] });
    },
  });

  const decideWorkflowTask = useMutation({
    mutationFn: (input: { id: string; approve: boolean; reason?: string }) =>
      input.approve
        ? edgeApi.approveWorkflowTask(input.id, {
            reason: input.reason?.trim() || undefined,
          })
        : edgeApi.rejectWorkflowTask(input.id, {
            reason: input.reason?.trim() || "Rejeté depuis le centre de tâches",
          }),
    onSuccess: async () => {
      setActingId(null);
      await qc.invalidateQueries({ queryKey: ["edge", "work", "workflow-tasks"] });
    },
  });

  const decideSubscription = useMutation({
    mutationFn: async (input: {
      row: SubscriptionApprovalRow;
      approve: boolean;
    }) => {
      const target = resolveSubscriptionApprovalTarget(input.row);
      const note = decisionNotes.trim() || undefined;
      if (target.kind === "change") {
        return input.approve
          ? edgeApi.approveSubscriptionChange(
              target.subscriptionId,
              target.changeId,
              { decisionNote: note },
            )
          : edgeApi.rejectSubscriptionChange(
              target.subscriptionId,
              target.changeId,
              { decisionNote: note },
            );
      }
      if (target.kind === "subscription") {
        if (!input.approve) {
          throw new Error(
            "Le rejet n’est possible que pour les approbations de demandes de changement — ouvrez la fiche de l’abonnement.",
          );
        }
        return edgeApi.approveSubscription(target.subscriptionId);
      }
      throw new Error("La ligne d’approbation n’a pas d’identifiant d’abonnement ou de changement");
    },
    onSuccess: async () => {
      setActingId(null);
      setDecisionNotes("");
      await qc.invalidateQueries({
        queryKey: ["edge", "work", "subscription-approvals"],
      });
    },
  });

  const decideOpsChange = useMutation({
    mutationFn: (input: { id: string; approve: boolean }) =>
      input.approve
        ? edgeApi.approveChange(input.id)
        : edgeApi.rejectChange(input.id, {
            reason: decisionNotes.trim() || "Rejeté depuis le centre de tâches",
          }),
    onSuccess: async () => {
      setActingId(null);
      await qc.invalidateQueries({ queryKey: ["edge", "work", "ops-changes"] });
    },
  });

  const retryWorkflowMut = useMutation({
    mutationFn: (id: string) => edgeApi.retryWorkflow(id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["edge", "work", "workflows"] });
      if (inspectWorkflowId) {
        await qc.invalidateQueries({
          queryKey: ["edge", "work", "workflows", "steps", inspectWorkflowId],
        });
        await qc.invalidateQueries({
          queryKey: ["edge", "work", "workflows", "history", inspectWorkflowId],
        });
      }
    },
  });

  const assignWorkflowTaskMut = useMutation({
    mutationFn: (input: { id: string; assignee: string }) =>
      edgeApi.assignWorkflowTask(input.id, { assignee: input.assignee }),
    onSuccess: async () => {
      setActingId(null);
      await qc.invalidateQueries({ queryKey: ["edge", "work", "workflow-tasks"] });
    },
  });

  const acknowledgeAlertMut = useMutation({
    mutationFn: (id: string) => edgeApi.acknowledgeOperationalAlert(id),
    onSuccess: async () => {
      setActingId(null);
      await qc.invalidateQueries({ queryKey: ["edge", "work", "alerts"] });
    },
  });

  const flagExpiredOps = useMutation({
    mutationFn: () => edgeApi.flagExpiredOperationalExceptions(),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["edge", "work", "ops-exceptions"] });
    },
  });

  const expireTenantExc = useMutation({
    mutationFn: () => edgeApi.expireTenantExceptions(),
    onSuccess: async () => {
      await qc.invalidateQueries({
        queryKey: ["edge", "work", "tenant-exceptions"],
      });
    },
  });

  const resolveReconExc = useMutation({
    mutationFn: (id: string) => edgeApi.resolveReconciliationException(id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["edge", "work", "recon-exceptions"] });
    },
  });

  const overviewCounts = useMemo(
    () => ({
      workflows: canWorkflowRead
        ? (unwrapListTotal(instancesQ.data) ?? instances.length)
        : null,
      actions: canOpsTasks || canWorkflowTask
        ? openOpsTasks.length + openWorkflowTasks.length
        : null,
      approvals:
        canSalesApprovals || canWorkflowTask || canSubApprovals || canOpsChanges
          ? salesApprovals.length +
            pendingApprovalTasks.length +
            subApprovals.filter((r) =>
              isPendingApprovalTask(String(r.status ?? "")),
            ).length +
            opsChanges.filter((c) => isPendingApprovalTask(c.status)).length
          : null,
      exceptions:
        canOpsExceptions || canTenantExceptions || (canRecon && chromeMode === "global")
          ? opsExceptions.filter((e) => isOpenWorkStatus(e.status)).length +
            tenantExceptions.filter((e) => isOpenWorkStatus(String(e.status))).length +
            (chromeMode === "global" ? reconExceptions.length : 0)
          : null,
      alerts: canAlerts ? alerts.length : null,
    }),
    [
      canWorkflowRead,
      canOpsTasks,
      canWorkflowTask,
      canSalesApprovals,
      canSubApprovals,
      canOpsExceptions,
      canTenantExceptions,
            canRecon,
      canAlerts,
      canOpsChanges,
      chromeMode,
      instancesQ.data,
      instances.length,
      openOpsTasks.length,
      openWorkflowTasks.length,
      salesApprovals.length,
      pendingApprovalTasks.length,
      subApprovals,
      opsChanges,
      opsExceptions,
      tenantExceptions,
      reconExceptions.length,
      alerts.length,
    ],
  );

  if (!anyAccess) {
    return (
      <div className="ds-page">
        <EdgeForbiddenState description="Aucune permission pour consulter les files de travail inter-espaces." />
      </div>
    );
  }

  return (
    <div className="ds-page" data-testid="edge-work-hub">
      <EdgeStudioShell
        title="Centre de tâches"
        description="Tout ce qui vous attend dans les verticales : approbations, actions, exceptions et alertes."
        domainLabel="Centre de tâches"
        groups={SECTION_GROUPS}
        section={section}
        onSectionChange={(id) => setSection(id as WorkHubSection)}
        actions={
          <div className="flex flex-wrap gap-[var(--space-2)]">
            <Button asChild variant="outline" size="sm">
              <Link href="/edge/provisioning/workflows">Espace workflows</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/edge/operations">Opérations</Link>
            </Button>
          </div>
        }
      >
        {section === "overview" ? (
          <section className="space-y-[var(--space-4)]" data-testid="work-overview">
            {(isContextSwitching || contextSwitchStatus === "error") && (
              <div
                className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-2)] p-[var(--space-3)]"
                data-testid="work-switch-banner"
              >
                <p className="type-sm font-medium">
                  Changement d’espace : {contextSwitchStatus}
                </p>
                <p className="type-xs text-[var(--text-secondary)]">
                  L’invalidation du cache a lieu pendant le changement — le centre d’actions reflète ce cycle de vie côté client (pas une tâche serveur).
                </p>
              </div>
            )}
            <div className="grid gap-[var(--space-3)] sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              <CountTile
                label="Parcours"
                value={WORK_JOURNEY_TEMPLATES.length}
                href={workHubHref("journeys")}
              />
              <CountTile
                label="Workflows"
                value={overviewCounts.workflows}
                href={workHubHref("workflows")}
                unavailable={canWorkflowRead && instancesQ.isError}
              />
              <CountTile
                label="Actions ouvertes"
                value={overviewCounts.actions}
                href={workHubHref("actions")}
                unavailable={
                  (canOpsTasks && opsTasksQ.isError) ||
                  (canWorkflowTask && workflowTasksQ.isError)
                }
              />
              <CountTile
                label="Approbations"
                value={overviewCounts.approvals}
                href={workHubHref("approvals")}
              />
              <CountTile
                label="Exceptions"
                value={overviewCounts.exceptions}
                href={workHubHref("exceptions")}
              />
              <CountTile
                label="Alertes"
                value={overviewCounts.alerts}
                href={workHubHref("notifications")}
                unavailable={canAlerts && alertsQ.isError}
              />
            </div>
            <p className="type-sm text-[var(--text-secondary)]">
              Mode : <strong>{chromeMode}</strong>
              {activeVerticalId
                ? ` · verticale ${shortId(activeVerticalId, 12)}`
                : " · listes en double mode sur toute la plateforme"}
              . La responsabilité des domaines reste à P5–P12 — ce centre ne fait que coordonner.
            </p>
          </section>
        ) : null}

        {section === "journeys" ? (
          <section
            className="space-y-[var(--space-4)]"
            data-testid="work-journeys"
            aria-labelledby="work-journeys-heading"
          >
            <div>
              <h2 id="work-journeys-heading" className="type-sm font-medium">
                Parcours inter-domaines
              </h2>
              <p className="type-sm text-[var(--text-secondary)]">
                Modèles de suivi des processus de bout en bout. Les services de domaine restent la référence — ce centre n’invente ni état d’orchestration ni achèvement.
              </p>
            </div>
            <ul className="grid gap-[var(--space-3)] md:grid-cols-2">
              {WORK_JOURNEY_TEMPLATES.map((j) => (
                <li
                  key={j.id}
                  className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-[var(--space-3)]"
                >
                  <h3 className="type-sm font-medium">{j.title}</h3>
                  <p className="mt-1 type-xs text-[var(--text-secondary)]">
                    {j.description}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {j.domains.map((d) => (
                      <DomainChip key={d} label={d} />
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button asChild size="sm">
                      <Link href={j.monitorHref}>Surveiller</Link>
                    </Button>
                    {j.startHref ? (
                      <Button asChild size="sm" variant="outline">
                        <Link href={j.startHref}>Ouvrir le domaine</Link>
                      </Button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {section === "workflows" ? (
          <section className="space-y-[var(--space-4)]" data-testid="work-workflows">
            {!canWorkflowRead ? (
              <EdgeForbiddenState description="Nécessite platform:workflow:read." />
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="type-sm text-[var(--text-secondary)]">
                    Moteur de workflow P7 de référence
                    {scope ? " · limité par verticale" : " · toute la plateforme"}{" "}
                    ·{" "}
                    <Link
                      className="underline"
                      href="/edge/provisioning/workflows?section=instances"
                    >
                      ouvrir l’espace
                    </Link>
                  </p>
                  <DomainChip label="Workflow P7" />
                </div>
                <WorkFilters
                  q={filterQ}
                  status={filterStatus}
                  statusOptions={[
                    "ALL",
                    "RUNNING",
                    "SUCCEEDED",
                    "FAILED",
                    "PAUSED",
                    "CANCELLED",
                  ]}
                  onQ={(v) => {
                    setListOffset(0);
                    setFilterQ(v);
                  }}
                  onStatus={(v) => {
                    setListOffset(0);
                    setFilterStatus(v);
                  }}
                  createdAfter={createdAfter}
                  onCreatedAfter={(v) => {
                    setListOffset(0);
                    setCreatedAfter(v);
                  }}
                  testId="work-workflow-filters"
                />
                {instancesQ.isLoading ? (
                  <EdgeLoadingState label="Chargement des instances de workflow…" />
                ) : instancesQ.isError ? (
                  <EdgeErrorState
                    error={instancesQ.error}
                    onRetry={() => void instancesQ.refetch()}
                  />
                ) : filteredInstances.length === 0 ? (
                  <EdgeEmptyState
                    title="Aucune instance de workflow"
                    description="Rien dans la fenêtre d’instances récentes pour ce périmètre ou ce filtre."
                  />
                ) : (
                  <RowTable
                    headers={[
                      "Instance",
                      "Type",
                      "État",
                      "Étape",
                      "Corrélation",
                      "Mis à jour",
                      "",
                    ]}
                  >
                    {filteredInstances.map((w) => (
                      <tr key={w.id}>
                        <td className="px-[var(--space-3)] py-[var(--space-2)] font-mono type-xs">
                          {shortId(w.id)}
                        </td>
                        <td className="px-[var(--space-3)] py-[var(--space-2)]">
                          {w.workflowType}
                        </td>
                        <td className="px-[var(--space-3)] py-[var(--space-2)]">
                          <StatusBadge status={String(w.state)} />
                        </td>
                        <td className="px-[var(--space-3)] py-[var(--space-2)] type-xs">
                          {w.currentStepKey ?? "—"}
                        </td>
                        <td className="px-[var(--space-3)] py-[var(--space-2)] font-mono type-xs">
                          {shortId(w.correlationId, 10)}
                        </td>
                        <td className="px-[var(--space-3)] py-[var(--space-2)] type-xs">
                          {formatWhen(w.updatedAt)}
                        </td>
                        <td className="px-[var(--space-3)] py-[var(--space-2)]">
                          <div className="flex flex-wrap gap-1">
                            <Button
                              size="sm"
                              variant={
                                inspectWorkflowId === w.id ? "default" : "ghost"
                              }
                              onClick={() =>
                                setInspectWorkflowId(
                                  inspectWorkflowId === w.id ? null : w.id,
                                )
                              }
                            >
                              Étapes
                            </Button>
                            <Button asChild variant="ghost" size="sm">
                              <Link
                                href={`/edge/provisioning/workflows/${w.id}`}
                              >
                                Ouvrir
                              </Link>
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </RowTable>
                )}
                {canWorkflowRead && !instancesQ.isLoading && !instancesQ.isError ? (
                  <div
                    className="flex flex-wrap items-center gap-2"
                    data-testid="work-workflow-pagination"
                  >
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={listOffset <= 0}
                      onClick={() =>
                        setListOffset((o) => Math.max(0, o - PAGE_SIZE))
                      }
                    >
                      Précédent
                    </Button>
                    <span className="type-xs text-[var(--text-secondary)]">
                      Décalage {listOffset}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={filteredInstances.length < PAGE_SIZE}
                      onClick={() => setListOffset((o) => o + PAGE_SIZE)}
                    >
                      Suivant
                    </Button>
                  </div>
                ) : null}
                {inspectWorkflowId ? (
                  <div
                    className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-3)]"
                    data-testid="work-workflow-inspector"
                    role="region"
                    aria-label="Inspecteur de parcours de workflow"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="type-sm font-medium">
                        Parcours · {shortId(inspectWorkflowId, 12)}
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {canRetryWorkflow &&
                        inspectInstance &&
                        ["FAILED", "TIMED_OUT", "ERROR"].includes(
                          String(inspectInstance.state).toUpperCase(),
                        ) ? (
                          <Button
                            size="sm"
                            disabled={retryWorkflowMut.isPending}
                            onClick={() =>
                              retryWorkflowMut.mutate(inspectWorkflowId)
                            }
                          >
                            Relancer (autorisé)
                          </Button>
                        ) : null}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setInspectWorkflowId(null)}
                        >
                          Clôturer
                        </Button>
                      </div>
                    </div>
                    {inspectInstance ? (
                      <div className="space-y-1">
                        <p className="type-xs text-[var(--text-secondary)]">
                          Corrélation{" "}
                          {shortId(inspectInstance.correlationId, 14)}
                          {inspectInstance.subscriptionId
                            ? ` · abonnement ${shortId(inspectInstance.subscriptionId)}`
                            : ""}
                          {inspectInstance.provisioningRequestId
                            ? ` · provisionnement ${shortId(inspectInstance.provisioningRequestId)}`
                            : ""}
                          {inspectInstance.deadlineAt
                            ? ` · échéance ${formatWhen(inspectInstance.deadlineAt)}`
                            : ""}
                        </p>
                        {summarizeExecutionContext(
                          inspectInstance.executionContext,
                        ).length > 0 ? (
                          <p
                            className="type-xs text-[var(--text-secondary)]"
                            data-testid="work-execution-context"
                          >
                            Clés du contexte d’exécution :{" "}
                            {summarizeExecutionContext(
                              inspectInstance.executionContext,
                            ).join(", ")}{" "}
                            (instantané P7 — pas une API de saga distincte)
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                    <p className="type-xs text-[var(--text-secondary)]">
                      Étapes et historique issus des API P7 de référence — aucun pourcentage d’avancement inventé.
                    </p>
                    {inspectStepsQ.isLoading ? (
                      <EdgeLoadingState label="Chargement des étapes…" />
                    ) : inspectStepsQ.isError ? (
                      <EdgeErrorState
                        error={inspectStepsQ.error}
                        onRetry={() => void inspectStepsQ.refetch()}
                      />
                    ) : (
                      <StageRail steps={inspectSteps} />
                    )}
                    <div className="space-y-[var(--space-2)]">
                      <h4 className="type-sm font-medium">
                        Chronologie de corrélation
                      </h4>
                      {inspectHistoryQ.isLoading && inspectStepsQ.isLoading ? (
                        <EdgeLoadingState label="Chargement de la chronologie…" />
                      ) : journeyTimeline.length === 0 ? (
                        <EdgeEmptyState title="Aucun événement de chronologie pour l’instant" />
                      ) : (
                        <ol
                          className="space-y-[var(--space-2)] border-l border-[var(--border)] pl-[var(--space-3)]"
                          data-testid="work-journey-timeline"
                        >
                          {journeyTimeline.map((ev) => (
                            <li key={ev.id} className="relative">
                              <span className="absolute -left-[calc(var(--space-3)+0.2rem)] top-1.5 size-2 rounded-full bg-[var(--primary)]" />
                              <p className="type-xs text-[var(--text-secondary)]">
                                {formatWhen(ev.at)} · {ev.source}
                              </p>
                              <p className="type-sm">
                                {ev.href ? (
                                  <Link
                                    href={ev.href}
                                    className="underline underline-offset-2"
                                  >
                                    {ev.label}
                                  </Link>
                                ) : (
                                  ev.label
                                )}
                              </p>
                              {ev.status ? (
                                <StatusBadge status={ev.status} />
                              ) : null}
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                    <div
                      className="space-y-[var(--space-2)]"
                      data-testid="work-saga-inspect"
                      role="region"
                      aria-label="Points de reprise et compensations de saga"
                    >
                      <h4 className="type-sm font-medium">
                        Inspection de saga (points de reprise / compensations P7)
                      </h4>
                      <p className="type-xs text-[var(--text-secondary)]">
                        Lecture de référence des artefacts de saga P7 existants — pas un second moteur d’orchestration.
                      </p>
                      {inspectCheckpointsQ.isLoading ||
                      inspectCompensationsQ.isLoading ? (
                        <EdgeLoadingState label="Chargement des artefacts de saga…" />
                      ) : (
                        <div className="grid gap-[var(--space-3)] md:grid-cols-2">
                          <div>
                            <p className="type-xs font-medium mb-1">
                              Points de reprise ({inspectCheckpoints.length})
                            </p>
                            {inspectCheckpoints.length === 0 ? (
                              <EdgeEmptyState title="Aucun point de reprise" />
                            ) : (
                              <RowTable
                                caption="Points de reprise de workflow"
                                headers={["N°", "Étape", "Créé"]}
                              >
                                {inspectCheckpoints.slice(0, 12).map((c) => (
                                  <tr key={c.id}>
                                    <td className="px-[var(--space-3)] py-[var(--space-2)] type-xs">
                                      {c.sequence}
                                    </td>
                                    <td className="px-[var(--space-3)] py-[var(--space-2)] font-mono type-xs">
                                      {shortId(c.stepId)}
                                    </td>
                                    <td className="px-[var(--space-3)] py-[var(--space-2)] type-xs">
                                      {formatWhen(c.createdAt)}
                                    </td>
                                  </tr>
                                ))}
                              </RowTable>
                            )}
                          </div>
                          <div>
                            <p className="type-xs font-medium mb-1">
                              Compensations ({inspectCompensations.length})
                            </p>
                            {inspectCompensations.length === 0 ? (
                              <EdgeEmptyState title="Aucune compensation" />
                            ) : (
                              <RowTable
                                caption="Compensations de workflow"
                                headers={["Handler", "Statut", "Ordre"]}
                              >
                                {inspectCompensations.slice(0, 12).map((c) => (
                                  <tr key={c.id}>
                                    <td className="px-[var(--space-3)] py-[var(--space-2)] type-xs">
                                      {c.handlerKey}
                                    </td>
                                    <td className="px-[var(--space-3)] py-[var(--space-2)]">
                                      <StatusBadge status={String(c.status)} />
                                    </td>
                                    <td className="px-[var(--space-3)] py-[var(--space-2)] type-xs">
                                      {c.executionOrder}
                                    </td>
                                  </tr>
                                ))}
                              </RowTable>
                            )}
                          </div>
                        </div>
                      )}
                      {(inspectCheckpointsQ.isError ||
                        inspectCompensationsQ.isError) && (
                        <EdgeErrorState
                          error={
                            inspectCheckpointsQ.error ??
                            inspectCompensationsQ.error
                          }
                        />
                      )}
                    </div>
                    {retryWorkflowMut.isError ? (
                      <EdgeErrorState error={retryWorkflowMut.error} />
                    ) : null}
                  </div>
                ) : null}
                <div className="space-y-[var(--space-2)]">
                  <div className="flex items-center gap-2">
                    <h3 className="type-sm font-medium">Lettres mortes</h3>
                    <DomainChip label="P7 DLQ" />
                  </div>
                  {deadLettersQ.isLoading ? (
                    <EdgeLoadingState label="Chargement des lettres mortes…" />
                  ) : deadLetters.length === 0 ? (
                    <EdgeEmptyState title="Aucune lettre morte" />
                  ) : (
                    <RowTable headers={["ID", "Statut", "Détail"]}>
                      {deadLetters.slice(0, 15).map((row, i) => {
                        const r = row as Record<string, unknown>;
                        return (
                          <tr key={String(r.id ?? i)}>
                            <td className="px-[var(--space-3)] py-[var(--space-2)] font-mono type-xs">
                              {shortId(String(r.id ?? ""))}
                            </td>
                            <td className="px-[var(--space-3)] py-[var(--space-2)]">
                              <StatusBadge status={String(r.status ?? "—")} />
                            </td>
                            <td className="px-[var(--space-3)] py-[var(--space-2)] type-xs text-[var(--text-secondary)]">
                              {String(
                                r.errorClass ??
                                  r.reason ??
                                  r.workflowId ??
                                  "—",
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </RowTable>
                  )}
                </div>
              </>
            )}
          </section>
        ) : null}

        {section === "actions" ? (
          <section className="space-y-[var(--space-4)]" data-testid="work-actions">
            <WorkFilters
              q={filterQ}
              status={filterStatus}
              statusOptions={[
                "ALL",
                "OPEN",
                "ASSIGNED",
                "IN_PROGRESS",
                "BLOCKED",
                "PENDING",
              ]}
              onQ={setFilterQ}
              onStatus={setFilterStatus}
              createdAfter={createdAfter}
              onCreatedAfter={setCreatedAfter}
              testId="work-action-filters"
            />
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="Filtre d’affectation"
              data-testid="work-assignment-filter"
            >
              {(
                [
                  ["ALL", "Toutes les tâches"],
                  ["MINE", "Mes tâches"],
                  ["UNASSIGNED", "Non affecté"],
                  ["TEAM", "Équipe affectée"],
                  ["OVERDUE", "En retard"],
                ] as const
              ).map(([id, label]) => (
                <Button
                  key={id}
                  size="sm"
                  variant={assignmentFilter === id ? "default" : "outline"}
                  onClick={() => setAssignmentFilter(id)}
                  aria-pressed={assignmentFilter === id}
                >
                  {label}
                </Button>
              ))}
            </div>
            <p className="type-xs text-[var(--text-secondary)]">
              La file d’équipe utilise P9 <code>assigned_team</code>. L’appartenance formelle aux astreintes reste dans Opérations · Astreinte — pas un second moteur d’escalade.
            </p>
            {(isContextSwitching || contextSwitchStatus === "error") && (
              <div
                className="rounded-[var(--radius-md)] border border-[var(--warning,var(--border))] bg-[var(--surface-2)] p-[var(--space-3)]"
                data-testid="work-action-switch"
              >
                <p className="type-sm font-medium">
                  Action client · changement d’espace ({contextSwitchStatus})
                </p>
                <p className="type-xs text-[var(--text-secondary)]">
                  Pas une tâche serveur persistée. Attendez le passage de « synchronisation » à « inactif », ou réessayez depuis le sélecteur d’espace en cas d’erreur.
                </p>
              </div>
            )}
            {!canOpsTasks && !canWorkflowTask ? (
              <EdgeForbiddenState description="Nécessite la lecture des tâches opérationnelles ou de workflow." />
            ) : (
              <>
                <div className="space-y-[var(--space-2)]">
                  <div className="flex items-center gap-2">
                    <h3 className="type-sm font-medium">Tâches opérationnelles</h3>
                    <DomainChip label="Opérations P9" />
                  </div>
                  {!canOpsTasks ? (
                    <p className="type-xs text-[var(--text-secondary)]">
                      Aucune permission sur les tâches opérationnelles.
                    </p>
                  ) : opsTasksQ.isLoading ? (
                    <EdgeLoadingState />
                  ) : opsTasksQ.isError ? (
                    <EdgeErrorState
                      error={opsTasksQ.error}
                      onRetry={() => void opsTasksQ.refetch()}
                    />
                  ) : openOpsTasks.length === 0 ? (
                    <EdgeEmptyState title="Aucune tâche opérationnelle ouverte" />
                  ) : (
                    <RowTable
                      headers={[
                        "Titre",
                        "Statut",
                        "Priorité",
                        "Responsable",
                        "Équipe",
                        "Échéance",
                        "",
                      ]}
                    >
                      {openOpsTasks.map((t) => (
                        <tr key={t.id}>
                          <td className="px-[var(--space-3)] py-[var(--space-2)]">
                            {t.title}
                          </td>
                          <td className="px-[var(--space-3)] py-[var(--space-2)]">
                            <StatusBadge status={t.status} />
                          </td>
                          <td className="px-[var(--space-3)] py-[var(--space-2)]">
                            {t.priority ?? "—"}
                          </td>
                          <td className="px-[var(--space-3)] py-[var(--space-2)] type-xs">
                            {t.assignedTo ?? "Non affecté"}
                          </td>
                          <td className="px-[var(--space-3)] py-[var(--space-2)] type-xs">
                            {t.assignedTeam ?? "—"}
                          </td>
                          <td className="px-[var(--space-3)] py-[var(--space-2)] type-xs">
                            {formatWhen(t.dueAt)}
                          </td>
                          <td className="px-[var(--space-3)] py-[var(--space-2)]">
                            <Button asChild variant="ghost" size="sm">
                              <Link href="/edge/operations?section=tasks">
                                Ouvrir
                              </Link>
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </RowTable>
                  )}
                </div>
                <div className="space-y-[var(--space-2)]">
                  <div className="flex items-center gap-2">
                    <h3 className="type-sm font-medium">Tâches humaines de workflow</h3>
                    <DomainChip label="Tâches P7" />
                  </div>
                  {!canWorkflowTask ? (
                    <p className="type-xs text-[var(--text-secondary)]">
                      Aucune permission sur les tâches de workflow.
                    </p>
                  ) : workflowTasksQ.isLoading ? (
                    <EdgeLoadingState />
                  ) : workflowTasksQ.isError ? (
                    <EdgeErrorState
                      error={workflowTasksQ.error}
                      onRetry={() => void workflowTasksQ.refetch()}
                    />
                  ) : openWorkflowTasks.length === 0 ? (
                    <EdgeEmptyState title="Aucune tâche de workflow ouverte" />
                  ) : (
                    <RowTable
                      headers={["Tâche", "Type", "Statut", "Responsable", "Échéance", ""]}
                    >
                      {openWorkflowTasks.map((t) => (
                        <tr key={t.id}>
                          <td className="px-[var(--space-3)] py-[var(--space-2)] font-mono type-xs">
                            {shortId(t.id)}
                          </td>
                          <td className="px-[var(--space-3)] py-[var(--space-2)]">
                            {String(t.taskType)}
                          </td>
                          <td className="px-[var(--space-3)] py-[var(--space-2)]">
                            <StatusBadge status={String(t.status)} />
                          </td>
                          <td className="px-[var(--space-3)] py-[var(--space-2)] type-xs">
                            {t.assignee ?? "Non affecté"}
                          </td>
                          <td className="px-[var(--space-3)] py-[var(--space-2)] type-xs">
                            {formatWhen(t.dueAt)}
                          </td>
                          <td className="px-[var(--space-3)] py-[var(--space-2)]">
                            <div className="flex flex-wrap gap-1">
                              {canAssignWorkflowTask &&
                              me?.id &&
                              !t.assignee ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={
                                    assignWorkflowTaskMut.isPending &&
                                    actingId === t.id
                                  }
                                  onClick={() => {
                                    setActingId(t.id);
                                    assignWorkflowTaskMut.mutate({
                                      id: t.id,
                                      assignee: me.id,
                                    });
                                  }}
                                >
                                  Prendre
                                </Button>
                              ) : null}
                              <Button asChild variant="ghost" size="sm">
                                <Link
                                  href={`/edge/provisioning/workflows/tasks/${t.id}`}
                                >
                                  Ouvrir
                                </Link>
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </RowTable>
                  )}
                  {assignWorkflowTaskMut.isError ? (
                    <EdgeErrorState error={assignWorkflowTaskMut.error} />
                  ) : null}
                </div>
              </>
            )}
          </section>
        ) : null}

        {section === "approvals" ? (
          <section className="space-y-[var(--space-4)]" data-testid="work-approvals">
            <p className="type-sm text-[var(--text-secondary)]">
              Le centre d’approbation regroupe les boîtes de chaque domaine. Les décisions appellent l’API de référence de chaque domaine — aucune approbation purement locale.
            </p>
            <div className="space-y-[var(--space-2)]">
              <div className="flex items-center gap-2">
                <h3 className="type-sm font-medium">Approbations commerciales</h3>
                <DomainChip label="Ventes P4/P5" />
              </div>
              {!canSalesApprovals ? (
                <p className="type-xs text-[var(--text-secondary)]">
                  Aucune permission sur les approbations commerciales.
                </p>
              ) : salesApprovalsQ.isLoading ? (
                <EdgeLoadingState />
              ) : salesApprovalsQ.isError ? (
                <EdgeErrorState
                  error={salesApprovalsQ.error}
                  onRetry={() => void salesApprovalsQ.refetch()}
                />
              ) : salesApprovals.length === 0 ? (
                <EdgeEmptyState title="Aucune approbation commerciale en attente" />
              ) : (
                <>
                  <label className="block type-xs text-[var(--text-secondary)]">
                    Notes de décision
                    <textarea
                      className="mt-1 w-full rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-2 type-sm"
                      rows={2}
                      value={decisionNotes}
                      onChange={(e) => setDecisionNotes(e.target.value)}
                      data-testid="work-approval-notes"
                    />
                  </label>
                  <RowTable
                    headers={["ID", "Sujet", "Demandeur", "Créé", ""]}
                  >
                    {salesApprovals.map((a) => (
                      <tr key={a.id}>
                        <td className="px-[var(--space-3)] py-[var(--space-2)] font-mono type-xs">
                          {shortId(a.id)}
                        </td>
                        <td className="px-[var(--space-3)] py-[var(--space-2)] type-xs">
                          {a.subjectType ?? "—"} · {shortId(a.subjectId)}
                        </td>
                        <td className="px-[var(--space-3)] py-[var(--space-2)] type-xs">
                          {a.requestedBy ?? "—"}
                        </td>
                        <td className="px-[var(--space-3)] py-[var(--space-2)] type-xs">
                          {formatWhen(a.createdAt)}
                        </td>
                        <td className="px-[var(--space-3)] py-[var(--space-2)]">
                          <div className="flex flex-wrap gap-1">
                            <Button asChild variant="ghost" size="sm">
                              <Link href="/edge/sales?section=governance">
                                Source
                              </Link>
                            </Button>
                            {canDecideSales ? (
                              <>
                                <Button
                                  size="sm"
                                  disabled={decideSales.isPending}
                                  data-testid={`work-approve-sales-${a.id}`}
                                  onClick={() => {
                                    setActingId(a.id);
                                    decideSales.mutate({
                                      id: a.id,
                                      decision: "APPROVED",
                                    });
                                  }}
                                >
                                  {actingId === a.id && decideSales.isPending
                                    ? "…"
                                    : "Approuver"}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={decideSales.isPending}
                                  onClick={() => {
                                    setActingId(a.id);
                                    decideSales.mutate({
                                      id: a.id,
                                      decision: "REJECTED",
                                    });
                                  }}
                                >
                                  Rejeter
                                </Button>
                              </>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </RowTable>
                  {decideSales.isError ? (
                    <EdgeErrorState error={decideSales.error} />
                  ) : null}
                </>
              )}
            </div>

            <div className="space-y-[var(--space-2)]">
              <div className="flex items-center gap-2">
                <h3 className="type-sm font-medium">Tâches d’approbation de workflow</h3>
                <DomainChip label="Tâches P7" />
              </div>
              {!canWorkflowTask ? (
                <p className="type-xs text-[var(--text-secondary)]">
                  Aucune permission sur les tâches de workflow.
                </p>
              ) : pendingApprovalTasks.length === 0 ? (
                <EdgeEmptyState title="Aucune approbation de workflow en attente" />
              ) : (
                <RowTable headers={["Tâche", "Permission", "Statut", ""]}>
                  {pendingApprovalTasks.map((t) => (
                    <tr key={t.id}>
                      <td className="px-[var(--space-3)] py-[var(--space-2)] font-mono type-xs">
                        {shortId(t.id)}
                      </td>
                      <td className="px-[var(--space-3)] py-[var(--space-2)] type-xs">
                        {t.requiredPermission}
                      </td>
                      <td className="px-[var(--space-3)] py-[var(--space-2)]">
                        <StatusBadge status={String(t.status)} />
                      </td>
                      <td className="px-[var(--space-3)] py-[var(--space-2)]">
                        <div className="flex flex-wrap gap-1">
                          <Button asChild variant="ghost" size="sm">
                            <Link
                              href={`/edge/provisioning/workflows/tasks/${t.id}`}
                            >
                              Ouvrir
                            </Link>
                          </Button>
                          {canApproveWorkflowTask ? (
                            <>
                              <Button
                                size="sm"
                                disabled={decideWorkflowTask.isPending}
                                onClick={() => {
                                  setActingId(t.id);
                                  decideWorkflowTask.mutate({
                                    id: t.id,
                                    approve: true,
                                    reason: decisionNotes || undefined,
                                  });
                                }}
                              >
                                Approuver
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={decideWorkflowTask.isPending}
                                onClick={() => {
                                  setActingId(t.id);
                                  decideWorkflowTask.mutate({
                                    id: t.id,
                                    approve: false,
                                    reason: decisionNotes || undefined,
                                  });
                                }}
                              >
                                Rejeter
                              </Button>
                            </>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </RowTable>
              )}
              {decideWorkflowTask.isError ? (
                <EdgeErrorState error={decideWorkflowTask.error} />
              ) : null}
            </div>

            <div className="space-y-[var(--space-2)]">
              <div className="flex items-center gap-2">
                <h3 className="type-sm font-medium">Approbations d’abonnement</h3>
                <DomainChip label="Abonnements P5" />
              </div>
              {!canSubApprovals ? (
                <p className="type-xs text-[var(--text-secondary)]">
                  Aucune permission sur les approbations d’abonnement.
                </p>
              ) : subApprovalsQ.isLoading ? (
                <EdgeLoadingState />
              ) : subApprovalsQ.isError ? (
                <EdgeErrorState
                  error={subApprovalsQ.error}
                  onRetry={() => void subApprovalsQ.refetch()}
                />
              ) : subApprovals.length === 0 ? (
                <EdgeEmptyState title="Aucune approbation d’abonnement renvoyée" />
              ) : (
                <RowTable
                  headers={["ID", "Type", "Abonnement", "Changement", "Statut", ""]}
                >
                  {subApprovals.slice(0, 20).map((r) => {
                    const target = resolveSubscriptionApprovalTarget(r);
                    return (
                      <tr key={r.id}>
                        <td className="px-[var(--space-3)] py-[var(--space-2)] font-mono type-xs">
                          {shortId(r.id)}
                        </td>
                        <td className="px-[var(--space-3)] py-[var(--space-2)] type-xs">
                          {r.approvalType ?? "—"}
                        </td>
                        <td className="px-[var(--space-3)] py-[var(--space-2)] font-mono type-xs">
                          {shortId(r.subscriptionId)}
                        </td>
                        <td className="px-[var(--space-3)] py-[var(--space-2)] font-mono type-xs">
                          {shortId(r.changeRequestId)}
                        </td>
                        <td className="px-[var(--space-3)] py-[var(--space-2)]">
                          <StatusBadge status={String(r.status ?? "—")} />
                        </td>
                        <td className="px-[var(--space-3)] py-[var(--space-2)]">
                          <div className="flex flex-wrap gap-1">
                            <Button asChild variant="ghost" size="sm">
                              <Link
                                href={
                                  r.subscriptionId
                                    ? `/edge/subscriptions/${r.subscriptionId}`
                                    : "/edge/subscriptions"
                                }
                              >
                                Source
                              </Link>
                            </Button>
                            {canDecideSubscription &&
                            target.kind !== "unsupported" ? (
                              <>
                                <Button
                                  size="sm"
                                  disabled={decideSubscription.isPending}
                                  data-testid={`work-approve-sub-${r.id}`}
                                  onClick={() => {
                                    setActingId(r.id);
                                    decideSubscription.mutate({
                                      row: r,
                                      approve: true,
                                    });
                                  }}
                                >
                                  Approuver
                                </Button>
                                {target.kind === "change" ? (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    disabled={decideSubscription.isPending}
                                    onClick={() => {
                                      setActingId(r.id);
                                      decideSubscription.mutate({
                                        row: r,
                                        approve: false,
                                      });
                                    }}
                                  >
                                    Rejeter
                                  </Button>
                                ) : null}
                              </>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </RowTable>
              )}
              {decideSubscription.isError ? (
                <EdgeErrorState error={decideSubscription.error} />
              ) : null}
            </div>

            <div className="space-y-[var(--space-2)]">
              <div className="flex items-center gap-2">
                <h3 className="type-sm font-medium">Approbations de changements opérationnels</h3>
                <DomainChip label="Changements P9" />
              </div>
              {!canOpsChanges ? (
                <p className="type-xs text-[var(--text-secondary)]">
                  Aucune permission sur les changements opérationnels.
                </p>
              ) : opsChangesQ.isLoading ? (
                <EdgeLoadingState />
              ) : opsChanges.length === 0 ? (
                <EdgeEmptyState title="Aucune approbation de changement opérationnel en attente" />
              ) : (
                <RowTable headers={["ID", "Titre", "Statut", ""]}>
                  {opsChanges.map((c) => (
                    <tr key={c.id}>
                      <td className="px-[var(--space-3)] py-[var(--space-2)] font-mono type-xs">
                        {shortId(c.id)}
                      </td>
                      <td className="px-[var(--space-3)] py-[var(--space-2)]">
                        {c.title ?? c.changeType ?? "—"}
                      </td>
                      <td className="px-[var(--space-3)] py-[var(--space-2)]">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="px-[var(--space-3)] py-[var(--space-2)]">
                        <div className="flex flex-wrap gap-1">
                          <Button asChild variant="ghost" size="sm">
                            <Link href="/edge/operations?section=changes">
                              Source
                            </Link>
                          </Button>
                          {canDecideOpsChange ? (
                            <>
                              <Button
                                size="sm"
                                disabled={decideOpsChange.isPending}
                                onClick={() => {
                                  setActingId(c.id);
                                  decideOpsChange.mutate({
                                    id: c.id,
                                    approve: true,
                                  });
                                }}
                              >
                                Approuver
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={decideOpsChange.isPending}
                                onClick={() => {
                                  setActingId(c.id);
                                  decideOpsChange.mutate({
                                    id: c.id,
                                    approve: false,
                                  });
                                }}
                              >
                                Rejeter
                              </Button>
                            </>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </RowTable>
              )}
              {decideOpsChange.isError ? (
                <EdgeErrorState error={decideOpsChange.error} />
              ) : null}
            </div>
          </section>
        ) : null}

        {section === "exceptions" ? (
          <section className="space-y-[var(--space-4)]" data-testid="work-exceptions">
            <p className="type-sm text-[var(--text-secondary)]">
              Les exceptions restent la responsabilité de leur domaine. Fermer des lignes dans l’interface n’efface pas les échecs non résolus — utilisez les opérations de reprise de référence.
            </p>
            <div className="flex flex-wrap gap-2">
              {canFlagOpsExceptions ? (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={flagExpiredOps.isPending}
                  onClick={() => flagExpiredOps.mutate()}
                >
                  Signaler les exceptions opérationnelles expirées
                </Button>
              ) : null}
              {canExpireTenantExceptions ? (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={expireTenantExc.isPending}
                  onClick={() => expireTenantExc.mutate()}
                >
                  Faire expirer les exceptions de locataire échues
                </Button>
              ) : null}
            </div>
            {(flagExpiredOps.isError || expireTenantExc.isError) && (
              <EdgeErrorState
                error={flagExpiredOps.error ?? expireTenantExc.error}
              />
            )}
            <div className="space-y-[var(--space-2)]">
              <div className="flex items-center gap-2">
                <h3 className="type-sm font-medium">Opérations de reprise</h3>
                <DomainChip label="Reprise P9" />
              </div>
              {!canRecoveryRead ? (
                <p className="type-xs text-[var(--text-secondary)]">Pas d’accès</p>
              ) : recoveryQ.isLoading ? (
                <EdgeLoadingState />
              ) : recoveryOps.length === 0 ? (
                <EdgeEmptyState title="Aucune opération de reprise dans ce périmètre" />
              ) : (
                <RowTable
                  caption="Opérations de reprise"
                  headers={["ID", "Statut", "Détail", ""]}
                >
                  {recoveryOps.slice(0, 20).map((r, i) => (
                    <tr key={String(r.id ?? i)}>
                      <td className="px-[var(--space-3)] py-[var(--space-2)] font-mono type-xs">
                        {shortId(String(r.id ?? ""))}
                      </td>
                      <td className="px-[var(--space-3)] py-[var(--space-2)]">
                        <StatusBadge status={String(r.status ?? "—")} />
                      </td>
                      <td className="px-[var(--space-3)] py-[var(--space-2)] type-xs">
                        {String(r.title ?? r.recoveryType ?? r.serviceId ?? "—")}
                      </td>
                      <td className="px-[var(--space-3)] py-[var(--space-2)]">
                        <Button asChild variant="ghost" size="sm">
                          <Link href="/edge/operations?section=recovery">
                            Ouvrir
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </RowTable>
              )}
            </div>
            <div className="space-y-[var(--space-2)]">
              <div className="flex items-center gap-2">
                <h3 className="type-sm font-medium">Exceptions opérationnelles</h3>
                <DomainChip label="Opérations P9" />
              </div>
              {!canOpsExceptions ? (
                <p className="type-xs text-[var(--text-secondary)]">Pas d’accès</p>
              ) : opsExceptionsQ.isLoading ? (
                <EdgeLoadingState />
              ) : opsExceptionsQ.isError ? (
                <EdgeErrorState
                  error={opsExceptionsQ.error}
                  onRetry={() => void opsExceptionsQ.refetch()}
                />
              ) : opsExceptions.filter((e) => isOpenWorkStatus(e.status))
                  .length === 0 ? (
                <EdgeEmptyState title="Aucune exception opérationnelle ouverte" />
              ) : (
                <RowTable headers={["Titre", "Statut", "Responsable", "Expire le", ""]}>
                  {opsExceptions
                    .filter((e) => isOpenWorkStatus(e.status))
                    .map((e) => (
                      <tr key={e.id}>
                        <td className="px-[var(--space-3)] py-[var(--space-2)]">
                          {e.title}
                        </td>
                        <td className="px-[var(--space-3)] py-[var(--space-2)]">
                          <StatusBadge status={e.status} />
                        </td>
                        <td className="px-[var(--space-3)] py-[var(--space-2)] type-xs">
                          {shortId(e.ownerId)}
                        </td>
                        <td className="px-[var(--space-3)] py-[var(--space-2)] type-xs">
                          {formatWhen(e.expiresAt)}
                        </td>
                        <td className="px-[var(--space-3)] py-[var(--space-2)]">
                          <Button asChild variant="ghost" size="sm">
                            <Link href="/edge/operations?section=risks">
                              Ouvrir
                            </Link>
                          </Button>
                        </td>
                      </tr>
                    ))}
                </RowTable>
              )}
            </div>
            <div className="space-y-[var(--space-2)]">
              <div className="flex items-center gap-2">
                <h3 className="type-sm font-medium">Exceptions de locataire</h3>
                <DomainChip label="P8 TM" />
              </div>
              {!canTenantExceptions ? (
                <p className="type-xs text-[var(--text-secondary)]">Pas d’accès</p>
              ) : tenantExceptionsQ.isLoading ? (
                <EdgeLoadingState />
              ) : tenantExceptions.filter((e) =>
                  isOpenWorkStatus(String(e.status)),
                ).length === 0 ? (
                <EdgeEmptyState title="Aucune exception de locataire ouverte" />
              ) : (
                <RowTable headers={["Type", "Statut", "Locataire", ""]}>
                  {tenantExceptions
                    .filter((e) => isOpenWorkStatus(String(e.status)))
                    .map((e) => (
                      <tr key={e.id}>
                        <td className="px-[var(--space-3)] py-[var(--space-2)]">
                          {e.exceptionType ?? e.description ?? shortId(e.id)}
                        </td>
                        <td className="px-[var(--space-3)] py-[var(--space-2)]">
                          <StatusBadge status={String(e.status ?? "—")} />
                        </td>
                        <td className="px-[var(--space-3)] py-[var(--space-2)] type-xs">
                          {shortId(e.tenantRegistryId)}
                        </td>
                        <td className="px-[var(--space-3)] py-[var(--space-2)]">
                          <Button asChild variant="ghost" size="sm">
                            <Link href="/edge/tenants?section=exceptions">
                              Ouvrir
                            </Link>
                          </Button>
                        </td>
                      </tr>
                    ))}
                </RowTable>
              )}
            </div>
            {chromeMode === "global" ? (
              <div className="space-y-[var(--space-2)]">
                <div className="flex items-center gap-2">
                  <h3 className="type-sm font-medium">
                    Exceptions de rapprochement de facturation
                  </h3>
                  <DomainChip label="Rapprochement P6 · plateforme" />
                </div>
                {!canRecon ? (
                  <p className="type-xs text-[var(--text-secondary)]">Pas d’accès</p>
                ) : reconExceptionsQ.isLoading ? (
                  <EdgeLoadingState />
                ) : reconExceptions.length === 0 ? (
                  <EdgeEmptyState title="Aucune exception de rapprochement ouverte" />
                ) : (
                  <RowTable
                    caption="Exceptions de rapprochement de facturation"
                    headers={["ID", "Statut", ""]}
                  >
                    {reconExceptions.slice(0, 20).map((r, i) => {
                      const id = String(r.id ?? "");
                      return (
                        <tr key={id || i}>
                          <td className="px-[var(--space-3)] py-[var(--space-2)] font-mono type-xs">
                            {shortId(id)}
                          </td>
                          <td className="px-[var(--space-3)] py-[var(--space-2)]">
                            <StatusBadge status={String(r.status ?? "OPEN")} />
                          </td>
                          <td className="px-[var(--space-3)] py-[var(--space-2)]">
                            <div className="flex flex-wrap gap-1">
                              <Button asChild variant="ghost" size="sm">
                                <Link href="/edge/billing?section=reconciliation">
                                  Ouvrir
                                </Link>
                              </Button>
                              {canResolveRecon && id ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={resolveReconExc.isPending}
                                  onClick={() => resolveReconExc.mutate(id)}
                                >
                                  Résoudre
                                </Button>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </RowTable>
                )}
                {resolveReconExc.isError ? (
                  <EdgeErrorState error={resolveReconExc.error} />
                ) : null}
              </div>
            ) : (
              <p className="type-xs text-[var(--text-secondary)]">
                Les exceptions de rapprochement de facturation couvrent toute la plateforme (sans colonne verticale) — passez à la console globale pour les examiner.
              </p>
            )}
          </section>
        ) : null}

        {section === "activity" ? (
          <section className="space-y-[var(--space-4)]" data-testid="work-activity">
            <div className="flex items-center gap-2">
              <h3 className="type-sm font-medium">Événements d’audit de sécurité</h3>
              <DomainChip label="Audit P12" />
            </div>
            <p className="type-xs text-[var(--text-secondary)]">
              Projection de l’audit de sécurité — pas un registre complet de l’activité métier. L’activité des locataires reste sur leurs fiches détaillées.
            </p>
            {!canAudit ? (
              <EdgeForbiddenState description="Nécessite audit:read." />
            ) : auditQ.isLoading ? (
              <EdgeLoadingState />
            ) : auditQ.isError ? (
              <EdgeErrorState
                error={auditQ.error}
                onRetry={() => void auditQ.refetch()}
              />
            ) : auditRows.length === 0 ? (
              <EdgeEmptyState title="Aucun événement d’audit dans ce périmètre" />
            ) : (
              <RowTable headers={["Quand", "Type", "Acteur", ""]}>
                {auditRows.slice(0, 40).map((row, i) => (
                  <tr key={String(row.id ?? i)}>
                    <td className="px-[var(--space-3)] py-[var(--space-2)] type-xs">
                      {formatWhen(
                        String(row.createdAt ?? row.timestamp ?? ""),
                      )}
                    </td>
                    <td className="px-[var(--space-3)] py-[var(--space-2)]">
                      {String(row.eventType ?? row.type ?? "—")}
                    </td>
                    <td className="px-[var(--space-3)] py-[var(--space-2)] type-xs">
                      {shortId(String(row.actorId ?? row.actor ?? ""))}
                    </td>
                    <td className="px-[var(--space-3)] py-[var(--space-2)]">
                      <Button asChild variant="ghost" size="sm">
                        <Link href="/edge/audit">Audit</Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </RowTable>
            )}
          </section>
        ) : null}

        {section === "notifications" ? (
          <section
            className="space-y-[var(--space-4)]"
            data-testid="work-notifications"
          >
            <p className="type-sm text-[var(--text-secondary)]">
              Le centre de notifications Edge utilise les alertes opérationnelles et le journal d’envoi (P9). « Prendre en compte » met à jour le cycle de vie de l’alerte. Les comptes clients et les actions de la boîte d’identité restent gérés par le backend métier concerné, hors de la gestion des administrateurs Edge.
            </p>
            <div className="space-y-[var(--space-2)]">
              <div className="flex items-center gap-2">
                <h3 className="type-sm font-medium">Alertes opérationnelles</h3>
                <DomainChip label="Alertes P9" />
              </div>
              {!canAlerts ? (
                <EdgeForbiddenState description="Nécessite platform:operations:alerts:read." />
              ) : alertsQ.isLoading ? (
                <EdgeLoadingState />
              ) : alertsQ.isError ? (
                <EdgeErrorState
                  error={alertsQ.error}
                  onRetry={() => void alertsQ.refetch()}
                />
              ) : alerts.length === 0 ? (
                <EdgeEmptyState title="Aucune alerte ouverte dans ce périmètre" />
              ) : (
                <RowTable headers={["Titre", "Gravité", "Statut", ""]}>
                  {alerts.map((a) => (
                    <tr key={a.id}>
                      <td className="px-[var(--space-3)] py-[var(--space-2)]">
                        {a.title}
                      </td>
                      <td className="px-[var(--space-3)] py-[var(--space-2)]">
                        <StatusBadge status={a.severity} />
                      </td>
                      <td className="px-[var(--space-3)] py-[var(--space-2)]">
                        <StatusBadge status={a.status} />
                      </td>
                      <td className="px-[var(--space-3)] py-[var(--space-2)]">
                        <div className="flex flex-wrap gap-1">
                          {canAckAlert &&
                          !["ACKNOWLEDGED", "RESOLVED", "CLOSED"].includes(
                            String(a.status).toUpperCase(),
                          ) ? (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={
                                acknowledgeAlertMut.isPending &&
                                actingId === a.id
                              }
                              onClick={() => {
                                setActingId(a.id);
                                acknowledgeAlertMut.mutate(a.id);
                              }}
                            >
                              Prendre en compte
                            </Button>
                          ) : null}
                          <Button asChild variant="ghost" size="sm">
                            <Link
                              href={resolveOperationalAlertHref({
                                id: a.id,
                                incidentId:
                                  (a as { incidentId?: string | null })
                                    .incidentId ?? null,
                                serviceId: a.serviceId,
                              })}
                            >
                              Ouvrir
                            </Link>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </RowTable>
              )}
              {acknowledgeAlertMut.isError ? (
                <EdgeErrorState error={acknowledgeAlertMut.error} />
              ) : null}
            </div>
            <div className="space-y-[var(--space-2)]">
              <div className="flex items-center gap-2">
                <h3 className="type-sm font-medium">Envois de notifications</h3>
                <DomainChip label="Envois P9" />
              </div>
              <p className="type-xs text-[var(--text-secondary)]">
                Les états d’envoi proviennent du journal des notifications des opérations — créé/en file/envoyé/échoué tels que renvoyés par l’API.
              </p>
              {!canNotifDelivery ? (
                <p className="type-xs text-[var(--text-secondary)]">Pas d’accès</p>
              ) : deliveriesQ.isLoading ? (
                <EdgeLoadingState />
              ) : deliveriesQ.isError ? (
                <EdgeErrorState
                  error={deliveriesQ.error}
                  onRetry={() => void deliveriesQ.refetch()}
                />
              ) : deliveries.length === 0 ? (
                <EdgeEmptyState title="Aucune ligne d’envoi" />
              ) : (
                <RowTable headers={["ID", "Canal", "Statut", ""]}>
                  {deliveries.slice(0, 25).map((d, i) => (
                    <tr key={String(d.id ?? i)}>
                      <td className="px-[var(--space-3)] py-[var(--space-2)] font-mono type-xs">
                        {shortId(String(d.id ?? ""))}
                      </td>
                      <td className="px-[var(--space-3)] py-[var(--space-2)]">
                        {String(d.channel ?? d.provider ?? "—")}
                      </td>
                      <td className="px-[var(--space-3)] py-[var(--space-2)]">
                        <StatusBadge status={String(d.status ?? "—")} />
                      </td>
                      <td className="px-[var(--space-3)] py-[var(--space-2)]">
                        <Button asChild variant="ghost" size="sm">
                          <Link href="/edge/operations?section=notifications">
                            Journal des opérations
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </RowTable>
              )}
            </div>
          </section>
        ) : null}
      </EdgeStudioShell>
    </div>
  );
}
