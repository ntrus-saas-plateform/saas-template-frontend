"use client";

/**
 * Verticals studio — list, create, lifecycle, configuration, and memberships.
 * Wired to Edge control-plane APIs only (no invented state).
 */
import { Suspense, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fieldControlClass } from "@/components/ui/field-control";
import { Select } from "@/components/ui/form";
import { FilterBar } from "@/components/ui/filter-bar";
import { StatusBadge } from "@/components/ui/status-badge";
import { BackLink } from "@/components/ui/back-link";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
import { RuntimeStatusDot } from "@/components/edge/status/runtime-status";
import { VerticalClassificationEditor } from "@/components/edge/verticals/vertical-classification-editor";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeForbiddenState,
  EdgeLoadingState,
} from "@/components/edge/states";
import {
  EdgeStudioShell,
  useStudioSectionParam,
  type StudioSectionGroup,
} from "@/components/edge/studio";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { classificationMessage as c } from "@/lib/i18n/classification-messages";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import { usePreferences } from "@/providers/preferences-provider";
import type { EdgeVertical } from "@/types/edge";

function errMessage(err: unknown): string {
  if (err instanceof EdgeApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "La requête a échoué";
}

function verticalLabel(v: EdgeVertical) {
  return v.displayName ?? v.name ?? v.code ?? v.id;
}

function VerticalVisualFields({
  imageRef,
  onImageRefChange,
  colors,
  onColorChange,
}: {
  imageRef: string;
  onImageRefChange: (value: string) => void;
  colors: { primary: string; secondary: string; accent: string };
  onColorChange: (key: keyof typeof colors, value: string) => void;
}) {
  const { locale } = usePreferences();
  return (
    <fieldset className="space-y-3 rounded-[var(--radius-sm)] border border-[var(--border)] p-3">
      <legend className="px-1 type-xs font-medium text-[var(--text-secondary)]">
        {c(locale, "colors")}
      </legend>
      <label className="block space-y-1">
        <span className="type-xs text-[var(--text-muted)]">{c(locale, "imageRef")}</span>
        <input
          className={fieldControlClass}
          value={imageRef}
          onChange={(event) => onImageRefChange(event.target.value)}
          placeholder="asset://verticals/image"
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        {(["primary", "secondary", "accent"] as const).map((key) => (
          <label key={key} className="space-y-1">
            <span className="type-xs capitalize text-[var(--text-muted)]">
              {c(locale, key === "primary" ? "primaryColor" : key === "secondary" ? "secondaryColor" : "accentColor")}
            </span>
            <input
              className={fieldControlClass}
              value={colors[key]}
              onChange={(event) => onColorChange(key, event.target.value)}
              placeholder="#2563eb"
              inputMode="text"
              maxLength={9}
              pattern="^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$"
            />
          </label>
        ))}
      </div>
      <p className="type-xs text-[var(--text-muted)]">
        {c(locale, "imageThemeNote")}
      </p>
    </fieldset>
  );
}

function VerticalTranslationFields({
  values,
  onChange,
}: {
  values: {
    frenchName: string;
    swahiliName: string;
    frenchDescription: string;
    swahiliDescription: string;
  };
  onChange: (
    field: keyof typeof values,
    value: string,
  ) => void;
}) {
  const { locale } = usePreferences();
  return (
    <fieldset className="grid gap-3 rounded-[var(--radius-sm)] border border-[var(--border)] p-3 sm:grid-cols-2">
      <legend className="px-1 type-xs font-medium text-[var(--text-secondary)]">
        {c(locale, "localizedContent")}
      </legend>
      {(
        [
          ["frenchName", "frenchName"],
          ["swahiliName", "swahiliName"],
        ] as const
      ).map(([field, label]) => (
        <label key={field} className="space-y-1">
          <span className="type-xs text-[var(--text-muted)]">{c(locale, label)}</span>
          <input
            className={fieldControlClass}
            value={values[field]}
            onChange={(event) => onChange(field, event.target.value)}
          />
        </label>
      ))}
      {(
        [
          ["frenchDescription", "frenchDescription"],
          ["swahiliDescription", "swahiliDescription"],
        ] as const
      ).map(([field, label]) => (
        <label key={field} className="space-y-1">
          <span className="type-xs text-[var(--text-muted)]">{c(locale, label)}</span>
          <textarea
            className={fieldControlClass}
            rows={2}
            value={values[field]}
            onChange={(event) => onChange(field, event.target.value)}
          />
        </label>
      ))}
    </fieldset>
  );
}

function slugify(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);
}

const LIST_TABS = [
  { id: "registry", label: "Registre" },
  { id: "create", label: "Créer" },
] as const;

type ListTabId = (typeof LIST_TABS)[number]["id"];

const LIST_SECTION_IDS = LIST_TABS.map((t) => t.id) as ListTabId[];

const LIST_STUDIO_GROUPS: { title: string; itemIds: ListTabId[] }[] = [
  { title: "Registre", itemIds: ["registry"] },
  { title: "Créer", itemIds: ["create"] },
];

export function EdgeVerticalsListStudio() {
  return (
    <Suspense fallback={<EdgeLoadingState label="Chargement de l’espace verticales…" />}>
      <EdgeVerticalsListInner />
    </Suspense>
  );
}

