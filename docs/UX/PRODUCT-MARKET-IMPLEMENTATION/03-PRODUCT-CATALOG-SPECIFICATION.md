# 03 — Product Catalog Specification

## Routes

- `/edge/catalog` — list, status filter, commercial availability filter, vertical scope
- `/edge/catalog/new` — create
- `/edge/catalog/[productId]` — studio: overview, edit, lifecycle, versions, capabilities, backends, compatibility, readiness

## Lifecycle (backend-authoritative)

`DRAFT → CONFIGURING → TECHNICAL_VALIDATION → READY_FOR_PUBLICATION → PUBLISHED → DEPRECATED → RETIRED → ARCHIVED`  
(with documented side-branches). FE only lists `allowedProductLifecycleTargets(current)`.

## Cross-links

Catalog header → Verticals, Markets, Readiness. Detail readiness → evaluations; bindings → backends.
