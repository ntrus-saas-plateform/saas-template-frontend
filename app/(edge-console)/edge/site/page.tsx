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
  { id: "overview", label: "Overview" },
  { id: "settings", label: "Settings" },
  { id: "navigation", label: "Navigation" },
  { id: "pages", label: "Pages" },
  { id: "products", label: "Verticals" },
  { id: "industries", label: "Industries" },
  { id: "segments", label: "Segments" },
  { id: "solutions", label: "Solutions" },
  { id: "capabilities", label: "Capabilities" },
  { id: "pricing", label: "Pricing" },
  { id: "resources", label: "Resources" },
  { id: "media", label: "Media" },
  { id: "partners", label: "Partners" },
  { id: "newsletter", label: "Newsletter" },
  { id: "leads", label: "Leads" },
];

const SECTION_IDS = SECTIONS.map((s) => s.id) as Section[];

const STUDIO_GROUPS: { title: string; itemIds: Section[] }[] = [
  { title: "Overview", itemIds: ["overview", "settings"] },
  { title: "Structure", itemIds: ["navigation", "pages"] },
  {
    title: "Catalog",
    itemIds: ["products", "industries", "segments", "solutions", "capabilities"],
  },
  { title: "Commercial", itemIds: ["pricing"] },
  { title: "Content", itemIds: ["resources", "media", "partners"] },
  { title: "Inbound", itemIds: ["newsletter", "leads"] },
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
  in_review: "Submit review",
  approved: "Approve",
  published: "Publish",
};

