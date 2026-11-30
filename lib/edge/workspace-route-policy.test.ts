import { describe, expect, it } from "vitest";
import {
  isVerticalProductsPath,
  isWorkspaceCompatiblePath,
  parseWorkspacePrefixedPath,
  resolveWorkspacePrefixedTarget,
  toWorkspacePrefixedPath,
} from "./workspace-route-policy";

describe("workspace route policy", () => {
  it("keeps studio list paths", () => {
    expect(isWorkspaceCompatiblePath("/edge/tenants")).toBe(true);
    expect(isWorkspaceCompatiblePath("/edge/billing")).toBe(true);
    expect(isWorkspaceCompatiblePath("/edge/workspace/configuration")).toBe(
      true,
    );
  });

  it("rejects UUID detail paths", () => {
    expect(
      isWorkspaceCompatiblePath(
        "/edge/tenants/550e8400-e29b-41d4-a716-446655440000",
      ),
    ).toBe(false);
    expect(
      isWorkspaceCompatiblePath(
        "/edge/subscriptions/550e8400-e29b-41d4-a716-446655440000",
      ),
    ).toBe(false);
  });

  it("flags vertical products for rewrite", () => {
    expect(isVerticalProductsPath("/edge/verticals/abc/products")).toBe(true);
    expect(isWorkspaceCompatiblePath("/edge/verticals/abc/products")).toBe(
      false,
    );
  });

  it("treats prefixed workspace URLs as incompatible for silent stay", () => {
    expect(
      isWorkspaceCompatiblePath("/edge/workspaces/abc/tenants"),
    ).toBe(false);
  });
});

describe("workspace prefixed deep links (D-03 phased)", () => {
  it("parses prefixed paths", () => {
    expect(parseWorkspacePrefixedPath("/edge/workspaces/v1")).toEqual({
      verticalId: "v1",
      restPath: "/edge/workspace",
    });
    expect(parseWorkspacePrefixedPath("/edge/workspaces/v1/tenants")).toEqual({
      verticalId: "v1",
      restPath: "/edge/tenants",
    });
  });

  it("resolves slug aliases to flat routes", () => {
    expect(resolveWorkspacePrefixedTarget("v1", undefined)).toBe(
      "/edge/workspace",
    );
    expect(resolveWorkspacePrefixedTarget("v1", ["tenants"])).toBe(
      "/edge/tenants",
    );
    expect(resolveWorkspacePrefixedTarget("v1", ["products"])).toBe(
      "/edge/verticals/v1/products",
    );
    expect(resolveWorkspacePrefixedTarget("v1", ["configuration"])).toBe(
      "/edge/workspace/configuration",
    );
    expect(resolveWorkspacePrefixedTarget("v1", ["security"])).toBe(
      "/edge/security",
    );
  });

  it("builds shareable prefixed paths from flat routes", () => {
    expect(toWorkspacePrefixedPath("v1", "/edge/tenants")).toBe(
      "/edge/workspaces/v1/tenants",
    );
    expect(toWorkspacePrefixedPath("v1", "/edge/workspace")).toBe(
      "/edge/workspaces/v1",
    );
    expect(toWorkspacePrefixedPath("v1", "/edge/security")).toBeNull();
    expect(
      toWorkspacePrefixedPath("v1", "/edge/verticals/other/products"),
    ).toBe("/edge/workspaces/v1/products");
  });
});
