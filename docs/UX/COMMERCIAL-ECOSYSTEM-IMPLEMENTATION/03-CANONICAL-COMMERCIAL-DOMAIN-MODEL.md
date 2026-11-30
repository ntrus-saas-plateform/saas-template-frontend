# 03 — Canonical Commercial Domain Model

Mapped to **existing** backend entities (`commercial.entity.ts` + repositories). No parallel shadow models introduced for supervision.

## Portfolio

Cross-vertical portfolio = Product & Market products + Commercial catalog projection (`GET /edge/commercial/catalog?view=`).

Supervision surfaces:

- Catalog product count (Product & Market)
- Commercial markets count
- Published vs draft plans/packages/price books

## Offers and plans

| Concept | Backend model | Notes |
|---------|---------------|-------|
| Package | Commercial package | Capability inclusions |
| Plan | Plan + `PlanTier` | Product/vertical scoped |
| Addon | Addon + plan links | |
| Enterprise template | Enterprise templates | Custom conditions |
| Status | `CommercialOfferStatus` | DRAFT → readiness → PUBLISHED |

## Pricing

| Concept | Backend | Notes |
|---------|---------|-------|
| Price book / entries | price-books + entries | Currency + amount per entry |
| Pricing units / models | pricing-units, pricing-models | |
| Geographic rules | geographic-pricing | |
| Preview | `POST pricing/preview` | Server-side calculation |
| Discount policy | discount-policies + evaluate-approval | Tiered approvals |

Price ≠ invoice. Preview totals come from backend, not FE invention.

## Agreements / closing artifacts

Canonical closing path uses Acquisition quotations / Sales commercial artifacts and Subscription handoffs — **not** a new Commercial Ecosystem agreement table. See docs 07–08.
