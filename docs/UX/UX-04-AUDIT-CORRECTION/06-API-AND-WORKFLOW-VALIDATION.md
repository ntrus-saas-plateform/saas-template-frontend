# 06 — API and Workflow Validation

## Dual-mode APIs (omit = platform-wide; set = workspace)

Verified wired: subscription/billing/sales/acquisition/ops overviews; sales CRM lists + orders; billing accounts/payments/invoices; ops alerts/incidents; acquisition major lists + handoffs; provisioning list + **stats**; revenue overview/retention/renewals/forecasts.

## Incomplete body filters (documented)

| API | Gap |
|-----|-----|
| `GET billing/reconciliation/runs` (+ exceptions) | Provider-level; no vertical column — intentional platform-wide |
| Commission plans list | Placeholder / unscoped until product ships list API |

## Closed dual-mode in finalize / prior waves / follow-on

`GET billing/credit-notes`, collections, disputes; `GET subscriptions/trials`; `GET business/alerts` + reports (migration `149`); disputes list via billing account → commercial account.

## Workflows A–F

| Workflow | Evidence-based status |
|----------|----------------------|
| Customer → tenant | Domain APIs exist; FE surfaces linked; **not** fully E2E-automated |
| Subscription lifecycle | P5 pages + mutations; server transitions; trials dual-mode |
| Billing & collections | P6 pages; Unavailable≠0 on overview; collections/disputes dual-mode; recon platform-wide |
| Provisioning recovery | Queue + stats scoped; retry paths BE-gated |
| Renewal / retention | Revenue renewals + retention dual-mode |
| Workspace administration | Memberships via vertical API; invite/role depth limited |

Do not claim E2E PASS without Playwright evidence.
