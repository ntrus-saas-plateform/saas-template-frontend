"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { LayoutGrid, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { findWorkspaceOption } from "@/lib/edge/resolve-active-vertical";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import { cn } from "@/lib/utils";

/**
 * Honest dual-mode framing for hybrid Platform/Workspace routes (UX00-IA-001 / D-08).
 */
export function EdgeContextModeBanner({
  className,
  domainLabel,
  forceMode,
}: {
  className?: string;
  /** Optional domain name, e.g. "Billing" */
  domainLabel?: string;
  /** Override for global-only domains (Security, Administrators). */
  forceMode?: "global" | "workspace";
}) {
  const {
    chromeMode,
    activeVerticalId,
    activeWorkspace,
    workspaces,
    exitWorkspace,
    isContextSwitching,
    permissions,
  } = useEdgePlatform();
  const [exitError, setExitError] = useState<string | null>(null);

  const vertical =
    activeWorkspace?.vertical ??
    findWorkspaceOption(workspaces ?? [], activeVerticalId)?.vertical ??
    null;
  const verticalName =
    vertical?.displayName ??
    vertical?.name ??
    vertical?.code ??
    activeVerticalId;
  const canExit =
    hasEdgePermission(permissions, "workspace:switch") ||
    hasEdgePermission(permissions, "security:sessions:revoke");
  const effectiveMode =
    forceMode ??
    (chromeMode === "workspace" && activeVerticalId ? "workspace" : "global");

  if (effectiveMode === "workspace" && activeVerticalId) {
    return (
      <div
        role="status"
        data-testid="edge-context-mode-banner"
        data-mode="workspace"
        className={cn(
          "flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--primary)]/25 bg-[var(--primary-soft)] px-[var(--space-3)] py-[var(--space-2)] sm:flex-row sm:items-center sm:justify-between",
          className,
        )}
      >
        <div className="flex min-w-0 items-start gap-2">
          <Building2
            className="mt-0.5 size-4 shrink-0 text-[var(--primary)]"
            aria-hidden
          />
          <div className="min-w-0">
            <p className="type-sm font-semibold text-[var(--text-primary)]">
              Workspace management
              {domainLabel ? ` · ${domainLabel}` : ""}
            </p>
            <p className="type-xs text-[var(--text-secondary)]">
              Scoped to{" "}
              <span className="font-medium text-[var(--text-primary)]">
                {verticalName}
              </span>
              . Data and mutations use the confirmed active vertical.
            </p>
            {exitError ? (
              <p className="mt-1 type-xs text-[var(--danger)]" role="alert">
                {exitError}
              </p>
            ) : null}
          </div>
        </div>
        {canExit ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="shrink-0"
            disabled={isContextSwitching}
            onClick={() => {
              setExitError(null);
              void exitWorkspace().catch((err: unknown) => {
                setExitError(
                  err instanceof Error ? err.message : "Could not exit workspace",
                );
              });
            }}
          >
            Exit to Global
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div
      role="status"
      data-testid="edge-context-mode-banner"
      data-mode="global"
      className={cn(
        "flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] px-[var(--space-3)] py-[var(--space-2)] sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <div className="flex min-w-0 items-start gap-2">
        <LayoutGrid
          className="mt-0.5 size-4 shrink-0 text-[var(--text-muted)]"
          aria-hidden
        />
        <div className="min-w-0">
          <p className="type-sm font-semibold text-[var(--text-primary)]">
            Platform supervision
            {domainLabel ? ` · ${domainLabel}` : ""}
          </p>
          <p className="type-xs text-[var(--text-secondary)]">
            No active workspace — cross-vertical view where permitted. Activate a
            vertical to manage a single product perimeter.
          </p>
        </div>
      </div>
      <Button asChild size="sm" variant="outline" className="shrink-0">
        <Link href="/edge/verticals">Choose vertical</Link>
      </Button>
    </div>
  );
}

/** Client wrapper for server page entry points. */
export function EdgeHybridPageFrame({
  children,
  domainLabel,
  className,
}: {
  children: ReactNode;
  domainLabel?: string;
  className?: string;
}) {
  return (
    <div className={cn("space-y-[var(--space-4)]", className)}>
      <EdgeContextModeBanner domainLabel={domainLabel} />
      {children}
    </div>
  );
}
