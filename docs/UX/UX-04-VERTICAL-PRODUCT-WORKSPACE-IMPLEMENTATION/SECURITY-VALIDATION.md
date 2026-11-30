# UX-04 — Security Validation

| Control | Evidence |
|---------|----------|
| Workspace access | Switch validates membership list before API; deactivated/retired blocked locally |
| Server AuthZ | `edgeApi.switchWorkspace` / domain APIs remain authoritative |
| Cache isolation | `removeQueries` for `edge`, `tm`, `p9` on switch/exit |
| Stale chrome | `chromeMode` derived from confirmed `activeVerticalId` only |
| Prefixed deep links | Activate only if vertical in membership; else empty state |
| List body scoping | Domain lists accept optional `verticalId` (omit = platform-wide dual-mode) |
| No secrets | Dashboard does not surface tokens/credentials |
| Financial integrity | Billing KPIs from overview API; no optimistic “paid” |

## Residual

- E2E dual-workspace AuthZ regression not automated.
- Formal WCAG certification out of scope for this mandate.
