# 01 — Domain Discovery and Current State

**Date:** 2026-11-23 · **Branch:** `feature/console`  
**Finalize lock:** 2026-11-23

## Canonical discovery

| Concept | Actual SoT | Table / API |
|---------|------------|-------------|
| SaaS Customer / Account | **P4 Commercial Account** (single entity) | `edge_sales_commercial_accounts` · `/edge/sales/accounts` |
| Contact | P4 sales contact (+ roles) | `edge_sales_contacts` / `edge_sales_contact_roles` |
| Prospect (acquisition) | P10 | Soft-link `commercial_account_id` — not a CRM replacement |
| Billing account | P6 | Links via `commercialAccountId` |
| Subscription | P5 | May reference `accountId` |
| Tenant | TM | May reference `accountId` — **never** equals commercial account |

**Decision:** Do **not** invent a second Customer table. “Customer” in UX = Commercial Account relationship dossier. Terminology in UI: **Customers & Accounts**.

## Post-implementation maturity

| Capability | Class |
|------------|-------|
| Directory (search, status, owner, unassigned, pagination) | COMPLETE |
| Create + duplicate gate + workspace vertical stamp | COMPLETE |
| Update + owner picker + lifecycle transitions | COMPLETE |
| Account 360 + cross-domain read panels | COMPLETE |
| Contacts + set primary role | COMPLETE |
| Export CSV (scoped) + saved views | COMPLETE |
| Bulk assign with per-record results | COMPLETE |
| Workspace isolation (BE get/update/timeline/duplicates) | COMPLETE |
| Formal async import | DEFERRED |
| Live dual-cred E2E | DEFERRED (smoke present) |

## Routes

- Canonical: `/edge/customers` · `/edge/customers/[id]`
- Compat: `/edge/sales?section=accounts` (embeds module)
