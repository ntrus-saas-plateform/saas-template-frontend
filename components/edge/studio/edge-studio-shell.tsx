"use client";

import type { ReactNode } from "react";
import { EdgeContextModeBanner } from "@/components/edge/edge-context-mode-banner";
import { EdgeStudioPageHeader } from "@/components/edge/studio/edge-studio-page-header";
import {
  EdgeStudioSectionNav,
  type StudioSectionGroup,
} from "@/components/edge/studio/edge-studio-section-nav";
import { cn } from "@/lib/utils";

export function EdgeStudioShell({
  title,
  description,
  actions,
  groups,
  section,
  onSectionChange,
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
  onSectionChange: (id: string) => void;
  children: ReactNode;
  className?: string;
  testId?: string;
  /** Dual-mode Global vs Workspace framing (default on). */
  showContextBanner?: boolean;
  domainLabel?: string;
  forceMode?: "global" | "workspace";
}) {
  return (
    <div
      className={cn("space-y-[var(--space-5)]", className)}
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
      <div className="flex flex-row items-start gap-[var(--space-5)]">
        <EdgeStudioSectionNav
          groups={groups}
          value={section}
          onChange={onSectionChange}
        />
        <main className="min-w-0 flex-1 space-y-[var(--space-4)]" data-testid="edge-studio-main">
          {children}
        </main>
      </div>
    </div>
  );
}

export type { StudioSectionGroup, StudioSectionItem } from "@/components/edge/studio/edge-studio-section-nav";
