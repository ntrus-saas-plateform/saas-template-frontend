import { afterEach, describe, expect, it, vi } from "vitest";
import { createBffAuthSessionHandlers } from "./bff-client";

describe("BFF auth client", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("starts Edge Keycloak login directly without the intermediate sign-in page", async () => {
    const assign = vi.fn();
    vi.stubGlobal("window", { location: { assign } });

    await createBffAuthSessionHandlers().login();

    expect(assign).toHaveBeenCalledWith(
      "/api/edge-auth/login?next=%2Fedge",
    );
  });
});
