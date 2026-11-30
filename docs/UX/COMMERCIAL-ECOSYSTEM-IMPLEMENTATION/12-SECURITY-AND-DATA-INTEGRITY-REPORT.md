# 12 — Security and Data Integrity Report

## AuthZ model

- Global **read** and **mutation** remain separate permission families.
- Supervision tiles gate on domain read permissions; missing perm → forbidden/`—` or section omitted.
- Studio tabs require Commercial/pricing permissions; mutations hit guarded backend routes.
- Workspace cannot be used to silently mutate another product’s restricted resources via CE — mutations use existing domain endpoints with server AuthZ.

## Integrity rules verified in this wave

| Rule | Evidence |
|------|----------|
| No second invoice/payment ledger in CE | Aggregation only |
| No second lead DB | Sales/Acquisition overviews only |
| Pipeline ≠ revenue | `pipelineLabel()` + UI copy + unit test |
| Unavailable ≠ 0 | `metricDisplay` + unit test |
| Ecosystem-wide aggregates | Queries omit `activeVerticalId` filter |
| Refresh freshness | Manual refresh timestamp on supervision |

## Residual risks

- Full resource-level quote mutation denial under dual-cred E2E requires `EDGE_E2E_AUTH` (CE-G05).
- Sensitive negotiated terms masking remains owned by Sales/Commercial DTOs — CE does not render quote line items on supervision.
