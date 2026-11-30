# 05 — Market Management Specification

## `/edge/markets`

| Tab | Domain | API |
|-----|--------|-----|
| Commercial markets | Geographic/commercial markets | `GET/POST edge/commercial/markets`, `GET markets/:id`, `POST markets/:id/transition`, assessments |
| Segments / profiles / models | Taxonomy | `edge/market-segments`, profiles, operating models |
| Contracts | Integration contracts | contracts APIs |

## Market lifecycle

Statuses: `DRAFT | RESEARCHING | ACTIVE | SUSPENDED | DEPRECATED | ARCHIVED`  
Transitions enforced in `commercial.entity` + `TransitionCommercialMarketStatusUseCase`.

## Assessments

Dimension rows with explicit `unknown` — not certifications.
