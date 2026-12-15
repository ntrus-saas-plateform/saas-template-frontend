"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { fieldControlClass } from "@/components/ui/field-control";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeForbiddenState,
  EdgeLoadingState,
} from "@/components/edge/states";
import {
  RegistryInfoCard,
  RegistryRow,
  RegistryStatusBadge,
  RegistryTransitionForm,
  formatRegistryDate,
} from "@/components/edge/registry/shared";
import { edgeApi } from "@/lib/api/edge";
import {
  isRegistrySection,
  redactSecureConfigRef,
  registryErrMessage,
  unwrapEdgeData,
  type RegistrySection,
  type RegistryTransitionKind,
} from "@/lib/edge/registry";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type {
  CompatibilityEvaluation,
  DeploymentProfile,
  ProductControlContract,
  ProductPlatform,
  ProductRegistryRecord,
  ProductTechnicalVersion,
  RuntimeEnvironment,
} from "@/types/edge-registry";

const SECTION_META: Record<
  Exclude<RegistrySection, "history">,
  {
    title: string;
    read: string;
    manage?: string;
    certify?: string;
    transitionKind?: RegistryTransitionKind;
  }
> = {
  products: {
    title: "Registre des verticales",
    read: "platform:product_registry:read",
    manage: "platform:product_registry:manage",
    certify: "platform:product_registry:certify",
    transitionKind: "product",
  },
  versions: {
    title: "Version technique",
    read: "platform:product_registry:read",
    manage: "platform:product_registry:manage",
    transitionKind: "version",
  },
  platforms: {
    title: "Plateforme",
    read: "platform:product_platforms:read",
    manage: "platform:product_platforms:manage",
    transitionKind: "platform",
  },
  environments: {
    title: "Environnement d’exécution",
    read: "platform:runtime_environments:read",
    manage: "platform:runtime_environments:manage",
    transitionKind: "environment",
  },
  profiles: {
    title: "Profil de déploiement",
    read: "platform:deployment_profiles:read",
    manage: "platform:deployment_profiles:manage",
    transitionKind: "profile",
  },
  contracts: {
    title: "Contrat de contrôle",
    read: "platform:product_control_contracts:read",
    manage: "platform:product_control_contracts:manage",
    certify: "platform:product_control_contracts:certify",
    transitionKind: "contract",
  },
  compatibility: {
    title: "Évaluation de compatibilité",
    read: "platform:registry_compatibility:evaluate",
  },
};

