"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { fieldControlClass } from "@/components/ui/field-control";
import { Select, Textarea } from "@/components/ui/form";
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import { classificationMessage as c } from "@/lib/i18n/classification-messages";
import { usePreferences } from "@/providers/preferences-provider";
import {
  APPLICATION_FAMILIES,
  APPLICATION_FITMENTS,
  ARCHITECTURE_STATUSES,
  COVERAGE_ASSESSMENTS,
  MOBILE_PLATFORMS,
  PROFILE_ORIENTATIONS,
  getProfileArchitecture,
  type ApplicationFamily,
  type ApplicationFitment,
  type ArchitectureStatus,
  type CoverageAssessment,
  type EdgeBusinessProfile,
  type MobileApplicationAssessment,
  type MobilePlatform,
  type ProfileOrientation,
  type UpdateEdgeProfileArchitectureInput,
} from "@/types/edge";

const ORIENTATION_KEYS: Record<ProfileOrientation, Parameters<typeof c>[1]> = {
  pos_first: "posFirst",
  operations_first: "operationsFirst",
  hybrid: "hybrid",
  business_suite: "businessSuite",
  specialized_workflow: "specializedWorkflow",
};

const STATUS_LABELS: Record<ArchitectureStatus, Parameters<typeof c>[1]> = {
  target_to_validate: "targetToValidate",
  partially_validated: "partiallyValidated",
  validated: "validated",
};

const FITMENT_KEYS: Record<ApplicationFitment, Parameters<typeof c>[1]> = {
  required: "required",
  recommended: "recommended",
  optional: "optional",
  not_required: "notRequired",
  deferred: "deferred",
};

const FAMILY_KEYS: Record<ApplicationFamily, Parameters<typeof c>[1]> = {
  pos: "posFamily",
  operations: "operationsFamily",
  specialized: "specializedFamily",
  shared: "sharedFamily",
};

const COVERAGE_KEYS: Record<CoverageAssessment, Parameters<typeof c>[1]> = {
  fully_covered: "fullyCovered",
  covered_with_configuration: "coveredWithConfiguration",
  covered_with_specialized_workflows: "coveredWithSpecializedWorkflows",
  partially_covered: "partiallyCovered",
  requires_specialized_application: "requiresSpecializedApplication",
  not_applicable: "notApplicable",
  not_assessed: "notAssessed",
};

const PLATFORM_KEYS: Record<MobilePlatform, Parameters<typeof c>[1]> = {
  android: "platformAndroid",
  ios: "platformIos",
  pwa: "platformPwa",
  web: "platformWeb",
  desktop: "platformDesktop",
  kiosk: "platformKiosk",
};

