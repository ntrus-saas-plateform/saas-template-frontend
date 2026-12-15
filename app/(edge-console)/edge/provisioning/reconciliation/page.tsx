import type { Metadata } from "next";
import { EdgeReconciliationModule } from "@/components/edge/reconciliation/edge-reconciliation-module";

export const metadata: Metadata = {
  title: "Rapprochement et gouvernance | Console Edge",
};

/**
 * Edge Admin Console — Reconciliation & Operational Governance (P7.13).
 * Drift detection, waivers, remediations via P7.4 — unreachable ⇒ UNKNOWN.
 */
export default function EdgeReconciliationPage() {
  return (
    <div className="space-y-6 p-6" data-testid="edge-reconciliation-page">
      <header className="space-y-1">
        <h1 className="type-xl font-semibold tracking-tight">
          Rapprochement et gouvernance opérationnelle
        </h1>
        <p className="type-sm text-[var(--text-muted)]">
          Dérive / manquant / inattendu / UNKNOWN. Un délai dépassé ≠ supprimé. Correction automatique seulement si éligible + politique + réversible — sinon approbation. Pas de suppression aveugle. Migration 109 (108 = P8).
        </p>
      </header>
      <EdgeReconciliationModule />
    </div>
  );
}
