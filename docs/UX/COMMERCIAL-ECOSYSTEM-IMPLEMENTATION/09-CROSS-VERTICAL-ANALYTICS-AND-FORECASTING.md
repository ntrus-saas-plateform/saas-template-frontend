# 09 — Cross-Vertical Analytics and Forecasting

## Revenue ownership

Revenue (P11) owns recognized revenue, forecasts, and profitability interpretation. CE Supervision displays `getRevenueOverview()` **availability** and links to `/edge/revenue` — it does not invent rollups.

## Metric vocabulary (enforced in UI)

| Term | Meaning | CE labeling |
|------|---------|-------------|
| Pipeline value | Sales open opportunity money | Explicitly “not recognized revenue” |
| Open invoices | Billing | Billing-owned |
| Subscription active/total | Subscriptions | Subscription-owned |
| Revenue availability | Revenue overview gate | Shown as status string / Unavailable |

## Currency

Sales overview may include a single `currency` for pipeline. Cross-currency summation is **not** performed in CE. No fabricated FX rates.

## Targets & forecasts

Dedicated commercial targets persistence is not dual-written into Commercial. Forecast UIs remain on Revenue/Sales analytics pages; CE links out. Full forecast-vs-actual charts in CE are CE-G04 (non-critical).
