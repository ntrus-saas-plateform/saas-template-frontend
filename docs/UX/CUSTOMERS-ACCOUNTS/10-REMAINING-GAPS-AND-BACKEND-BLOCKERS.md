# 10 — Remaining Gaps and Backend Blockers

## Finalize note

Customers & Accounts **locked** 2026-11-23 — see `09` / `11`. Rows below are deferred follow-ons only — **P0/P1 = 0**.

| Priority | Gap | Owner | Next action |
|----------|-----|-------|-------------|
| P2 | Formal async import pipeline | Sales platform | Needs validated import contract + async job UI |
| P3 | Formal a11y certificate | UX | Practices applied; external audit |
| P3 | Live dual-workspace E2E credentials in CI | FE QA / CI | Specs shipped; needs `EDGE_E2E_AUTH` |
| Ops | Communication history provider | CX | Wire when messaging SoT exists |

## Closed in this program

| Gap | Resolution |
|-----|------------|
| P0 workspace isolation on get/update/timeline/duplicates | `resolveScopedVerticalId` + not-found cross-scope |
| Directory as Sales-only stub | `/edge/customers` module + Account 360 |
| Create without vertical stamp | Workspace `verticalId` on create |
| Missing `updateSalesAccount` client | Added + edit form |
| Owner UUID-only UX | Administrators picker |
| Unassigned client-only filter | BE `unassignedOnly` |
| Export / saved views / bulk assign | Wired to existing P4 platform APIs |
| Primary contact | `POST /contacts/:id/roles` `isPrimary` |

Do not invent a second customer database or merge Identity / tenant IAM into this module.
