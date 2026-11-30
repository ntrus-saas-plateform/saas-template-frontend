# 09 — Remaining Gaps

| Priority | Gap | Notes |
|----------|-----|-------|
| P2 | Full auth Playwright dual-workspace switch matrix | Requires `EDGE_E2E_AUTH` credentials in CI; smoke + section coverage shipped |
| P3 | P9 operational exceptions vertical column | No `service_id`/`vertical_id` on `edge_p9_operational_exceptions` — cannot SQL-scope without schema |
| P3 | Formal WCAG certification | A11y practices applied on Work Hub (labels, captions, regions); no formal audit certificate |
| P3 | Repo-wide lint debt | Pre-existing; not introduced by UX-05 |

## Closed (complete wave)

| Gap | Resolution |
|-----|------------|
| Cross-domain journey visibility | Journeys section templates + Monitor/Open domain links |
| Correlation timeline | Composed from steps + history + related subscription/provisioning links |
| Provisioning recovery coordination | Recovery ops list + authorized `retryWorkflow` on failed instances |
| Exception resolution actions | Flag expired ops, expire tenant exceptions, resolve recon (permission-gated) |
| Command shortcuts | CMD+K Work Hub group (`WORK_HUB_COMMAND_SHORTCUTS`, includes Workflows) |
| Ops changes/recovery/tasks/deliveries dual-mode | BE repo filters via service→vertical (review fix) |
| Hub `anyAccess` / error-vs-empty | Includes changes/recovery/recon; fetch errors surface `EdgeErrorState` |
| Notification SoT clarity | Edge ops alerts ≠ identity notifications (documented in UI) |
| Workflow vertical filter | BE dual-mode + FE |
| Subscription / ops approvals in hub | Real decision mutations |
| Filters | Status + search on Workflows / Actions |
| E2E smoke | `e2e/edge-work-hub-smoke.spec.ts` (anonymous + auth-gated sections) |

Do not invent a parallel saga engine or merge identity/Edge notification SoTs without a product decision.

## Finalize note

UX-05 complete wave locked 2026-11-23 (see `08` / `10`). Rows above are deferred follow-ons only.
