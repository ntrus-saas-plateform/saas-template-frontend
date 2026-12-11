"use client";

/**
 * Commercial market registry — geographic / commercial markets (not taxonomy segments).
 * Backend authority: edge/commercial/markets + assessments + status transitions.
 */
import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { fieldControlClass } from "@/components/ui/field-control";
import { Select } from "@/components/ui/form";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import { allowedMarketStatusTargets } from "@/lib/edge/market-lifecycle";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type { EdgeCommercialMarket } from "@/types/edge";

function errMessage(err: unknown): string {
  if (err instanceof EdgeApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "Request failed";
}

export function EdgeCommercialMarketsPanel() {
  const qc = useQueryClient();
  const { permissions, activeVerticalId, workspaces } = useEdgePlatform();
  const permissionKnown = permissions.length > 0;
  const canRead =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:commercial:markets:read");
  const canManage =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:commercial:markets:manage");

  const [verticalFilter, setVerticalFilter] = useState(activeVerticalId ?? "");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [geo, setGeo] = useState("");
  const [verticalId, setVerticalId] = useState(activeVerticalId ?? "");
  const [formError, setFormError] = useState<string | null>(null);
  const [dimension, setDimension] = useState("regulatory");
  const [valueText, setValueText] = useState("");
  const [sourceRef, setSourceRef] = useState("");
  const [assessError, setAssessError] = useState<string | null>(null);
  const [transitionTarget, setTransitionTarget] = useState("");

  useEffect(() => {
    if (!verticalFilter && activeVerticalId) setVerticalFilter(activeVerticalId);
    if (!verticalId && activeVerticalId) setVerticalId(activeVerticalId);
  }, [activeVerticalId, verticalFilter, verticalId]);

  const verticalsQ = useQuery({
    queryKey: ["edge", "verticals", "markets-panel"],
    enabled: canRead,
    queryFn: async () => {
      const { data } = await edgeApi.listVerticals("page=1&limit=100");
      return data ?? [];
    },
  });

  const marketsQ = useQuery({
    queryKey: ["edge", "commercial-markets", verticalFilter || "all"],
    enabled: canRead,
    queryFn: async () => {
      const { data } = await edgeApi.listCommercialMarkets({
        limit: 100,
        verticalId: verticalFilter || undefined,
      });
      return data;
    },
  });

  const assessmentsQ = useQuery({
    queryKey: ["edge", "commercial-market-assessments", selectedId],
    enabled: canRead && Boolean(selectedId),
    queryFn: async () => {
      const res = await edgeApi.listCommercialMarketAssessments(selectedId!);
      const data = (res as { data?: unknown }).data ?? res;
      return Array.isArray(data) ? data : [];
    },
  });

  const productsQ = useQuery({
    queryKey: ["edge", "products", "by-vertical", verticalFilter],
    enabled: canRead && Boolean(verticalFilter),
    queryFn: async () => {
      const { data } = await edgeApi.listProducts({
        verticalId: verticalFilter,
        limit: 50,
      });
      return data ?? [];
    },
  });

  const createMut = useMutation({
    mutationFn: async () =>
      edgeApi.createCommercialMarket({
        code: code.trim(),
        name: name.trim(),
        verticalId,
        geographicScope: geo.trim() || null,
      }),
    onSuccess: async () => {
      setCreateOpen(false);
      setCode("");
      setName("");
      setGeo("");
      setFormError(null);
      await qc.invalidateQueries({ queryKey: ["edge", "commercial-markets"] });
    },
    onError: (e) => setFormError(errMessage(e)),
  });

  const transitionMut = useMutation({
    mutationFn: async (input: { id: string; toStatus: string }) =>
      edgeApi.transitionCommercialMarketStatus(input.id, input.toStatus),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["edge", "commercial-markets"] });
    },
  });

  const assessMut = useMutation({
    mutationFn: async () => {
      const known = Boolean(valueText.trim());
      if (known && !sourceRef.trim()) {
        throw new Error(
          "Known assessment values require sourceRef provenance (backend-enforced).",
        );
      }
      return edgeApi.createCommercialMarketAssessment(selectedId!, {
        dimension: dimension.trim(),
        valueText: valueText.trim() || null,
        unknown: !known,
        sourceRef: known ? sourceRef.trim() : null,
        confidence: known ? "SUBMITTED" : "UNKNOWN",
      });
    },
    onSuccess: async () => {
      setValueText("");
      setSourceRef("");
      setAssessError(null);
      await qc.invalidateQueries({
        queryKey: ["edge", "commercial-market-assessments", selectedId],
      });
    },
    onError: (e) => setAssessError(errMessage(e)),
  });

  const items: EdgeCommercialMarket[] = marketsQ.data?.items ?? [];
  const selected = useMemo(
    () => items.find((m) => m.id === selectedId) ?? null,
    [items, selectedId],
  );
  const targets = selected
    ? allowedMarketStatusTargets(selected.marketStatus)
    : [];

  useEffect(() => {
    setTransitionTarget(targets[0] ?? "");
  }, [selectedId, selected?.marketStatus]);

  if (!canRead) {
    return (
      <p className="type-sm text-[var(--text-muted)]">
        Requires platform:commercial:markets:read.
      </p>
    );
  }

  function onCreate(e: FormEvent) {
    e.preventDefault();
    if (!code.trim() || !name.trim() || !verticalId) {
      setFormError("Code, name and vertical are required.");
      return;
    }
    createMut.mutate();
  }

  return (
    <div className="space-y-[var(--space-4)]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="type-sm text-[var(--text-secondary)]">
            Geographic and commercial markets for vertical/product workspaces.
            Product targeting is via vertical association — not a global ready
            flag. Taxonomy segments live in adjacent tabs.
          </p>
          <label className="block space-y-1">
            <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Vertical filter
            </span>
            <Select
              value={verticalFilter}
              onChange={(e) => {
                setVerticalFilter(e.target.value);
                setSelectedId(null);
              }}
            >
              <option value="">All verticals</option>
              {(verticalsQ.data ?? workspaces.map((w) => w.vertical)).map(
                (v) =>
                  v ? (
                    <option key={v.id} value={v.id}>
                      {v.displayName ?? v.code ?? v.id}
                    </option>
                  ) : null,
              )}
            </Select>
          </label>
        </div>
        {canManage ? (
          <Button
            size="sm"
            onClick={() => {
              setFormError(null);
              setCreateOpen(true);
            }}
            data-testid="create-commercial-market-open"
          >
            Create market
          </Button>
        ) : null}
      </div>

      {marketsQ.isLoading ? <EdgeLoadingState label="Loading markets…" /> : null}
      {marketsQ.isError ? (
        <EdgeErrorState
          description={errMessage(marketsQ.error)}
          onRetry={() => void marketsQ.refetch()}
        />
      ) : null}

      {marketsQ.isSuccess && items.length === 0 ? (
        <EdgeEmptyState
          title="No commercial markets"
          description="Create a market for a vertical to begin geographic targeting and assessments."
        />
      ) : null}

      {items.length > 0 ? (
        <div className="grid gap-[var(--space-4)] lg:grid-cols-2">
          <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)]">
            {items.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  className={`flex w-full items-start justify-between gap-3 px-4 py-3 text-left hover:bg-[var(--surface-muted)] ${
                    selectedId === m.id ? "bg-[var(--surface-muted)]" : ""
                  }`}
                  onClick={() => setSelectedId(m.id)}
                >
                  <span>
                    <span className="block type-sm font-medium">{m.name}</span>
                    <span className="type-caption text-[var(--text-muted)]">
                      {m.code}
                      {m.geographicScope ? ` · ${m.geographicScope}` : ""}
                    </span>
                  </span>
                  <StatusBadge status={m.marketStatus} />
                </button>
              </li>
            ))}
          </ul>

          <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-4">
            {!selected ? (
              <p className="type-sm text-[var(--text-muted)]">
                Select a market to view assessments and lifecycle.
              </p>
            ) : (
              <>
                <div>
                  <h3 className="type-md font-semibold">{selected.name}</h3>
                  <p className="type-caption">
                    {selected.code} · research: {selected.researchStatus}
                  </p>
                  <p className="mt-1 type-sm text-[var(--text-secondary)]">
                    Linked products (same vertical):{" "}
                    {(productsQ.data ?? []).length === 0
                      ? "none listed"
                      : (productsQ.data ?? [])
                          .map((p) => p.name)
                          .slice(0, 5)
                          .join(", ")}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/edge/verticals/${selected.verticalId}`}>
                        Open vertical
                      </Link>
                    </Button>
                    <Button asChild variant="outline" size="sm">
                      <Link href="/edge/readiness">Vertical readiness</Link>
                    </Button>
                  </div>
                </div>

                {canManage && targets.length > 0 ? (
                  <div className="flex flex-wrap items-end gap-2">
                    <label className="space-y-1">
                      <span className="type-xs uppercase text-[var(--text-muted)]">
                        Transition to
                      </span>
                      <Select
                        value={transitionTarget}
                        onChange={(e) => setTransitionTarget(e.target.value)}
                      >
                        {targets.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </Select>
                    </label>
                    <Button
                      size="sm"
                      disabled={transitionMut.isPending || !transitionTarget}
                      onClick={() => {
                        transitionMut.mutate({
                          id: selected.id,
                          toStatus: transitionTarget,
                        });
                      }}
                    >
                      Apply
                    </Button>
                  </div>
                ) : null}
                {transitionMut.isError ? (
                  <p className="type-sm text-[var(--danger)]">
                    {errMessage(transitionMut.error)}
                  </p>
                ) : null}

                <div className="space-y-2">
                  <h4 className="type-sm font-semibold">Assessments</h4>
                  <p className="type-caption">
                    Dimension assessments are not automatic certification.
                    Unknown values remain explicit.
                  </p>
                  {assessmentsQ.isLoading ? (
                    <p className="type-sm text-[var(--text-muted)]">Loading…</p>
                  ) : (assessmentsQ.data ?? []).length === 0 ? (
                    <p className="type-sm text-[var(--text-muted)]">
                      No assessments yet.
                    </p>
                  ) : (
                    <ul className="space-y-1">
                      {(assessmentsQ.data as Array<Record<string, unknown>>).map(
                        (a) => (
                          <li
                            key={String(a.id)}
                            className="type-sm flex justify-between gap-2 border-b border-[var(--border-subtle)] py-1"
                          >
                            <span>{String(a.dimension)}</span>
                            <span className="text-[var(--text-muted)]">
                              {a.unknown
                                ? "UNKNOWN"
                                : String(a.valueText ?? a.valueNumeric ?? "—")}
                            </span>
                          </li>
                        ),
                      )}
                    </ul>
                  )}
                  {canManage ? (
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        className={fieldControlClass}
                        placeholder="Dimension (e.g. regulatory)"
                        value={dimension}
                        onChange={(e) => setDimension(e.target.value)}
                      />
                      <input
                        className={fieldControlClass}
                        placeholder="Value (empty = unknown)"
                        value={valueText}
                        onChange={(e) => setValueText(e.target.value)}
                      />
                      <input
                        className={fieldControlClass}
                        placeholder="sourceRef (required when value set)"
                        value={sourceRef}
                        onChange={(e) => setSourceRef(e.target.value)}
                      />
                      <Button
                        size="sm"
                        className="sm:col-span-2"
                        disabled={assessMut.isPending || !dimension.trim()}
                        onClick={() => assessMut.mutate()}
                      >
                        Add assessment
                      </Button>
                      {assessError ? (
                        <p className="type-sm text-[var(--danger)] sm:col-span-2">
                          {assessError}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </>
            )}
          </div>
        </div>
      ) : null}

      <EdgeFormModal
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Create commercial market"
        onSubmit={onCreate}
        submitting={createMut.isPending}
        submitLabel="Create"
        error={formError}
        testId="create-commercial-market-form"
      >
        <div className="grid gap-3">
          <label className="space-y-1">
            <span className="type-xs uppercase text-[var(--text-muted)]">
              Vertical
            </span>
            <Select
              value={verticalId}
              onChange={(e) => setVerticalId(e.target.value)}
              required
            >
              <option value="">Select…</option>
              {(verticalsQ.data ?? []).map((v) => (
                <option key={v.id} value={v.id}>
                  {v.displayName ?? v.code}
                </option>
              ))}
            </Select>
          </label>
          <label className="space-y-1">
            <span className="type-xs uppercase text-[var(--text-muted)]">
              Code
            </span>
            <input
              className={fieldControlClass}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
            />
          </label>
          <label className="space-y-1">
            <span className="type-xs uppercase text-[var(--text-muted)]">
              Name
            </span>
            <input
              className={fieldControlClass}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </label>
          <label className="space-y-1">
            <span className="type-xs uppercase text-[var(--text-muted)]">
              Geographic scope
            </span>
            <input
              className={fieldControlClass}
              value={geo}
              onChange={(e) => setGeo(e.target.value)}
              placeholder="e.g. EU, FR, MENA"
            />
          </label>
        </div>
      </EdgeFormModal>
    </div>
  );
}
