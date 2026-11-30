# 02 — Customer / Account Domain Specification

## Definitions

- **Customer (SaaS):** Business entity buying/using an Okapi Vertical/Product.
- **Account:** Managed commercial relationship dossier for that customer inside a workspace.
- **Implementation:** One P4 entity `CommercialAccount` carries both identity and relationship fields.
- **Not:** end consumer CRM, tenant, workspace, or Business Backend organization.

## Lifecycle (account relationship only)

`PROSPECT → QUALIFIED → ACTIVE_CUSTOMER → INACTIVE → ARCHIVED` (+ `MERGED`)

Separate from subscription / tenant / billing status. Transitions enforced by `assertAccountStatusTransition`.

## Scope

- Workspace session vertical is authoritative for list/get/update/create/duplicates.
- Global console may list without forcing a vertical filter.
- Same legal entity across products = separate accounts per vertical when scoped.

## Contacts

Persons linked to an account with stakeholder roles. Never auto-provision Edge admins or tenant users.
