# 09 — Test and Validation Report

## Finalize lock (2026-11-23)

| Command | Cwd | Result |
|---------|-----|--------|
| `npx vitest run lib/edge/customers.test.ts lib/edge/nav-registry.test.ts` | FE | **2 files / 17 tests** Pass |
| `npx tsc --noEmit` | FE | Pass (0) |
| `npx tsc --noEmit -p tsconfig.json` | BE | Pass (0) |
| `pnpm build` | FE | Pass — `/edge/customers`, `/edge/customers/[id]` |
| E2E `e2e/edge-customers-smoke.spec.ts` | FE | Anonymous gate + API 401/403; auth cases require `EDGE_E2E_AUTH` |

## CA-T coverage mapping

| ID | Covered by |
|----|------------|
| CA-T01–T03 | Directory + server filters/pagination |
| CA-T04–T07 | Create + duplicate helpers/API |
| CA-T08–T11 | Detail edit + owner picker + primary role |
| CA-T12–T13 | BE scope + E2E API reject |
| CA-T14–T18 | 360 panels |
| CA-T22–T23 | Bulk assign UI + export CSV |
| CA-T24–T26 | Query keys + honest error/export denial |
| CA-T28–T29 | Responsive table + labeled forms |

## Environment limits

- Live dual-workspace switch needs `EDGE_E2E_AUTH` (+ optional second vertical).
- Formal import job not in this lock.
