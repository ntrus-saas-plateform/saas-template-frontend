/**
 * Shared Edge platform mock defaults for Vitest — keep chromeMode/exitWorkspace present
 * so EdgeStudioShell context banners do not crash.
 */
export function edgePlatformTestDefaults(
  overrides: Record<string, unknown> = {},
) {
  return {
    me: null,
    permissions: [] as string[],
    workspaces: [],
    activeWorkspace: null,
    activeVerticalId: null,
    chromeMode: "global" as const,
    isLoading: false,
    isError: false,
    error: null,
    contextSwitchStatus: "idle" as const,
    contextSwitchError: null,
    isContextSwitching: false,
    refetch: async () => undefined,
    switchWorkspace: async () => undefined,
    exitWorkspace: async () => undefined,
    clearContextSwitchError: () => undefined,
    ...overrides,
  };
}
