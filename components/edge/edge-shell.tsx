"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronDown, LogOut, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EdgeTopBar } from "@/components/edge/edge-top-bar";
import { useFocusTrap } from "@/hooks/use-focus-trap";
import {
  EDGE_NAV_GROUPS,
  EDGE_WORKSPACE_GROUPS,
  isNavHrefActive,
  navPathname,
  resolveNavHref,
  workspaceManagedHrefs,
  type EdgeNavItemDef,
} from "@/lib/edge/nav-registry";
import { hasAnyEdgePermission } from "@/lib/edge/permissions";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/feedback/toast";
import { useEdgeSession } from "@/providers/edge-session-provider";
import { useEdgePlatform } from "@/providers/edge-platform-provider";

type NavItem = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  disabled?: boolean;
  requiredAnyPermissions?: string[];
};

function toNavItem(
  def: EdgeNavItemDef,
  activeVerticalId: string | null,
): NavItem | null {
  if (def.hrefForVertical && !activeVerticalId) return null;
  return {
    href: resolveNavHref(def, activeVerticalId),
    label: def.label,
    icon: def.icon,
    requiredAnyPermissions: def.requiredAnyPermissions,
  };
}

function itemIsActive(
  pathname: string,
  href: string,
  searchParams?: URLSearchParams | { get(name: string): string | null },
) {
  return isNavHrefActive(pathname, href, searchParams);
}

function groupContainsPath(
  pathname: string,
  items: NavItem[],
  searchParams?: URLSearchParams | { get(name: string): string | null },
) {
  return items.some(
    (item) =>
      !item.disabled && itemIsActive(pathname, item.href, searchParams),
  );
}

function navClass(active: boolean, disabled?: boolean) {
  return cn(
    "flex min-h-[var(--touch-min)] items-center gap-[var(--space-2)] rounded-[var(--radius-sm)] px-[var(--space-3)] type-sm transition-colors",
    disabled && "cursor-not-allowed opacity-45",
    !disabled &&
      (active
        ? "bg-[var(--primary)] font-semibold text-[var(--on-primary)]"
        : "text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"),
  );
}

function filterNavItems(
  items: NavItem[],
  permissions: string[],
): NavItem[] {
  return items.filter(
    (item) =>
      !item.requiredAnyPermissions?.length ||
      hasAnyEdgePermission(permissions, item.requiredAnyPermissions),
  );
}

