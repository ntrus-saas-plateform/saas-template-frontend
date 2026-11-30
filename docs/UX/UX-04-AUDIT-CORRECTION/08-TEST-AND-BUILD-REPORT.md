# 08 — Test and Build Report

## Isolation pack (during remediation)

```
npx vitest run lib/edge/workspace-query-isolation.test.ts \
  components/edge/workspace-console/edge-workspace-dashboard.test.ts \
  providers/edge-platform-provider.workspace.test.ts \
  lib/edge/resolve-active-vertical.test.ts \
  lib/edge/workspace-route-policy.test.ts
```

**Result:** 5 files / **18 tests** Pass

## Targeted nav / dashboard pack (finalize)

```
npx vitest run lib/edge/nav-registry.test.ts \
  lib/edge/workspace-query-isolation.test.ts \
  components/edge/workspace-console/edge-workspace-dashboard.test.ts
```

**Result:** Pass (incl. `isNavHrefActive` section discrimination)

## Full close validation — alerts/reports follow-on (2026-11-23)

| Command | Result |
|---------|--------|
| BE `npx tsc --noEmit -p tsconfig.json` | Pass (0) |
| BE `vitest` `revenue.use-cases.spec.ts` | **15 tests** Pass (verticalId list + evaluate inheritance) |
| FE `npx tsc --noEmit` | Pass (0) |
| FE `npx vitest run` | **57 files / 267 tests** Pass |
| FE `pnpm build` | Pass (0) |
| FE `pnpm lint` | **Fail (pre-existing)** — repo-wide ESLint debt; none introduced by audit remediation files |

## New / updated tests

- `lib/edge/workspace-query-isolation.test.ts` (new)
- `lib/edge/nav-registry.test.ts` — `isNavHrefActive` for `?section=accounts` / `?section=pipeline`
- `edge-workspace-dashboard.test.tsx` — asserts alerts + provisioning stats `verticalId`
- BE `revenue.use-cases.spec.ts` — business alerts/reports dual-mode + evaluate vertical inheritance
- `e2e/edge-workspace-isolation.spec.ts` — anonymous gate + auth-gated scaffold

## Notes

- Vitest count: 57 / **267**.
- Concurrent `tsc` + `next build` can fail on generated `.next/types/validator.ts` — not an application source defect; sequential re-run Pass.
- Apply migration `149_edge_p11_business_alerts_reports_vertical.sql` before relying on workspace-scoped alert/report bodies in deployed envs.
