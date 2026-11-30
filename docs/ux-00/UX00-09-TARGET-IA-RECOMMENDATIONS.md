# UX00-09 — Target IA Recommendations

**Constraint:** Do not invent a second source of truth. Global views = supervision/aggregation; Workspace views = management inside one vertical. Domains P5–P12 keep ownership.

## 1. Context model (target)

### Mode A — Global Console

- Entered when no workspace session **or** user explicitly selects “Platform / Global”.
- Chrome: brand + “Global console” + optional last-workspace hint.
- Nav groups: Portfolio, Cross-vertical supervision, Provisioning supervision, Platform governance, Platform security.

### Mode B — Vertical Workspace

- Entered only after successful `workspace:switch` for an accessible operational vertical.
- Chrome: brand + vertical name + lifecycle + runtime (labeled) + “Exit to global”.
- Nav groups: Overview, Customers & Accounts, Commercial, Tenants, Subscriptions, Billing, Provisioning & Activation, Product & Runtime, Revenue Intelligence, Workspace Admin & Security & Audit.

**URL strategy (decision required):**

| Option | Pros | Cons |
|---|---|---|
| Keep flat `/edge/...` + session | Less migration | Weak shareable context |
| Prefixed `/edge/workspaces/[verticalId]/...` | Explicit, cacheable, deep-link safe | Large route migration |

Recommendation: **decide in UX-01** — prefer prefixed workspace routes for management pages; keep `/edge/...` for true global supervision.

## 2. Responsibility matrix (adjusted to real domains)

| Feature | Global Console | Vertical Workspace | Source of truth |
|---|---|---|---|
| Verticals portfolio / studio | Yes (manage + govern) | Overview of *this* vertical only | Vertical domain |
| Catalog products | Cross-vertical catalog gov | Products of active vertical | Product domain |
| Customers / accounts | Cross-vertical supervision (opt-in) | Full CRM for vertical | Sales/Account domain |
| Plans & offers | Governance templates if any | Full commercial management | Plan/Commercial |
| Subscriptions | Consolidated supervision | Lifecycle management | P5 Subscription |
| Invoices / payments | Consolidated finance view | Vertical financial ops | P6 Billing |
| Tenants | Cross-vertical registry view | Full P8 for vertical | Tenant domain |
| Provisioning | Ops queues / capacity / registry | Tenant activation for vertical | P7 |
| Runtime / ops health | Platform + all verticals | Vertical-scoped health | P9 |
| Security / admins / audit | Platform IAM & compliance | Workspace memberships & local audit | P12 (+ membership) |
| Business backends | Registry & connectivity | Bindings for vertical products | BB registry |
| Markets / readiness | Taxonomy & market gov | Market applicability for offers | Market/readiness |
| Revenue intelligence | Cross-vertical rollup | Vertical revenue | P11 |
| Acquisition / portal | Platform acquisition programs | Vertical funnels | P10 |
| Business org / tenant IAM | Out of Edge console | Out of Edge console | Business Backend |

## 3. Navigation target (conceptual)

### Global

1. **Overview** — ecosystem health, verticals status  
2. **Verticals** — studio  
3. **Supervision** — tenants, subscriptions, billing (read/aggregate)  
4. **Provisioning control plane** — registry, capacity, workflows, BB control (clustered)  
5. **Governance** — markets, backends, administrators, security, audit  
6. **Platform operations** — alerts, service health  

### Workspace

1. Overview  
2. Customers & Sales  
3. Plans, pricing, packaging  
4. Acquisition  
5. Tenants  
6. Subscriptions  
7. Billing  
8. Provisioning & activation  
9. Product configuration & runtime  
10. Revenue  
11. Administration / security / audit  

**Remove false duplicates:** Workspace must not link to the identical global Security/Commercial URLs unless those pages gain a workspace mode banner and scoped data.

## 4. Context switch principles

1. Explicit user action required to activate a workspace.  
2. Server session is sole authority for active vertical.  
3. UI transition state until bootstrap confirms.  
4. Cache eviction by vertical id.  
5. Route compatibility table.  
6. Single switch API used by switcher and command menu.  
7. Errors visible; rollback to last confirmed session.

## 5. Shell component restructure (for UX-01+)

| Component | Change |
|---|---|
| Nav | Drive from registry; filter by mode + permissions |
| Switcher | Add Global option; remove `[0]` activation |
| Command menu | Generate from registry; shared switch helper |
| Topbar | Mode-aware breadcrumbs; typed notifications; env/docs config |
| Runtime | Labeled semantics; redact infra |
| Provider | `contextSwitchStatus`; scoped query helpers |

## 6. What not to do

- Do not merge Billing into Subscriptions UI ownership.  
- Do not treat vertical as catalog row only.  
- Do not implement workspace IA as cosmetic regrouping of the same unscoped queries.  
- Do not declare UX-01 done on visual polish alone.
