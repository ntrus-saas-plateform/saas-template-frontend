import { test, expect, type Page } from "@playwright/test";
import {
  edgeAuthEnabled,
  edgeAuthSkipReason,
} from "./fixtures/edge-auth";

/**
 * Phase 7 — Edge studio smoke (sidebar section navigation).
 *
 * Anonymous: deep-link `?section=` URLs still hit EdgeAuthGate (sign-in).
 * Authenticated (EDGE_E2E_AUTH=1 + chromium-edge-auth): shell + nested sidebar
 * section links + settled work zone (loading cleared → empty/error/forbidden/content).
 */

const STUDIO_SECTION_PATHS = [
  {
    name: "sales pipeline",
    path: "/edge/sales?section=pipeline",
    sectionLabel: /^pipeline$/i,
  },
  {
    name: "operations incidents",
    path: "/edge/operations?section=incidents",
    sectionLabel: /^incidents$/i,
  },
  {
    name: "billing accounts",
    path: "/edge/billing?section=accounts",
    sectionLabel: /^accounts$/i,
  },
  {
    name: "backends registry",
    path: "/edge/backends?section=registry",
    sectionLabel: /^registry$/i,
  },
  {
    name: "administrators directory",
    path: "/edge/administrators?section=directory",
    sectionLabel: /^directory$/i,
  },
  {
    name: "security sessions",
    path: "/edge/security?section=sessions",
    sectionLabel: /^sessions$/i,
  },
] as const;

async function expectAnonymousSignInGate(page: Page, path: string) {
  await page.goto(path);
  await expect(
    page.getByRole("heading", { name: /okapi edge/i }),
  ).toBeVisible({ timeout: 15_000 });
  await expect(
    page.getByRole("button", { name: /sign in to okapi edge/i }),
  ).toBeVisible();
  await expect(page.locator("[data-studio-shell]")).toHaveCount(0);
  await expect(page.getByText(/current organization/i)).toHaveCount(0);
}

async function expectStudioSectionNavigation(
  page: Page,
  path: string,
  sectionLabel: RegExp,
) {
  await page.goto(path);
  await expect(page.locator("[data-studio-shell]")).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByTestId("edge-studio-section-nav")).toBeVisible();
  await expect(page.getByTestId("edge-studio-main")).toBeVisible();

  const sectionLink = page
    .getByTestId("edge-studio-section-nav")
    .getByRole("link", { name: sectionLabel });
  await expect(sectionLink).toHaveAttribute("aria-current", "page");
  if (path.startsWith("/edge/operations")) {
    const sidebar = page.getByRole("complementary");
    await expect(
      sidebar.getByRole("link", { name: "Operations", exact: true }),
    ).toHaveCount(1);
    await expect(
      sidebar.getByRole("button", {
        name: "Collapse Operations navigation",
      }),
    ).toBeVisible();
  }
  await expect(
    page.getByTestId("edge-studio-main").getByTestId("edge-studio-section-nav"),
  ).toHaveCount(0);

  // Work zone settles out of EdgeLoadingState (aria-busy) into empty/error/forbidden/content.
  await expect(
    page.getByTestId("edge-studio-main").locator('[aria-busy="true"]'),
  ).toHaveCount(0, { timeout: 25_000 });
}

test.describe("Okapi Edge studio smoke (anonymous section deep-links)", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(
      testInfo.project.name === "chromium-edge-auth",
      "Anonymous sign-in gate is only checkable without a stored session",
    );
  });

  for (const row of STUDIO_SECTION_PATHS) {
    test(`anonymous ${row.name} shows Edge sign-in gate`, async ({ page }) => {
      await expectAnonymousSignInGate(page, row.path);
    });
  }
});

test.describe("Okapi Edge studio smoke (authenticated sidebar sections)", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(!edgeAuthEnabled, edgeAuthSkipReason());
    test.skip(
      testInfo.project.name !== "chromium-edge-auth",
      "Authenticated studio navigation runs only on chromium-edge-auth project",
    );
  });

  for (const row of STUDIO_SECTION_PATHS) {
    test(`auth ${row.name} renders studio shell + active sidebar section`, async ({
      page,
    }) => {
      await expectStudioSectionNavigation(page, row.path, row.sectionLabel);
    });
  }

  test("auth tenants navigation combines the route and its section toggle", async ({
    page,
  }) => {
    await page.goto("/edge/tenants");

    const sidebar = page.getByRole("complementary");
    await expect(
      sidebar.getByRole("link", { name: "Tenant Management", exact: true }),
    ).toHaveAttribute("href", "/edge/tenants");
    await expect(
      sidebar.getByRole("button", { name: "Collapse Tenants navigation" }),
    ).toBeVisible();
    await expect(
      sidebar.getByRole("button", { name: "Tenants", exact: true }),
    ).toHaveCount(0);
  });
});
