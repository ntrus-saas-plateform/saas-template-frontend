"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { classificationMessage as c } from "@/lib/i18n/classification-messages";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import { usePreferences } from "@/providers/preferences-provider";
import type {
  EdgeBusinessProfileCatalogEntry,
  EdgeClassificationStatus,
  EdgeIndustrySector,
  EdgeVerticalClassification,
} from "@/types/edge";

function messageOf(error: unknown): string {
  if (error instanceof EdgeApiError) return error.message;
  return error instanceof Error ? error.message : "La requête a échoué";
}

function statusMessage(
  status: EdgeClassificationStatus,
  locale: "en" | "fr" | "sw",
) {
  return c(locale, status.toLowerCase() as "active" | "inactive" | "draft" | "archived");
}

function ClassificationChoices({
  title,
  items,
  selectedIds,
  primaryId,
  reviewPendingIds,
  onToggle,
  onPrimaryChange,
  readOnly,
  labelFor,
}: {
  title: string;
  items: Array<EdgeIndustrySector | EdgeBusinessProfileCatalogEntry>;
  selectedIds: string[];
  primaryId: string | null;
  reviewPendingIds: string[];
  onToggle: (id: string) => void;
  onPrimaryChange: (id: string) => void;
  readOnly: boolean;
  labelFor: (item: EdgeIndustrySector | EdgeBusinessProfileCatalogEntry) => string;
}) {
  const { locale } = usePreferences();
  return (
    <section className="space-y-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-4">
      <div>
        <h3 className="type-sm font-semibold text-[var(--text-primary)]">{title}</h3>
        <p className="type-xs text-[var(--text-muted)]">{c(locale, "classificationChoiceHelp")}</p>
      </div>
      {!items.length ? (
        <p className="type-sm text-[var(--text-muted)]">
          {c(locale, "addGlobalEntries")}
        </p>
      ) : (
        <ul className="divide-y divide-[var(--border)]">
          {items.map((item) => {
            const checked = selectedIds.includes(item.id);
            return (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    className="mt-1 size-4 accent-[var(--primary)]"
                    checked={checked}
                    disabled={readOnly || (item.status !== "ACTIVE" && !checked)}
                    title={
                      item.status !== "ACTIVE"
                        ? c(locale, "activeOnlyAssignment")
                        : undefined
                    }
                    onChange={() => onToggle(item.id)}
                  />
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-2 font-medium">
                      {item.translations?.[locale]?.name ?? item.name}
                      {reviewPendingIds.includes(item.id) ? (
                        <Badge>{c(locale, "reviewPending")}</Badge>
                      ) : null}
                    </span>
                    <span className="block type-xs text-[var(--text-muted)]">
                      {item.code} · {labelFor(item)}
                    </span>
                  </span>
                </label>
                {checked ? (
                  <label className="flex items-center gap-2 type-xs text-[var(--text-secondary)]">
                    <input
                      type="radio"
                      name={`${title}-primary`}
                      className="size-4 accent-[var(--primary)]"
                      checked={primaryId === item.id}
                      disabled={readOnly || item.status !== "ACTIVE"}
                      onChange={() => onPrimaryChange(item.id)}
                    />
                    {c(locale, "primary")}
                  </label>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function VerticalClassificationEditor({
  verticalId,
}: {
  verticalId: string;
}) {
  const queryClient = useQueryClient();
  const { locale } = usePreferences();
  const { permissions } = useEdgePlatform();
  const permissionKnown = permissions.length > 0;
  const readOnly =
    permissionKnown &&
    !hasEdgePermission(permissions, "platform:verticals:update");
  const [classification, setClassification] =
    useState<EdgeVerticalClassification | null>(null);
  const [feedback, setFeedback] = useState<{ error?: string; success?: string }>({});

  const sectorsQuery = useQuery({
    queryKey: ["edge", "industry-classification", "sectors"],
    queryFn: async () => (await edgeApi.listIndustrySectors()).data,
  });
  const profilesQuery = useQuery({
    queryKey: ["edge", "industry-classification", "profiles"],
    queryFn: async () => (await edgeApi.listProfileCatalog()).data,
  });
  const classificationQuery = useQuery({
    queryKey: ["edge", "industry-classification", "vertical", verticalId],
    queryFn: async () => (await edgeApi.getVerticalClassification(verticalId)).data,
  });

  const sectorById = useMemo(
    () => new Map((sectorsQuery.data ?? []).map((sector) => [sector.id, sector])),
    [sectorsQuery.data],
  );
  const selected = classification ?? classificationQuery.data ?? {
    verticalId,
    sectors: [],
    profiles: [],
  };
  const selectedSectorIds = selected.sectors.map((item) => item.sectorId);
  const selectedProfileIds = selected.profiles.map((item) => item.profileId);
  const primarySectorId =
    selected.sectors.find((item) => item.isPrimary)?.sectorId ?? null;
  const primaryProfileId =
    selected.profiles.find((item) => item.isPrimary)?.profileId ?? null;

  function currentClassification(
    current: EdgeVerticalClassification | null,
  ): EdgeVerticalClassification {
    return (
      current ??
      classificationQuery.data ?? {
        verticalId,
        sectors: [],
        profiles: [],
      }
    );
  }

  const saveMutation = useMutation({
    mutationFn: () =>
      edgeApi.setVerticalClassification(verticalId, {
        sectors: selected.sectors.map(({ sectorId, isPrimary }) => ({
          sectorId,
          isPrimary,
        })),
        profiles: selected.profiles.map(
          ({ profileId, profileTemplateId, isPrimary }) => ({
            profileId,
            ...(profileTemplateId ? { profileTemplateId } : {}),
            isPrimary,
          }),
        ),
      }),
    onSuccess: async ({ data }) => {
      setClassification(data);
      setFeedback({ success: c(locale, "verticalClassificationSaved") });
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["edge", "industry-classification", "vertical", verticalId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["edge", "industry-classification", "groups"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["edge", "industry-classification", "profiles"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["edge", "industry-classification", "verticals"],
        }),
      ]);
    },
    onError: (error) => setFeedback({ error: messageOf(error) }),
  });

  function toggleSector(id: string) {
    setFeedback({});
    setClassification((current) => {
      const value = currentClassification(current);
      const exists = value.sectors.some((item) => item.sectorId === id);
      let sectors = exists
        ? value.sectors.filter((item) => item.sectorId !== id)
        : [
            ...value.sectors,
            {
              sectorId: id,
              isPrimary: value.sectors.every((item) => !item.isPrimary),
              needsReview: false,
            },
          ];
      if (exists && value.sectors.find((item) => item.sectorId === id)?.isPrimary) {
        sectors = sectors.map((item, index) => ({
          ...item,
          isPrimary: index === 0,
        }));
      }
      return {
        ...value,
        sectors,
      };
    });
  }

  function setPrimarySector(id: string) {
    setClassification((current) => {
      const value = currentClassification(current);
      return {
        ...value,
        sectors: value.sectors.map((item) => ({
          ...item,
          isPrimary: item.sectorId === id,
        })),
      };
    });
  }

  function toggleProfile(id: string) {
    setFeedback({});
    setClassification((current) => {
      const value = currentClassification(current);
      const exists = value.profiles.some((item) => item.profileId === id);
      let profiles = exists
        ? value.profiles.filter((item) => item.profileId !== id)
        : [
            ...value.profiles,
            {
              profileId: id,
              isPrimary: value.profiles.every((item) => !item.isPrimary),
              needsReview: false,
            },
          ];
      if (exists && value.profiles.find((item) => item.profileId === id)?.isPrimary) {
        profiles = profiles.map((item, index) => ({
          ...item,
          isPrimary: index === 0,
        }));
      }
      return { ...value, profiles };
    });
  }

  function setPrimaryProfile(id: string) {
    setClassification((current) => {
      const value = currentClassification(current);
      return {
        ...value,
        profiles: value.profiles.map((item) => ({
          ...item,
          isPrimary: item.profileId === id,
        })),
      };
    });
  }

  const isLoading =
    sectorsQuery.isLoading ||
    profilesQuery.isLoading ||
    classificationQuery.isLoading;
  const queryError =
    sectorsQuery.error ?? profilesQuery.error ?? classificationQuery.error;

  return (
    <div className="space-y-4">
      {isLoading ? (
        <EdgeLoadingState label={c(locale, "loadingClassifications")} />
      ) : null}
      {queryError ? (
        <EdgeErrorState
          description={messageOf(queryError)}
          onRetry={() => {
            void sectorsQuery.refetch();
            void profilesQuery.refetch();
            void classificationQuery.refetch();
          }}
        />
      ) : null}
      {!isLoading && !queryError ? (
        <>
          <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-4">
            <p className="type-sm text-[var(--text-secondary)]">
              {c(locale, "classificationsGlobal")}
            </p>
            {selected.sectors.some((item) => item.needsReview) ||
            selected.profiles.some((item) => item.needsReview) ? (
              <p className="mt-2 type-xs text-[var(--warning)]">
                {c(locale, "legacyNeedsReview")}
              </p>
            ) : null}
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            <ClassificationChoices
              title={c(locale, "sectors")}
              items={sectorsQuery.data ?? []}
              selectedIds={selectedSectorIds}
              primaryId={primarySectorId}
              reviewPendingIds={selected.sectors
                .filter((item) => item.needsReview)
                .map((item) => item.sectorId)}
              onToggle={toggleSector}
              onPrimaryChange={setPrimarySector}
              readOnly={readOnly}
              labelFor={(sector) => statusMessage(sector.status, locale)}
            />
            <ClassificationChoices
              title={c(locale, "profiles")}
              items={profilesQuery.data ?? []}
              selectedIds={selectedProfileIds}
              primaryId={primaryProfileId}
              reviewPendingIds={selected.profiles
                .filter((item) => item.needsReview)
                .map((item) => item.profileId)}
              onToggle={toggleProfile}
              onPrimaryChange={setPrimaryProfile}
              readOnly={readOnly}
              labelFor={(profile) => {
                if (!("sectorIds" in profile))
                  return statusMessage(profile.status, locale);
                return (
                  profile.sectorIds
                    .map((id) => {
                      const sector = sectorById.get(id);
                      return sector
                        ? sector.translations?.[locale]?.name ?? sector.name
                        : undefined;
                    })
                    .filter(Boolean)
                    .join(", ") || statusMessage(profile.status, locale)
                );
              }}
            />
          </div>
          {sectorsQuery.data?.length === 0 && profilesQuery.data?.length === 0 ? (
            <EdgeEmptyState
              title={c(locale, "emptyClassificationCatalogs")}
              description={c(locale, "emptyClassificationCatalogsDescription")}
            />
          ) : null}
          {!readOnly ? (
            <EdgePermissionGate permission="platform:verticals:update">
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  disabled={saveMutation.isPending}
                  onClick={() => {
                    setFeedback({});
                    saveMutation.mutate();
                  }}
                >
                  {saveMutation.isPending
                    ? c(locale, "saving")
                    : c(locale, "saveClassification")}
                </Button>
                {feedback.error ? (
                  <p className="type-sm text-[var(--danger)]" role="alert">
                    {feedback.error}
                  </p>
                ) : null}
                {feedback.success ? (
                  <p className="type-sm text-[var(--success)]" role="status">
                    {feedback.success}
                  </p>
                ) : null}
              </div>
            </EdgePermissionGate>
          ) : (
            <p className="type-xs text-[var(--text-muted)]">
              {c(locale, "readOnlyClassification")}
            </p>
          )}
        </>
      ) : null}
    </div>
  );
}
