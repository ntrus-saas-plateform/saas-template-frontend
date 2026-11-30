# 06 — Market Readiness Architecture

## Two distinct readiness systems

| Kind | Scope | Storage | UI |
|------|-------|---------|-----|
| Publication readiness | Product version | `edge_readiness_evaluations` | `/edge/readiness` (top) |
| **Product × Market readiness** | Product + Market + version | `edge_product_market_readiness_assessments` | `/edge/readiness` (panel) |
| Market dimension assessments | Market only | `edge_market_assessments` | `/edge/markets` |

Never treat publication READY as market certification.

## Product × Market model

`Product + Market + assessment_version`

### Target

`edge_product_market_targets` — status `TARGETED | ACTIVE | SUSPENDED | WITHDRAWN`.  
Product and market must share the same `vertical_id`.

### Assessment state machine

`NOT_ASSESSED → IN_PROGRESS → BLOCKED | READY_FOR_REVIEW → APPROVED | REJECTED`  
(+ EXPIRED from APPROVED)

### Backend evaluation (`evaluateProductMarketReadiness`)

Mandatory blockers:

1. Vertical mismatch
2. Missing/withdrawn target
3. Market not `ACTIVE`
4. Missing mandatory dimensions with provenance: `regulatory`, `localization`, `currency` (each requires `unknown=false` + `sourceRef`)

Warnings:

- Product lifecycle not `PUBLISHED` / `READY_FOR_PUBLICATION`

**Approval is rejected server-side while blockers remain** (`TransitionProductMarketReadinessUseCase`).

### API

| Method | Route | Permission (any) |
|--------|-------|------------------|
| GET | `/edge/product-market/targets` | product_market:read / markets:read |
| POST | `/edge/product-market/targets` | product_market:manage / markets:manage |
| GET | `/edge/product-market/readiness` | product_market:read / readiness:evaluate / markets:read |
| POST | `/edge/product-market/readiness/evaluate` | product_market:manage / readiness:evaluate |
| POST | `/edge/product-market/readiness/:id/transition` | product_market:manage / readiness:evaluate |

Optimistic concurrency via `expectedRowVersion`.
