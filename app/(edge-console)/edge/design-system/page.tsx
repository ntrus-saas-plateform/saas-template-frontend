"use client";

/**
 * Live Design System lab — real production components (UX-02 DX).
 */
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/shell/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { FilterBar } from "@/components/ui/filter-bar";
import { KeyValueList } from "@/components/ui/key-value";
import { KpiCard } from "@/components/ui/kpi-card";
import { MoneyValue, NumberValue, PercentValue } from "@/components/ui/money-value";
import { StatusBadge, StatusDot } from "@/components/ui/status-badge";
import { useModuleTheme } from "@/providers/module-theme-provider";
import { themeFamilies } from "@/lib/themes";
import type { OperationalStatus } from "@/lib/design-system/status";

const SAMPLE_ROWS = [
  { id: "1", name: "Acme Health", mrr: 4200, status: "ACTIVE" },
  { id: "2", name: "Northwind Retail", mrr: 1800, status: "PENDING" },
  { id: "3", name: "Contoso Logistics", mrr: null as number | null, status: "SUSPENDED" },
];

const OPS: OperationalStatus[] = [
  "healthy",
  "degraded",
  "unavailable",
  "unknown",
  "pending",
  "in_progress",
  "completed",
  "failed",
  "cancelled",
];

export default function EdgeDesignSystemLabPage() {
  const { activeTheme, isDarkMode, toggleDarkMode, setActiveTheme } =
    useModuleTheme();
  const [search, setSearch] = useState("");
  const rows = useMemo(
    () =>
      SAMPLE_ROWS.filter((r) =>
        r.name.toLowerCase().includes(search.trim().toLowerCase()),
      ),
    [search],
  );

  return (
    <div className="ds-page">
      <PageHeader
        title="Design System"
        description="Live Okapi Edge primitives — tokens, status, tables, and theme. Uses production components."
        status={<StatusBadge status={isDarkMode ? "in_progress" : "healthy"} label={isDarkMode ? "Dark" : "Light"} />}
        actions={
          <>
            <Button variant="outline" onClick={toggleDarkMode}>
              Toggle light / dark
            </Button>
            <Badge tone="primary">{activeTheme}</Badge>
          </>
        }
      />

      <Alert tone="info" title="Shared platform language">
        One design system for Global Console and Vertical workspaces. Workspace
        identity may use name/icon accents — not a separate visual system.
      </Alert>

      <section className="ds-section">
        <h2 className="type-md font-semibold">Typography</h2>
        <div className="space-y-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-4)]">
          <p className="type-display">Display</p>
          <p className="type-2xl">Page title · type-2xl</p>
          <p className="type-xl">Section · type-xl</p>
          <p className="type-md">Subsection · type-md</p>
          <p className="type-base">Body · type-base</p>
          <p className="type-sm">Body small · type-sm</p>
          <p className="type-caption">Caption</p>
          <p className="type-overline">Overline label</p>
          <p className="type-mono">type-mono · technical id</p>
        </div>
      </section>

      <section className="ds-section">
        <h2 className="type-md font-semibold">Actions & feedback</h2>
        <div className="flex flex-wrap gap-2">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Destructive</Button>
          <Button loading>Loading</Button>
          <Button variant="link">Link</Button>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge>Default</Badge>
          <Badge tone="primary">Primary</Badge>
          <Badge tone="success">Success</Badge>
          <Badge tone="warning">Warning</Badge>
          <Badge tone="danger">Danger</Badge>
          <Badge tone="info">Info</Badge>
        </div>
      </section>

      <section className="ds-section">
        <h2 className="type-md font-semibold">Operational status</h2>
        <p className="type-sm text-[var(--text-secondary)]">
          Unknown is never styled as healthy. Color is paired with a text label.
        </p>
        <div className="flex flex-wrap gap-2">
          {OPS.map((s) => (
            <StatusBadge key={s} status={s} />
          ))}
        </div>
        <div className="flex items-center gap-3">
          {OPS.slice(0, 4).map((s) => (
            <span key={s} className="inline-flex items-center gap-1.5 type-xs">
              <StatusDot status={s} />
              {s}
            </span>
          ))}
        </div>
      </section>

      <section className="ds-section">
        <h2 className="type-md font-semibold">Metrics & money</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <KpiCard
            label="MRR"
            value={<MoneyValue amount={12840} currency="USD" />}
            trend="up"
            trendLabel={<PercentValue value={0.084} />}
          />
          <KpiCard
            label="Tenants"
            value={<NumberValue value={128} />}
            trend="flat"
            trendLabel="No change"
          />
          <KpiCard
            label="Missing amount"
            value={<MoneyValue amount={null} currency="EUR" />}
            hint="Explicit empty — not zero"
          />
        </div>
      </section>

      <section className="ds-section">
        <h2 className="type-md font-semibold">Filter + table</h2>
        <FilterBar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Filter sample rows…"
          chips={
            search
              ? [
                  {
                    id: "q",
                    label: `Search: ${search}`,
                    onRemove: () => setSearch(""),
                  },
                ]
              : []
          }
          onClearAll={search ? () => setSearch("") : undefined}
        />
        <DataTable
          columns={[
            { id: "name", header: "Account", cell: (r) => r.name },
            {
              id: "mrr",
              header: "MRR",
              numeric: true,
              align: "right",
              cell: (r) => <MoneyValue amount={r.mrr} currency="USD" />,
            },
            {
              id: "status",
              header: "Status",
              cell: (r) => <StatusBadge status={r.status} />,
            },
          ]}
          rows={rows}
          rowKey={(r) => r.id}
          emptyTitle="No matching accounts"
          emptyDescription="Adjust the search filter."
          density="compact"
        />
      </section>

      <section className="ds-section">
        <h2 className="type-md font-semibold">Key / value</h2>
        <Card>
          <CardHeader title="Resource metadata" />
          <CardBody>
            <KeyValueList
              columns={2}
              items={[
                { label: "Environment", value: "Verified via theme tokens" },
                { label: "Active theme", value: activeTheme },
                {
                  label: "Mode",
                  value: isDarkMode ? "Dark" : "Light",
                },
                {
                  label: "Families",
                  value: String(themeFamilies.length),
                  hint: "Atlas theme families × light/dark",
                },
              ]}
            />
          </CardBody>
        </Card>
      </section>

      <section className="ds-section">
        <h2 className="type-md font-semibold">Theme families</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {themeFamilies.map((family) => (
            <button
              key={family.family}
              type="button"
              className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-3 text-left transition-colors hover:bg-[var(--surface-muted)]"
              onClick={() =>
                setActiveTheme(
                  family.themes.find((t) => t.mode === (isDarkMode ? "dark" : "light"))
                    ?.id ?? family.themes[0]!.id,
                )
              }
            >
              <p className="type-sm font-semibold">{family.family}</p>
              <p className="type-caption">
                {family.themes.map((t) => t.id).join(" · ")}
              </p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
