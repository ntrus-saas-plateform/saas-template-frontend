"use client";

import { useContext, useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { EdgeContextModeBanner } from "@/components/edge/edge-context-mode-banner";
import { EdgeStudioPageHeader } from "@/components/edge/studio/edge-studio-page-header";
import type { StudioSectionGroup } from "@/components/edge/studio/edge-studio-section-nav";
import { EdgeStudioNavigationContext } from "@/components/edge/studio/edge-studio-navigation-context";
import { cn } from "@/lib/utils";

export function EdgeStudioShell({
  title,
  description,
  actions,
  groups,
  section,
  children,
  className,
  testId = "edge-studio-shell",
  showContextBanner = true,
  domainLabel,
  forceMode,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  groups: StudioSectionGroup[];
  section: string;
  onSectionChange?: (id: string) => void;
  children: ReactNode;
  className?: string;
  testId?: string;
  /** Dual-mode Global vs Workspace framing (default on). */
  showContextBanner?: boolean;
  domainLabel?: string;
  forceMode?: "global" | "workspace";
}) {
  const pathname = usePathname();
  const navigationContext = useContext(EdgeStudioNavigationContext);
  const setStudioNavigation = navigationContext?.setStudioNavigation;

  useEffect(() => {
    setStudioNavigation?.({ pathname, groups, section });
  }, [groups, pathname, section, setStudioNavigation]);

  return (
    <div
      className={cn("space-y-[var(--space-3)]", className)}
      data-testid={testId}
      data-studio-shell=""
    >
      {showContextBanner ? (
        <EdgeContextModeBanner
          domainLabel={domainLabel ?? title}
          forceMode={forceMode}
        />
      ) : null}
      <EdgeStudioPageHeader
        title={title}
        description={description}
        actions={actions}
      />
      <main className="min-w-0 space-y-[var(--space-4)]" data-testid="edge-studio-main">
        {children}
      </main>
    </div>
  );
}

export type { StudioSectionGroup, StudioSectionItem } from "@/components/edge/studio/edge-studio-section-nav";
