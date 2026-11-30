# 03 — Architecture and Domain Audit

## Model

- **Vertical = Product = Workspace**; tenant ≠ workspace.
- Global Console: cross-vertical visibility; mutations only when explicitly authorized.
- Work Hub coordinates; P5–P12 remain SoTs.

## Workflow architecture

- Authoritative engine: P7 (`/workflows*`, steps, history, DLQ, retry).
- FE does not own saga state; journey timeline = `buildWorkflowJourneyTimeline` composition.
- Dual-mode instances: `product_id IN (SELECT id FROM edge_products WHERE vertical_id = :id)`.

## Domain ownership (preserved)

| Center | Owners |
|--------|--------|
| Workflows / human tasks | P7 |
| Ops tasks / changes / recovery / alerts / deliveries / exceptions | P9 |
| Subscription approvals | P5 |
| Sales approvals | Sales governance |
| Tenant exceptions | P8 |
| Recon exceptions | P6 (global-only in hub) |
| Activity | Platform audit |

## Deviations corrected this audit

- Ops exceptions lacked `vertical_id` → migration `150` + repo filter (P0).
- FE `listOperationalExceptions` dropped `verticalId` query param → fixed.
- TM exceptions unscoped → product→vertical filter.
- Hub `anyAccess` / nav / CMD gaps (prior review) remain closed.

## Remaining architectural limits

- No unified BE saga inspect API (BLOCKED).
- Identity notifications remain separate SoT from Edge ops alerts (intentional).
