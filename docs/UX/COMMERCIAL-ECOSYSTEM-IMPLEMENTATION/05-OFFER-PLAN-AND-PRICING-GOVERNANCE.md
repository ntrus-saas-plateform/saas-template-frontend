# 05 — Offer, Plan and Pricing Governance

## Authority

Commercial backend enforces readiness and publish transitions (`plans/:id/readiness`, `plans/:id/publish`, package/addon/price-book publish endpoints).

## Supervision signals

| Signal | Source | Meaning |
|--------|--------|---------|
| Plans (all statuses) | Catalog GLOBAL | Portfolio size |
| Draft plans | Status count DRAFT | Not customer-facing |
| Draft price books | Status count DRAFT | Pricing gap |
| Published plans | Catalog PUBLISHED | Sellable surface |

## Rules

1. Unpublished / expired offers must not be treated as sellable in supervision copy.
2. Studio mutations remain permission-gated (`platform:commercial:*`, `platform:pricing:*`).
3. Discount thresholds evaluated via `POST .../discounts/evaluate-approval` — FE cannot self-approve by patching quote totals.
4. Product-specific plans: verticalId/productId on catalog rows; no multi-unrelated-vertical combined plan introduced.

## Gaps

Full per-market pricing coverage matrix and enterprise custom-pricing volume analytics remain P2–P3 (see doc 16).
