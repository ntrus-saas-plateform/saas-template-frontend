import { test, expect } from "@playwright/test";
import { edgeAuthEnabled, edgeAuthSkipReason } from "./fixtures/edge-auth";

/**
 * Customers & Accounts — smoke + isolation contracts.
 * Auth-gated flows require EDGE_E2E_AUTH=1.
 */
test.describe("Okapi Edge Customers & Accounts", () => {
  test("anonymous /edge/customers shows Edge sign-in gate", async ({
    page,
  }) => {
    await page.goto("/edge/customers");
    await expect(
      page.getByRole("heading", { name: /okapi edge/i }),
    ).toBeVisible({ timeout: 15_000 });
    await expect(
      page.getByRole("button", { name: /sign in to okapi edge/i }),
    ).toBeVisible();
  });

  test("accounts API without session is rejected", async ({ request }) => {
    const res = await request.get(
      "/api/edge-backend/sales/accounts?limit=5",
    );
    expect([401, 403]).toContain(res.status());
  });

  test("cross-workspace verticalId mismatch is rejected when session present", async ({
    request,
  }) => {
    // Without a real workspace session header this still must not succeed as 200 with data.
    const res = await request.get(
      "/api/edge-backend/sales/accounts?verticalId=00000000-0000-4000-8000-000000000099",
      {
        headers: {
          "x-edge-workspace-session": "invalid-token",
        },
      },
    );
    expect([401, 403]).toContain(res.status());
  });

  test("authenticated directory loads Customers module", async ({ page }) => {
    test.skip(!edgeAuthEnabled, edgeAuthSkipReason());

    await page.goto("/edge/customers");
    await expect(page.getByTestId("edge-customers-module")).toBeVisible({
      timeout: 30_000,
    });
    await expect(
      page.getByRole("heading", { name: /customers & accounts/i }),
    ).toBeVisible();
  });

  test("sales accounts section embeds customers module", async ({ page }) => {
    test.skip(!edgeAuthEnabled, edgeAuthSkipReason());

    await page.goto("/edge/sales?section=accounts");
    await expect(page.getByTestId("edge-customers-module")).toBeVisible({
      timeout: 30_000,
    });
  });
});