export default function RegistryDetailPage() {
  const params = useParams<{ section: string; id: string }>();
  const sectionRaw = params.section;
  const id = params.id;
  const queryClient = useQueryClient();
  const { permissions, isLoading: platformLoading } = useEdgePlatform();

  const sectionOk = isRegistrySection(sectionRaw) && sectionRaw !== "history";
  const section = sectionOk
    ? (sectionRaw as Exclude<RegistrySection, "history">)
    : null;
  const meta = section ? SECTION_META[section] : null;

  const canRead = meta
    ? hasEdgePermission(permissions, meta.read)
    : false;
  const canManage = meta?.manage
    ? hasEdgePermission(permissions, meta.manage)
    : false;

  const [toStatus, setToStatus] = useState("");
  const [reason, setReason] = useState("");
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [updateOpen, setUpdateOpen] = useState(false);
  const [draftOpen, setDraftOpen] = useState(false);
  const [draftSummary, setDraftSummary] = useState("");
  const [draftFrom, setDraftFrom] = useState("");
  const [draftSupportEnds, setDraftSupportEnds] = useState("");
  const [draftError, setDraftError] = useState<string | null>(null);

  const detailQuery = useQuery({
    queryKey: ["edge", "registry", section, id],
    queryFn: async () => {
      switch (section) {
        case "products":
          return edgeApi.getRegistryProduct(id);
        case "versions":
          return edgeApi.getRegistryVersion(id);
        case "platforms":
          return edgeApi.getRegistryPlatform(id);
        case "environments":
          return edgeApi.getRegistryEnvironment(id);
        case "profiles":
          return edgeApi.getRegistryDeploymentProfile(id);
        case "contracts":
          return edgeApi.getRegistryControlContract(id);
        case "compatibility":
          return edgeApi.getRegistryCompatibilityEvaluation(id);
        default:
          throw new Error("Section inconnue");
      }
    },
    enabled: Boolean(section && canRead && id),
  });

  const record = useMemo(() => {
    return unwrapEdgeData<Record<string, unknown>>(detailQuery.data) ??
      (detailQuery.data as Record<string, unknown> | undefined);
  }, [detailQuery.data]);

  const currentStatus = useMemo(() => {
    if (!record || !section) return "";
    switch (section) {
      case "products":
        return String(record.registryStatus ?? "");
      case "versions":
        return String(record.versionStatus ?? "");
      case "platforms":
        return String(record.operationalStatus ?? "");
      case "environments":
        return String(record.environmentStatus ?? "");
      case "profiles":
        return String(record.profileStatus ?? "");
      case "contracts":
        return String(record.contractStatus ?? "");
      default:
        return String(record.result ?? "");
    }
  }, [record, section]);

  const transitionMutation = useMutation({
    mutationFn: async () => {
      const body = {
        toStatus,
        reason: reason.trim() || undefined,
      };
      switch (section) {
        case "products":
          return edgeApi.transitionRegistryProduct(id, body);
        case "versions":
          return edgeApi.transitionRegistryVersion(id, { toStatus });
        case "platforms":
          return edgeApi.transitionRegistryPlatform(id, body);
        case "environments":
          return edgeApi.transitionRegistryEnvironment(id, body);
        case "profiles":
          return edgeApi.transitionRegistryDeploymentProfile(id, body);
        case "contracts":
          return edgeApi.transitionRegistryControlContract(id, body);
        default:
          throw new Error("Transitions non prises en charge");
      }
    },
    onSuccess: async () => {
      setToStatus("");
      setReason("");
      setActionError(null);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "registry", section, id],
      });
      await queryClient.invalidateQueries({ queryKey: ["edge", "registry"] });
    },
    onError: (err) => setActionError(registryErrMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      const name = editName.trim() || undefined;
      const description = editDescription.trim() || null;
      const expectedVersion =
        typeof record?.version === "number" ? record.version : undefined;
      switch (section) {
        case "products":
          return edgeApi.updateRegistryProduct(id, {
            name,
            description,
            expectedVersion,
          });
        case "platforms":
          return edgeApi.updateRegistryPlatform(id, {
            name,
            description,
            expectedVersion,
          });
        case "environments":
          return edgeApi.updateRegistryEnvironment(id, {
            name,
            expectedVersion,
          });
        case "profiles":
          return edgeApi.updateRegistryDeploymentProfile(id, {
            name,
            description,
          });
        case "contracts":
          return edgeApi.updateRegistryControlContract(id, {
            connectivityModel: editName.trim() || undefined,
            schemaVersion: editDescription.trim() || undefined,
          });
        default:
          throw new Error("Mise à jour non prise en charge");
      }
    },
    onSuccess: async () => {
      setUpdateOpen(false);
      setActionError(null);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "registry", section, id],
      });
    },
    onError: (err) => setActionError(registryErrMessage(err)),
  });

  const isDraftVersion =
    section === "versions" &&
    String(record?.versionStatus ?? "").toUpperCase() === "DRAFT";

  function openDraftEditor() {
    const toDay = (v: unknown) =>
      typeof v === "string" && v.length >= 10 ? v.slice(0, 10) : "";
    setDraftSummary(String(record?.changeSummary ?? ""));
    setDraftFrom(toDay(record?.availableFrom));
    setDraftSupportEnds(toDay(record?.supportEndsAt));
    setDraftError(null);
    setDraftOpen(true);
  }

  const draftMutation = useMutation({
    mutationFn: () => {
      if (draftFrom && draftSupportEnds && draftSupportEnds < draftFrom) {
        throw new Error("Le support doit se terminer après la mise à disposition de la version.");
      }
      return edgeApi.patchRegistryVersion(id, {
        changeSummary: draftSummary.trim() || undefined,
        availableFrom: draftFrom
          ? new Date(`${draftFrom}T00:00:00.000Z`).toISOString()
          : undefined,
        supportEndsAt: draftSupportEnds
          ? new Date(`${draftSupportEnds}T00:00:00.000Z`).toISOString()
          : undefined,
      });
    },
    onSuccess: async () => {
      setDraftOpen(false);
      setDraftError(null);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "registry", section, id],
      });
    },
    onError: (err) => setDraftError(registryErrMessage(err)),
  });

  if (platformLoading) return <EdgeLoadingState />;
  if (!section || !meta) {
    return (
      <EdgeEmptyState
        title="Section du registre inconnue"
        description="Utilisez les onglets de gestion du registre pour ouvrir une ressource valide."
      />
    );
  }
  if (!canRead) {
    return (
      <EdgeForbiddenState
        description={`Permission manquante ${meta.read}`}
      />
    );
  }

  const loadCurrentValues = () => {
    if (!record) return;
    if (section === "contracts") {
      setEditName(String(record.connectivityModel ?? ""));
      setEditDescription(String(record.schemaVersion ?? ""));
      return;
    }
    setEditName(String(record.name ?? ""));
    setEditDescription(
      record.description == null ? "" : String(record.description),
    );
  };

  const onUpdate = (e: FormEvent) => {
    e.preventDefault();
    // Preserves the original submit guard (button was disabled while empty).
    if (!editName.trim()) return;
    updateMutation.mutate();
  };

  return (
    <div className="space-y-[var(--space-6)] p-[var(--space-4)] md:p-[var(--space-6)]">
      <div className="flex flex-wrap items-center gap-[var(--space-3)]">
        <Link
          href="/edge/provisioning/registry"
          className="type-sm text-[var(--primary)] underline-offset-2 hover:underline"
        >
          ← Gestion du registre
        </Link>
      </div>

      {detailQuery.isLoading ? (
        <EdgeLoadingState />
      ) : detailQuery.isError ? (
        <EdgeErrorState
          description={registryErrMessage(detailQuery.error)}
          onRetry={() => void detailQuery.refetch()}
        />
      ) : !record ? (
        <EdgeEmptyState
          title="Introuvable"
          description="Aucune ressource du registre ne correspond à cet identifiant."
        />
      ) : (
        <>
          <header className="space-y-[var(--space-2)]">
            <p className="type-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
              {meta.title}
            </p>
            <h1 className="type-xl font-semibold text-[var(--text-primary)]">
              {String(
                record.name ??
                  record.code ??
                  record.contractCode ??
                  record.technicalVersion ??
                  record.result ??
                  id,
              )}
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              {currentStatus ? (
                <RegistryStatusBadge status={currentStatus} />
              ) : null}
              <span className="font-mono type-xs text-[var(--text-muted)]">
                {id}
              </span>
            </div>
          </header>

          <section className="grid gap-[var(--space-4)] md:grid-cols-2">
            <DetailFields section={section} record={record} />
          </section>

          {canManage &&
          section !== "compatibility" &&
          section !== "versions" ? (
            <EdgePermissionGate permission={meta.manage!}>
              <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-4)]">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="type-md font-semibold">Mettre à jour</h2>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={loadCurrentValues}
                  >
                    Charger les valeurs actuelles
                  </Button>
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    setActionError(null);
                    setUpdateOpen(true);
                  }}
                  data-testid="update-record-open"
                >
                  Modifier
                </Button>
              </section>
            </EdgePermissionGate>
          ) : null}

          {canManage && section === "versions" ? (
            <EdgePermissionGate permission={meta.manage!}>
              <section className="flex flex-wrap items-center justify-between gap-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-4)]">
                <div>
                  <h2 className="type-md font-semibold">Détails du brouillon</h2>
                  <p className="type-sm text-[var(--text-secondary)]">
                    {isDraftVersion
                      ? "Le résumé des changements et les dates de disponibilité sont modifiables tant que la version est un brouillon."
                      : "Cette version n’est plus un brouillon : ses détails sont verrouillés."}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!isDraftVersion}
                  onClick={openDraftEditor}
                  data-testid="edit-version-draft-open"
                >
                  Modifier le brouillon
                </Button>
              </section>
            </EdgePermissionGate>
          ) : null}

          {canManage && meta.transitionKind ? (
            <EdgePermissionGate permission={meta.manage!}>
              <section className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-4)]">
                <h2 className="type-md font-semibold">Transition de cycle de vie</h2>
                <RegistryTransitionForm
                  kind={meta.transitionKind}
                  currentStatus={currentStatus}
                  toStatus={toStatus}
                  reason={reason}
                  busy={transitionMutation.isPending}
                  error={
                    transitionMutation.isError
                      ? registryErrMessage(transitionMutation.error)
                      : null
                  }
                  onToStatusChange={setToStatus}
                  onReasonChange={setReason}
                  onSubmit={() => transitionMutation.mutate()}
                />
              </section>
            </EdgePermissionGate>
          ) : null}
        </>
      )}

      {canManage && section === "versions" ? (
        <EdgeFormModal
          open={draftOpen}
          onOpenChange={setDraftOpen}
          title="Modifier la version brouillon"
          description="Seules les versions brouillon sont modifiables. Les dates sont enregistrées en UTC."
          onSubmit={() => draftMutation.mutate()}
          submitting={draftMutation.isPending}
          submitLabel="Enregistrer le brouillon"
          error={draftError}
          size="sm"
          testId="edit-version-draft-form"
        >
          <div className="grid gap-[var(--space-3)]">
            <label className="grid gap-1 type-sm">
              <span className="font-medium">Résumé des changements</span>
              <textarea
                className={fieldControlClass}
                rows={4}
                maxLength={4000}
                value={draftSummary}
                onChange={(e) => setDraftSummary(e.target.value)}
              />
            </label>
            <div className="grid gap-[var(--space-3)] md:grid-cols-2">
              <label className="grid gap-1 type-sm">
                <span className="font-medium">Disponible à partir du</span>
                <input
                  type="date"
                  className={fieldControlClass}
                  value={draftFrom}
                  onChange={(e) => setDraftFrom(e.target.value)}
                />
              </label>
              <label className="grid gap-1 type-sm">
                <span className="font-medium">Fin du support</span>
                <input
                  type="date"
                  className={fieldControlClass}
                  value={draftSupportEnds}
                  onChange={(e) => setDraftSupportEnds(e.target.value)}
                />
              </label>
            </div>
          </div>
        </EdgeFormModal>
      ) : null}

      {/* Update modal lives outside the record/section conditional so its
          open state survives loading, error, and section changes. */}
      {canManage &&
      section !== "compatibility" &&
      section !== "versions" ? (
        <EdgePermissionGate permission={meta.manage!}>
          <EdgeFormModal
            open={updateOpen}
            onOpenChange={setUpdateOpen}
            title="Mettre à jour"
            onSubmit={onUpdate}
            submitting={updateMutation.isPending}
            submitLabel="Enregistrer les modifications"
            error={actionError}
            size="sm"
            testId="update-record-form"
          >
            <div className="grid gap-[var(--space-3)] md:grid-cols-2">
              <input
                className={fieldControlClass}
                aria-label={
                  section === "contracts" ? "Modèle de connectivité" : "Nom"
                }
                placeholder={
                  section === "contracts" ? "Modèle de connectivité" : "Nom"
                }
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
              {section !== "environments" ? (
                <input
                  className={fieldControlClass}
                  aria-label={
                    section === "contracts"
                      ? "Version du schéma"
                      : "Description"
                  }
                  placeholder={
                    section === "contracts"
                      ? "Version du schéma"
                      : "Description"
                  }
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                />
              ) : null}
            </div>
          </EdgeFormModal>
        </EdgePermissionGate>
      ) : null}
    </div>
  );
}

