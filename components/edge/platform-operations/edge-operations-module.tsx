"use client";

/**
 * P9 — Edge Admin Console: Platform Operations Center.
 * Tabbed control plane — API state only; never invent live health metrics.
 */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fieldControlClass } from "@/components/ui/field-control";
import { Select } from "@/components/ui/form";
import { ListOrUuidField } from "@/components/edge/list-or-uuid-field";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeForbiddenState,
  EdgeLoadingState,
} from "@/components/edge/states";
import {
  EdgeStudioShell,
  useStudioSectionParam,
  type StudioSectionGroup,
} from "@/components/edge/studio";
import { edgeApi } from "@/lib/api/edge";
import { badgeToneFromStatus } from "@/lib/design-system/status";
import { hasAnyEdgePermission, hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type {
  AutomationDefinitionRecord,
  CapacityMeasurementRecord,
  ChangeRequestRecord,
  IncidentRecord,
  MaintenanceWindowRecord,
  MonitoringProbeRecord,
  NotificationDeliveryRecord,
  OnCallRotationRecord,
  OperationalAlertRecord,
  OperationalExceptionRecord,
  OperationalRiskRecord,
  OperationalTaskRecord,
  OperationsListPage,
  OperationsOverview,
  PlatformServiceRecord,
  ProblemRecord,
  RecoveryEvidenceKind,
  RecoveryOperationRecord,
  ReleaseRecord,
  RunbookRecord,
  ServiceCatalogListPage,
  ServiceRequestRecord,
  SloDefinitionRecord,
  StatusComponentRecord,
  StatusPublicationRecord,
} from "@/types/edge-platform-operations";

type TabId =
  | "overview"
  | "services"
  | "alerts"
  | "incidents"
  | "problems"
  | "changes"
  | "releases"
  | "notifications"
  | "maintenance"
  | "requests"
  | "tasks"
  | "oncall"
  | "reliability"
  | "recovery"
  | "runbooks"
  | "status"
  | "risks"
  | "automation";

const TABS: { id: TabId; label: string; permission: string }[] = [
  { id: "overview", label: "Vue d’ensemble", permission: "platform:operations:overview:read" },
  { id: "services", label: "Services", permission: "platform:service_catalog:read" },
  { id: "alerts", label: "Alertes", permission: "platform:operations:alerts:read" },
  { id: "incidents", label: "Incidents", permission: "platform:operations:incidents:read" },
  { id: "problems", label: "Problèmes", permission: "platform:operations:problems:read" },
  { id: "changes", label: "Changements", permission: "platform:operations:changes:read" },
  { id: "releases", label: "Mises en production", permission: "platform:operations:releases:read" },
  {
    id: "notifications",
    label: "Notifications",
    permission: "platform:operations:notifications:read",
  },
  {
    id: "maintenance",
    label: "Maintenance",
    permission: "platform:operations:maintenance:read",
  },
  { id: "requests", label: "Demandes", permission: "platform:operations:requests:read" },
  { id: "tasks", label: "Tâches", permission: "platform:operations:tasks:read" },
  { id: "oncall", label: "Astreinte", permission: "platform:operations:oncall:read" },
  { id: "reliability", label: "Fiabilité", permission: "platform:operations:slo:read" },
  { id: "recovery", label: "Reprise", permission: "platform:operations:recovery:read" },
  { id: "runbooks", label: "Procédures", permission: "platform:operations:runbooks:read" },
  { id: "status", label: "Statut", permission: "platform:operations:status:read" },
  { id: "risks", label: "Risques", permission: "platform:operations:risks:read" },
  {
    id: "automation",
    label: "Automatisation",
    permission: "platform:operations:automation:read",
  },
];

const OPS_SECTION_IDS = TABS.map((t) => t.id) as TabId[];

const OPS_STUDIO_GROUPS: { title: string; itemIds: TabId[] }[] = [
  { title: "Vue d’ensemble", itemIds: ["overview"] },
  {
    title: "Santé du service",
    itemIds: ["services", "alerts", "reliability"],
  },
  {
    title: "Incidents et problèmes",
    itemIds: ["incidents", "problems", "recovery"],
  },
  {
    title: "Changements et mises en production",
    itemIds: ["changes", "releases", "maintenance", "requests", "tasks"],
  },
  { title: "Statut", itemIds: ["status", "notifications"] },
  {
    title: "Procédures et astreinte",
    itemIds: ["runbooks", "oncall", "risks", "automation"],
  },
];

const READ_PERMS = [
  ...TABS.map((t) => t.permission),
  "platform:operations:capacity:read",
  "platform:service_catalog:manage",
];

const RECOVERY_EVIDENCE_KINDS: RecoveryEvidenceKind[] = [
  "PROVIDER_TICKET",
  "BACKUP_JOB_ID",
  "DR_EXERCISE_REF",
  "MANUAL_OVERRIDE",
];

function unwrapPage<T>(data: unknown): OperationsListPage<T> {
  if (Array.isArray(data)) {
    return { items: data as T[], total: data.length };
  }
  const raw = data as
    | { data?: OperationsListPage<T> | T[] }
    | OperationsListPage<T>
    | undefined;
  if (raw && typeof raw === "object" && "items" in raw && Array.isArray(raw.items)) {
    const page = raw as OperationsListPage<T>;
    return { items: page.items, total: page.total ?? page.items.length };
  }
  if (raw && typeof raw === "object" && "data" in raw && raw.data) {
    const inner = raw.data;
    if (Array.isArray(inner)) {
      return { items: inner as T[], total: inner.length };
    }
    if (inner && typeof inner === "object" && "items" in inner) {
      const page = inner as OperationsListPage<T>;
      return {
        items: page.items ?? [],
        total: page.total ?? (page.items?.length ?? 0),
      };
    }
  }
  return { items: [] as T[], total: 0 };
}

function unwrapOverview(data: unknown): OperationsOverview | null {
  const raw = data as { data?: OperationsOverview } | OperationsOverview | undefined;
  if (!raw) return null;
  if ("catalog" in raw) return raw;
  if ("data" in raw && raw.data) return raw.data;
  return null;
}

function unwrapCatalog(data: unknown): ServiceCatalogListPage {
  return unwrapPage<PlatformServiceRecord>(data);
}

function errMsg(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}

function statusTone(
  status: string | undefined,
): "default" | "success" | "warning" | "danger" | "info" {
  return badgeToneFromStatus(status);
}

function formatWhen(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("fr-FR");
  } catch {
    return iso;
  }
}

