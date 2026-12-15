import type { Metadata } from "next";
import { EdgeCertificationModule } from "@/components/edge/certification/edge-certification-module";

export const metadata: Metadata = {
  title: "Certification de production | Console Edge",
};

/**
 * Edge Admin Console — Production Certification & Evidence Pack (P7.15).
 * Fail-closed certify; revoke clears CERTIFIED. Migration 111.
 */
export default function EdgeCertificationPage() {
  return (
    <div className="space-y-6 p-6" data-testid="edge-certification-page">
      <header className="space-y-1">
        <h1 className="type-xl font-semibold tracking-tight">
          Certification de production
        </h1>
        <p className="type-sm text-[var(--text-muted)]">
          Assemblage, certification et révocation du dossier de preuves via P7.4. Impossible de CERTIFIER si une preuve requise est MISSING ou FAILED. La révocation retire CERTIFIED. p714_agents facultatif pour le SaaS mutualisé. Migration 111.
        </p>
      </header>
      <EdgeCertificationModule />
    </div>
  );
}
