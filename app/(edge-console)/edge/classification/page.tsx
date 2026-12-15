"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fieldControlClass } from "@/components/ui/field-control";
import { Select } from "@/components/ui/form";
import { PageHeader } from "@/components/shell/page-header";
import { EdgeContextModeBanner } from "@/components/edge/edge-context-mode-banner";
import { classificationMessage as c } from "@/lib/i18n/classification-messages";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeForbiddenState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import { hasAnyEdgePermission, hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import { usePreferences } from "@/providers/preferences-provider";
import type {
  EdgeBusinessProfileCatalogEntry,
  EdgeClassificationStatus,
  EdgeIndustrySector,
} from "@/types/edge";

type CatalogView = "groups" | "sectors" | "profiles";
const EMPTY_SECTORS: EdgeIndustrySector[] = [];
const CLASSIFICATION_STATUSES: EdgeClassificationStatus[] = [
  "ACTIVE",
  "INACTIVE",
  "DRAFT",
  "ARCHIVED",
];
const APPLICATION_FAMILIES = ["pos", "operations", "specialized", "shared"];
const APPLICATION_FITMENTS = [
  "required",
  "recommended",
  "optional",
  "not_required",
  "deferred",
];
const MOBILE_PLATFORMS = ["android", "ios", "pwa", "web", "desktop", "kiosk"];
const ORIENTATIONS = [
  "pos_first",
  "operations_first",
  "hybrid",
  "business_suite",
  "specialized_workflow",
];
const VERTICAL_STATUSES = [
  "DRAFT",
  "CONFIGURING",
  "READY_FOR_ACTIVATION",
  "ACTIVE",
  "SUSPENDED",
  "DEACTIVATION_PENDING",
  "DEACTIVATED",
  "DEPRECATED",
  "RETIRED",
  "ARCHIVED",
];

type VerticalFilters = {
  search: string;
  status: string;
  sectorId: string;
  profileId: string;
  applicationSlug: string;
  applicationFamily: string;
  applicationFitment: string;
  mobileAssessment: string;
  mobilePlatform: string;
  mobileCapability: string;
  orientation: string;
};

const EMPTY_FILTERS: VerticalFilters = {
  search: "",
  status: "",
  sectorId: "",
  profileId: "",
  applicationSlug: "",
  applicationFamily: "",
  applicationFitment: "",
  mobileAssessment: "",
  mobilePlatform: "",
  mobileCapability: "",
  orientation: "",
};

function localized(
  base: string | null | undefined,
  translations: Record<string, { name?: string; description?: string | null }> | undefined,
  locale: string,
  field: "name" | "description" = "name",
) {
  return translations?.[locale]?.[field] ?? base ?? "";
}

function statusLabel(status: EdgeClassificationStatus, locale: "en" | "fr" | "sw") {
  const key = status.toLowerCase() as "active" | "inactive" | "draft" | "archived";
  return c(locale, key);
}

function messageOf(error: unknown): string {
  if (error instanceof EdgeApiError) return error.message;
  return error instanceof Error ? error.message : "La requête a échoué";
}

function emptySectorForm() {
  return {
    id: "",
    code: "",
    name: "",
    description: "",
    iconRef: "",
    imageRef: "",
    frenchName: "",
    swahiliName: "",
    frenchDescription: "",
    swahiliDescription: "",
    parentSectorId: "",
    status: "ACTIVE" as EdgeClassificationStatus,
    version: 1,
    externalTaxonomy: "",
    externalCode: "",
  };
}

function emptyProfileForm() {
  return {
    id: "",
    code: "",
    name: "",
    description: "",
    iconRef: "",
    imageRef: "",
    frenchName: "",
    swahiliName: "",
    frenchDescription: "",
    swahiliDescription: "",
    status: "ACTIVE" as EdgeClassificationStatus,
    version: 1,
    sectorIds: [] as string[],
  };
}

export default function EdgeClassificationPage() {
  const queryClient = useQueryClient();
  const { locale } = usePreferences();
  const { permissions } = useEdgePlatform();
  const permissionKnown = permissions.length > 0;
  const canReadSectors =
    !permissionKnown || hasEdgePermission(permissions, "platform:taxonomy:read");
  const canManageSectors = hasEdgePermission(
    permissions,
    "platform:taxonomy:manage",
  );
  const canReadProfiles =
    !permissionKnown || hasEdgePermission(permissions, "platform:profiles:manage");
  const canReadVerticals =
    !permissionKnown || hasEdgePermission(permissions, "platform:verticals:read");
  const allowed =
    !permissionKnown ||
    hasAnyEdgePermission(permissions, [
      "platform:taxonomy:read",
      "platform:profiles:manage",
      "platform:verticals:read",
    ]);

  const [view, setView] = useState<CatalogView>("groups");
  const [sectorForm, setSectorForm] = useState(emptySectorForm);
  const [profileForm, setProfileForm] = useState(emptyProfileForm);
  const [groupBy, setGroupBy] = useState<"sector" | "profile">("sector");
  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [verticalPage, setVerticalPage] = useState(1);
  const [filters, setFilters] = useState<VerticalFilters>(EMPTY_FILTERS);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const activeView: CatalogView =
    view === "groups" && !canReadVerticals
      ? canReadSectors
        ? "sectors"
        : "profiles"
      : view;

  const sectorsQuery = useQuery({
    queryKey: ["edge", "industry-classification", "sectors"],
    enabled: allowed && canReadSectors,
    queryFn: async () => (await edgeApi.listIndustrySectors()).data,
  });
  const profilesQuery = useQuery({
    queryKey: ["edge", "industry-classification", "profiles"],
    enabled: allowed && canReadProfiles,
    queryFn: async () => (await edgeApi.listProfileCatalog()).data,
  });
  const groupsQuery = useQuery({
    queryKey: ["edge", "industry-classification", "groups", groupBy],
    enabled: allowed && canReadVerticals && activeView === "groups",
    queryFn: async () =>
      (await edgeApi.listVerticalClassificationGroups(groupBy)).data,
  });
  const verticalsQuery = useQuery({
    queryKey: [
      "edge",
      "industry-classification",
      "verticals",
      groupBy,
      selectedGroupId,
      verticalPage,
      filters,
    ],
    enabled:
      allowed &&
      canReadVerticals &&
      activeView === "groups",
    queryFn: async () =>
      (
        await edgeApi.listAllClassifiedVerticals({
          ...filters,
          page: verticalPage,
          limit: 25,
          ...(selectedGroupId ? { groupBy, groupId: selectedGroupId } : {}),
        })
      ).data,
  });

  const sectorMutation = useMutation({
    mutationFn: async () => {
      const fields = {
        name: sectorForm.name.trim(),
        description: sectorForm.description.trim() || null,
        iconRef: sectorForm.iconRef.trim() || null,
        imageRef: sectorForm.imageRef.trim() || null,
        translations: {
          en: {
            name: sectorForm.name.trim(),
            description: sectorForm.description.trim() || null,
          },
          ...(sectorForm.frenchName.trim() || sectorForm.frenchDescription.trim()
            ? {
                fr: {
                  ...(sectorForm.frenchName.trim()
                    ? { name: sectorForm.frenchName.trim() }
                    : {}),
                  ...(sectorForm.frenchDescription.trim()
                    ? { description: sectorForm.frenchDescription.trim() }
                    : {}),
                },
              }
            : {}),
          ...(sectorForm.swahiliName.trim() ||
          sectorForm.swahiliDescription.trim()
            ? {
                sw: {
                  ...(sectorForm.swahiliName.trim()
                    ? { name: sectorForm.swahiliName.trim() }
                    : {}),
                  ...(sectorForm.swahiliDescription.trim()
                    ? { description: sectorForm.swahiliDescription.trim() }
                    : {}),
                },
              }
            : {}),
        },
        parentSectorId: sectorForm.parentSectorId || null,
        status: sectorForm.status,
        externalTaxonomy: sectorForm.externalTaxonomy.trim() || null,
        externalCode: sectorForm.externalCode.trim() || null,
      };
      return sectorForm.id
        ? edgeApi.updateIndustrySector(sectorForm.id, {
            ...fields,
            expectedVersion: sectorForm.version,
          })
        : edgeApi.createIndustrySector({
            ...fields,
            code: sectorForm.code.trim(),
          });
    },
    onSuccess: async () => {
      setFormError(null);
      setSuccess(
        sectorForm.id ? c(locale, "sectorUpdated") : c(locale, "sectorCreated"),
      );
      setSectorForm(emptySectorForm());
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["edge", "industry-classification", "sectors"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["edge", "industry-classification", "groups"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["edge", "industry-classification", "verticals"],
        }),
      ]);
    },
    onError: (error) => {
      setSuccess(null);
      setFormError(messageOf(error));
    },
  });

  const profileMutation = useMutation({
    mutationFn: async () => {
      const fields = {
        name: profileForm.name.trim(),
        description: profileForm.description.trim() || null,
        iconRef: profileForm.iconRef.trim() || null,
        imageRef: profileForm.imageRef.trim() || null,
        translations: {
          en: {
            name: profileForm.name.trim(),
            description: profileForm.description.trim() || null,
          },
          ...(profileForm.frenchName.trim() ||
          profileForm.frenchDescription.trim()
            ? {
                fr: {
                  ...(profileForm.frenchName.trim()
                    ? { name: profileForm.frenchName.trim() }
                    : {}),
                  ...(profileForm.frenchDescription.trim()
                    ? { description: profileForm.frenchDescription.trim() }
                    : {}),
                },
              }
            : {}),
          ...(profileForm.swahiliName.trim() ||
          profileForm.swahiliDescription.trim()
            ? {
                sw: {
                  ...(profileForm.swahiliName.trim()
                    ? { name: profileForm.swahiliName.trim() }
                    : {}),
                  ...(profileForm.swahiliDescription.trim()
                    ? { description: profileForm.swahiliDescription.trim() }
                    : {}),
                },
              }
            : {}),
        },
        status: profileForm.status,
        sectorIds: profileForm.sectorIds,
      };
      return profileForm.id
        ? edgeApi.updateCatalogProfile(profileForm.id, {
            ...fields,
            expectedVersion: profileForm.version,
          })
        : edgeApi.createCatalogProfile({
            ...fields,
            code: profileForm.code.trim(),
          });
    },
    onSuccess: async () => {
      setFormError(null);
      setSuccess(
        profileForm.id ? c(locale, "profileUpdated") : c(locale, "profileCreated"),
      );
      setProfileForm(emptyProfileForm());
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["edge", "industry-classification", "profiles"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["edge", "industry-classification", "groups"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["edge", "industry-classification", "verticals"],
        }),
      ]);
    },
    onError: (error) => {
      setSuccess(null);
      setFormError(messageOf(error));
    },
  });

  const catalogActionMutation = useMutation({
    mutationFn: async (input: {
      kind: "sector" | "profile";
      id: string;
      action: "status" | "delete";
      status?: EdgeClassificationStatus;
      version: number;
    }) => {
      if (input.action === "delete") {
        return input.kind === "sector"
          ? edgeApi.deleteIndustrySector(input.id)
          : edgeApi.deleteCatalogProfile(input.id);
      }
      if (!input.status) throw new Error("Le statut est obligatoire.");
      return input.kind === "sector"
        ? edgeApi.setIndustrySectorStatus(input.id, input.status, input.version)
        : edgeApi.setBusinessProfileStatus(input.id, input.status, input.version);
    },
    onSuccess: async (_result, input) => {
      setFormError(null);
      setSuccess(
        input.action === "delete"
          ? c(locale, "delete")
          : input.status === "ACTIVE"
            ? c(locale, "activate")
            : c(locale, "deactivate"),
      );
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["edge", "industry-classification", "sectors"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["edge", "industry-classification", "profiles"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["edge", "industry-classification", "groups"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["edge", "industry-classification", "verticals"],
        }),
      ]);
    },
    onError: (error) => {
      setSuccess(null);
      setFormError(messageOf(error));
    },
  });

  const sectors = sectorsQuery.data ?? EMPTY_SECTORS;
  const profiles = profilesQuery.data ?? [];
  const sectorById = useMemo(
    () => new Map(sectors.map((sector) => [sector.id, sector])),
    [sectors],
  );
  const views: Array<{ id: CatalogView; label: string }> = [
    ...(canReadVerticals ? [{ id: "groups" as const, label: c(locale, "groups") }] : []),
    ...(canReadSectors ? [{ id: "sectors" as const, label: c(locale, "sectors") }] : []),
    ...(canReadProfiles ? [{ id: "profiles" as const, label: c(locale, "profiles") }] : []),
  ];

  if (!allowed) {
    return (
      <EdgeForbiddenState description={c(locale, "forbidden")} />
    );
  }

  function submitSector(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSuccess(null);
    if (!sectorForm.name.trim() || (!sectorForm.id && !sectorForm.code.trim())) {
      setFormError(c(locale, "codeNameRequired"));
      return;
    }
    sectorMutation.mutate();
  }

  function submitProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSuccess(null);
    if (!profileForm.name.trim() || (!profileForm.id && !profileForm.code.trim())) {
      setFormError(c(locale, "codeNameRequired"));
      return;
    }
    profileMutation.mutate();
  }

  function changeGroupBy(value: "sector" | "profile") {
    setGroupBy(value);
    setSelectedGroupId("");
    setVerticalPage(1);
  }

  function setFilter<K extends keyof VerticalFilters>(
    key: K,
    value: VerticalFilters[K],
  ) {
    setFilters((current) => ({ ...current, [key]: value }));
    setVerticalPage(1);
  }

  function toggleStatus(
    kind: "sector" | "profile",
    item: EdgeIndustrySector | EdgeBusinessProfileCatalogEntry,
  ) {
    const status =
      item.status === "ACTIVE"
        ? "INACTIVE"
        : item.status === "INACTIVE"
          ? "ACTIVE"
          : item.status === "DRAFT"
            ? "ACTIVE"
            : null;
    if (!status) return;
    catalogActionMutation.mutate({
      kind,
      id: item.id,
      action: "status",
      status,
      version: item.version,
    });
  }

  function familyLabel(value: string) {
    const key = {
      pos: "posFamily",
      operations: "operationsFamily",
      specialized: "specializedFamily",
      shared: "sharedFamily",
    } as const;
    return value in key
      ? c(locale, key[value as keyof typeof key])
      : value;
  }

  function fitmentLabel(value: string) {
    const key = {
      required: "required",
      recommended: "recommended",
      optional: "optional",
      not_required: "notRequired",
      deferred: "deferred",
      not_assessed: "notAssessed",
    } as const;
    return value in key
      ? c(locale, key[value as keyof typeof key])
      : value;
  }

  function platformLabel(value: string) {
    const key = {
      android: "platformAndroid",
      ios: "platformIos",
      pwa: "platformPwa",
      web: "platformWeb",
      desktop: "platformDesktop",
      kiosk: "platformKiosk",
    } as const;
    return value in key
      ? c(locale, key[value as keyof typeof key])
      : value;
  }

  function orientationLabel(value: string) {
    const key = {
      pos_first: "posFirst",
      operations_first: "operationsFirst",
      hybrid: "hybrid",
      business_suite: "businessSuite",
      specialized_workflow: "specializedWorkflow",
    } as const;
    return value in key
      ? c(locale, key[value as keyof typeof key])
      : value;
  }

  function coverageLabel(value: string) {
    const key = {
      fully_covered: "fullyCovered",
      covered_with_configuration: "coveredWithConfiguration",
      covered_with_specialized_workflows: "coveredWithSpecializedWorkflows",
      partially_covered: "partiallyCovered",
      requires_specialized_application: "requiresSpecializedApplication",
      not_applicable: "notApplicable",
      not_assessed: "notAssessed",
    } as const;
    return value in key
      ? c(locale, key[value as keyof typeof key])
      : value;
  }

  return (
    <div className="ds-page space-y-[var(--space-5)]">
      <EdgeContextModeBanner domainLabel={c(locale, "title")} forceMode="global" />
      <PageHeader
        title={c(locale, "title")}
        description={c(locale, "description")}
        actions={
          <Button asChild variant="outline">
            <Link href="/edge/verticals">{c(locale, "verticalsStudio")}</Link>
          </Button>
        }
      />

      <div
        className="flex flex-wrap gap-2 border-b border-[var(--border)] pb-3"
        role="tablist"
        aria-label={c(locale, "sectionLabel")}
      >
        {views.map((item) => (
          <Button
            key={item.id}
            variant={activeView === item.id ? "default" : "outline"}
            role="tab"
            aria-selected={activeView === item.id}
            onClick={() => {
              setView(item.id);
              setFormError(null);
              setSuccess(null);
            }}
          >
            {item.label}
          </Button>
        ))}
      </div>

      {formError ? (
        <p className="type-sm text-[var(--danger)]" role="alert">
          {formError}
        </p>
      ) : null}
      {success ? (
        <p className="type-sm text-[var(--success)]" role="status">
          {success}
        </p>
      ) : null}

      {activeView === "sectors" ? (
        <section className="space-y-4">
          {sectorsQuery.isLoading ? (
            <EdgeLoadingState label={c(locale, "loadingSectors")} />
          ) : null}
          {sectorsQuery.isError ? (
            <EdgeErrorState
              description={messageOf(sectorsQuery.error)}
              onRetry={() => void sectorsQuery.refetch()}
            />
          ) : null}
          {canManageSectors ? (
            <form
              onSubmit={submitSector}
              className="grid gap-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-4 md:grid-cols-2"
            >
              <h2 className="type-md font-semibold md:col-span-2">
                {sectorForm.id ? c(locale, "editSector") : c(locale, "createSector")}
              </h2>
              <label className="space-y-1">
                <span className="type-xs text-[var(--text-muted)]">{c(locale, "stableCode")}</span>
                <input
                  className={fieldControlClass}
                  value={sectorForm.code}
                  disabled={Boolean(sectorForm.id)}
                  onChange={(event) =>
                    setSectorForm({ ...sectorForm, code: event.target.value.toUpperCase() })
                  }
                  placeholder="HEALTHCARE"
                  required={!sectorForm.id}
                />
              </label>
              <label className="space-y-1">
                <span className="type-xs text-[var(--text-muted)]">{c(locale, "name")}</span>
                <input
                  className={fieldControlClass}
                  value={sectorForm.name}
                  onChange={(event) =>
                    setSectorForm({ ...sectorForm, name: event.target.value })
                  }
                  required
                />
              </label>
              <label className="space-y-1">
                <span className="type-xs text-[var(--text-muted)]">{c(locale, "parentSector")}</span>
                <Select
                  className={fieldControlClass}
                  value={sectorForm.parentSectorId}
                  onChange={(event) =>
                    setSectorForm({ ...sectorForm, parentSectorId: event.target.value })
                  }
                >
                  <option value="">{c(locale, "topLevelSector")}</option>
                  {sectors
                    .filter((sector) => sector.id !== sectorForm.id)
                    .map((sector) => (
                      <option key={sector.id} value={sector.id}>
                        {sector.name}
                      </option>
                    ))}
                </Select>
              </label>
              <label className="space-y-1">
                <span className="type-xs text-[var(--text-muted)]">{c(locale, "status")}</span>
                <Select
                  className={fieldControlClass}
                  value={sectorForm.status}
                  onChange={(event) =>
                    setSectorForm({
                      ...sectorForm,
                      status: event.target.value as EdgeClassificationStatus,
                    })
                  }
                >
                  {CLASSIFICATION_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {statusLabel(status, locale)}
                    </option>
                  ))}
                </Select>
              </label>
              <label className="space-y-1 md:col-span-2">
                <span className="type-xs text-[var(--text-muted)]">{c(locale, "descriptionField")}</span>
                <textarea
                  className={fieldControlClass}
                  rows={2}
                  value={sectorForm.description}
                  onChange={(event) =>
                    setSectorForm({ ...sectorForm, description: event.target.value })
                  }
                />
              </label>
              <label className="space-y-1">
                <span className="type-xs text-[var(--text-muted)]">{c(locale, "iconRef")}</span>
                <input
                  className={fieldControlClass}
                  value={sectorForm.iconRef}
                  onChange={(event) =>
                    setSectorForm({ ...sectorForm, iconRef: event.target.value })
                  }
                  placeholder="asset://industry/icon"
                />
              </label>
              <label className="space-y-1">
                <span className="type-xs text-[var(--text-muted)]">{c(locale, "imageRef")}</span>
                <input
                  className={fieldControlClass}
                  value={sectorForm.imageRef}
                  onChange={(event) =>
                    setSectorForm({ ...sectorForm, imageRef: event.target.value })
                  }
                  placeholder="asset://industry/image"
                />
              </label>
              <fieldset className="grid gap-3 md:col-span-2 md:grid-cols-2">
                <legend className="type-xs text-[var(--text-muted)]">{c(locale, "localizedContent")}</legend>
                <label className="space-y-1">
                  <span className="type-xs text-[var(--text-muted)]">{c(locale, "frenchName")}</span>
                  <input
                    className={fieldControlClass}
                    value={sectorForm.frenchName}
                    onChange={(event) =>
                      setSectorForm({ ...sectorForm, frenchName: event.target.value })
                    }
                  />
                </label>
                <label className="space-y-1">
                  <span className="type-xs text-[var(--text-muted)]">{c(locale, "swahiliName")}</span>
                  <input
                    className={fieldControlClass}
                    value={sectorForm.swahiliName}
                    onChange={(event) =>
                      setSectorForm({ ...sectorForm, swahiliName: event.target.value })
                    }
                  />
                </label>
                <label className="space-y-1">
                  <span className="type-xs text-[var(--text-muted)]">{c(locale, "frenchDescription")}</span>
                  <textarea
                    className={fieldControlClass}
                    rows={2}
                    value={sectorForm.frenchDescription}
                    onChange={(event) =>
                      setSectorForm({ ...sectorForm, frenchDescription: event.target.value })
                    }
                  />
                </label>
                <label className="space-y-1">
                  <span className="type-xs text-[var(--text-muted)]">{c(locale, "swahiliDescription")}</span>
                  <textarea
                    className={fieldControlClass}
                    rows={2}
                    value={sectorForm.swahiliDescription}
                    onChange={(event) =>
                      setSectorForm({ ...sectorForm, swahiliDescription: event.target.value })
                    }
                  />
                </label>
              </fieldset>
              <label className="space-y-1">
                <span className="type-xs text-[var(--text-muted)]">{c(locale, "externalTaxonomy")}</span>
                <input
                  className={fieldControlClass}
                  value={sectorForm.externalTaxonomy}
                  onChange={(event) =>
                    setSectorForm({ ...sectorForm, externalTaxonomy: event.target.value })
                  }
                  placeholder="Facultatif, ex. NAICS"
                />
              </label>
              <label className="space-y-1">
                <span className="type-xs text-[var(--text-muted)]">{c(locale, "externalCode")}</span>
                <input
                  className={fieldControlClass}
                  value={sectorForm.externalCode}
                  onChange={(event) =>
                    setSectorForm({ ...sectorForm, externalCode: event.target.value })
                  }
                  placeholder="Facultatif"
                />
              </label>
              <div className="flex gap-2 md:col-span-2">
                <Button type="submit" disabled={sectorMutation.isPending}>
                  {sectorMutation.isPending
                    ? c(locale, "saving")
                    : sectorForm.id
                      ? c(locale, "saveSector")
                      : c(locale, "createSector")}
                </Button>
                {sectorForm.id ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSectorForm(emptySectorForm())}
                  >
                    {c(locale, "cancel")}
                  </Button>
                ) : null}
              </div>
            </form>
          ) : null}
          {sectorsQuery.isSuccess && sectors.length === 0 ? (
            <EdgeEmptyState
              title={c(locale, "noSectors")}
              description={c(locale, "noSectorsDescription")}
            />
          ) : null}
          {sectors.length ? (
            <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)]">
              {sectors.map((sector) => (
                <li
                  key={sector.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div className="min-w-0">
                    <p className="font-medium">
                      {localized(sector.name, sector.translations, locale)}
                    </p>
                    <p className="type-xs text-[var(--text-muted)]">
                      {sector.code}
                      {sector.parentSectorId
                        ? ` · ${c(locale, "childOf")} ${localized(sectorById.get(sector.parentSectorId)?.name, sectorById.get(sector.parentSectorId)?.translations, locale) || c(locale, "sectors")}`
                        : ` · ${c(locale, "topLevel")}`}
                      {sector.externalTaxonomy
                        ? ` · ${sector.externalTaxonomy}:${sector.externalCode}`
                        : ""}
                    </p>
                    {sector.iconRef || sector.imageRef ? (
                      <p className="mt-1 type-xs text-[var(--text-muted)]">
                        {sector.iconRef ? `${c(locale, "iconRef")}: ${sector.iconRef}` : ""}
                        {sector.iconRef && sector.imageRef ? " · " : ""}
                        {sector.imageRef ? `${c(locale, "imageRef")}: ${sector.imageRef}` : ""}
                      </p>
                    ) : null}
                    {sector.description ? (
                      <p className="mt-1 type-sm text-[var(--text-secondary)]">
                        {localized(sector.description, sector.translations, locale, "description")}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge>{statusLabel(sector.status, locale)}</Badge>
                    {canManageSectors ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setSectorForm({
                            id: sector.id,
                            code: sector.code,
                            name: sector.name,
                            description: sector.description ?? "",
                            parentSectorId: sector.parentSectorId ?? "",
                            status: sector.status,
                            version: sector.version,
                            externalTaxonomy: sector.externalTaxonomy ?? "",
                            externalCode: sector.externalCode ?? "",
                            iconRef: sector.iconRef ?? "",
                            imageRef: sector.imageRef ?? "",
                            frenchName: sector.translations?.fr?.name ?? "",
                            swahiliName: sector.translations?.sw?.name ?? "",
                            frenchDescription: sector.translations?.fr?.description ?? "",
                            swahiliDescription: sector.translations?.sw?.description ?? "",
                          })
                        }
                      >
                        {c(locale, "edit")}
                      </Button>
                    ) : null}
                    {canManageSectors ? (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={catalogActionMutation.isPending || sector.status === "ARCHIVED"}
                          onClick={() => toggleStatus("sector", sector)}
                        >
                          {sector.status === "ACTIVE"
                            ? c(locale, "deactivate")
                            : c(locale, "activate")}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={catalogActionMutation.isPending}
                          onClick={() => {
                            if (window.confirm(c(locale, "confirmDelete"))) {
                              catalogActionMutation.mutate({
                                kind: "sector",
                                id: sector.id,
                                action: "delete",
                                version: sector.version,
                              });
                            }
                          }}
                        >
                          {c(locale, "delete")}
                        </Button>
                      </>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      {activeView === "profiles" ? (
        <section className="space-y-4">
          {profilesQuery.isLoading ? (
            <EdgeLoadingState label={c(locale, "loadingProfiles")} />
          ) : null}
          {profilesQuery.isError ? (
            <EdgeErrorState
              description={messageOf(profilesQuery.error)}
              onRetry={() => void profilesQuery.refetch()}
            />
          ) : null}
          {canReadProfiles ? (
            <form
              onSubmit={submitProfile}
              className="grid gap-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-4 md:grid-cols-2"
            >
              <h2 className="type-md font-semibold md:col-span-2">
                {profileForm.id ? c(locale, "editProfile") : c(locale, "createProfile")}
              </h2>
              <label className="space-y-1">
                <span className="type-xs text-[var(--text-muted)]">{c(locale, "stableCode")}</span>
                <input
                  className={fieldControlClass}
                  value={profileForm.code}
                  disabled={Boolean(profileForm.id)}
                  onChange={(event) =>
                    setProfileForm({ ...profileForm, code: event.target.value.toUpperCase() })
                  }
                  placeholder="INDEPENDENT_RETAILER"
                  required={!profileForm.id}
                />
              </label>
              <label className="space-y-1">
                <span className="type-xs text-[var(--text-muted)]">{c(locale, "name")}</span>
                <input
                  className={fieldControlClass}
                  value={profileForm.name}
                  onChange={(event) =>
                    setProfileForm({ ...profileForm, name: event.target.value })
                  }
                  required
                />
              </label>
              <label className="space-y-1">
                <span className="type-xs text-[var(--text-muted)]">{c(locale, "status")}</span>
                <Select
                  className={fieldControlClass}
                  value={profileForm.status}
                  onChange={(event) =>
                    setProfileForm({
                      ...profileForm,
                      status: event.target.value as EdgeClassificationStatus,
                    })
                  }
                >
                  {CLASSIFICATION_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {statusLabel(status, locale)}
                    </option>
                  ))}
                </Select>
              </label>
              <label className="space-y-1 md:col-span-2">
                <span className="type-xs text-[var(--text-muted)]">{c(locale, "descriptionField")}</span>
                <textarea
                  className={fieldControlClass}
                  rows={2}
                  value={profileForm.description}
                  onChange={(event) =>
                    setProfileForm({ ...profileForm, description: event.target.value })
                  }
                />
              </label>
              <label className="space-y-1">
                <span className="type-xs text-[var(--text-muted)]">{c(locale, "iconRef")}</span>
                <input
                  className={fieldControlClass}
                  value={profileForm.iconRef}
                  onChange={(event) =>
                    setProfileForm({ ...profileForm, iconRef: event.target.value })
                  }
                  placeholder="asset://profiles/icon"
                />
              </label>
              <label className="space-y-1">
                <span className="type-xs text-[var(--text-muted)]">{c(locale, "imageRef")}</span>
                <input
                  className={fieldControlClass}
                  value={profileForm.imageRef}
                  onChange={(event) =>
                    setProfileForm({ ...profileForm, imageRef: event.target.value })
                  }
                  placeholder="asset://profiles/image"
                />
              </label>
              <fieldset className="grid gap-3 md:col-span-2 md:grid-cols-2">
                <legend className="type-xs text-[var(--text-muted)]">{c(locale, "localizedContent")}</legend>
                <label className="space-y-1">
                  <span className="type-xs text-[var(--text-muted)]">{c(locale, "frenchName")}</span>
                  <input
                    className={fieldControlClass}
                    value={profileForm.frenchName}
                    onChange={(event) =>
                      setProfileForm({ ...profileForm, frenchName: event.target.value })
                    }
                  />
                </label>
                <label className="space-y-1">
                  <span className="type-xs text-[var(--text-muted)]">{c(locale, "swahiliName")}</span>
                  <input
                    className={fieldControlClass}
                    value={profileForm.swahiliName}
                    onChange={(event) =>
                      setProfileForm({ ...profileForm, swahiliName: event.target.value })
                    }
                  />
                </label>
                <label className="space-y-1">
                  <span className="type-xs text-[var(--text-muted)]">{c(locale, "frenchDescription")}</span>
                  <textarea
                    className={fieldControlClass}
                    rows={2}
                    value={profileForm.frenchDescription}
                    onChange={(event) =>
                      setProfileForm({ ...profileForm, frenchDescription: event.target.value })
                    }
                  />
                </label>
                <label className="space-y-1">
                  <span className="type-xs text-[var(--text-muted)]">{c(locale, "swahiliDescription")}</span>
                  <textarea
                    className={fieldControlClass}
                    rows={2}
                    value={profileForm.swahiliDescription}
                    onChange={(event) =>
                      setProfileForm({ ...profileForm, swahiliDescription: event.target.value })
                    }
                  />
                </label>
              </fieldset>
              <fieldset className="space-y-2 md:col-span-2">
                <legend className="type-xs text-[var(--text-muted)]">
                  {c(locale, "relatedSectors")}
                </legend>
                {!sectors.length ? (
                  <p className="type-xs text-[var(--text-muted)]">
                    {c(locale, "createSectorsFirst")}
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-x-4 gap-y-2">
                    {sectors.map((sector) => {
                      const checked = profileForm.sectorIds.includes(sector.id);
                      return (
                        <label key={sector.id} className="flex items-center gap-2 type-sm">
                          <input
                            type="checkbox"
                            className="size-4 accent-[var(--primary)]"
                            checked={checked}
                            disabled={sector.status !== "ACTIVE" && !checked}
                            onChange={(event) =>
                              setProfileForm({
                                ...profileForm,
                                sectorIds: event.target.checked
                                  ? [...profileForm.sectorIds, sector.id]
                                  : profileForm.sectorIds.filter((id) => id !== sector.id),
                              })
                            }
                          />
                          {localized(sector.name, sector.translations, locale)} ({statusLabel(sector.status, locale)})
                        </label>
                      );
                    })}
                  </div>
                )}
              </fieldset>
              <div className="flex gap-2 md:col-span-2">
                <Button type="submit" disabled={profileMutation.isPending}>
                  {profileMutation.isPending
                    ? c(locale, "saving")
                    : profileForm.id
                      ? c(locale, "saveProfile")
                      : c(locale, "createProfile")}
                </Button>
                {profileForm.id ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setProfileForm(emptyProfileForm())}
                  >
                    {c(locale, "cancel")}
                  </Button>
                ) : null}
              </div>
            </form>
          ) : null}
          {profilesQuery.isSuccess && profiles.length === 0 ? (
            <EdgeEmptyState
              title={c(locale, "noProfiles")}
              description={c(locale, "noProfilesDescription")}
            />
          ) : null}
          {profiles.length ? (
            <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)]">
              {profiles.map((profile) => (
                <li
                  key={profile.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      {localized(profile.name, profile.translations, locale)}
                      {profile.needsReview ? <Badge>{c(locale, "reviewPending")}</Badge> : null}
                    </p>
                    <p className="type-xs text-[var(--text-muted)]">
                      {profile.code} · {profile.verticalCount} {c(locale, "verticalCount")}
                      {profile.sectorIds.length
                        ? ` · ${profile.sectorIds
                            .map((id) => {
                              const sector = sectorById.get(id);
                              return sector
                                ? localized(sector.name, sector.translations, locale)
                                : undefined;
                            })
                            .filter(Boolean)
                            .join(", ")}`
                        : ""}
                    </p>
                    {profile.iconRef || profile.imageRef ? (
                      <p className="mt-1 type-xs text-[var(--text-muted)]">
                        {profile.iconRef ? `${c(locale, "iconRef")}: ${profile.iconRef}` : ""}
                        {profile.iconRef && profile.imageRef ? " · " : ""}
                        {profile.imageRef ? `${c(locale, "imageRef")}: ${profile.imageRef}` : ""}
                      </p>
                    ) : null}
                    {profile.description ? (
                      <p className="mt-1 type-sm text-[var(--text-secondary)]">
                        {localized(profile.description, profile.translations, locale, "description")}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge>{statusLabel(profile.status, locale)}</Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setProfileForm({
                          id: profile.id,
                          code: profile.code,
                          name: profile.name,
                          description: profile.description ?? "",
                          status: profile.status,
                          version: profile.version,
                          sectorIds: profile.sectorIds,
                          iconRef: profile.iconRef ?? "",
                          imageRef: profile.imageRef ?? "",
                          frenchName: profile.translations?.fr?.name ?? "",
                          swahiliName: profile.translations?.sw?.name ?? "",
                          frenchDescription: profile.translations?.fr?.description ?? "",
                          swahiliDescription: profile.translations?.sw?.description ?? "",
                        })
                      }
                    >
                      {c(locale, "edit")}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={catalogActionMutation.isPending || profile.status === "ARCHIVED"}
                      onClick={() => toggleStatus("profile", profile)}
                    >
                      {profile.status === "ACTIVE"
                        ? c(locale, "deactivate")
                        : c(locale, "activate")}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={catalogActionMutation.isPending}
                      onClick={() => {
                        if (window.confirm(c(locale, "confirmDelete"))) {
                          catalogActionMutation.mutate({
                            kind: "profile",
                            id: profile.id,
                            action: "delete",
                            version: profile.version,
                          });
                        }
                      }}
                    >
                      {c(locale, "delete")}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      {activeView === "groups" ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end gap-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-4">
            <label className="min-w-[14rem] space-y-1">
              <span className="type-xs text-[var(--text-muted)]">{c(locale, "groupBy")}</span>
              <Select
                className={fieldControlClass}
                value={groupBy}
                onChange={(event) => changeGroupBy(event.target.value as "sector" | "profile")}
              >
                <option value="sector">{c(locale, "sectors")}</option>
                <option value="profile">{c(locale, "profiles")}</option>
              </Select>
            </label>
            <p className="type-xs text-[var(--text-muted)]">
              {c(locale, "onlyConfirmed")}
            </p>
          </div>
          <div className="grid gap-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-4 md:grid-cols-2 xl:grid-cols-3">
            <label className="space-y-1">
              <span className="type-xs text-[var(--text-muted)]">{c(locale, "search")}</span>
              <input
                className={fieldControlClass}
                value={filters.search}
                onChange={(event) => setFilter("search", event.target.value)}
              />
            </label>
            <label className="space-y-1">
              <span className="type-xs text-[var(--text-muted)]">{c(locale, "verticalStatus")}</span>
              <Select
                className={fieldControlClass}
                value={filters.status}
                onChange={(event) => setFilter("status", event.target.value)}
              >
                <option value="">{c(locale, "allStatuses")}</option>
                {VERTICAL_STATUSES.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </Select>
            </label>
            <label className="space-y-1">
              <span className="type-xs text-[var(--text-muted)]">{c(locale, "selectSector")}</span>
              <Select
                className={fieldControlClass}
                value={filters.sectorId}
                onChange={(event) => setFilter("sectorId", event.target.value)}
              >
                <option value="">{c(locale, "allSectors")}</option>
                {sectors.map((sector) => (
                  <option key={sector.id} value={sector.id}>
                    {localized(sector.name, sector.translations, locale)}
                  </option>
                ))}
              </Select>
            </label>
            <label className="space-y-1">
              <span className="type-xs text-[var(--text-muted)]">{c(locale, "selectProfile")}</span>
              <Select
                className={fieldControlClass}
                value={filters.profileId}
                onChange={(event) => setFilter("profileId", event.target.value)}
              >
                <option value="">{c(locale, "allProfiles")}</option>
                {profiles.map((profile) => (
                  <option key={profile.id} value={profile.id}>
                    {localized(profile.name, profile.translations, locale)}
                  </option>
                ))}
              </Select>
            </label>
            <label className="space-y-1">
              <span className="type-xs text-[var(--text-muted)]">{c(locale, "applicationSlug")}</span>
              <input
                className={fieldControlClass}
                value={filters.applicationSlug}
                onChange={(event) => setFilter("applicationSlug", event.target.value)}
                placeholder="pos-pharmacy, kds"
              />
            </label>
            <label className="space-y-1">
              <span className="type-xs text-[var(--text-muted)]">{c(locale, "family")}</span>
              <Select
                className={fieldControlClass}
                value={filters.applicationFamily}
                onChange={(event) => setFilter("applicationFamily", event.target.value)}
              >
                <option value="">{c(locale, "allFamilies")}</option>
                {APPLICATION_FAMILIES.map((family) => (
                  <option key={family} value={family}>{familyLabel(family)}</option>
                ))}
              </Select>
            </label>
            <label className="space-y-1">
              <span className="type-xs text-[var(--text-muted)]">{c(locale, "fitment")}</span>
              <Select
                className={fieldControlClass}
                value={filters.applicationFitment}
                onChange={(event) => setFilter("applicationFitment", event.target.value)}
              >
                <option value="">{c(locale, "allFitments")}</option>
                {APPLICATION_FITMENTS.map((fitment) => (
                  <option key={fitment} value={fitment}>{fitmentLabel(fitment)}</option>
                ))}
              </Select>
            </label>
            <label className="space-y-1">
              <span className="type-xs text-[var(--text-muted)]">{c(locale, "mobileAssessment")}</span>
              <Select
                className={fieldControlClass}
                value={filters.mobileAssessment}
                onChange={(event) => setFilter("mobileAssessment", event.target.value)}
              >
                <option value="">{c(locale, "allFitments")}</option>
                <option value="not_assessed">{c(locale, "notAssessed")}</option>
                {APPLICATION_FITMENTS.map((fitment) => (
                  <option key={fitment} value={fitment}>{fitmentLabel(fitment)}</option>
                ))}
              </Select>
            </label>
            <label className="space-y-1">
              <span className="type-xs text-[var(--text-muted)]">{c(locale, "mobilePlatform")}</span>
              <Select
                className={fieldControlClass}
                value={filters.mobilePlatform}
                onChange={(event) => setFilter("mobilePlatform", event.target.value)}
              >
                <option value="">—</option>
                {MOBILE_PLATFORMS.map((platform) => (
                  <option key={platform} value={platform}>{platformLabel(platform)}</option>
                ))}
              </Select>
            </label>
            <label className="space-y-1">
              <span className="type-xs text-[var(--text-muted)]">{c(locale, "mobileCapability")}</span>
              <input
                className={fieldControlClass}
                value={filters.mobileCapability}
                onChange={(event) => setFilter("mobileCapability", event.target.value)}
                placeholder="hors ligne, code-barres, gps"
              />
            </label>
            <label className="space-y-1">
              <span className="type-xs text-[var(--text-muted)]">{c(locale, "orientation")}</span>
              <Select
                className={fieldControlClass}
                value={filters.orientation}
                onChange={(event) => setFilter("orientation", event.target.value)}
              >
                <option value="">—</option>
                {ORIENTATIONS.map((orientation) => (
                  <option key={orientation} value={orientation}>{orientationLabel(orientation)}</option>
                ))}
              </Select>
            </label>
            <div className="flex items-end">
              <Button
                variant="outline"
                onClick={() => {
                  setFilters(EMPTY_FILTERS);
                  setSelectedGroupId("");
                  setVerticalPage(1);
                }}
              >
                {c(locale, "clearFilters")}
              </Button>
            </div>
            <p className="type-xs text-[var(--text-muted)] md:col-span-2 xl:col-span-3">
              {c(locale, "applicationsUnassessed")}
              {" "}
              {c(locale, "applicationsTargetOnly")}
            </p>
          </div>
          {groupsQuery.isLoading ? (
            <EdgeLoadingState label={c(locale, "loadingGroups")} />
          ) : null}
          {groupsQuery.isError ? (
            <EdgeErrorState
              description={messageOf(groupsQuery.error)}
              onRetry={() => void groupsQuery.refetch()}
            />
          ) : null}
          {groupsQuery.isSuccess && groupsQuery.data.length === 0 ? (
            <EdgeEmptyState
              title={c(locale, groupBy === "sector" ? "noSectorsConfigured" : "noProfilesConfigured")}
              description={c(locale, "groupHelp")}
            />
          ) : null}
          {groupsQuery.data?.length ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {groupsQuery.data.map((group) => (
                <button
                  key={group.id}
                  type="button"
                  className={`rounded-[var(--radius-md)] border p-4 text-left transition-colors ${
                    selectedGroupId === group.id
                      ? "border-[var(--primary)] bg-[var(--surface-muted)]"
                      : "border-[var(--border)] bg-[var(--bg-surface)] hover:bg-[var(--surface-muted)]"
                  }`}
                  onClick={() => {
                    setSelectedGroupId((current) => current === group.id ? "" : group.id);
                    setVerticalPage(1);
                  }}
                  aria-pressed={selectedGroupId === group.id}
                >
                  <span className="block font-semibold">
                    {localized(group.name, group.translations, locale)}
                  </span>
                  <span className="mt-1 block type-xs text-[var(--text-muted)]">
                    {group.code} · {group.verticalCount} {c(locale, "verticalCount")}
                  </span>
                </button>
              ))}
            </div>
          ) : null}
          <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)]">
              {verticalsQuery.isLoading ? (
                <EdgeLoadingState label={c(locale, "loadingVerticals")} />
              ) : null}
              {verticalsQuery.isError ? (
                <EdgeErrorState
                  description={messageOf(verticalsQuery.error)}
                  onRetry={() => void verticalsQuery.refetch()}
                />
              ) : null}
              {verticalsQuery.data?.items.length ? (
                <>
                  <ul className="divide-y divide-[var(--border)]">
                    {verticalsQuery.data.items.map((vertical) => (
                      <li
                        key={vertical.id}
                        className="flex flex-wrap items-center justify-between gap-3 p-4"
                      >
                        <div>
                          <p className="font-medium">{vertical.translations?.[locale]?.displayName ?? vertical.displayName}</p>
                          <p className="type-xs text-[var(--text-muted)]">
                            {vertical.code} · {vertical.slug}
                          </p>
                          {vertical.sectors?.length ? (
                            <p className="mt-1 type-xs text-[var(--text-secondary)]">
                              {c(locale, "sectors")}: {vertical.sectors.map((sector) => sector.translations?.[locale]?.name ?? sector.name).join(", ")}
                            </p>
                          ) : null}
                          {vertical.profiles?.length ? (
                            <p className="mt-1 type-xs text-[var(--text-secondary)]">
                              {c(locale, "profiles")}: {vertical.profiles.map((profile) => profile.translations?.[locale]?.name ?? profile.name).join(", ")}
                            </p>
                          ) : null}
                          {vertical.applications?.length ? (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {vertical.applications.map(({ profileCode, orientation, application }, index) => (
                                <Badge key={`${profileCode}-${application.applicationSlug}-${index}`}>
                                  {profileCode}: {application.applicationSlug}
                                  {orientation
                                    ? ` · ${orientationLabel(orientation)}`
                                    : ""}
                                  {application.family ? ` · ${familyLabel(application.family)}` : ""}
                                  {` · ${fitmentLabel(application.fitment)}`}
                                  {application.coverage
                                    ? ` · ${c(locale, "coverage")}: ${coverageLabel(application.coverage)}`
                                    : ""}
                                  {` · ${c(locale, "mobileAssessment")}: ${fitmentLabel(application.mobileSupport?.assessment ?? "not_assessed")}`}
                                  {application.mobileSupport?.platforms.length
                                    ? ` · ${application.mobileSupport.platforms.map(platformLabel).join(", ")}`
                                    : ""}
                                  {application.mobileSupport?.capabilities.length
                                    ? ` · ${application.mobileSupport.capabilities.join(", ")}`
                                    : ""}
                                </Badge>
                              ))}
                            </div>
                          ) : null}
                          {vertical.imageRef || vertical.themeColors && Object.keys(vertical.themeColors).length ? (
                            <div className="mt-2 flex flex-wrap items-center gap-2 type-xs text-[var(--text-muted)]">
                              {vertical.imageRef ? (
                                <span>{c(locale, "imageRef")}: {vertical.imageRef}</span>
                              ) : null}
                              {Object.entries(vertical.themeColors ?? {}).map(([name, color]) => (
                                <span key={name} className="inline-flex items-center gap-1">
                                  <span
                                    aria-hidden="true"
                                    className="size-3 rounded-full border border-[var(--border)]"
                                    style={{ backgroundColor: color }}
                                  />
                                  {name}: {color}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge>{vertical.status}</Badge>
                          <Button asChild size="sm" variant="outline">
                            <Link href={`/edge/verticals/${vertical.id}`}>
                              {c(locale, "openVertical")}
                            </Link>
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <div className="flex items-center justify-between border-t border-[var(--border)] p-3 type-xs text-[var(--text-muted)]">
                    <span>
                      {c(locale, "pageOf")
                        .replace("{page}", String(verticalPage))
                        .replace("{total}", String(Math.max(1, Math.ceil(verticalsQuery.data.total / 25))))}
                    </span>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={verticalPage <= 1}
                        onClick={() => setVerticalPage((page) => page - 1)}
                      >
                        {c(locale, "previous")}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={verticalPage * 25 >= verticalsQuery.data.total}
                        onClick={() => setVerticalPage((page) => page + 1)}
                      >
                        {c(locale, "next")}
                      </Button>
                    </div>
                  </div>
                </>
              ) : null}
              {verticalsQuery.isSuccess && verticalsQuery.data.items.length === 0 ? (
                <p className="p-4 type-sm text-[var(--text-muted)]">{c(locale, "noResults")}. {c(locale, "noResultsDescription")}</p>
              ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}
