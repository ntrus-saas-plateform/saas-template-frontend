"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { EdgeApiError, edgeApi } from "@/lib/api/edge";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import { Button } from "@/components/ui/button";
import { fieldControlClass } from "@/components/ui/field-control";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";

function errorMessage(error: unknown): string {
  if (error instanceof EdgeApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Request failed";
}

export function AdministratorGroupsConsole() {
  const { permissions } = useEdgePlatform();
  const permissionKnown = permissions.length > 0;
  const canReadGroups =
    !permissionKnown ||
    hasEdgePermission(permissions, "authorization:roles:read");
  const canReadAdministrators =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:administrators:read");
  const queryClient = useQueryClient();
  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [roleIdsDraft, setRoleIdsDraft] = useState<string[] | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [administratorId, setAdministratorId] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const groupsQuery = useQuery({
    queryKey: ["edge", "security", "administrator-groups"],
    enabled: canReadGroups,
    queryFn: async () => {
      const { data } = await edgeApi.listAdministratorGroups();
      return data;
    },
  });
  const rolesQuery = useQuery({
    queryKey: ["edge", "authorization", "roles", "GLOBAL"],
    enabled: canReadGroups,
    queryFn: async () => {
      const { data } = await edgeApi.listEdgeRoles("GLOBAL");
      return data;
    },
  });
  const administratorsQuery = useQuery({
    queryKey: ["edge", "administrators", "active", "group-members"],
    enabled: canReadAdministrators,
    queryFn: async () => {
      const { data } = await edgeApi.listAdministrators({
        page: 1,
        limit: 100,
        status: "ACTIVE",
        sortBy: "displayName",
        sortDirection: "ASC",
      });
      return data;
    },
  });

  const groups = groupsQuery.data ?? [];
  const selectedGroup =
    groups.find((group) => group.id === selectedGroupId) ?? groups[0] ?? null;
  const roles = useMemo(
    () => (rolesQuery.data ?? []).filter((role) => role.isActive),
    [rolesQuery.data],
  );
  const selectedRoleIds = selectedGroup
    ? (roleIdsDraft ?? selectedGroup.roleIds)
    : [];
  const administratorsById = useMemo(
    () =>
      new Map(
        (administratorsQuery.data ?? []).map((administrator) => [
          administrator.id,
          administrator,
        ]),
      ),
    [administratorsQuery.data],
  );

  const refreshGroups = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["edge", "security", "administrator-groups"],
    });
  };
  const createGroup = useMutation({
    mutationFn: async () => {
      const normalizedCode = code.trim().toUpperCase();
      if (!/^[A-Z][A-Z0-9_]{2,63}$/.test(normalizedCode)) {
        throw new Error(
          "Use 3–64 uppercase letters, digits or underscores for the group code.",
        );
      }
      if (!name.trim()) throw new Error("Group name is required.");
      const { data } = await edgeApi.createAdministratorGroup({
        code: normalizedCode,
        name: name.trim(),
        description: description.trim() || null,
        roleIds: [],
      });
      return data;
    },
    onSuccess: async (created) => {
      setCode("");
      setName("");
      setDescription("");
      setRoleIdsDraft([]);
      setSelectedGroupId(created.id);
      setError(null);
      setNotice("Administrator group created.");
      await refreshGroups();
    },
    onError: (reason) => {
      setNotice(null);
      setError(errorMessage(reason));
    },
  });
  const updateGroup = useMutation({
    mutationFn: async ({
      groupId,
      ...body
    }: {
      groupId: string;
      roleIds?: string[];
      isActive?: boolean;
    }) => {
      const { data } = await edgeApi.updateAdministratorGroup(groupId, body);
      return data;
    },
    onSuccess: async (updated) => {
      setRoleIdsDraft(null);
      setSelectedGroupId(updated.id);
      setError(null);
      setNotice("Administrator group updated.");
      await refreshGroups();
    },
    onError: (reason) => {
      setNotice(null);
      setError(errorMessage(reason));
    },
  });
  const addMember = useMutation({
    mutationFn: async () => {
      if (!selectedGroup) throw new Error("Select an administrator group.");
      if (!administratorId) throw new Error("Select an administrator.");
      const expiry = expiresAt ? new Date(expiresAt) : null;
      if (expiry && (!Number.isFinite(expiry.getTime()) || expiry <= new Date())) {
        throw new Error("Membership expiration must be a future date and time.");
      }
      await edgeApi.addAdministratorGroupMember(
        selectedGroup.id,
        administratorId,
        expiry?.toISOString() ?? null,
      );
    },
    onSuccess: async () => {
      setAdministratorId("");
      setExpiresAt("");
      setError(null);
      setNotice("Administrator added to the group.");
      await refreshGroups();
    },
    onError: (reason) => {
      setNotice(null);
      setError(errorMessage(reason));
    },
  });
  const revokeMember = useMutation({
    mutationFn: async (id: string) => {
      if (!selectedGroup) throw new Error("Select an administrator group.");
      await edgeApi.revokeAdministratorGroupMember(selectedGroup.id, id);
    },
    onSuccess: async () => {
      setError(null);
      setNotice("Group membership revoked.");
      await refreshGroups();
    },
    onError: (reason) => {
      setNotice(null);
      setError(errorMessage(reason));
    },
  });

  if (!canReadGroups) {
    return (
      <p className="type-sm text-[var(--text-secondary)]">
        Group governance requires authorization:roles:read.
      </p>
    );
  }

  return (
    <div className="space-y-[var(--space-4)]">
      {notice ? (
        <p role="status" className="type-sm text-[var(--success)]">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="type-sm text-[var(--danger)]">
          {error}
        </p>
      ) : null}

      <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
        <h2 className="type-md font-semibold">Create administrator group</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Group code</span>
            <input
              className={fieldControlClass}
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="PLATFORM_OPERATIONS"
              maxLength={64}
            />
          </label>
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Group name</span>
            <input
              className={fieldControlClass}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Platform operations"
              maxLength={160}
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="type-xs text-[var(--text-muted)]">
              Purpose / description
            </span>
            <textarea
              className={fieldControlClass}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={2}
              maxLength={1000}
            />
          </label>
          <EdgePermissionGate permission="authorization:roles:create">
            <Button
              disabled={
                !code.trim() || !name.trim() || createGroup.isPending
              }
              loading={createGroup.isPending}
              onClick={() => createGroup.mutate()}
            >
              Create group
            </Button>
          </EdgePermissionGate>
        </div>
      </section>

      <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
        <h2 className="type-md font-semibold">Group access and membership</h2>
        {groupsQuery.isPending ? <EdgeLoadingState /> : null}
        {groupsQuery.isError ? (
          <EdgeErrorState
            description={errorMessage(groupsQuery.error)}
            onRetry={() => void groupsQuery.refetch()}
          />
        ) : null}
        {groupsQuery.isSuccess && groups.length === 0 ? (
          <EdgeEmptyState
            title="No administrator groups"
            description="Create a group to govern shared global roles and time-bound membership."
          />
        ) : null}
        {groups.length > 0 ? (
          <>
            <label className="block max-w-xl space-y-1">
              <span className="type-xs text-[var(--text-muted)]">
                Administrator group
              </span>
              <select
                className={fieldControlClass}
                value={selectedGroup?.id ?? ""}
                onChange={(event) => {
                  const group = groups.find(
                    (candidate) => candidate.id === event.target.value,
                  );
                  setSelectedGroupId(event.target.value);
                  setRoleIdsDraft(group ? [...group.roleIds] : []);
                }}
              >
                {groups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.name} ({group.code}){group.isActive ? "" : " — inactive"}
                  </option>
                ))}
              </select>
            </label>

            {selectedGroup ? (
              <div className="space-y-[var(--space-4)] border-t border-[var(--border)] pt-[var(--space-4)]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">{selectedGroup.name}</p>
                    <p className="type-xs text-[var(--text-muted)]">
                      {selectedGroup.description || "No purpose documented"}
                      {" · "}
                      {selectedGroup.memberIds.length} member(s)
                    </p>
                  </div>
                  <EdgePermissionGate permission="authorization:roles:update">
                    <Button
                      size="sm"
                      variant={selectedGroup.isActive ? "danger" : "success"}
                      disabled={updateGroup.isPending}
                      onClick={() =>
                        updateGroup.mutate({
                          groupId: selectedGroup.id,
                          isActive: !selectedGroup.isActive,
                        })
                      }
                    >
                      {selectedGroup.isActive ? "Deactivate group" : "Reactivate group"}
                    </Button>
                  </EdgePermissionGate>
                </div>

                <fieldset className="space-y-2">
                  <legend className="type-sm font-semibold">
                    Inherited global roles
                  </legend>
                  {rolesQuery.isPending ? <EdgeLoadingState /> : null}
                  {rolesQuery.isError ? (
                    <EdgeErrorState
                      description={errorMessage(rolesQuery.error)}
                      onRetry={() => void rolesQuery.refetch()}
                    />
                  ) : null}
                  {roles.map((role) => (
                    <label
                      key={role.id}
                      className="flex items-start gap-2 type-sm"
                    >
                      <input
                        type="checkbox"
                        checked={selectedRoleIds.includes(role.id)}
                        onChange={(event) =>
                          setRoleIdsDraft((current) => {
                            const next = new Set(
                              current ?? selectedGroup.roleIds,
                            );
                            if (event.target.checked) next.add(role.id);
                            else next.delete(role.id);
                            return [...next];
                          })
                        }
                      />
                      <span>
                        {role.name}
                        <span className="ml-2 font-mono text-[var(--text-muted)]">
                          {role.code}
                        </span>
                      </span>
                    </label>
                  ))}
                  {rolesQuery.isSuccess && roles.length === 0 ? (
                    <p className="type-sm text-[var(--text-secondary)]">
                      No active global roles are available.
                    </p>
                  ) : null}
                  <EdgePermissionGate permission="authorization:roles:update">
                    <Button
                      size="sm"
                      disabled={
                        updateGroup.isPending ||
                        JSON.stringify(selectedRoleIds) ===
                          JSON.stringify(selectedGroup.roleIds)
                      }
                      onClick={() =>
                        updateGroup.mutate({
                          groupId: selectedGroup.id,
                          roleIds: selectedRoleIds,
                        })
                      }
                    >
                      Save roles
                    </Button>
                  </EdgePermissionGate>
                </fieldset>

                <div className="space-y-2">
                  <h3 className="type-sm font-semibold">Current members</h3>
                  {selectedGroup.memberIds.length === 0 ? (
                    <p className="type-sm text-[var(--text-secondary)]">
                      No administrators are assigned to this group.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[var(--border)]">
                      {selectedGroup.memberIds.map((id) => {
                        const administrator = administratorsById.get(id);
                        return (
                          <li
                            key={id}
                            className="flex flex-wrap items-center justify-between gap-2 py-2 type-sm"
                          >
                            <span>
                              {administrator?.displayName ||
                                administrator?.email ||
                                id}
                              <span className="ml-2 font-mono text-[var(--text-muted)]">
                                {administrator?.email ? ` · ${id}` : ""}
                              </span>
                            </span>
                            <EdgePermissionGate permission="authorization:roles:revoke">
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={revokeMember.isPending}
                                onClick={() => revokeMember.mutate(id)}
                              >
                                Remove
                              </Button>
                            </EdgePermissionGate>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  {canReadAdministrators && administratorsQuery.isError ? (
                    <EdgeErrorState
                      description={errorMessage(administratorsQuery.error)}
                      onRetry={() => void administratorsQuery.refetch()}
                    />
                  ) : null}
                  <EdgePermissionGate permission="authorization:roles:assign">
                    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                      <label className="space-y-1">
                        <span className="type-xs text-[var(--text-muted)]">
                          Administrator
                        </span>
                        <select
                          className={fieldControlClass}
                          value={administratorId}
                          onChange={(event) =>
                            setAdministratorId(event.target.value)
                          }
                          disabled={
                            !canReadAdministrators ||
                            administratorsQuery.isPending
                          }
                        >
                          <option value="">
                            {!canReadAdministrators
                              ? "Requires administrator read access"
                              : "Select active administrator"}
                          </option>
                          {(administratorsQuery.data ?? [])
                            .filter(
                              (administrator) =>
                                !selectedGroup.memberIds.includes(
                                  administrator.id,
                                ),
                            )
                            .map((administrator) => (
                              <option
                                key={administrator.id}
                                value={administrator.id}
                              >
                                {administrator.displayName ||
                                  administrator.email ||
                                  administrator.id}
                                {administrator.email
                                  ? ` — ${administrator.email}`
                                  : ""}
                              </option>
                            ))}
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="type-xs text-[var(--text-muted)]">
                          Membership expires (optional)
                        </span>
                        <input
                          type="datetime-local"
                          className={fieldControlClass}
                          value={expiresAt}
                          onChange={(event) => setExpiresAt(event.target.value)}
                        />
                      </label>
                      <Button
                        className="self-end"
                        disabled={
                          !administratorId ||
                          !selectedGroup.isActive ||
                          addMember.isPending
                        }
                        loading={addMember.isPending}
                        onClick={() => addMember.mutate()}
                      >
                        Add member
                      </Button>
                    </div>
                  </EdgePermissionGate>
                  {canReadAdministrators && administratorsQuery.isSuccess &&
                  administratorsQuery.data.length === 0 ? (
                    <p className="type-xs text-[var(--text-muted)]">
                      No active administrators are available to add.
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}
          </>
        ) : null}
      </section>
    </div>
  );
}
