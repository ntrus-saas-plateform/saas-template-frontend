# 07 — Implementation Report

## Frontend

- `app/(edge-console)/edge/customers/page.tsx`
- `app/(edge-console)/edge/customers/[id]/page.tsx`
- `components/edge/customers/edge-customers-module.tsx`
- `components/edge/customers/edge-customer-detail-module.tsx`
- `lib/edge/customers.ts` (+ test)
- `types/edge-customers.ts`
- `lib/api/edge.ts` — update + expanded create/list
- `lib/edge/nav-registry.ts` — `/edge/customers` + create action
- `lib/edge/route-crumbs.ts`
- `app/(edge-console)/edge/sales/page.tsx` — embeds module

## Backend

- `sales.controller.ts` — `resolveScopedVerticalId` on account/contact endpoints; `unassignedOnly`
- `sales.use-cases.ts` — scoped get/update/timeline/duplicates; create dup check scoped
- `pg-sales.repository.ts` — duplicate candidates filter by `vertical_id`; unassigned owner filter
- `sales-repository.port.ts` — `verticalId` on duplicates; `unassignedOnly` on list

## Gap-coverage wave

- FE: export CSV, saved views, bulk assign results, owner picker, primary contact role
- FE: `e2e/edge-customers-smoke.spec.ts`
- Helpers: CSV, export unwrap, bulk summary, saved-view filters

## Finalize

Locked 2026-11-23 — verdict `11` **PASS WITH REMAINING GAPS** (P0/P1 = 0). Evidence in `09`.
