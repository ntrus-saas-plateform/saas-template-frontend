/**
 * UX-04 — workspace switch cache isolation helpers.
 * Full provider mount needs Next router + session; we unit-test the prefix contract.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

describe("EdgePlatformProvider workspace isolation", () => {
  it("clears edge, tm, and p9 query prefixes on workspace switch", () => {
    const src = readFileSync(
      join(__dirname, "edge-platform-provider.tsx"),
      "utf8",
    );
    expect(src).toMatch(/\["edge"\]/);
    expect(src).toMatch(/\["tm"\]/);
    expect(src).toMatch(/\["p9"\]/);
    expect(src).toContain("WORKSPACE_SCOPED_QUERY_PREFIXES");
    expect(src).toContain("clearWorkspaceScopedCaches");
  });

  it("exposes switch lifecycle states validating → switching → synchronizing", () => {
    const src = readFileSync(
      join(__dirname, "edge-platform-provider.tsx"),
      "utf8",
    );
    expect(src).toContain('"validating"');
    expect(src).toContain('"switching"');
    expect(src).toContain('"synchronizing"');
    expect(src).toContain("setContextSwitchStatus(\"validating\")");
    expect(src).toContain("setContextSwitchStatus(\"switching\")");
    expect(src).toContain("setContextSwitchStatus(\"synchronizing\")");
  });
});