function EdgeVerticalsListInner() {
  const { permissions } = useEdgePlatform();
  const permissionKnown = permissions.length > 0;
  const allowed =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:verticals:read");
  const canCreate =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:verticals:create");
  const [tab, setTab] = useStudioSectionParam<ListTabId>("registry", LIST_SECTION_IDS);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const queryClient = useQueryClient();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (searchParams.get("create") === "1" && canCreate) {
      setTab("create");
    }
  }, [searchParams, canCreate, setTab]);

  const query = useQuery({
    queryKey: ["edge", "verticals", "studio", search, status],
    enabled: allowed,
    queryFn: async () => {
      const qs = new URLSearchParams({ page: "1", limit: "100" });
      if (search.trim()) qs.set("search", search.trim());
      if (status) qs.set("status", status);
      const { data } = await edgeApi.listVerticals(qs.toString());
      return data ?? [];
    },
  });

  const [code, setCode] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [imageRef, setImageRef] = useState("");
  const [primaryColor, setPrimaryColor] = useState("");
  const [secondaryColor, setSecondaryColor] = useState("");
  const [accentColor, setAccentColor] = useState("");
  const [frenchDisplayName, setFrenchDisplayName] = useState("");
  const [swahiliDisplayName, setSwahiliDisplayName] = useState("");
  const [frenchDescription, setFrenchDescription] = useState("");
  const [swahiliDescription, setSwahiliDescription] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const createMutation = useMutation({
    mutationFn: async () =>
      edgeApi.createVertical({
        code: code.trim().toUpperCase(),
        slug: slug.trim() || slugify(displayName || code),
        displayName: displayName.trim(),
        description: description.trim() || null,
        imageRef: imageRef.trim() || null,
        themeColors: {
          ...(primaryColor.trim() ? { primary: primaryColor.trim() } : {}),
          ...(secondaryColor.trim() ? { secondary: secondaryColor.trim() } : {}),
          ...(accentColor.trim() ? { accent: accentColor.trim() } : {}),
        },
        translations: {
          en: {
            displayName: displayName.trim(),
            description: description.trim() || null,
          },
          ...(frenchDisplayName.trim() || frenchDescription.trim()
            ? {
                fr: {
                  ...(frenchDisplayName.trim()
                    ? { displayName: frenchDisplayName.trim() }
                    : {}),
                  ...(frenchDescription.trim()
                    ? { description: frenchDescription.trim() }
                    : {}),
                },
              }
            : {}),
          ...(swahiliDisplayName.trim() || swahiliDescription.trim()
            ? {
                sw: {
                  ...(swahiliDisplayName.trim()
                    ? { displayName: swahiliDisplayName.trim() }
                    : {}),
                  ...(swahiliDescription.trim()
                    ? { description: swahiliDescription.trim() }
                    : {}),
                },
              }
            : {}),
        },
      }),
    onSuccess: async (res) => {
      setFormError(null);
      await queryClient.invalidateQueries({ queryKey: ["edge", "verticals"] });
      if (res.data?.id) router.push(`/edge/verticals/${res.data.id}`);
    },
    onError: (err) => setFormError(errMessage(err)),
  });

  const studioGroups: StudioSectionGroup[] = useMemo(() => {
    const ids = canCreate
      ? LIST_SECTION_IDS
      : LIST_SECTION_IDS.filter((id) => id !== "create");
    return LIST_STUDIO_GROUPS.map((g) => ({
      title: g.title,
      items: g.itemIds
        .filter((id) => ids.includes(id))
        .map((id) => {
          const t = LIST_TABS.find((x) => x.id === id)!;
          return { id: t.id, label: t.label };
        }),
    })).filter((g) => g.items.length > 0);
  }, [canCreate]);

  if (!allowed) {
    return (
      <EdgeForbiddenState description="Nécessite platform:verticals:read." />
    );
  }

  return (
    <EdgeStudioShell
      title="Espace verticales"
      description="Créez, activez et administrez des espaces sectoriels. La configuration technique et le contrôle des backends métier se gèrent dans l’espace verticales."
      groups={studioGroups}
      section={tab}
      onSectionChange={(id) => setTab(id as ListTabId)}
      actions={
        <div className="flex flex-wrap gap-[var(--space-2)]">
          <Button asChild variant="outline">
            <Link href="/edge/catalog">Catalogue des verticales</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/edge/backends">Backends (BB)</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/edge/provisioning/product-controls">
              Contrôle des verticales
            </Link>
          </Button>
        </div>
      }
    >

      {tab === "registry" ? (
        <section className="space-y-[var(--space-4)]">
          <FilterBar
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Rechercher par code ou nom…"
            chips={
              status
                ? [
                    {
                      id: "status",
                      label: `Statut : ${status}`,
                      onRemove: () => setStatus(""),
                    },
                  ]
                : []
            }
            onClearAll={
              search || status
                ? () => {
                    setSearch("");
                    setStatus("");
                  }
                : undefined
            }
            actions={
              <>
                <Select
                  className={`${fieldControlClass} max-w-[14rem]`}
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  aria-label="Filtrer les verticales par statut"
                >
                  <option value="">Tous les statuts</option>
                  {[
                    "DRAFT",
                    "CONFIGURING",
                    "READY_FOR_ACTIVATION",
                    "ACTIVE",
                    "SUSPENDED",
                    "DEACTIVATED",
                    "DEPRECATED",
                    "RETIRED",
                    "ARCHIVED",
                  ].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </Select>
                <Button
                  variant="outline"
                  onClick={() => void query.refetch()}
                  disabled={query.isFetching}
                >
                  Actualiser
                </Button>
              </>
            }
          />

          {query.isLoading ? <EdgeLoadingState /> : null}
          {query.isError ? (
            <EdgeErrorState
              description={errMessage(query.error)}
              onRetry={() => void query.refetch()}
            />
          ) : null}
          {query.isSuccess && !query.data.length ? (
            <EdgeEmptyState
              title="Aucune verticale"
              description="Créez une verticale pour commencer à administrer des espaces sectoriels."
              actionLabel={canCreate ? "Créer une verticale" : undefined}
              onAction={canCreate ? () => setTab("create") : undefined}
            />
          ) : null}
          {query.isSuccess && query.data.length ? (
            <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)]">
              {query.data.map((v) => (
                <li key={v.id}>
                  <Link
                    href={`/edge/verticals/${v.id}`}
                    className="flex items-center justify-between gap-[var(--space-3)] px-[var(--space-4)] py-[var(--space-3)] hover:bg-[var(--surface-muted)]"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-[var(--text-primary)]">
                        {verticalLabel(v)}
                      </span>
                      <span className="type-xs text-[var(--text-muted)]">
                        {[v.code, v.slug].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-[var(--space-3)]">
                      <RuntimeStatusDot verticalId={v.id} />
                      <StatusBadge
                        status={v.status ?? undefined}
                        label={v.status ?? "—"}
                      />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      {tab === "create" && canCreate ? (
        <div className="max-w-xl space-y-[var(--space-4)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
          <h2 className="type-md font-semibold text-[var(--text-primary)]">
            Créer une verticale
          </h2>
          <label className="block space-y-1">
            <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Code
            </span>
            <input
              className={fieldControlClass}
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                if (!slug) setSlug(slugify(e.target.value));
              }}
              placeholder="PHARMACY"
              required
            />
          </label>
          <label className="block space-y-1">
            <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Nom affiché
            </span>
            <input
              className={fieldControlClass}
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
                if (!slug || slug === slugify(code)) {
                  setSlug(slugify(e.target.value));
                }
              }}
              placeholder="Pharmacie"
              required
            />
          </label>
          <label className="block space-y-1">
            <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Slug
            </span>
            <input
              className={fieldControlClass}
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="pharmacy"
              required
            />
          </label>
          <label className="block space-y-1">
            <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Description
            </span>
            <textarea
              className={fieldControlClass}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <VerticalVisualFields
            imageRef={imageRef}
            onImageRefChange={setImageRef}
            colors={{
              primary: primaryColor,
              secondary: secondaryColor,
              accent: accentColor,
            }}
            onColorChange={(key, value) => {
              if (key === "primary") setPrimaryColor(value);
              if (key === "secondary") setSecondaryColor(value);
              if (key === "accent") setAccentColor(value);
            }}
          />
          <VerticalTranslationFields
            values={{
              frenchName: frenchDisplayName,
              swahiliName: swahiliDisplayName,
              frenchDescription,
              swahiliDescription,
            }}
            onChange={(field, value) => {
              if (field === "frenchName") setFrenchDisplayName(value);
              if (field === "swahiliName") setSwahiliDisplayName(value);
              if (field === "frenchDescription") setFrenchDescription(value);
              if (field === "swahiliDescription") setSwahiliDescription(value);
            }}
          />
          <Button
            size="sm"
            onClick={() => {
              setFormError(null);
              setCreateOpen(true);
            }}
            data-testid="vertical-create-open"
          >
            Créer une verticale
          </Button>
        </div>
      ) : null}

      {canCreate ? (
        <EdgeFormModal
          open={createOpen}
          onOpenChange={setCreateOpen}
          title="Créer une verticale"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!code.trim() || !displayName.trim()) {
              setFormError("Le code et le nom affiché sont obligatoires.");
              return;
            }
            createMutation.mutate();
          }}
          submitting={createMutation.isPending}
          submitLabel="Créer une verticale"
          error={formError}
          testId="vertical-create-form"
        >
          <label className="block space-y-1">
            <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Code
            </span>
            <input
              className={fieldControlClass}
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                if (!slug) setSlug(slugify(e.target.value));
              }}
              placeholder="PHARMACY"
              required
            />
          </label>
          <label className="block space-y-1">
            <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Nom affiché
            </span>
            <input
              className={fieldControlClass}
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
                if (!slug || slug === slugify(code)) {
                  setSlug(slugify(e.target.value));
                }
              }}
              placeholder="Pharmacie"
              required
            />
          </label>
          <label className="block space-y-1">
            <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Slug
            </span>
            <input
              className={fieldControlClass}
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="pharmacy"
              required
            />
          </label>
          <label className="block space-y-1">
            <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Description
            </span>
            <textarea
              className={fieldControlClass}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <VerticalVisualFields
            imageRef={imageRef}
            onImageRefChange={setImageRef}
            colors={{
              primary: primaryColor,
              secondary: secondaryColor,
              accent: accentColor,
            }}
            onColorChange={(key, value) => {
              if (key === "primary") setPrimaryColor(value);
              if (key === "secondary") setSecondaryColor(value);
              if (key === "accent") setAccentColor(value);
            }}
          />
          <VerticalTranslationFields
            values={{
              frenchName: frenchDisplayName,
              swahiliName: swahiliDisplayName,
              frenchDescription,
              swahiliDescription,
            }}
            onChange={(field, value) => {
              if (field === "frenchName") setFrenchDisplayName(value);
              if (field === "swahiliName") setSwahiliDisplayName(value);
              if (field === "frenchDescription") setFrenchDescription(value);
              if (field === "swahiliDescription") setSwahiliDescription(value);
            }}
          />
        </EdgeFormModal>
      ) : null}
    </EdgeStudioShell>
  );
}

