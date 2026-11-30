# 08 — Billing and Provisioning Handoff

## Billing

| Concern | Authority |
|---------|-----------|
| Invoice create/status | Billing |
| Payments / refunds / collections | Billing |
| CE Supervision | Read `getBillingOverview()` → open invoices; link `/edge/billing` |

Commercial Ecosystem never marks paid from UI. Failed billing integration surfaces as Unavailable or via Billing/Work Hub — not fabricated zeros.

## Provisioning

Technical activation remains Provisioning + Tenant Management.

CE provides navigation to `/edge/provisioning-requests`. Agreement acceptance or subscription create does **not** imply Activated in CE UI copy.

## Boundary tests (manual / integration owners)

- CE cannot invent paid status (UI + Billing AuthZ).
- Provisioning failed handoffs diagnosed in Provisioning domain, not CE retry of non-idempotent create.
