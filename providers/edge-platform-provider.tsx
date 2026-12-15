"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  clearBootstrapCache,
  readBootstrapCache,
  writeBootstrapCache,
} from "@/lib/edge/bootstrap-cache";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import { resolveConfirmedVerticalId } from "@/lib/edge/resolve-active-vertical";
import {
  isVerticalProductsPath,
  isWorkspaceCompatiblePath,
  parseWorkspacePrefixedPath,
  resolveWorkspacePrefixedTarget,
  workspaceSwitchLandingPath,
} from "@/lib/edge/workspace-route-policy";
import { useEdgeSession } from "@/providers/edge-session-provider";
import type {
  EdgeActiveWorkspace,
  EdgeAdministrator,
  EdgeWorkspaceOption,
} from "@/types/edge";

/** Lifecycle: idle → validating → switching → synchronizing → idle | error */
export type EdgeContextSwitchStatus =
  | "idle"
  | "validating"
  | "switching"
  | "synchronizing"
  | "error"
  /** @deprecated Prefer validating|switching|synchronizing — kept for test mocks */
  | "pending";

type EdgePlatformState = {
  me: EdgeAdministrator | null;
  permissions: string[];
  workspaces: EdgeWorkspaceOption[];
  activeWorkspace: EdgeActiveWorkspace | null;
  activeVerticalId: string | null;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  /** Dual chrome mode: workspace when a vertical session is confirmed. */
  chromeMode: "global" | "workspace";
  contextSwitchStatus: EdgeContextSwitchStatus;
  contextSwitchError: string | null;
  isContextSwitching: boolean;
  refetch: () => Promise<void>;
  switchWorkspace: (verticalId: string) => Promise<void>;
  /** Revoke active workspace session and return to Global Console. */
  exitWorkspace: () => Promise<void>;
  clearContextSwitchError: () => void;
};

function isSwitchBusy(status: EdgeContextSwitchStatus): boolean {
  return (
    status === "pending" ||
    status === "validating" ||
    status === "switching" ||
    status === "synchronizing"
  );
}

const EdgePlatformContext = createContext<EdgePlatformState | null>(null);

const WORKSPACE_SCOPED_QUERY_PREFIXES: ReadonlyArray<readonly unknown[]> = [
  ["edge"],
  ["tm"],
  /** Platform Operations module keys — must clear on switch (UX-04 P0). */
  ["p9"],
];

async function clearWorkspaceScopedCaches(
  queryClient: ReturnType<typeof useQueryClient>,
) {
  await Promise.all(
    WORKSPACE_SCOPED_QUERY_PREFIXES.map((queryKey) =>
      queryClient.removeQueries({ queryKey: [...queryKey] }),
    ),
  );
}

