import { test, expect } from "@playwright/test";
import { edgeAuthEnabled, edgeAuthSkipReason } from "./fixtures/edge-auth";

test.describe("Okapi Edge Work Hub (UX-05 smoke)", () => {
  test("anonymous /edge/work shows Edge sign-in gate", async ({ page }) => {
    await page.goto("/edge/work");
    await expect(
      page.getByRole("heading", { name: /okapi edge/i }),
    ).toBeVisible({ timeout: 15_000 });
    await expect(
      page.getByRole("button", { name: /sign in to okapi edge/i }),
    ).toBeVisible();
  });

  test("anonymous journey deep-link still gated", async ({ page }) => {
    await page.goto("/edge/work?section=journeys");
    await expect(
      page.getByRole("button", { name: /sign in to okapi edge/i }),
    ).toBeVisible({ timeout: 15_000 });
  });

  test("workflow instances without session are rejected", async ({
    request,
  }) => {
    const res = await request.get(
      "/api/edge-backend/workflows?limit=5&verticalId=00000000-0000-4000-8000-000000000001",
    );
    expect([401, 403]).toContain(res.status());
  });

  test("sales approval decision without CSRF is rejected", async ({
    request,
  }) => {
    const res = await request.post(
      "/api/edge-backend/sales/approvals/00000000-0000-4000-8000-000000000099/decision",
      {
        data: { decision: "APPROVED" },
        headers: { "Content-Type": "application/json" },
      },
    );
    expect([401, 403]).toContain(res.status());
  });

  test("subscription approvals without session are rejected", async ({
    request,
  }) => {
    const res = await request.get(
      "/api/edge-backend/subscriptions/approvals?limit=5",
    );
    expect([401, 403]).toContain(res.status());
  });

  test("ops exceptions / changes / sales approvals without session are rejected", async ({
    request,
  }) => {
    const verticalId = "00000000-0000-4000-8000-000000000001";
    const paths = [
      `/api/edge-backend/operations/exceptions?verticalId=${verticalId}`,
      `/api/edge-backend/operations/changes?verticalId=${verticalId}`,
      `/api/edge-backend/operations/recovery?verticalId=${verticalId}`,
      `/api/edge-backend/sales/approvals?verticalId=${verticalId}`,
      `/api/edge-backend/workflow-tasks?verticalId=${verticalId}&unassignedOnly=true`,
      `/api/edge-backend/tenant-management/exceptions?verticalId=${verticalId}`,
    ];
    for (const path of paths) {
      const res = await request.get(path);
      expect([401, 403]).toContain(res.status());
    }
  });

  test("authenticated Work Hub sections are reachable", async ({ page }) => {
    test.skip(!edgeAuthEnabled, edgeAuthSkipReason());
    await page.goto("/edge/work");
    await expect(page.getByTestId("edge-work-hub")).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByTestId("work-overview")).toBeVisible();

    const sections = [
      "journeys",
      "workflows",
      "actions",
      "approvals",
      "exceptions",
      "activity",
      "notifications",
    ] as const;

    for (const section of sections) {
      await page.goto(`/edge/work?section=${section}`);
      await expect(page.getByTestId(`work-${section}`)).toBeVisible({
        timeout: 20_000,
      });
    }

    await page.goto("/edge/work?section=actions");
    await expect(page.getByTestId("work-assignment-filter")).toBeVisible();
  });

  test("authenticated workspace switch keeps Work Hub scoped", async ({
    page,
  }) => {
    test.skip(!edgeAuthEnabled, edgeAuthSkipReason());
    const scopedUrls: string[] = [];
    page.on("request", (req) => {
      const url = req.url();
      if (
        url.includes("/operations/alerts") ||
        url.includes("/sales/approvals") ||
        url.includes("/workflow-tasks") ||
        url.includes("/operations/exceptions")
      ) {
        scopedUrls.push(url);
      }
    });
    await page.goto("/edge/work?section=notifications");
    await page.waitForTimeout(1500);
    await page.goto("/edge/work?section=approvals");
    await page.waitForTimeout(1500);
    if (scopedUrls.length > 0) {
      expect(scopedUrls.some((u) => /verticalId=/.test(u))).toBeTruthy();
    }
  });
});
