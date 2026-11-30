# 15 — Test and Build Report

**Date:** 2026-11-23  
**Branch:** `feature/console`

## Unit / helper tests (executed this wave)

| Suite | Result |
|-------|--------|
| BE `product-market.entity.spec.ts` | **5** Pass |
| FE `commercial-ecosystem.test.ts` | **4** Pass |
| FE `product-version-lifecycle.test.ts` | **2** Pass |
| FE `g11-readiness.spec.ts` | **3** Pass |
| FE `product-market-readiness.test.ts` | **2** Pass |

Combined focused wave: **BE 5 + FE 11 = 16** Pass.

## Typecheck

| Project | Command | Result |
|---------|---------|--------|
| Backend | `pnpm exec tsc --noEmit -p tsconfig.build.json` | Pass (exit 0) |
| Frontend | `pnpm exec tsc --noEmit` | Pass (exit 0) after markets unwrap fix |

## Production build

| Project | Result |
|---------|--------|
| Frontend `pnpm build` | Pass (Next.js 16.3.4 Turbopack; includes `/edge/commercial`) |

## Contract / integration / E2E

| Layer | Status |
|-------|--------|
| BE commercial entity / integration specs (pre-existing) | Present under `test/integration/edge-commercial-*.spec.ts` — not re-run full suite this wave |
| FE e2e `edge-commercial-smoke.spec.ts` | Present; anonymous gate covered without live auth |
| Full scenarios 1–40 dual-cred | **Blocked** without `EDGE_E2E_AUTH` (CE-G05) |

## Honesty tests asserted

- Unavailable metrics render `"Unavailable"`, never `"0"`.
- Pipeline label includes “not recognized revenue”.
- Catalog projection parse requires real `plans` array.
