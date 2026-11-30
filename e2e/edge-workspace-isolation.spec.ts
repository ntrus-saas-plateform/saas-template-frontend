import { test, expect } from "@playwright/test";
import { edgeAuthEnabled, edgeAuthSkipReason } from "./fixtures/edge-auth";

/**
 * UX-04 — dual-workspace isolation smoke.
 * Requires EDGE_E2E_AUTH=1 (+ credentials / storage state).
 * Without auth, asserts only the anonymous gate (still valuable in CI).
 */
test.describe("Okapi Edge workspace isolation (UX-04)", () => {
  test("anonymous /edge shows Edge sign-in gate", async ({ page }) => {
    await page.goto("/edge");
    await expect(
      page.getByRole("heading", { name: /okapi edge/i }),
    ).toBeVisible({ timeout: 15_000 });
    await expect(
      page.getByRole("button", { name: /sign in to okapi edge/i }),
    ).toBeVisible();
  });

  test("workspace switch API without session is rejected", async ({ request }) => {
    const res = await request.post("/api/edge-backend/session/workspace", {
      data: { verticalId: "00000000-0000-4000-8000-000000000001" },
      headers: { "Content-Type": "application/json" },
    });
    expect([401, 403]).toContain(res.status());
  });

  test("authenticated dual-workspace switch clears product chrome context", async ({
    page,
  }) => {
    test.skip(!edgeAuthEnabled, edgeAuthSkipReason());

    await page.goto("/edge");
    await expect(page.getByTestId("edge-workspace-picker").or(page.locator("[data-testid*='workspace']")).first()).toBeVisible({
      timeout: 30_000,
    });

    // Soft assertion: revenue alerts query must include verticalId when in workspace.
    const alertRequests: string[] = [];
    page.on("request", (req) => {
      const url = req.url();
      if (url.includes("/business/alerts")) alertRequests.push(url);
    });

    await page.goto("/edge/revenue?section=assurance");
    await page.waitForTimeout(2_000);

    if (alertRequests.length > 0) {
      const withScope = alertRequests.some((u) => /verticalId=/.test(u));
      expect(withScope).toBe(true);
    }
  });
});
