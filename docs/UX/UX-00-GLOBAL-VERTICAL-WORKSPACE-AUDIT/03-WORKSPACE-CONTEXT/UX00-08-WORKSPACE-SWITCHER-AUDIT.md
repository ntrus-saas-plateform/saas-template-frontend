# UX00-08 — Workspace Switcher Audit

> **Evidence:** `[frontend] components/edge/workspace-switcher.tsx`

| Behavior | Present | Works (code) | Dependencies | Limits / risks | Class |
|---|---|---|---|---|---|
| Read workspaces / activeVerticalId / switchWorkspace / isLoading | Yes | Yes | EdgePlatformProvider | — | CONFIRMED |
| Active = find(id) ?? workspaces[0] | Yes | Misleading | List order | Silent wrong context | CONFIRMED L56-58 |
| Empty → `/edge/verticals` | Yes | Yes | — | Conflates loading vs no access if empty+loading | CONFIRMED |
| Lifecycle tone + RuntimeStatusDot | Yes | Yes | runtime-status query | Semantic mix | CONFIRMED |
| Search if >5 | Yes | Yes | local filter | — | CONFIRMED |
| pending disables | Yes | Yes | local state | CMD bypasses | CONFIRMED |
| Manage / Create vertical links | Yes | Yes | — | Global actions in switcher | CONFIRMED |
| Error UI | No | — | — | Silent fail | CONFIRMED |
| Route policy | No | — | — | Stale deep links | CONFIRMED |

## Scenario matrix (code-based; E2E NOT VERIFIED)

| # | Scenario | Spec expectation | Observed |
|---|---|---|---|
| 1 | No workspace | Clear empty | Link Select vertical / Loading |
| 5 | Active missing from list | Must not invent | Falls back to [0] — **fail** |
| 10 | Switch fail | Keep old + error | Pending clears; no error |
| 12 | Rapid multi-switch | Serialize | Switcher disabled; CMD not |
| 13 | Incompatible route | Policy | None |
