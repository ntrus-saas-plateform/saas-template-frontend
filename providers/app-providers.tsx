"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { PreferencesProvider } from "@/providers/preferences-provider";
import { SessionContextProvider } from "@/providers/session-context-provider";
import { ModuleThemeProvider } from "@/providers/module-theme-provider";
import { ToastProvider } from "@/components/feedback/toast";

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <PreferencesProvider>
        <SessionContextProvider>
          <ModuleThemeProvider>
            <ToastProvider>{children}</ToastProvider>
          </ModuleThemeProvider>
        </SessionContextProvider>
      </PreferencesProvider>
    </QueryClientProvider>
  );
}
