# 05 — Corrective Remediation Log

| Finding | Correction | Files | Regression | Status |
|---------|------------|-------|------------|--------|
| F-AUD-001 | Pass `verticalId` on workspace + header alert fetches | `edge-workspace-dashboard.tsx`, `edge-top-bar.tsx` | `edge-workspace-dashboard.test.tsx` expects `verticalId` | Done |
| F-AUD-002 | Add `activeVerticalId` to billing secondary queryKeys | `billing/page.tsx` | `workspace-query-isolation.test.ts` | Done |
| F-AUD-003 | Scope revenue/business queryKeys + client `verticalId` params | `edge-revenue-module.tsx`, `lib/api/edge.ts` | isolation test shapes | Done |
| F-AUD-004 | Scope TM secondary queryKeys | `edge-tenant-management-module.tsx` | isolation test | Done |
| F-AUD-005 | Marketing product picker passes `verticalId` | `marketing/page.tsx` | — | Done |
| F-AUD-006–008 | Document BE schema/controller gaps | `09-REMAINING-GAPS…` | n/a | Partially closed below |
| F-03 runtime card | Show per-vertical probe, not platform BB | `edge-workspace-dashboard.tsx` | dashboard test | Done |
| P1-04 billing sub picker | Pass `verticalId` to `listSubscriptions` | `billing/page.tsx` | — | Done |
| P1-01 trials | BE+FE `verticalId` via product→vertical | subscription controller/repo + FE | — | Done |
| P1-02/03 credit-notes & collections | BE+FE `verticalId` via billing account → commercial account | billing controller/repo + FE | — | Done |
| P2-02 metrics defs | FE passes `verticalId` | `edge.ts` + revenue module | — | Done |
| P2 disputes | BE+FE `verticalId` via billing account → commercial account | `billing.controller` / `pg-billing.repository` + `billing/page.tsx` | isolation keys | Done |
| F-AUD-009 nav dual-highlight | Distinct `?section=accounts` / `?section=pipeline`; `isNavHrefActive` + pathname-only managed hrefs | `nav-registry.ts`, `edge-shell.tsx`, `edge-command-menu.tsx`, Suspense layout | `nav-registry.test.ts` | Done |
| F-AUD-008 business alerts/reports | Migration `149` `vertical_id` + list/create dual-mode; evaluate inherits policy vertical | `149_…sql`, `pg-revenue.repository`, revenue use-cases/DTOs, FE `edge.ts` | `revenue.use-cases.spec.ts` | Done |

## Follow-up from audit agents

Incorporated findings from [Audit workspace identity isolation](1a921702-88eb-4400-9f9e-6049ea191d30) and [Audit module scoping gaps](c13857e0-2f0e-4bab-96e8-f9b715e6262b).

## Finalize wave evidence (2026-11-23) — alerts/reports follow-on locked

| Check | Result |
|-------|--------|
| BE `npx tsc --noEmit -p tsconfig.json` | Pass (0) |
| BE `vitest` revenue dual-mode specs | **15** Pass |
| FE `npx tsc --noEmit` | Pass (0) |
| FE `npx vitest run` | **57 files / 267 tests** Pass |
| FE `pnpm build` | Pass (0) |

## Non-actions (intentional)

- No fake endpoints or simulated payment success.
- No discarding of dirty working tree.
- No parallel CRM/billing domain rebuild.
- Recon runs stay platform-wide (no vertical column).
- Full auth Playwright switch / workflows A–F / a11y / lint debt deferred (see `09`).