function errMessage(err: unknown): string {
  if (err instanceof EdgeApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "Request failed";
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
      throw new Error(`${label} must be a JSON object`);
    }
    return parsed as Record<string, unknown>;
  } catch (e) {
    if (e instanceof SyntaxError) throw new Error(`${label} must be valid JSON`);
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
    <Suspense fallback={<EdgeLoadingState label="Loading site studio…" />}>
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
  const [seedText, setSeedText] = useState("{\n  \n}");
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
            throw new Error("Social links must be a JSON array");
          }
          socialLinks = parsed;
        } catch (e) {
          if (e instanceof SyntaxError) {
            throw new Error("Social links must be valid JSON");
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
          alt: parseJsonObject(mediaAlt, "Alt"),
          productSlug: mediaProductSlug.trim() || null,
          slot: mediaSlot.trim() || null,
          verified: mediaVerified,
        });
      }
      if (section === "pricing" && pricingSlug.trim() && !selectedKey) {
        return edgeApi.site.upsertPricingCopy(
          pricingSlug.trim(),
          parseJsonObject(editorText, "Pricing copy"),
        );
      }
      if (!entityCfg) throw new Error("Nothing to save in this section");
      return entityCfg.upsert(parseJsonObject(editorText, "Entity JSON"));
    },
    onSuccess: () => noteOk("Saved"),
    onError: noteErr,
  });

  const transitionMutation = useMutation({
    mutationFn: async (status: string) => {
      if (!entityCfg || !selectedKey) throw new Error("Select an item first");
      const row = listQuery.data?.find((r) => entityCfg.keyOf(r) === selectedKey);
      return edgeApi.site.transition(
        entityCfg.entityType,
        String(row?.id ?? selectedKey),
        status,
      );
    },
    onSuccess: (_d, status) => noteOk(`Transitioned to ${status}`),
    onError: noteErr,
  });

  const seedMutation = useMutation({
    mutationFn: async () =>
      edgeApi.site.seed(parseJsonObject(seedText, "Seed bundle")),
    onSuccess: () => noteOk("Seed applied"),
    onError: noteErr,
  });

  const leadMutation = useMutation({
    mutationFn: async (input: { id: string; status: string }) =>
      edgeApi.site.updateLeadStatus(input.id, input.status),
    onSuccess: () => noteOk("Lead updated"),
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
      noteOk("Deleted");
    },
    onError: noteErr,
  });

  if (!canRead) {
    return (
      <EdgeForbiddenState description="Requires platform:site:read (or manage/publish)." />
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
      title="Site studio"
      description="Corporate site CMS for adge-site — not Marketing GTM. Edit JSON copy and run the publication workflow."
      groups={studioGroups}
      section={section}
      onSectionChange={(id) => setSection(id as Section)}
      domainLabel="Site CMS"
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
            Corporate site CMS for adge-site — not Marketing GTM. Counts come
            from live Site APIs only.
          </p>
          {overviewCounts.isLoading ? (
            <EdgeLoadingState label="Loading counts…" />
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
                  ["Verticals", overviewCounts.data?.products],
                  ["Nav", overviewCounts.data?.nav],
                  ["Media", overviewCounts.data?.media],
                  ["Leads", overviewCounts.data?.leads],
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
            <p className="type-sm font-medium">Locales (en / fr / sw)</p>
            <p className="type-xs text-[var(--text-muted)]">
              Entity copy is Localized JSON. English is required; French and
              Kiswahili are optional until coverage is complete. Edit Localized
              fields in each section editor — gaps are editorial, not runtime
              errors (site falls back to EN).
            </p>
          </div>
          {canManage ? (
            <div className="space-y-[var(--space-3)]">
              <p className="type-sm font-medium">Seed CMS</p>
              <p className="type-xs text-[var(--text-muted)]">
                Paste a seed JSON bundle or load a file, then POST /site/seed.
              </p>
              <Textarea
                className={`${fieldControlClass} min-h-40 font-mono type-xs`}
                value={seedText}
                onChange={(e) => setSeedText(e.target.value)}
                aria-label="Seed JSON"
              />
              <div className="flex flex-wrap items-center gap-[var(--space-2)]">
                <Input
                  type="file"
                  accept="application/json,.json"
                  className={fieldControlClass}
                  aria-label="Seed file"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setSeedText(await file.text());
                  }}
                />
                <Button
                  type="button"
                  onClick={() => seedMutation.mutate()}
                  disabled={seedMutation.isPending}
                >
                  {seedMutation.isPending ? "Seeding…" : "Seed"}
                </Button>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {section === "settings" ? (
        <section className="max-w-2xl space-y-[var(--space-4)]">
          {settingsQuery.isLoading ? (
            <EdgeLoadingState label="Loading settings…" />
          ) : settingsQuery.isError ? (
            <EdgeErrorState
              description={errMessage(settingsQuery.error)}
              onRetry={() => void settingsQuery.refetch()}
            />
          ) : (
            <>
              <div className="flex items-center gap-[var(--space-2)]">
                <span className="type-sm text-[var(--text-muted)]">Status</span>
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
                  Locales (comma-separated)
                </span>
                <Input
                  className={fieldControlClass}
                  value={settingsLocales}
                  onChange={(e) => setSettingsLocales(e.target.value)}
                />
              </label>
              <label className="block space-y-1">
                <span className="type-xs text-[var(--text-muted)]">
                  Contact JSON
                </span>
                <Textarea
                  className={`${fieldControlClass} min-h-28 font-mono type-xs`}
                  value={settingsContact}
                  onChange={(e) => setSettingsContact(e.target.value)}
                />
              </label>
              <label className="block space-y-1">
                <span className="type-xs text-[var(--text-muted)]">
                  Social links JSON array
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
                    Save settings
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
                          .then(() => noteOk(`Transitioned to ${status}`))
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
            <EdgeLoadingState label="Loading leads…" />
          ) : listQuery.isError ? (
            <EdgeErrorState
              description={errMessage(listQuery.error)}
              onRetry={() => void listQuery.refetch()}
            />
          ) : rows.length === 0 ? (
            <EdgeEmptyState
              title="No leads"
              description="Site inbound leads will appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left type-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
                    <th className="py-2 pr-3 font-medium">Email</th>
                    <th className="py-2 pr-3 font-medium">Intent</th>
                    <th className="py-2 pr-3 font-medium">Vertical</th>
                    <th className="py-2 pr-3 font-medium">Status</th>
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
                          aria-label={`Lead status ${String(lead.email ?? "")}`}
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
                  Pricing vertical slug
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
                      setMsg(`Loaded pricing for ${slug}`);
                      setErr(null);
                    })
                    .catch(noteErr);
                }}
              >
                Load pricing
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
                <span className="type-xs text-[var(--text-muted)]">Alt JSON</span>
                <Textarea
                  className={`${fieldControlClass} min-h-20 font-mono type-xs`}
                  value={mediaAlt}
                  onChange={(e) => setMediaAlt(e.target.value)}
                />
              </label>
              <label className="block space-y-1">
                <span className="type-xs text-[var(--text-muted)]">
                  Vertical slug
                </span>
                <Input
                  className={fieldControlClass}
                  value={mediaProductSlug}
                  onChange={(e) => setMediaProductSlug(e.target.value)}
                />
              </label>
              <label className="block space-y-1">
                <span className="type-xs text-[var(--text-muted)]">Slot</span>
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
                Verified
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
                  Create / upsert media
                </Button>
              </div>
              <div className="sm:col-span-2">
                <SiteMediaUploadPanel
                  canManage={canMedia}
                  onUploaded={(url) => {
                    setMediaUrl(url);
                    setMsg(`R2 upload ready: ${url}`);
                    setErr(null);
                  }}
                />
              </div>
            </div>
          ) : null}

          {listQuery.isLoading ? (
            <EdgeLoadingState label="Loading…" />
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
                    title="No items"
                    description="Use Seed on Overview, or paste JSON and Save."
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
                    JSON editor — Save upserts the object; workflow buttons
                    transition publication status.
                  </p>
                  <Textarea
                    className={`${fieldControlClass} min-h-64 font-mono type-xs`}
                    value={editorText}
                    onChange={(e) => setEditorText(e.target.value)}
                    aria-label="Entity JSON"
                  />
                  <div className="flex flex-wrap gap-[var(--space-2)]">
                    {(canManage || (section === "media" && canMedia)) && (
                      <Button
                        type="button"
                        onClick={() => saveMutation.mutate()}
                        disabled={saveMutation.isPending || !editorText.trim()}
                      >
                        Save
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
                        Delete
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
                        Delete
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