function DetailFields({
  section,
  record,
}: {
  section: Exclude<RegistrySection, "history">;
  record: Record<string, unknown>;
}) {
  if (section === "products") {
    const r = record as unknown as ProductRegistryRecord;
    return (
      <>
        <RegistryInfoCard title="Identité">
          <RegistryRow label="Code" value={r.code} />
          <RegistryRow label="Nom" value={r.name} />
          <RegistryRow label="ID de la verticale" value={r.productId} mono />
          <RegistryRow
            label="Catégorie de verticale"
            value={r.verticalCategory ?? "—"}
          />
          <RegistryRow label="Description" value={r.description ?? "—"} />
        </RegistryInfoCard>
        <RegistryInfoCard title="Cycle de vie">
          <RegistryRow
            label="Statut dans le registre"
            value={<RegistryStatusBadge status={r.registryStatus} />}
          />
          <RegistryRow
            label="Certification"
            value={<RegistryStatusBadge status={r.certificationStatus} />}
          />
          <RegistryRow
            label="Provisionnable"
            value={r.provisionable ? "Oui" : "Non"}
          />
          <RegistryRow label="Version" value={String(r.version)} />
          <RegistryRow
            label="Mis à jour"
            value={formatRegistryDate(r.updatedAt)}
          />
        </RegistryInfoCard>
      </>
    );
  }

  if (section === "versions") {
    const r = record as unknown as ProductTechnicalVersion;
    return (
      <>
        <RegistryInfoCard title="Version">
          <RegistryRow label="Version technique" value={r.technicalVersion} />
          <RegistryRow label="Canal de diffusion" value={r.releaseChannel} />
          <RegistryRow
            label="Registre des verticales"
            value={r.productRegistryId}
            mono
          />
          <RegistryRow label="Résumé des changements" value={r.changeSummary ?? "—"} />
        </RegistryInfoCard>
        <RegistryInfoCard title="Cycle de vie">
          <RegistryRow
            label="Statut"
            value={<RegistryStatusBadge status={r.versionStatus} />}
          />
          <RegistryRow
            label="Disponible à partir du"
            value={formatRegistryDate(r.availableFrom)}
          />
          <RegistryRow
            label="Fin du support"
            value={formatRegistryDate(r.supportEndsAt)}
          />
          <RegistryRow
            label="Immuable après publication"
            value={r.immutableAfterPublish ? "Oui" : "Non"}
          />
        </RegistryInfoCard>
      </>
    );
  }

  if (section === "platforms") {
    const r = record as unknown as ProductPlatform;
    return (
      <>
        <RegistryInfoCard title="Plateforme">
          <RegistryRow label="Code" value={r.code} />
          <RegistryRow label="Nom" value={r.name} />
          <RegistryRow label="Type" value={r.platformType} />
          <RegistryRow label="Description" value={r.description ?? "—"} />
          <RegistryRow
            label="Backend métier"
            value={r.businessBackendId ?? "—"}
            mono
          />
          <RegistryRow
            label="Réf. de configuration sécurisée"
            value={redactSecureConfigRef(r.secureConfigRef)}
          />
          <RegistryRow
            label="Référence de connectivité"
            value={r.connectivityReference ?? "—"}
          />
        </RegistryInfoCard>
        <RegistryInfoCard title="Cycle de vie">
          <RegistryRow
            label="Statut opérationnel"
            value={<RegistryStatusBadge status={r.operationalStatus} />}
          />
          <RegistryRow
            label="Certification"
            value={<RegistryStatusBadge status={r.certificationStatus} />}
          />
          <RegistryRow label="Version" value={String(r.version)} />
          <RegistryRow
            label="Mis à jour"
            value={formatRegistryDate(r.updatedAt)}
          />
        </RegistryInfoCard>
      </>
    );
  }

  if (section === "environments") {
    const r = record as unknown as RuntimeEnvironment;
    return (
      <>
        <RegistryInfoCard title="Environnement">
          <RegistryRow label="Code" value={r.code} />
          <RegistryRow label="Nom" value={r.name} />
          <RegistryRow label="Type" value={r.environmentType} />
          <RegistryRow label="Plateforme" value={r.platformId} mono />
          <RegistryRow label="Région" value={r.region ?? "—"} />
          <RegistryRow label="Zone géographique" value={r.geoZone ?? "—"} />
        </RegistryInfoCard>
        <RegistryInfoCard title="Cycle de vie">
          <RegistryRow
            label="Statut"
            value={<RegistryStatusBadge status={r.environmentStatus} />}
          />
          <RegistryRow
            label="Classification de sécurité"
            value={r.securityClassification ?? "—"}
          />
          <RegistryRow
            label="Classification des données"
            value={r.dataClassification ?? "—"}
          />
          <RegistryRow label="Version" value={String(r.version)} />
        </RegistryInfoCard>
      </>
    );
  }

  if (section === "profiles") {
    const r = record as unknown as DeploymentProfile;
    return (
      <>
        <RegistryInfoCard title="Profil">
          <RegistryRow label="Code" value={r.code} />
          <RegistryRow label="Nom" value={r.name} />
          <RegistryRow label="Description" value={r.description ?? "—"} />
          <RegistryRow label="Isolation" value={r.isolationModel} />
          <RegistryRow label="Connectivité" value={r.connectivityModel} />
        </RegistryInfoCard>
        <RegistryInfoCard title="Cycle de vie">
          <RegistryRow
            label="Statut"
            value={<RegistryStatusBadge status={r.profileStatus} />}
          />
          <RegistryRow
            label="Certification"
            value={<RegistryStatusBadge status={r.certificationStatus} />}
          />
          <RegistryRow
            label="Version du profil"
            value={String(r.profileVersion)}
          />
        </RegistryInfoCard>
      </>
    );
  }

  if (section === "contracts") {
    const r = record as unknown as ProductControlContract;
    return (
      <>
        <RegistryInfoCard title="Contrat">
          <RegistryRow label="Code" value={r.contractCode} />
          <RegistryRow label="Version" value={r.contractVersion} />
          <RegistryRow label="Version du schéma" value={r.schemaVersion} />
          <RegistryRow label="Verticale" value={r.productId} mono />
          <RegistryRow label="Plateforme" value={r.platformId} mono />
          <RegistryRow label="Connectivité" value={r.connectivityModel} />
        </RegistryInfoCard>
        <RegistryInfoCard title="Cycle de vie">
          <RegistryRow
            label="Statut"
            value={<RegistryStatusBadge status={r.contractStatus} />}
          />
          <RegistryRow label="Immuable" value={r.immutable ? "Oui" : "Non"} />
          <RegistryRow
            label="Rétrocompatible"
            value={r.backwardCompatible ? "Oui" : "Non"}
          />
          <RegistryRow
            label="Compatible avec les versions futures"
            value={r.forwardCompatible ? "Oui" : "Non"}
          />
        </RegistryInfoCard>
      </>
    );
  }

  const r = record as unknown as CompatibilityEvaluation;
  return (
    <>
      <RegistryInfoCard title="Évaluation">
        <RegistryRow
          label="Résultat"
          value={<RegistryStatusBadge status={r.result} />}
        />
        <RegistryRow label="Corrélation" value={r.correlationId} mono />
        <RegistryRow
          label="Évalué le"
          value={formatRegistryDate(r.evaluatedAt)}
        />
        <RegistryRow label="Évalué par" value={r.evaluatedBy ?? "—"} mono />
      </RegistryInfoCard>
      <RegistryInfoCard title="Références et motifs">
        <RegistryRow
          label="Registre des verticales"
          value={r.productRegistryId ?? "—"}
          mono
        />
        <RegistryRow
          label="Version technique"
          value={r.technicalVersionId ?? "—"}
          mono
        />
        <RegistryRow label="Plateforme" value={r.platformId ?? "—"} mono />
        <RegistryRow
          label="Environnement"
          value={r.environmentId ?? "—"}
          mono
        />
        <RegistryRow label="Profil" value={r.profileId ?? "—"} mono />
        <RegistryRow label="Contrat" value={r.contractId ?? "—"} mono />
        <RegistryRow
          label="Règles appliquées"
          value={(r.rulesApplied ?? []).join(", ") || "—"}
        />
        <RegistryRow
          label="Motifs"
          value={(r.reasons ?? []).join("; ") || "—"}
        />
      </RegistryInfoCard>
    </>
  );
}