function DenseTable({
  headers,
  children,
  testId,
}: {
  headers: string[];
  children: ReactNode;
  testId?: string;
}) {
  return (
    <div className="overflow-x-auto border border-[var(--border)]" data-testid={testId}>
      <table className="w-full min-w-[40rem] border-collapse text-left type-sm">
        <thead className="border-b border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-muted)]">
          <tr>
            {headers.map((h) => (
              <th key={h} className="px-3 py-2 font-medium">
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

function QueryShell({
  loading,
  error,
  empty,
  emptyTitle,
  emptyDescription,
  children,
}: {
  loading: boolean;
  error: unknown;
  empty: boolean;
  emptyTitle: string;
  emptyDescription: string;
  children: ReactNode;
}) {
  if (loading) return <EdgeLoadingState />;
  if (error) {
    return (
      <EdgeErrorState
        title="Indisponible"
        description={errMsg(error)}
      />
    );
  }
  if (empty) {
    return <EdgeEmptyState title={emptyTitle} description={emptyDescription} />;
  }
  return <>{children}</>;
}

function canAckAlert(status: string): boolean {
  const s = status.toUpperCase();
  return !["ACKNOWLEDGED", "RESOLVED", "SUPPRESSED", "CLOSED"].includes(s);
}

function canResolveAlert(status: string): boolean {
  const s = status.toUpperCase();
  return !["RESOLVED", "CLOSED"].includes(s);
}

function canAckIncident(status: string): boolean {
  const s = status.toUpperCase();
  return ["OPEN", "DETECTED", "NEW", "TRIGGERED"].includes(s);
}

function canSubmitChange(status: string): boolean {
  return status.toUpperCase() === "DRAFT";
}

function canApproveRejectChange(status: string): boolean {
  const s = status.toUpperCase();
  return ["SUBMITTED", "PENDING_APPROVAL", "IN_REVIEW"].includes(s);
}

export function EdgeOperationsModule() {
  const { permissions, activeVerticalId } = useEdgePlatform();
  const qc = useQueryClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [tab, setTab] = useStudioSectionParam<TabId>("overview", OPS_SECTION_IDS);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(
    null,
  );

  const canOverview = hasEdgePermission(permissions, "platform:operations:overview:read");
  const canReadServices = hasEdgePermission(permissions, "platform:service_catalog:read");
  const canManageServices = hasEdgePermission(permissions, "platform:service_catalog:manage");
  const canAlertsRead = hasEdgePermission(permissions, "platform:operations:alerts:read");
  const canAlertsManage = hasEdgePermission(permissions, "platform:operations:alerts:manage");
  const canIncidentsRead = hasEdgePermission(permissions, "platform:operations:incidents:read");
  const canIncidentsManage = hasEdgePermission(permissions, "platform:operations:incidents:manage");
  const canIncidentsApprove = hasEdgePermission(
    permissions,
    "platform:operations:incidents:approve",
  );
  const canProblemsRead = hasEdgePermission(permissions, "platform:operations:problems:read");
  const canProblemsManage = hasEdgePermission(permissions, "platform:operations:problems:manage");
  const canChangesRead = hasEdgePermission(permissions, "platform:operations:changes:read");
  const canChangesManage = hasEdgePermission(permissions, "platform:operations:changes:manage");
  const canChangesApprove = hasEdgePermission(permissions, "platform:operations:changes:approve");
  const canReleasesRead = hasEdgePermission(permissions, "platform:operations:releases:read");
  const canReleasesManage = hasEdgePermission(permissions, "platform:operations:releases:manage");
  const canNotificationsRead = hasEdgePermission(
    permissions,
    "platform:operations:notifications:read",
  );
  const canNotificationsManage = hasEdgePermission(
    permissions,
    "platform:operations:notifications:manage",
  );
  const canMaintRead = hasEdgePermission(permissions, "platform:operations:maintenance:read");
  const canMaintManage = hasEdgePermission(permissions, "platform:operations:maintenance:manage");
  const canRequestsRead = hasEdgePermission(permissions, "platform:operations:requests:read");
  const canRequestsManage = hasEdgePermission(permissions, "platform:operations:requests:manage");
  const canTasksRead = hasEdgePermission(permissions, "platform:operations:tasks:read");
  const canTasksManage = hasEdgePermission(permissions, "platform:operations:tasks:manage");
  const canOncallRead = hasEdgePermission(permissions, "platform:operations:oncall:read");
  const canSloRead = hasEdgePermission(permissions, "platform:operations:slo:read");
  const canCapacityRead = hasEdgePermission(permissions, "platform:operations:capacity:read");
  const canRecoveryRead = hasEdgePermission(permissions, "platform:operations:recovery:read");
  const canRecoveryManage = hasEdgePermission(permissions, "platform:operations:recovery:manage");
  const canRunbooksRead = hasEdgePermission(permissions, "platform:operations:runbooks:read");
  const canRunbooksManage = hasEdgePermission(permissions, "platform:operations:runbooks:manage");
  const canStatusRead = hasEdgePermission(permissions, "platform:operations:status:read");
  const canStatusPublish = hasEdgePermission(permissions, "platform:operations:status:publish");
  const canRisksRead = hasEdgePermission(permissions, "platform:operations:risks:read");
  const canRisksManage = hasEdgePermission(permissions, "platform:operations:risks:manage");
  const canAutomationRead = hasEdgePermission(permissions, "platform:operations:automation:read");
  const canAutomationManage = hasEdgePermission(
    permissions,
    "platform:operations:automation:manage",
  );
  const canAnalytics = hasEdgePermission(permissions, "platform:operations:analytics:read");

  const visibleTabs = useMemo(() => {
    return TABS.filter((t) => {
      if (t.id === "reliability") {
        return canSloRead || canCapacityRead;
      }
      return hasEdgePermission(permissions, t.permission);
    });
  }, [permissions, canSloRead, canCapacityRead]);

  const [serviceQ, setServiceQ] = useState("");
  const [serviceForm, setServiceForm] = useState({
    serviceCode: "",
    displayName: "",
    category: "CONTROL_PLANE",
    environment: "PRODUCTION",
  });

  const [alertForm, setAlertForm] = useState({
    fingerprint: "",
    title: "",
    sourceSystem: "",
    severity: "SEV3",
  });
  const [incidentForm, setIncidentForm] = useState({
    title: "",
    severity: "SEV3",
    category: "AVAILABILITY",
  });
  const [changeForm, setChangeForm] = useState({
    title: "",
    changeType: "NORMAL",
    riskLevel: "MEDIUM",
  });
  const [maintForm, setMaintForm] = useState({
    title: "",
    reason: "",
    startsAt: "",
    endsAt: "",
  });
  const [taskForm, setTaskForm] = useState({
    title: "",
    priority: "P3",
  });
  const [problemForm, setProblemForm] = useState({
    title: "",
    priority: "P3",
  });
  const [requestForm, setRequestForm] = useState({
    category: "ACCESS",
    title: "",
    description: "",
    priority: "P3",
  });
  const [runbookForm, setRunbookForm] = useState({
    code: "",
    title: "",
    body: "",
  });
  const [riskForm, setRiskForm] = useState({
    title: "",
    category: "AVAILABILITY",
  });
  const [exceptionForm, setExceptionForm] = useState({
    title: "",
    scope: "",
    justification: "",
    expiresAt: "",
  });
  const [automationForm, setAutomationForm] = useState({
    code: "",
    title: "",
    triggerType: "MANUAL",
  });
  const [statusForm, setStatusForm] = useState({
    componentCode: "",
    componentDisplayName: "",
    publicStatus: "UNKNOWN",
    message: "",
  });
  const [approvePublicationId, setApprovePublicationId] = useState("");
  const [recentPublicationIds, setRecentPublicationIds] = useState<string[]>([]);
  const [recoveryEvidenceRef, setRecoveryEvidenceRef] = useState("");
  const [recoveryEvidenceKind, setRecoveryEvidenceKind] =
    useState<RecoveryEvidenceKind>("PROVIDER_TICKET");
  const [recoveryEvidenceJustification, setRecoveryEvidenceJustification] = useState("");
  const [releaseForm, setReleaseForm] = useState({
    version: "",
    environment: "PRODUCTION",
    buildRef: "",
  });
  const [notificationForm, setNotificationForm] = useState({
    eventType: "",
    channel: "EMAIL",
    destination: "",
  });
  const [probeForm, setProbeForm] = useState({
    sourceId: "",
    probeType: "HTTP",
    outcome: "UNKNOWN",
    latencyMs: "",
  });
  const [rowBusyId, setRowBusyId] = useState<string | null>(null);

  function invalidateOps() {
    void qc.invalidateQueries({ queryKey: ["p9"] });
  }

  const overviewQ = useQuery({
    queryKey: ["p9", "overview", activeVerticalId ?? "all"],
    queryFn: () =>
      edgeApi.getOperationsOverview({
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled: canOverview && tab === "overview",
  });

  const analyticsQ = useQuery({
    queryKey: ["p9", "analytics", activeVerticalId ?? "all"],
    queryFn: () =>
      edgeApi.getOperationsAnalytics({
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled: canAnalytics && tab === "overview",
  });

  const servicesQ = useQuery({
    queryKey: ["p9", "services", serviceQ, activeVerticalId ?? "all"],
    queryFn: () => edgeApi.listPlatformServices({ q: serviceQ || undefined, limit: 50 }),
    enabled:
      canReadServices && (tab === "services" || tab === "alerts"),
  });

  const alertsQ = useQuery({
    queryKey: ["p9", "alerts", activeVerticalId ?? "all"],
    queryFn: () =>
      edgeApi.listOperationalAlerts({
        limit: 50,
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled: canAlertsRead && tab === "alerts",
  });

  const incidentsQ = useQuery({
    queryKey: ["p9", "incidents", activeVerticalId ?? "all"],
    queryFn: () =>
      edgeApi.listIncidents({
        limit: 50,
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled: canIncidentsRead && tab === "incidents",
  });

  const majorIncidentsQ = useQuery({
    queryKey: ["p9", "major-incidents", activeVerticalId ?? "all"],
    queryFn: () =>
      edgeApi.listMajorIncidents({
        limit: 50,
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled: canIncidentsRead && tab === "incidents",
  });

  const incidentDetailQ = useQuery({
    queryKey: ["p9", "incident", selectedIncidentId],
    queryFn: async () => {
      const { data } = await edgeApi.getIncident(selectedIncidentId!);
      return data;
    },
    enabled: canIncidentsRead && tab === "incidents" && Boolean(selectedIncidentId),
  });

  // URL → state sync (deep link / back-forward) without setState-in-effect:
  // adjust state during render when the param changes (React docs pattern).
  const incidentFromUrl = searchParams.get("incident")?.trim() || null;
  const [lastIncidentFromUrl, setLastIncidentFromUrl] = useState<string | null>(
    null,
  );
  if (incidentFromUrl !== lastIncidentFromUrl) {
    setLastIncidentFromUrl(incidentFromUrl);
    if (incidentFromUrl) {
      setTab("incidents");
      setSelectedIncidentId(incidentFromUrl);
    }
  }

  // Topbar notifications deep-link: /edge/operations?alert=<id>
  const alertFromUrl = searchParams.get("alert")?.trim() || null;
  const [lastAlertFromUrl, setLastAlertFromUrl] = useState<string | null>(null);
  if (alertFromUrl !== lastAlertFromUrl) {
    setLastAlertFromUrl(alertFromUrl);
    if (alertFromUrl && canAlertsRead) {
      setTab("alerts");
    }
  }

  useEffect(() => {
    if (!alertFromUrl || tab !== "alerts") return;
    const el = document.getElementById(`ops-alert-${alertFromUrl}`);
    el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [alertFromUrl, tab]);

  function openIncident(id: string) {
    setSelectedIncidentId(id);
    setTab("incidents");
    const params = new URLSearchParams(searchParams.toString());
    params.set("incident", id);
    router.replace(`?${params.toString()}`, { scroll: false });
  }

  function clearIncident() {
    setSelectedIncidentId(null);
    const params = new URLSearchParams(searchParams.toString());
    params.delete("incident");
    const qs = params.toString();
    router.replace(qs ? `?${qs}` : "?", { scroll: false });
  }

  const problemsQ = useQuery({
    queryKey: ["p9", "problems", activeVerticalId ?? "all"],
    queryFn: () => edgeApi.listProblems({ limit: 50 }),
    enabled: canProblemsRead && tab === "problems",
  });

  const changesQ = useQuery({
    queryKey: ["p9", "changes", activeVerticalId ?? "all"],
    queryFn: () => edgeApi.listChanges({ limit: 50 }),
    enabled: canChangesRead && tab === "changes",
  });

  const releasesQ = useQuery({
    queryKey: ["p9", "releases", activeVerticalId ?? "all"],
    queryFn: () => edgeApi.listReleases({ limit: 50 }),
    enabled: canReleasesRead && tab === "releases",
  });

  const notificationsQ = useQuery({
    queryKey: ["p9", "notifications", activeVerticalId ?? "all"],
    queryFn: () => edgeApi.listNotificationDeliveries({ limit: 50 }),
    enabled: canNotificationsRead && tab === "notifications",
  });

  const probesQ = useQuery({
    queryKey: ["p9", "probes", activeVerticalId ?? "all"],
    queryFn: () => edgeApi.listMonitoringProbes({ limit: 50 }),
    enabled: canAlertsRead && tab === "alerts",
  });

  const maintQ = useQuery({
    queryKey: ["p9", "maintenance", activeVerticalId ?? "all"],
    queryFn: () => edgeApi.listMaintenanceWindows({ limit: 50 }),
    enabled: canMaintRead && tab === "maintenance",
  });

  const requestsQ = useQuery({
    queryKey: ["p9", "requests", activeVerticalId ?? "all"],
    queryFn: () => edgeApi.listServiceRequests({ limit: 50 }),
    enabled: canRequestsRead && tab === "requests",
  });

  const tasksQ = useQuery({
    queryKey: ["p9", "tasks", activeVerticalId ?? "all"],
    queryFn: () => edgeApi.listOperationalTasks({ limit: 50 }),
    enabled: canTasksRead && tab === "tasks",
  });

  const oncallQ = useQuery({
    queryKey: ["p9", "oncall", activeVerticalId ?? "all"],
    queryFn: () => edgeApi.listOnCallRotations({ limit: 50 }),
    enabled: canOncallRead && tab === "oncall",
  });

  const sloQ = useQuery({
    queryKey: ["p9", "slo", activeVerticalId ?? "all"],
    queryFn: () => edgeApi.listSloDefinitions({ limit: 50 }),
    enabled: canSloRead && tab === "reliability",
  });

  const capacityQ = useQuery({
    queryKey: ["p9", "capacity", activeVerticalId ?? "all"],
    queryFn: () => edgeApi.listCapacityMeasurements({ limit: 50 }),
    enabled: canCapacityRead && tab === "reliability",
  });

  const recoveryQ = useQuery({
    queryKey: ["p9", "recovery", activeVerticalId ?? "all"],
    queryFn: () => edgeApi.listRecoveryOperations({ limit: 50 }),
    enabled: canRecoveryRead && tab === "recovery",
  });

  const runbooksQ = useQuery({
    queryKey: ["p9", "runbooks", activeVerticalId ?? "all"],
    queryFn: () => edgeApi.listRunbooks({ limit: 50 }),
    enabled: canRunbooksRead && tab === "runbooks",
  });

  const statusQ = useQuery({
    queryKey: ["p9", "status", activeVerticalId ?? "all"],
    queryFn: () => edgeApi.listStatusComponents({ limit: 50 }),
    enabled: canStatusRead && tab === "status",
  });

  const statusPagesQ = useQuery({
    queryKey: ["p9", "status-pages", activeVerticalId ?? "all"],
    queryFn: () => edgeApi.listStatusPages({ limit: 50 }),
    enabled: canStatusRead && tab === "status",
  });

  const risksQ = useQuery({
    queryKey: ["p9", "risks", activeVerticalId ?? "all"],
    queryFn: () => edgeApi.listOperationalRisks({ limit: 50 }),
    enabled: canRisksRead && tab === "risks",
  });

  const exceptionsQ = useQuery({
    queryKey: ["p9", "exceptions", activeVerticalId ?? "all"],
    queryFn: () => edgeApi.listOperationalExceptions({ limit: 50 }),
    enabled: canRisksRead && tab === "risks",
  });

  const automationsQ = useQuery({
    queryKey: ["p9", "automations", activeVerticalId ?? "all"],
    queryFn: () => edgeApi.listAutomations({ limit: 50 }),
    enabled: canAutomationRead && tab === "automation",
  });

  const registerService = useMutation({
    mutationFn: () =>
      edgeApi.registerPlatformService({
        serviceCode: serviceForm.serviceCode.trim(),
        displayName: serviceForm.displayName.trim(),
        category: serviceForm.category,
        environment: serviceForm.environment,
        observationStatus: "CONFIGURED",
      }),
    onSuccess: () => {
      setServiceForm({
        serviceCode: "",
        displayName: "",
        category: "CONTROL_PLANE",
        environment: "PRODUCTION",
      });
      invalidateOps();
    },
  });

  const ingestAlert = useMutation({
    mutationFn: () =>
      edgeApi.ingestOperationalAlert({
        fingerprint: alertForm.fingerprint.trim(),
        title: alertForm.title.trim(),
        sourceSystem: alertForm.sourceSystem.trim(),
        severity: alertForm.severity,
      }),
    onSuccess: () => {
      setAlertForm({ fingerprint: "", title: "", sourceSystem: "", severity: "SEV3" });
      invalidateOps();
    },
  });

  const createIncident = useMutation({
    mutationFn: () =>
      edgeApi.createIncident({
        title: incidentForm.title.trim(),
        severity: incidentForm.severity,
        category: incidentForm.category,
      }),
    onSuccess: () => {
      setIncidentForm({ title: "", severity: "SEV3", category: "AVAILABILITY" });
      invalidateOps();
    },
  });

  const createChange = useMutation({
    mutationFn: () =>
      edgeApi.createChange({
        title: changeForm.title.trim(),
        changeType: changeForm.changeType,
        riskLevel: changeForm.riskLevel,
      }),
    onSuccess: () => {
      setChangeForm({ title: "", changeType: "NORMAL", riskLevel: "MEDIUM" });
      invalidateOps();
    },
  });

  const createRelease = useMutation({
    mutationFn: () =>
      edgeApi.createRelease({
        version: releaseForm.version.trim(),
        environment: releaseForm.environment.trim() || undefined,
        buildRef: releaseForm.buildRef.trim() || undefined,
      }),
    onSuccess: () => {
      setReleaseForm({ version: "", environment: "PRODUCTION", buildRef: "" });
      invalidateOps();
    },
  });

  const recordNotification = useMutation({
    mutationFn: () =>
      edgeApi.recordNotificationDelivery({
        eventType: notificationForm.eventType.trim(),
        channel: notificationForm.channel.trim(),
        destination: notificationForm.destination.trim(),
      }),
    onSuccess: () => {
      setNotificationForm({ eventType: "", channel: "EMAIL", destination: "" });
      invalidateOps();
    },
  });

  const recordProbe = useMutation({
    mutationFn: () =>
      edgeApi.recordMonitoringProbe({
        sourceId: probeForm.sourceId.trim(),
        probeType: probeForm.probeType.trim(),
        outcome: probeForm.outcome.trim(),
        latencyMs: probeForm.latencyMs.trim()
          ? Number(probeForm.latencyMs)
          : undefined,
      }),
    onSuccess: () => {
      setProbeForm({ sourceId: "", probeType: "HTTP", outcome: "UNKNOWN", latencyMs: "" });
      invalidateOps();
    },
  });

  const createMaint = useMutation({
    mutationFn: () =>
      edgeApi.createMaintenanceWindow({
        title: maintForm.title.trim(),
        reason: maintForm.reason.trim(),
        startsAt: new Date(maintForm.startsAt).toISOString(),
        endsAt: new Date(maintForm.endsAt).toISOString(),
      }),
    onSuccess: () => {
      setMaintForm({ title: "", reason: "", startsAt: "", endsAt: "" });
      invalidateOps();
    },
  });

  const createTask = useMutation({
    mutationFn: () =>
      edgeApi.createOperationalTask({
        title: taskForm.title.trim(),
        priority: taskForm.priority,
      }),
    onSuccess: () => {
      setTaskForm({ title: "", priority: "P3" });
      invalidateOps();
    },
  });

  const createProblem = useMutation({
    mutationFn: () =>
      edgeApi.createProblem({
        title: problemForm.title.trim(),
        priority: problemForm.priority,
      }),
    onSuccess: () => {
      setProblemForm({ title: "", priority: "P3" });
      invalidateOps();
    },
  });

  const createRequest = useMutation({
    mutationFn: () =>
      edgeApi.createServiceRequest({
        category: requestForm.category.trim(),
        title: requestForm.title.trim(),
        description: requestForm.description.trim(),
        priority: requestForm.priority,
      }),
    onSuccess: () => {
      setRequestForm({ category: "ACCESS", title: "", description: "", priority: "P3" });
      invalidateOps();
    },
  });

  const createRunbook = useMutation({
    mutationFn: () =>
      edgeApi.createRunbook({
        code: runbookForm.code.trim(),
        title: runbookForm.title.trim(),
        body: runbookForm.body.trim(),
      }),
    onSuccess: () => {
      setRunbookForm({ code: "", title: "", body: "" });
      invalidateOps();
    },
  });

  const createRisk = useMutation({
    mutationFn: () =>
      edgeApi.createOperationalRisk({
        title: riskForm.title.trim(),
        category: riskForm.category.trim(),
      }),
    onSuccess: () => {
      setRiskForm({ title: "", category: "AVAILABILITY" });
      invalidateOps();
    },
  });

  const createException = useMutation({
    mutationFn: () =>
      edgeApi.createOperationalException({
        title: exceptionForm.title.trim(),
        scope: exceptionForm.scope.trim(),
        justification: exceptionForm.justification.trim(),
        expiresAt: new Date(exceptionForm.expiresAt).toISOString(),
      }),
    onSuccess: () => {
      setExceptionForm({ title: "", scope: "", justification: "", expiresAt: "" });
      invalidateOps();
    },
  });

  const createAutomation = useMutation({
    mutationFn: () =>
      edgeApi.createAutomation({
        code: automationForm.code.trim(),
        title: automationForm.title.trim(),
        triggerType: automationForm.triggerType.trim(),
      }),
    onSuccess: () => {
      setAutomationForm({ code: "", title: "", triggerType: "MANUAL" });
      invalidateOps();
    },
  });

  const publishStatus = useMutation({
    mutationFn: () =>
      edgeApi.publishStatusUpdate({
        componentCode: statusForm.componentCode.trim(),
        componentDisplayName: statusForm.componentDisplayName.trim(),
        publicStatus: statusForm.publicStatus.trim(),
        message: statusForm.message.trim(),
      }),
    onSuccess: (res) => {
      const pub = res.data as StatusPublicationRecord | undefined;
      const pubId = pub?.id?.trim() ?? "";
      if (pubId) {
        setApprovePublicationId(pubId);
        setRecentPublicationIds((prev) =>
          [pubId, ...prev.filter((x) => x !== pubId)].slice(0, 10),
        );
      }
      setStatusForm({
        componentCode: "",
        componentDisplayName: "",
        publicStatus: "UNKNOWN",
        message: "",
      });
      invalidateOps();
    },
  });

  const approveStatus = useMutation({
    mutationFn: () =>
      edgeApi.approveStatusPublication(approvePublicationId.trim(), {
        approved: true,
      }),
    onSuccess: () => {
      setApprovePublicationId("");
      invalidateOps();
    },
  });

  async function runRowAction(id: string, action: () => Promise<unknown>) {
    setRowBusyId(id);
    try {
      await action();
      invalidateOps();
    } finally {
      setRowBusyId(null);
    }
  }

  const overview = unwrapOverview(overviewQ.data);
  const servicesPage = unwrapCatalog(servicesQ.data);
  const alerts = unwrapPage<OperationalAlertRecord>(alertsQ.data);
  const incidents = unwrapPage<IncidentRecord>(incidentsQ.data);
  const majorIncidents = unwrapPage<IncidentRecord>(majorIncidentsQ.data);
  const problems = unwrapPage<ProblemRecord>(problemsQ.data);
  const changes = unwrapPage<ChangeRequestRecord>(changesQ.data);
  const releases = unwrapPage<ReleaseRecord>(releasesQ.data);
  const notifications = unwrapPage<NotificationDeliveryRecord>(notificationsQ.data);
  const probes = unwrapPage<MonitoringProbeRecord>(probesQ.data);
  const maintenance = unwrapPage<MaintenanceWindowRecord>(maintQ.data);
  const requests = unwrapPage<ServiceRequestRecord>(requestsQ.data);
  const tasks = unwrapPage<OperationalTaskRecord>(tasksQ.data);
  const oncall = unwrapPage<OnCallRotationRecord>(oncallQ.data);
  const slos = unwrapPage<SloDefinitionRecord>(sloQ.data);
  const capacity = unwrapPage<CapacityMeasurementRecord>(capacityQ.data);
  const recovery = unwrapPage<RecoveryOperationRecord>(recoveryQ.data);
  const runbooks = unwrapPage<RunbookRecord>(runbooksQ.data);
  const statusComponents = unwrapPage<StatusComponentRecord>(statusQ.data);
  const statusPages = unwrapPage<StatusComponentRecord>(statusPagesQ.data);
  const risks = unwrapPage<OperationalRiskRecord>(risksQ.data);
  const exceptions = unwrapPage<OperationalExceptionRecord>(exceptionsQ.data);
  const automations = unwrapPage<AutomationDefinitionRecord>(automationsQ.data);

  const analyticsRaw = analyticsQ.data as
    | { data?: Record<string, unknown> }
    | Record<string, unknown>
    | undefined;
  const analytics =
    analyticsRaw && typeof analyticsRaw === "object" && "catalog" in analyticsRaw
      ? analyticsRaw
      : analyticsRaw && typeof analyticsRaw === "object" && "data" in analyticsRaw
        ? (analyticsRaw as { data?: Record<string, unknown> }).data
        : null;

  const studioGroups: StudioSectionGroup[] = useMemo(() => {
    const visibleIds = new Set(visibleTabs.map((t) => t.id));
    return OPS_STUDIO_GROUPS.map((g) => ({
      title: g.title,
      items: g.itemIds
        .filter((id) => visibleIds.has(id))
        .map((id) => {
          const t = TABS.find((x) => x.id === id)!;
          return { id: t.id, label: t.label };
        }),
    })).filter((g) => g.items.length > 0);
  }, [visibleTabs]);

  if (!hasAnyEdgePermission(permissions, READ_PERMS)) {
    return <EdgeForbiddenState />;
  }

  if (visibleTabs.length === 0) {
    return (
      <EdgeEmptyState
        title="Accès aux opérations requis"
        description="Permissions platform:operations:* ou platform:service_catalog:* manquantes"
      />
    );
  }

  const activeTab = visibleTabs.some((t) => t.id === tab) ? tab : visibleTabs[0].id;

  const actionError =
    registerService.error ??
    ingestAlert.error ??
    createIncident.error ??
    createChange.error ??
    createRelease.error ??
    recordNotification.error ??
    recordProbe.error ??
    createMaint.error ??
    createTask.error ??
    createProblem.error ??
    createRequest.error ??
    createRunbook.error ??
    createRisk.error ??
    createException.error ??
    createAutomation.error ??
    publishStatus.error ??
    approveStatus.error;

  const canVerifyRecovery =
    recoveryEvidenceRef.trim().length >= 4 &&
    recoveryEvidenceKind.length > 0 &&
    (recoveryEvidenceKind !== "MANUAL_OVERRIDE" ||
      recoveryEvidenceJustification.trim().length >= 2);

  return (
    <EdgeStudioShell
      title="Espace opérations"
      domainLabel="Opérations"
      description="Services, incidents, changements, page de statut et procédures de la plateforme."
      groups={studioGroups}
      section={activeTab}
      onSectionChange={(id) => setTab(id as TabId)}
      testId="edge-operations-module"
      actions={
        actionError ? (
          <p className="type-sm text-[var(--danger)]" role="alert">
            {errMsg(actionError)}
          </p>
        ) : null
      }
    >
      {activeTab === "overview" && canOverview ? (
        <section className="space-y-4" data-testid="ops-overview">
          <h2 className="type-md font-medium">Vue d’ensemble des opérations</h2>
          {overviewQ.isLoading ? <EdgeLoadingState /> : null}
          {overviewQ.isError ? (
            <EdgeErrorState title="Vue d’ensemble indisponible" description={errMsg(overviewQ.error)} />
          ) : null}
          {overview ? (
            <div className="space-y-3 type-sm">
              {overview.note ? (
                <p className="text-[var(--text-muted)]">{overview.note}</p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <Badge>Disponibilité : {overview.availability}</Badge>
                <Badge>Services du catalogue : {overview.catalog.totalServices}</Badge>
                <Badge tone="warning">Alertes actives : {overview.alerts.activeCount}</Badge>
                <Badge tone="warning">
                  Incidents ouverts : {overview.incidents.openCount}
                  {overview.incidents.majorCount > 0
                    ? ` · majeur ${overview.incidents.majorCount}`
                    : ""}
                </Badge>
                <Badge>Changements ouverts : {overview.changes.openCount}</Badge>
                <Badge>Maintenances planifiées : {overview.maintenance.scheduledCount}</Badge>
              </div>
              <div className="space-y-1">
                <p className="font-medium">Intégrations de supervision</p>
                {overview.monitoringIntegrations.length === 0 ? (
                  <p className="text-[var(--text-muted)]">Aucune configuration</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {overview.monitoringIntegrations.map((m) => (
                      <Badge
                        key={m.code}
                        tone={statusTone(m.availability)}
                      >
                        {m.code}: {m.availability}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
              <p className="text-[var(--text-muted)]">
                Calculé {formatWhen(overview.computedAt)}
              </p>
            </div>
          ) : null}

          {canAnalytics ? (
            <div className="space-y-2 border-t border-[var(--border)] pt-4">
              <h3 className="type-sm font-medium">Analytique</h3>
              {analyticsQ.isLoading ? <EdgeLoadingState label="Chargement de l’analytique…" /> : null}
              {analyticsQ.isError ? (
                <EdgeErrorState
                  title="Analytique indisponible"
                  description={errMsg(analyticsQ.error)}
                />
              ) : null}
              {analytics && typeof analytics === "object" ? (
                <div className="flex flex-wrap gap-2 type-sm">
                  {"note" in analytics && analytics.note ? (
                    <p className="w-full text-[var(--text-muted)]">{String(analytics.note)}</p>
                  ) : null}
                  <Badge>
                    Catalogue :{" "}
                    {String(
                      (analytics.catalog as { totalServices?: number } | undefined)
                        ?.totalServices ?? "—",
                    )}
                  </Badge>
                  {"alerts" in analytics ? (
                    <Badge>
                      Total des alertes :{" "}
                      {String(
                        (analytics.alerts as { totalCount?: number } | undefined)?.totalCount ??
                          "—",
                      )}
                    </Badge>
                  ) : null}
                  {"incidents" in analytics ? (
                    <Badge>
                      Incidents ouverts :{" "}
                      {String(
                        (analytics.incidents as { openCount?: number } | undefined)?.openCount ??
                          "—",
                      )}
                    </Badge>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </section>
      ) : null}

      {activeTab === "services" && canReadServices ? (
        <section className="space-y-4" data-testid="ops-services">
          <div className="grow max-w-md">
            <label className="type-xs text-[var(--text-muted)]" htmlFor="p9-service-q">
              Rechercher des services
            </label>
            <input
              id="p9-service-q"
              className={fieldControlClass}
              value={serviceQ}
              onChange={(e) => setServiceQ(e.target.value)}
              placeholder="code, nom…"
            />
          </div>
          <QueryShell
            loading={servicesQ.isLoading}
            error={servicesQ.isError ? servicesQ.error : null}
            empty={!servicesQ.isLoading && servicesPage.items.length === 0}
            emptyTitle="Aucun service de plateforme enregistré"
            emptyDescription="Enregistrez les services Edge configurés. Le statut d’observation reste honnête (UNKNOWN ne devient jamais sain en silence)."
          >
            <DenseTable
              headers={["Nom", "Code", "Catégorie", "Cycle de vie", "Observation", "Env."]}
              testId="ops-services-table"
            >
              {servicesPage.items.map((s) => (
                <tr key={s.id}>
                  <td className="px-3 py-2 font-medium">{s.displayName}</td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{s.serviceCode}</td>
                  <td className="px-3 py-2">
                    <Badge>{s.category}</Badge>
                  </td>
                  <td className="px-3 py-2">
                    <Badge>{s.lifecycleStatus}</Badge>
                  </td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(s.observationStatus)}>{s.observationStatus}</Badge>
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {s.environment}
                    {s.region ? ` · ${s.region}` : ""}
                  </td>
                </tr>
              ))}
            </DenseTable>
          </QueryShell>

          {canManageServices ? (
            <div className="space-y-3 border-t border-[var(--border)] pt-4">
              <h3 className="type-sm font-medium">Enregistrer le service</h3>
              <div className="grid gap-3 md:grid-cols-2">
                <input
                  className={fieldControlClass}
                  placeholder="serviceCode"
                  aria-label="serviceCode"
                  value={serviceForm.serviceCode}
                  onChange={(e) =>
                    setServiceForm((f) => ({ ...f, serviceCode: e.target.value }))
                  }
                />
                <input
                  className={fieldControlClass}
                  placeholder="displayName"
                  aria-label="displayName"
                  value={serviceForm.displayName}
                  onChange={(e) =>
                    setServiceForm((f) => ({ ...f, displayName: e.target.value }))
                  }
                />
                <input
                  className={fieldControlClass}
                  placeholder="category"
                  aria-label="category"
                  value={serviceForm.category}
                  onChange={(e) => setServiceForm((f) => ({ ...f, category: e.target.value }))}
                />
                <input
                  className={fieldControlClass}
                  placeholder="environment"
                  aria-label="environment"
                  value={serviceForm.environment}
                  onChange={(e) =>
                    setServiceForm((f) => ({ ...f, environment: e.target.value }))
                  }
                />
              </div>
              <Button
                type="button"
                disabled={
                  registerService.isPending ||
                  serviceForm.serviceCode.trim().length < 2 ||
                  serviceForm.displayName.trim().length < 2
                }
                onClick={() => registerService.mutate()}
              >
                Enregistrer un service configuré
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}

      {activeTab === "alerts" && canAlertsRead ? (
        <section className="space-y-4" data-testid="ops-alerts">
          <QueryShell
            loading={alertsQ.isLoading}
            error={alertsQ.isError ? alertsQ.error : null}
            empty={!alertsQ.isLoading && alerts.items.length === 0}
            emptyTitle="Aucune alerte"
            emptyDescription="Aucune alerte opérationnelle reçue pour l’instant. La santé réelle des fournisseurs reste UNAVAILABLE tant qu’elle n’est pas configurée."
          >
            <DenseTable
              headers={["Titre", "Gravité", "Statut", "Source", "Vu pour la première fois", "Actions"]}
              testId="ops-alerts-table"
            >
              {alerts.items.map((a) => (
                <tr
                  key={a.id}
                  id={`ops-alert-${a.id}`}
                  className={
                    alertFromUrl === a.id
                      ? "bg-[var(--primary-soft)]"
                      : undefined
                  }
                  data-highlighted={alertFromUrl === a.id ? "true" : undefined}
                >
                  <td className="px-3 py-2 font-medium">{a.title}</td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(a.severity)}>{a.severity}</Badge>
                  </td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(a.status)}>{a.status}</Badge>
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{a.sourceSystem}</td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {formatWhen(a.firstSeenAt)}
                  </td>
                  <td className="px-3 py-2">
                    {canAlertsManage ? (
                      <div className="flex flex-wrap gap-1">
                        {canAckAlert(a.status) ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={rowBusyId === a.id}
                            onClick={() =>
                              void runRowAction(a.id, () =>
                                edgeApi.acknowledgeOperationalAlert(a.id, {
                                  expectedVersion: a.version,
                                }),
                              )
                            }
                          >
                            Prendre en compte
                          </Button>
                        ) : null}
                        {canResolveAlert(a.status) ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={rowBusyId === a.id}
                            onClick={() =>
                              void runRowAction(a.id, () =>
                                edgeApi.resolveOperationalAlert(a.id, {
                                  expectedVersion: a.version,
                                }),
                              )
                            }
                          >
                            Résoudre
                          </Button>
                        ) : null}
                      </div>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </DenseTable>
          </QueryShell>

          {canAlertsManage ? (
            <div className="space-y-3 border-t border-[var(--border)] pt-4">
              <h3 className="type-sm font-medium">Enregistrer une alerte</h3>
              <div className="grid gap-3 md:grid-cols-2">
                <input
                  className={fieldControlClass}
                  placeholder="fingerprint"
                  aria-label="fingerprint"
                  value={alertForm.fingerprint}
                  onChange={(e) => setAlertForm((f) => ({ ...f, fingerprint: e.target.value }))}
                />
                <input
                  className={fieldControlClass}
                  placeholder="title"
                  aria-label="titre de l’alerte"
                  value={alertForm.title}
                  onChange={(e) => setAlertForm((f) => ({ ...f, title: e.target.value }))}
                />
                <input
                  className={fieldControlClass}
                  placeholder="sourceSystem"
                  aria-label="sourceSystem"
                  value={alertForm.sourceSystem}
                  onChange={(e) => setAlertForm((f) => ({ ...f, sourceSystem: e.target.value }))}
                />
                <input
                  className={fieldControlClass}
                  placeholder="severity"
                  aria-label="severity"
                  value={alertForm.severity}
                  onChange={(e) => setAlertForm((f) => ({ ...f, severity: e.target.value }))}
                />
              </div>
              <Button
                type="button"
                disabled={
                  ingestAlert.isPending ||
                  alertForm.fingerprint.trim().length < 2 ||
                  alertForm.title.trim().length < 2 ||
                  alertForm.sourceSystem.trim().length < 2
                }
                onClick={() => ingestAlert.mutate()}
              >
                Enregistrer une alerte
              </Button>
            </div>
          ) : null}

          <div className="space-y-3 border-t border-[var(--border)] pt-4">
            <h3 className="type-sm font-medium">Sondes de supervision</h3>
            <p className="type-xs text-[var(--text-muted)]">
              CONNECTED n’est jamais supposé — il n’est enregistré qu’après une sonde UP sur une source configurée.
            </p>
            <QueryShell
              loading={probesQ.isLoading}
              error={probesQ.isError ? probesQ.error : null}
              empty={!probesQ.isLoading && probes.items.length === 0}
              emptyTitle="Aucun résultat de sonde"
              emptyDescription="Aucun résultat de sonde de supervision enregistré pour l’instant."
            >
              <DenseTable
                headers={["Source", "Type", "Résultat", "Latence", "Observé"]}
                testId="ops-probes-table"
              >
                {probes.items.map((p) => (
                  <tr key={p.id}>
                    <td className="px-3 py-2 text-[var(--text-muted)]">{p.sourceId}</td>
                    <td className="px-3 py-2">{p.probeType}</td>
                    <td className="px-3 py-2">
                      <Badge tone={statusTone(p.outcome)}>{p.outcome}</Badge>
                    </td>
                    <td className="px-3 py-2 text-[var(--text-muted)]">
                      {p.latencyMs != null ? `${p.latencyMs}ms` : "—"}
                    </td>
                    <td className="px-3 py-2 text-[var(--text-muted)]">
                      {formatWhen(p.observedAt)}
                    </td>
                  </tr>
                ))}
              </DenseTable>
            </QueryShell>
            {canAlertsManage ? (
              <div className="space-y-3">
                <h4 className="type-sm font-medium">Enregistrer une sonde</h4>
                <div className="grid gap-3 md:grid-cols-2">
                  <ListOrUuidField
                    aria-label="sourceId de la sonde"
                    value={probeForm.sourceId}
                    onChange={(v) =>
                      setProbeForm((f) => ({ ...f, sourceId: v }))
                    }
                    options={servicesPage.items.map((s) => ({
                      id: s.id,
                      label: `${s.serviceCode} — ${s.displayName}`,
                    }))}
                    placeholder="Sélectionner un service (source)"
                    fallbackPlaceholder="sourceId (UUID)"
                  />
                  <input
                    className={fieldControlClass}
                    placeholder="probeType"
                    aria-label="probeType"
                    value={probeForm.probeType}
                    onChange={(e) => setProbeForm((f) => ({ ...f, probeType: e.target.value }))}
                  />
                  <input
                    className={fieldControlClass}
                    placeholder="résultat (UP/DOWN/…)"
                    aria-label="résultat de la sonde"
                    value={probeForm.outcome}
                    onChange={(e) => setProbeForm((f) => ({ ...f, outcome: e.target.value }))}
                  />
                  <input
                    className={fieldControlClass}
                    placeholder="latencyMs (facultatif)"
                    aria-label="latencyMs de la sonde"
                    value={probeForm.latencyMs}
                    onChange={(e) => setProbeForm((f) => ({ ...f, latencyMs: e.target.value }))}
                  />
                </div>
                <Button
                  type="button"
                  disabled={
                    recordProbe.isPending ||
                    probeForm.sourceId.trim().length < 2 ||
                    probeForm.probeType.trim().length < 2 ||
                    probeForm.outcome.trim().length < 2
                  }
                  onClick={() => recordProbe.mutate()}
                >
                  Enregistrer une sonde
                </Button>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {activeTab === "incidents" && canIncidentsRead ? (
        <section className="space-y-4" data-testid="ops-incidents">
          <QueryShell
            loading={incidentsQ.isLoading}
            error={incidentsQ.isError ? incidentsQ.error : null}
            empty={!incidentsQ.isLoading && incidents.items.length === 0}
            emptyTitle="Aucun incident"
            emptyDescription="Aucun incident enregistré. Les chiffres restent honnêtes — vide ne veut pas dire sain."
          >
            <DenseTable
              headers={["Nombre", "Titre", "Gravité", "Statut", "Majeur", "Détecté", "Actions"]}
              testId="ops-incidents-table"
            >
              {incidents.items.map((i) => (
                <tr key={i.id}>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{i.incidentNumber}</td>
                  <td className="px-3 py-2 font-medium">{i.title}</td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(i.severity)}>{i.severity}</Badge>
                  </td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(i.status)}>{i.status}</Badge>
                  </td>
                  <td className="px-3 py-2">{i.isMajor ? "Oui" : "Non"}</td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {formatWhen(i.detectedAt)}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => openIncident(i.id)}
                      >
                        Ouvrir
                      </Button>
                      {canIncidentsManage && canAckIncident(i.status) ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={rowBusyId === i.id}
                          onClick={() =>
                            void runRowAction(i.id, () =>
                              edgeApi.transitionIncident(i.id, {
                                toStatus: "ACKNOWLEDGED",
                                expectedVersion: i.version,
                              }),
                            )
                          }
                        >
                          Prendre en compte
                        </Button>
                      ) : null}
                      {canIncidentsApprove && !i.isMajor ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={rowBusyId === i.id}
                          onClick={() =>
                            void runRowAction(i.id, () =>
                              edgeApi.declareMajorIncident(i.id, {
                                expectedVersion: i.version,
                              }),
                            )
                          }
                        >
                          Déclarer majeur
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </DenseTable>
          </QueryShell>

          {selectedIncidentId ? (
            <div
              className="space-y-3 rounded-[var(--radius-md)] border border-[var(--border)] p-4"
              data-testid="ops-incident-detail"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="type-sm font-medium">
                  Détail de l’incident{" "}
                  <span className="font-mono text-[var(--text-muted)]">
                    {selectedIncidentId.slice(0, 8)}…
                  </span>
                </h3>
                <Button type="button" size="sm" variant="ghost" onClick={clearIncident}>
                  Clôturer
                </Button>
              </div>
              {incidentDetailQ.isLoading ? (
                <EdgeLoadingState label="Chargement de l’incident…" />
              ) : incidentDetailQ.isError ? (
                <EdgeErrorState
                  error={incidentDetailQ.error}
                  onRetry={() => void incidentDetailQ.refetch()}
                />
              ) : incidentDetailQ.data ? (
                <dl className="grid gap-2 type-sm md:grid-cols-2">
                  <div>
                    <dt className="text-[var(--text-muted)]">Nombre</dt>
                    <dd>{incidentDetailQ.data.incidentNumber}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--text-muted)]">Titre</dt>
                    <dd className="font-medium">{incidentDetailQ.data.title}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--text-muted)]">Gravité</dt>
                    <dd>
                      <Badge tone={statusTone(incidentDetailQ.data.severity)}>
                        {incidentDetailQ.data.severity}
                      </Badge>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--text-muted)]">Statut</dt>
                    <dd>
                      <Badge tone={statusTone(incidentDetailQ.data.status)}>
                        {incidentDetailQ.data.status}
                      </Badge>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--text-muted)]">Majeur</dt>
                    <dd>{incidentDetailQ.data.isMajor ? "Oui" : "Non"}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--text-muted)]">Détecté</dt>
                    <dd>{formatWhen(incidentDetailQ.data.detectedAt)}</dd>
                  </div>
                  <div className="md:col-span-2">
                    <dt className="text-[var(--text-muted)]">Description</dt>
                    <dd className="whitespace-pre-wrap">
                      {incidentDetailQ.data.description?.trim() || "—"}
                    </dd>
                  </div>
                  <div className="md:col-span-2">
                    <dt className="text-[var(--text-muted)]">Résolution</dt>
                    <dd className="whitespace-pre-wrap">
                      {incidentDetailQ.data.resolutionSummary?.trim() || "—"}
                    </dd>
                  </div>
                </dl>
              ) : (
                <EdgeEmptyState title="Incident introuvable" />
              )}
            </div>
          ) : null}

          <div className="space-y-2" data-testid="ops-major-incidents">
            <h3 className="type-sm font-medium">Incidents majeurs</h3>
            <p className="type-xs text-[var(--text-muted)]">
              Liste dédiée issue de <code>GET /operations/major-incidents</code> — pas un filtre côté client du tableau ci-dessus.
            </p>
            <QueryShell
              loading={majorIncidentsQ.isLoading}
              error={majorIncidentsQ.isError ? majorIncidentsQ.error : null}
              empty={
                !majorIncidentsQ.isLoading && majorIncidents.items.length === 0
              }
              emptyTitle="Aucun incident majeur"
              emptyDescription="Aucun incident majeur déclaré. Vide, ici, est une bonne nouvelle."
            >
              <DenseTable
                headers={["Nombre", "Titre", "Gravité", "Statut", "Détecté", "Actions"]}
                testId="ops-major-incidents-table"
              >
                {majorIncidents.items.map((i) => (
                  <tr key={i.id}>
                    <td className="px-3 py-2 text-[var(--text-muted)]">
                      {i.incidentNumber}
                    </td>
                    <td className="px-3 py-2 font-medium">{i.title}</td>
                    <td className="px-3 py-2">
                      <Badge tone={statusTone(i.severity)}>{i.severity}</Badge>
                    </td>
                    <td className="px-3 py-2">
                      <Badge tone={statusTone(i.status)}>{i.status}</Badge>
                    </td>
                    <td className="px-3 py-2 text-[var(--text-muted)]">
                      {formatWhen(i.detectedAt)}
                    </td>
                    <td className="px-3 py-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => openIncident(i.id)}
                      >
                        Ouvrir
                      </Button>
                    </td>
                  </tr>
                ))}
              </DenseTable>
            </QueryShell>
          </div>

          {canIncidentsManage ? (
            <div className="space-y-3 border-t border-[var(--border)] pt-4">
              <h3 className="type-sm font-medium">Créer un incident</h3>
              <div className="grid gap-3 md:grid-cols-2">
                <input
                  className={fieldControlClass}
                  placeholder="title"
                  aria-label="titre de l’incident"
                  value={incidentForm.title}
                  onChange={(e) => setIncidentForm((f) => ({ ...f, title: e.target.value }))}
                />
                <input
                  className={fieldControlClass}
                  placeholder="severity"
                  aria-label="gravité de l’incident"
                  value={incidentForm.severity}
                  onChange={(e) => setIncidentForm((f) => ({ ...f, severity: e.target.value }))}
                />
                <input
                  className={fieldControlClass}
                  placeholder="category"
                  aria-label="catégorie de l’incident"
                  value={incidentForm.category}
                  onChange={(e) => setIncidentForm((f) => ({ ...f, category: e.target.value }))}
                />
              </div>
              <Button
                type="button"
                disabled={createIncident.isPending || incidentForm.title.trim().length < 2}
                onClick={() => createIncident.mutate()}
              >
                Créer un incident
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}

      {activeTab === "problems" && canProblemsRead ? (
        <section className="space-y-4" data-testid="ops-problems">
          <QueryShell
            loading={problemsQ.isLoading}
            error={problemsQ.isError ? problemsQ.error : null}
            empty={!problemsQ.isLoading && problems.items.length === 0}
            emptyTitle="Aucun problème"
            emptyDescription="Aucun problème enregistré. La cause racine reste non confirmée tant qu’elle n’est pas revue."
          >
            <DenseTable
              headers={["Nombre", "Titre", "Statut", "Priorité", "Cause racine confirmée"]}
              testId="ops-problems-table"
            >
              {problems.items.map((p) => (
                <tr key={p.id}>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{p.problemNumber}</td>
                  <td className="px-3 py-2 font-medium">{p.title}</td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(p.status)}>{p.status}</Badge>
                  </td>
                  <td className="px-3 py-2">{p.priority}</td>
                  <td className="px-3 py-2">{p.rootCauseConfirmed ? "Oui" : "Non"}</td>
                </tr>
              ))}
            </DenseTable>
          </QueryShell>

          {canProblemsManage ? (
            <div className="space-y-3 border-t border-[var(--border)] pt-4">
              <h3 className="type-sm font-medium">Créer un problème</h3>
              <div className="grid gap-3 md:grid-cols-2">
                <input
                  className={fieldControlClass}
                  placeholder="title"
                  aria-label="titre du problème"
                  value={problemForm.title}
                  onChange={(e) => setProblemForm((f) => ({ ...f, title: e.target.value }))}
                />
                <input
                  className={fieldControlClass}
                  placeholder="priority"
                  aria-label="priorité du problème"
                  value={problemForm.priority}
                  onChange={(e) => setProblemForm((f) => ({ ...f, priority: e.target.value }))}
                />
              </div>
              <Button
                type="button"
                disabled={createProblem.isPending || problemForm.title.trim().length < 2}
                onClick={() => createProblem.mutate()}
              >
                Créer un problème
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}

      {activeTab === "changes" && canChangesRead ? (
        <section className="space-y-4" data-testid="ops-changes">
          <QueryShell
            loading={changesQ.isLoading}
            error={changesQ.isError ? changesQ.error : null}
            empty={!changesQ.isLoading && changes.items.length === 0}
            emptyTitle="Aucune demande de changement"
            emptyDescription="Aucun brouillon ni approbation de changement enregistré."
          >
            <DenseTable
              headers={["Nombre", "Titre", "Type", "Statut", "Risque", "Actions"]}
              testId="ops-changes-table"
            >
              {changes.items.map((c) => (
                <tr key={c.id}>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{c.changeNumber}</td>
                  <td className="px-3 py-2 font-medium">{c.title}</td>
                  <td className="px-3 py-2">{c.changeType}</td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(c.status)}>{c.status}</Badge>
                  </td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(c.riskLevel)}>{c.riskLevel}</Badge>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-1">
                      {canChangesManage && canSubmitChange(c.status) ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={rowBusyId === c.id}
                          onClick={() =>
                            void runRowAction(c.id, () =>
                              edgeApi.submitChange(c.id, {
                                expectedVersion: c.version,
                              }),
                            )
                          }
                        >
                          Soumettre
                        </Button>
                      ) : null}
                      {canChangesApprove && canApproveRejectChange(c.status) ? (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={rowBusyId === c.id}
                            onClick={() =>
                              void runRowAction(c.id, () =>
                                edgeApi.approveChange(c.id, {
                                  expectedVersion: c.version,
                                }),
                              )
                            }
                          >
                            Approuver
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={rowBusyId === c.id}
                            onClick={() =>
                              void runRowAction(c.id, () =>
                                edgeApi.rejectChange(c.id, {
                                  reason: "Rejeté depuis la console",
                                  expectedVersion: c.version,
                                }),
                              )
                            }
                          >
                            Rejeter
                          </Button>
                        </>
                      ) : null}
                      {!canChangesManage && !canChangesApprove ? "—" : null}
                    </div>
                  </td>
                </tr>
              ))}
            </DenseTable>
          </QueryShell>

          {canChangesManage ? (
            <div className="space-y-3 border-t border-[var(--border)] pt-4">
              <h3 className="type-sm font-medium">Brouillon de changement</h3>
              <div className="grid gap-3 md:grid-cols-2">
                <input
                  className={fieldControlClass}
                  placeholder="title"
                  aria-label="titre du changement"
                  value={changeForm.title}
                  onChange={(e) => setChangeForm((f) => ({ ...f, title: e.target.value }))}
                />
                <input
                  className={fieldControlClass}
                  placeholder="changeType"
                  aria-label="changeType"
                  value={changeForm.changeType}
                  onChange={(e) => setChangeForm((f) => ({ ...f, changeType: e.target.value }))}
                />
                <input
                  className={fieldControlClass}
                  placeholder="riskLevel"
                  aria-label="riskLevel"
                  value={changeForm.riskLevel}
                  onChange={(e) => setChangeForm((f) => ({ ...f, riskLevel: e.target.value }))}
                />
              </div>
              <Button
                type="button"
                disabled={createChange.isPending || changeForm.title.trim().length < 2}
                onClick={() => createChange.mutate()}
              >
                Créer un brouillon de changement
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}

      {activeTab === "releases" && canReleasesRead ? (
        <section className="space-y-4" data-testid="ops-releases">
          <p className="type-xs text-[var(--text-muted)]">
            Registre des mises en production issu de l’API uniquement. DEPLOYED n’est jamais affiché sans preuve enregistrée.
          </p>
          <QueryShell
            loading={releasesQ.isLoading}
            error={releasesQ.isError ? releasesQ.error : null}
            empty={!releasesQ.isLoading && releases.items.length === 0}
            emptyTitle="Aucune mise en production"
            emptyDescription="Aucune mise en production au registre. Le statut reste celui renvoyé par l’API."
          >
            <DenseTable
              headers={[
                "Nombre",
                "Version",
                "Statut",
                "Env.",
                "Contrôle de santé",
                "Déployé",
                "Actions",
              ]}
              testId="ops-releases-table"
            >
              {releases.items.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{r.releaseNumber}</td>
                  <td className="px-3 py-2 font-medium">{r.version}</td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(r.status)}>{r.status}</Badge>
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {r.environment ?? "—"}
                  </td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(r.healthGateStatus)}>{r.healthGateStatus}</Badge>
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {formatWhen(r.deployedAt)}
                  </td>
                  <td className="px-3 py-2">
                    {canReleasesManage &&
                    !["DEPLOYED", "FAILED", "ROLLED_BACK", "CANCELLED"].includes(
                      r.status.toUpperCase(),
                    ) ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={rowBusyId === r.id}
                        onClick={() =>
                          void runRowAction(r.id, () =>
                            edgeApi.transitionRelease(r.id, {
                              toStatus: "SCHEDULED",
                            }),
                          )
                        }
                      >
                        Marquer comme planifié
                      </Button>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </DenseTable>
          </QueryShell>

          {canReleasesManage ? (
            <div className="space-y-3 border-t border-[var(--border)] pt-4">
              <h3 className="type-sm font-medium">Créer une mise en production</h3>
              <div className="grid gap-3 md:grid-cols-2">
                <input
                  className={fieldControlClass}
                  placeholder="version"
                  aria-label="version de la mise en production"
                  value={releaseForm.version}
                  onChange={(e) => setReleaseForm((f) => ({ ...f, version: e.target.value }))}
                />
                <input
                  className={fieldControlClass}
                  placeholder="environment"
                  aria-label="environnement de la mise en production"
                  value={releaseForm.environment}
                  onChange={(e) =>
                    setReleaseForm((f) => ({ ...f, environment: e.target.value }))
                  }
                />
                <input
                  className={fieldControlClass}
                  placeholder="buildRef (facultatif)"
                  aria-label="buildRef de la mise en production"
                  value={releaseForm.buildRef}
                  onChange={(e) => setReleaseForm((f) => ({ ...f, buildRef: e.target.value }))}
                />
              </div>
              <Button
                type="button"
                disabled={createRelease.isPending || releaseForm.version.trim().length < 1}
                onClick={() => createRelease.mutate()}
              >
                Créer une mise en production
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}

      {activeTab === "notifications" && canNotificationsRead ? (
        <section className="space-y-4" data-testid="ops-notifications">
          <p className="type-xs text-[var(--text-muted)]">
            Le statut d’envoi provient de l’API. DELIVERED n’est jamais déduit de QUEUED.
          </p>
          <QueryShell
            loading={notificationsQ.isLoading}
            error={notificationsQ.isError ? notificationsQ.error : null}
            empty={!notificationsQ.isLoading && notifications.items.length === 0}
            emptyTitle="Aucun envoi de notification"
            emptyDescription="Aucune notification en file ou envoyée."
          >
            <DenseTable
              headers={[
                "Événement",
                "Canal",
                "Destination",
                "Statut",
                "Réf. du fournisseur",
                "Tentatives",
                "Actions",
              ]}
              testId="ops-notifications-table"
            >
              {notifications.items.map((n) => (
                <tr key={n.id}>
                  <td className="px-3 py-2 font-medium">{n.eventType}</td>
                  <td className="px-3 py-2">{n.channel}</td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{n.destination}</td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(n.status)}>{n.status}</Badge>
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {n.providerRef ?? "—"}
                  </td>
                  <td className="px-3 py-2">{n.attempts}</td>
                  <td className="px-3 py-2">
                    {canNotificationsManage && n.status.toUpperCase() === "QUEUED" ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={rowBusyId === n.id}
                        onClick={() =>
                          void runRowAction(n.id, () =>
                            edgeApi.updateNotificationDeliveryStatus(n.id, {
                              toStatus: "SUBMITTED",
                            }),
                          )
                        }
                      >
                        Marquer comme soumis
                      </Button>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </DenseTable>
          </QueryShell>

          {canNotificationsManage ? (
            <div className="space-y-3 border-t border-[var(--border)] pt-4">
              <h3 className="type-sm font-medium">Mettre une notification en file</h3>
              <div className="grid gap-3 md:grid-cols-2">
                <input
                  className={fieldControlClass}
                  placeholder="eventType"
                  aria-label="eventType de la notification"
                  value={notificationForm.eventType}
                  onChange={(e) =>
                    setNotificationForm((f) => ({ ...f, eventType: e.target.value }))
                  }
                />
                <input
                  className={fieldControlClass}
                  placeholder="channel"
                  aria-label="canal de notification"
                  value={notificationForm.channel}
                  onChange={(e) =>
                    setNotificationForm((f) => ({ ...f, channel: e.target.value }))
                  }
                />
                <input
                  className={fieldControlClass}
                  placeholder="destination"
                  aria-label="destination de la notification"
                  value={notificationForm.destination}
                  onChange={(e) =>
                    setNotificationForm((f) => ({ ...f, destination: e.target.value }))
                  }
                />
              </div>
              <Button
                type="button"
                disabled={
                  recordNotification.isPending ||
                  notificationForm.eventType.trim().length < 2 ||
                  notificationForm.channel.trim().length < 2 ||
                  notificationForm.destination.trim().length < 2
                }
                onClick={() => recordNotification.mutate()}
              >
                Mettre une notification en file
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}

      {activeTab === "maintenance" && canMaintRead ? (
        <section className="space-y-4" data-testid="ops-maintenance">
          <QueryShell
            loading={maintQ.isLoading}
            error={maintQ.isError ? maintQ.error : null}
            empty={!maintQ.isLoading && maintenance.items.length === 0}
            emptyTitle="Aucune fenêtre de maintenance"
            emptyDescription="Aucune fenêtre de maintenance planifiée."
          >
            <DenseTable
              headers={["Titre", "Type", "Statut", "Début", "Fin"]}
              testId="ops-maintenance-table"
            >
              {maintenance.items.map((m) => (
                <tr key={m.id}>
                  <td className="px-3 py-2 font-medium">{m.title}</td>
                  <td className="px-3 py-2">{m.maintenanceType}</td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(m.status)}>{m.status}</Badge>
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {formatWhen(m.startsAt)}
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{formatWhen(m.endsAt)}</td>
                </tr>
              ))}
            </DenseTable>
          </QueryShell>

          {canMaintManage ? (
            <div className="space-y-3 border-t border-[var(--border)] pt-4">
              <h3 className="type-sm font-medium">Planifier une maintenance</h3>
              <div className="grid gap-3 md:grid-cols-2">
                <input
                  className={fieldControlClass}
                  placeholder="title"
                  aria-label="titre de la maintenance"
                  value={maintForm.title}
                  onChange={(e) => setMaintForm((f) => ({ ...f, title: e.target.value }))}
                />
                <input
                  className={fieldControlClass}
                  placeholder="reason"
                  aria-label="motif de la maintenance"
                  value={maintForm.reason}
                  onChange={(e) => setMaintForm((f) => ({ ...f, reason: e.target.value }))}
                />
                <input
                  className={fieldControlClass}
                  type="datetime-local"
                  aria-label="startsAt"
                  value={maintForm.startsAt}
                  onChange={(e) => setMaintForm((f) => ({ ...f, startsAt: e.target.value }))}
                />
                <input
                  className={fieldControlClass}
                  type="datetime-local"
                  aria-label="endsAt"
                  value={maintForm.endsAt}
                  onChange={(e) => setMaintForm((f) => ({ ...f, endsAt: e.target.value }))}
                />
              </div>
              <Button
                type="button"
                disabled={
                  createMaint.isPending ||
                  maintForm.title.trim().length < 2 ||
                  maintForm.reason.trim().length < 2 ||
                  !maintForm.startsAt ||
                  !maintForm.endsAt
                }
                onClick={() => createMaint.mutate()}
              >
                Planifier une maintenance
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}

      {activeTab === "requests" && canRequestsRead ? (
        <section className="space-y-4" data-testid="ops-requests">
          <QueryShell
            loading={requestsQ.isLoading}
            error={requestsQ.isError ? requestsQ.error : null}
            empty={!requestsQ.isLoading && requests.items.length === 0}
            emptyTitle="Aucune demande de service"
            emptyDescription="Aucune demande de service de la plateforme."
          >
            <DenseTable
              headers={["Nombre", "Titre", "Catégorie", "Statut", "Priorité"]}
              testId="ops-requests-table"
            >
              {requests.items.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{r.requestNumber}</td>
                  <td className="px-3 py-2 font-medium">{r.title}</td>
                  <td className="px-3 py-2">{r.category}</td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(r.status)}>{r.status}</Badge>
                  </td>
                  <td className="px-3 py-2">{r.priority}</td>
                </tr>
              ))}
            </DenseTable>
          </QueryShell>

          {canRequestsManage ? (
            <div className="space-y-3 border-t border-[var(--border)] pt-4">
              <h3 className="type-sm font-medium">Créer une demande de service</h3>
              <div className="grid gap-3 md:grid-cols-2">
                <input
                  className={fieldControlClass}
                  placeholder="category"
                  aria-label="catégorie de la demande"
                  value={requestForm.category}
                  onChange={(e) => setRequestForm((f) => ({ ...f, category: e.target.value }))}
                />
                <input
                  className={fieldControlClass}
                  placeholder="title"
                  aria-label="titre de la demande"
                  value={requestForm.title}
                  onChange={(e) => setRequestForm((f) => ({ ...f, title: e.target.value }))}
                />
                <input
                  className={fieldControlClass}
                  placeholder="description"
                  aria-label="description de la demande"
                  value={requestForm.description}
                  onChange={(e) =>
                    setRequestForm((f) => ({ ...f, description: e.target.value }))
                  }
                />
                <input
                  className={fieldControlClass}
                  placeholder="priority"
                  aria-label="priorité de la demande"
                  value={requestForm.priority}
                  onChange={(e) => setRequestForm((f) => ({ ...f, priority: e.target.value }))}
                />
              </div>
              <Button
                type="button"
                disabled={
                  createRequest.isPending ||
                  requestForm.title.trim().length < 2 ||
                  requestForm.description.trim().length < 2 ||
                  requestForm.category.trim().length < 2
                }
                onClick={() => createRequest.mutate()}
              >
                Créer la demande
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}

      {activeTab === "tasks" && canTasksRead ? (
        <section className="space-y-4" data-testid="ops-tasks">
          <QueryShell
            loading={tasksQ.isLoading}
            error={tasksQ.isError ? tasksQ.error : null}
            empty={!tasksQ.isLoading && tasks.items.length === 0}
            emptyTitle="Aucune tâche opérationnelle"
            emptyDescription="Aucune tâche affectée."
          >
            <DenseTable
              headers={["Titre", "Statut", "Priorité", "Affecté", "Échéance"]}
              testId="ops-tasks-table"
            >
              {tasks.items.map((t) => (
                <tr key={t.id}>
                  <td className="px-3 py-2 font-medium">{t.title}</td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(t.status)}>{t.status}</Badge>
                  </td>
                  <td className="px-3 py-2">{t.priority}</td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {t.assignedTo ?? t.assignedTeam ?? "—"}
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{formatWhen(t.dueAt)}</td>
                </tr>
              ))}
            </DenseTable>
          </QueryShell>

          {canTasksManage ? (
            <div className="space-y-3 border-t border-[var(--border)] pt-4">
              <h3 className="type-sm font-medium">Créer une tâche</h3>
              <div className="grid gap-3 md:grid-cols-2">
                <input
                  className={fieldControlClass}
                  placeholder="title"
                  aria-label="titre de la tâche"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm((f) => ({ ...f, title: e.target.value }))}
                />
                <input
                  className={fieldControlClass}
                  placeholder="priority"
                  aria-label="priorité de la tâche"
                  value={taskForm.priority}
                  onChange={(e) => setTaskForm((f) => ({ ...f, priority: e.target.value }))}
                />
              </div>
              <Button
                type="button"
                disabled={createTask.isPending || taskForm.title.trim().length < 2}
                onClick={() => createTask.mutate()}
              >
                Créer une tâche
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}

      {activeTab === "oncall" && canOncallRead ? (
        <section className="space-y-4" data-testid="ops-oncall">
          <QueryShell
            loading={oncallQ.isLoading}
            error={oncallQ.isError ? oncallQ.error : null}
            empty={!oncallQ.isLoading && oncall.items.length === 0}
            emptyTitle="Aucune rotation d’astreinte"
            emptyDescription="Aucune rotation configurée."
          >
            <DenseTable
              headers={["Équipe", "Principal", "Secondaire", "Début", "Fin"]}
              testId="ops-oncall-table"
            >
              {oncall.items.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{r.teamId}</td>
                  <td className="px-3 py-2 font-medium">{r.primaryResponderId}</td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {r.secondaryResponderId ?? "—"}
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {formatWhen(r.startsAt)}
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{formatWhen(r.endsAt)}</td>
                </tr>
              ))}
            </DenseTable>
          </QueryShell>
        </section>
      ) : null}

      {activeTab === "reliability" && (canSloRead || canCapacityRead) ? (
        <section className="space-y-6" data-testid="ops-reliability">
          {canSloRead ? (
            <div className="space-y-3">
              <h3 className="type-sm font-medium">Définitions de SLO</h3>
              <QueryShell
                loading={sloQ.isLoading}
                error={sloQ.isError ? sloQ.error : null}
                empty={!sloQ.isLoading && slos.items.length === 0}
                emptyTitle="Aucune définition de SLO"
                emptyDescription="Aucun objectif de service défini pour l’instant : aucun budget d’erreur ne peut être calculé."
              >
                <DenseTable
                  headers={["Nom", "SLI", "Cible", "Fenêtre", "Statut"]}
                  testId="ops-slo-table"
                >
                  {slos.items.map((s) => (
                    <tr key={s.id}>
                      <td className="px-3 py-2 font-medium">{s.name}</td>
                      <td className="px-3 py-2">{s.sliType}</td>
                      <td className="px-3 py-2">{s.targetValue}</td>
                      <td className="px-3 py-2">{s.windowDays}d</td>
                      <td className="px-3 py-2">
                        <Badge tone={statusTone(s.status)}>{s.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </DenseTable>
              </QueryShell>
            </div>
          ) : null}

          {canCapacityRead ? (
            <div className="space-y-3">
              <h3 className="type-sm font-medium">Mesures de capacité</h3>
              <QueryShell
                loading={capacityQ.isLoading}
                error={capacityQ.isError ? capacityQ.error : null}
                empty={!capacityQ.isLoading && capacity.items.length === 0}
                emptyTitle="Aucune mesure de capacité"
                emptyDescription="Aucun échantillon de capacité enregistré depuis une source de confiance."
              >
                <DenseTable
                  headers={["Métrique", "Valeur", "Unité", "Source", "Observé"]}
                  testId="ops-capacity-table"
                >
                  {capacity.items.map((c) => (
                    <tr key={c.id}>
                      <td className="px-3 py-2 font-medium">{c.metricName}</td>
                      <td className="px-3 py-2">{c.metricValue}</td>
                      <td className="px-3 py-2 text-[var(--text-muted)]">{c.unit ?? "—"}</td>
                      <td className="px-3 py-2 text-[var(--text-muted)]">{c.sourceSystem}</td>
                      <td className="px-3 py-2 text-[var(--text-muted)]">
                        {formatWhen(c.observedAt)}
                      </td>
                    </tr>
                  ))}
                </DenseTable>
              </QueryShell>
            </div>
          ) : null}
        </section>
      ) : null}

      {activeTab === "recovery" && canRecoveryRead ? (
        <section className="space-y-4" data-testid="ops-recovery">
          {canRecoveryManage ? (
            <div className="grid max-w-2xl gap-3 md:grid-cols-2">
              <div>
                <label className="type-xs text-[var(--text-muted)]" htmlFor="p9-recovery-evidence">
                  Réf. de la preuve (obligatoire pour vérifier)
                </label>
                <input
                  id="p9-recovery-evidence"
                  className={fieldControlClass}
                  value={recoveryEvidenceRef}
                  onChange={(e) => setRecoveryEvidenceRef(e.target.value)}
                  placeholder="référence de la preuve externe"
                  aria-label="réf. de la preuve de reprise"
                />
              </div>
              <div>
                <label
                  className="type-xs text-[var(--text-muted)]"
                  htmlFor="p9-recovery-evidence-kind"
                >
                  Nature de la preuve
                </label>
                <Select
                  id="p9-recovery-evidence-kind"
                  className={fieldControlClass}
                  value={recoveryEvidenceKind}
                  onChange={(e) =>
                    setRecoveryEvidenceKind(e.target.value as RecoveryEvidenceKind)
                  }
                  aria-label="nature de la preuve de reprise"
                >
                  {RECOVERY_EVIDENCE_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </Select>
              </div>
              {recoveryEvidenceKind === "MANUAL_OVERRIDE" ? (
                <div className="md:col-span-2">
                  <label
                    className="type-xs text-[var(--text-muted)]"
                    htmlFor="p9-recovery-justification"
                  >
                    Justification (obligatoire pour MANUAL_OVERRIDE)
                  </label>
                  <input
                    id="p9-recovery-justification"
                    className={fieldControlClass}
                    value={recoveryEvidenceJustification}
                    onChange={(e) => setRecoveryEvidenceJustification(e.target.value)}
                    placeholder="pourquoi une dérogation manuelle se justifie"
                    aria-label="justification de la preuve de reprise"
                  />
                </div>
              ) : null}
            </div>
          ) : null}
          <QueryShell
            loading={recoveryQ.isLoading}
            error={recoveryQ.isError ? recoveryQ.error : null}
            empty={!recoveryQ.isLoading && recovery.items.length === 0}
            emptyTitle="Aucune opération de reprise"
            emptyDescription="Aucun enregistrement de coordination sauvegarde/restauration/PRA. VERIFIED exige evidenceKind et une preuve externe."
          >
            <DenseTable
              headers={[
                "Type",
                "Statut",
                "Demandeur",
                "Preuves",
                "Nature",
                "Créé",
                "Actions",
              ]}
              testId="ops-recovery-table"
            >
              {recovery.items.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2 font-medium">{r.operationType}</td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(r.status)}>{r.status}</Badge>
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{r.requesterId}</td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {r.externalEvidenceRef ?? "—"}
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {r.evidenceKind ?? "—"}
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {formatWhen(r.createdAt)}
                  </td>
                  <td className="px-3 py-2">
                    {canRecoveryManage && r.status.toUpperCase() !== "VERIFIED" ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={rowBusyId === r.id || !canVerifyRecovery}
                        onClick={() =>
                          void runRowAction(r.id, () =>
                            edgeApi.verifyRecoveryOperation(r.id, {
                              externalEvidenceRef: recoveryEvidenceRef.trim(),
                              evidenceKind: recoveryEvidenceKind,
                              evidenceJustification:
                                recoveryEvidenceKind === "MANUAL_OVERRIDE"
                                  ? recoveryEvidenceJustification.trim()
                                  : undefined,
                            }),
                          )
                        }
                      >
                        Vérifier
                      </Button>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </DenseTable>
          </QueryShell>
        </section>
      ) : null}

      {activeTab === "runbooks" && canRunbooksRead ? (
        <section className="space-y-4" data-testid="ops-runbooks">
          <QueryShell
            loading={runbooksQ.isLoading}
            error={runbooksQ.isError ? runbooksQ.error : null}
            empty={!runbooksQ.isLoading && runbooks.items.length === 0}
            emptyTitle="Aucune procédure"
            emptyDescription="Aucune entrée au catalogue des procédures."
          >
            <DenseTable
              headers={["Code", "Titre", "Version", "Service"]}
              testId="ops-runbooks-table"
            >
              {runbooks.items.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{r.code}</td>
                  <td className="px-3 py-2 font-medium">{r.title}</td>
                  <td className="px-3 py-2">v{r.currentVersion}</td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{r.serviceId ?? "—"}</td>
                </tr>
              ))}
            </DenseTable>
          </QueryShell>

          {canRunbooksManage ? (
            <div className="space-y-3 border-t border-[var(--border)] pt-4">
              <h3 className="type-sm font-medium">Créer une procédure</h3>
              <div className="grid gap-3 md:grid-cols-2">
                <input
                  className={fieldControlClass}
                  placeholder="code"
                  aria-label="code de la procédure"
                  value={runbookForm.code}
                  onChange={(e) => setRunbookForm((f) => ({ ...f, code: e.target.value }))}
                />
                <input
                  className={fieldControlClass}
                  placeholder="title"
                  aria-label="titre de la procédure"
                  value={runbookForm.title}
                  onChange={(e) => setRunbookForm((f) => ({ ...f, title: e.target.value }))}
                />
                <textarea
                  className={`${fieldControlClass} md:col-span-2`}
                  placeholder="body"
                  aria-label="contenu de la procédure"
                  rows={3}
                  value={runbookForm.body}
                  onChange={(e) => setRunbookForm((f) => ({ ...f, body: e.target.value }))}
                />
              </div>
              <Button
                type="button"
                disabled={
                  createRunbook.isPending ||
                  runbookForm.code.trim().length < 2 ||
                  runbookForm.title.trim().length < 2 ||
                  runbookForm.body.trim().length < 2
                }
                onClick={() => createRunbook.mutate()}
              >
                Créer une procédure
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}

      {activeTab === "status" && canStatusRead ? (
        <section className="space-y-4" data-testid="ops-status">
          <QueryShell
            loading={statusQ.isLoading}
            error={statusQ.isError ? statusQ.error : null}
            empty={!statusQ.isLoading && statusComponents.items.length === 0}
            emptyTitle="Aucun composant de statut"
            emptyDescription="Le statut public vaut UNKNOWN par défaut jusqu’à sa publication avec séparation des tâches."
          >
            <DenseTable
              headers={["Code", "Nom", "Statut public", "Mis à jour"]}
              testId="ops-status-table"
            >
              {statusComponents.items.map((c) => (
                <tr key={c.id}>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{c.code}</td>
                  <td className="px-3 py-2 font-medium">{c.displayName}</td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(c.publicStatus)}>{c.publicStatus}</Badge>
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {formatWhen(c.updatedAt)}
                  </td>
                </tr>
              ))}
            </DenseTable>
          </QueryShell>

          <div className="space-y-2" data-testid="ops-status-pages">
            <h3 className="type-sm font-medium">Pages de statut</h3>
            <p className="type-xs text-[var(--text-muted)]">
              Dédié <code>GET /operations/status-pages</code> (alias d’affichage).
            </p>
            <QueryShell
              loading={statusPagesQ.isLoading}
              error={statusPagesQ.isError ? statusPagesQ.error : null}
              empty={!statusPagesQ.isLoading && statusPages.items.length === 0}
              emptyTitle="Aucune page de statut"
              emptyDescription="Aucune page de statut publique enregistrée pour l’instant."
            >
              <DenseTable
                headers={["Code", "Nom", "Statut public", "Mis à jour"]}
                testId="ops-status-pages-table"
              >
                {statusPages.items.map((c) => (
                  <tr key={c.id}>
                    <td className="px-3 py-2 text-[var(--text-muted)]">{c.code}</td>
                    <td className="px-3 py-2 font-medium">{c.displayName}</td>
                    <td className="px-3 py-2">
                      <Badge tone={statusTone(c.publicStatus)}>
                        {c.publicStatus}
                      </Badge>
                    </td>
                    <td className="px-3 py-2 text-[var(--text-muted)]">
                      {formatWhen(c.updatedAt)}
                    </td>
                  </tr>
                ))}
              </DenseTable>
            </QueryShell>
          </div>

          {canStatusPublish ? (
            <div className="space-y-3 border-t border-[var(--border)] pt-4">
              <h3 className="type-sm font-medium">Publier une mise à jour de statut</h3>
              <div className="grid gap-3 md:grid-cols-2">
                <input
                  className={fieldControlClass}
                  placeholder="componentCode"
                  aria-label="componentCode"
                  value={statusForm.componentCode}
                  onChange={(e) =>
                    setStatusForm((f) => ({ ...f, componentCode: e.target.value }))
                  }
                />
                <input
                  className={fieldControlClass}
                  placeholder="componentDisplayName"
                  aria-label="componentDisplayName"
                  value={statusForm.componentDisplayName}
                  onChange={(e) =>
                    setStatusForm((f) => ({ ...f, componentDisplayName: e.target.value }))
                  }
                />
                <input
                  className={fieldControlClass}
                  placeholder="publicStatus"
                  aria-label="publicStatus"
                  value={statusForm.publicStatus}
                  onChange={(e) =>
                    setStatusForm((f) => ({ ...f, publicStatus: e.target.value }))
                  }
                />
                <input
                  className={fieldControlClass}
                  placeholder="message"
                  aria-label="message de statut"
                  value={statusForm.message}
                  onChange={(e) => setStatusForm((f) => ({ ...f, message: e.target.value }))}
                />
              </div>
              <Button
                type="button"
                disabled={
                  publishStatus.isPending ||
                  statusForm.componentCode.trim().length < 2 ||
                  statusForm.componentDisplayName.trim().length < 2 ||
                  statusForm.message.trim().length < 2
                }
                onClick={() => publishStatus.mutate()}
              >
                Publier le statut
              </Button>
              <h3 className="type-sm font-medium pt-2">Approuver la publication (séparation des tâches)</h3>
              <p className="type-xs text-[var(--text-muted)]">
                {recentPublicationIds.length
                  ? "Sélectionnez une publication récente de cette session, ou collez un ID."
                  : "Publiez le statut ci-dessus pour récupérer un ID ici, ou collez l’UUID d’une publication."}
              </p>
              <div className="flex flex-wrap gap-2">
                {/* no list API for status publications — session-captured ids + UUID fallback */}
                <ListOrUuidField
                  aria-label="ID de publication du statut"
                  value={approvePublicationId}
                  onChange={setApprovePublicationId}
                  options={recentPublicationIds.map((pid) => ({
                    id: pid,
                    label: pid,
                  }))}
                  placeholder="Sélectionner une publication récente…"
                  fallbackPlaceholder="ID de publication (UUID)"
                />
                <Button
                  type="button"
                  disabled={
                    approveStatus.isPending ||
                    approvePublicationId.trim().length < 8
                  }
                  onClick={() => approveStatus.mutate()}
                >
                  Approuver la publication
                </Button>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {activeTab === "risks" && canRisksRead ? (
        <section className="space-y-6" data-testid="ops-risks">
          <div className="space-y-3">
            <h3 className="type-sm font-medium">Risques opérationnels</h3>
            <QueryShell
              loading={risksQ.isLoading}
              error={risksQ.isError ? risksQ.error : null}
              empty={!risksQ.isLoading && risks.items.length === 0}
              emptyTitle="Aucun risque opérationnel"
              emptyDescription="Aucune entrée au registre des risques."
            >
              <DenseTable
                headers={["Titre", "Catégorie", "Statut", "Probabilité", "Impact"]}
                testId="ops-risks-table"
              >
                {risks.items.map((r) => (
                  <tr key={r.id}>
                    <td className="px-3 py-2 font-medium">{r.title}</td>
                    <td className="px-3 py-2">{r.category}</td>
                    <td className="px-3 py-2">
                      <Badge tone={statusTone(r.status)}>{r.status}</Badge>
                    </td>
                    <td className="px-3 py-2">{r.probability}</td>
                    <td className="px-3 py-2">{r.impact}</td>
                  </tr>
                ))}
              </DenseTable>
            </QueryShell>
            {canRisksManage ? (
              <div className="space-y-3 border-t border-[var(--border)] pt-4">
                <h3 className="type-sm font-medium">Créer un risque opérationnel</h3>
                <div className="grid gap-3 md:grid-cols-2">
                  <input
                    className={fieldControlClass}
                    placeholder="title"
                    aria-label="titre du risque"
                    value={riskForm.title}
                    onChange={(e) => setRiskForm((f) => ({ ...f, title: e.target.value }))}
                  />
                  <input
                    className={fieldControlClass}
                    placeholder="category"
                    aria-label="catégorie du risque"
                    value={riskForm.category}
                    onChange={(e) => setRiskForm((f) => ({ ...f, category: e.target.value }))}
                  />
                </div>
                <Button
                  type="button"
                  disabled={
                    createRisk.isPending ||
                    riskForm.title.trim().length < 2 ||
                    riskForm.category.trim().length < 2
                  }
                  onClick={() => createRisk.mutate()}
                >
                  Créer un risque
                </Button>
              </div>
            ) : null}
          </div>
          <div className="space-y-3">
            <h3 className="type-sm font-medium">Exceptions</h3>
            <QueryShell
              loading={exceptionsQ.isLoading}
              error={exceptionsQ.isError ? exceptionsQ.error : null}
              empty={!exceptionsQ.isLoading && exceptions.items.length === 0}
              emptyTitle="Aucune exception opérationnelle"
              emptyDescription="Aucune exception active ou expirée."
            >
              <DenseTable
                headers={["Titre", "Statut", "Responsable", "Expire le"]}
                testId="ops-exceptions-table"
              >
                {exceptions.items.map((e) => (
                  <tr key={e.id}>
                    <td className="px-3 py-2 font-medium">{e.title}</td>
                    <td className="px-3 py-2">
                      <Badge tone={statusTone(e.status)}>{e.status}</Badge>
                    </td>
                    <td className="px-3 py-2 text-[var(--text-muted)]">{e.ownerId}</td>
                    <td className="px-3 py-2 text-[var(--text-muted)]">
                      {formatWhen(e.expiresAt)}
                    </td>
                  </tr>
                ))}
              </DenseTable>
            </QueryShell>
            {canRisksManage ? (
              <div className="space-y-3 border-t border-[var(--border)] pt-4">
                <h3 className="type-sm font-medium">Créer une exception</h3>
                <div className="grid gap-3 md:grid-cols-2">
                  <input
                    className={fieldControlClass}
                    placeholder="title"
                    aria-label="titre de l’exception"
                    value={exceptionForm.title}
                    onChange={(e) =>
                      setExceptionForm((f) => ({ ...f, title: e.target.value }))
                    }
                  />
                  <input
                    className={fieldControlClass}
                    placeholder="scope"
                    aria-label="périmètre de l’exception"
                    value={exceptionForm.scope}
                    onChange={(e) =>
                      setExceptionForm((f) => ({ ...f, scope: e.target.value }))
                    }
                  />
                  <input
                    className={fieldControlClass}
                    placeholder="justification"
                    aria-label="justification de l’exception"
                    value={exceptionForm.justification}
                    onChange={(e) =>
                      setExceptionForm((f) => ({ ...f, justification: e.target.value }))
                    }
                  />
                  <input
                    className={fieldControlClass}
                    type="datetime-local"
                    aria-label="expiresAt de l’exception"
                    value={exceptionForm.expiresAt}
                    onChange={(e) =>
                      setExceptionForm((f) => ({ ...f, expiresAt: e.target.value }))
                    }
                  />
                </div>
                <Button
                  type="button"
                  disabled={
                    createException.isPending ||
                    exceptionForm.title.trim().length < 2 ||
                    exceptionForm.scope.trim().length < 2 ||
                    exceptionForm.justification.trim().length < 2 ||
                    !exceptionForm.expiresAt
                  }
                  onClick={() => createException.mutate()}
                >
                  Créer une exception
                </Button>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {activeTab === "automation" && canAutomationRead ? (
        <section className="space-y-4" data-testid="ops-automation">
          <QueryShell
            loading={automationsQ.isLoading}
            error={automationsQ.isError ? automationsQ.error : null}
            empty={!automationsQ.isLoading && automations.items.length === 0}
            emptyTitle="Aucune automatisation"
            emptyDescription="Aucune définition d’automatisation. Les automatisations destructrices exigent une approbation avec séparation des tâches avant exécution — aucune exécution silencieuse."
          >
            <DenseTable
              headers={["Code", "Titre", "Déclencheur", "Statut", "Destructif"]}
              testId="ops-automations-table"
            >
              {automations.items.map((a) => (
                <tr key={a.id}>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{a.code}</td>
                  <td className="px-3 py-2 font-medium">{a.title}</td>
                  <td className="px-3 py-2">{a.triggerType}</td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(a.status)}>{a.status}</Badge>
                  </td>
                  <td className="px-3 py-2">{a.destructive ? "Oui" : "Non"}</td>
                </tr>
              ))}
            </DenseTable>
          </QueryShell>

          {canAutomationManage ? (
            <div className="space-y-3 border-t border-[var(--border)] pt-4">
              <h3 className="type-sm font-medium">Créer une automatisation</h3>
              <div className="grid gap-3 md:grid-cols-2">
                <input
                  className={fieldControlClass}
                  placeholder="code"
                  aria-label="code de l’automatisation"
                  value={automationForm.code}
                  onChange={(e) =>
                    setAutomationForm((f) => ({ ...f, code: e.target.value }))
                  }
                />
                <input
                  className={fieldControlClass}
                  placeholder="title"
                  aria-label="titre de l’automatisation"
                  value={automationForm.title}
                  onChange={(e) =>
                    setAutomationForm((f) => ({ ...f, title: e.target.value }))
                  }
                />
                <input
                  className={fieldControlClass}
                  placeholder="triggerType"
                  aria-label="triggerType de l’automatisation"
                  value={automationForm.triggerType}
                  onChange={(e) =>
                    setAutomationForm((f) => ({ ...f, triggerType: e.target.value }))
                  }
                />
              </div>
              <Button
                type="button"
                disabled={
                  createAutomation.isPending ||
                  automationForm.code.trim().length < 2 ||
                  automationForm.title.trim().length < 2 ||
                  automationForm.triggerType.trim().length < 2
                }
                onClick={() => createAutomation.mutate()}
              >
                Créer une automatisation
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}
    </EdgeStudioShell>
  );
}
