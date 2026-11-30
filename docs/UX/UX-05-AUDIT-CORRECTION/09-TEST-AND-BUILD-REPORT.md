# 09 — Test and Build Report

## Finalize lock (2026-11-23 — post saga/team/ops-verticalId wave)

| Command | Cwd | Result |
|---------|-----|--------|
| `npx tsc --noEmit -p tsconfig.json` | BE | Pass (0) |
| `npx tsc --noEmit` | FE | Pass (0) |
| `npx vitest run` | FE | **60 files / 280 tests** Pass |
| `pnpm build` | FE | Pass (`/edge/work` in route table) |
| `pnpm lint` | FE | Pre-existing debt (not pass gate) |

## Coverage

- Helpers: timeline, overdue, executionContext keys, unwrap, filters
- Isolation query-key shapes (`work-hub-isolation.test.ts`)
- Hub scoped fetches (`verticalId` on workflows, sales, exceptions, ops tasks)
- Saga inspect: P7 checkpoints + compensations in Work Hub inspector
- Action Center: All / My / Unassigned / Team / Overdue
- E2E: `e2e/edge-work-hub-smoke.spec.ts`, `e2e/edge-work-hub-isolation.spec.ts`

## Environment limits

- Auth dual-workspace deep switch requires `EDGE_E2E_AUTH` (+ optional `EDGE_E2E_VERTICAL_B`)
- Migrations `150` + `151` must be applied for runtime ops-exception vertical semantics
