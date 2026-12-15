"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fieldControlClass } from "@/components/ui/field-control";
import { Checkbox, Input, Select, Textarea } from "@/components/ui/form";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeForbiddenState,
  EdgeLoadingState,
} from "@/components/edge/states";
import {
  EdgeStudioShell,
  EdgeStudioSplit,
  useStudioSectionParam,
  type StudioSectionGroup,
} from "@/components/edge/studio";
import {
  SiteMediaUploadPanel,
  SiteNewsletterPanel,
  SitePartnersPanel,
} from "@/components/edge/site-newsletter-partners-panels";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import { hasAnyEdgePermission, hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";

type Section =
  | "overview"
  | "settings"
  | "navigation"
  | "pages"
  | "products"
  | "industries"
  | "segments"
  | "solutions"
  | "capabilities"
  | "pricing"
  | "resources"
  | "media"
  | "partners"
  | "newsletter"
  | "leads";

const SECTIONS: { id: Section; label: string }[] = [
  { id: "overview", label: "Vue d’ensemble" },
  { id: "settings", label: "Paramètres" },
  { id: "navigation", label: "Navigation" },
  { id: "pages", label: "Pages" },
  { id: "products", label: "Verticales" },
  { id: "industries", label: "Secteurs" },
  { id: "segments", label: "Segments" },
  { id: "solutions", label: "Solutions" },
  { id: "capabilities", label: "Capacités" },
  { id: "pricing", label: "Tarification" },
  { id: "resources", label: "Ressources" },
  { id: "media", label: "Médias" },
  { id: "partners", label: "Partenaires" },
  { id: "newsletter", label: "Newsletter" },
  { id: "leads", label: "Prospects" },
];

const SECTION_IDS = SECTIONS.map((s) => s.id) as Section[];

const STUDIO_GROUPS: { title: string; itemIds: Section[] }[] = [
  { title: "Vue d’ensemble", itemIds: ["overview", "settings"] },
  { title: "Structure", itemIds: ["navigation", "pages"] },
  {
    title: "Catalogue",
    itemIds: ["products", "industries", "segments", "solutions", "capabilities"],
  },
  { title: "Commercial", itemIds: ["pricing"] },
  { title: "Contenu", itemIds: ["resources", "media", "partners"] },
  { title: "Entrants", itemIds: ["newsletter", "leads"] },
];

type SiteRow = Record<string, unknown> & {
  id?: string;
  publicationStatus?: string;
  status?: string;
};

type EntityCfg = {
  entityType: string;
  list: () => Promise<{ data: unknown }>;
  upsert: (body: Record<string, unknown>) => Promise<unknown>;
  labelOf: (row: SiteRow) => string;
  keyOf: (row: SiteRow) => string;
};

function slugLabel(r: SiteRow, fallback: string) {
  return String(r.name ?? r.slug ?? r.id ?? fallback);
}

const ENTITY_BY_SECTION: Partial<Record<Section, EntityCfg>> = {
  navigation: {
    entityType: "nav",
    list: () => edgeApi.site.listNav(),
    upsert: (b) => edgeApi.site.upsertNav(b),
    labelOf: (r) => String(r.itemKey ?? r.id ?? "nav"),
    keyOf: (r) => String(r.id ?? r.itemKey ?? ""),
  },
  pages: {
    entityType: "page",
    list: () => edgeApi.site.listPages(),
    upsert: (b) => edgeApi.site.upsertPage(b),
    labelOf: (r) => String(r.pageKey ?? r.id ?? "page"),
    keyOf: (r) => String(r.pageKey ?? r.id ?? ""),
  },
  products: {
    entityType: "product",
    list: () => edgeApi.site.listProducts(),
    upsert: (b) => edgeApi.site.upsertProduct(b),
    labelOf: (r) => slugLabel(r, "vertical"),
    keyOf: (r) => String(r.slug ?? r.id ?? ""),
  },
  industries: {
    entityType: "industry",
    list: () => edgeApi.site.listIndustries(),
    upsert: (b) => edgeApi.site.upsertIndustry(b),
    labelOf: (r) => slugLabel(r, "industry"),
    keyOf: (r) => String(r.slug ?? r.id ?? ""),
  },
  segments: {
    entityType: "segment",
    list: () => edgeApi.site.listSegments(),
    upsert: (b) => edgeApi.site.upsertSegment(b),
    labelOf: (r) => slugLabel(r, "segment"),
    keyOf: (r) => String(r.slug ?? r.id ?? ""),
  },
  solutions: {
    entityType: "solution",
    list: () => edgeApi.site.listSolutions(),
    upsert: (b) => edgeApi.site.upsertSolution(b),
    labelOf: (r) => slugLabel(r, "solution"),
    keyOf: (r) => String(r.slug ?? r.id ?? ""),
  },
  capabilities: {
    entityType: "capability",
    list: () => edgeApi.site.listCapabilities(),
    upsert: (b) => edgeApi.site.upsertCapability(b),
    labelOf: (r) => {
      const name = r.name;
      if (name && typeof name === "object" && !Array.isArray(name)) {
        const rec = name as Record<string, unknown>;
        return String(rec.en ?? rec.fr ?? r.slug ?? r.id ?? "capability");
      }
      return String(r.slug ?? r.id ?? "capability");
    },
    keyOf: (r) => String(r.slug ?? r.id ?? ""),
  },
  pricing: {
    entityType: "plan_presentation",
    list: () => edgeApi.site.listPlanPresentations(),
    upsert: (b) => edgeApi.site.upsertPlanPresentation(b),
    labelOf: (r) =>
      String(r.code ?? `${r.productSlug ?? ""}/${r.planCode ?? r.id ?? ""}`),
    keyOf: (r) => String(r.id ?? r.code ?? ""),
  },
  resources: {
    entityType: "resource",
    list: () => edgeApi.site.listResources(),
    upsert: (b) => edgeApi.site.upsertResource(b),
    labelOf: (r) => String(r.slug ?? r.id ?? "resource"),
    keyOf: (r) => String(r.slug ?? r.id ?? ""),
  },
  media: {
    entityType: "media",
    list: () => edgeApi.site.listMedia(),
    upsert: (b) => edgeApi.site.upsertMedia(b),
    labelOf: (r) => String(r.code ?? r.id ?? "media"),
    keyOf: (r) => String(r.id ?? r.code ?? ""),
  },
};

const LEAD_STATUSES = ["new", "reviewed", "routed", "spam", "archived"] as const;
const WORKFLOW = ["in_review", "approved", "published"] as const;
const WORKFLOW_LABELS: Record<(typeof WORKFLOW)[number], string> = {
  in_review: "Soumettre à revue",
  approved: "Approuver",
  published: "Publier",
};

function errMessage(err: unknown): string {
  if (err instanceof EdgeApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "La requête a échoué";
}

function asRows(data: unknown): SiteRow[] {
  return Array.isArray(data) ? (data as SiteRow[]) : [];
}

function pretty(value: unknown): string {
  try {
    return JSON.stringify(value ?? {}, null, 2);
  } catch {
    return "{}";
  }
}

function parseJsonObject(raw: string, label: string): Record<string, unknown> {
  const trimmed = raw.trim();
  if (!trimmed) return {};
  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error(`${label} doit être un objet JSON`);
    }
    return parsed as Record<string, unknown>;
  } catch (e) {
    if (e instanceof SyntaxError) throw new Error(`${label} doit être un JSON valide`);
    throw e;
  }
}

