# 12 — Test and Build Report

**Date:** 2026-11-23  
**Branch:** `feature/console`

## Commands and results

| Check | Command | Result |
|-------|---------|--------|
| BE domain | `pnpm exec vitest run src/modules/edge/domain/product-market/product-market.entity.spec.ts src/modules/edge/domain/commercial/commercial.entity.spec.ts` | **18** passed |
| FE helpers/nav | `pnpm exec vitest run lib/edge/product-market-readiness.test.ts lib/edge/product-lifecycle.test.ts lib/edge/market-lifecycle.test.ts lib/edge/nav-registry.test.ts` | **15** passed |
| BE tsc | `pnpm exec tsc --noEmit -p tsconfig.build.json` | **Pass** (0) |
| FE tsc | `pnpm exec tsc --noEmit` | **Pass** (0) |
| FE build | `pnpm build` | **Pass** (0) — `/edge/catalog`, `/edge/verticals`, `/edge/markets`, `/edge/readiness`, `/edge/backends` |

## Scenario coverage (implemented paths)

| Scenario | Evidence |
|----------|----------|
| Create/list products | Catalog + BE products |
| Lifecycle legal transitions | FE helper + BE SM |
| Create market + transition | Markets panel + BE |
| Assessment provenance | sourceRef FE+BE |
| Product×Market evaluate | BE evaluate + FE panel |
| Block approval with blockers | Transition UC + FE hides APPROVED |
| Same-vertical targeting | Upsert UC validation |

## Finalize stamp

Automated checks above executed after Product×Market implementation.
