"use client";

/**
 * Business Backend registry — catalog of BB systems bound to Edge products.
 * Registry lifecycle ≠ live connectivity ≠ product-backend compatibility.
 * Runtime control (handshake, exchanges) lives in Product Control.
 */
import { Suspense, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { fieldControlClass } from "@/components/ui/field-control";
import { FilterBar } from "@/components/ui/filter-bar";
import { StatusBadge } from "@/components/ui/status-badge";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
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
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";

function errMessage(err: unknown): string {
  if (err instanceof EdgeApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "La requête a échoué";
}

type TabId = "registry" | "create";

const TABS: { id: TabId; label: string }[] = [
  { id: "registry", label: "Registre" },
  { id: "create", label: "Enregistrer un BB" },
];

const BB_SECTION_IDS = TABS.map((t) => t.id) as TabId[];

const BB_STUDIO_GROUPS: { title: string; itemIds: TabId[] }[] = [
  { title: "Annuaire", itemIds: ["registry"] },
  { title: "Intégration", itemIds: ["create"] },
];

export default function EdgeBackendsPage() {
  return (
    <Suspense fallback={<EdgeLoadingState label="Chargement de l’espace backends…" />}>
      <EdgeBackendsStudio />
    </Suspense>
  );
}

function EdgeBackendsStudio() {
  const { permissions } = useEdgePlatform();
  const permissionKnown = permissions.length > 0;
  const canRead =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:backends:read");
  const canManage =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:backends:manage");
  const [tab, setTab] = useStudioSectionParam<TabId>("registry", BB_SECTION_IDS);
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["edge", "backends"],
    enabled: canRead,
    queryFn: async () => {
      const { data } = await edgeApi.listBackends();
      return data ?? [];
    },
  });

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [backendType, setBackendType] = useState("BUSINESS_BACKEND");
  const [lifecycleStatus, setLifecycleStatus] = useState("REGISTERED");
  const [deploymentModes, setDeploymentModes] = useState("");
  const [supportedProtocols, setSupportedProtocols] = useState("");
  const [supportedApiVersions, setSupportedApiVersions] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [lifecycleFilter, setLifecycleFilter] = useState<string | null>(null);

  const filteredBackends = useMemo(() => {
    const rows = query.data ?? [];
    const q = search.trim().toLowerCase();
    return rows.filter((b) => {
      if (
        lifecycleFilter &&
        String(b.lifecycleStatus ?? "").toUpperCase() !== lifecycleFilter
      ) {
        return false;
      }
      if (!q) return true;
      const hay = [b.name, b.code, b.backendType, b.description]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [query.data, search, lifecycleFilter]);

  const lifecycleOptions = useMemo(() => {
    const set = new Set<string>();
    for (const b of query.data ?? []) {
      if (b.lifecycleStatus) set.add(String(b.lifecycleStatus).toUpperCase());
    }
    return Array.from(set).sort();
  }, [query.data]);

  function splitCsv(raw: string): string[] {
    return raw
      .split(/[,;\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  const createMutation = useMutation({
    mutationFn: async () => {
      const modes = splitCsv(deploymentModes);
      const protocols = splitCsv(supportedProtocols);
      const apiVersions = splitCsv(supportedApiVersions);
      return edgeApi.createBackend({
        code: code.trim().toUpperCase(),
        name: name.trim(),
        description: description.trim() || null,
        backendType: backendType.trim() || null,
        // Prefer REGISTERED; do not invent ACTIVE unless operator chooses it.
        lifecycleStatus: lifecycleStatus.trim() || undefined,
        ...(modes.length ? { deploymentModes: modes } : {}),
        ...(protocols.length ? { supportedProtocols: protocols } : {}),
        ...(apiVersions.length ? { supportedApiVersions: apiVersions } : {}),
      });
    },
    onSuccess: async () => {
      setFormError(null);
      setCode("");
      setName("");
      setDescription("");
      setBackendType("BUSINESS_BACKEND");
      setLifecycleStatus("REGISTERED");
      setDeploymentModes("");
      setSupportedProtocols("");
      setSupportedApiVersions("");
      setRegisterOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["edge", "backends"] });
      setTab("registry");
    },
    onError: (err) => setFormError(errMessage(err)),
  });

  const studioGroups: StudioSectionGroup[] = useMemo(() => {
    return BB_STUDIO_GROUPS.map((g) => ({
      title: g.title,
      items: g.itemIds
        .filter((id) => id !== "create" || canManage)
        .map((id) => {
          const t = TABS.find((x) => x.id === id)!;
          return { id: t.id, label: t.label };
        }),
    })).filter((g) => g.items.length > 0);
  }, [canManage]);

  if (!canRead) {
    return (
      <EdgeForbiddenState description="Nécessite platform:backends:read." />
    );
  }

  return (
    <EdgeStudioShell
      title="Backends métier"
      description="Backends métier auxquels les verticales peuvent se connecter. L’enregistrement ne connecte pas le backend : vérifiez la connectivité dans Contrôle des verticales."
      groups={studioGroups}
      section={tab}
      onSectionChange={(id) => setTab(id as TabId)}
      testId="edge-backends-studio"
      actions={
        <>
          <Button asChild variant="outline" size="sm">
            <Link href="/edge/catalog">Catalogue</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/edge/provisioning/product-controls">
              Contrôle produit
            </Link>
          </Button>
        </>
      }
    >
      {tab === "registry" ? (
        <section className="space-y-[var(--space-4)]">
          {query.isLoading ? <EdgeLoadingState /> : null}
          {query.isError ? (
            <EdgeErrorState
              description={errMessage(query.error)}
              onRetry={() => void query.refetch()}
            />
          ) : null}
          {query.isSuccess && !query.data.length ? (
            <EdgeEmptyState
              title="Aucun backend enregistré"
              description="Enregistrez le backend métier dans lequel Edge provisionnera les locataires."
              actionLabel={canManage ? "Enregistrer un BB" : undefined}
              onAction={canManage ? () => setTab("create") : undefined}
            />
          ) : null}
          {query.data?.length ? (
            <>
              <FilterBar
                search={search}
                onSearchChange={setSearch}
                searchPlaceholder="Rechercher des backends par nom, code, type…"
                chips={[
                  ...(lifecycleFilter
                    ? [
                        {
                          id: "lifecycle",
                          label: `Cycle de vie : ${lifecycleFilter}`,
                          onRemove: () => setLifecycleFilter(null),
                        },
                      ]
                    : []),
                ]}
                onClearAll={
                  search || lifecycleFilter
                    ? () => {
                        setSearch("");
                        setLifecycleFilter(null);
                      }
                    : undefined
                }
                actions={
                  lifecycleOptions.length > 0 ? (
                    <Select
                      className={fieldControlClass + " w-auto min-w-[10rem]"}
                      value={lifecycleFilter ?? ""}
                      onChange={(e) =>
                        setLifecycleFilter(e.target.value || null)
                      }
                      aria-label="Filtrer par cycle de vie"
                    >
                      <option value="">Tous les cycles de vie</option>
                      {lifecycleOptions.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </Select>
                  ) : null
                }
              />
              {filteredBackends.length === 0 ? (
                <EdgeEmptyState
                  title="Aucun backend ne correspond aux filtres"
                  description="Effacez la recherche ou le filtre de cycle de vie pour voir tout le registre."
                  actionLabel="Effacer les filtres"
                  onAction={() => {
                    setSearch("");
                    setLifecycleFilter(null);
                  }}
                />
              ) : (
                <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)]">
                  {filteredBackends.map((b) => (
                    <li
                      key={b.id}
                      className="flex flex-wrap items-center justify-between gap-[var(--space-3)] px-[var(--space-4)] py-[var(--space-3)]"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[var(--text-primary)]">
                          {b.name}
                        </p>
                        <p className="type-xs text-[var(--text-muted)]">
                          {[b.code, b.backendType].filter(Boolean).join(" · ")}
                        </p>
                        {b.description ? (
                          <p className="mt-1 type-sm text-[var(--text-secondary)]">
                            {b.description}
                          </p>
                        ) : null}
                      </div>
                      <StatusBadge
                        status={b.lifecycleStatus ?? undefined}
                        label={b.lifecycleStatus ?? "—"}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : null}
        </section>
      ) : null}

      {tab === "create" && canManage ? (
        <EdgePermissionGate permission="platform:backends:manage">
          <div className="max-w-xl space-y-[var(--space-4)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
            <h2 className="type-md font-semibold">Enregistrer un backend métier</h2>
            <Button
              size="sm"
              onClick={() => {
                setFormError(null);
                setRegisterOpen(true);
              }}
              data-testid="backend-open"
            >
              Enregistrer un backend métier
            </Button>
          </div>
        </EdgePermissionGate>
      ) : null}

      {/* Modal form lives outside the tab conditionals so the success state
          (tab switch back to the registry) survives section changes. It keeps
          the permission gate of the original form. */}
      <EdgePermissionGate permission="platform:backends:manage">
        <EdgeFormModal
          open={registerOpen}
          onOpenChange={setRegisterOpen}
          title="Enregistrer un backend métier"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!code.trim() || !name.trim()) {
              setFormError("Le code et le nom sont obligatoires.");
              return;
            }
            createMutation.mutate();
          }}
          submitting={createMutation.isPending}
          submitLabel="Enregistrer le backend"
          error={formError}
          size="md"
          testId="backend-form"
          validateStep={(index) => {
            if (index !== 0) return true;
            if (!code.trim() || !name.trim()) {
              return "Le code et le nom sont obligatoires.";
            }
            return true;
          }}
          steps={[
            {
              id: "identification",
              label: "Identification",
              content: (
                <>
                  <Field label="Code" required>
                    <Input
                      value={code}
                      onChange={(e) => setCode(e.target.value.toUpperCase())}
                      placeholder="BB-CORE"
                      required
                    />
                  </Field>
                  <Field label="Nom" required>
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Backend métier Okapi"
                      required
                    />
                  </Field>
                  <Field label="Type">
                    <Select
                      value={backendType}
                      onChange={(e) => setBackendType(e.target.value)}
                    >
                      <option value="BUSINESS_BACKEND">BUSINESS_BACKEND</option>
                      <option value="INTEGRATION_BACKEND">
                        INTEGRATION_BACKEND
                      </option>
                      <option value="EXTERNAL_SYSTEM">EXTERNAL_SYSTEM</option>
                      <option value="CUSTOM">CUSTOM</option>
                    </Select>
                  </Field>
                </>
              ),
            },
            {
              id: "details",
              label: "Détails",
              content: (
                <>
                  <Field label="Cycle de vie">
                    <Select
                      value={lifecycleStatus}
                      onChange={(e) => setLifecycleStatus(e.target.value)}
                    >
                      <option value="REGISTERED">REGISTERED</option>
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="DEPRECATED">DEPRECATED</option>
                      <option value="RETIRED">RETIRED</option>
                    </Select>
                  </Field>
                  <Field
                    label="Modes de déploiement"
                    hint="Séparés par des virgules (ex. SHARED_SAAS, DEDICATED)"
                  >
                    <Input
                      value={deploymentModes}
                      onChange={(e) => setDeploymentModes(e.target.value)}
                      placeholder="SHARED_SAAS, DEDICATED"
                    />
                  </Field>
                  <Field
                    label="Protocoles pris en charge"
                    hint="Séparés par des virgules (ex. HTTPS, WEBHOOK, GRPC)"
                  >
                    <Input
                      value={supportedProtocols}
                      onChange={(e) => setSupportedProtocols(e.target.value)}
                      placeholder="HTTPS, WEBHOOK"
                    />
                  </Field>
                  <Field
                    label="Versions d’API prises en charge"
                    hint="Étiquettes de version séparées par des virgules"
                  >
                    <Input
                      value={supportedApiVersions}
                      onChange={(e) => setSupportedApiVersions(e.target.value)}
                      placeholder="v1, v2"
                    />
                  </Field>
                  <Field label="Description">
                    <Textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    />
                  </Field>
                </>
              ),
            },
          ]}
        />
      </EdgePermissionGate>
    </EdgeStudioShell>
  );
}
