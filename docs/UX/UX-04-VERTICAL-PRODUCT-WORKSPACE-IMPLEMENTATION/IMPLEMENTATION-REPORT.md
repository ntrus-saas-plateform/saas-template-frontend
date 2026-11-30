# UX-04 — Implementation Report

**Status:** Finalized for product mandate (P0 isolation + P1 dashboard/nav + domain list scoping). Deferred: E2E / workflows A–F / formal a11y.

## Implemented

| Capability | Detail |
|------------|--------|
| P0 cache isolation | Clear `edge` / `tm` / `p9` on switch/exit |
| P0/P1 ops keys | Major `p9` keys include `activeVerticalId` |
| P1 dashboard | `EdgeWorkspaceDashboard` scoped KPIs |
| P1 nav IA | Customers & growth + Provisioning |
| Sales scoping | Accounts/contacts/leads/opps/quotes/contracts/orders |
| Billing scoping | Overview + accounts + payments + invoices |
| Ops scoping | Overview + alerts + incidents |
| Acquisition scoping | Overview + major lists including handoffs |
| Provisioning scoping | List + **stats** `verticalId` |
| Commercial | Markets/products scoped |

## Finalization files

### Backend
- `presentation/controllers/{billing,sales,platform-operations,provisioning}.controller.ts`
- `presentation/dto/{operations,acquisition}.dto.ts`
- `application/{billing,sales,platform-operations,provisioning,acquisition}/*`
- `infrastructure/{persistence,platform-operations,acquisition,provisioning}/*`
- Domain ports / `ListFilter` / `AcquisitionListFilter`

### Frontend
- `lib/api/edge.ts`, types
- Domain pages + `edge-*-module.tsx` + workspace dashboard
- `docs/UX/UX-04-VERTICAL-PRODUCT-WORKSPACE-IMPLEMENTATION/*`
