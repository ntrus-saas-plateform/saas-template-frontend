"use client";

/**
 * Phased D-03 deep-link aliases:
 * `/edge/workspaces/[verticalId]/…` → activate workspace → redirect to flat `/edge/…`.
 * Does not invent new domain pages; reuses shipped App Router routes.
 */
import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { resolveWorkspacePrefixedTarget } from "@/lib/edge/workspace-route-policy";
import { useEdgePlatform } from "@/providers/edge-platform-provider";

export default function EdgeWorkspacePrefixedDeepLinkPage() {
  const params = useParams<{ verticalId: string; slug?: string[] }>();
  const router = useRouter();
  const {
    activeVerticalId,
    workspaces,
    switchWorkspace,
    isLoading,
    isContextSwitching,
  } = useEdgePlatform();
  const verticalId = params?.verticalId ?? "";
  const slug = params?.slug;
  const target = resolveWorkspacePrefixedTarget(verticalId, slug);
  const [error, setError] = useState<string | null>(null);
  const startedRef = useRef(false);

  const known =
    !verticalId ||
    workspaces.some((w) => w.vertical.id === verticalId) ||
    isLoading;

  useEffect(() => {
    if (!verticalId || isLoading || startedRef.current) return;
    if (!workspaces.some((w) => w.vertical.id === verticalId)) return;

    if (activeVerticalId === verticalId) {
      startedRef.current = true;
      router.replace(target);
      return;
    }

    startedRef.current = true;
    void switchWorkspace(verticalId)
      .then(() => {
        router.replace(target);
      })
      .catch((err: unknown) => {
        startedRef.current = false;
        setError(
          err instanceof Error ? err.message : "Could not activate workspace",
        );
      });
  }, [
    activeVerticalId,
    isLoading,
    router,
    switchWorkspace,
    target,
    verticalId,
    workspaces,
  ]);

  if (!verticalId) {
    return (
      <EdgeEmptyState
        title="Missing workspace id"
        description="Prefixed deep links require /edge/workspaces/{verticalId}/…"
      />
    );
  }

  if (!isLoading && !known) {
    return (
      <EdgeEmptyState
        title="Workspace not available"
        description="This vertical is not in your membership list, or it is not operational."
        actionLabel="Open portfolio"
        onAction={() => router.push("/edge")}
      />
    );
  }

  if (error) {
    return (
      <div className="space-y-[var(--space-4)]">
        <EdgeErrorState
          title="Could not open workspace link"
          description={error}
          onRetry={() => {
            setError(null);
            startedRef.current = false;
          }}
        />
        <Button type="button" variant="outline" onClick={() => router.push("/edge")}>
          Back to portfolio
        </Button>
      </div>
    );
  }

  return (
    <EdgeLoadingState
      label={
        isContextSwitching || activeVerticalId !== verticalId
          ? "Activating workspace…"
          : "Opening…"
      }
    />
  );
}
