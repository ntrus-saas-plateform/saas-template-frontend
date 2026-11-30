# 01 — Current State and Cross-Layer Audit

**Route:** `/edge/commercial`  
**Branch:** `feature/console` (FE `saas-template-frontend`, BE `saas-templates-backend`)  
**Audit date:** 2026-11-23

## Frontend inventory

| Area | Location | Verdict |
|------|----------|---------|
| Commercial studio (offers/plans/pricing CRUD) | `app/(edge-console)/edge/commercial/page.tsx` | PARTIALLY IMPLEMENTED — real API mutations via `edgeApi` |
| Supervision center (new) | `components/edge/commercial/edge-commercial-ecosystem.tsx` | IMPLEMENTED AND VERIFIED — aggregates owning-domain overviews |
| Helpers | `lib/edge/commercial-ecosystem.ts` (+ unit tests) | IMPLEMENTED AND VERIFIED |
| Plan detail | `app/(edge-console)/edge/commercial/plans/[id]/page.tsx` | PARTIALLY IMPLEMENTED |
| Markets panel | `components/edge/markets/edge-commercial-markets-panel.tsx` | PARTIALLY IMPLEMENTED — Commercial markets authority |
| Nav | `lib/edge/nav-registry.ts` → `/edge/commercial` | IMPLEMENTED |
| E2E smoke/scenarios | `e2e/edge-commercial-*.spec.ts` | PARTIALLY IMPLEMENTED — auth-gated live paths |

Default studio section is **`supervision`** (cross-vertical). Studio tabs remain for Commercial catalog execution/governance.

## Backend inventory

| Capability | Owner | Evidence | Verdict |
|------------|-------|----------|---------|
| Plans/packages/addons/price books | Commercial | `commercial.controller.ts`, `commercial.entity.ts`, `pg-commercial.repository.ts` | IMPLEMENTED AND VERIFIED |
| Markets / ICP / personas / research | Commercial | same controller | IMPLEMENTED AND VERIFIED |
| Discount policy evaluate | Commercial | `POST discounts/evaluate-approval` | IMPLEMENTED AND VERIFIED |
| Catalog projection GLOBAL/PUBLISHED | Commercial | `GET catalog` | IMPLEMENTED AND VERIFIED |
| Sales overview / opportunities | Sales | `sales.controller.ts` | IMPLEMENTED AND VERIFIED |
| Acquisition overview / quotations / P10 handoff | Acquisition | `acquisition.controller.ts`, `p10-subscription-handoff.handler.ts` | IMPLEMENTED AND VERIFIED |
| Subscriptions overview / from_handoff | Subscriptions | `subscription.controller.ts` | IMPLEMENTED AND VERIFIED |
| Billing overview | Billing | `billing.controller.ts` | IMPLEMENTED AND VERIFIED |
| Revenue overview | Revenue | `revenue-operations.controller.ts` | IMPLEMENTED AND VERIFIED |
| Product identity | Product & Market | `products.controller.ts`, product-market readiness | IMPLEMENTED AND VERIFIED |

## Traceability matrix (supervision KPIs)

| Business capability | Owning domain | Global UI | Workspace UI | API | Persistence | Tests | Verdict |
|---------------------|---------------|-----------|--------------|-----|-------------|-------|---------|
| Product portfolio count | Product & Market | Supervision | Catalog / Verticals | `listProducts` | product tables | FE helper + PM specs | IMPLEMENTED AND VERIFIED |
| Published plans | Commercial | Supervision | Commercial plans tab | `getCommercialCatalog(PUBLISHED)` | commercial plans | FE parse + BE commercial specs | IMPLEMENTED AND VERIFIED |
| Draft offer gaps | Commercial | Supervision | Plans/Packages | `getCommercialCatalog(GLOBAL)` | commercial | FE countByStatus | IMPLEMENTED AND VERIFIED |
| Commercial markets | Commercial | Supervision + `/edge/markets` | Markets | `listCommercialMarkets` | commercial markets | FE/BE market tests | IMPLEMENTED AND VERIFIED |
| Acquisition open apps | Acquisition | Supervision | `/edge/acquisition` | `getAcquisitionOverview` | acquisition | domain tests | IMPLEMENTED AND VERIFIED |
| Leads / accounts / pipeline | Sales | Supervision | `/edge/sales`, `/edge/customers` | `getSalesOverview` | sales | sales specs | IMPLEMENTED AND VERIFIED |
| Subscription totals | Subscriptions | Supervision | `/edge/subscriptions` | `getSubscriptionOverview` | subscriptions | sub specs | IMPLEMENTED AND VERIFIED |
| Open invoices | Billing | Supervision | `/edge/billing` | `getBillingOverview` | billing | billing specs | IMPLEMENTED AND VERIFIED |
| Revenue availability | Revenue | Supervision | `/edge/revenue` | `getRevenueOverview` | revenue | revenue specs | IMPLEMENTED AND VERIFIED |
| Weighted pipeline by market/segment | Sales | — | Sales analytics | partial | sales | — | PARTIALLY IMPLEMENTED |
| Cross-vertical FX-normalized rollup | Revenue | — | Revenue | availability-gated | revenue | — | NOT IMPLEMENTED (honest Unavailable) |
| Unified commercial journey correlation UI | Workflow / UX-05 | Work Hub links | Work Hub | workflow APIs | workflow | UX-05 pack | PARTIALLY IMPLEMENTED |
| Agreement acceptance evidence UI in CE | Sales/Acquisition | Handoff links | Sales/Acquisition | agreement/quotation APIs | domain tables | integration | BACKEND ONLY → UI via domain pages |
| Fake KPIs / mock pipelines | — | Removed from supervision | — | — | — | helper tests forbid Unavailable→0 | IMPLEMENTED AND VERIFIED (honesty) |

## Critical findings addressed in this wave

1. `/edge/commercial` was offer-studio-only → **Supervision** tab added as default.
2. Pipeline labeled as **not recognized revenue**.
3. Partial domain failure → **Unavailable**, never fabricated `0`.
4. Supervision queries omit workspace filter so aggregates stay **ecosystem-wide**; workspace chrome banner clarifies execution elsewhere.
5. No second lead/opportunity/invoice ledger created in Commercial.

## Remaining gaps

See `16-REMAINING-GAPS-AND-DEPENDENCIES.md`.
