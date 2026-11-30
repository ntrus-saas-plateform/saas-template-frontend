# UX-01 — Validation Report

## Automated checks executed

| Check | Command | Result |
|-------|---------|--------|
| TypeScript | `pnpm exec tsc --noEmit` | Pass (exit 0) |
| Unit/integration | `pnpm test` (vitest) | Pass — see counts below |
| Production build | `pnpm build` | Pass (exit 0) |

## Vitest (full suite)

Observed run (`pnpm test`):

- **Test Files:** 50 passed (50)
- **Tests:** 240 passed (240)
- Includes new: `lib/edge/route-crumbs.test.ts`, `lib/edge/nav-registry.test.ts`
- Also green: resolve-active-vertical, workspace-route-policy, runtime-status, edge-context-mode-banner, module suites

## Build

`pnpm build` completed with exit code 0 (Next.js production compile).

## Manual / behavioral coverage mapped

| Requirement | How verified |
|-------------|--------------|
| Global Console navigation IA | nav-registry groups + shell composition |
| Active / nested route highlighting | existing `itemIsActive` + multi-expand open state |
| Workspace navigation | `EDGE_WORKSPACE_GROUPS` + twin suppression |
| Workspace switching lifecycle | provider validating→switching→synchronizing |
| Switching failure / invalid workspace | local validation + error status + toast/dismiss |
| Cache isolation | `clearWorkspaceScopedCaches` on switch/exit |
| Command Menu ⌘/Ctrl+K | existing handler retained |
| Permission-aware menus | `hasAnyEdgePermission` + `filterCreateActions` |
| Breadcrumb resolution | `crumbsFromPath` unit tests |
| Action center scope | create menu filters by chromeMode |
| Runtime status | separate BB chip vs ops health; workspace label when scoped |
| Notifications deep links | `resolveOperationalAlertHref` |
| Docs URL | localhost blocked; unavailable state when unset |
| Mobile nav | drawer + focus trap + body scroll lock (existing) |

## Accessibility

Targeted improvements (semantic nav, aria-expanded sections, aria-busy main, labels/tooltips, focus trap on mobile drawer). **No WCAG certification claimed.**

## Remaining gaps

- Dedicated RTL suite for shell/topbar/command menu interactions not added (logic covered via registry/crumbs/provider contracts + existing module mocks).
- Visual tablet/mobile QA requires interactive browser session with auth.
