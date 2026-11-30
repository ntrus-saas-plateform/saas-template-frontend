import { test, expect } from "@playwright/test";
import { edgeAuthEnabled, edgeAuthSkipReason } from "./fixtures/edge-auth";

/**
 * UX-05-AUDIT — cross-workspace isolation for Work Hub (UX05-T01/T02/T03/T12).
 * Auth-gated deep asserts require EDGE_E2E_AUTH=1.
 * Optional: EDGE_E2E_VERTICAL_B for dual-workspace soft switch coverage.
 */
const FAKE_VERTICAL = "00000000-0000-4000-8000-000000000001";
const verticalB = process.env.EDGE_E2E_VERTICAL_B?.trim() || "";

test.describe("Okapi Edge Work Hub isolation (UX-05)", () => {
  test("anonymous Work Hub gate (UX05-T16)", async ({ page }) => {
    await page.goto("/edge/work?section=approvals");
    await expect(
      page.getByRole("button", { name: /sign in to okapi edge/i }),
    ).toBeVisible({ timeout: 15_000 });
  });

  test("unauthenticated scoped Work Hub APIs are denied (UX05-T03)", async ({
    request,
  }) => {
    const paths = [
      `/api/edge-backend/workflows?verticalId=${FAKE_VERTICAL}&limit=5`,
      `/api/edge-backend/workflows/${FAKE_VERTICAL}/checkpoints`,
      `/api/edge-backend/workflows/${FAKE_VERTICAL}/compensations`,
      `/api/edge-backend/workflow-tasks?verticalId=${FAKE_VERTICAL}&dueBefore=${encodeURIComponent(new Date().toISOString())}`,
      `/api/edge-backend/sales/approvals?verticalId=${FAKE_VERTICAL}`,
      `/api/edge-backend/operations/exceptions?verticalId=${FAKE_VERTICAL}`,
      `/api/edge-backend/operations/changes?verticalId=${FAKE_VERTICAL}`,
      `/api/edge-backend/operations/tasks?verticalId=${FAKE_VERTICAL}&teamOnly=true`,
      `/api/edge-backend/operations/alerts?verticalId=${FAKE_VERTICAL}`,
      `/api/edge-backend/tenant-management/exceptions?verticalId=${FAKE_VERTICAL}`,
      `/api/edge-backend/subscriptions/approvals?verticalId=${FAKE_VERTICAL}`,
    ];
    for (const path of paths) {
      const res = await request.get(path);
      expect([401, 403], path).toContain(res.status());
    }
  });

  test("unauthenticated mutations are denied (UX05-T08/T14)", async ({
    request,
  }) => {
    const posts = [
      {
        path: `/api/edge-backend/sales/approvals/${FAKE_VERTICAL}/decision`,
        data: { decision: "APPROVED" },
      },
      {
        path: `/api/edge-backend/workflows/${FAKE_VERTICAL}/retry`,
        data: {},
      },
      {
        path: `/api/edge-backend/operations/alerts/${FAKE_VERTICAL}/acknowledge`,
        data: {},
      },
    ];
    for (const { path, data } of posts) {
      const res = await request.post(path, {
        data,
        headers: { "Content-Type": "application/json" },
      });
      expect([401, 403], path).toContain(res.status());
    }
  });

  test("authenticated Work Hub lists carry verticalId in workspace (UX05-T02/T12)", async ({
    page,
  }) => {
    test.skip(!edgeAuthEnabled, edgeAuthSkipReason());
    const scoped: string[] = [];
    page.on("request", (req) => {
      const url = req.url();
      if (
        /\/(workflows|workflow-tasks|sales\/approvals|operations\/(alerts|exceptions|changes|tasks)|subscriptions\/approvals)/.test(
          url,
        )
      ) {
        scoped.push(url);
      }
    });

    await page.goto("/edge/work?section=workflows");
    await expect(page.getByTestId("work-workflows")).toBeVisible({
      timeout: 30_000,
    });
    await page.goto("/edge/work?section=actions");
    await expect(page.getByTestId("work-assignment-filter")).toBeVisible({
      timeout: 20_000,
    });
    await expect(
      page.getByRole("button", { name: /team assigned/i }),
    ).toBeVisible();
    await page.goto("/edge/work?section=approvals");
    await expect(page.getByTestId("work-approvals")).toBeVisible({
      timeout: 20_000,
    });
    await page.goto("/edge/work?section=notifications");
    await expect(page.getByTestId("work-notifications")).toBeVisible({
      timeout: 20_000,
    });
    await page.waitForTimeout(1500);

    if (scoped.length > 0) {
      expect(scoped.some((u) => /verticalId=/.test(u))).toBeTruthy();
    }
  });

  test("authenticated optional second vertical soft-switch (UX05-T01/T04)", async ({
    page,
  }) => {
    test.skip(!edgeAuthEnabled, edgeAuthSkipReason());
    test.skip(
      !verticalB,
      "Set EDGE_E2E_VERTICAL_B to exercise dual-workspace soft switch",
    );

    const urls: string[] = [];
    page.on("request", (req) => {
      if (req.url().includes("/operations/alerts")) urls.push(req.url());
    });

    await page.goto(`/edge/workspaces/${verticalB}/work?section=notifications`);
    await page.waitForTimeout(2000);
    if (urls.length > 0) {
      expect(urls.some((u) => u.includes(`verticalId=${verticalB}`))).toBeTruthy();
    }
  });
});
