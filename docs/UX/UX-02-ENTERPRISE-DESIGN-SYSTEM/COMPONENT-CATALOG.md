# Component catalog (shipped)

## Foundations (`components/ui`)

| Component | Notes |
|-----------|--------|
| Button | variants + loading / loadingLabel + icon sizes |
| Badge | default/primary/success/warning/danger/info |
| Alert | info/success/warning/error |
| Card / CardHeader / CardBody / CardFooter | Surfaces |
| StatusBadge / StatusDot | Typed operational status |
| MoneyValue / PercentValue / NumberValue | Tabular numeric presentation |
| KeyValueList | Metadata grids |
| DataTable | Typed columns, load/empty/error, selection hook |
| FilterBar | Search + chips + clear |
| KpiCard | Metric surface with tabular values |
| Dialog / Drawer / Dropdown / Tooltip / Tabs / Switch / … | Existing Radix-backed primitives |

## Shell patterns

| Component | Path |
|-----------|------|
| PageHeader / EmptyState / ErrorState | `components/shell/page-header.tsx` |
| EdgeLoading/Empty/Error/Forbidden | `components/edge/states.tsx` (aliases Empty/Error) |

## Lab

`/edge/design-system` — live production components + theme switcher (Help menu → Design System lab).
