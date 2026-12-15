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
        title="Système de design"
        description="Composants Okapi Edge réels — jetons, statuts, tableaux et thème. Utilise les composants de production."
        status={<StatusBadge status={isDarkMode ? "in_progress" : "healthy"} label={isDarkMode ? "Sombre" : "Clair"} />}
        actions={
          <>
            <Button variant="outline" onClick={toggleDarkMode}>
              Basculer clair / sombre
            </Button>
            <Badge tone="primary">{activeTheme}</Badge>
          </>
        }
      />

      <Alert tone="info" title="Langage commun de la plateforme">
        Un seul système de design pour la console globale et les espaces de verticale. L’identité d’un espace peut utiliser des accents de nom ou d’icône — pas un système visuel distinct.
      </Alert>

      <section className="ds-section">
        <h2 className="type-md font-semibold">Typographie</h2>
        <div className="space-y-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-4)]">
          <p className="type-display">Affichage</p>
          <p className="type-2xl">Titre de page · type-2xl</p>
          <p className="type-xl">Section · type-xl</p>
          <p className="type-md">Sous-section · type-md</p>
          <p className="type-base">Texte · type-base</p>
          <p className="type-sm">Texte petit · type-sm</p>
          <p className="type-caption">Légende</p>
          <p className="type-overline">Libellé de surtitre</p>
          <p className="type-mono">type-mono · identifiant technique</p>
        </div>
      </section>

      <section className="ds-section">
        <h2 className="type-md font-semibold">Actions et retours</h2>
        <div className="flex flex-wrap gap-2">
          <Button>Principal</Button>
          <Button variant="secondary">Secondaire</Button>
          <Button variant="outline">Contour</Button>
          <Button variant="ghost">Fantôme</Button>
          <Button variant="danger">Destructif</Button>
          <Button loading>Chargement</Button>
          <Button variant="link">Lien</Button>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge>Par défaut</Badge>
          <Badge tone="primary">Principal</Badge>
          <Badge tone="success">Succès</Badge>
          <Badge tone="warning">Avertissement</Badge>
          <Badge tone="danger">Danger</Badge>
          <Badge tone="info">Info</Badge>
        </div>
      </section>

      <section className="ds-section">
        <h2 className="type-md font-semibold">Statut opérationnel</h2>
        <p className="type-sm text-[var(--text-secondary)]">
          L’inconnu n’est jamais présenté comme sain. La couleur est toujours accompagnée d’un libellé.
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
        <h2 className="type-md font-semibold">Métriques et montants</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <KpiCard
            label="MRR"
            value={<MoneyValue amount={12840} currency="USD" />}
            trend="up"
            trendLabel={<PercentValue value={0.084} />}
          />
          <KpiCard
            label="Locataires"
            value={<NumberValue value={128} />}
            trend="flat"
            trendLabel="Aucun changement"
          />
          <KpiCard
            label="Montant manquant"
            value={<MoneyValue amount={null} currency="EUR" />}
            hint="Vide explicite — pas zéro"
          />
        </div>
      </section>

      <section className="ds-section">
        <h2 className="type-md font-semibold">Filtre + tableau</h2>
        <FilterBar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Filtrer les lignes d’exemple…"
          chips={
            search
              ? [
                  {
                    id: "q",
                    label: `Recherche : ${search}`,
                    onRemove: () => setSearch(""),
                  },
                ]
              : []
          }
          onClearAll={search ? () => setSearch("") : undefined}
        />
        <DataTable
          columns={[
            { id: "name", header: "Compte", cell: (r) => r.name },
            {
              id: "mrr",
              header: "MRR",
              numeric: true,
              align: "right",
              cell: (r) => <MoneyValue amount={r.mrr} currency="USD" />,
            },
            {
              id: "status",
              header: "Statut",
              cell: (r) => <StatusBadge status={r.status} />,
            },
          ]}
          rows={rows}
          rowKey={(r) => r.id}
          emptyTitle="Aucun compte correspondant"
          emptyDescription="Ajustez le filtre de recherche."
          density="compact"
        />
      </section>

      <section className="ds-section">
        <h2 className="type-md font-semibold">Clé / valeur</h2>
        <Card>
          <CardHeader title="Métadonnées de la ressource" />
          <CardBody>
            <KeyValueList
              columns={2}
              items={[
                { label: "Environnement", value: "Verified via theme tokens" },
                { label: "Thème actif", value: activeTheme },
                {
                  label: "Mode",
                  value: isDarkMode ? "Sombre" : "Clair",
                },
                {
                  label: "Familles",
                  value: String(themeFamilies.length),
                  hint: "Familles de thèmes Atlas × clair/sombre",
                },
              ]}
            />
          </CardBody>
        </Card>
      </section>

      <section className="ds-section">
        <h2 className="type-md font-semibold">Familles de thèmes</h2>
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
