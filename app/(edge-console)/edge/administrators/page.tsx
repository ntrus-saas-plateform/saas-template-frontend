"use client";

import { Suspense, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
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
import { FilterBar } from "@/components/ui/filter-bar";
import { StatusBadge } from "@/components/ui/status-badge";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";

function errMessage(err: unknown): string {
  if (err instanceof EdgeApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "Request failed";
}

type TabId = "directory" | "invite";

const TABS: { id: TabId; label: string }[] = [
  { id: "directory", label: "Directory" },
  { id: "invite", label: "Invite" },
];

const ADMIN_SECTION_IDS = TABS.map((t) => t.id) as TabId[];

const ADMIN_STUDIO_GROUPS: { title: string; itemIds: TabId[] }[] = [
  { title: "People", itemIds: ["directory"] },
  { title: "Onboarding", itemIds: ["invite"] },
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
  const qc = useQueryClient();
  const [tab, setTab] = useStudioSectionParam<TabId>(
    "directory",
    ADMIN_SECTION_IDS,
  );
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [directorySearch, setDirectorySearch] = useState("");

  const query = useQuery({
    queryKey: ["edge", "administrators"],
    enabled: allowed,
    queryFn: async () => {
      const { data } = await edgeApi.listAdministrators();
      return data ?? [];
    },
  });

  const filteredAdmins = useMemo(() => {
    const rows = query.data ?? [];
    const q = directorySearch.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((admin) => {
      const hay = [admin.displayName, admin.email, admin.status, admin.id]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [query.data, directorySearch]);

  const inviteMutation = useMutation({
    mutationFn: () =>
      edgeApi.inviteAdministrator({
        email: email.trim(),
        displayName: displayName.trim(),
      }),
    onSuccess: async (res) => {
      setFormError(null);
      setEmail("");
      setDisplayName("");
      setInviteToken(res.data?.token ?? null);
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

  if (!allowed) {
    return (
      <EdgeForbiddenState description="Requires platform:administrators:read." />
    );
  }

  return (
    <EdgeStudioShell
      forceMode="global"
      domainLabel="Administrators"
      title="Administrators studio"
      description="Invite, suspend, and govern Edge platform administrators."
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
              Grant a colleague access to the Edge console with a one-time
              invitation token.
            </p>
            <Button
              onClick={() => {
                setFormError(null);
                setInviteToken(null);
                setInviteOpen(true);
              }}
              data-testid="invite-administrator-open"
            >
              Invite administrator
            </Button>
          </div>
        </EdgePermissionGate>
      ) : null}

      {tab === "directory" ? (
        <section className="space-y-[var(--space-4)]">
          {query.isLoading ? <EdgeLoadingState /> : null}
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
          {query.isSuccess && !query.data.length ? (
            <EdgeEmptyState
              title="No administrators"
              description="Invite the first Edge administrator to start governance."
              actionLabel={canInvite ? "Invite" : undefined}
              onAction={canInvite ? () => setTab("invite") : undefined}
            />
          ) : null}
          {query.isSuccess && query.data.length ? (
            <>
              <FilterBar
                search={directorySearch}
                onSearchChange={setDirectorySearch}
                searchPlaceholder="Search administrators…"
                onClearAll={
                  directorySearch
                    ? () => setDirectorySearch("")
                    : undefined
                }
              />
              {filteredAdmins.length === 0 ? (
                <EdgeEmptyState
                  title="No administrators match"
                  description="Clear search to see the full directory."
                  actionLabel="Clear search"
                  onAction={() => setDirectorySearch("")}
                />
              ) : (
                <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)]">
                  {filteredAdmins.map((admin) => (
                    <li key={admin.id}>
                      <Link
                        href={`/edge/administrators/${admin.id}`}
                        className="flex items-center justify-between gap-[var(--space-3)] px-[var(--space-4)] py-[var(--space-3)] hover:bg-[var(--surface-muted)]"
                      >
                        <span>
                          <span className="block font-medium text-[var(--text-primary)]">
                            {admin.displayName ?? admin.email ?? admin.id}
                          </span>
                          <span className="type-xs text-[var(--text-muted)]">
                            {admin.email ?? ""}
                          </span>
                        </span>
                        <span className="flex items-center gap-2">
                          <StatusBadge
                            status={admin.status ?? undefined}
                            label={admin.status ?? "—"}
                          />
                          <span className="type-xs text-[var(--primary)]">
                            Manage
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : null}
        </section>
      ) : null}

      {/* Modal form lives outside the section conditionals so success states
          (one-time token, tab switch) survive section changes. */}
      <EdgePermissionGate permission="platform:administrators:invite">
        <EdgeFormModal
          open={inviteOpen}
          onOpenChange={setInviteOpen}
          title="Invite administrator"
          description="Send a one-time invitation to an Edge platform administrator."
          onSubmit={() => inviteMutation.mutate()}
          submitting={inviteMutation.isPending}
          submitLabel="Send invite"
          error={formError}
          size="sm"
          testId="invite-administrator-form"
        >
          <label className="block space-y-1">
            <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Display name
            </span>
            <input
              className={fieldControlClass}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
            />
          </label>
          <label className="block space-y-1">
            <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Email
            </span>
            <input
              type="email"
              className={fieldControlClass}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          {inviteToken ? (
            <p className="type-xs text-[var(--text-muted)]">
              Invitation created. One-time token (lab):{" "}
              <code className="font-mono text-[var(--text-primary)]">
                {inviteToken}
              </code>
            </p>
          ) : null}
        </EdgeFormModal>
      </EdgePermissionGate>
    </EdgeStudioShell>
  );
}
