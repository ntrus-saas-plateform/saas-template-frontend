"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Check,
  ChevronDown,
  LayoutGrid,
  Plus,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { findWorkspaceOption } from "@/lib/edge/resolve-active-vertical";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import { useToast } from "@/components/feedback/toast";
import { RuntimeStatusDot } from "@/components/edge/status/runtime-status";
import { StatusBadge } from "@/components/ui/status-badge";
import type { EdgeVertical } from "@/types/edge";

function verticalLabel(vertical?: EdgeVertical | null) {
  if (!vertical) return "Sélectionner une verticale";
  return (
    vertical.displayName ??
    vertical.name ??
    vertical.code ??
    vertical.slug ??
    vertical.id
  );
}

function statusTone(status?: string | null) {
  const s = (status ?? "").toUpperCase();
  if (s === "ACTIVE") return "bg-[var(--success)]";
  if (s === "SUSPENDED" || s === "DEACTIVATION_PENDING")
    return "bg-[var(--warning)]";
  if (s === "DEACTIVATED" || s === "RETIRED" || s === "ARCHIVED")
    return "bg-[var(--danger)]";
  if (s === "DRAFT" || s === "CONFIGURING" || s === "READY_FOR_ACTIVATION")
    return "bg-[var(--info)]";
  return "bg-[var(--text-muted)]";
}