function NavSection({
  title,
  items,
  pathname,
  searchParams,
  open,
  onToggle,
  onNavigate,
}: {
  title: string;
  items: NavItem[];
  pathname: string;
  searchParams?: URLSearchParams | { get(name: string): string | null };
  open: boolean;
  onToggle: () => void;
  onNavigate?: () => void;
}) {
  if (!items.length) return null;
  const panelId = `edge-nav-${title.toLowerCase().replace(/\s+/g, "-")}`;
  const activeCount = items.filter(
    (item) =>
      !item.disabled && itemIsActive(pathname, item.href, searchParams),
  ).length;

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        className={cn(
          "flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-[var(--space-3)] py-2 type-xs font-semibold uppercase tracking-[0.12em] transition-colors",
          open || activeCount
            ? "text-[var(--text-primary)]"
            : "text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-secondary)]",
        )}
      >
        <span className="min-w-0 flex-1 truncate text-left">{title}</span>
        {activeCount > 0 && !open ? (
          <span className="rounded-full bg-[var(--primary-soft)] px-1.5 py-0.5 text-[10px] font-bold normal-case tracking-normal text-[var(--primary)]">
            {activeCount}
          </span>
        ) : null}
        <ChevronDown
          className={cn(
            "size-3.5 shrink-0 opacity-60 transition-transform duration-200",
            open && "rotate-180",
          )}
          aria-hidden
        />
      </button>
      {open ? (
        <nav
          id={panelId}
          className="flex flex-col gap-0.5"
          aria-label={title}
        >
          {items.map((item) => {
            const Icon = item.icon;
            const active =
              !item.disabled &&
              itemIsActive(pathname, item.href, searchParams);
            if (item.disabled) {
              return (
                <span
                  key={item.label}
                  className={navClass(false, true)}
                  title="Coming soon"
                >
                  <Icon className="size-[var(--icon-md)] shrink-0" aria-hidden />
                  <span>{item.label}</span>
                </span>
              );
            }
            return (
              <Link
                key={item.href + item.label}
                href={item.href}
                className={navClass(active)}
                aria-current={active ? "page" : undefined}
                onClick={onNavigate}
              >
                <Icon className="size-[var(--icon-md)] shrink-0" aria-hidden />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      ) : null}
    </div>
  );
}

function EdgeSidebarNav({
  pathname,
  searchParams,
  permissions,
  activeVerticalId,
  chromeMode,
  onNavigate,
}: {
  pathname: string;
  searchParams: URLSearchParams | { get(name: string): string | null };
  permissions: string[];
  activeVerticalId: string | null;
  chromeMode: "global" | "workspace";
  onNavigate?: () => void;
}) {
  const sections = useMemo(() => {
    const managed =
      chromeMode === "workspace" && activeVerticalId
        ? workspaceManagedHrefs(activeVerticalId)
        : null;

    const platform = EDGE_NAV_GROUPS.map((group) => ({
      title: group.title,
      items: filterNavItems(
        group.items
          .map((def) => toNavItem(def, activeVerticalId))
          .filter((item): item is NavItem => item != null)
          // Avoid false twins: same destination already in Workspace nav.
          .filter((item) => !managed?.has(navPathname(item.href))),
        permissions,
      ),
    })).filter((g) => g.items.length > 0);

    // Workspace groups first when in workspace mode (confirmed vertical only).
    if (chromeMode === "workspace" && activeVerticalId) {
      const workspace = EDGE_WORKSPACE_GROUPS.map((group) => ({
        title: group.title,
        items: filterNavItems(
          group.items
            .map((def) => toNavItem(def, activeVerticalId))
            .filter((item): item is NavItem => item != null),
          permissions,
        ),
      })).filter((g) => g.items.length > 0);
      return [...workspace, ...platform];
    }
    return platform;
  }, [permissions, activeVerticalId, chromeMode]);

  const activeSectionTitles = useMemo(
    () =>
      new Set(
        sections
          .filter((s) => groupContainsPath(pathname, s.items, searchParams))
          .map((s) => s.title),
      ),
    [pathname, searchParams, sections],
  );

  /** Multi-expand: route-active sections stay open; user can toggle others. */
  const [userOpen, setUserOpen] = useState<Record<string, boolean>>({});
  const [routeKey, setRouteKey] = useState(pathname);
  if (pathname !== routeKey) {
    setRouteKey(pathname);
    setUserOpen({});
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain p-[var(--space-3)] sm:p-[var(--space-4)]">
      {chromeMode === "workspace" ? (
        <div
          className="mb-2 rounded-[var(--radius-sm)] border border-[var(--primary)]/25 bg-[var(--primary-soft)] px-3 py-2"
          role="status"
        >
          <p className="type-xs font-semibold uppercase tracking-[0.1em] text-[var(--primary)]">
            Workspace scope
          </p>
          <p className="type-xs text-[var(--text-secondary)]">
            Managing one vertical / product
          </p>
        </div>
      ) : (
        <div
          className="mb-2 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2"
          role="status"
        >
          <p className="type-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)]">
            Global console
          </p>
          <p className="type-xs text-[var(--text-secondary)]">
            Ecosystem-wide control plane
          </p>
        </div>
      )}
      {sections.map((section) => {
        const userForced = userOpen[section.title];
        const open =
          userForced !== undefined
            ? userForced
            : activeSectionTitles.has(section.title) ||
              (activeSectionTitles.size === 0 &&
                section.title === sections[0]?.title);
        return (
          <NavSection
            key={section.title}
            title={section.title}
            items={section.items}
            pathname={pathname}
            searchParams={searchParams}
            open={open}
            onToggle={() =>
              setUserOpen((prev) => ({
                ...prev,
                [section.title]: !open,
              }))
            }
            onNavigate={onNavigate}
          />
        );
      })}
    </div>
  );
}

export function EdgeShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const auth = useEdgeSession();
  const {
    activeVerticalId,
    activeWorkspace,
    permissions,
    chromeMode,
    isContextSwitching,
    contextSwitchStatus,
    contextSwitchError,
    clearContextSwitchError,
  } = useEdgePlatform();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const modeLabel =
    chromeMode === "workspace"
      ? (activeWorkspace?.vertical?.displayName ??
          activeWorkspace?.vertical?.name ??
          activeWorkspace?.vertical?.code ??
          "Workspace")
      : null;
  const modeSubtitle =
    chromeMode === "workspace" ? "Vertical workspace" : "Global console";
  const toast = useToast();
  const toastedSwitchErrorRef = useRef<string | null>(null);

  useFocusTrap(mobileNavOpen, drawerRef, menuButtonRef);

  useEffect(() => {
    if (contextSwitchStatus === "error" && contextSwitchError) {
      if (toastedSwitchErrorRef.current === contextSwitchError) return;
      toastedSwitchErrorRef.current = contextSwitchError;
      toast.push({
        title: "Workspace context error",
        description: contextSwitchError,
        tone: "danger",
      });
      return;
    }
    if (contextSwitchStatus === "idle") {
      toastedSwitchErrorRef.current = null;
    }
  }, [contextSwitchError, contextSwitchStatus, toast]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileNavOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileNavOpen]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = () => {
      if (mq.matches) setMobileNavOpen(false);
    };
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return (
    <div className="fixed inset-0 z-0 flex overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[var(--z-modal)] focus:rounded-md focus:bg-[var(--bg-surface)] focus:px-3 focus:py-2 focus:type-sm focus:font-medium focus:text-[var(--text-primary)] focus:outline focus:outline-2 focus:outline-[var(--primary)]"
      >
        Skip to main content
      </a>
      <aside className="hidden h-full w-64 shrink-0 flex-col border-r border-[var(--border)] bg-[var(--bg-surface)] lg:flex">
        <div className="flex h-14 shrink-0 items-center gap-3 border-b border-[var(--border)] px-4">
          <Link
            href="/edge"
            className="group flex min-w-0 items-center gap-2.5"
            aria-label="Okapi Edge home"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-[var(--primary)] text-[11px] font-bold tracking-tight text-[var(--on-primary)]">
              OE
            </span>
            <span className="min-w-0">
              <span
                className="block truncate text-[15px] font-bold leading-tight tracking-tight transition-colors group-hover:text-[var(--primary)]"
                style={{
                  fontFamily: "var(--font-signin-display), sans-serif",
                }}
              >
                Okapi Edge
              </span>
              <span className="block truncate type-xs text-[var(--text-muted)]">
                {modeSubtitle}
                {modeLabel ? ` · ${modeLabel}` : ""}
              </span>
            </span>
          </Link>
        </div>
        <EdgeSidebarNav
          pathname={pathname}
          searchParams={searchParams}
          permissions={permissions}
          activeVerticalId={activeVerticalId}
          chromeMode={chromeMode}
        />
        <div className="shrink-0 space-y-[var(--space-2)] border-t border-[var(--border)] p-[var(--space-4)]">
          {isContextSwitching ? (
            <p className="type-xs text-[var(--text-muted)]" aria-live="polite">
              {contextSwitchStatus === "validating"
                ? "Validating workspace…"
                : contextSwitchStatus === "synchronizing"
                  ? "Synchronizing session…"
                  : "Switching workspace…"}
            </p>
          ) : null}
          {contextSwitchStatus === "error" && contextSwitchError ? (
            <div
              className="rounded-[var(--radius-sm)] border border-[var(--danger)]/40 bg-[var(--danger-soft,transparent)] px-2 py-1.5"
              role="alert"
            >
              <p className="type-xs text-[var(--danger)]">{contextSwitchError}</p>
              <button
                type="button"
                className="mt-1 type-xs font-medium text-[var(--primary)] underline"
                onClick={() => clearContextSwitchError()}
              >
                Dismiss
              </button>
            </div>
          ) : null}
          <div className="flex items-center justify-between gap-[var(--space-2)]">
            <div className="min-w-0">
              <p className="truncate type-sm font-medium text-[var(--text-primary)]">
                {auth.user?.name ?? auth.user?.email ?? "Administrator"}
              </p>
              <p className="truncate type-xs text-[var(--text-muted)]">
                Edge administrator
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Sign out"
              onClick={() => void auth.logout()}
            >
              <LogOut className="size-4" />
            </Button>
          </div>
        </div>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <EdgeTopBar
          onOpenMobileNav={() => setMobileNavOpen(true)}
          mobileNavButtonRef={menuButtonRef}
        />
        <main
          id="main-content"
          tabIndex={-1}
          aria-busy={isContextSwitching || undefined}
          className={cn(
            "min-h-0 flex-1 overflow-y-auto overscroll-contain p-[var(--space-4)] sm:p-[var(--space-6)]",
            isContextSwitching && "pointer-events-none opacity-60",
          )}
        >
          <div className="mx-auto w-full max-w-[var(--page-max,72rem)]">
            {children}
          </div>
        </main>
      </div>

      {mobileNavOpen ? (
        <div className="fixed inset-0 z-[var(--z-modal)] lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-[var(--overlay)]"
            aria-label="Close navigation"
            onClick={() => setMobileNavOpen(false)}
          />
          <div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Edge navigation"
            className="relative flex h-full w-[min(20rem,100%)] flex-col bg-[var(--bg-surface)] elevation-2"
          >
            <div className="flex h-14 items-center justify-between border-b border-[var(--border)] px-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-[var(--primary)] text-[11px] font-bold tracking-tight text-[var(--on-primary)]">
                  OE
                </span>
                <div className="min-w-0">
                  <p
                    className="truncate text-[15px] font-bold leading-tight tracking-tight"
                    style={{
                      fontFamily: "var(--font-signin-display), sans-serif",
                    }}
                  >
                    Okapi Edge
                  </p>
                  <p className="truncate type-xs text-[var(--text-muted)]">
                    {modeSubtitle}
                    {modeLabel ? ` · ${modeLabel}` : ""}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close navigation"
                onClick={() => setMobileNavOpen(false)}
              >
                <X className="size-4" />
              </Button>
            </div>
            <EdgeSidebarNav
              pathname={pathname}
              searchParams={searchParams}
              permissions={permissions}
              activeVerticalId={activeVerticalId}
              chromeMode={chromeMode}
              onNavigate={() => setMobileNavOpen(false)}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
