"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
import { Button } from "@/components/ui/button";
import { fieldControlClass } from "@/components/ui/field-control";
import { StatusBadge } from "@/components/ui/status-badge";
import { NumberValue } from "@/components/ui/money-value";
import { KeyValueList } from "@/components/ui/key-value";
import {
  hasAnyEdgePermission,
  hasEdgePermission,
} from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import { EdgeRoleStudio } from "@/components/edge/security/edge-role-studio";
import { AdministratorGroupsConsole } from "@/components/edge/security/administrator-groups-console";
import { AccessReviewConsole } from "@/components/edge/security/access-review-console";
import { ServiceIdentitiesConsole } from "@/components/edge/security/service-identities-console";
import { IamPolicyConsole } from "@/components/edge/security/iam-policy-console";

function errMessage(err: unknown): string {
  if (err instanceof EdgeApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "Request failed";
}

type TabId =
  | "sessions"
  | "mfa"
  | "emergency"
  | "delegations"
  | "audit"
  | "roles"
  | "groups"
  | "privileged"
  | "reviews"
  | "service-identities"
  | "policies"
  | "dashboard";

const TABS: { id: TabId; label: string; permission?: string }[] = [
  { id: "sessions", label: "Sessions", permission: "security:sessions:read" },
  { id: "mfa", label: "MFA", permission: "security:policies:read" },
  {
    id: "emergency",
    label: "Emergency",
    permission: "emergency-access:request",
  },
  { id: "delegations", label: "Delegations", permission: "delegation:read" },
  { id: "audit", label: "Audit link" },
  { id: "roles", label: "Roles", permission: "authorization:roles:read" },
  { id: "groups", label: "Groups", permission: "authorization:roles:read" },
  {
    id: "privileged",
    label: "Privileged access",
    permission: "emergency-access:approve",
  },
  {
    id: "reviews",
    label: "Access reviews",
    permission: "iam:access-reviews:read",
  },
  {
    id: "service-identities",
    label: "Service identities",
    permission: "platform:administrators:read",
  },
  {
    id: "policies",
    label: "IAM policies",
    permission: "security:policies:read",
  },
  { id: "dashboard", label: "IAM dashboard", permission: "audit:read" },
];

const SECURITY_SECTION_IDS = TABS.map((t) => t.id) as TabId[];

const SECURITY_STUDIO_GROUPS: { title: string; itemIds: TabId[] }[] = [
  { title: "Sessions", itemIds: ["sessions"] },
  { title: "Posture", itemIds: ["mfa"] },
  {
    title: "Access",
    itemIds: ["emergency", "delegations", "privileged", "reviews"],
  },
  { title: "Identity automation", itemIds: ["service-identities"] },
  { title: "IAM policy", itemIds: ["policies", "dashboard"] },
  { title: "Evidence", itemIds: ["audit"] },
  { title: "Governance", itemIds: ["roles", "groups"] },
];

export default function EdgeSecurityPage() {
  return (
    <Suspense fallback={<EdgeLoadingState label="Loading security studio…" />}>
      <EdgeSecurityStudio />
    </Suspense>
  );
}

function EdgeSecurityStudio() {
  const { permissions, me } = useEdgePlatform();
  const permissionKnown = permissions.length > 0;
  const allowed =
    !permissionKnown ||
    hasAnyEdgePermission(permissions, [
      "security:sessions:read",
      "audit:read",
      "security:policies:read",
      "authorization:roles:read",
      "iam:access-reviews:read",
      "iam:access-reviews:create",
      "iam:access-reviews:manage",
      "iam:service-identities:create",
      "iam:service-identities:manage",
      "iam:policies:manage",
    ]);
  const qc = useQueryClient();
  const [tab, setTab] = useStudioSectionParam<TabId>(
    "sessions",
    SECURITY_SECTION_IDS,
  );
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [justification, setJustification] = useState("");

  const sessionsQ = useQuery({
    queryKey: ["edge", "security", "sessions"],
    enabled:
      allowed &&
      (!permissionKnown ||
        hasEdgePermission(permissions, "security:sessions:read")),
    queryFn: async () => {
      const { data } = await edgeApi.listSecuritySessions();
      return data;
    },
  });

  const mfaQ = useQuery({
    queryKey: ["edge", "security", "mfa"],
    enabled:
      allowed &&
      (!permissionKnown ||
        hasEdgePermission(permissions, "security:policies:read")),
    queryFn: async () => {
      const { data } = await edgeApi.getSecurityMfaState();
      return data;
    },
  });

  const delegationsQ = useQuery({
    queryKey: ["edge", "security", "delegations"],
    enabled:
      allowed &&
      (!permissionKnown || hasEdgePermission(permissions, "delegation:read")),
    queryFn: async () => {
      const { data } = await edgeApi.listSecurityDelegations();
      return Array.isArray(data) ? data : [];
    },
  });

  const privilegedQ = useQuery({
    queryKey: ["edge", "iam", "privileged"],
    enabled:
      allowed &&
      (!permissionKnown ||
        hasEdgePermission(permissions, "emergency-access:approve")),
    queryFn: async () => {
      const { data } = await edgeApi.listIamPrivilegedRequests();
      return Array.isArray(data) ? data : [];
    },
  });
  const dashboardQ = useQuery({
    queryKey: ["edge", "iam", "dashboard"],
    enabled: allowed && (!permissionKnown || hasEdgePermission(permissions, "audit:read")),
    queryFn: async () => {
      const { data } = await edgeApi.getIamDashboard();
      return data ?? {};
    },
  });

  const revokeOne = useMutation({
    mutationFn: (sessionId: string) =>
      edgeApi.revokeSecuritySession(sessionId, "console"),
    onSuccess: async () => {
      setErr(null);
      setMsg("Session revoked.");
      await qc.invalidateQueries({
        queryKey: ["edge", "security", "sessions"],
      });
    },
    onError: (e) => {
      setMsg(null);
      setErr(errMessage(e));
    },
  });

  const revokeAll = useMutation({
    mutationFn: () =>
      edgeApi.revokeAllSecuritySessions({
        administratorId: me?.id,
        reason: "console-revoke-all",
      }),
    onSuccess: async () => {
      setErr(null);
      setMsg("All sessions revoked.");
      await qc.invalidateQueries({
        queryKey: ["edge", "security", "sessions"],
      });
    },
    onError: (e) => {
      setMsg(null);
      setErr(errMessage(e));
    },
  });

  const emergency = useMutation({
    mutationFn: () =>
      edgeApi.requestEmergencyAccess({
        justification: justification.trim(),
        scope: { source: "edge-console" },
      }),
    onSuccess: () => {
      setErr(null);
      setMsg("Emergency access requested.");
      setJustification("");
    },
    onError: (e) => {
      setMsg(null);
      setErr(errMessage(e));
    },
  });

  const studioGroups: StudioSectionGroup[] = useMemo(() => {
    return SECURITY_STUDIO_GROUPS.map((g) => ({
      title: g.title,
      items: g.itemIds
        .filter((id) => {
          const t = TABS.find((x) => x.id === id);
          if (!t?.permission) return true;
          return (
            !permissionKnown || hasEdgePermission(permissions, t.permission)
          );
        })
        .map((id) => {
          const t = TABS.find((x) => x.id === id)!;
          return { id: t.id, label: t.label };
        }),
    })).filter((g) => g.items.length > 0);
  }, [permissionKnown, permissions]);

  if (!allowed) {
    return (
      <EdgeForbiddenState description="Requires security:sessions:read." />
    );
  }

  return (
    <EdgeStudioShell
      title="Security studio"
      domainLabel="Platform security"
      forceMode="global"
      showContextBanner={false}
      className="space-y-[var(--space-3)]"
      groups={studioGroups}
      section={tab}
      onSectionChange={(id) => setTab(id as TabId)}
      testId="edge-security-studio"
      actions={
        <>
          <Button asChild variant="outline" size="sm">
            <Link href="/edge/administrators">Administrators →</Link>
          </Button>
          <EdgePermissionGate permission="security:sessions:revoke">
            <Button
              variant="outline"
              size="sm"
              disabled={revokeAll.isPending}
              onClick={() => revokeAll.mutate()}
            >
              Revoke all sessions
            </Button>
          </EdgePermissionGate>
        </>
      }
    >
      {msg ? <p className="type-sm text-[var(--success)]">{msg}</p> : null}
      {err ? (
        <p role="alert" className="type-sm text-[var(--danger)]">
          {err}
        </p>
      ) : null}

      {tab === "sessions" ? (
        <section className="space-y-[var(--space-3)]">
          <h2 className="type-md font-semibold">Active sessions</h2>
          {sessionsQ.isLoading ? <EdgeLoadingState /> : null}
          {sessionsQ.isError ? (
            <EdgeErrorState
              description={
                sessionsQ.error instanceof Error
                  ? sessionsQ.error.message
                  : "Failed to load security sessions"
              }
              onRetry={() => void sessionsQ.refetch()}
            />
          ) : null}
          {sessionsQ.isSuccess && !sessionsQ.data.length ? (
            <EdgeEmptyState
              title="No sessions listed"
              description="Active Edge security sessions will appear here when available."
            />
          ) : null}
          {sessionsQ.isSuccess && sessionsQ.data.length ? (
            <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)]">
              {sessionsQ.data.map((session) => {
                return (
                  <li
                    key={session.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-[var(--space-4)] py-[var(--space-3)] type-sm"
                  >
                    <span>
                      <span className="font-mono text-[var(--text-primary)]">
                        {session.id}
                      </span>
                      {` · ${session.status}`}
                      {session.ipAddress ? ` · IP ${session.ipAddress}` : ""}
                      {session.deviceName ? ` · ${session.deviceName}` : ""}
                      {session.userAgent ? ` · ${session.userAgent}` : ""}
                      {session.lastSeenAt
                        ? ` · seen ${new Date(session.lastSeenAt).toLocaleString()}`
                        : ""}
                    </span>
                    <EdgePermissionGate permission="security:sessions:revoke">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={revokeOne.isPending}
                        onClick={() => revokeOne.mutate(session.id)}
                      >
                        Revoke
                      </Button>
                    </EdgePermissionGate>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </section>
      ) : null}

      {tab === "mfa" ? (
        <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
          <h2 className="type-md font-semibold">MFA posture</h2>
          {mfaQ.isLoading ? <EdgeLoadingState /> : null}
          {mfaQ.isError ? (
            <EdgeErrorState
              description={errMessage(mfaQ.error)}
              onRetry={() => void mfaQ.refetch()}
            />
          ) : null}
          {mfaQ.isSuccess ? <MfaPosturePanel data={mfaQ.data} /> : null}
        </section>
      ) : null}

      {tab === "emergency" ? (
        <EdgePermissionGate permission="emergency-access:request">
          <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
            <h2 className="type-md font-semibold">Emergency access</h2>
            <textarea
              className={fieldControlClass}
              rows={3}
              placeholder="Justification (required)"
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
            />
            <Button
              disabled={justification.trim().length < 8 || emergency.isPending}
              onClick={() => emergency.mutate()}
            >
              Request break-glass
            </Button>
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "delegations" ? (
        <section className="space-y-[var(--space-3)]">
          <h2 className="type-md font-semibold">Delegations</h2>
          {delegationsQ.isLoading ? <EdgeLoadingState /> : null}
          {delegationsQ.isError ? (
            <EdgeErrorState
              description={errMessage(delegationsQ.error)}
              onRetry={() => void delegationsQ.refetch()}
            />
          ) : null}
          {delegationsQ.isSuccess && !delegationsQ.data.length ? (
            <EdgeEmptyState
              title="No delegations"
              description="Delegated operations for your administrator identity."
            />
          ) : null}
          {delegationsQ.isSuccess && delegationsQ.data.length ? (
            <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)]">
              {delegationsQ.data.map((row, i) => {
                const item = row as Record<string, unknown>;
                const did = typeof item.id === "string" ? item.id : `d-${i}`;
                return (
                  <li
                    key={did}
                    className="flex items-center justify-between gap-3 px-4 py-3 type-sm"
                  >
                    <span className="font-mono">{did}</span>
                    <EdgePermissionGate permission="delegation:revoke">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          void edgeApi
                            .revokeSecurityDelegation(did)
                            .then(() =>
                              qc.invalidateQueries({
                                queryKey: ["edge", "security", "delegations"],
                              }),
                            )
                            .catch((e) => setErr(errMessage(e)));
                        }}
                      >
                        Revoke
                      </Button>
                    </EdgePermissionGate>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </section>
      ) : null}

      {tab === "audit" ? (
        <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
          <h2 className="type-md font-semibold">Audit trail</h2>
          <p className="type-sm text-[var(--text-secondary)]">
            Security and administration events live on the dedicated Audit
            console (empty / error / export CSV).
          </p>
          <Button asChild>
            <Link href="/edge/audit">Open audit →</Link>
          </Button>
        </section>
      ) : null}

      {tab === "roles" ? <EdgeRoleStudio /> : null}
      {tab === "groups" ? (
        <AdministratorGroupsConsole />
      ) : null}
      {tab === "privileged" ? (
        <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
          <h2 className="type-md font-semibold">Privileged access requests</h2>
          {privilegedQ.isLoading ? <EdgeLoadingState /> : null}
          {privilegedQ.isSuccess && privilegedQ.data.length === 0 ? (
            <EdgeEmptyState
              title="No privileged access requests"
              description="No elevation requests have been submitted."
            />
          ) : null}
          {privilegedQ.isSuccess && privilegedQ.data.length > 0 ? (
            <ul className="divide-y divide-[var(--border)]">
              {privilegedQ.data.map((item, index) => {
                const row = item as Record<string, unknown>;
                const id =
                  typeof row.id === "string" ? row.id : `request-${index}`;
                return (
                  <li
                    key={id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 type-sm"
                  >
                    <span>
                      <span className="font-mono">{id}</span>
                      {typeof row.permission_code === "string"
                        ? ` · ${row.permission_code}`
                        : ""}
                      {typeof row.status === "string" ? ` · ${row.status}` : ""}
                    </span>
                    {row.status === "REQUESTED" ? (
                      <EdgePermissionGate permission="emergency-access:approve">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={async () => {
                            try {
                              await edgeApi.approveIamPrivilegedRequest(id, 60);
                              await privilegedQ.refetch();
                            } catch (e) {
                              setErr(errMessage(e));
                            }
                          }}
                        >
                          Approve 60m
                        </Button>
                      </EdgePermissionGate>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          ) : null}
        </section>
      ) : null}
      {tab === "reviews" ? (
        <AccessReviewConsole />
      ) : null}
      {tab === "service-identities" ? (
        <ServiceIdentitiesConsole />
      ) : null}
      {tab === "policies" ? (
        <IamPolicyConsole />
      ) : null}
      {tab === "dashboard" ? (
        <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
          <h2 className="type-md font-semibold">Platform IAM dashboard</h2>
          {dashboardQ.isLoading ? <EdgeLoadingState /> : null}
          {dashboardQ.isSuccess ? (
            <KeyValueList
              columns={2}
              items={Object.entries(dashboardQ.data)
                .filter(([key]) => key !== "administratorsByStatus")
                .map(([key, value]) => ({
                  label: key
                    .replace(/([A-Z])/g, " $1")
                    .replace(/^./, (c) => c.toUpperCase()),
                  value: String(
                    typeof value === "number" ? value : JSON.stringify(value),
                  ),
                }))}
            />
          ) : null}
        </section>
      ) : null}
    </EdgeStudioShell>
  );
}

function MfaPosturePanel({ data }: { data: unknown }) {
  const raw =
    data && typeof data === "object" ? (data as Record<string, unknown>) : null;
  if (!raw || Object.keys(raw).length === 0) {
    return <p className="type-sm text-[var(--text-muted)]">Unavailable</p>;
  }
  const mfaEnrolled = raw.mfaEnrolled;
  const emailVerified = raw.emailVerified;
  const identityEnabled = raw.identityEnabled;
  const requiredActions = Array.isArray(raw.requiredActions)
    ? raw.requiredActions
    : [];

  const status =
    typeof raw.status === "string"
      ? raw.status
      : typeof raw.enforcementStatus === "string"
        ? raw.enforcementStatus
        : null;
  const enforced =
    typeof raw.enforcedForAll === "boolean"
      ? raw.enforcedForAll
      : typeof raw.required === "boolean"
        ? raw.required
        : null;
  const enrolled =
    typeof raw.enrolledCount === "number"
      ? raw.enrolledCount
      : typeof raw.enrolledAdministrators === "number"
        ? raw.enrolledAdministrators
        : null;
  const policy =
    typeof raw.policy === "string"
      ? raw.policy
      : typeof raw.policyName === "string"
        ? raw.policyName
        : null;

  const known =
    status != null ||
    enforced != null ||
    enrolled != null ||
    policy != null ||
    typeof mfaEnrolled === "boolean" ||
    typeof identityEnabled === "boolean";

  if (!known) {
    return (
      <p className="type-sm text-[var(--text-muted)]">
        MFA posture payload present but no recognized fields — raw data not
        displayed as inventable metrics.
      </p>
    );
  }

  return (
    <div className="space-y-[var(--space-3)]">
      <div className="flex flex-wrap items-center gap-2">
        {status ? <StatusBadge status={status} label={status} /> : null}
        {enforced != null ? (
          <StatusBadge
            tone={enforced ? "success" : "warning"}
            label={enforced ? "Enforced for all" : "Not fully enforced"}
          />
        ) : null}
      </div>
      <KeyValueList
        columns={2}
        items={[
          {
            label: "Enrolled administrators",
            value:
              enrolled != null ? (
                <NumberValue value={enrolled} />
              ) : (
                <span className="text-[var(--text-muted)]">Unavailable</span>
              ),
          },
          {
            label: "Policy",
            value: policy ?? (
              <span className="text-[var(--text-muted)]">Unavailable</span>
            ),
          },
          {
            label: "Identity enabled",
            value:
              typeof identityEnabled === "boolean"
                ? identityEnabled
                  ? "Yes"
                  : "No"
                : "Unavailable",
          },
          {
            label: "MFA enrolled",
            value:
              typeof mfaEnrolled === "boolean"
                ? mfaEnrolled
                  ? "Yes"
                  : "No"
                : "Unavailable",
          },
          {
            label: "Email verified",
            value:
              typeof emailVerified === "boolean"
                ? emailVerified
                  ? "Yes"
                  : "No"
                : "Unavailable",
          },
          {
            label: "Required actions",
            value: requiredActions.length ? requiredActions.join(", ") : "None",
          },
        ]}
      />
    </div>
  );
}
