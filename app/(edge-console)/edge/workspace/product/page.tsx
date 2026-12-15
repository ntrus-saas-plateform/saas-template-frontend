import { Suspense } from "react";
import { ProductWorkspaceModule } from "@/components/edge/product-workspace/product-workspace-module";
import { EdgeLoadingState } from "@/components/edge/states";

export default function ProductWorkspacePage() {
  return (
    <Suspense fallback={<EdgeLoadingState label="Chargement du produit…" />}>
      <ProductWorkspaceModule />
    </Suspense>
  );
}
