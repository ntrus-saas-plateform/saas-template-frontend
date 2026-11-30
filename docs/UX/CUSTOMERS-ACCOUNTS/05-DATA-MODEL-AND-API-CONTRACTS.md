# 05 — Data Model and API Contracts

## Model (P4)

`CommercialAccount`: id, accountNumber, legalName, tradeName, accountType, status, geo, industry, companySize, website, legalIdentifier(+type), emailDomainNormalized, phoneNormalized, ownerAdministratorId, teamId, primaryProductId, **verticalId**, parent/merged refs, timestamps.

## APIs reused / hardened

| Capability | Contract |
|------------|----------|
| List | `GET /edge/sales/accounts?q&status&owner&verticalId&limit&offset` |
| Create | `POST /edge/sales/accounts` |
| Get | `GET /edge/sales/accounts/:id` (+ workspace scope) |
| Update | `PUT /edge/sales/accounts/:id` |
| Duplicates | `POST /edge/sales/accounts/duplicates` (+ verticalId) |
| Timeline | `GET /edge/sales/accounts/:id/timeline` |
| Contacts | `GET/POST /edge/sales/contacts` |
| Related | subscriptions/billing/tenants/opportunities by account |

## FE client

`listSalesAccounts`, `createSalesAccount` (expanded), **`updateSalesAccount`**, `getSalesAccountTimeline`, `findSalesAccountDuplicates(+verticalId)`.
