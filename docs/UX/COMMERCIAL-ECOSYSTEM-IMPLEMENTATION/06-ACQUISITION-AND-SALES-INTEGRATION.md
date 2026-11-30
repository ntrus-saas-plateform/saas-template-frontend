# 06 — Acquisition and Sales Integration

## Principle

Commercial Ecosystem **consumes** Acquisition and Sales overviews. It does **not** store a second lead or opportunity database.

## APIs used by Supervision

| Domain | Client | Fields displayed |
|--------|--------|------------------|
| Acquisition | `edgeApi.getAcquisitionOverview()` | `applicationsOpen` (+ Unavailable on error) |
| Sales | `edgeApi.getSalesOverview()` | `accountsTotal`, `leadsTotal`, `pipelineValue`, `currency` |

## Ownership reminders

- Lead qualification / routing: Acquisition + Sales contracts.
- Opportunity mutations: Sales APIs + workspace AuthZ — global UI only links to `/edge/sales` and `/edge/customers`.
- Pipeline value labeled: `Open pipeline (CCY) — not recognized revenue`.

## Funnel honesty

Stage-by-stage funnel with conversion rates across Acquisition→Sales→Subscription is **partial**: overview counts are shown; a single deduplicated journey funnel chart is deferred (CE-G03) until stable correlation projections exist.