export function EdgePlatformProvider({ children }: { children: ReactNode }) {
  const session = useEdgeSession();
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname() ?? "/edge";
  const authenticated = session.status === "authenticated";
  const [contextSwitchStatus, setContextSwitchStatus] =
    useState<EdgeContextSwitchStatus>("idle");
  const [contextSwitchError, setContextSwitchError] = useState<string | null>(
    null,
  );

  const bootQuery = useQuery({
    queryKey: ["edge", "bootstrap"],
    enabled: authenticated,
    queryFn: async () => {
      try {
        const { data } = await edgeApi.bootstrap();
        writeBootstrapCache(data);
        return data;
      } catch (error) {
        clearBootstrapCache();
        throw error;
      }
    },
    // Draw the console from this tab's last copy while a fresh one loads (it is always refetched).
    initialData: () => readBootstrapCache()?.data,
    initialDataUpdatedAt: () => readBootstrapCache()?.savedAt,
    staleTime: 30_000,
  });

  const clearContextSwitchError = useCallback(() => {
    setContextSwitchError(null);
    if (contextSwitchStatus === "error") setContextSwitchStatus("idle");
  }, [contextSwitchStatus]);

  const switchWorkspace = useCallback(
    async (verticalId: string) => {
      if (isSwitchBusy(contextSwitchStatus)) return;
      setContextSwitchStatus("validating");
      setContextSwitchError(null);
      let failedLocally = false;
      try {
        const available = bootQuery.data?.workspaces ?? [];
        const target = available.find((ws) => ws.vertical.id === verticalId);
        if (!target) {
          failedLocally = true;
          const message =
            "Workspace is not available or inaccessible for this administrator";
          setContextSwitchError(message);
          setContextSwitchStatus("error");
          throw new Error(message);
        }
        const lifecycle = (target.vertical.status ?? "").toUpperCase();
        if (
          lifecycle === "DEACTIVATED" ||
          lifecycle === "RETIRED" ||
          lifecycle === "ARCHIVED"
        ) {
          failedLocally = true;
          const message = `Workspace is ${lifecycle.toLowerCase()} and cannot be activated`;
          setContextSwitchError(message);
          setContextSwitchStatus("error");
          throw new Error(message);
        }

        setContextSwitchStatus("switching");
        await edgeApi.switchWorkspace(verticalId);

        setContextSwitchStatus("synchronizing");
        // Drop prior vertical caches (edge + tm) before re-bootstrap. UX00-CTX-002
        await clearWorkspaceScopedCaches(queryClient);
        await session.refresh();
        await queryClient.invalidateQueries({ queryKey: ["edge", "bootstrap"] });
        await queryClient.refetchQueries({ queryKey: ["edge", "bootstrap"] });

        if (isVerticalProductsPath(pathname)) {
          router.replace(`/edge/verticals/${verticalId}/products`);
        } else {
          const prefixed = parseWorkspacePrefixedPath(pathname);
          if (prefixed) {
            const slug =
              prefixed.restPath === "/edge/workspace"
                ? undefined
                : prefixed.restPath
                    .replace(/^\/edge\/?/, "")
                    .split("/")
                    .filter(Boolean);
            router.replace(resolveWorkspacePrefixedTarget(verticalId, slug));
          } else if (!isWorkspaceCompatiblePath(pathname)) {
            router.replace(workspaceSwitchLandingPath());
          }
        }

        setContextSwitchStatus("idle");
      } catch (err) {
        if (!failedLocally) {
          const message =
            err instanceof EdgeApiError
              ? err.message
              : err instanceof Error
                ? err.message
                : "Workspace switch failed";
          setContextSwitchError(message);
          setContextSwitchStatus("error");
          // Reconcile confirmed context from server — do not claim the new workspace.
          await queryClient.invalidateQueries({
            queryKey: ["edge", "bootstrap"],
          });
        }
        throw err;
      }
    },
    [
      bootQuery.data?.workspaces,
      contextSwitchStatus,
      pathname,
      queryClient,
      router,
      session,
    ],
  );

  const exitWorkspace = useCallback(async () => {
    if (isSwitchBusy(contextSwitchStatus)) return;
    setContextSwitchStatus("switching");
    setContextSwitchError(null);
    try {
      await edgeApi.revokeWorkspaceSession();
      setContextSwitchStatus("synchronizing");
      await clearWorkspaceScopedCaches(queryClient);
      await session.refresh();
      await queryClient.invalidateQueries({ queryKey: ["edge", "bootstrap"] });
      await queryClient.refetchQueries({ queryKey: ["edge", "bootstrap"] });
      if (
        pathname.startsWith("/edge/workspaces/") ||
        pathname === "/edge/workspace" ||
        pathname.startsWith("/edge/workspace/") ||
        !isWorkspaceCompatiblePath(pathname)
      ) {
        router.replace("/edge");
      }
      setContextSwitchStatus("idle");
    } catch (err) {
      const message =
        err instanceof EdgeApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Could not exit workspace";
      setContextSwitchError(message);
      setContextSwitchStatus("error");
      await queryClient.invalidateQueries({ queryKey: ["edge", "bootstrap"] });
      throw err;
    }
  }, [contextSwitchStatus, pathname, queryClient, router, session]);

  const refetch = useCallback(async () => {
    await bootQuery.refetch();
  }, [bootQuery]);

  const value: EdgePlatformState = useMemo(() => {
    const bootError: Error | null = bootQuery.isError
      ? bootQuery.error instanceof Error
        ? bootQuery.error
        : new Error("Edge bootstrap failed")
      : null;

    const activeVerticalId = resolveConfirmedVerticalId({
      activeVerticalId: bootQuery.data?.activeVerticalId,
      activeWorkspace: bootQuery.data?.activeWorkspace ?? null,
    });

    return {
      me: bootQuery.data?.me ?? null,
      permissions: bootQuery.data?.permissions ?? [],
      workspaces: bootQuery.data?.workspaces ?? [],
      activeWorkspace: bootQuery.data?.activeWorkspace ?? null,
      activeVerticalId,
      chromeMode: activeVerticalId ? "workspace" : "global",
      isLoading: authenticated && bootQuery.isLoading,
      isError: bootQuery.isError,
      error: bootError,
      contextSwitchStatus,
      contextSwitchError,
      isContextSwitching: isSwitchBusy(contextSwitchStatus),
      refetch,
      switchWorkspace,
      exitWorkspace,
      clearContextSwitchError,
    };
  }, [
    authenticated,
    bootQuery,
    clearContextSwitchError,
    contextSwitchError,
    contextSwitchStatus,
    exitWorkspace,
    refetch,
    switchWorkspace,
  ]);

  return (
    <EdgePlatformContext.Provider value={value}>
      {children}
    </EdgePlatformContext.Provider>
  );
}

export function useEdgePlatform(): EdgePlatformState {
  const ctx = useContext(EdgePlatformContext);
  if (!ctx) {
    throw new Error("useEdgePlatform must be used within EdgePlatformProvider");
  }
  return ctx;
}
