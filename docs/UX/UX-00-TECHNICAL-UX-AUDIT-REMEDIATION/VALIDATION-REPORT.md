# UX-00 Validation Report

**Date:** 2026-11-23 · **Repos:** `saas-template-frontend` + `saas-templates-backend` · **Branch:** `feature/console`

## Commands executed

| Check | Command | Result |
|---|---|---|
| TypeScript | `pnpm exec tsc --noEmit -p tsconfig.json` (FE) | **PASS** exit 0 |
| Unit tests | `pnpm exec vitest run` (5 files: route-policy, resolve-active-vertical, alert-deep-link, context-mode-banner, runtime-status) | **PASS** 5 files / **23** tests |
| ESLint | scoped to remediations (`edge-shell`, `edge-command-menu`, `edge-platform-provider`, `nav-registry`, `workspace-route-policy`) | **PASS** exit 0 |
| Backend lint | `pnpm exec oxlint …/workspaces.controller.ts` | **PASS** exit 0 |
| Full `next build` | not run this pass | **SKIPPED** — prior wave green; CI recommended |
| E2E / device a11y | Playwright / manual WCAG lab | **NOT VERIFIED** this pass |

## Remediation spot-checks (code)

| Scenario | Evidence |
|---|---|
| Workspace chrome hides Platform dupes | `workspaceManagedHrefs` filter in shell + command menu |
| Prefixed deep-link switch remaps | `resolveWorkspacePrefixedTarget` in provider switch path |
| Invalid / inaccessible workspace | no silent fallback (provider exit / clear) |
| Console error recovery | `(edge-console)/error.tsx` |
| Workspaces API | Auth + Permission only; **no** OptionalWorkspaceGuard (by design) |
| Runtime unknown ≠ healthy | runtime-status + BE redaction patterns (prior + re-verified) |

## Residual / blockers

1. Full URL SoT migration beyond D-03 aliases — product decision.
2. Breadcrumbs may still show UUID/Detail for some deep routes.
3. Mobile drawer focus/scroll + WCAG lab — manual / E2E pending.
4. `next build` + full Playwright suite — recommend CI gate before merge.
