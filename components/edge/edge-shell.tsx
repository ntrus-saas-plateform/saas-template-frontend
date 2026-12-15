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
import {
  EdgeStudioNavigationContext,
  type EdgeStudioNavigation,
} from "@/components/edge/studio/edge-studio-navigation-context";
import { EdgeStudioSectionNav } from "@/components/edge/studio/edge-studio-section-nav";

type SearchParamsLike = {
  get(name: string): string | null;
  toString(): string;
};

type NavItem = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  disabled?: boolean;
  requiredAnyPermissions?: string[];
  subgroup?: string;
  hub?: boolean;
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
    subgroup: def.subgroup,
    hub: def.hub,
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
    "relative flex min-h-[var(--touch-min)] items-center gap-[var(--space-2)] rounded-[var(--radius-sm)] px-[var(--space-3)] type-sm transition-colors",
    disabled && "cursor-not-allowed opacity-45",
    !disabled &&
      (active
        ? "bg-[var(--primary-soft)] font-semibold text-[var(--primary)] before:absolute before:left-0 before:h-5 before:w-1 before:rounded-r-full before:bg-[var(--primary)]"
        : "text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"),
  );
}

function studioNavMatchesRoute(pathname: string, href: string) {
  const route = navPathname(href);
  return route === "/edge"
    ? pathname === route
    : pathname === route || pathname.startsWith(`${route}/`);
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
  id,
  title,
  icon,
  items,
  pathname,
  searchParams,
  open,
  onToggle,
  onNavigate,
  studioNavigation,
  ownerRoute,
}: {
  /** Global and workspace groups can share a title. */
  id: string;
  title: string;
  icon?: ComponentType<{ className?: string }>;
  items: NavItem[];
  pathname: string;
  searchParams: SearchParamsLike;
  open: boolean;
  onToggle: () => void;
  onNavigate?: () => void;
  studioNavigation: EdgeStudioNavigation | null;
  /** The menu route closest to the page, across every section (not only this one). */
  ownerRoute: string | null;
}) {
  if (!items.length) return null;
  const panelId = `edge-nav-${id.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  const GroupIcon = icon;
  const activeCount = items.filter((item) =>
    item.disabled
      ? false
      : ownerRoute !== null
        ? navPathname(item.href) === ownerRoute
        : itemIsActive(pathname, item.href, searchParams),
  ).length;

  function sectionNavigationFor(item: NavItem) {
    // The studio menu belongs to the closest entry of the whole menu, never to a parent route.
    if (ownerRoute !== null && navPathname(item.href) !== ownerRoute) return null;
    return !item.disabled &&
      studioNavigation?.pathname === pathname &&
      studioNavMatchesRoute(pathname, item.href)
      ? studioNavigation
      : null;
  }

  function renderNavItem(item: NavItem) {
    const Icon = item.icon;
    if (item.disabled) {
      return (
        <span
          key={item.label}
          className={navClass(false, true)}
          title="Bientôt disponible"
        >
          <Icon className="size-[var(--icon-md)] shrink-0" aria-hidden />
          <span>{item.label}</span>
        </span>
      );
    }

    const active = itemIsActive(pathname, item.href, searchParams);
    const sectionNavigation = sectionNavigationFor(item);
    const activeLink = active && (!sectionNavigation || !open);
    return (
      <div key={item.href + item.label} className="space-y-1">
        <Link
          href={item.href}
          className={navClass(activeLink)}
          aria-current={activeLink ? "page" : undefined}
          onClick={onNavigate}
        >
          <Icon className="size-[var(--icon-md)] shrink-0" aria-hidden />
          <span>{item.label}</span>
        </Link>
        {sectionNavigation && open ? (
          <EdgeStudioSectionNav
            groups={sectionNavigation.groups}
            value={sectionNavigation.section}
            pathname={pathname}
            searchParams={searchParams}
            onNavigate={onNavigate}
          />
        ) : null}
      </div>
    );
  }

  /** Items in flow order, with a sub-heading where a new step starts. */
  function renderItems(list: NavItem[]) {
    const out: ReactNode[] = [];
    let current: string | undefined;
    for (const item of list) {
      if (item.subgroup && item.subgroup !== current) {
        out.push(
          <p
            key={`step-${item.subgroup}`}
            className="px-[var(--space-3)] pb-0.5 pt-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]"
          >
            {item.subgroup}
          </p>,
        );
      }
      current = item.subgroup;
      out.push(renderNavItem(item));
    }
    return out;
  }

  const singleItem = items.length === 1 ? items[0]! : null;
  if (singleItem && !sectionNavigationFor(singleItem)) {
    return renderNavItem(singleItem);
  }

  const titleItem =
    items.find((item) => item.label === title && !item.disabled) ??
    singleItem;
  if (titleItem) {
    const Icon = titleItem.icon;
    const active = itemIsActive(pathname, titleItem.href, searchParams);
    const sectionNavigation = sectionNavigationFor(titleItem);
    const activeLink = active && (!sectionNavigation || !open);
    return (
      <div className="space-y-1">
        <div className="flex items-center gap-1">
          <Link
            href={titleItem.href}
            className={cn(navClass(activeLink), "min-w-0 flex-1")}
            aria-current={activeLink ? "page" : undefined}
            onClick={onNavigate}
          >
            <Icon className="size-[var(--icon-md)] shrink-0" aria-hidden />
            <span className="truncate">{titleItem.label}</span>
          </Link>
          <button
            type="button"
            aria-label={`${open ? "Réduire" : "Développer"} la navigation ${title}`}
            aria-expanded={open}
            aria-controls={panelId}
            onClick={onToggle}
            className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
          >
            <ChevronDown
              className={cn(
                "size-3.5 opacity-60 transition-transform duration-200",
                open && "rotate-180",
              )}
              aria-hidden
            />
          </button>
        </div>
        {open ? (
          <nav
            id={panelId}
            className="flex flex-col gap-0.5"
            aria-label={`Navigation ${title}`}
          >
            {sectionNavigation ? (
              <EdgeStudioSectionNav
                groups={sectionNavigation.groups}
                value={sectionNavigation.section}
                pathname={pathname}
                searchParams={searchParams}
                onNavigate={onNavigate}
              />
            ) : null}
            {renderItems(items.filter((item) => item !== titleItem))}
          </nav>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        className={cn(
          "flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-[var(--space-3)] py-2 type-xs font-semibold tracking-[0.04em] transition-colors",
          open || activeCount
            ? "text-[var(--text-primary)]"
            : "text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-secondary)]",
        )}
      >
        {GroupIcon ? (
          <GroupIcon className="size-[var(--icon-md)] shrink-0" aria-hidden />
        ) : null}
        <span className="min-w-0 flex-1 text-left">{title}</span>
        {activeCount > 0 && !open ? (
          <span className="rounded-full bg-[var(--primary-soft)] px-1.5 py-0.5 text-[11px] font-bold normal-case tracking-normal text-[var(--primary)]">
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
          {renderItems(items)}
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
  studioNavigation,
}: {
  pathname: string;
  searchParams: SearchParamsLike;
  permissions: string[];
  activeVerticalId: string | null;
  chromeMode: "global" | "workspace";
  onNavigate?: () => void;
  studioNavigation: EdgeStudioNavigation | null;
}) {
  const activeStudioNavigation =
    studioNavigation?.pathname === pathname ? studioNavigation : null;
  const sections = useMemo(() => {
    const managed =
      chromeMode === "workspace" && activeVerticalId
        ? workspaceManagedHrefs(activeVerticalId)
        : null;

    const platform = EDGE_NAV_GROUPS.map((group) => ({
      id: `global-${group.title}`,
      title: group.title,
      icon: group.icon,
      items: filterNavItems(
        group.items
          .map((def) => toNavItem(def, activeVerticalId))
          .filter((item): item is NavItem => item != null)
          // Avoid false twins: same destination already in Workspace nav.
          .filter((item) => !managed?.has(navPathname(item.href))),
        permissions,
      ),
    })).filter((g) => g.items.some((item) => !item.hub));

    // Workspace groups first when in workspace mode (confirmed vertical only).
    if (chromeMode === "workspace" && activeVerticalId) {
      const workspace = EDGE_WORKSPACE_GROUPS.map((group) => ({
        id: `workspace-${group.title}`,
        title: group.title,
        icon: group.icon,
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

  /** The longest menu route that contains the page: /edge/provisioning/infrastructure, not /edge/provisioning. */
  const ownerRoute = useMemo(() => {
    let best: string | null = null;
    for (const section of sections) {
      for (const item of section.items) {
        if (item.disabled) continue;
        const route = navPathname(item.href);
        if (studioNavMatchesRoute(pathname, route) && (!best || route.length > best.length)) {
          best = route;
        }
      }
    }
    return best;
  }, [pathname, sections]);

  const activeSectionTitles = useMemo(
    () =>
      new Set(
        sections
          .filter((s) =>
            ownerRoute
              ? s.items.some((item) => !item.disabled && navPathname(item.href) === ownerRoute)
              : groupContainsPath(pathname, s.items, searchParams),
          )
          .map((s) => s.id),
      ),
    [ownerRoute, pathname, searchParams, sections],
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
      {sections.map((section) => {
        const userForced = userOpen[section.id];
        const open =
          userForced !== undefined
            ? userForced
            : activeSectionTitles.has(section.id) ||
              (activeSectionTitles.size === 0 &&
                section.id === sections[0]?.id);
        return (
          <NavSection
            key={section.id}
            id={section.id}
            title={section.title}
            icon={section.icon}
            items={section.items}
            pathname={pathname}
            searchParams={searchParams}
            open={open}
            onToggle={() =>
              setUserOpen((prev) => ({
                ...prev,
                [section.id]: !open,
              }))
            }
            onNavigate={onNavigate}
            studioNavigation={activeStudioNavigation}
            ownerRoute={ownerRoute}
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
  const [studioNavigation, setStudioNavigation] =
    useState<EdgeStudioNavigation | null>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const modeLabel =
    chromeMode === "workspace"
      ? (activeWorkspace?.vertical?.displayName ??
          activeWorkspace?.vertical?.name ??
          activeWorkspace?.vertical?.code ??
          "Espace de travail")
      : null;
  const modeSubtitle =
    chromeMode === "workspace" ? "Espace de verticale" : "Console globale";
  const toast = useToast();
  const toastedSwitchErrorRef = useRef<string | null>(null);

  useFocusTrap(mobileNavOpen, drawerRef, menuButtonRef);

  useEffect(() => {
    if (contextSwitchStatus === "error" && contextSwitchError) {
      if (toastedSwitchErrorRef.current === contextSwitchError) return;
      toastedSwitchErrorRef.current = contextSwitchError;
      toast.push({
        title: "Erreur de contexte de l’espace",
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
    <div className="flex h-dvh min-h-0 min-w-0 overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[var(--z-modal)] focus:rounded-md focus:bg-[var(--bg-surface)] focus:px-3 focus:py-2 focus:type-sm focus:font-medium focus:text-[var(--text-primary)] focus:outline focus:outline-2 focus:outline-[var(--primary)]"
      >
        Aller au contenu principal
      </a>
      <aside className="hidden h-full w-[var(--density-sidebar)] shrink-0 flex-col border-r border-[var(--border)] bg-[var(--bg-canvas)] md:flex">
        <div className="flex h-14 shrink-0 items-center gap-3 border-b border-[var(--border)] px-4">
          <Link
            href="/edge"
            className="group flex min-w-0 items-center gap-2.5"
            aria-label="Accueil Okapi Edge"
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
          studioNavigation={studioNavigation}
        />
        <div className="shrink-0 space-y-[var(--space-2)] border-t border-[var(--border)] p-[var(--space-4)]">
          {isContextSwitching ? (
            <p className="type-xs text-[var(--text-muted)]" aria-live="polite">
              {contextSwitchStatus === "validating"
                ? "Validation de l’espace…"
                : contextSwitchStatus === "synchronizing"
                  ? "Synchronisation de la session…"
                  : "Changement d’espace…"}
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
                Fermer
              </button>
            </div>
          ) : null}
          <div className="flex items-center justify-between gap-[var(--space-2)]">
            <div className="min-w-0">
              <p className="truncate type-sm font-medium text-[var(--text-primary)]">
                {auth.user?.name ?? auth.user?.email ?? "Administrateur"}
              </p>
              <p className="truncate type-xs text-[var(--text-muted)]">
                Administrateur Edge
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Se déconnecter"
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
            <EdgeStudioNavigationContext.Provider
              value={{ studioNavigation, setStudioNavigation }}
            >
              {children}
            </EdgeStudioNavigationContext.Provider>
          </div>
        </main>
      </div>

      {mobileNavOpen ? (
        <div className="fixed inset-0 z-[var(--z-modal)] md:hidden">
          <button
            type="button"
            className="absolute inset-0 z-0 bg-[var(--overlay)]"
            aria-label="Fermer la navigation"
            onClick={() => setMobileNavOpen(false)}
          />
          <div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation Edge"
            className="relative z-10 flex h-full w-[min(20rem,100%)] flex-col bg-[var(--bg-surface)] elevation-2"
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
                aria-label="Fermer la navigation"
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
              studioNavigation={studioNavigation}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