type DetailTabId =
  | "overview"
  | "lifecycle"
  | "products"
  | "classification"
  | "memberships"
  | "configuration"
  | "history";

const DETAIL_TABS: { id: DetailTabId; label: string }[] = [
  { id: "overview", label: "Vue d’ensemble" },
  { id: "lifecycle", label: "Cycle de vie" },
  { id: "products", label: "Profil de la verticale" },
  { id: "classification", label: "Secteurs et profils" },
  { id: "memberships", label: "Appartenances" },
  { id: "configuration", label: "Configuration" },
  { id: "history", label: "Historique" },
];

const DETAIL_SECTION_IDS = DETAIL_TABS.map((t) => t.id) as DetailTabId[];

const DETAIL_STUDIO_GROUPS: { title: string; itemIds: DetailTabId[] }[] = [
  { title: "Vue d’ensemble", itemIds: ["overview"] },
  { title: "Cycle de vie", itemIds: ["lifecycle"] },
  { title: "Registre", itemIds: ["products", "classification", "memberships"] },
  { title: "Gouvernance", itemIds: ["configuration", "history"] },
];

export function EdgeVerticalDetailStudio({ verticalId }: { verticalId: string }) {
  return (
    <Suspense fallback={<EdgeLoadingState label="Chargement de l’espace verticale…" />}>
      <EdgeVerticalDetailStudioInner verticalId={verticalId} />
    </Suspense>
  );
}

