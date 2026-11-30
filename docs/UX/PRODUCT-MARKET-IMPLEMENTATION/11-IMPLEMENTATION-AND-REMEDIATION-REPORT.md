# 11 — Implementation and Remediation Report

## This wave (Product×Market + provenance)

### Backend

| File | Change |
|------|--------|
| `migrations/control-plane/152_edge_product_market_readiness.sql` | Targets + assessments tables, permissions, role grants |
| `domain/product-market/product-market.entity.ts` | SM + evaluate + mandatory dimensions |
| `domain/product-market/product-market.entity.spec.ts` | Domain tests |
| `domain/ports/product-market-repository.port.ts` | Port |
| `infrastructure/persistence/pg-product-market.repository.ts` | PG implementation |
| `application/product-market/product-market.use-cases.ts` | Upsert/list/evaluate/transition |
| `presentation/controllers/product-market.controller.ts` | HTTP contracts |
| `edge-persistence.module.ts` / `edge-application.providers.ts` / `edge.module.ts` | Wiring |

### Frontend

| File | Change |
|------|--------|
| `types/edge.ts` | PM target + assessment types |
| `lib/api/edge.ts` | PM API clients |
| `lib/edge/product-market-readiness.ts` (+test) | Transition helper hides APPROVED with blockers |
| `components/edge/markets/edge-product-market-readiness-panel.tsx` | UI |
| `app/(edge-console)/edge/readiness/page.tsx` | Hosts panel |
| `components/edge/markets/edge-commercial-markets-panel.tsx` | **sourceRef** required for known values |
| `lib/edge/nav-registry.ts` | Readiness nav label/permissions |

## Prior wave (preserved)

Catalog lifecycle legal targets, commercial markets on `/edge/markets`, market status transitions, Verticals Studio, backends registry semantics.
