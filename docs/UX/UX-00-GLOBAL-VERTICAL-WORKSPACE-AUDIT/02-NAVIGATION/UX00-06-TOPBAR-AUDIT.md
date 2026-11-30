# UX00-06 — Topbar Audit

> **Evidence:** `[frontend] components/edge/edge-top-bar.tsx` (hosted by EdgeShell; not only shell file).

| Element | Responsibility | Scope | Permission | Data source | Destination / action | Finding | Class |
|---|---|---|---|---|---|---|---|
| Mobile toggle | Open drawer | Global | — | — | Drawer | OK | CONFIRMED |
| Logo (sm–lg) | Home | Global | — | — | `/edge` | OK | CONFIRMED |
| WorkspaceSwitcher | Vertical context | Hybrid | — | bootstrap workspaces | switch API | No Global; fallback [0] | CONFIRMED |
| Breadcrumbs | Path crumbs | — | — | pathname | Segment hrefs | Naive; hidden `<xl` | CONFIRMED |
| Search | Open CMD | Global | — | — | Command menu | Dup of Cmd+K | CONFIRMED |
| Create | Shortcuts | Mixed | **None** | — | verticals/catalog/backends/tenants | Over-affordance | CONFIRMED |
| Env | Label | — | — | env var / NODE_ENV | — | Lab default | CONFIRMED L305-307 |
| BB chip | BB reachability | Global | via API | runtime-status | tooltip | URL leak | CONFIRMED |
| Ops health | Platform health | Hybrid filter | ops perms | getOperationsHealth | `/edge/operations` | Always ops | CONFIRMED |
| Notifications | Alerts inbox | — | alerts read | listOperationalAlerts | `/edge/operations` | No deep link | CONFIRMED L565-569 |
| Help | Resources | — | — | static | localhost docs | Prod hazard | CONFIRMED L638 |
| Account | Profile | — | display | session/me | admins/security/audit/logout | Heuristic super-admin | CONFIRMED |

**Density:** High on desktop; progressive collapse on smaller breakpoints (code). Device verification **NOT VERIFIED**.
