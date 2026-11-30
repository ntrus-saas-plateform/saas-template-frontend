import { describe, expect, it } from "vitest";
import {
  findWorkspaceOption,
  resolveConfirmedVerticalId,
} from "./resolve-active-vertical";

describe("resolveConfirmedVerticalId", () => {
  it("prefers activeVerticalId", () => {
    expect(
      resolveConfirmedVerticalId({
        activeVerticalId: "a",
        activeWorkspace: {
          vertical: { id: "b" },
        } as never,
      }),
    ).toBe("a");
  });

  it("falls back to active workspace vertical id", () => {
    expect(
      resolveConfirmedVerticalId({
        activeVerticalId: null,
        activeWorkspace: {
          vertical: { id: "b" },
        } as never,
      }),
    ).toBe("b");
  });

  it("does not invent workspaces[0]", () => {
    expect(
      resolveConfirmedVerticalId({
        activeVerticalId: null,
        activeWorkspace: null,
      }),
    ).toBeNull();
  });
});

describe("findWorkspaceOption", () => {
  const workspaces = [
    { vertical: { id: "v1", name: "One" } },
    { vertical: { id: "v2", name: "Two" } },
  ] as never[];

  it("returns matching workspace only", () => {
    expect(findWorkspaceOption(workspaces, "v2")?.vertical.id).toBe("v2");
    expect(findWorkspaceOption(workspaces, "missing")).toBeNull();
    expect(findWorkspaceOption(workspaces, null)).toBeNull();
  });
});
