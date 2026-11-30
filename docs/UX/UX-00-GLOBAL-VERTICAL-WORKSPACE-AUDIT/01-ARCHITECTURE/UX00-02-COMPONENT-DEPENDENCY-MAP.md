# UX00-02 — Component Dependency Map

> **Date:** 2026-11-23

```mermaid
flowchart TB
  subgraph FE[saas-template-frontend]
    Layout[edge-console layout]
    Sess[EdgeSessionProvider]
    Prov[EdgePlatformProvider]
    Gate[EdgeAuthGate]
    Shell[EdgeShell]
    Top[EdgeTopBar]
    SW[WorkspaceSwitcher]
    CMD[EdgeCommandMenu]
    RT[runtime-status]
    Perm[permissions.ts]
    EdgeApi[lib/api/edge.ts]
    Layout --> Sess --> Prov --> Gate --> Shell
    Shell --> Top
    Top --> SW & CMD & RT
    SW & CMD & Top --> Prov
    Top & Shell --> Perm
    Prov & Sess & RT --> EdgeApi
  end
  subgraph BFF[Next BFF]
    Boot[/api/edge-bootstrap]
    Auth[/api/edge-auth]
    Proxy[/api/edge-backend]
  end
  subgraph CP[saas-templates-backend]
    WS[workspaces]
    Adm[administrators]
    Run[runtime-status]
    Dom[P5-P12 modules]
  end
  EdgeApi --> Boot & Auth & Proxy
  Boot --> Adm & WS
  Proxy --> WS & Run & Dom
```

| Critical path | Evidence |
|---|---|
| UI → bootstrap | `edge-platform-provider.tsx` → `edge-bootstrap/route.ts` |
| UI → switch | `switchWorkspace` → BFF proxy → `workspaces.controller.ts` |
| UI → runtime | `runtime-status.tsx` → `runtime-status.controller.ts` |

**Unknown / partial:** exhaustive OptionalWorkspaceGuard matrix; live lab journeys.
