"use client";

/** The management space of one product: everything shown belongs to the active vertical. */
import { useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  EdgeStudioShell,
  useStudioSectionParam,
  type StudioSectionGroup,
} from "@/components/edge/studio";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeForbiddenState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { productWorkspaceApi, type IdentityContent } from "@/lib/api/product-workspace";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import {
  overviewKey,
  ProductWorkspaceContext,
  SECTION_LIBRARY_KEY,
  unsavedCount,
} from "./context";
import { FormsPanel } from "./forms-panel";
import { IdentityPanel } from "./identity-panel";
import { MediaPanel } from "./media-panel";
import { OfferPanel, OverviewPanel, PreviewButton } from "./overview-panels";
import { PagesPanel } from "./pages-panel";
import { ActivityPanel, PublishingPanel } from "./publishing-panel";
import { RequestsPanel } from "./requests-panel";
import { SettingsPanel } from "./settings-panel";

const PANELS = {
  overview: OverviewPanel,
  identity: IdentityPanel,
  pages: PagesPanel,
  media: MediaPanel,
  offer: OfferPanel,
  settings: SettingsPanel,
  forms: FormsPanel,
  requests: RequestsPanel,
  publishing: PublishingPanel,
  activity: ActivityPanel,
};
type Section = keyof typeof PANELS;
const SECTIONS = Object.keys(PANELS) as Section[];
const GROUPS: StudioSectionGroup[] = [
  {
    title: "Produit",
    items: [
      { id: "overview", label: "Vue d’ensemble" },
      { id: "identity", label: "Identité" },
      { id: "pages", label: "Pages et contenu" },
      { id: "media", label: "Médias" },
    ],
  },
  {
    title: "Commercialisation",
    items: [
      { id: "offer", label: "Offre et applications" },
      { id: "settings", label: "Marchés et vente" },
      { id: "forms", label: "Formulaires" },
      { id: "requests", label: "Demandes clients" },
    ],
  },
  {
    title: "Mise en ligne",
    items: [
      { id: "publishing", label: "Publication" },
      { id: "activity", label: "Journal" },
    ],
  },
];

export function ProductWorkspaceModule() {
  const { activeVerticalId, permissions, isLoading } = useEdgePlatform();
  const [section] = useStudioSectionParam<Section>("overview", SECTIONS);
  const allowed = hasEdgePermission(permissions, "platform:product_workspace:read");
  const query = useQuery({
    queryKey: overviewKey(activeVerticalId ?? ""),
    queryFn: () => productWorkspaceApi.overview(activeVerticalId!),
    enabled: Boolean(activeVerticalId) && allowed,
  });
  const client = useQueryClient();
  // The library is the same for every product: ready before the pages are opened.
  useEffect(() => {
    if (allowed) {
      void client.prefetchQuery({
        queryKey: SECTION_LIBRARY_KEY,
        queryFn: productWorkspaceApi.sectionLibrary,
        staleTime: Infinity,
      });
    }
  }, [allowed, client]);
  const context = useMemo(
    () =>
      query.data && activeVerticalId
        ? { verticalId: activeVerticalId, overview: query.data }
        : null,
    [query.data, activeVerticalId],
  );
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (unsavedCount()) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  if (isLoading) return <EdgeLoadingState label="Chargement…" />;
  if (!activeVerticalId) {
    return (
      <EdgeEmptyState
        title="Choisissez un produit"
        description="Ouvrez l’espace de travail d’un vertical pour gérer son produit."
      />
    );
  }
  if (!allowed) {
    return (
      <EdgeForbiddenState
        title="Accès restreint"
        description="Vous n’avez pas de droit sur l’espace de ce produit."
      />
    );
  }
  if (query.isError) {
    return <EdgeErrorState error={query.error} onRetry={() => void query.refetch()} />;
  }
  if (!context) return <EdgeLoadingState label="Chargement du produit…" />;

  const identity = context.overview.documents.find((d) => d.kind === "IDENTITY")
    ?.content as IdentityContent | undefined;
  const Panel = PANELS[section];
  return (
    <ProductWorkspaceContext.Provider value={context}>
      <EdgeStudioShell
        title={identity?.displayName || context.overview.workspace.verticalName}
        description="Tout ce que le public voit de ce produit, du brouillon à la mise en ligne."
        groups={GROUPS}
        section={section}
        domainLabel="Espace produit"
        actions={<PreviewButton key={activeVerticalId} />}
      >
        <Panel key={activeVerticalId} />
      </EdgeStudioShell>
    </ProductWorkspaceContext.Provider>
  );
}
