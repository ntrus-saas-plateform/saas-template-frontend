import type { Metadata } from "next";
import { EdgeAcquisitionModule } from "@/components/edge/acquisition/edge-acquisition-module";

export const metadata: Metadata = {
  title: "Acquisition | Console Edge",
  description:
    "Formulaires, candidatures et inscriptions issus du site public",
};

/**
 * Edge Admin Console — Acquisition CX (P10).
 * Header chrome lives in EdgeStudioShell inside the module.
 */
export default function EdgeAcquisitionPage() {
  return (
    <div data-testid="edge-acquisition-page">
      <EdgeAcquisitionModule />
    </div>
  );
}
