# 04 — End-to-End Commercial Lifecycle

## Reference journey

`Product Strategy → Commercial Portfolio → Offer & Pricing → Market/Segment → Acquisition → Lead Qualification → Opportunity → Proposal/Quotation → Negotiation → Approval → Agreement Acceptance → Subscription Initiation → Billing Handoff → Provisioning → Activation → Renewal/Expansion`

Each transition remains owned by the domain listed in doc 02.

## Stage coverage in Global Supervision

| Stage | Global CE surface | Execution owner |
|-------|-------------------|-----------------|
| A Strategy / portfolio | Portfolio KPIs + Product & Market links | Product & Market / Commercial studio |
| B Offer & pricing readiness | Draft vs published gaps | Commercial |
| C Acquisition | Open applications KPI | Acquisition |
| D–E Leads & pipeline | Leads, accounts, pipeline (labeled non-revenue) | Sales |
| F–H Quotes / discounts / approvals | Links to Sales/Commercial discount evaluate | Sales + Commercial policy |
| I Agreement acceptance | Domain pages (not CE-local fake accept) | Sales/Acquisition |
| J Subscription handoff | Subscription totals + `/edge/subscriptions` | Acquisition P10 → Subscriptions P5 |
| K Billing | Open invoices KPI | Billing |
| L Provisioning | Link to provisioning requests | Provisioning |
| M Renewal / expansion | Subscriptions + Revenue destinations | Subscriptions / Revenue |

## Guarantees

- Signed/accepted commercial terms do **not** auto-activate tenants.
- Subscription handoff creates/rejects via Subscriptions rules (`from_handoff` / P10 handler).
- Supervision never invents stage counts by reusing another stage’s record count.
