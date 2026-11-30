# UX-04 — Remaining Gaps

| Gap | Reason | Next |
|-----|--------|------|
| Full E2E dual-workspace switch | Auth fixtures | Playwright |
| Workflows A–F automation | Multi-domain E2E | Incremental |
| Formal a11y certification | Out of scope claim | Manual WCAG checks |

## Closed (product / list scoping)

| Gap | Resolution |
|-----|------------|
| Acquisition handoffs unscoped | BE `verticalId` via prospect → product → vertical; FE wired |
| Prov stats unscoped | BE `getRequestStats({ verticalId })`; workspace + queue pages pass scope |
| Billing accounts / payments | BE + FE `verticalId` |
| Ops alerts / incidents body | `ListFilter.verticalId` + service join |
| Sales orders + CRM lists | BE + FE `verticalId` |
| Acquisition major lists | DTO/repo `verticalId` |
| Commercial markets / products | Pass `verticalId` |
| Cache bleed (`edge` / `tm` / `p9`) | Clear on switch/exit; keys include `activeVerticalId` |
| Billing disputes unscoped | BE+FE `verticalId` via billing account → commercial account |
| Nav customers vs sales dual-highlight | `?section=accounts` / `?section=pipeline` + `isNavHrefActive` |
| Business alerts/reports unscoped | Migration `149` `vertical_id` + BE list/create dual-mode |

Do not treat deferred E2E/a11y items as completed product gaps.
