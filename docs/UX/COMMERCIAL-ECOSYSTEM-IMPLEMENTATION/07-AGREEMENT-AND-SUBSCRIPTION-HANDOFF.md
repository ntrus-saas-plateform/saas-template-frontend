# 07 — Agreement and Subscription Handoff

## Agreements / quotations

Authoritative artifacts live in Acquisition (P10 quotations accept) and Sales commerce — not in a CE-local agreements store.

Acceptance evidence must persist in the owning backend. CE Supervision does not offer a decorative “Mark signed” button.

## Subscription handoff

| Step | Owner | Evidence |
|------|-------|----------|
| Handoff request row | Acquisition | `edge_p10_subscription_handoffs`, event `edge.p10.subscription.handoff.requested` |
| Consume → create subscription | Subscriptions | `P10SubscriptionHandoffHandler`, `subscription.from_handoff` |
| Idempotency | Backend | scope `p10_subscription_handoff` / acquisition idempotency |

Handoff states are backend-owned (REQUESTED → completed/failed). CE shows subscription overview totals and links to `/edge/subscriptions` for diagnosis — no shadow subscription rows.

## Distinction

Commercial intent (accepted quote) ≠ active subscription until Subscriptions accepts the handoff.
