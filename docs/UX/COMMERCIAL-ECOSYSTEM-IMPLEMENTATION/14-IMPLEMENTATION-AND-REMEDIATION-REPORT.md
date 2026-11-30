# 14 — Implementation and Remediation Report

## Repositories / branch

- FE: `ntrus-saas-plateform/saas-template-frontend` @ `feature/console`
- BE: `ntrus-saas-plateform/saas-templates-backend` @ `feature/console`
- Dirty trees preserved; no destructive reset.

## P0 remediations

| Item | Change |
|------|--------|
| Studio-only commercial page | Added default **Supervision** section composing owning-domain overviews |
| Fake / ambiguous KPIs | Honest availability model; pipeline ≠ revenue |
| Scope confusion | Ecosystem-wide queries; banner when workspace chrome active |
| Domain duplication | No new authoritative commercial/sales/billing tables for CE |
| AuthZ | Permission gates per domain query |

## Key artifacts

**Frontend**

- `components/edge/commercial/edge-commercial-ecosystem.tsx`
- `lib/edge/commercial-ecosystem.ts`
- `lib/edge/commercial-ecosystem.test.ts`
- `app/(edge-console)/edge/commercial/page.tsx` (tab = supervision default)

**Backend**

- Existing Commercial / Sales / Acquisition / Subscription / Billing / Revenue controllers reused (no parallel CE microservice).
- Subscription handoff remains P10→P5 handlers (pre-existing).

## PM gap closures carried into this wave (prerequisite)

- Product×Market readiness mig `152` / seed `153`
- Version transition API + FE
- G11 no code-based PASS
- BB create → REGISTERED

## Not claimed as done

- Full 40-scenario live dual-cred E2E
- FX-normalized multi-currency rollups
- Deduplicated journey funnel chart
- OpenAPI→TS codegen
