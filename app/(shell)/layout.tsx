"use client";

import dynamic from "next/dynamic";
import { AuthProvider } from "@/providers/auth-provider";
import { PlatformProvider } from "@/providers/platform-provider";
import { A11yProvider } from "@/providers/a11y-provider";
import { PreferencesApiHydrator } from "@/providers/preferences-api-hydrator";
import { AppContextProvider } from "@/shell/context/app-context";
import { PersonalizationProvider } from "@/providers/personalization-provider";
import { CommandPaletteProvider } from "@/shell/commands/command-palette-context";
import { CommandPalette } from "@/components/shell/command-palette";
import { AuthGate } from "@/components/shell/auth-gate";

const AccessibilityFab = dynamic(
  () =>
    import("@/components/a11y/accessibility-fab").then((m) => m.AccessibilityFab),
  { ssr: false },
);

export default function ShellLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <PlatformProvider>
        <A11yProvider>
          <PreferencesApiHydrator />
          <AppContextProvider>
            <PersonalizationProvider>
              <CommandPaletteProvider>
                <AuthGate>{children}</AuthGate>
                <CommandPalette />
                <AccessibilityFab />
              </CommandPaletteProvider>
            </PersonalizationProvider>
          </AppContextProvider>
        </A11yProvider>
      </PlatformProvider>
    </AuthProvider>
  );
}
