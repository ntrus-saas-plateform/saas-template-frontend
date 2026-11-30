# UX00-03 — Domain Ownership

> **Date:** 2026-11-23

| Entity | Owner | Global view | Workspace view | Mutations | Dup risk | Class |
|---|---|---|---|---|---|---|
| Vertical / Product | Vertical + catalog | Studio / portfolio | Overview + products link | Studio/catalog | Low | CONFIRMED |
| Workspace session | Workspace | — | Active vertical session | switch/revoke | — | CONFIRMED |
| Tenant | P8 | Cross-vertical TM | Filtered by activeVerticalId | TM module | High IA | CONFIRMED |
| Customer / Account | Sales / Acquisition | Platform studios | Same routes | Sales APIs | Medium | PARTIAL |
| Plan / Offer | Commercial | `/edge/commercial` | Same href | Commercial APIs | High IA | CONFIRMED |
| Subscription / Entitlement | P5 | Subscriptions | Same | Detail actions | High IA | CONFIRMED |
| Invoice / Payment | P6 | Billing | Same; mixed keys | Billing APIs | High IA | CONFIRMED |
| Provisioning | P7 | Provisioning nav | Lifecycle modules | P7 APIs | Medium | CONFIRMED |
| Runtime | P9 + BB probe | BB chip / ops | Per-vertical dots | Observe | Semantic | CONFIRMED |
| Revenue | P11 | `/edge/revenue` | Same | Read-mostly | Medium | CONFIRMED |
| Administrator / Audit | P12 | Admins / audit / security | Security false twin | P12 APIs | High IA | CONFIRMED |
| Biz Org / Tenant IAM | Business Backend | Out of Edge | Out of Edge | BB | N/A | CONFIRMED |

**Anti-patterns to avoid in UX-01:** Billing as subscription SoT; payment as sole activation authority; Revenue as ledger; Global mutating copies of workspace domains without clear supervision mode.
