"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeForbiddenState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { Button } from "@/components/ui/button";
import { DateField } from "@/components/ui/date-field";
import { fieldControlClass } from "@/components/ui/field-control";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";

type JsonRecord = Record<string, unknown>;

type ReviewedAssignment = {
  assignmentId: string;
  roleCode: string;
  roleName: string;
  verticalId: string | null;
};

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonRecord)
    : {};
}

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function assignments(value: unknown): ReviewedAssignment[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    const row = asRecord(entry);
    if (typeof row.assignmentId !== "string") return [];
    return [
      {
        assignmentId: row.assignmentId,
        roleCode: text(row.roleCode, "Unknown role"),
        roleName: text(row.roleName, text(row.roleCode, "Unknown role")),
        verticalId: typeof row.verticalId === "string" ? row.verticalId : null,
      },
    ];
  });
}

function errorMessage(error: unknown): string {
  if (error instanceof EdgeApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Request failed";
}

export function AccessReviewConsole() {
  const { permissions } = useEdgePlatform();
  const permissionKnown = permissions.length > 0;
  const canRead =
    !permissionKnown ||
    hasEdgePermission(permissions, "iam:access-reviews:read");
  const canCreate =
    !permissionKnown ||
    hasEdgePermission(permissions, "iam:access-reviews:create");
  const canManage =
    !permissionKnown ||
    hasEdgePermission(permissions, "iam:access-reviews:manage");
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [department, setDepartment] = useState("");
  const [reviewerId, setReviewerId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [retainedByItem, setRetainedByItem] = useState<
    Record<string, string[]>
  >({});

  const campaignsQuery = useQuery({
    queryKey: ["edge", "iam", "reviews"],
    enabled: canRead,
    queryFn: async () => {
      const { data } = await edgeApi.listIamAccessReviews();
      return Array.isArray(data) ? data : [];
    },
  });
  const campaigns = useMemo(
    () => campaignsQuery.data ?? [],
    [campaignsQuery.data],
  );
  const selectedCampaignId =
    selectedId ??
    (typeof asRecord(campaigns[0]).id === "string"
      ? String(asRecord(campaigns[0]).id)
      : null);
  const itemsQuery = useQuery({
    queryKey: ["edge", "iam", "review-items", selectedCampaignId],
    enabled: canRead && Boolean(selectedCampaignId),
    queryFn: async () => {
      const { data } = await edgeApi.listIamAccessReviewItems(
        selectedCampaignId!,
      );
      return Array.isArray(data) ? data : [];
    },
  });

  const refreshReview = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["edge", "iam", "reviews"] }),
      queryClient.invalidateQueries({
        queryKey: ["edge", "iam", "review-items", selectedCampaignId],
      }),
    ]);
  };
  const createMutation = useMutation({
    mutationFn: async () => {
      if (!name.trim()) throw new Error("Campaign name is required.");
      const dueAt = dueDate
        ? new Date(`${dueDate}T23:59:59`).toISOString()
        : undefined;
      const { data } = await edgeApi.createIamAccessReview({
        name: name.trim(),
        scope: department.trim() ? { department: department.trim() } : {},
        reviewerId: reviewerId.trim() || undefined,
        dueAt,
      });
      return asRecord(data);
    },
    onSuccess: async (created) => {
      setName("");
      setDepartment("");
      setReviewerId("");
      setDueDate("");
      if (typeof created.id === "string") setSelectedId(created.id);
      await refreshReview();
    },
  });
  const decisionMutation = useMutation({
    mutationFn: async (input: {
      itemId: string;
      decision: "KEEP" | "REDUCE" | "REMOVE";
      retainedAssignmentIds?: string[];
    }) => {
      const reason = reasons[input.itemId]?.trim();
      if (
        input.decision !== "KEEP" &&
        (!reason || reason.length < 8)
      )
        throw new Error("Enter a reason of at least 8 characters.");
      await edgeApi.decideIamAccessReviewItem(
        input.itemId,
        input.decision,
        reason,
        input.retainedAssignmentIds,
      );
    },
    onSuccess: refreshReview,
  });
  const completeMutation = useMutation({
    mutationFn: (campaignId: string) =>
      edgeApi.completeIamAccessReview(campaignId),
    onSuccess: refreshReview,
  });

  const selectedCampaign = useMemo(
    () =>
      campaigns.find(
        (campaign) => asRecord(campaign).id === selectedCampaignId,
      ),
    [campaigns, selectedCampaignId],
  );
  const selectedCampaignData = asRecord(selectedCampaign);
  const pendingCount =
    typeof selectedCampaignData.pending_count === "number"
      ? selectedCampaignData.pending_count
      : 0;

  if (!canRead) {
    return (
      <EdgeForbiddenState description="Requires iam:access-reviews:read." />
    );
  }

  return (
    <section className="space-y-[var(--space-4)]">
      {canCreate ? (
        <form
          className="grid gap-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)] sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            createMutation.mutate();
          }}
        >
          <div className="sm:col-span-2">
            <h2 className="type-md font-semibold">Launch an access review</h2>
            <p className="mt-1 type-sm text-[var(--text-secondary)]">
              The campaign snapshots active Edge role assignments when it is
              created. Decisions apply to those exact assignments.
            </p>
          </div>
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">
              Campaign name
            </span>
            <input
              className={fieldControlClass}
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={255}
              required
            />
          </label>
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">
              Department scope (optional)
            </span>
            <input
              className={fieldControlClass}
              value={department}
              onChange={(event) => setDepartment(event.target.value)}
              maxLength={120}
            />
          </label>
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">
              Reviewer administrator ID (optional)
            </span>
            <input
              className={fieldControlClass}
              value={reviewerId}
              onChange={(event) => setReviewerId(event.target.value)}
              placeholder="Leave empty for any authorized reviewer"
            />
          </label>
          <label className="space-y-1">
            <span className="type-xs text-[var(--text-muted)]">
              Certification due date (optional)
            </span>
            <DateField
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
              min={new Date().toISOString().slice(0, 10)}
              aria-label="Certification due date"
            />
          </label>
          {createMutation.isError ? (
            <p className="type-sm text-[var(--danger)] sm:col-span-2">
              {errorMessage(createMutation.error)}
            </p>
          ) : null}
          <div className="sm:col-span-2">
            <Button
              type="submit"
              disabled={!name.trim() || createMutation.isPending}
            >
              {createMutation.isPending ? "Creating…" : "Create campaign"}
            </Button>
          </div>
        </form>
      ) : null}

      <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="type-md font-semibold">Access review campaigns</h2>
            <p className="type-sm text-[var(--text-secondary)]">
              Review and certify the assignments included in each campaign.
            </p>
          </div>
          {selectedCampaignId &&
          selectedCampaignData.status === "ACTIVE" &&
          pendingCount === 0 &&
          canManage ? (
            <EdgePermissionGate permission="iam:access-reviews:manage">
              <Button
                variant="outline"
                disabled={completeMutation.isPending}
                onClick={() =>
                  completeMutation.mutate(selectedCampaignId)
                }
              >
                Complete campaign
              </Button>
            </EdgePermissionGate>
          ) : null}
        </div>
        {campaignsQuery.isPending ? <EdgeLoadingState /> : null}
        {campaignsQuery.isError ? (
          <EdgeErrorState
            description={errorMessage(campaignsQuery.error)}
            onRetry={() => void campaignsQuery.refetch()}
          />
        ) : null}
        {campaignsQuery.isSuccess && campaigns.length === 0 ? (
          <EdgeEmptyState
            title="No access review campaigns"
            description="Launch a campaign to certify current administrator role assignments."
          />
        ) : null}
        {campaigns.length ? (
          <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-sm)] border border-[var(--border)]">
            {campaigns.map((campaign, index) => {
              const row = asRecord(campaign);
              const id =
                typeof row.id === "string" ? row.id : `campaign-${index}`;
              return (
                <li key={id}>
                  <button
                    type="button"
                    aria-current={id === selectedCampaignId ? "true" : undefined}
                    className="flex w-full flex-wrap items-center justify-between gap-2 px-3 py-2 text-left type-sm hover:bg-[var(--bg-subtle)]"
                    onClick={() => setSelectedId(id)}
                  >
                    <span className="font-medium">
                      {text(row.name, id)}
                    </span>
                    <span className="text-[var(--text-secondary)]">
                      {text(row.status, "UNKNOWN")} ·{" "}
                      {Number(row.item_count ?? 0)} accounts ·{" "}
                      {Number(row.pending_count ?? 0)} pending
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}
        {completeMutation.isError ? (
          <p className="type-sm text-[var(--danger)]">
            {errorMessage(completeMutation.error)}
          </p>
        ) : null}
      </section>

      {selectedCampaignId ? (
        <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
          <div>
            <h2 className="type-md font-semibold">
              Assignments under review
            </h2>
            <p className="type-sm text-[var(--text-secondary)]">
              REMOVE revokes the captured assignments; REDUCE keeps only the
              assignments checked below. Decisions require a justification.
            </p>
          </div>
          {itemsQuery.isPending ? <EdgeLoadingState /> : null}
          {itemsQuery.isError ? (
            <EdgeErrorState
              description={errorMessage(itemsQuery.error)}
              onRetry={() => void itemsQuery.refetch()}
            />
          ) : null}
          {itemsQuery.isSuccess && itemsQuery.data.length === 0 ? (
            <EdgeEmptyState
              title="No review items"
              description="This campaign contains no captured assignments."
            />
          ) : null}
          {itemsQuery.data?.map((value, index) => {
            const row = asRecord(value);
            const itemId =
              typeof row.id === "string" ? row.id : `item-${index}`;
            const currentAssignments = assignments(row.assignments);
            const selectedAssignments =
              retainedByItem[itemId] ??
              currentAssignments.map((assignment) => assignment.assignmentId);
            const decided = row.decision !== "PENDING";
            return (
              <article
                key={itemId}
                className="space-y-[var(--space-3)] rounded-[var(--radius-sm)] border border-[var(--border)] p-[var(--space-4)]"
              >
                <div className="flex flex-wrap justify-between gap-2">
                  <div>
                    <p className="font-medium">
                      {text(row.display_name, "Administrator")}
                    </p>
                    <p className="type-xs text-[var(--text-muted)]">
                      {text(row.email, text(row.administrator_id, itemId))}
                    </p>
                  </div>
                  <span className="type-xs text-[var(--text-secondary)]">
                    {text(row.decision, "PENDING")}
                  </span>
                </div>
                <ul className="space-y-1">
                  {currentAssignments.map((assignment) => (
                    <li
                      key={assignment.assignmentId}
                      className="flex items-center gap-2 type-sm"
                    >
                      {!decided ? (
                        <input
                          type="checkbox"
                          aria-label={`Keep ${assignment.roleName}`}
                          checked={selectedAssignments.includes(
                            assignment.assignmentId,
                          )}
                          onChange={(event) => {
                            setRetainedByItem((current) => {
                              const selected =
                                current[itemId] ??
                                currentAssignments.map(
                                  (item) => item.assignmentId,
                                );
                              return {
                                ...current,
                                [itemId]: event.target.checked
                                  ? [...selected, assignment.assignmentId]
                                  : selected.filter(
                                      (id) =>
                                        id !== assignment.assignmentId,
                                    ),
                              };
                            });
                          }}
                        />
                      ) : null}
                      <span>
                        {assignment.roleName}{" "}
                        <span className="font-mono text-[var(--text-muted)]">
                          {assignment.roleCode}
                        </span>
                        {assignment.verticalId
                          ? ` · vertical ${assignment.verticalId}`
                          : " · global"}
                      </span>
                    </li>
                  ))}
                </ul>
                {!decided && canManage ? (
                  <>
                    <textarea
                      className={fieldControlClass}
                      rows={2}
                      placeholder="Justification for reducing or removing access"
                      value={reasons[itemId] ?? ""}
                      onChange={(event) =>
                        setReasons((current) => ({
                          ...current,
                          [itemId]: event.target.value,
                        }))
                      }
                    />
                    {decisionMutation.isError ? (
                      <p className="type-sm text-[var(--danger)]">
                        {errorMessage(decisionMutation.error)}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap gap-2">
                      <EdgePermissionGate permission="iam:access-reviews:manage">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={decisionMutation.isPending}
                          onClick={() =>
                            decisionMutation.mutate({
                              itemId,
                              decision: "KEEP",
                            })
                          }
                        >
                          Keep access
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={
                            decisionMutation.isPending ||
                            selectedAssignments.length === 0 ||
                            selectedAssignments.length >=
                              currentAssignments.length ||
                            (reasons[itemId]?.trim().length ?? 0) < 8
                          }
                          onClick={() =>
                            decisionMutation.mutate({
                              itemId,
                              decision: "REDUCE",
                              retainedAssignmentIds: selectedAssignments,
                            })
                          }
                        >
                          Reduce
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={
                            decisionMutation.isPending ||
                            (reasons[itemId]?.trim().length ?? 0) < 8
                          }
                          onClick={() =>
                            decisionMutation.mutate({
                              itemId,
                              decision: "REMOVE",
                            })
                          }
                        >
                          Remove access
                        </Button>
                      </EdgePermissionGate>
                    </div>
                  </>
                ) : null}
              </article>
            );
          })}
        </section>
      ) : null}
    </section>
  );
}
