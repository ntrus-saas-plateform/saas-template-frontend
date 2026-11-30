# 04 — Functional Audit

## Workflow Center

- List / search / status filter / offset pagination / stage rail / history / DLQ / retry (permission-gated).
- No fabricated %. Deep link to P7 studio.

## Journeys

- Five templates (activation, change, renewal, recovery, suspend/reactivate) — navigation only.
- Inspector composes steps + history for selected instance.

## Action Center

- Ops tasks + workflow human tasks; Claim assigns to current administrator when unassigned.
- BLOCKED for full my/team/reassign/escalation UX without richer assignment contracts.

## Approval Center

- Sales / workflow / subscription / ops change decisions via domain APIs.
- BE SoD: sales `assertApprovalNotSelfServed`, subscription `assertNoSelfApproval`, ops changes `assertSeparationOfDuties`.

## Activity Center

- Security audit events with `verticalId` when scoped; not a business ledger replacement.

## Notification Center

- Ops alerts (scoped) + Acknowledge mutation.
- Delivery log lifecycle states from API.
- Identity inbox mark-all-read not merged (separate SoT).

## Exception Center

- Recovery ops, ops exceptions (vertical-scoped post-150), TM exceptions (product→vertical), recon (global only).
- Flag expired / expire due / resolve recon / retry workflow — domain APIs only.

## Unified search / CMD

- Work Hub command group covers overview, journeys, workflows, actions, approvals, exceptions, notifications, activity.
- Broader platform search remains shell command menu (permission-aware nav).
