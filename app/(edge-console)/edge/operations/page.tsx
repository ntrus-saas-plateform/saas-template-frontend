import { Suspense } from "react";
import type { Metadata } from "next";
import { EdgeOperationsModule } from "@/components/edge/platform-operations/edge-operations-module";
import { EdgeLoadingState } from "@/components/edge/states";

export const metadata: Metadata = {
  title: "Opérations | Console Edge",
  description:
    "Services, incidents et état de la plateforme",
};

/**
 * Edge Admin Console — Platform Operations Center (P9).
 * Shell pads; studio shell shows dual-mode context banner.
 */
export default function EdgeOperationsPage() {
  return (
    <div data-testid="edge-operations-page">
      <Suspense fallback={<EdgeLoadingState label="Chargement des opérations…" />}>
        <EdgeOperationsModule />
      </Suspense>
    </div>
  );
}
