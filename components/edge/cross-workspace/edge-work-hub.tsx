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
      { id: "overview", label: "Overview" },
      { id: "journeys", label: "Journeys" },
      { id: "workflows", label: "Workflows" },
      { id: "actions", label: "Action Center" },
      { id: "approvals", label: "Approvals" },
    ],
  },
  {
    title: "Signals",
    items: [
      { id: "exceptions", label: "Exceptions" },
      { id: "activity", label: "Activity" },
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
        {unavailable ? "Unavailable" : value == null ? "—" : value}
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
      aria-label="Filter work items"
    >
      <label htmlFor={searchId} className="type-xs text-[var(--text-secondary)]">
        Search
        <input
          id={searchId}
          className={cn(fieldControlClass, "mt-1 min-w-[12rem]")}
          value={q}
          onChange={(e) => onQ(e.target.value)}
          placeholder="Filter visible rows…"
          autoComplete="off"
        />
      </label>
      <label htmlFor={statusId} className="type-xs text-[var(--text-secondary)]">
        Status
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
          Created after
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
        title="No steps returned"
        description="Authoritative step list is empty for this instance."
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
                {s.stepType} · attempts {s.attemptCount}/{s.maxAttempts}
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
            reason: input.reason?.trim() || "Rejected from Work Hub",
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
            "Reject is only supported for change-request approvals — open the subscription record.",
          );
        }
        return edgeApi.approveSubscription(target.subscriptionId);
      }
      throw new Error("Approval row lacks subscription/change identifiers");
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
            reason: decisionNotes.trim() || "Rejected from Work Hub",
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
        <EdgeForbiddenState description="No permission to view cross-workspace work queues." />
      </div>
    );
  }

  return (
    <div className="ds-page" data-testid="edge-work-hub">
      <EdgeStudioShell
        title="Work Hub"
        description="Cross-workspace workflows, actions, approvals, exceptions and signals — authoritative domain sources only."
        domainLabel="Work Hub"
        groups={SECTION_GROUPS}
        section={section}
        onSectionChange={(id) => setSection(id as WorkHubSection)}
        actions={
          <div className="flex flex-wrap gap-[var(--space-2)]">
            <Button asChild variant="outline" size="sm">
              <Link href="/edge/provisioning/workflows">Workflow studio</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/edge/operations">Operations</Link>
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
                  Workspace switch: {contextSwitchStatus}
                </p>
                <p className="type-xs text-[var(--text-secondary)]">
                  Cache invalidation runs during switch — Action Center reflects
                  this client lifecycle (not a server task).
                </p>
              </div>
            )}
            <div className="grid gap-[var(--space-3)] sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              <CountTile
                label="Journeys"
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
                label="Open actions"
                value={overviewCounts.actions}
                href={workHubHref("actions")}
                unavailable={
                  (canOpsTasks && opsTasksQ.isError) ||
                  (canWorkflowTask && workflowTasksQ.isError)
                }
              />
              <CountTile
                label="Approvals"
                value={overviewCounts.approvals}
                href={workHubHref("approvals")}
              />
              <CountTile
                label="Exceptions"
                value={overviewCounts.exceptions}
                href={workHubHref("exceptions")}
              />
              <CountTile
                label="Alerts"
                value={overviewCounts.alerts}
                href={workHubHref("notifications")}
                unavailable={canAlerts && alertsQ.isError}
              />
            </div>
            <p className="type-sm text-[var(--text-secondary)]">
              Mode: <strong>{chromeMode}</strong>
              {activeVerticalId
                ? ` · vertical ${shortId(activeVerticalId, 12)}`
                : " · platform-wide dual-mode lists"}
              . Domain ownership stays with P5–P12 — this hub only coordinates.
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
                Cross-domain journeys
              </h2>
              <p className="type-sm text-[var(--text-secondary)]">
                Templates for monitoring end-to-end processes. Domain services
                remain authoritative — this hub does not invent orchestration
                state or fake completion.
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
                      <Link href={j.monitorHref}>Monitor</Link>
                    </Button>
                    {j.startHref ? (
                      <Button asChild size="sm" variant="outline">
                        <Link href={j.startHref}>Open domain</Link>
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
              <EdgeForbiddenState description="Requires platform:workflow:read." />
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="type-sm text-[var(--text-secondary)]">
                    Authoritative P7 workflow engine
                    {scope ? " · scoped by vertical→product" : " · platform-wide"}{" "}
                    ·{" "}
                    <Link
                      className="underline"
                      href="/edge/provisioning/workflows?section=instances"
                    >
                      open studio
                    </Link>
                  </p>
                  <DomainChip label="P7 Workflow" />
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
                  <EdgeLoadingState label="Loading workflow instances…" />
                ) : instancesQ.isError ? (
                  <EdgeErrorState
                    error={instancesQ.error}
                    onRetry={() => void instancesQ.refetch()}
                  />
                ) : filteredInstances.length === 0 ? (
                  <EdgeEmptyState
                    title="No workflow instances"
                    description="Nothing in the recent instance window for this scope/filter."
                  />
                ) : (
                  <RowTable
                    headers={[
                      "Instance",
                      "Type",
                      "State",
                      "Step",
                      "Correlation",
                      "Updated",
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
                              Stages
                            </Button>
                            <Button asChild variant="ghost" size="sm">
                              <Link
                                href={`/edge/provisioning/workflows/${w.id}`}
                              >
                                Open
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
                      Previous
                    </Button>
                    <span className="type-xs text-[var(--text-secondary)]">
                      Offset {listOffset}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={filteredInstances.length < PAGE_SIZE}
                      onClick={() => setListOffset((o) => o + PAGE_SIZE)}
                    >
                      Next
                    </Button>
                  </div>
                ) : null}
                {inspectWorkflowId ? (
                  <div
                    className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-3)]"
                    data-testid="work-workflow-inspector"
                    role="region"
                    aria-label="Workflow journey inspector"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="type-sm font-medium">
                        Journey · {shortId(inspectWorkflowId, 12)}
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
                            Retry (authorized)
                          </Button>
                        ) : null}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setInspectWorkflowId(null)}
                        >
                          Close
                        </Button>
                      </div>
                    </div>
                    {inspectInstance ? (
                      <div className="space-y-1">
                        <p className="type-xs text-[var(--text-secondary)]">
                          Correlation{" "}
                          {shortId(inspectInstance.correlationId, 14)}
                          {inspectInstance.subscriptionId
                            ? ` · subscription ${shortId(inspectInstance.subscriptionId)}`
                            : ""}
                          {inspectInstance.provisioningRequestId
                            ? ` · provisioning ${shortId(inspectInstance.provisioningRequestId)}`
                            : ""}
                          {inspectInstance.deadlineAt
                            ? ` · deadline ${formatWhen(inspectInstance.deadlineAt)}`
                            : ""}
                        </p>
                        {summarizeExecutionContext(
                          inspectInstance.executionContext,
                        ).length > 0 ? (
                          <p
                            className="type-xs text-[var(--text-secondary)]"
                            data-testid="work-execution-context"
                          >
                            Execution context keys:{" "}
                            {summarizeExecutionContext(
                              inspectInstance.executionContext,
                            ).join(", ")}{" "}
                            (P7 snapshot — not a separate saga API)
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                    <p className="type-xs text-[var(--text-secondary)]">
                      Stages + history from authoritative P7 APIs — no fabricated
                      progress percentage.
                    </p>
                    {inspectStepsQ.isLoading ? (
                      <EdgeLoadingState label="Loading stages…" />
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
                        Correlation timeline
                      </h4>
                      {inspectHistoryQ.isLoading && inspectStepsQ.isLoading ? (
                        <EdgeLoadingState label="Loading timeline…" />
                      ) : journeyTimeline.length === 0 ? (
                        <EdgeEmptyState title="No timeline events yet" />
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
                      aria-label="Saga checkpoints and compensations"
                    >
                      <h4 className="type-sm font-medium">
                        Saga inspect (P7 checkpoints / compensations)
                      </h4>
                      <p className="type-xs text-[var(--text-secondary)]">
                        Authoritative read of existing P7 saga artifacts — not a
                        second orchestration engine.
                      </p>
                      {inspectCheckpointsQ.isLoading ||
                      inspectCompensationsQ.isLoading ? (
                        <EdgeLoadingState label="Loading saga artifacts…" />
                      ) : (
                        <div className="grid gap-[var(--space-3)] md:grid-cols-2">
                          <div>
                            <p className="type-xs font-medium mb-1">
                              Checkpoints ({inspectCheckpoints.length})
                            </p>
                            {inspectCheckpoints.length === 0 ? (
                              <EdgeEmptyState title="No checkpoints" />
                            ) : (
                              <RowTable
                                caption="Workflow checkpoints"
                                headers={["Seq", "Step", "Created"]}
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
                              <EdgeEmptyState title="No compensations" />
                            ) : (
                              <RowTable
                                caption="Workflow compensations"
                                headers={["Handler", "Status", "Order"]}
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
                    <h3 className="type-sm font-medium">Dead letters</h3>
                    <DomainChip label="P7 DLQ" />
                  </div>
                  {deadLettersQ.isLoading ? (
                    <EdgeLoadingState label="Loading dead letters…" />
                  ) : deadLetters.length === 0 ? (
                    <EdgeEmptyState title="No dead letters" />
                  ) : (
                    <RowTable headers={["Id", "Status", "Detail"]}>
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
              aria-label="Assignment filter"
              data-testid="work-assignment-filter"
            >
              {(
                [
                  ["ALL", "All tasks"],
                  ["MINE", "My tasks"],
                  ["UNASSIGNED", "Unassigned"],
                  ["TEAM", "Team assigned"],
                  ["OVERDUE", "Overdue"],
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
              Team queue uses P9 <code>assigned_team</code>. Formal on-call
              escalation membership remains in Operations · On-call — not a
              second escalation engine.
            </p>
            {(isContextSwitching || contextSwitchStatus === "error") && (
              <div
                className="rounded-[var(--radius-md)] border border-[var(--warning,var(--border))] bg-[var(--surface-2)] p-[var(--space-3)]"
                data-testid="work-action-switch"
              >
                <p className="type-sm font-medium">
                  Client action · workspace switch ({contextSwitchStatus})
                </p>
                <p className="type-xs text-[var(--text-secondary)]">
                  Not a persisted server task. Wait for synchronizing → idle, or
                  retry from the workspace switcher on error.
                </p>
              </div>
            )}
            {!canOpsTasks && !canWorkflowTask ? (
              <EdgeForbiddenState description="Requires ops or workflow task read." />
            ) : (
              <>
                <div className="space-y-[var(--space-2)]">
                  <div className="flex items-center gap-2">
                    <h3 className="type-sm font-medium">Operational tasks</h3>
                    <DomainChip label="P9 Ops" />
                  </div>
                  {!canOpsTasks ? (
                    <p className="type-xs text-[var(--text-secondary)]">
                      No ops task permission.
                    </p>
                  ) : opsTasksQ.isLoading ? (
                    <EdgeLoadingState />
                  ) : opsTasksQ.isError ? (
                    <EdgeErrorState
                      error={opsTasksQ.error}
                      onRetry={() => void opsTasksQ.refetch()}
                    />
                  ) : openOpsTasks.length === 0 ? (
                    <EdgeEmptyState title="No open operational tasks" />
                  ) : (
                    <RowTable
                      headers={[
                        "Title",
                        "Status",
                        "Priority",
                        "Assignee",
                        "Team",
                        "Due",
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
                            {t.assignedTo ?? "Unassigned"}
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
                                Open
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
                    <h3 className="type-sm font-medium">Workflow human tasks</h3>
                    <DomainChip label="P7 Tasks" />
                  </div>
                  {!canWorkflowTask ? (
                    <p className="type-xs text-[var(--text-secondary)]">
                      No workflow task permission.
                    </p>
                  ) : workflowTasksQ.isLoading ? (
                    <EdgeLoadingState />
                  ) : workflowTasksQ.isError ? (
                    <EdgeErrorState
                      error={workflowTasksQ.error}
                      onRetry={() => void workflowTasksQ.refetch()}
                    />
                  ) : openWorkflowTasks.length === 0 ? (
                    <EdgeEmptyState title="No open workflow tasks" />
                  ) : (
                    <RowTable
                      headers={["Task", "Type", "Status", "Assignee", "Due", ""]}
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
                            {t.assignee ?? "Unassigned"}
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
                                  Claim
                                </Button>
                              ) : null}
                              <Button asChild variant="ghost" size="sm">
                                <Link
                                  href={`/edge/provisioning/workflows/tasks/${t.id}`}
                                >
                                  Open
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
              Approval Center aggregates domain inboxes. Decisions call each
              domain&apos;s authoritative API — no local-only approve.
            </p>
            <div className="space-y-[var(--space-2)]">
              <div className="flex items-center gap-2">
                <h3 className="type-sm font-medium">Sales approvals</h3>
                <DomainChip label="P4/P5 Sales" />
              </div>
              {!canSalesApprovals ? (
                <p className="type-xs text-[var(--text-secondary)]">
                  No sales approvals permission.
                </p>
              ) : salesApprovalsQ.isLoading ? (
                <EdgeLoadingState />
              ) : salesApprovalsQ.isError ? (
                <EdgeErrorState
                  error={salesApprovalsQ.error}
                  onRetry={() => void salesApprovalsQ.refetch()}
                />
              ) : salesApprovals.length === 0 ? (
                <EdgeEmptyState title="No pending sales approvals" />
              ) : (
                <>
                  <label className="block type-xs text-[var(--text-secondary)]">
                    Decision notes
                    <textarea
                      className="mt-1 w-full rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-2 type-sm"
                      rows={2}
                      value={decisionNotes}
                      onChange={(e) => setDecisionNotes(e.target.value)}
                      data-testid="work-approval-notes"
                    />
                  </label>
                  <RowTable
                    headers={["Id", "Subject", "Requester", "Created", ""]}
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
                                    : "Approve"}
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
                                  Reject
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
                <h3 className="type-sm font-medium">Workflow approval tasks</h3>
                <DomainChip label="P7 Tasks" />
              </div>
              {!canWorkflowTask ? (
                <p className="type-xs text-[var(--text-secondary)]">
                  No workflow task permission.
                </p>
              ) : pendingApprovalTasks.length === 0 ? (
                <EdgeEmptyState title="No pending workflow approvals" />
              ) : (
                <RowTable headers={["Task", "Permission", "Status", ""]}>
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
                              Open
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
                                Approve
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
                                Reject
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
                <h3 className="type-sm font-medium">Subscription approvals</h3>
                <DomainChip label="P5 Subscriptions" />
              </div>
              {!canSubApprovals ? (
                <p className="type-xs text-[var(--text-secondary)]">
                  No subscription approvals permission.
                </p>
              ) : subApprovalsQ.isLoading ? (
                <EdgeLoadingState />
              ) : subApprovalsQ.isError ? (
                <EdgeErrorState
                  error={subApprovalsQ.error}
                  onRetry={() => void subApprovalsQ.refetch()}
                />
              ) : subApprovals.length === 0 ? (
                <EdgeEmptyState title="No subscription approvals returned" />
              ) : (
                <RowTable
                  headers={["Id", "Type", "Subscription", "Change", "Status", ""]}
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
                                  Approve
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
                                    Reject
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
                <h3 className="type-sm font-medium">Ops change approvals</h3>
                <DomainChip label="P9 Changes" />
              </div>
              {!canOpsChanges ? (
                <p className="type-xs text-[var(--text-secondary)]">
                  No operations changes permission.
                </p>
              ) : opsChangesQ.isLoading ? (
                <EdgeLoadingState />
              ) : opsChanges.length === 0 ? (
                <EdgeEmptyState title="No pending ops change approvals" />
              ) : (
                <RowTable headers={["Id", "Title", "Status", ""]}>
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
                                Approve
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
                                Reject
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
              Exceptions stay owned by their domain. Closing UI rows does not
              clear unresolved failures — use authoritative recovery operations.
            </p>
            <div className="flex flex-wrap gap-2">
              {canFlagOpsExceptions ? (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={flagExpiredOps.isPending}
                  onClick={() => flagExpiredOps.mutate()}
                >
                  Flag expired ops exceptions
                </Button>
              ) : null}
              {canExpireTenantExceptions ? (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={expireTenantExc.isPending}
                  onClick={() => expireTenantExc.mutate()}
                >
                  Expire due tenant exceptions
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
                <h3 className="type-sm font-medium">Recovery operations</h3>
                <DomainChip label="P9 Recovery" />
              </div>
              {!canRecoveryRead ? (
                <p className="type-xs text-[var(--text-secondary)]">No access</p>
              ) : recoveryQ.isLoading ? (
                <EdgeLoadingState />
              ) : recoveryOps.length === 0 ? (
                <EdgeEmptyState title="No recovery operations in scope" />
              ) : (
                <RowTable
                  caption="Recovery operations"
                  headers={["Id", "Status", "Detail", ""]}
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
                            Open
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
                <h3 className="type-sm font-medium">Operational exceptions</h3>
                <DomainChip label="P9 Ops" />
              </div>
              {!canOpsExceptions ? (
                <p className="type-xs text-[var(--text-secondary)]">No access</p>
              ) : opsExceptionsQ.isLoading ? (
                <EdgeLoadingState />
              ) : opsExceptionsQ.isError ? (
                <EdgeErrorState
                  error={opsExceptionsQ.error}
                  onRetry={() => void opsExceptionsQ.refetch()}
                />
              ) : opsExceptions.filter((e) => isOpenWorkStatus(e.status))
                  .length === 0 ? (
                <EdgeEmptyState title="No open operational exceptions" />
              ) : (
                <RowTable headers={["Title", "Status", "Owner", "Expires", ""]}>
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
                              Open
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
                <h3 className="type-sm font-medium">Tenant exceptions</h3>
                <DomainChip label="P8 TM" />
              </div>
              {!canTenantExceptions ? (
                <p className="type-xs text-[var(--text-secondary)]">No access</p>
              ) : tenantExceptionsQ.isLoading ? (
                <EdgeLoadingState />
              ) : tenantExceptions.filter((e) =>
                  isOpenWorkStatus(String(e.status)),
                ).length === 0 ? (
                <EdgeEmptyState title="No open tenant exceptions" />
              ) : (
                <RowTable headers={["Type", "Status", "Tenant", ""]}>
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
                              Open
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
                    Billing reconciliation exceptions
                  </h3>
                  <DomainChip label="P6 Recon · platform" />
                </div>
                {!canRecon ? (
                  <p className="type-xs text-[var(--text-secondary)]">No access</p>
                ) : reconExceptionsQ.isLoading ? (
                  <EdgeLoadingState />
                ) : reconExceptions.length === 0 ? (
                  <EdgeEmptyState title="No open recon exceptions" />
                ) : (
                  <RowTable
                    caption="Billing reconciliation exceptions"
                    headers={["Id", "Status", ""]}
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
                                  Open
                                </Link>
                              </Button>
                              {canResolveRecon && id ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={resolveReconExc.isPending}
                                  onClick={() => resolveReconExc.mutate(id)}
                                >
                                  Resolve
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
                Billing recon exceptions are platform-wide (no vertical column) —
                switch to Global Console to inspect them.
              </p>
            )}
          </section>
        ) : null}

        {section === "activity" ? (
          <section className="space-y-[var(--space-4)]" data-testid="work-activity">
            <div className="flex items-center gap-2">
              <h3 className="type-sm font-medium">Security audit events</h3>
              <DomainChip label="P12 Audit" />
            </div>
            <p className="type-xs text-[var(--text-secondary)]">
              Projection of security audit — not a complete business activity
              ledger. Tenant activity remains on tenant detail records.
            </p>
            {!canAudit ? (
              <EdgeForbiddenState description="Requires audit:read." />
            ) : auditQ.isLoading ? (
              <EdgeLoadingState />
            ) : auditQ.isError ? (
              <EdgeErrorState
                error={auditQ.error}
                onRetry={() => void auditQ.refetch()}
              />
            ) : auditRows.length === 0 ? (
              <EdgeEmptyState title="No audit events in scope" />
            ) : (
              <RowTable headers={["When", "Type", "Actor", ""]}>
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
              Edge Notification Center uses operational alerts + delivery log
              (P9). Acknowledge updates the ops alert lifecycle. Identity inbox
              mark-as-read stays on{" "}
              <Link
                href="/identity/users"
                className="underline underline-offset-2"
              >
                Identity
              </Link>{" "}
              — intentional SoT split (not merged here).
            </p>
            <div className="space-y-[var(--space-2)]">
              <div className="flex items-center gap-2">
                <h3 className="type-sm font-medium">Operational alerts</h3>
                <DomainChip label="P9 Alerts" />
              </div>
              {!canAlerts ? (
                <EdgeForbiddenState description="Requires platform:operations:alerts:read." />
              ) : alertsQ.isLoading ? (
                <EdgeLoadingState />
              ) : alertsQ.isError ? (
                <EdgeErrorState
                  error={alertsQ.error}
                  onRetry={() => void alertsQ.refetch()}
                />
              ) : alerts.length === 0 ? (
                <EdgeEmptyState title="No open alerts in scope" />
              ) : (
                <RowTable headers={["Title", "Severity", "Status", ""]}>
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
                              Acknowledge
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
                              Open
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
                <h3 className="type-sm font-medium">Notification deliveries</h3>
                <DomainChip label="P9 Delivery" />
              </div>
              <p className="type-xs text-[var(--text-secondary)]">
                Delivery states come from the operations notification log —
                created/queued/sent/failed as returned by the API.
              </p>
              {!canNotifDelivery ? (
                <p className="type-xs text-[var(--text-secondary)]">No access</p>
              ) : deliveriesQ.isLoading ? (
                <EdgeLoadingState />
              ) : deliveriesQ.isError ? (
                <EdgeErrorState
                  error={deliveriesQ.error}
                  onRetry={() => void deliveriesQ.refetch()}
                />
              ) : deliveries.length === 0 ? (
                <EdgeEmptyState title="No delivery rows" />
              ) : (
                <RowTable headers={["Id", "Channel", "Status", ""]}>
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
                            Ops log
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