function statusTone(
  status: string | undefined,
): "success" | "warning" | "danger" | "default" {
  switch (status) {
    case "published":
    case "approved":
    case "reviewed":
    case "routed":
      return "success";
    case "in_review":
    case "new":
      return "warning";
    case "archived":
    case "spam":
      return "danger";
    default:
      return "default";
  }
}

function WorkflowButtons({
  disabled,
  pending,
  onTransition,
}: {
  disabled?: boolean;
  pending?: boolean;
  onTransition: (status: string) => void;
}) {
  return (
    <>
      {WORKFLOW.map((status) => (
        <Button
          key={status}
          type="button"
          variant="secondary"
          disabled={disabled || pending}
          onClick={() => onTransition(status)}
        >
          {WORKFLOW_LABELS[status]}
        </Button>
      ))}
    </>
  );
}

export default function EdgeSitePage() {
  return (
    <Suspense fallback={<EdgeLoadingState label="Chargement de l’espace site…" />}>
      <EdgeSiteStudio />
    </Suspense>
  );
}

function EdgeSiteStudio() {
  const queryClient = useQueryClient();
  const { permissions } = useEdgePlatform();
  const permissionKnown = permissions.length > 0;
  const canRead =
    !permissionKnown ||
    hasAnyEdgePermission(permissions, [
      "platform:site:read",
      "platform:site:manage",
      "platform:site:publish",
      "platform:site:leads:read",
      "platform:site:newsletter:read",
      "platform:site:partners:manage",
    ]);
  const canManage =
    !permissionKnown || hasEdgePermission(permissions, "platform:site:manage");
  const canPublish =
    !permissionKnown || hasEdgePermission(permissions, "platform:site:publish");
  const canMedia =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:site:media:manage") ||
    canManage;
  const canLeads =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:site:leads:manage");
  const canNewsletterRead =
    !permissionKnown ||
    hasAnyEdgePermission(permissions, [
      "platform:site:newsletter:read",
      "platform:site:newsletter:manage",
      "platform:site:newsletter:send",
      "platform:site:manage",
    ]);
  const canNewsletterManage =
    !permissionKnown ||
    hasAnyEdgePermission(permissions, [
      "platform:site:newsletter:manage",
      "platform:site:manage",
    ]);
  const canNewsletterSend =
    !permissionKnown ||
    hasAnyEdgePermission(permissions, [
      "platform:site:newsletter:send",
      "platform:site:manage",
    ]);
  const canPartnersManage =
    !permissionKnown ||
    hasAnyEdgePermission(permissions, [
      "platform:site:partners:manage",
      "platform:site:manage",
    ]);

  const [section, setSection] = useStudioSectionParam<Section>(
    "overview",
    SECTION_IDS,
  );
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [editorText, setEditorText] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pricingSlug, setPricingSlug] = useState("");
  const [settingsLocales, setSettingsLocales] = useState("en,fr");
  const [settingsContact, setSettingsContact] = useState("{}");
  const [settingsSocial, setSettingsSocial] = useState("[]");
  const [mediaCode, setMediaCode] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaAlt, setMediaAlt] = useState("{}");
  const [mediaProductSlug, setMediaProductSlug] = useState("");
  const [mediaSlot, setMediaSlot] = useState("");
  const [mediaVerified, setMediaVerified] = useState(false);

  const studioGroups: StudioSectionGroup[] = useMemo(
    () =>
      STUDIO_GROUPS.map((g) => ({
        title: g.title,
        items: g.itemIds.map((id) => {
          const s = SECTIONS.find((x) => x.id === id)!;
          return { id: s.id, label: s.label };
        }),
      })),
    [],
  );

  useEffect(() => {
    setSelectedKey(null);
    setEditorText("");
    setMsg(null);
    setErr(null);
  }, [section]);

  const entityCfg = ENTITY_BY_SECTION[section];

  const listQuery = useQuery({
    queryKey: ["edge", "site", section],
    enabled: canRead && section !== "overview" && section !== "settings" && section !== "newsletter" && section !== "partners",
    queryFn: async () => {
      if (section === "leads") {
        const { data } = await edgeApi.site.listLeads();
        return asRows(data);
      }
      if (!entityCfg) return [] as SiteRow[];
      const { data } = await entityCfg.list();
      return asRows(data);
    },
  });

  const settingsQuery = useQuery({
    queryKey: ["edge", "site", "settings"],
    enabled: canRead && (section === "settings" || section === "overview"),
    queryFn: async () => {
      const { data } = await edgeApi.site.getSettings();
      return data as SiteRow | null;
    },
  });

  const overviewCounts = useQuery({
    queryKey: ["edge", "site", "overview-counts"],
    enabled: canRead && section === "overview",
    queryFn: async () => {
      const [pages, products, nav, leads, media] = await Promise.all([
        edgeApi.site.listPages(),
        edgeApi.site.listProducts(),
        edgeApi.site.listNav(),
        edgeApi.site.listLeads().catch(() => ({ data: [] })),
        edgeApi.site.listMedia().catch(() => ({ data: [] })),
      ]);
      return {
        pages: asRows(pages.data).length,
        products: asRows(products.data).length,
        nav: asRows(nav.data).length,
        leads: asRows(leads.data).length,
        media: asRows(media.data).length,
      };
    },
  });

  useEffect(() => {
    if (!settingsQuery.data || section !== "settings") return;
    const s = settingsQuery.data;
    setSettingsLocales(
      Array.isArray(s.locales) ? (s.locales as string[]).join(",") : "en,fr",
    );
    setSettingsContact(pretty(s.contact ?? {}));
    setSettingsSocial(pretty(s.socialLinks ?? []));
  }, [settingsQuery.data, section]);

  useEffect(() => {
    if (!selectedKey || !listQuery.data || !entityCfg) return;
    const row = listQuery.data.find((r) => entityCfg.keyOf(r) === selectedKey);
    if (row) setEditorText(pretty(row));
  }, [selectedKey, listQuery.data, entityCfg]);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["edge", "site"] });
  };

  const noteOk = (text: string) => {
    setMsg(text);
    setErr(null);
    invalidate();
  };
  const noteErr = (e: unknown) => {
    setErr(errMessage(e));
    setMsg(null);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (section === "settings") {
        const contact = parseJsonObject(settingsContact, "Contact");
        let socialLinks: unknown[] = [];
        try {
          const parsed = JSON.parse(settingsSocial.trim() || "[]") as unknown;
          if (!Array.isArray(parsed)) {
            throw new Error("Les liens sociaux doivent être un tableau JSON");
          }
          socialLinks = parsed;
        } catch (e) {
          if (e instanceof SyntaxError) {
            throw new Error("Les liens sociaux doivent être un JSON valide");
          }
          throw e;
        }
        return edgeApi.site.upsertSettings({
          code: "default",
          locales: settingsLocales
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean),
          contact,
          socialLinks,
        });
      }
      if (section === "media" && !selectedKey) {
        return edgeApi.site.upsertMedia({
          code: mediaCode.trim(),
          url: mediaUrl.trim(),
          alt: parseJsonObject(mediaAlt, "Texte alternatif"),
          productSlug: mediaProductSlug.trim() || null,
          slot: mediaSlot.trim() || null,
          verified: mediaVerified,
        });
      }
      if (section === "pricing" && pricingSlug.trim() && !selectedKey) {
        return edgeApi.site.upsertPricingCopy(
          pricingSlug.trim(),
          parseJsonObject(editorText, "Textes des tarifs"),
        );
      }
      if (!entityCfg) throw new Error("Rien à enregistrer dans cette section");
      return entityCfg.upsert(parseJsonObject(editorText, "Entité (JSON)"));
    },
    onSuccess: () => noteOk("Enregistré"),
    onError: noteErr,
  });

  const transitionMutation = useMutation({
    mutationFn: async (status: string) => {
      if (!entityCfg || !selectedKey) throw new Error("Sélectionnez d’abord un élément");
      const row = listQuery.data?.find((r) => entityCfg.keyOf(r) === selectedKey);
      return edgeApi.site.transition(
        entityCfg.entityType,
        String(row?.id ?? selectedKey),
        status,
      );
    },
    onSuccess: (_d, status) => noteOk(`Passé à ${status}`),
    onError: noteErr,
  });

  const leadMutation = useMutation({
    mutationFn: async (input: { id: string; status: string }) =>
      edgeApi.site.updateLeadStatus(input.id, input.status),
    onSuccess: () => noteOk("Prospect mis à jour"),
    onError: noteErr,
  });

  const deleteMutation = useMutation({
    mutationFn: async (input: { kind: "media" | "nav"; id: string }) =>
      input.kind === "media"
        ? edgeApi.site.deleteMedia(input.id)
        : edgeApi.site.deleteNav(input.id),
    onSuccess: () => {
      setSelectedKey(null);
      setEditorText("");
      noteOk("Supprimé");
    },
    onError: noteErr,
  });

  if (!canRead) {
    return (
      <EdgeForbiddenState description="Nécessite platform:site:read (ou manage/publish)." />
    );
  }

  const rows = listQuery.data ?? [];
  const selected = rows.find(
    (r) => (entityCfg?.keyOf(r) ?? String(r.id)) === selectedKey,
  );
  const showEntityStudio =
    !!entityCfg &&
    section !== "overview" &&
    section !== "settings" &&
    section !== "leads" &&
    section !== "newsletter" &&
    section !== "partners";

  return (
    <EdgeStudioShell
      title="Espace site"
      description="CMS du site institutionnel adge-site — pas le marketing. Modifiez les textes JSON et lancez le circuit de publication."
      groups={studioGroups}
      section={section}
      onSectionChange={(id) => setSection(id as Section)}
      domainLabel="CMS du site"
      actions={
        <>
          {msg ? (
            <p className="type-sm text-[var(--success)]" role="status">
              {msg}
            </p>
          ) : null}
          {err ? (
            <p className="type-sm text-[var(--danger)]" role="alert">
              {err}
            </p>
          ) : null}
        </>
      }
    >
      {section === "overview" ? (
        <section className="space-y-[var(--space-4)]">
          <p className="type-sm text-[var(--text-secondary)]">
            CMS du site institutionnel adge-site — pas le marketing. Les chiffres proviennent uniquement des API du site en direct.
          </p>
          {overviewCounts.isLoading ? (
            <EdgeLoadingState label="Chargement des chiffres…" />
          ) : overviewCounts.isError ? (
            <EdgeErrorState
              description={errMessage(overviewCounts.error)}
              onRetry={() => void overviewCounts.refetch()}
            />
          ) : (
            <div className="grid gap-[var(--space-4)] sm:grid-cols-2 md:grid-cols-5">
              {(
                [
                  ["Pages", overviewCounts.data?.pages],
                  ["Verticales", overviewCounts.data?.products],
                  ["Nav.", overviewCounts.data?.nav],
                  ["Médias", overviewCounts.data?.media],
                  ["Prospects", overviewCounts.data?.leads],
                ] as const
              ).map(([label, value]) => (
                <div key={label}>
                  <p className="type-xs text-[var(--text-muted)]">{label}</p>
                  <p className="type-lg font-semibold">{value ?? "—"}</p>
                </div>
              ))}
            </div>
          )}
          <div className="space-y-[var(--space-2)] rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-3)]">
            <p className="type-sm font-medium">Langues (en / fr / sw)</p>
            <p className="type-xs text-[var(--text-muted)]">
              Les textes des entités sont du JSON localisé. L’anglais est obligatoire ; le français et le kiswahili sont facultatifs tant que la couverture n’est pas complète. Modifiez les champs localisés dans l’éditeur de chaque section — les manques sont éditoriaux, pas des erreurs d’exécution (le site se replie sur l’anglais).
            </p>
          </div>
        </section>
      ) : null}

      {section === "settings" ? (
        <section className="max-w-2xl space-y-[var(--space-4)]">
          {settingsQuery.isLoading ? (
            <EdgeLoadingState label="Chargement des paramètres…" />
          ) : settingsQuery.isError ? (
            <EdgeErrorState
              description={errMessage(settingsQuery.error)}
              onRetry={() => void settingsQuery.refetch()}
            />
          ) : (
            <>
              <div className="flex items-center gap-[var(--space-2)]">
                <span className="type-sm text-[var(--text-muted)]">Statut</span>
                <Badge
                  variant={statusTone(
                    settingsQuery.data?.publicationStatus as string | undefined,
                  )}
                >
                  {String(settingsQuery.data?.publicationStatus ?? "—")}
                </Badge>
              </div>
              <label className="block space-y-1">
                <span className="type-xs text-[var(--text-muted)]">
                  Langues (séparées par des virgules)
                </span>
                <Input
                  className={fieldControlClass}
                  value={settingsLocales}
                  onChange={(e) => setSettingsLocales(e.target.value)}
                />
              </label>
              <label className="block space-y-1">
                <span className="type-xs text-[var(--text-muted)]">
                  Contact (JSON)
                </span>
                <Textarea
                  className={`${fieldControlClass} min-h-28 font-mono type-xs`}
                  value={settingsContact}
                  onChange={(e) => setSettingsContact(e.target.value)}
                />
              </label>
              <label className="block space-y-1">
                <span className="type-xs text-[var(--text-muted)]">
                  Tableau JSON des liens sociaux
                </span>
                <Textarea
                  className={`${fieldControlClass} min-h-28 font-mono type-xs`}
                  value={settingsSocial}
                  onChange={(e) => setSettingsSocial(e.target.value)}
                />
              </label>
              {canManage ? (
                <div className="flex flex-wrap gap-[var(--space-2)]">
                  <Button
                    type="button"
                    onClick={() => saveMutation.mutate()}
                    disabled={saveMutation.isPending}
                  >
                    Enregistrer les paramètres
                  </Button>
                  {canPublish && settingsQuery.data?.id ? (
                    <WorkflowButtons
                      pending={false}
                      onTransition={(status) => {
                        void edgeApi.site
                          .transition(
                            "settings",
                            String(settingsQuery.data!.id),
                            status,
                          )
                          .then(() => noteOk(`Passé à ${status}`))
                          .catch(noteErr);
                      }}
                    />
                  ) : null}
                </div>
              ) : null}
            </>
          )}
        </section>
      ) : null}

      {section === "newsletter" ? (
        <SiteNewsletterPanel
          canRead={canNewsletterRead}
          canManage={canNewsletterManage}
          canSend={canNewsletterSend}
        />
      ) : null}

      {section === "partners" ? (
        <SitePartnersPanel
          canRead={canRead || canPartnersManage}
          canManage={canPartnersManage}
        />
      ) : null}

      {section === "leads" ? (

        <section className="space-y-[var(--space-3)]">
          {listQuery.isLoading ? (
            <EdgeLoadingState label="Chargement des prospects…" />
          ) : listQuery.isError ? (
            <EdgeErrorState
              description={errMessage(listQuery.error)}
              onRetry={() => void listQuery.refetch()}
            />
          ) : rows.length === 0 ? (
            <EdgeEmptyState
              title="Aucun prospect"
              description="Les prospects entrants du site apparaîtront ici."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left type-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
                    <th className="py-2 pr-3 font-medium">E-mail</th>
                    <th className="py-2 pr-3 font-medium">Intention</th>
                    <th className="py-2 pr-3 font-medium">Verticale</th>
                    <th className="py-2 pr-3 font-medium">Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((lead) => (
                    <tr
                      key={String(lead.id)}
                      className="border-b border-[var(--border)]"
                    >
                      <td className="py-2 pr-3">{String(lead.email ?? "")}</td>
                      <td className="py-2 pr-3">{String(lead.intent ?? "")}</td>
                      <td className="py-2 pr-3">
                        {String(lead.productSlug ?? "—")}
                      </td>
                      <td className="py-2 pr-3">
                        <Select
                          className={fieldControlClass}
                          value={String(lead.status ?? "new")}
                          disabled={!canLeads || leadMutation.isPending}
                          onChange={(e) =>
                            leadMutation.mutate({
                              id: String(lead.id),
                              status: e.target.value,
                            })
                          }
                          aria-label={`Statut du prospect ${String(lead.email ?? "")}`}
                        >
                          {LEAD_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </Select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}

      {showEntityStudio && entityCfg ? (
        <section className="space-y-[var(--space-4)]">
          {section === "pricing" ? (
            <div className="flex flex-wrap items-end gap-[var(--space-2)]">
              <label className="block space-y-1">
                <span className="type-xs text-[var(--text-muted)]">
                  Slug de la verticale (tarifs)
                </span>
                <Input
                  className={fieldControlClass}
                  value={pricingSlug}
                  onChange={(e) => setPricingSlug(e.target.value)}
                  placeholder="vertical-slug"
                />
              </label>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  const slug = pricingSlug.trim();
                  if (!slug) return;
                  void edgeApi.site
                    .getPricingCopy(slug)
                    .then(({ data }) => {
                      setSelectedKey(null);
                      setEditorText(
                        pretty(data ?? { productSlug: slug, copy: {} }),
                      );
                      setMsg(`Tarifs chargés pour ${slug}`);
                      setErr(null);
                    })
                    .catch(noteErr);
                }}
              >
                Charger les tarifs
              </Button>
            </div>
          ) : null}

          {section === "media" && canMedia ? (
            <div className="grid max-w-2xl gap-[var(--space-3)] sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="type-xs text-[var(--text-muted)]">Code</span>
                <Input
                  className={fieldControlClass}
                  value={mediaCode}
                  onChange={(e) => setMediaCode(e.target.value)}
                />
              </label>
              <label className="block space-y-1">
                <span className="type-xs text-[var(--text-muted)]">URL</span>
                <Input
                  className={fieldControlClass}
                  value={mediaUrl}
                  onChange={(e) => setMediaUrl(e.target.value)}
                />
              </label>
              <label className="block space-y-1 sm:col-span-2">
                <span className="type-xs text-[var(--text-muted)]">Texte alternatif (JSON)</span>
                <Textarea
                  className={`${fieldControlClass} min-h-20 font-mono type-xs`}
                  value={mediaAlt}
                  onChange={(e) => setMediaAlt(e.target.value)}
                />
              </label>
              <label className="block space-y-1">
                <span className="type-xs text-[var(--text-muted)]">
                  Slug de la verticale
                </span>
                <Input
                  className={fieldControlClass}
                  value={mediaProductSlug}
                  onChange={(e) => setMediaProductSlug(e.target.value)}
                />
              </label>
              <label className="block space-y-1">
                <span className="type-xs text-[var(--text-muted)]">Emplacement</span>
                <Input
                  className={fieldControlClass}
                  value={mediaSlot}
                  onChange={(e) => setMediaSlot(e.target.value)}
                />
              </label>
              <Checkbox
                checked={mediaVerified}
                onChange={(e) => setMediaVerified(e.target.checked)}
              >
                Vérifié
              </Checkbox>
              <div className="sm:col-span-2">
                <Button
                  type="button"
                  onClick={() => {
                    setSelectedKey(null);
                    saveMutation.mutate();
                  }}
                  disabled={saveMutation.isPending || !mediaCode || !mediaUrl}
                >
                  Créer ou mettre à jour un média
                </Button>
              </div>
              <div className="sm:col-span-2">
                <SiteMediaUploadPanel
                  canManage={canMedia}
                  onUploaded={(url) => {
                    setMediaUrl(url);
                    setMsg(`Téléversement R2 prêt : ${url}`);
                    setErr(null);
                  }}
                />
              </div>
            </div>
          ) : null}

          {listQuery.isLoading ? (
            <EdgeLoadingState label="Chargement…" />
          ) : listQuery.isError ? (
            <EdgeErrorState
              description={errMessage(listQuery.error)}
              onRetry={() => void listQuery.refetch()}
            />
          ) : (
            <EdgeStudioSplit
              master={
                rows.length === 0 ? (
                  <EdgeEmptyState
                    title="Aucun élément"
                    description="Créez un enregistrement ou collez du JSON, puis enregistrez."
                  />
                ) : (
                  <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)]">
                    {rows.map((row) => {
                      const key = entityCfg.keyOf(row);
                      const active = key === selectedKey;
                      return (
                        <li key={key}>
                          <button
                            type="button"
                            className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left type-sm ${
                              active
                                ? "bg-[var(--bg-muted)]"
                                : "hover:bg-[var(--bg-muted)]/60"
                            }`}
                            onClick={() => setSelectedKey(key)}
                          >
                            <span className="truncate font-medium">
                              {entityCfg.labelOf(row)}
                            </span>
                            <Badge
                              variant={statusTone(
                                row.publicationStatus as string | undefined,
                              )}
                            >
                              {String(row.publicationStatus ?? "—")}
                            </Badge>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )
              }
              detail={
                <div className="space-y-[var(--space-3)]">
                  <p className="type-xs text-[var(--text-muted)]">
                    Éditeur JSON — Enregistrer crée ou met à jour l’objet ; les boutons du circuit changent le statut de publication.
                  </p>
                  <Textarea
                    className={`${fieldControlClass} min-h-64 font-mono type-xs`}
                    value={editorText}
                    onChange={(e) => setEditorText(e.target.value)}
                    aria-label="Entité (JSON)"
                  />
                  <div className="flex flex-wrap gap-[var(--space-2)]">
                    {(canManage || (section === "media" && canMedia)) && (
                      <Button
                        type="button"
                        onClick={() => saveMutation.mutate()}
                        disabled={saveMutation.isPending || !editorText.trim()}
                      >
                        Enregistrer
                      </Button>
                    )}
                    {canPublish && selectedKey ? (
                      <WorkflowButtons
                        pending={transitionMutation.isPending}
                        onTransition={(status) =>
                          transitionMutation.mutate(status)
                        }
                      />
                    ) : null}
                    {section === "media" && canMedia && selected?.id ? (
                      <Button
                        type="button"
                        variant="danger"
                        onClick={() =>
                          deleteMutation.mutate({
                            kind: "media",
                            id: String(selected.id),
                          })
                        }
                        disabled={deleteMutation.isPending}
                      >
                        Supprimer
                      </Button>
                    ) : null}
                    {section === "navigation" && canManage && selected?.id ? (
                      <Button
                        type="button"
                        variant="danger"
                        onClick={() =>
                          deleteMutation.mutate({
                            kind: "nav",
                            id: String(selected.id),
                          })
                        }
                        disabled={deleteMutation.isPending}
                      >
                        Supprimer
                      </Button>
                    ) : null}
                  </div>
                </div>
              }
            />
          )}
        </section>
      ) : null}
    </EdgeStudioShell>
  );
}
