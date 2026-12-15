"use client";

/**
 * Live runtime status lights (green blink = accessible, red blink = inaccessible):
 * - `BusinessBackendStatusChip` — global business backend reachability (top bar);
 * - `RuntimeStatusDot` — per-vertical BB runtime (workspace switcher, lists).
 *
 * Data comes from `GET /edge/platform/runtime-status`, polled every 10s.
 */
import { useQuery } from "@tanstack/react-query";
import { edgeApi } from "@/lib/api/edge";
import { hasAnyEdgePermission } from "@/lib/edge/permissions";
import { cn } from "@/lib/utils";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type {
  BusinessBackendRuntimeStatus,
  RuntimeStatusReport,
  VerticalRuntimeStatus,
} from "@/types/edge-runtime-status";

const REFRESH_MS = 10_000;

const RUNTIME_STATUS_PERMS = [
  "workspace:read",
  "platform:operations:overview:read",
  "platform:service_catalog:read",
] as const;

export function useRuntimeStatus(opts?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["edge", "runtime-status"],
    queryFn: () => edgeApi.getRuntimeStatus(),
    enabled: opts?.enabled !== false,
    // UX00-RUN-003 — pause polling while the document is hidden.
    refetchInterval: () =>
      typeof document !== "undefined" && document.hidden ? false : REFRESH_MS,
    refetchIntervalInBackground: false,
    staleTime: 5_000,
    retry: false,
  });
}

function useCanReadRuntimeStatus() {
  const { permissions } = useEdgePlatform();
  return hasAnyEdgePermission(permissions, [...RUNTIME_STATUS_PERMS]);
}

/** Tolerates both unwrapped and `{ data }` envelopes. */
export function unwrapRuntimeStatus(raw: unknown): RuntimeStatusReport | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as RuntimeStatusReport & { data?: RuntimeStatusReport };
  if (r.businessBackend && Array.isArray(r.verticals)) return r;
  if (r.data && r.data.businessBackend && Array.isArray(r.data.verticals)) {
    return r.data;
  }
  return null;
}

type ResolvedStatus = {
  reachable: boolean;
  /** True while loading or when the report could not be fetched (gray dot). */
  unknown: boolean;
  /** Human tooltip (details, latency, last check). */
  title: string;
  /** Short text label. */
  text: string;
};

function resolveStatus(
  report: RuntimeStatusReport | null,
  opts: { verticalId?: string | null; error?: boolean; loading?: boolean },
): ResolvedStatus {
  const { verticalId, error, loading } = opts;
  if (error || !report) {
    return error
      ? {
          reachable: false,
          unknown: true,
          title: "Statut indisponible — le control plane n'a pas répondu",
          text: "N/A",
        }
      : {
          reachable: false,
          unknown: true,
          title: loading
            ? "Vérification du runtime…"
            : "Aucune donnée de statut",
          text: "…",
        };
  }

  if (verticalId) {
    const v: VerticalRuntimeStatus | undefined = report.verticals.find(
      (item) => item.id === verticalId,
    );
    if (!v) {
      return {
        reachable: false,
        unknown: true,
        title: "Verticale absente du rapport de statut",
        text: "?",
      };
    }
    const title = [
      `${v.displayName} · ${v.reachable ? "accessible" : "inaccessible"}`,
      v.state,
      v.detail,
      v.latencyMs != null ? `${v.latencyMs} ms` : null,
      `vérifié ${v.checkedAt}`,
    ]
      .filter(Boolean)
      .join(" — ");
    return {
      reachable: v.reachable,
      unknown: false,
      title,
      text: v.reachable ? "UP" : v.state,
    };
  }

  const bb: BusinessBackendRuntimeStatus = report.businessBackend;
  // UX00-RUN-001 — never surface internal BB control URLs in tooltips / SR text.
  const title = [
    `Backend métier · ${bb.status}`,
    bb.configured === false ? "non configuré" : null,
    bb.detail,
    bb.latencyMs != null ? `${bb.latencyMs} ms` : null,
    `vérifié ${bb.checkedAt}`,
  ]
    .filter(Boolean)
    .join(" — ");
  return {
    reachable: bb.status === "UP",
    unknown: false,
    title,
    text: bb.status,
  };
}

function toneClass(s: ResolvedStatus): string {
  if (s.unknown) return "bg-[var(--text-muted)]";
  return s.reachable ? "bg-[var(--success)]" : "bg-[var(--danger)]";
}

function toneTextClass(s: ResolvedStatus): string {
  if (s.unknown) return "text-[var(--text-muted)]";
  return s.reachable ? "text-[var(--success)]" : "text-[var(--danger)]";
}

/**
 * Blinking status dot — green when accessible, red when inaccessible,
 * muted while checking / unavailable. Tooltip carries the full detail.
 */
export function RuntimeStatusDot({
  verticalId,
  showLabel = false,
  label,
  className,
  testId,
}: {
  verticalId?: string | null;
  showLabel?: boolean;
  label?: string;
  className?: string;
  testId?: string;
}) {
  const canRead = useCanReadRuntimeStatus();
  const query = useRuntimeStatus({ enabled: canRead });
  const report = unwrapRuntimeStatus(query.data);
  const s = resolveStatus(report, {
    verticalId,
    error: query.isError,
    loading: query.isLoading,
  });

  if (!canRead) return null;

  return (
    <span
      title={`Exécution · ${s.title}`}
      data-testid={testId}
      className={cn("inline-flex items-center gap-1.5", className)}
    >
      <span
        aria-hidden
        className={cn(
          "size-2 shrink-0 rounded-full",
          toneClass(s),
          !s.unknown && "alert-dot",
        )}
      />
      {showLabel ? (
        <span className={cn("type-xs font-medium", toneTextClass(s))}>
          {label ?? s.text}
        </span>
      ) : null}
      <span className="sr-only">Statut d’exécution : {s.title}</span>
    </span>
  );
}

/**
 * Compact top-bar chip: blinking dot + `BB UP` / `BB DOWN` label.
 * Renders gray `…` while checking or when the report cannot be fetched.
 */
export function BusinessBackendStatusChip({ className }: { className?: string }) {
  const canRead = useCanReadRuntimeStatus();
  const query = useRuntimeStatus({ enabled: canRead });
  const report = unwrapRuntimeStatus(query.data);
  const s = resolveStatus(report, {
    error: query.isError,
    loading: query.isLoading,
  });

  if (!canRead) return null;

  return (
    <span
      title={s.title}
      aria-label={`Statut du backend métier : ${s.text}`}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-2 type-xs font-semibold uppercase tracking-[0.08em]",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "size-1.5 shrink-0 rounded-full",
          toneClass(s),
          !s.unknown && "alert-dot",
        )}
      />
      <span className={toneTextClass(s)}>BB {s.text}</span>
    </span>
  );
}