function errMessage(err: unknown): string {
  if (err instanceof EdgeApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "La requête a échoué";
}

function linesToList(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function listToLines(list: string[] | undefined): string {
  return (list ?? []).join("\n");
}

type AppRow = {
  key: string;
  applicationSlug: string;
  fitment: ApplicationFitment;
  family: ApplicationFamily | "";
  coverage: CoverageAssessment | "";
  mobileAssessment: MobileApplicationAssessment;
  platforms: MobilePlatform[];
  mobileCapabilities: string;
  noteEn: string;
  noteFr: string;
  noteSw: string;
};

function architectureStatusTone(
  status: ArchitectureStatus,
): "default" | "warning" | "info" | "success" {
  switch (status) {
    case "validated":
      return "success";
    case "partially_validated":
      return "info";
    default:
      return "warning";
  }
}

export function ProfileArchitectureBadges({
  profile,
}: {
  profile: EdgeBusinessProfile;
}) {
  const { locale } = usePreferences();
  const architecture = getProfileArchitecture(profile.metadata);
  if (!architecture) return null;
  return (
    <div
      className="flex flex-wrap items-center gap-1.5"
      data-testid={`profile-architecture-badges-${profile.code}`}
    >
      <Badge tone="primary" title={c(locale, "orientation")}>
        {c(locale, ORIENTATION_KEYS[architecture.orientation])}
      </Badge>
      <Badge
        tone={architectureStatusTone(architecture.status)}
        title={c(locale, "architectureStatus")}
      >
        {c(locale, STATUS_LABELS[architecture.status])}
      </Badge>
    </div>
  );
}

type ProfileArchitectureEditorProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: EdgeBusinessProfile | null;
  verticalId: string;
  onSaved?: (message: string) => void;
};

export function ProfileArchitectureEditor({
  open,
  onOpenChange,
  profile,
  verticalId,
  onSaved,
}: ProfileArchitectureEditorProps) {
  const queryClient = useQueryClient();
  const { locale } = usePreferences();
  const [error, setError] = useState<string | null>(null);
  const [orientation, setOrientation] = useState<ProfileOrientation>("pos_first");
  const [status, setStatus] = useState<ArchitectureStatus>("target_to_validate");
  const [domainsEn, setDomainsEn] = useState("");
  const [domainsFr, setDomainsFr] = useState("");
  const [domainsSw, setDomainsSw] = useState("");
  const [boundaryNotesEn, setBoundaryNotesEn] = useState("");
  const [boundaryNotesFr, setBoundaryNotesFr] = useState("");
  const [boundaryNotesSw, setBoundaryNotesSw] = useState("");
  const [applications, setApplications] = useState<AppRow[]>([]);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!open || !profile) return;
    const architecture = getProfileArchitecture(profile.metadata);
    setError(null);
    setOrientation(architecture?.orientation ?? "pos_first");
    setStatus(architecture?.status ?? "target_to_validate");
    setDomainsEn(listToLines(architecture?.essentialDomains.en));
    setDomainsFr(listToLines(architecture?.essentialDomains.fr));
    setDomainsSw(listToLines(architecture?.essentialDomains.sw));
    setBoundaryNotesEn(architecture?.boundaryNotes?.en ?? "");
    setBoundaryNotesFr(architecture?.boundaryNotes?.fr ?? "");
    setBoundaryNotesSw(architecture?.boundaryNotes?.sw ?? "");
    setApplications(
      (architecture?.applications ?? []).map((app, index) => ({
        key: `${profile.id}-${index}-${app.applicationSlug}`,
        applicationSlug: app.applicationSlug,
        fitment: app.fitment,
        family: app.family ?? "",
        coverage: app.coverage ?? "",
        mobileAssessment: app.mobileSupport?.assessment ?? "not_assessed",
        platforms: app.mobileSupport?.platforms ?? [],
        mobileCapabilities: (app.mobileSupport?.capabilities ?? []).join(", "),
        noteEn: app.note?.en ?? "",
        noteFr: app.note?.fr ?? "",
        noteSw: app.note?.sw ?? "",
      })),
    );
  }, [open, profile]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const canSave = Boolean(profile?.id);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!profile?.id) throw new Error(c(locale, "noProfileSelected"));
      const en = linesToList(domainsEn);
      if (!en.length) {
        throw new Error(c(locale, "essentialDomainsEn"));
      }
      const fr = linesToList(domainsFr);
      const sw = linesToList(domainsSw);
      const apps = applications
        .map((row) => ({
          applicationSlug: row.applicationSlug.trim(),
          fitment: row.fitment,
          family: row.family,
          coverage: row.coverage,
          mobileSupport: {
            assessment: row.mobileAssessment,
            platforms: row.platforms,
            capabilities: row.mobileCapabilities
              .split(",")
              .map((value) => value.trim())
              .filter(Boolean),
          },
          note: {
            en: row.noteEn.trim(),
            fr: row.noteFr.trim(),
            sw: row.noteSw.trim(),
          },
        }))
        .filter((row) => row.applicationSlug);
      if (
        apps.some(
          (row) =>
            (row.note.fr || row.note.sw) &&
            !row.note.en,
        )
      ) {
        throw new Error(c(locale, "englishNoteRequired"));
      }
      if (
        (boundaryNotesFr.trim() || boundaryNotesSw.trim()) &&
        !boundaryNotesEn.trim()
      ) {
        throw new Error(c(locale, "englishBoundaryNotesRequired"));
      }

      const body: UpdateEdgeProfileArchitectureInput = {
        orientation,
        status,
        essentialDomains: {
          en,
          ...(fr.length ? { fr } : {}),
          ...(sw.length ? { sw } : {}),
        },
        applications: apps.map((row) => ({
          applicationSlug: row.applicationSlug,
          fitment: row.fitment,
          ...(row.family ? { family: row.family } : {}),
          ...(row.coverage ? { coverage: row.coverage } : {}),
          mobileSupport: row.mobileSupport,
          ...(row.note.en
            ? {
                note: {
                  en: row.note.en,
                  ...(row.note.fr ? { fr: row.note.fr } : {}),
                  ...(row.note.sw ? { sw: row.note.sw } : {}),
                },
              }
            : {}),
        })),
        ...(boundaryNotesEn.trim()
          ? {
              boundaryNotes: {
                en: boundaryNotesEn.trim(),
                ...(boundaryNotesFr.trim() ? { fr: boundaryNotesFr.trim() } : {}),
                ...(boundaryNotesSw.trim() ? { sw: boundaryNotesSw.trim() } : {}),
              },
            }
          : {}),
        ...(profile.version != null ? { expectedVersion: profile.version } : {}),
      };
      return edgeApi.updateBusinessProfileArchitecture(profile.id, body);
    },
    onSuccess: async () => {
      setError(null);
      onOpenChange(false);
      onSaved?.(c(locale, "profileArchitectureUpdated"));
      await queryClient.invalidateQueries({
        queryKey: ["edge", "business-profiles", verticalId],
      });
    },
    onError: (err) => setError(errMessage(err)),
  });

  const description = useMemo(() => {
    if (!profile) return c(locale, "selectProfileToEdit");
    return `${profile.name} (${profile.code}) — ${c(locale, "applicationsTargetOnly")}`;
  }, [profile, locale]);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!canSave) {
      setError(c(locale, "noProfileSelected"));
      return;
    }
    saveMutation.mutate();
  }

  function updateApp(key: string, patch: Partial<AppRow>) {
    setApplications((rows) =>
      rows.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    );
  }

  function removeApp(key: string) {
    setApplications((rows) => rows.filter((row) => row.key !== key));
  }

  function addApp() {
    setApplications((rows) => [
      ...rows,
      {
        key: `new-${Date.now()}-${rows.length}`,
        applicationSlug: "",
        fitment: "recommended",
        family: "",
        coverage: "",
        mobileAssessment: "not_assessed",
        platforms: [],
        mobileCapabilities: "",
        noteEn: "",
        noteFr: "",
        noteSw: "",
      },
    ]);
  }

  return (
    <EdgeFormModal
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setError(null);
      }}
      title={c(locale, "architecture")}
      description={description}
      onSubmit={onSubmit}
      submitting={saveMutation.isPending || !canSave}
      submitLabel={c(locale, "saveArchitecture")}
      error={error}
      size="lg"
      testId="profile-architecture-form"
    >
      <div className="grid gap-[var(--space-3)] sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
            {c(locale, "orientation")}
          </span>
          <Select
            value={orientation}
            onChange={(e) =>
              setOrientation(e.target.value as ProfileOrientation)
            }
            required
            disabled={!canSave}
            data-testid="arch-orientation"
          >
            {PROFILE_ORIENTATIONS.map((value) => (
              <option key={value} value={value}>
                {c(locale, ORIENTATION_KEYS[value])}
              </option>
            ))}
          </Select>
        </label>
        <label className="block space-y-1">
          <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
            {c(locale, "architectureStatus")}
          </span>
          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value as ArchitectureStatus)}
            disabled={!canSave}
            data-testid="arch-status"
          >
            {ARCHITECTURE_STATUSES.map((value) => (
              <option key={value} value={value}>
                {c(locale, STATUS_LABELS[value])}
              </option>
            ))}
          </Select>
        </label>

        <label className="block space-y-1 sm:col-span-2">
          <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
            {c(locale, "essentialDomainsEn")}
          </span>
          <Textarea
            value={domainsEn}
            onChange={(e) => setDomainsEn(e.target.value)}
            rows={4}
            disabled={!canSave}
            placeholder={"sales\ninventory\ncompliance"}
            data-testid="arch-domains-en"
          />
        </label>
        <label className="block space-y-1 sm:col-span-2">
          <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
            {c(locale, "essentialDomainsFr")}
          </span>
          <Textarea
            value={domainsFr}
            onChange={(e) => setDomainsFr(e.target.value)}
            rows={3}
            disabled={!canSave}
            data-testid="arch-domains-fr"
          />
        </label>
        <label className="block space-y-1 sm:col-span-2">
          <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
            {c(locale, "essentialDomainsSw")}
          </span>
          <Textarea
            value={domainsSw}
            onChange={(e) => setDomainsSw(e.target.value)}
            rows={3}
            disabled={!canSave}
            data-testid="arch-domains-sw"
          />
        </label>

        <div className="space-y-2 sm:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
              {c(locale, "applications")}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={addApp}
              disabled={!canSave}
              data-testid="arch-app-add"
            >
              {c(locale, "addApplication")}
            </Button>
          </div>
          {applications.length === 0 ? (
            <p className="type-sm text-[var(--text-muted)]">
              {c(locale, "noApplications")}
            </p>
          ) : (
            <ul className="space-y-3">
              {applications.map((row) => (
                <li
                  key={row.key}
                  className="grid gap-2 rounded-[var(--radius-md)] border border-[var(--border)] p-3 sm:grid-cols-[1fr_10rem_auto]"
                >
                  <label className="block space-y-1 sm:col-span-1">
                    <span className="type-xs text-[var(--text-muted)]">
                      {c(locale, "applicationSlugLabel")}
                    </span>
                    <input
                      className={fieldControlClass}
                      value={row.applicationSlug}
                      onChange={(e) =>
                        updateApp(row.key, {
                          applicationSlug: e.target.value,
                        })
                      }
                      disabled={!canSave}
                      placeholder="pos-pharmacy"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="type-xs text-[var(--text-muted)]">
                      {c(locale, "fitment")}
                    </span>
                    <Select
                      value={row.fitment}
                      onChange={(e) =>
                        updateApp(row.key, {
                          fitment: e.target.value as ApplicationFitment,
                        })
                      }
                      disabled={!canSave}
                    >
                      {APPLICATION_FITMENTS.map((value) => (
                        <option key={value} value={value}>
                          {c(locale, FITMENT_KEYS[value])}
                        </option>
                      ))}
                    </Select>
                  </label>
                  <div className="flex items-end">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => removeApp(row.key)}
                      disabled={!canSave}
                    >
                      {c(locale, "remove")}
                    </Button>
                  </div>
                  <label className="block space-y-1">
                    <span className="type-xs text-[var(--text-muted)]">
                      {c(locale, "family")}
                    </span>
                    <Select
                      value={row.family}
                      onChange={(e) =>
                        updateApp(row.key, {
                          family: e.target.value as ApplicationFamily | "",
                        })
                      }
                      disabled={!canSave}
                    >
                      <option value="">—</option>
                      {APPLICATION_FAMILIES.map((value) => (
                        <option key={value} value={value}>
                          {c(locale, FAMILY_KEYS[value])}
                        </option>
                      ))}
                    </Select>
                  </label>
                  <label className="block space-y-1">
                    <span className="type-xs text-[var(--text-muted)]">
                      {c(locale, "coverage")}
                    </span>
                    <Select
                      value={row.coverage}
                      onChange={(e) =>
                        updateApp(row.key, {
                          coverage: e.target.value as CoverageAssessment | "",
                        })
                      }
                      disabled={!canSave}
                    >
                      <option value="">—</option>
                      {COVERAGE_ASSESSMENTS.map((value) => (
                        <option key={value} value={value}>
                          {c(locale, COVERAGE_KEYS[value])}
                        </option>
                      ))}
                    </Select>
                  </label>
                  <label className="block space-y-1 sm:col-span-2">
                    <span className="type-xs text-[var(--text-muted)]">
                      {c(locale, "mobileSupportAssessment")}
                    </span>
                    <Select
                      value={row.mobileAssessment}
                      onChange={(e) =>
                        updateApp(row.key, {
                          mobileAssessment: e.target
                            .value as MobileApplicationAssessment,
                        })
                      }
                      disabled={!canSave}
                    >
                      <option value="not_assessed">{c(locale, "notAssessed")}</option>
                      {APPLICATION_FITMENTS.map((value) => (
                        <option key={value} value={value}>
                          {c(locale, FITMENT_KEYS[value])}
                        </option>
                      ))}
                    </Select>
                  </label>
                  <fieldset className="space-y-2 sm:col-span-3">
                    <legend className="type-xs text-[var(--text-muted)]">
                      {c(locale, "platforms")}
                    </legend>
                    <div className="flex flex-wrap gap-3">
                      {MOBILE_PLATFORMS.map((platform) => (
                        <label
                          key={platform}
                          className="flex items-center gap-2 type-xs"
                        >
                          <input
                            type="checkbox"
                            className="size-4 accent-[var(--primary)]"
                            checked={row.platforms.includes(platform)}
                            onChange={(event) =>
                              updateApp(row.key, {
                                platforms: event.target.checked
                                  ? [...row.platforms, platform]
                                  : row.platforms.filter(
                                      (item) => item !== platform,
                                    ),
                              })
                            }
                            disabled={!canSave}
                          />
                          {c(locale, PLATFORM_KEYS[platform])}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <label className="block space-y-1 sm:col-span-3">
                    <span className="type-xs text-[var(--text-muted)]">
                      {c(locale, "mobileCapabilities")}
                    </span>
                    <input
                      className={fieldControlClass}
                      value={row.mobileCapabilities}
                      onChange={(e) =>
                        updateApp(row.key, {
                          mobileCapabilities: e.target.value,
                        })
                      }
                      disabled={!canSave}
                      placeholder="hors ligne, code-barres, push"
                    />
                  </label>
                  <label className="block space-y-1 sm:col-span-3">
                    <span className="type-xs text-[var(--text-muted)]">
                      {c(locale, "noteEnglish")}
                    </span>
                    <input
                      className={fieldControlClass}
                      value={row.noteEn}
                      onChange={(e) =>
                        updateApp(row.key, { noteEn: e.target.value })
                      }
                      disabled={!canSave}
                    />
                  </label>
                  <label className="block space-y-1 sm:col-span-3">
                    <span className="type-xs text-[var(--text-muted)]">
                      {c(locale, "frenchDescription")}
                    </span>
                    <input
                      className={fieldControlClass}
                      value={row.noteFr}
                      onChange={(e) =>
                        updateApp(row.key, { noteFr: e.target.value })
                      }
                      disabled={!canSave}
                    />
                  </label>
                  <label className="block space-y-1 sm:col-span-3">
                    <span className="type-xs text-[var(--text-muted)]">
                      {c(locale, "swahiliDescription")}
                    </span>
                    <input
                      className={fieldControlClass}
                      value={row.noteSw}
                      onChange={(e) =>
                        updateApp(row.key, { noteSw: e.target.value })
                      }
                      disabled={!canSave}
                    />
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>

        <label className="block space-y-1 sm:col-span-2">
          <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
            {c(locale, "boundaryNotesEn")}
          </span>
          <Textarea
            value={boundaryNotesEn}
            onChange={(e) => setBoundaryNotesEn(e.target.value)}
            rows={3}
            disabled={!canSave}
            data-testid="arch-boundary-notes"
          />
        </label>
        <label className="block space-y-1 sm:col-span-2">
          <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
            {c(locale, "frenchDescription")}
          </span>
          <Textarea
            value={boundaryNotesFr}
            onChange={(e) => setBoundaryNotesFr(e.target.value)}
            rows={3}
            disabled={!canSave}
          />
        </label>
        <label className="block space-y-1 sm:col-span-2">
          <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
            {c(locale, "swahiliDescription")}
          </span>
          <Textarea
            value={boundaryNotesSw}
            onChange={(e) => setBoundaryNotesSw(e.target.value)}
            rows={3}
            disabled={!canSave}
          />
        </label>
      </div>
    </EdgeFormModal>
  );
}
