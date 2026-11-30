# 04 — Action and Approval Center

## Action Center (`/edge/work?section=actions`)

| Queue | API / source | Mutations |
|-------|--------------|-----------|
| Operational tasks | `listOperationalTasks({ verticalId })` | Open → Ops Tasks |
| Workflow human tasks | `listWorkflowTasks` | Open → task detail |
| Workspace switch | `contextSwitchStatus` | Client lifecycle banner only |

Filters: status + search over visible rows.

## Approval Center (`/edge/work?section=approvals`)

| Inbox | List API | Decision API |
|-------|----------|--------------|
| Sales | `listSalesApprovals` | `decideSalesApproval` |
| Workflow tasks | `listWorkflowTasks` (pending) | `approveWorkflowTask` / `rejectWorkflowTask` |
| Subscriptions | `listSubscriptionApprovals({ verticalId })` | Change: `approve\|rejectSubscriptionChange`; Subscription-level: `approveSubscription` (reject → open source) |
| Ops changes | `listChanges({ status: PENDING_APPROVAL, verticalId })` | `approveChange` / `rejectChange` |

Self-approval / SoD: enforced server-side; UI only shows buttons when permission grants exist.

Finalize lock 2026-11-23: decision mutations wired for sales / workflow / subscription / ops changes (see `06` / `08`).
