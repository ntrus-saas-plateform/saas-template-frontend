# 03 — Functional Specification

| Capability | Behavior |
|------------|----------|
| Directory | Server-side `q`, status, pagination; unassigned chip (page-local); KPIs from sales overview |
| Create | Multi-field form; optional duplicate check; `forceCreateDespiteDuplicates`; stamps `verticalId` from workspace |
| Detail 360 | Overview, Contacts, Commercial, Subscriptions, Billing, Tenants, Activity |
| Edit | Legal/trade/status/industry/geo/website/owner; lifecycle options = allowed transitions only |
| Contacts | List + create with role; no IAM side effects |
| Duplicates | BE match on name / legal id / email domain / phone within vertical scope |
| Merge | Remains under Sales studio tools (permission `accounts:merge`) |
| Relationships | Read-only panels; mutations stay in owning domains |

Import / bulk archive / formal saved views: **deferred** (see `10`).
