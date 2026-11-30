# 08 — Integration and Workflow Report

| Domain | Integration |
|--------|-------------|
| Sales | Opportunities panel (read); merge/duplicate tools remain in Sales studio |
| Acquisition / P10 | Soft commercial_account_id; conversion must reuse P4 create/dup policy (no auto-merge) |
| Subscriptions | `listSubscriptions({ accountId })` panel |
| Billing | Filter billing accounts by `commercialAccountId` |
| Tenant Management | `listTenants({ accountId })` panel |
| Work Hub | Deep link from detail header |
| Provisioning | Not duplicated; handoff remains P4→P7 path via Sales |
| Revenue | Account dimensions unchanged; overview KPIs from sales overview |

Account create never creates tenant/subscription/BB org.
