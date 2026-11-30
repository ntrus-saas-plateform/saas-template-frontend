# UX-00 — Executive Summary

**Product:** Okapi Edge Admin Console  
**Audit type:** Read-only functional & structural (code-backed)  
**Deliverables:** UX00-01 … UX00-10 in this folder  
**Date:** 2026-11-23

## État général de l'expérience

Le shell Edge est **opérationnel et riche en modules métier**, mais l'expérience est encore celle d'une **console plateforme unique** avec un sélecteur de verticale, et non celle d'un couple clair **Global Console / Vertical Workspace**. Le workspace vertical est **amorcé** (`/edge/workspace*`) mais **incomplet** ; plusieurs entrées « Workspace » renvoient aux **mêmes routes globales**.

## Cohérence Global / Workspace

| Dimension | Niveau |
|---|---|
| Session workspace backend | Mature (switch, revoke, permissions effectives) |
| IA / navigation FE | Faible — un seul arbre, doublons Commercial/Security |
| Isolation cache FE | Insuffisante (`tm` hors invalidation ; clés mixtes) |
| Affordance de contexte | Ambiguë (fallback `workspaces[0]`) |

## Principaux risques

1. **Mélange de contextes** via fallback actif + caches non isolés (P0).  
2. **Divulgation d'URL BB** dans les tooltips runtime (P0).  
3. **Switch non atomique côté UI** + menu commande sans gestion d'erreur (P1).  
4. **Permissions de navigation/create incohérentes** avec les pages (P1).  
5. **Fausse complétude du workspace** (liens qui n'ouvrent pas un périmètre workspace).

## Problèmes par sévérité

| P0 | P1 | P2 | P3 | P4 | Total |
|---|---|---|---|---|---|
| 3 | 9 | 12 | 8 | 5 | **37** |

Détail : [UX00-08-ISSUE-REGISTER.md](./UX00-08-ISSUE-REGISTER.md)

## Composants à restructurer

- `edge-shell.tsx` (nav registry + modes)  
- `edge-top-bar.tsx` (notifications, help, env, crumbs)  
- `workspace-switcher.tsx` + `edge-command-menu.tsx` (switch unifié)  
- `edge-platform-provider.tsx` (état de transition + politique cache)  
- `runtime-status.tsx` (+ DTO backend)  
- Modules à clés `tm` / billing commercial pour scoping  

## Domaines à clarifier (décisions)

- Frontière supervision globale vs gestion verticale pour Commercial, Billing, Tenants, Subscriptions.  
- URL workspace préfixée ou session-only.  
- Propriété UI de P5 / P6 / P11 (pas de fusion).  

## Dépendances techniques

- BFF bootstrap + workspace token (`edge-bootstrap`, `edge-backend` proxy).  
- `SwitchWorkspaceUseCase` / effective-permissions.  
- React Query key conventions cross-packages FE.  

## Ordre recommandé des corrections

Wave 0 sécurité/contexte → Wave 1 atomicité/routes → Wave 2 IA → Wave 3 topbar/runtime → Wave 4 a11y/responsive  
(voir UX00-10)

## Readiness UX-01

**Diagnostic UX-00 : prêt pour validation.**  
**Refonte UX-01 : non autorisée sans validation des P0 et de la décision d'architecture Global/Workspace.**

Aucune refonte visuelle seule ne doit être déclarée prête.

## Index des livrables

1. [UX00-01-EXISTING-ARCHITECTURE.md](./UX00-01-EXISTING-ARCHITECTURE.md)  
2. [UX00-02-ROUTE-INVENTORY.md](./UX00-02-ROUTE-INVENTORY.md)  
3. [UX00-03-NAVIGATION-AUDIT.md](./UX00-03-NAVIGATION-AUDIT.md)  
4. [UX00-04-CONTEXT-SWITCHING-AUDIT.md](./UX00-04-CONTEXT-SWITCHING-AUDIT.md)  
5. [UX00-05-PERMISSION-AND-SECURITY-AUDIT.md](./UX00-05-PERMISSION-AND-SECURITY-AUDIT.md)  
6. [UX00-06-RUNTIME-STATUS-AUDIT.md](./UX00-06-RUNTIME-STATUS-AUDIT.md)  
7. [UX00-07-RESPONSIVE-AND-ACCESSIBILITY-AUDIT.md](./UX00-07-RESPONSIVE-AND-ACCESSIBILITY-AUDIT.md)  
8. [UX00-08-ISSUE-REGISTER.md](./UX00-08-ISSUE-REGISTER.md)  
9. [UX00-09-TARGET-IA-RECOMMENDATIONS.md](./UX00-09-TARGET-IA-RECOMMENDATIONS.md)  
10. [UX00-10-ACCEPTANCE-AND-READINESS.md](./UX00-10-ACCEPTANCE-AND-READINESS.md)  

## Limites de l'audit

- Lecture seule — **aucun correctif appliqué**.  
- Parcours A–E **non exécutés** en E2E.  
- Tests unitaires existants **non relancés** dans cette passe.  
- Permissions des modules enfants non toutes déroulées ligne à ligne.

## Suivi agents

Compléments intégrés depuis [Trace edge backend APIs](5b6f35be-0f1c-40c7-ab0d-cdd4f1969e95) et [Inventory edge-console routes](0b4c1f8a-b1de-42ab-b3ee-c99f8e1c28fc) : pas de bootstrap CP unique ; guards Auth vs Workspace ; inventaire 59 routes / security·audit·markets / evidence = certification module ; issue **UX00-PER-004**.
