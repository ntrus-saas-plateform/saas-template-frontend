import type { EdgeActiveWorkspace, EdgeWorkspaceOption } from "@/types/edge";

/**
 * Confirmed active vertical only — never invents workspaces[0].
 * UX00-CTX-001
 */
export function resolveConfirmedVerticalId(input: {
  activeVerticalId?: string | null;
  activeWorkspace?: EdgeActiveWorkspace | null;
}): string | null {
  return (
    input.activeVerticalId ??
    input.activeWorkspace?.vertical?.id ??
    input.activeWorkspace?.session?.verticalId ??
    null
  );
}

export function findWorkspaceOption(
  workspaces: EdgeWorkspaceOption[],
  verticalId: string | null | undefined,
): EdgeWorkspaceOption | null {
  if (!verticalId) return null;
  return workspaces.find((w) => w.vertical.id === verticalId) ?? null;
}
