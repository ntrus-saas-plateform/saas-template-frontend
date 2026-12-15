import { Suspense } from "react";
import { EdgeWorkHub } from "@/components/edge/cross-workspace/edge-work-hub";
import { EdgeLoadingState } from "@/components/edge/states";

export default function EdgeWorkPage() {
  return (
    <Suspense fallback={<EdgeLoadingState label="Chargement du centre de tâches…" />}>
      <EdgeWorkHub />
    </Suspense>
  );
}
