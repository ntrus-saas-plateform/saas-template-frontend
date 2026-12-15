"use client";

import dynamic from "next/dynamic";
import { Suspense, type ReactNode } from "react";
import { EdgeAuthGate } from "@/components/edge/edge-auth-gate";
import { EdgeShell } from "@/components/edge/edge-shell";
import { EdgeLoadingState } from "@/components/edge/states";
import { EdgePlatformProvider } from "@/providers/edge-platform-provider";
import { EdgeSessionProvider } from "@/providers/edge-session-provider";

const LiveCustomizer = dynamic(
  () =>
    import("@/components/a11y/accessibility-fab").then(
      (module) => module.AccessibilityFab,
    ),
  { ssr: false },
);

/**
 * Isolated Edge Admin Console shell.
 * Must not use ERP AuthGate or OrgSwitcher.
 */
export default function EdgeConsoleLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <EdgeSessionProvider>
      <EdgePlatformProvider>
        <EdgeAuthGate>
          <Suspense fallback={<EdgeLoadingState label="Chargement de la console…" />}>
            <EdgeShell>{children}</EdgeShell>
            <LiveCustomizer appearanceOnly />
          </Suspense>
        </EdgeAuthGate>
      </EdgePlatformProvider>
    </EdgeSessionProvider>
  );
}
