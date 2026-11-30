# UX00-15 — Responsive Audit

> Method: **static code review**. Device runs: **NOT VERIFIED**.

| Breakpoint (Tailwind) | Sidebar | Topbar notes | Class |
|---|---|---|---|
| `lg+` | Fixed 256px | Full actions | CONFIRMED markup |
| `md`–`lg` | Drawer | Search bar at md | CONFIRMED |
| `<md` | Drawer | Icon search; truncated switcher | CONFIRMED |
| crumbs | — | `xl+` only | CONFIRMED gap |

Risks: 14-item Provisioning drawer scroll; dense studio tables horizontal overflow (**likely**, module-level — NOT VERIFIED measured).
