# UX-03 — Remaining Gaps

Blocked / deferred only. Do not treat as completed.

| Gap | Why blocked / deferred | Next step |
|-----|------------------------|-----------|
| Dedicated global search service | No ecosystem search API beyond route CMD+K | Backend search contract |
| Full commercial BI charts | Avoid decorative charts; overviews already in module pages | Wire charts only with typed analytics series |
| Deep rewrite of billing/sales/commercial studios | Already functional API studios; high churn risk | Incremental DataTable migration (UX-02 continuation) |
| Incident write/update workflows | Ops module is primarily read + limited mutations | Confirm BE write contracts before UI |
| Cross-currency revenue rollups | No authoritative conversion methodology in FE | Backend aggregation with currency rules |
| Vertical status distribution at huge scale | Client scan capped at 20×100 | Dedicated aggregation API |
| Subscription recognized revenue | P6 recognition engine | Already shown as not reported |
| Ops SLO burn-rate charts | No burn-rate time-series API | Metrics backend |
| Audit date/type server filters | `listAuditEvents` lacks those query params | Extend BE contract |
| E2E dashboard against live API | Requires authenticated env | Playwright with auth fixtures |