/** Edge vertical / workspace switcher — never invents an active context. */
export function WorkspaceSwitcher({
  className,
  align = "start",
}: {
  className?: string;
  align?: "start" | "center" | "end";
}) {
  const {
    workspaces,
    activeVerticalId,
    chromeMode,
    switchWorkspace,
    exitWorkspace,
    isLoading,
    isContextSwitching,
    contextSwitchStatus,
    contextSwitchError,
    clearContextSwitchError,
    permissions,
  } = useEdgePlatform();
  const toast = useToast();
  const [filter, setFilter] = useState("");

  const active = findWorkspaceOption(workspaces, activeVerticalId);
  const busy = isContextSwitching;
  const phaseLabel =
    contextSwitchStatus === "validating"
      ? "Validation…"
      : contextSwitchStatus === "switching" || contextSwitchStatus === "pending"
        ? "Changement…"
        : contextSwitchStatus === "synchronizing"
          ? "Synchronisation…"
          : null;
  const canCreateVertical = hasEdgePermission(
    permissions,
    "platform:verticals:create",
  );
  const canExit =
    hasEdgePermission(permissions, "workspace:switch") ||
    hasEdgePermission(permissions, "security:sessions:revoke");

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return workspaces;
    return workspaces.filter((ws) => {
      const hay = [
        ws.vertical.displayName,
        ws.vertical.name,
        ws.vertical.code,
        ws.vertical.slug,
        ws.vertical.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [workspaces, filter]);

  if (!workspaces.length) {
    return (
      <Button
        asChild
        variant="outline"
        size="sm"
        className={cn(
          "h-8 max-w-full min-w-[8rem] gap-1.5 border-[var(--border)] bg-[var(--bg-surface)] px-2 font-medium shadow-none",
          className,
        )}
      >
        <Link href="/edge/verticals">
          <Building2 className="size-3.5 shrink-0 text-[var(--text-muted)]" />
          <span className="truncate">
            {isLoading ? "Chargement…" : "Aucun espace"}
          </span>
        </Link>
      </Button>
    );
  }

  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (!open) setFilter("");
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={busy}
          aria-label={
            chromeMode === "workspace"
              ? "Espace de travail de la verticale active"
              : "Sélectionner un espace de verticale"
          }
          aria-busy={busy || undefined}
          className={cn(
            "h-8 max-w-full min-w-[8rem] gap-1.5 border-[var(--border)] bg-[var(--bg-surface)] px-2 font-medium shadow-none sm:max-w-[16rem]",
            className,
          )}
        >
          {active ? (
            <>
              <span
                className={cn(
                  "size-1.5 shrink-0 rounded-full",
                  statusTone(active.vertical.status),
                )}
                aria-hidden
                title={`Cycle de vie · ${active.vertical.status ?? "unknown"}`}
              />
              <RuntimeStatusDot verticalId={active.vertical.id} />
              <Building2 className="size-3.5 shrink-0 text-[var(--text-muted)]" />
              <span className="min-w-0 flex-1 truncate text-left">
                {phaseLabel ?? verticalLabel(active.vertical)}
              </span>
            </>
          ) : (
            <>
              <LayoutGrid className="size-3.5 shrink-0 text-[var(--text-muted)]" />
              <span className="min-w-0 flex-1 truncate text-left text-[var(--text-muted)]">
                {phaseLabel ?? "Console globale"}
              </span>
            </>
          )}
          <ChevronDown className="size-3.5 shrink-0 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={align}
        className="w-[min(20rem,calc(100vw-2rem))] p-0"
      >
        <div className="border-b border-[var(--border)] px-3 py-2">
          <DropdownMenuLabel className="px-0 py-0">
            Contexte
          </DropdownMenuLabel>
          <p className="mt-0.5 type-xs text-[var(--text-muted)]">
            Pastille = cycle de vie de la verticale · sonde = exécution de l’espace (pas la plateforme)
          </p>
          {contextSwitchStatus === "error" && contextSwitchError ? (
            <div className="mt-2 rounded-[var(--radius-sm)] border border-[var(--danger)]/40 px-2 py-1.5" role="alert">
              <p className="type-xs text-[var(--danger)]">{contextSwitchError}</p>
              <button
                type="button"
                className="mt-1 type-xs font-medium text-[var(--primary)] underline"
                onClick={() => clearContextSwitchError()}
              >
                Fermer
              </button>
            </div>
          ) : null}
        </div>

        <div className="p-1">
          <DropdownMenuItem
            disabled={busy || chromeMode === "global" || !canExit}
            className="items-start py-2"
            onSelect={() => {
              if (busy || chromeMode === "global" || !canExit) return;
              void exitWorkspace().catch((err: unknown) => {
                toast.push({
                  title: "Impossible de quitter l’espace",
                  description:
                    err instanceof Error ? err.message : "Réessayer",
                  tone: "danger",
                });
              });
            }}
          >
            <LayoutGrid className="mt-0.5 size-4 shrink-0 text-[var(--text-muted)]" />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate font-medium">Plateforme / global</span>
              <span className="truncate type-xs text-[var(--text-muted)]">
                {chromeMode === "global"
                  ? "Actuellement dans la console globale"
                  : canExit
                    ? "Quitter la session d’espace"
                    : "Nécessite workspace:switch"}
              </span>
            </span>
            {chromeMode === "global" ? (
              <Check className="mt-0.5 size-4 shrink-0 text-[var(--primary)]" />
            ) : null}
          </DropdownMenuItem>
        </div>

        <DropdownMenuSeparator className="my-0" />

        {workspaces.length > 5 ? (
          <div className="flex items-center gap-2 border-b border-[var(--border)] px-3 py-2">
            <Search className="size-3.5 shrink-0 text-[var(--text-muted)]" />
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filtrer les verticales…"
              className="h-7 w-full bg-transparent type-sm outline-none placeholder:text-[var(--text-muted)]"
              onKeyDown={(e) => e.stopPropagation()}
            />
          </div>
        ) : null}

        <div className="max-h-[min(18rem,50vh)] overflow-y-auto p-1">
          {filtered.length === 0 ? (
            <p className="px-3 py-4 text-center type-sm text-[var(--text-muted)]">
              Aucune verticale correspondante
            </p>
          ) : (
            filtered.map((ws) => {
              const selected = ws.vertical.id === activeVerticalId;
              return (
                <DropdownMenuItem
                  key={ws.vertical.id}
                  disabled={busy}
                  className="items-start py-2"
                  onSelect={() => {
                    if (selected || busy) return;
                    void switchWorkspace(ws.vertical.id).catch(
                      (err: unknown) => {
                        toast.push({
                          title: "Impossible de changer d’espace",
                          description:
                            err instanceof Error ? err.message : "Réessayer",
                          tone: "danger",
                        });
                      },
                    );
                  }}
                >
                  <span
                    className={cn(
                      "mt-1.5 size-1.5 shrink-0 rounded-full",
                      statusTone(ws.vertical.status),
                    )}
                    aria-hidden
                    title={`Cycle de vie · ${ws.vertical.status ?? "unknown"}`}
                  />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate font-medium">
                      {verticalLabel(ws.vertical)}
                    </span>
                    <span className="flex flex-wrap items-center gap-1.5">
                      {ws.vertical.code ? (
                        <span className="truncate type-xs text-[var(--text-muted)]">
                          {ws.vertical.code}
                        </span>
                      ) : null}
                      {ws.vertical.status ? (
                        <StatusBadge
                          status={ws.vertical.status}
                          label={ws.vertical.status}
                          size="sm"
                        />
                      ) : null}
                    </span>
                  </span>
                  <RuntimeStatusDot
                    verticalId={ws.vertical.id}
                    className="mt-1.5 shrink-0"
                  />
                  {selected ? (
                    <Check className="mt-0.5 size-4 shrink-0 text-[var(--primary)]" />
                  ) : null}
                </DropdownMenuItem>
              );
            })
          )}
        </div>

        <DropdownMenuSeparator className="my-0" />
        <div className="p-1">
          <DropdownMenuItem asChild>
            <Link href="/edge/verticals">
              <Building2 className="size-4" />
              Gérer les verticales
            </Link>
          </DropdownMenuItem>
          {canCreateVertical ? (
            <DropdownMenuItem asChild>
              <Link href="/edge/verticals?create=1">
                <Plus className="size-4" />
                Créer une verticale
              </Link>
            </DropdownMenuItem>
          ) : null}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
