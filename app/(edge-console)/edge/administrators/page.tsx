"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeForbiddenState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import {
  EdgeStudioShell,
  useStudioSectionParam,
  type StudioSectionGroup,
} from "@/components/edge/studio";
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
import { Button } from "@/components/ui/button";
import { fieldControlClass } from "@/components/ui/field-control";
import { Checkbox, Input, Select } from "@/components/ui/form";
import { StatusBadge } from "@/components/ui/status-badge";
import { DataTable, type DataTableColumn } from "@/components/data/data-table";
import type { BulkAction } from "@/components/data/bulk-action-bar";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type { EdgeAdministrator, EdgeRoleScope } from "@/types/edge";
import { AdministratorInvitationsPanel } from "@/components/edge/administrators/administrator-invitations-panel";

function errMessage(err: unknown): string {
  if (err instanceof EdgeApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "Request failed";
}

type TabId = "directory" | "invite" | "invitations";

const TABS: { id: TabId; label: string }[] = [
  { id: "directory", label: "Directory" },
  { id: "invite", label: "Invite" },
  { id: "invitations", label: "Invitations" },
];

const ADMIN_SECTION_IDS = TABS.map((t) => t.id) as TabId[];

const ADMIN_STUDIO_GROUPS: { title: string; itemIds: TabId[] }[] = [
  { title: "People", itemIds: ["directory"] },
  { title: "Onboarding", itemIds: ["invite", "invitations"] },
];

const PAGE_SIZE = 20;
const PAGE_SIZE_OPTIONS = [10, 20, 50];
const ADMIN_SORT_FIELDS = [
  "createdAt",
  "displayName",
  "email",
  "status",
  "lastSuccessfulAccessAt",
  "lastActivityAt",
] as const;

type AdministratorSortField = (typeof ADMIN_SORT_FIELDS)[number];

function isAdministratorSortField(
  value: string,
): value is AdministratorSortField {
  return ADMIN_SORT_FIELDS.some((field) => field === value);
}

type BulkLifecycleAction = "suspend" | "reinstate";

function formatDate(value?: string | null): string {
  if (!value) return "Never";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

const ADMIN_COLUMNS: DataTableColumn<EdgeAdministrator>[] = [
  {
    id: "administrator",
    header: "Administrator",
    cell: (admin) => (
      <span className="block min-w-44">
        <span className="block font-medium">
          {admin.displayName ?? admin.email ?? admin.id}
        </span>
        <span className="type-xs text-[var(--text-muted)]">
          {admin.email ?? admin.id}
        </span>
        <span className="block type-xs text-[var(--text-muted)]">
          Email {admin.emailVerified ? "verified" : "unverified"} · MFA{" "}
          {admin.mfaEnrolled ? "enrolled" : "not enrolled"}
        </span>
      </span>
    ),
  },
  {
    id: "status",
    header: "Status",
    cell: (admin) => (
      <StatusBadge
        status={admin.status ?? undefined}
        label={admin.status ?? "Unknown"}
      />
    ),
  },
  {
    id: "lastAccess",
    header: "Last access",
    cell: (admin) => formatDate(admin.lastSuccessfulAccessAt),
  },
  {
    id: "lastActivity",
    header: "Last activity",
    cell: (admin) => formatDate(admin.lastActivityAt),
  },
  {
    id: "actions",
    header: "Actions",
    actions: true,
    hideable: false,
    cell: (admin) => (
      <Button asChild size="sm" variant="outline">
        <Link href={`/edge/administrators/${admin.id}`}>Manage</Link>
      </Button>
    ),
  },
];

export default function EdgeAdministratorsPage() {
  return (
    <Suspense
      fallback={<EdgeLoadingState label="Loading administrators studio..." />}
    >
      <EdgeAdministratorsStudio />
    </Suspense>
  );
}

function EdgeAdministratorsStudio() {
  const { permissions } = useEdgePlatform();
  const permissionKnown = permissions.length > 0;
  const allowed =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:administrators:read");
  const canInvite =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:administrators:invite");
  const canManageLifecycle =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:administrators:suspend");
  const canExport =
    permissionKnown &&
    hasEdgePermission(permissions, "platform:administrators:export");
  const qc = useQueryClient();
  const [tab, setTab] = useStudioSectionParam<TabId>(
    "directory",
    ADMIN_SECTION_IDS,
  );
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [inviteExpiresAt, setInviteExpiresAt] = useState("");
  const [inviteSent, setInviteSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [directorySearch, setDirectorySearch] = useState("");
  const [debouncedDirectorySearch, setDebouncedDirectorySearch] = useState("");
  const [directoryFiltersOpen, setDirectoryFiltersOpen] = useState(false);
  const [directoryStatus, setDirectoryStatus] = useState("ALL");
  const [directoryScope, setDirectoryScope] = useState<"ALL" | EdgeRoleScope>(
    "ALL",
  );
  const [directoryVerticalId, setDirectoryVerticalId] = useState("ALL");
  const [directoryRoleCode, setDirectoryRoleCode] = useState("ALL");
  const [directoryCreatedFrom, setDirectoryCreatedFrom] = useState("");
  const [directoryCreatedTo, setDirectoryCreatedTo] = useState("");
  const [directoryLastAccessFrom, setDirectoryLastAccessFrom] = useState("");
  const [directoryLastAccessTo, setDirectoryLastAccessTo] = useState("");
  const [directoryActivityFrom, setDirectoryActivityFrom] = useState("");
  const [directoryActivityTo, setDirectoryActivityTo] = useState("");
  const [directoryExportError, setDirectoryExportError] = useState<
    string | null
  >(null);
  const [directoryExportStatus, setDirectoryExportStatus] = useState<
    string | null
  >(null);
  const [directoryExporting, setDirectoryExporting] = useState(false);
  const [directorySortBy, setDirectorySortBy] =
    useState<AdministratorSortField>("createdAt");
  const [directorySortDirection, setDirectorySortDirection] = useState<
    "ASC" | "DESC"
  >("DESC");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [selectedAdminIds, setSelectedAdminIds] = useState<string[]>([]);
  const [selectionResetKey, setSelectionResetKey] = useState(0);
  const [bulkAction, setBulkAction] = useState<BulkLifecycleAction | null>(
    null,
  );
  const [bulkTargetIds, setBulkTargetIds] = useState<string[]>([]);
  const [bulkReason, setBulkReason] = useState("");
  const [bulkError, setBulkError] = useState<string | null>(null);
  const [bulkResult, setBulkResult] = useState<{
    message: string;
    errors: string[];
  } | null>(null);
  const [globalRoleCode, setGlobalRoleCode] = useState("NONE");
  const [verticalRoleCodes, setVerticalRoleCodes] = useState<string[]>([]);
  const [verticalIds, setVerticalIds] = useState<string[]>([]);

  useEffect(() => {
    const timeout = window.setTimeout(
      () => setDebouncedDirectorySearch(directorySearch.trim()),
      300,
    );
    return () => window.clearTimeout(timeout);
  }, [directorySearch]);

  const query = useQuery({
    queryKey: [
      "edge",
      "administrators",
      "directory",
      page,
      pageSize,
      debouncedDirectorySearch,
      directoryStatus,
      directoryScope,
      directoryVerticalId,
      directoryRoleCode,
      directoryCreatedFrom,
      directoryCreatedTo,
      directoryLastAccessFrom,
      directoryLastAccessTo,
      directoryActivityFrom,
      directoryActivityTo,
      directorySortBy,
      directorySortDirection,
    ],
    enabled: allowed,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data, pagination } = await edgeApi.listAdministrators({
        page,
        limit: pageSize,
        search: debouncedDirectorySearch || undefined,
        status: directoryStatus === "ALL" ? undefined : directoryStatus,
        scope: directoryScope === "ALL" ? undefined : directoryScope,
        verticalId: directoryVerticalId === "ALL" ? undefined : directoryVerticalId,
        roleCode: directoryRoleCode === "ALL" ? undefined : directoryRoleCode,
        createdFrom: directoryCreatedFrom || undefined,
        createdTo: directoryCreatedTo || undefined,
        lastAccessFrom: directoryLastAccessFrom || undefined,
        lastAccessTo: directoryLastAccessTo || undefined,
        activityFrom: directoryActivityFrom || undefined,
        activityTo: directoryActivityTo || undefined,
        sortBy: directorySortBy,
        sortDirection: directorySortDirection,
      });
      return {
        items: data ?? [],
        total: pagination?.total ?? data?.length ?? 0,
      };
    },
  });

  const bulkLifecycleMutation = useMutation({
    mutationFn: async (input: {
      action: BulkLifecycleAction;
      ids: string[];
      reason: string;
    }) => {
      if (!input.ids.length)
        throw new Error("Select at least one administrator.");
      const results = await Promise.allSettled(
        input.ids.map((id) =>
          input.action === "suspend"
            ? edgeApi.suspendAdministrator(id, input.reason || undefined)
            : edgeApi.reinstateAdministrator(id),
        ),
      );
      return {
        action: input.action,
        ids: input.ids,
        results,
      };
    },
    onSuccess: async ({ action, ids, results }) => {
      const errors = results.flatMap((result, index) =>
        result.status === "rejected"
          ? [`${ids[index]}: ${errMessage(result.reason)}`]
          : [],
      );
      const completed = ids.length - errors.length;
      setBulkResult({
        message:
          errors.length === 0
            ? `${completed} administrator${completed === 1 ? "" : "s"} ${action === "suspend" ? "suspended" : "reinstated"}.`
            : `${completed} of ${ids.length} administrators updated.`,
        errors,
      });
      setBulkError(null);
      setBulkAction(null);
      setBulkTargetIds([]);
      setBulkReason("");
      setSelectionResetKey((current) => current + 1);
      await qc.invalidateQueries({ queryKey: ["edge", "administrators"] });
    },
    onError: (error) => setBulkError(errMessage(error)),
  });

  const rolesQuery = useQuery({
    queryKey: ["edge", "roles", "administrator-invite"],
    enabled: canInvite && inviteOpen,
    queryFn: async () => {
      const { data } = await edgeApi.listEdgeRoles();
      return data.filter((role) => role.isActive);
    },
  });

  const verticalsQuery = useQuery({
    queryKey: ["edge", "verticals", "administrator-access"],
    enabled: allowed,
    queryFn: async () => {
      const { data } = await edgeApi.listVerticals("limit=100");
      return data ?? [];
    },
  });

  const directoryRolesQuery = useQuery({
    queryKey: ["edge", "roles", "administrator-directory"],
    enabled:
      allowed && hasEdgePermission(permissions, "authorization:roles:read"),
    queryFn: async () => {
      const { data } = await edgeApi.listEdgeRoles();
      return data.filter((role) => role.isActive);
    },
  });

  const inviteMutation = useMutation({
    mutationFn: () => {
      const roleCodes = [
        ...(globalRoleCode === "NONE" ? [] : [globalRoleCode]),
        ...verticalRoleCodes,
      ];
      if (!roleCodes.length) {
        throw new Error("Choose at least one role for this administrator.");
      }
      if (verticalRoleCodes.length && !verticalIds.length) {
        throw new Error("Choose at least one vertical for the vertical role.");
      }
      return edgeApi.inviteAdministrator({
        email: email.trim(),
        displayName: displayName.trim(),
        verticalIds,
        roleCodes,
        expiresAt: inviteExpiresAt
          ? new Date(`${inviteExpiresAt}T23:59:59.000Z`).toISOString()
          : undefined,
      });
    },
    onSuccess: async () => {
      setFormError(null);
      setEmail("");
      setDisplayName("");
      setInviteExpiresAt("");
      setGlobalRoleCode("NONE");
      setVerticalRoleCodes([]);
      setVerticalIds([]);
      setInviteSent(true);
      await qc.invalidateQueries({ queryKey: ["edge", "administrators"] });
      setTab("directory");
    },
    onError: (err) => setFormError(errMessage(err)),
  });

  const studioGroups: StudioSectionGroup[] = useMemo(() => {
    return ADMIN_STUDIO_GROUPS.map((g) => ({
      title: g.title,
      items: g.itemIds
        .filter((id) => id !== "invite" || canInvite)
        .map((id) => {
          const t = TABS.find((x) => x.id === id)!;
          return { id: t.id, label: t.label };
        }),
    })).filter((g) => g.items.length > 0);
  }, [canInvite]);

  const openInvite = () => {
    setFormError(null);
    setInviteSent(false);
    const defaultRole = rolesQuery.data?.find(
      (role) =>
        role.code === "EDGE_PLATFORM_OPERATOR" && role.scope === "GLOBAL",
    );
    setGlobalRoleCode(defaultRole?.code ?? "NONE");
    setVerticalRoleCodes([]);
    setVerticalIds([]);
    setInviteExpiresAt("");
    setInviteOpen(true);
  };

  const hasDirectoryFilters = Boolean(
    directorySearch ||
    directoryStatus !== "ALL" ||
    directoryScope !== "ALL" ||
    directoryVerticalId !== "ALL" ||
    directoryRoleCode !== "ALL" ||
    directoryCreatedFrom ||
    directoryCreatedTo ||
    directoryLastAccessFrom ||
    directoryLastAccessTo ||
    directoryActivityFrom ||
    directoryActivityTo,
  );
  const activeDirectoryFilterCount = [
    directorySearch.trim(),
    directoryStatus === "ALL" ? "" : directoryStatus,
    directoryScope !== "ALL" ? directoryScope : "",
    directoryVerticalId === "ALL" ? "" : directoryVerticalId,
    directoryRoleCode === "ALL" ? "" : directoryRoleCode,
    directoryCreatedFrom,
    directoryCreatedTo,
    directoryLastAccessFrom,
    directoryLastAccessTo,
    directoryActivityFrom,
    directoryActivityTo,
  ].filter(Boolean).length;
  const visibleSelectedAdmins = (query.data?.items ?? []).filter((admin) =>
    selectedAdminIds.includes(admin.id),
  );
  const hasActiveSelection = visibleSelectedAdmins.some(
    (admin) => admin.status?.toUpperCase() === "ACTIVE",
  );
  const hasSuspendedSelection = visibleSelectedAdmins.some(
    (admin) => admin.status?.toUpperCase() === "SUSPENDED",
  );
  const bulkActions: BulkAction[] = canManageLifecycle
    ? [
        {
          id: "suspend",
          label: "Suspend active",
          tone: "danger",
          disabled: !hasActiveSelection,
          onClick: (ids) => openBulkAction("suspend", ids),
        },
        {
          id: "reinstate",
          label: "Reinstate suspended",
          disabled: !hasSuspendedSelection,
          onClick: (ids) => openBulkAction("reinstate", ids),
        },
      ]
    : [];

  function clearDirectorySelection() {
    if (!selectedAdminIds.length) return;
    setSelectedAdminIds([]);
    setSelectionResetKey((current) => current + 1);
  }

  function openBulkAction(action: BulkLifecycleAction, selectedIds: string[]) {
    const targetStatus = action === "suspend" ? "ACTIVE" : "SUSPENDED";
    const targets = (query.data?.items ?? [])
      .filter(
        (admin) =>
          selectedIds.includes(admin.id) &&
          admin.status?.toUpperCase() === targetStatus,
      )
      .map((admin) => admin.id);
    if (!targets.length) return;
    setBulkError(null);
    setBulkResult(null);
    setBulkAction(action);
    setBulkTargetIds(targets);
    setBulkReason("");
  }

  function clearDirectoryFilters() {
    setDirectorySearch("");
    setDirectoryStatus("ALL");
    setDirectoryScope("ALL");
    setDirectoryVerticalId("ALL");
    setDirectoryRoleCode("ALL");
    setDirectoryCreatedFrom("");
    setDirectoryCreatedTo("");
    setDirectoryLastAccessFrom("");
    setDirectoryLastAccessTo("");
    setDirectoryActivityFrom("");
    setDirectoryActivityTo("");
    setDirectoryExportError(null);
    setDirectoryExportStatus(null);
    setDirectorySortBy("createdAt");
    setDirectorySortDirection("DESC");
    setPage(1);
    clearDirectorySelection();
  }

  async function exportDirectory() {
    setDirectoryExporting(true);
    setDirectoryExportError(null);
    setDirectoryExportStatus(null);
    try {
      const result = await edgeApi.exportAdministratorDirectory({
        status: directoryStatus === "ALL" ? undefined : directoryStatus,
        search: directorySearch.trim() || undefined,
        scope: directoryScope === "ALL" ? undefined : directoryScope,
        verticalId:
          directoryVerticalId === "ALL" ? undefined : directoryVerticalId,
        roleCode: directoryRoleCode === "ALL" ? undefined : directoryRoleCode,
        createdFrom: directoryCreatedFrom || undefined,
        createdTo: directoryCreatedTo || undefined,
        lastAccessFrom: directoryLastAccessFrom || undefined,
        lastAccessTo: directoryLastAccessTo || undefined,
        activityFrom: directoryActivityFrom || undefined,
        activityTo: directoryActivityTo || undefined,
        sortBy: directorySortBy,
        sortDirection: directorySortDirection,
      });
      const objectUrl = URL.createObjectURL(
        new Blob([result.data], { type: result.contentType ?? "text/csv" }),
      );
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = "edge-administrators.csv";
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      setDirectoryExportStatus(
        result.truncated
          ? `Exported ${result.exportCount} of ${result.matchingCount} administrators (5,000-row cap).`
          : `Exported ${result.exportCount} administrators.`,
      );
    } catch (error) {
      setDirectoryExportError(errMessage(error));
    } finally {
      setDirectoryExporting(false);
    }
  }

  if (!allowed) {
    return (
      <EdgeForbiddenState description="Requires platform:administrators:read." />
    );
  }

  const inviteSteps = [
    {
      id: "identity",
      label: "Account details",
      content: (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block min-w-0 space-y-1">
            <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-secondary)]">
              Display name
            </span>
            <input
              className={fieldControlClass}
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              required
            />
          </label>
          <label className="block min-w-0 space-y-1">
            <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-secondary)]">
              Email
            </span>
            <input
              type="email"
              className={fieldControlClass}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label className="block min-w-0 space-y-1">
            <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-secondary)]">
              Invitation expires
            </span>
            <Input
              type="date"
              className="text-[var(--text-secondary)]"
              value={inviteExpiresAt}
              min={new Date().toISOString().slice(0, 10)}
              onChange={(event) => setInviteExpiresAt(event.target.value)}
            />
          </label>
          <label className="block min-w-0 space-y-1">
            <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-secondary)]">
              Global role
            </span>
            <Select
              value={globalRoleCode}
              onChange={(event) => setGlobalRoleCode(event.target.value)}
            >
              <option value="NONE">No global role</option>
              {(rolesQuery.data ?? [])
                .filter((role) => role.scope === "GLOBAL")
                .map((role) => (
                  <option key={role.id} value={role.code}>
                    {role.name}
                  </option>
                ))}
            </Select>
          </label>
        </div>
      ),
    },
    {
      id: "access",
      label: "Vertical access",
      content: (
        <div className="space-y-3">
          <p className="type-sm text-[var(--text-secondary)]">
            Choose the vertical memberships and roles for this administrator.
          </p>
          {rolesQuery.isSuccess && !rolesQuery.data.length ? (
            <p role="alert" className="type-xs text-[var(--danger)]">
              No active roles are available. Configure Edge roles before
              inviting an administrator.
            </p>
          ) : null}
          <div className="grid gap-3 sm:grid-cols-2">
            <fieldset className="min-w-0 space-y-2">
              <legend className="type-sm font-medium text-[var(--text-primary)]">
                Vertical memberships
              </legend>
              {verticalsQuery.isLoading ? <EdgeLoadingState /> : null}
              {verticalsQuery.isError ? (
                <EdgeErrorState
                  description={errMessage(verticalsQuery.error)}
                />
              ) : null}
              <div className="flex max-h-52 flex-col gap-1 overflow-y-auto rounded-[var(--radius-sm)] border border-[var(--border)] p-2">
                {(verticalsQuery.data ?? [])
                  .filter((vertical) =>
                    ["ACTIVE", "READY_FOR_ACTIVATION"].includes(
                      (vertical.status ?? "").toUpperCase(),
                    ),
                  )
                  .map((vertical) => (
                    <Checkbox
                      key={vertical.id}
                      compact
                      checked={verticalIds.includes(vertical.id)}
                      onChange={(event) => {
                        const nextVerticalIds = event.target.checked
                          ? [...verticalIds, vertical.id]
                          : verticalIds.filter((id) => id !== vertical.id);
                        setVerticalIds(nextVerticalIds);
                        if (!nextVerticalIds.length) setVerticalRoleCodes([]);
                      }}
                    >
                      {vertical.displayName ?? vertical.name ?? vertical.id}
                    </Checkbox>
                  ))}
                {verticalsQuery.isSuccess &&
                !verticalsQuery.data.some((vertical) =>
                  ["ACTIVE", "READY_FOR_ACTIVATION"].includes(
                    (vertical.status ?? "").toUpperCase(),
                  ),
                ) ? (
                  <p className="px-2 py-1 type-xs text-[var(--text-secondary)]">
                    No active verticals are available.
                  </p>
                ) : null}
              </div>
            </fieldset>
            <fieldset className="min-w-0 space-y-2">
              <legend className="type-sm font-medium text-[var(--text-primary)]">
                Vertical roles
              </legend>
              <p className="type-xs text-[var(--text-secondary)]">
                Each selected role applies to every selected vertical.
              </p>
              {rolesQuery.isLoading ? <EdgeLoadingState /> : null}
              {rolesQuery.isError ? (
                <EdgeErrorState description={errMessage(rolesQuery.error)} />
              ) : null}
              <div className="flex max-h-52 flex-col gap-1 overflow-y-auto rounded-[var(--radius-sm)] border border-[var(--border)] p-2">
                {(rolesQuery.data ?? [])
                  .filter((role) => role.scope === "VERTICAL")
                  .map((role) => (
                    <Checkbox
                      key={role.id}
                      compact
                      checked={verticalRoleCodes.includes(role.code)}
                      disabled={!verticalIds.length}
                      onChange={(event) =>
                        setVerticalRoleCodes((current) =>
                          event.target.checked
                            ? [...current, role.code]
                            : current.filter((code) => code !== role.code),
                        )
                      }
                    >
                      <span
                        className={
                          verticalIds.length
                            ? "text-[var(--text-primary)]"
                            : "text-[var(--text-muted)]"
                        }
                      >
                        {role.name}
                      </span>
                    </Checkbox>
                  ))}
                {!verticalIds.length &&
                rolesQuery.data?.some((role) => role.scope === "VERTICAL") ? (
                  <p className="px-2 py-1 type-xs text-[var(--text-secondary)]">
                    Select a vertical to enable role assignment.
                  </p>
                ) : null}
              </div>
            </fieldset>
          </div>
          {inviteSent ? (
            <p role="status" className="type-xs text-[var(--success)]">
              Invitation sent. The one-time token is delivered only through the
              Keycloak activation email.
            </p>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <EdgeStudioShell
      forceMode="global"
      domainLabel="Administrators"
      title="Administrators studio"
      description="Open an administrator to manage their profile, account lifecycle, vertical memberships, roles, and effective permissions."
      groups={studioGroups}
      section={tab}
      onSectionChange={(id) => setTab(id as TabId)}
      testId="edge-administrators-studio"
      actions={
        <Button asChild variant="outline" size="sm">
          <Link href="/edge/security">Security →</Link>
        </Button>
      }
    >
      {tab === "invite" && canInvite ? (
        <EdgePermissionGate permission="platform:administrators:invite">
          <div className="max-w-xl space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
            <h2 className="type-md font-semibold">Invite administrator</h2>
            <p className="type-sm text-[var(--text-secondary)]">
              Provision the Edge identity and send a secure Keycloak activation
              email.
            </p>
            <Button
              onClick={openInvite}
              data-testid="invite-administrator-open"
            >
              Invite administrator
            </Button>
          </div>
        </EdgePermissionGate>
      ) : null}

      {tab === "directory" ? (
        <section className="space-y-[var(--space-4)]">
          {query.isPending ? <EdgeLoadingState /> : null}
          {query.isError ? (
            <EdgeErrorState
              description={
                query.error instanceof Error
                  ? query.error.message
                  : "Failed to load administrators"
              }
              onRetry={() => void query.refetch()}
            />
          ) : null}

          {query.isSuccess &&
          !query.data.items.length &&
          !query.data.total &&
          !hasDirectoryFilters ? (
            <EdgeEmptyState
              title="No administrators"
              description="Invite the first Edge administrator to start governance."
              actionLabel={canInvite ? "Invite" : undefined}
              onAction={canInvite ? () => setTab("invite") : undefined}
            />
          ) : null}
          {bulkResult ? (
            <div className="space-y-1">
              <p role="status" className="type-sm text-[var(--success)]">
                {bulkResult.message}
              </p>
              {bulkResult.errors.length ? (
                <ul role="alert" className="type-xs text-[var(--danger)]">
                  {bulkResult.errors.map((error) => (
                    <li key={error}>{error}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
          {directoryExportStatus ? (
            <p role="status" className="type-sm text-[var(--success)]">
              {directoryExportStatus}
            </p>
          ) : null}
          {directoryExportError ? (
            <p role="alert" className="type-sm text-[var(--danger)]">
              {directoryExportError}
            </p>
          ) : null}
          {query.isSuccess &&
          (query.data.items.length > 0 || hasDirectoryFilters) ? (
            <DataTable<EdgeAdministrator>
              columns={ADMIN_COLUMNS}
              rows={query.data.items}
              directoryTitle="Edge administrators"
              directoryDescription="Manage platform identities, account status, and access posture."
              search={{
                value: directorySearch,
                placeholder: "Search administrators…",
                onChange: (value) => {
                  setDirectorySearch(value);
                  setPage(1);
                  clearDirectorySelection();
                },
              }}
              toolbar={
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-expanded={directoryFiltersOpen}
                    aria-controls="administrator-directory-filters"
                    onClick={() => setDirectoryFiltersOpen((open) => !open)}
                  >
                    <SlidersHorizontal aria-hidden />
                    Filters
                    {activeDirectoryFilterCount > 0 ? (
                      <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[var(--surface-muted)] px-1.5 type-xs text-[var(--text-primary)]">
                        {activeDirectoryFilterCount}
                      </span>
                    ) : null}
                  </Button>
                  {canExport ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={directoryExporting}
                      onClick={() => void exportDirectory()}
                    >
                      {directoryExporting
                        ? "Exporting…"
                        : "Export filtered CSV"}
                    </Button>
                  ) : null}
                  {activeDirectoryFilterCount > 0 ? (
                    <>
                      <span
                        className="type-xs text-[var(--text-muted)]"
                        aria-live="polite"
                      >
                        {activeDirectoryFilterCount} active{" "}
                        {activeDirectoryFilterCount === 1
                          ? "filter"
                          : "filters"}
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={clearDirectoryFilters}
                      >
                        Clear filters
                      </Button>
                    </>
                  ) : null}
                </div>
              }
              toolbarPanel={
                directoryFiltersOpen ? (
                  <div
                    id="administrator-directory-filters"
                    role="region"
                    aria-label="Administrator directory filters"
                    className="grid gap-3"
                  >
                    <fieldset className="space-y-2">
                      <legend className="type-sm font-semibold text-[var(--text-primary)]">
                        Identity and access
                      </legend>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        <label className="space-y-1">
                          <span className="type-xs text-[var(--text-secondary)]">
                            Status
                          </span>
                          <Select
                            value={directoryStatus}
                            onChange={(event) => {
                              setDirectoryStatus(event.target.value);
                              setPage(1);
                              clearDirectorySelection();
                            }}
                          >
                            <option value="ALL">All statuses</option>
                            <option value="INVITATION_PENDING">
                              Invitation pending
                            </option>
                            <option value="INVITED">Invited</option>
                            <option value="ACTIVE">Active</option>
                            <option value="SUSPENDED">Suspended</option>
                            <option value="DEACTIVATION_PENDING">
                              Deactivation pending
                            </option>
                            <option value="DEACTIVATED">Deactivated</option>
                          </Select>
                        </label>
                        <label className="space-y-1">
                          <span className="type-xs text-[var(--text-secondary)]">
                            Access scope
                          </span>
                          <Select
                            value={directoryScope}
                            onChange={(event) => {
                              setDirectoryScope(
                                event.target.value as "ALL" | EdgeRoleScope,
                              );
                              setPage(1);
                              clearDirectorySelection();
                            }}
                          >
                            <option value="ALL">All scopes</option>
                            <option value="GLOBAL">Global access</option>
                            <option value="VERTICAL">Vertical access</option>
                          </Select>
                        </label>
                        <label className="space-y-1">
                          <span className="type-xs text-[var(--text-secondary)]">
                            Vertical
                          </span>
                          <Select
                            value={directoryVerticalId}
                            onChange={(event) => {
                              setDirectoryVerticalId(event.target.value);
                              setPage(1);
                              clearDirectorySelection();
                            }}
                          >
                            <option value="ALL">All verticals</option>
                            {(verticalsQuery.data ?? []).map((vertical) => (
                              <option key={vertical.id} value={vertical.id}>
                                {vertical.displayName ??
                                  vertical.name ??
                                  vertical.id}
                              </option>
                            ))}
                          </Select>
                        </label>
                        {hasEdgePermission(
                          permissions,
                          "authorization:roles:read",
                        ) ? (
                          <label className="space-y-1">
                            <span className="type-xs text-[var(--text-secondary)]">
                              Role
                            </span>
                            <Select
                              value={directoryRoleCode}
                              onChange={(event) => {
                                setDirectoryRoleCode(event.target.value);
                                setPage(1);
                                clearDirectorySelection();
                              }}
                            >
                              <option value="ALL">All roles</option>
                              {(directoryRolesQuery.data ?? []).map((role) => (
                                <option key={role.id} value={role.code}>
                                  {role.name}
                                </option>
                              ))}
                            </Select>
                          </label>
                        ) : null}
                      </div>
                    </fieldset>
                    <details className="rounded-[var(--radius-sm)] border border-[var(--border)] px-3 py-2">
                      <summary className="cursor-pointer type-sm font-medium text-[var(--text-secondary)]">
                        Activity date ranges
                      </summary>
                      <div className="mt-3 grid grid-cols-1 gap-3 xl:grid-cols-3">
                        <div
                          className="grid grid-cols-2 gap-2"
                          role="group"
                          aria-label="Created"
                        >
                          <p className="col-span-2 type-xs font-medium text-[var(--text-secondary)]">
                            Created
                          </p>
                          <label className="space-y-1">
                            <span className="type-xs text-[var(--text-secondary)]">
                              From
                            </span>
                            <Input
                              type="date"
                              className="text-[var(--text-secondary)]"
                              value={directoryCreatedFrom}
                              max={directoryCreatedTo || undefined}
                              onChange={(event) => {
                                setDirectoryCreatedFrom(event.target.value);
                                setPage(1);
                                clearDirectorySelection();
                              }}
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="type-xs text-[var(--text-secondary)]">
                              To
                            </span>
                            <Input
                              type="date"
                              className="text-[var(--text-secondary)]"
                              value={directoryCreatedTo}
                              min={directoryCreatedFrom || undefined}
                              onChange={(event) => {
                                setDirectoryCreatedTo(event.target.value);
                                setPage(1);
                                clearDirectorySelection();
                              }}
                            />
                          </label>
                        </div>
                        <div
                          className="grid grid-cols-2 gap-2"
                          role="group"
                          aria-label="Last access"
                        >
                          <p className="col-span-2 type-xs font-medium text-[var(--text-secondary)]">
                            Last access
                          </p>
                          <label className="space-y-1">
                            <span className="type-xs text-[var(--text-secondary)]">
                              From
                            </span>
                            <Input
                              type="date"
                              className="text-[var(--text-secondary)]"
                              value={directoryLastAccessFrom}
                              max={directoryLastAccessTo || undefined}
                              onChange={(event) => {
                                setDirectoryLastAccessFrom(event.target.value);
                                setPage(1);
                                clearDirectorySelection();
                              }}
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="type-xs text-[var(--text-secondary)]">
                              To
                            </span>
                            <Input
                              type="date"
                              className="text-[var(--text-secondary)]"
                              value={directoryLastAccessTo}
                              min={directoryLastAccessFrom || undefined}
                              onChange={(event) => {
                                setDirectoryLastAccessTo(event.target.value);
                                setPage(1);
                                clearDirectorySelection();
                              }}
                            />
                          </label>
                        </div>
                        <div
                          className="grid grid-cols-2 gap-2"
                          role="group"
                          aria-label="Last activity"
                        >
                          <p className="col-span-2 type-xs font-medium text-[var(--text-secondary)]">
                            Last activity
                          </p>
                          <label className="space-y-1">
                            <span className="type-xs text-[var(--text-secondary)]">
                              From
                            </span>
                            <Input
                              type="date"
                              className="text-[var(--text-secondary)]"
                              value={directoryActivityFrom}
                              max={directoryActivityTo || undefined}
                              onChange={(event) => {
                                setDirectoryActivityFrom(event.target.value);
                                setPage(1);
                                clearDirectorySelection();
                              }}
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="type-xs text-[var(--text-secondary)]">
                              To
                            </span>
                            <Input
                              type="date"
                              className="text-[var(--text-secondary)]"
                              value={directoryActivityTo}
                              min={directoryActivityFrom || undefined}
                              onChange={(event) => {
                                setDirectoryActivityTo(event.target.value);
                                setPage(1);
                                clearDirectorySelection();
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    </details>
                    <details className="rounded-[var(--radius-sm)] border border-[var(--border)] px-3 py-2">
                      <summary className="cursor-pointer type-sm font-medium text-[var(--text-secondary)]">
                        Order results
                      </summary>
                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <label className="space-y-1">
                          <span className="type-xs text-[var(--text-secondary)]">
                            Sort by
                          </span>
                          <Select
                            value={directorySortBy}
                            onChange={(event) => {
                              if (isAdministratorSortField(event.target.value)) {
                                setDirectorySortBy(event.target.value);
                              }
                              setPage(1);
                              clearDirectorySelection();
                            }}
                          >
                            <option value="createdAt">Created date</option>
                            <option value="displayName">Name</option>
                            <option value="email">Email</option>
                            <option value="status">Status</option>
                            <option value="lastSuccessfulAccessAt">
                              Last access
                            </option>
                            <option value="lastActivityAt">Last activity</option>
                          </Select>
                        </label>
                        <label className="space-y-1">
                          <span className="type-xs text-[var(--text-secondary)]">
                            Direction
                          </span>
                          <Select
                            value={directorySortDirection}
                            onChange={(event) => {
                              setDirectorySortDirection(
                                event.target.value as "ASC" | "DESC",
                              );
                              setPage(1);
                              clearDirectorySelection();
                            }}
                          >
                            <option value="DESC">Descending</option>
                            <option value="ASC">Ascending</option>
                          </Select>
                        </label>
                      </div>
                    </details>
                  </div>
                ) : null
              }
              empty={
                <EdgeEmptyState
                  title="No administrators match"
                  description="Adjust or clear the current directory filters."
                  actionLabel="Clear filters"
                  onAction={clearDirectoryFilters}
                />
              }
              pagination={{
                page,
                pageSize,
                total: query.data.total,
                onPageChange: (nextPage) => {
                  setPage(nextPage);
                  clearDirectorySelection();
                },
                onPageSizeChange: (nextPageSize) => {
                  setPageSize(nextPageSize);
                  setPage(1);
                  clearDirectorySelection();
                },
                pageSizeOptions: PAGE_SIZE_OPTIONS,
              }}
              onRefresh={() => void query.refetch()}
              refreshing={query.isFetching}
              addAction={
                canInvite
                  ? { label: "Invite administrator", onClick: openInvite }
                  : undefined
              }
              resourceKey="edge-administrators"
              columnPicker
              selectable={canManageLifecycle}
              bulkActions={bulkActions}
              onSelectionChange={setSelectedAdminIds}
              selectionResetKey={selectionResetKey}
              isRowSelectable={(admin) =>
                ["ACTIVE", "SUSPENDED"].includes(
                  (admin.status ?? "").toUpperCase(),
                )
              }
              fill={false}
            />
          ) : null}
        </section>
      ) : null}

      {tab === "invitations" ? <AdministratorInvitationsPanel /> : null}

      {/* Modal form lives outside the section conditionals so success states
          (one-time token, tab switch) survive section changes. */}
      <EdgeFormModal
        open={bulkAction !== null}
        onOpenChange={(open) => {
          if (bulkLifecycleMutation.isPending) return;
          if (!open) {
            setBulkAction(null);
            setBulkTargetIds([]);
            setBulkReason("");
            setBulkError(null);
          }
        }}
        title={
          bulkAction === "suspend"
            ? "Confirm administrator suspension"
            : "Confirm administrator reinstatement"
        }
        description={`This will ${bulkAction ?? "update"} ${bulkTargetIds.length} selected administrator account${bulkTargetIds.length === 1 ? "" : "s"}.`}
        onSubmit={() =>
          bulkAction
            ? bulkLifecycleMutation.mutate({
                action: bulkAction,
                ids: bulkTargetIds,
                reason: bulkReason.trim(),
              })
            : undefined
        }
        submitting={bulkLifecycleMutation.isPending}
        submitLabel={
          bulkAction === "suspend"
            ? "Confirm suspension"
            : "Confirm reinstatement"
        }
        error={bulkError}
        size="sm"
      >
        {bulkAction === "suspend" ? (
          <label className="block space-y-1">
            <span className="type-xs text-[var(--text-muted)]">
              Suspension reason (optional)
            </span>
            <input
              className={fieldControlClass}
              value={bulkReason}
              onChange={(event) => setBulkReason(event.target.value)}
            />
          </label>
        ) : null}
      </EdgeFormModal>
      <EdgePermissionGate permission="platform:administrators:invite">
        <EdgeFormModal
          open={inviteOpen}
          onOpenChange={setInviteOpen}
          title="Invite administrator"
          description="Create the account details, then assign the required access."
          steps={inviteSteps}
          validateStep={(index) =>
            index === 0 && !displayName.trim()
              ? "Enter a display name."
              : true
          }
          onSubmit={() => inviteMutation.mutate()}
          submitting={inviteMutation.isPending}
          submitLabel="Send invite"
          error={formError}
          size="md"
          testId="invite-administrator-form"
        />
      </EdgePermissionGate>
    </EdgeStudioShell>
  );
}