function EdgeVerticalDetailStudioInner({ verticalId }: { verticalId: string }) {
  const { permissions, switchWorkspace, activeVerticalId } = useEdgePlatform();
  const { locale } = usePreferences();
  const permissionKnown = permissions.length > 0;
  const allowed =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:verticals:read");
  const queryClient = useQueryClient();
  const [tab, setTab] = useStudioSectionParam<DetailTabId>(
    "overview",
    DETAIL_SECTION_IDS,
  );
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionErr, setActionErr] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);

  const [displayName, setDisplayName] = useState("");
  const [description, setDescription] = useState("");
  const [imageRef, setImageRef] = useState("");
  const [primaryColor, setPrimaryColor] = useState("");
  const [secondaryColor, setSecondaryColor] = useState("");
  const [accentColor, setAccentColor] = useState("");
  const [frenchDisplayName, setFrenchDisplayName] = useState("");
  const [swahiliDisplayName, setSwahiliDisplayName] = useState("");
  const [frenchDescription, setFrenchDescription] = useState("");
  const [swahiliDescription, setSwahiliDescription] = useState("");

  const verticalQuery = useQuery({
    queryKey: ["edge", "verticals", verticalId],
    enabled: allowed && Boolean(verticalId),
    queryFn: async () => {
      const { data } = await edgeApi.getVertical(verticalId);
      return data;
    },
  });

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!verticalQuery.data) return;
    setDisplayName(
      verticalQuery.data.displayName ?? verticalQuery.data.name ?? "",
    );
    setDescription(verticalQuery.data.description ?? "");
    setImageRef(verticalQuery.data.imageRef ?? "");
    setPrimaryColor(verticalQuery.data.themeColors?.primary ?? "");
    setSecondaryColor(verticalQuery.data.themeColors?.secondary ?? "");
    setAccentColor(verticalQuery.data.themeColors?.accent ?? "");
    setFrenchDisplayName(
      verticalQuery.data.translations?.fr?.displayName ?? "",
    );
    setSwahiliDisplayName(
      verticalQuery.data.translations?.sw?.displayName ?? "",
    );
    setFrenchDescription(
      verticalQuery.data.translations?.fr?.description ?? "",
    );
    setSwahiliDescription(
      verticalQuery.data.translations?.sw?.description ?? "",
    );
  }, [verticalQuery.data]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const readinessQuery = useQuery({
    queryKey: ["edge", "verticals", verticalId, "readiness"],
    enabled: allowed && Boolean(verticalId) && tab === "lifecycle",
    queryFn: async () => {
      const { data } = await edgeApi.getVerticalReadiness(verticalId);
      return data;
    },
  });

  const productsQuery = useQuery({
    queryKey: ["edge", "products", "by-vertical", verticalId],
    enabled: allowed && tab === "products",
    queryFn: async () => {
      const { data } = await edgeApi.listProducts({
        verticalId,
        limit: 100,
      });
      return data ?? [];
    },
  });

  const membershipsQuery = useQuery({
    queryKey: ["edge", "verticals", verticalId, "memberships"],
    enabled:
      allowed &&
      tab === "memberships" &&
      (!permissionKnown ||
        hasEdgePermission(permissions, "membership:read")),
    queryFn: async () => {
      const { data } = await edgeApi.listVerticalMemberships(verticalId);
      return data ?? [];
    },
  });

  const adminsQuery = useQuery({
    queryKey: ["edge", "administrators", "invite"],
    enabled:
      tab === "memberships" &&
      (!permissionKnown ||
        hasEdgePermission(permissions, "membership:invite")),
    queryFn: async () => {
      const { data } = await edgeApi.listAdministrators("page=1&limit=100");
      return data ?? [];
    },
  });

  const configQuery = useQuery({
    queryKey: ["edge", "verticals", verticalId, "configuration"],
    enabled:
      allowed &&
      tab === "configuration" &&
      activeVerticalId === verticalId &&
      (!permissionKnown ||
        hasEdgePermission(permissions, "workspace:configuration:read")),
    queryFn: async () => {
      const { data } = await edgeApi.getWorkspaceConfiguration(verticalId);
      return data;
    },
  });

  const historyQuery = useQuery({
    queryKey: ["edge", "verticals", verticalId, "lifecycle-events"],
    enabled: allowed && tab === "history",
    queryFn: async () => {
      const { data } = await edgeApi.listVerticalLifecycleEvents(verticalId);
      return data ?? [];
    },
  });

  const [inviteAdminId, setInviteAdminId] = useState("");
  const [configJson, setConfigJson] = useState("{}");

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!configQuery.data) return;
    try {
      const draft =
        (configQuery.data as { draft?: unknown; config?: unknown })?.draft ??
        (configQuery.data as { config?: unknown })?.config ??
        configQuery.data;
      setConfigJson(JSON.stringify(draft ?? {}, null, 2));
    } catch {
      setConfigJson("{}");
    }
  }, [configQuery.data]);
  /* eslint-enable react-hooks/set-state-in-effect */

  async function invalidateVertical() {
    await queryClient.invalidateQueries({
      queryKey: ["edge", "verticals", verticalId],
    });
    await queryClient.invalidateQueries({ queryKey: ["edge", "verticals"] });
    await queryClient.invalidateQueries({ queryKey: ["edge", "bootstrap"] });
  }

  const runLifecycle = useMutation({
    mutationFn: async (
      action:
        | "activate"
        | "suspend"
        | "reinstate"
        | "deactivate"
        | "deprecate"
        | "retire"
        | "archive",
    ) => {
      switch (action) {
        case "activate":
          return edgeApi.activateVertical(verticalId);
        case "suspend":
          return edgeApi.suspendVertical(verticalId, reason || undefined);
        case "reinstate":
          return edgeApi.reinstateVertical(verticalId);
        case "deactivate":
          return edgeApi.deactivateVertical(verticalId, reason || undefined);
        case "deprecate":
          return edgeApi.deprecateVertical(verticalId, reason || undefined);
        case "retire":
          return edgeApi.retireVertical(verticalId, reason || undefined);
        case "archive":
          return edgeApi.archiveVertical(verticalId, reason || undefined);
      }
    },
    onSuccess: async (_res, action) => {
      setActionErr(null);
      setActionMsg(`Lifecycle action « ${action} » applied.`);
      await invalidateVertical();
      await queryClient.invalidateQueries({
        queryKey: ["edge", "verticals", verticalId, "lifecycle-events"],
      });
    },
    onError: (err) => {
      setActionMsg(null);
      setActionErr(errMessage(err));
    },
  });

  const updateMutation = useMutation({
    mutationFn: async () =>
      edgeApi.updateVertical(verticalId, {
        displayName: displayName.trim(),
        description: description.trim() || null,
        imageRef: imageRef.trim() || null,
        themeColors: {
          ...(primaryColor.trim() ? { primary: primaryColor.trim() } : {}),
          ...(secondaryColor.trim() ? { secondary: secondaryColor.trim() } : {}),
          ...(accentColor.trim() ? { accent: accentColor.trim() } : {}),
        },
        translations: {
          en: {
            displayName: displayName.trim(),
            description: description.trim() || null,
          },
          ...(frenchDisplayName.trim() || frenchDescription.trim()
            ? {
                fr: {
                  ...(frenchDisplayName.trim()
                    ? { displayName: frenchDisplayName.trim() }
                    : {}),
                  ...(frenchDescription.trim()
                    ? { description: frenchDescription.trim() }
                    : {}),
                },
              }
            : {}),
          ...(swahiliDisplayName.trim() || swahiliDescription.trim()
            ? {
                sw: {
                  ...(swahiliDisplayName.trim()
                    ? { displayName: swahiliDisplayName.trim() }
                    : {}),
                  ...(swahiliDescription.trim()
                    ? { description: swahiliDescription.trim() }
                    : {}),
                },
              }
            : {}),
        },
      }),
    onSuccess: async () => {
      setActionErr(null);
      setActionMsg("Verticale mise à jour.");
      setEditOpen(false);
      await invalidateVertical();
    },
    onError: (err) => {
      setActionMsg(null);
      setActionErr(errMessage(err));
    },
  });

  const inviteMutation = useMutation({
    mutationFn: async () =>
      edgeApi.inviteVerticalMembership(verticalId, {
        administratorId: inviteAdminId,
      }),
    onSuccess: async () => {
      setInviteAdminId("");
      setActionErr(null);
      setActionMsg("Invitation d’appartenance créée.");
      setInviteOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "verticals", verticalId, "memberships"],
      });
    },
    onError: (err) => {
      setActionMsg(null);
      setActionErr(errMessage(err));
    },
  });

  const membershipActionMutation = useMutation({
    mutationFn: async (input: {
      id: string;
      action: "activate" | "suspend" | "reinstate" | "revoke";
    }) => {
      if (input.action === "activate")
        return edgeApi.activateMembership(input.id);
      if (input.action === "suspend")
        return edgeApi.suspendMembership(input.id, "studio");
      if (input.action === "reinstate")
        return edgeApi.reinstateMembership(input.id);
      return edgeApi.revokeMembership(input.id, "studio");
    },
    onSuccess: async (_res, vars) => {
      setActionErr(null);
      setActionMsg(`Appartenance ${vars.action} succeeded.`);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "verticals", verticalId, "memberships"],
      });
    },
    onError: (err) => {
      setActionMsg(null);
      setActionErr(errMessage(err));
    },
  });

  const saveDraftMutation = useMutation({
    mutationFn: async () => {
      const parsed = JSON.parse(configJson) as Record<string, unknown>;
      return edgeApi.updateWorkspaceConfigurationDraft(verticalId, {
        config: parsed,
        changeReason: "studio-edit",
      });
    },
    onSuccess: async () => {
      setActionErr(null);
      setActionMsg("Brouillon de configuration enregistré.");
      await queryClient.invalidateQueries({
        queryKey: ["edge", "verticals", verticalId, "configuration"],
      });
    },
    onError: (err) => {
      setActionMsg(null);
      setActionErr(errMessage(err));
    },
  });

  const status = verticalQuery.data?.status;
  const lifecycleActions = useMemo(() => {
    const items: Array<{
      id:
        | "activate"
        | "suspend"
        | "reinstate"
        | "deactivate"
        | "deprecate"
        | "retire"
        | "archive";
      label: string;
      permission: string;
      needsReason?: boolean;
    }> = [];
    if (
      status === "DRAFT" ||
      status === "CONFIGURING" ||
      status === "READY_FOR_ACTIVATION"
    ) {
      items.push({
        id: "activate",
        label: "Activer",
        permission: "platform:verticals:activate",
      });
    }
    if (status === "ACTIVE") {
      items.push({
        id: "suspend",
        label: "Suspendre",
        permission: "platform:verticals:suspend",
        needsReason: true,
      });
      items.push({
        id: "deactivate",
        label: "Désactiver",
        permission: "platform:verticals:suspend",
        needsReason: true,
      });
      items.push({
        id: "deprecate",
        label: "Déprécier",
        permission: "platform:verticals:suspend",
        needsReason: true,
      });
    }
    if (status === "SUSPENDED") {
      items.push({
        id: "reinstate",
        label: "Réintégrer",
        permission: "platform:verticals:activate",
      });
    }
    if (status === "DEPRECATED" || status === "DEACTIVATED") {
      items.push({
        id: "retire",
        label: "Retirer",
        permission: "platform:verticals:suspend",
        needsReason: true,
      });
    }
    if (status === "RETIRED") {
      items.push({
        id: "archive",
        label: "Archiver",
        permission: "platform:verticals:suspend",
        needsReason: true,
      });
    }
    return items;
  }, [status]);

  const studioGroups: StudioSectionGroup[] = useMemo(
    () =>
      DETAIL_STUDIO_GROUPS.map((g) => ({
        title: g.title,
        items: g.itemIds.map((id) => {
          const t = DETAIL_TABS.find((x) => x.id === id)!;
          return {
            id: t.id,
            label:
              t.id === "classification"
                ? c(locale, "industryClassification")
                : t.label,
          };
        }),
      })),
    [locale],
  );

  if (!allowed) {
    return (
      <EdgeForbiddenState description="Nécessite platform:verticals:read." />
    );
  }

  return (
    <div className="space-y-[var(--space-5)]">
      <BackLink href="/edge/verticals" />
      {verticalQuery.isLoading ? <EdgeLoadingState /> : null}
      {verticalQuery.isError ? (
        <EdgeErrorState
          description={errMessage(verticalQuery.error)}
          onRetry={() => void verticalQuery.refetch()}
        />
      ) : null}
      {verticalQuery.data ? (
        <EdgeStudioShell
          title={verticalLabel(verticalQuery.data)}
          description={[verticalQuery.data.code, verticalQuery.data.slug]
            .filter(Boolean)
            .join(" · ")}
          groups={studioGroups}
          section={tab}
          onSectionChange={(id) => setTab(id as DetailTabId)}
          actions={
            <div className="flex flex-wrap items-center gap-[var(--space-2)]">
              <StatusBadge
                status={verticalQuery.data.status ?? undefined}
                label={verticalQuery.data.status ?? "—"}
              />
              <RuntimeStatusDot
                verticalId={verticalId}
                showLabel
                className="rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-2 py-1"
              />
              <Button
                variant="outline"
                onClick={() => void switchWorkspace(verticalId)}
              >
                {activeVerticalId === verticalId
                  ? "Espace actif"
                  : "Entrer dans l’espace"}
              </Button>
              <Button asChild variant="outline">
                <Link href={`/edge/catalog/${verticalId}`}>
                  Profil technique
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/edge/provisioning/product-controls">
                  BB · Contrôle des verticales
                </Link>
              </Button>
              {actionErr ? (
                <p className="type-sm text-[var(--danger)]" role="alert">
                  {actionErr}
                </p>
              ) : null}
              {actionMsg ? (
                <p className="type-sm text-[var(--success)]">{actionMsg}</p>
              ) : null}
            </div>
          }
        >
          {tab === "overview" ? (
            <section className="space-y-[var(--space-4)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
              <EdgePermissionGate permission="platform:verticals:update">
                <div className="space-y-[var(--space-3)]">
                  <h2 className="type-md font-semibold">Modifier le profil</h2>
                  <Button
                    size="sm"
                    onClick={() => {
                      setActionErr(null);
                      setActionMsg(null);
                      setEditOpen(true);
                    }}
                    data-testid="vertical-edit-open"
                  >
                    Modifier le profil
                  </Button>
                </div>
              </EdgePermissionGate>
              {!hasEdgePermission(permissions, "platform:verticals:update") &&
              permissionKnown ? (
                <p className="type-sm text-[var(--text-secondary)]">
                  {verticalQuery.data.description || "Aucune description."}
                </p>
              ) : null}
            </section>
          ) : null}

          {tab === "lifecycle" ? (
            <section className="space-y-[var(--space-4)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
              <h2 className="type-md font-semibold">Cycle de vie</h2>
              <p className="type-sm text-[var(--text-secondary)]">
                Statut actuel :{" "}
                <strong>{verticalQuery.data.status ?? "—"}</strong>
              </p>
              {readinessQuery.isLoading ? <EdgeLoadingState label="Vérification de la préparation…" /> : null}
              {readinessQuery.data ? (
                <pre className="overflow-x-auto rounded-[var(--radius-sm)] bg-[var(--surface-muted)] p-[var(--space-3)] type-xs">
                  {JSON.stringify(readinessQuery.data, null, 2)}
                </pre>
              ) : null}
              <label className="block max-w-md space-y-1">
                <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                  Motif (pour suspendre / désactiver / …)
                </span>
                <input
                  className={fieldControlClass}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Motif de l’opérateur (facultatif)"
                />
              </label>
              <div className="flex flex-wrap gap-[var(--space-2)]">
                {lifecycleActions.map((a) => (
                  <EdgePermissionGate key={a.id} permission={a.permission}>
                    <Button
                      variant={a.id === "activate" ? "default" : "outline"}
                      disabled={runLifecycle.isPending}
                      onClick={() => runLifecycle.mutate(a.id)}
                    >
                      {a.label}
                    </Button>
                  </EdgePermissionGate>
                ))}
                {!lifecycleActions.length ? (
                  <p className="type-sm text-[var(--text-muted)]">
                    Aucune transition de cycle de vie disponible pour ce statut.
                  </p>
                ) : null}
              </div>
            </section>
          ) : null}

          {tab === "products" ? (
            <section className="space-y-[var(--space-4)]">
              <div className="flex flex-wrap gap-[var(--space-2)]">
                <Button asChild variant="outline">
                  <Link href={`/edge/catalog/${verticalId}`}>
                    Ouvrir le profil de la verticale
                  </Link>
                </Button>
              </div>
              {productsQuery.isLoading ? <EdgeLoadingState /> : null}
              {productsQuery.isError ? (
                <EdgeErrorState
                  description={errMessage(productsQuery.error)}
                  onRetry={() => void productsQuery.refetch()}
                />
              ) : null}
              {productsQuery.isSuccess && !productsQuery.data.length ? (
                <EdgeEmptyState
                  title="Profil de la verticale non configuré"
                  description="Configurez le profil technique de cette verticale dans le catalogue des verticales."
                />
              ) : null}
              {productsQuery.data?.length ? (
                <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)]">
                  {productsQuery.data.map((p) => (
                    <li key={p.id}>
                      <Link
                        href={`/edge/catalog/${p.id}`}
                        className="flex items-center justify-between gap-[var(--space-3)] px-[var(--space-4)] py-[var(--space-3)] hover:bg-[var(--surface-muted)]"
                      >
                        <span>
                          <span className="block font-medium">{p.name}</span>
                          <span className="type-xs text-[var(--text-muted)]">
                            {p.code}
                          </span>
                        </span>
                        <Badge>{p.lifecycleStatus}</Badge>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ) : null}

          {tab === "classification" ? (
            <section className="space-y-[var(--space-4)]">
              <div>
                <h2 className="type-md font-semibold">
                  {c(locale, "industryClassification")}
                </h2>
                <p className="mt-1 type-sm text-[var(--text-secondary)]">
                  {c(locale, "assignClassificationDescription")}
                </p>
              </div>
              <VerticalClassificationEditor verticalId={verticalId} />
            </section>
          ) : null}

          {tab === "memberships" ? (
            <section className="space-y-[var(--space-4)]">
              {membershipsQuery.isLoading ? <EdgeLoadingState /> : null}
              {membershipsQuery.isError ? (
                <EdgeErrorState
                  description={errMessage(membershipsQuery.error)}
                  onRetry={() => void membershipsQuery.refetch()}
                />
              ) : null}
              {membershipsQuery.data?.length ? (
                <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)]">
                  {membershipsQuery.data.map((m) => {
                    const status = (m.status ?? "").toUpperCase();
                    return (
                      <li
                        key={m.id}
                        className="flex flex-wrap items-center justify-between gap-[var(--space-3)] px-[var(--space-4)] py-[var(--space-3)]"
                      >
                        <span className="min-w-0">
                          <span className="block type-sm font-medium">
                            {m.administratorId ?? m.id}
                          </span>
                          <span className="type-xs font-mono text-[var(--text-muted)]">
                            {m.id}
                          </span>
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge>{m.status ?? "—"}</Badge>
                          {status === "INVITED" || status === "PENDING" ? (
                            <EdgePermissionGate permission="membership:activate">
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={membershipActionMutation.isPending}
                                onClick={() =>
                                  membershipActionMutation.mutate({
                                    id: m.id,
                                    action: "activate",
                                  })
                                }
                              >
                                Activer
                              </Button>
                            </EdgePermissionGate>
                          ) : null}
                          {status === "ACTIVE" ? (
                            <EdgePermissionGate permission="membership:suspend">
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={membershipActionMutation.isPending}
                                onClick={() =>
                                  membershipActionMutation.mutate({
                                    id: m.id,
                                    action: "suspend",
                                  })
                                }
                              >
                                Suspendre
                              </Button>
                            </EdgePermissionGate>
                          ) : null}
                          {status === "SUSPENDED" ? (
                            <EdgePermissionGate permission="membership:reinstate">
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={membershipActionMutation.isPending}
                                onClick={() =>
                                  membershipActionMutation.mutate({
                                    id: m.id,
                                    action: "reinstate",
                                  })
                                }
                              >
                                Réintégrer
                              </Button>
                            </EdgePermissionGate>
                          ) : null}
                          {status !== "REVOKED" ? (
                            <EdgePermissionGate permission="membership:revoke">
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={membershipActionMutation.isPending}
                                onClick={() =>
                                  membershipActionMutation.mutate({
                                    id: m.id,
                                    action: "revoke",
                                  })
                                }
                              >
                                Révoquer
                              </Button>
                            </EdgePermissionGate>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : membershipsQuery.isSuccess ? (
                <EdgeEmptyState
                  title="Aucune appartenance"
                  description="Invitez un administrateur Edge dans cette verticale."
                />
              ) : null}

              <EdgePermissionGate permission="membership:invite">
                <div className="flex flex-wrap items-end gap-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-4)]">
                  <Button
                    size="sm"
                    onClick={() => {
                      setActionErr(null);
                      setActionMsg(null);
                      setInviteOpen(true);
                    }}
                    data-testid="vertical-invite-open"
                  >
                    Inviter un administrateur
                  </Button>
                </div>
              </EdgePermissionGate>
            </section>
          ) : null}

          {tab === "configuration" ? (
            <section className="space-y-[var(--space-4)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
              {activeVerticalId !== verticalId ? (
                <EdgeEmptyState
                  title="Espace requis"
                  description="Entrez dans l’espace de cette verticale pour lire ou modifier les brouillons de configuration."
                  actionLabel="Entrer dans l’espace"
                  onAction={() => void switchWorkspace(verticalId)}
                />
              ) : (
                <>
                  <p className="type-sm text-[var(--text-secondary)]">
                    Modifiez le brouillon JSON, validez-le, puis activez-le. Nécessite une session d’espace active sur cette verticale.
                  </p>
                  {configQuery.isLoading ? <EdgeLoadingState /> : null}
                  {configQuery.isError ? (
                    <EdgeErrorState
                      description={errMessage(configQuery.error)}
                      onRetry={() => void configQuery.refetch()}
                    />
                  ) : null}
                  <textarea
                    className={`${fieldControlClass} min-h-[16rem] font-mono type-xs`}
                    value={configJson}
                    onChange={(e) => setConfigJson(e.target.value)}
                    spellCheck={false}
                  />
                  <div className="flex flex-wrap gap-[var(--space-2)]">
                    <EdgePermissionGate permission="workspace:configuration:update">
                      <Button
                        disabled={saveDraftMutation.isPending}
                        onClick={() => saveDraftMutation.mutate()}
                      >
                        Enregistrer le brouillon
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() =>
                          void edgeApi
                            .validateWorkspaceConfiguration(verticalId)
                            .then(() => setActionMsg("Configuration validée."))
                            .catch((err) => setActionErr(errMessage(err)))
                        }
                      >
                        Valider
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() =>
                          void edgeApi
                            .activateWorkspaceConfiguration(verticalId)
                            .then(async () => {
                              setActionMsg("Configuration activée.");
                              await configQuery.refetch();
                            })
                            .catch((err) => setActionErr(errMessage(err)))
                        }
                      >
                        Activer
                      </Button>
                    </EdgePermissionGate>
                  </div>
                </>
              )}
            </section>
          ) : null}

          {tab === "history" ? (
            <section className="space-y-[var(--space-3)]">
              {historyQuery.isLoading ? <EdgeLoadingState /> : null}
              {historyQuery.isError ? (
                <EdgeErrorState
                  description={errMessage(historyQuery.error)}
                  onRetry={() => void historyQuery.refetch()}
                />
              ) : null}
              {historyQuery.isSuccess && !historyQuery.data.length ? (
                <EdgeEmptyState
                  title="Aucun événement de cycle de vie"
                  description="Les transitions de cycle de vie apparaîtront ici."
                />
              ) : null}
              {historyQuery.data?.length ? (
                <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)]">
                  {historyQuery.data.map((ev, idx) => {
                    const row = ev as Record<string, unknown>;
                    return (
                      <li
                        key={String(row.id ?? idx)}
                        className="px-[var(--space-4)] py-[var(--space-3)] type-sm"
                      >
                        <p className="font-medium text-[var(--text-primary)]">
                          {String(row.eventType ?? row.toStatus ?? row.action ?? "event")}
                        </p>
                        <p className="type-xs text-[var(--text-muted)]">
                          {String(row.createdAt ?? row.at ?? "")}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </section>
          ) : null}
      {/* Modal forms live outside the section conditionals so their open
          state and success messages survive tab changes — same permission
          gates as the inline forms they replaced. */}
      <EdgePermissionGate permission="platform:verticals:update">
        <EdgeFormModal
          open={editOpen}
          onOpenChange={setEditOpen}
          title="Modifier le profil"
          onSubmit={(e) => {
            e.preventDefault();
            updateMutation.mutate();
          }}
          submitting={updateMutation.isPending}
          submitLabel="Enregistrer les modifications"
          error={actionErr}
          testId="vertical-edit-form"
        >
          <label className="block space-y-1">
            <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Nom affiché
            </span>
            <input
              className={fieldControlClass}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </label>
          <label className="block space-y-1">
            <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Description
            </span>
            <textarea
              className={fieldControlClass}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <VerticalVisualFields
            imageRef={imageRef}
            onImageRefChange={setImageRef}
            colors={{
              primary: primaryColor,
              secondary: secondaryColor,
              accent: accentColor,
            }}
            onColorChange={(key, value) => {
              if (key === "primary") setPrimaryColor(value);
              if (key === "secondary") setSecondaryColor(value);
              if (key === "accent") setAccentColor(value);
            }}
          />
          <VerticalTranslationFields
            values={{
              frenchName: frenchDisplayName,
              swahiliName: swahiliDisplayName,
              frenchDescription,
              swahiliDescription,
            }}
            onChange={(field, value) => {
              if (field === "frenchName") setFrenchDisplayName(value);
              if (field === "swahiliName") setSwahiliDisplayName(value);
              if (field === "frenchDescription") setFrenchDescription(value);
              if (field === "swahiliDescription") setSwahiliDescription(value);
            }}
          />
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="membership:invite">
        <EdgeFormModal
          open={inviteOpen}
          onOpenChange={setInviteOpen}
          title="Inviter un administrateur"
          onSubmit={(e) => {
            e.preventDefault();
            if (!inviteAdminId) return;
            inviteMutation.mutate();
          }}
          submitting={inviteMutation.isPending}
          submitLabel="Inviter"
          error={actionErr}
          testId="vertical-invite-form"
        >
          <label className="min-w-[16rem] flex-1 space-y-1">
            <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Administrateur
            </span>
            <Select
              className={fieldControlClass}
              value={inviteAdminId}
              onChange={(e) => setInviteAdminId(e.target.value)}
              required
            >
              <option value="">Sélectionner…</option>
              {(adminsQuery.data ?? []).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.displayName ?? a.email ?? a.id}
                </option>
              ))}
            </Select>
          </label>
        </EdgeFormModal>
      </EdgePermissionGate>
        </EdgeStudioShell>
      ) : null}
    </div>
  );
}
