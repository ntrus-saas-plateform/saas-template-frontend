"use client";

/**
 * Edge-scoped command menu — driven by nav registry; shares switchWorkspace rules.
 */
import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Command } from "cmdk";
import { Building2, Inbox, LayoutGrid, Plus, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  edgeCommandNavItems,
  filterCreateActions,
  isNavHrefActive,
  resolveNavHref,
  workspaceManagedHrefs,
} from "@/lib/edge/nav-registry";
import { WORK_HUB_COMMAND_SHORTCUTS } from "@/lib/edge/work-hub";
import { hasAnyEdgePermission, hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import { useToast } from "@/components/feedback/toast";

const itemClass =
  "flex cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 type-sm text-[var(--text-primary)] data-[selected=true]:bg-[var(--primary-soft)]";

const groupClass =
  "[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:type-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.08em] [&_[cmdk-group-heading]]:text-[var(--text-muted)]";

type EdgeCommandMenuProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function EdgeCommandMenu({ open, onOpenChange }: EdgeCommandMenuProps) {
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const searchParams = useSearchParams();
  const toast = useToast();
  const {
    workspaces,
    switchWorkspace,
    exitWorkspace,
    activeVerticalId,
    chromeMode,
    permissions,
    isContextSwitching,
  } = useEdgePlatform();
  const [search, setSearch] = useState("");
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (!open) setSearch("");
  }
  const canExit =
    hasEdgePermission(permissions, "workspace:switch") ||
    hasEdgePermission(permissions, "security:sessions:revoke");

  const [modKey] = useState(() =>
    typeof navigator !== "undefined" &&
    /Mac|iPhone|iPad/i.test(navigator.platform)
      ? "⌘"
      : "Ctrl",
  );

  useEffect(() => {
    if (!pathname.startsWith("/edge")) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        e.stopPropagation();
        onOpenChange(!open);
        return;
      }
      // Escape closes the palette; leave other keys alone while typing elsewhere.
      if (e.key === "Escape" && open) {
        e.preventDefault();
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [pathname, open, onOpenChange]);

  const navByGroup = useMemo(() => {
    const managed =
      chromeMode === "workspace" && activeVerticalId
        ? workspaceManagedHrefs(activeVerticalId)
        : null;
    const items = edgeCommandNavItems().filter((item) => {
      if (item.scope === "workspace" && !activeVerticalId) return false;
      if (item.hrefForVertical && !activeVerticalId) return false;
      if (item.scope === "global" && managed) {
        const href = resolveNavHref(item, activeVerticalId);
        if (managed.has(href)) return false;
      }
      if (!item.requiredAnyPermissions?.length) return true;
      return hasAnyEdgePermission(permissions, item.requiredAnyPermissions);
    });
    const map = new Map<string, typeof items>();
    for (const item of items) {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }
    return [...map.entries()];
  }, [activeVerticalId, chromeMode, permissions]);

  const createActions = useMemo(
    () =>
      filterCreateActions(permissions, chromeMode, hasAnyEdgePermission),
    [permissions, chromeMode],
  );

  const run = (fn: () => void) => {
    onOpenChange(false);
    setSearch("");
    fn();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[var(--z-modal)]">
      <button
        type="button"
        className="absolute inset-0 bg-[var(--overlay)]"
        aria-label="Fermer la recherche"
        onClick={() => onOpenChange(false)}
      />
      <div className="relative mx-auto mt-[12vh] w-full max-w-xl px-4">
        <Command
          className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] elevation-2"
          label="Menu de commandes Edge"
          shouldFilter
        >
          <div className="flex items-center gap-2 border-b border-[var(--border)] px-3">
            <Search className="size-4 shrink-0 text-[var(--text-muted)]" />
            <Command.Input
              value={search}
              onValueChange={setSearch}
              placeholder="Aller à une page, une verticale ou une action…"
              className="h-12 w-full bg-transparent type-sm outline-none placeholder:text-[var(--text-muted)]"
              autoFocus
            />
            <kbd className="hidden rounded-md border border-[var(--border)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-muted)] sm:inline">
              Esc
            </kbd>
          </div>
          <Command.List className="max-h-[min(24rem,50vh)] overflow-y-auto p-2">
            <Command.Empty className="px-3 py-6 text-center type-sm text-[var(--text-muted)]">
              Aucun résultat.
            </Command.Empty>

            {createActions.length > 0 ? (
              <Command.Group heading="Créer" className={groupClass}>
                {createActions.map((action) => (
                  <Command.Item
                    key={action.id}
                    value={`create ${action.label} ${action.description ?? ""}`}
                    className={itemClass}
                    onSelect={() =>
                      run(() => {
                        const href =
                          typeof action.href === "function"
                            ? action.href(activeVerticalId)
                            : action.href;
                        router.push(href);
                      })
                    }
                  >
                    <Plus className="size-4 shrink-0 text-[var(--text-muted)]" />
                    <span className="min-w-0 flex-1 truncate">
                      <span className="block truncate">
                        Nouveau {action.label.toLowerCase()}
                      </span>
                      {action.description ? (
                        <span className="block truncate type-xs text-[var(--text-muted)]">
                          {action.description}
                        </span>
                      ) : null}
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            ) : null}

            <Command.Group heading="Centre de tâches" className={groupClass}>
              {WORK_HUB_COMMAND_SHORTCUTS.map((item) => (
                <Command.Item
                  key={item.id}
                  value={`${item.label} ${item.keywords} work hub`}
                  className={itemClass}
                  onSelect={() => run(() => router.push(item.href))}
                >
                  <Inbox className="size-4 shrink-0 text-[var(--text-muted)]" />
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                </Command.Item>
              ))}
            </Command.Group>

            {chromeMode === "workspace" && canExit ? (
              <Command.Group heading="Contexte" className={groupClass}>
                <Command.Item
                  value="exit workspace platform global console"
                  className={itemClass}
                  disabled={isContextSwitching}
                  onSelect={() => {
                    run(() => {
                      void exitWorkspace().catch((err: unknown) => {
                        toast.push({
                          title: "Impossible de quitter l’espace",
                          description:
                            err instanceof Error ? err.message : "Réessayer",
                          tone: "danger",
                        });
                      });
                    });
                  }}
                >
                  <LayoutGrid className="size-4 shrink-0 text-[var(--text-muted)]" />
                  <span className="min-w-0 flex-1 truncate">
                    Revenir à la plateforme / global
                  </span>
                </Command.Item>
              </Command.Group>
            ) : null}

            {workspaces.length > 0 ? (
              <Command.Group heading="Verticales" className={groupClass}>
                {workspaces.map((ws) => {
                  const label =
                    ws.vertical.displayName ??
                    ws.vertical.name ??
                    ws.vertical.code ??
                    ws.vertical.id;
                  const selected = ws.vertical.id === activeVerticalId;
                  return (
                    <Command.Item
                      key={ws.vertical.id}
                      value={`vertical ${label} ${ws.vertical.code ?? ""}`}
                      className={itemClass}
                      disabled={isContextSwitching}
                      onSelect={() => {
                        if (selected || isContextSwitching) {
                          onOpenChange(false);
                          return;
                        }
                        run(() => {
                          void switchWorkspace(ws.vertical.id).catch(
                            (err: unknown) => {
                              toast.push({
                                title: "Impossible de changer d’espace",
                                description:
                                  err instanceof Error
                                    ? err.message
                                    : "Réessayer",
                                tone: "danger",
                              });
                            },
                          );
                        });
                      }}
                    >
                      <Building2 className="size-4 shrink-0 text-[var(--text-muted)]" />
                      <span className="min-w-0 flex-1 truncate">{label}</span>
                      {selected ? (
                        <span className="type-xs text-[var(--primary)]">
                          Actif
                        </span>
                      ) : null}
                    </Command.Item>
                  );
                })}
              </Command.Group>
            ) : null}

            {navByGroup.map(([group, items]) => (
              <Command.Group key={group} heading={group} className={groupClass}>
                {items.map((item) => {
                  const Icon = item.icon;
                  const href = resolveNavHref(item, activeVerticalId);
                  const active = isNavHrefActive(
                    pathname,
                    href,
                    searchParams,
                  );
                  return (
                    <Command.Item
                      key={item.id}
                      value={`${item.label} ${item.keywords ?? ""} ${item.description ?? ""} ${href} ${item.group}`}
                      className={cn(itemClass, active && "font-semibold")}
                      onSelect={() => run(() => router.push(href))}
                    >
                      <Icon className="size-4 shrink-0 text-[var(--text-muted)]" />
                      <span className="min-w-0 flex-1 truncate">
                        <span className="block truncate">{item.label}</span>
                        {item.description ? (
                          <span className="block truncate type-xs text-[var(--text-muted)]">
                            {item.description}
                          </span>
                        ) : null}
                      </span>
                    </Command.Item>
                  );
                })}
              </Command.Group>
            ))}
          </Command.List>
          <div className="flex items-center justify-between gap-3 border-t border-[var(--border)] px-3 py-2 type-xs text-[var(--text-muted)]">
            <span className="flex items-center gap-2">
              <kbd className="rounded border border-[var(--border)] px-1.5 py-0.5 font-mono text-[11px]">
                ↑↓
              </kbd>
              naviguer
              <kbd className="rounded border border-[var(--border)] px-1.5 py-0.5 font-mono text-[11px]">
                ↵
              </kbd>
              ouvrir
            </span>
            <span className="font-mono text-[11px]">{modKey}K pour afficher ou masquer</span>
          </div>
        </Command>
      </div>
    </div>
  );
}
