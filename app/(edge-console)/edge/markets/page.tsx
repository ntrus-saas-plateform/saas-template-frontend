"use client";

import { Suspense, useEffect, useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { fieldControlClass } from "@/components/ui/field-control";
import { Select, Textarea } from "@/components/ui/form";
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
import { EdgeCommercialMarketsPanel } from "@/components/edge/markets/edge-commercial-markets-panel";
import {
  ProfileArchitectureBadges,
  ProfileArchitectureEditor,
} from "@/components/edge/markets/profile-architecture-editor";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import { hasAnyEdgePermission, hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type {
  EdgeBusinessProfile,
  EdgeCapability,
  EdgeMarketSegment,
} from "@/types/edge";

function errMessage(err: unknown): string {
  if (err instanceof EdgeApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "Request failed";
}

function parseJsonObject(
  raw: string,
  label: string,
): Record<string, unknown> | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (
      parsed === null ||
      typeof parsed !== "object" ||
      Array.isArray(parsed)
    ) {
      throw new Error(`${label} must be a JSON object`);
    }
    return parsed as Record<string, unknown>;
  } catch (e) {
    if (e instanceof SyntaxError) {
      throw new Error(`${label} must be valid JSON`);
    }
    throw e;
  }
}

type TabId =
  | "markets"
  | "segments"
  | "profiles"
  | "models"
  | "capabilities"
  | "contracts";

const TABS: { id: TabId; label: string }[] = [
  { id: "markets", label: "Commercial markets" },
  { id: "segments", label: "Segments" },
  { id: "profiles", label: "Business profiles" },
  { id: "models", label: "Operating models" },
  { id: "capabilities", label: "Capabilities" },
  { id: "contracts", label: "Integration contracts" },
];

const MARKET_SECTION_IDS = TABS.map((t) => t.id) as TabId[];

const MARKET_STUDIO_GROUPS: { title: string; itemIds: TabId[] }[] = [
  { title: "Markets", itemIds: ["markets"] },
  { title: "Taxonomy", itemIds: ["segments", "capabilities"] },
  { title: "Profiles", itemIds: ["profiles", "models"] },
  { title: "Contracts", itemIds: ["contracts"] },
];

export default function EdgeMarketsPage() {
  return (
    <Suspense fallback={<EdgeLoadingState label="Loading markets studio…" />}>
      <EdgeMarketsStudio />
    </Suspense>
  );
}

function EdgeMarketsStudio() {
  const queryClient = useQueryClient();
  const { permissions, activeVerticalId } = useEdgePlatform();
  const permissionKnown = permissions.length > 0;
  const allowed =
    !permissionKnown ||
    hasAnyEdgePermission(permissions, [
      "platform:commercial:markets:read",
      "platform:commercial:markets:manage",
      "platform:taxonomy:read",
      "platform:profiles:manage",
      "platform:contracts:manage",
      "platform:capabilities:read",
      "platform:capabilities:manage",
    ]);
  const canManageTaxonomy =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:taxonomy:manage");
  const canProfiles =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:profiles:manage");
  const canContracts =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:contracts:manage");
  const canCapabilitiesRead =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:capabilities:read");
  const canCapabilitiesManage =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:capabilities:manage");

  const [tab, setTab] = useStudioSectionParam<TabId>("markets", MARKET_SECTION_IDS);

  const studioGroups: StudioSectionGroup[] = useMemo(
    () =>
      MARKET_STUDIO_GROUPS.map((g) => ({
        title: g.title,
        items: g.itemIds.map((id) => {
          const t = TABS.find((x) => x.id === id)!;
          return { id: t.id, label: t.label };
        }),
      })),
    [],
  );
  const [verticalId, setVerticalId] = useState(activeVerticalId ?? "");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [parentSegmentId, setParentSegmentId] = useState("");
  const [metadataText, setMetadataText] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editStatus, setEditStatus] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editParentSegmentId, setEditParentSegmentId] = useState("");
  const [editMetadataText, setEditMetadataText] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const [profileCode, setProfileCode] = useState("");
  const [profileName, setProfileName] = useState("");
  const [profileDescription, setProfileDescription] = useState("");
  const [profileSegmentId, setProfileSegmentId] = useState("");
  const [profileAttributesSchema, setProfileAttributesSchema] = useState("");
  const [modelCode, setModelCode] = useState("");
  const [modelName, setModelName] = useState("");
  const [modelDescription, setModelDescription] = useState("");
  const [modelDimension, setModelDimension] = useState("");
  const [contractCode, setContractCode] = useState("");
  const [contractName, setContractName] = useState("");
  const [contractVersion, setContractVersion] = useState("1.0.0");
  const [contractDescription, setContractDescription] = useState("");
  const [contractType, setContractType] = useState("");
  const [contractOwnerRef, setContractOwnerRef] = useState("");
  const [contractSchemaRef, setContractSchemaRef] = useState("");
  const [contractCompatibilityPolicy, setContractCompatibilityPolicy] =
    useState("");
  const [contractDocumentationRef, setContractDocumentationRef] = useState("");
  const [contractStatus, setContractStatus] = useState("");
  const [contractEffectiveFrom, setContractEffectiveFrom] = useState("");

  const [capCode, setCapCode] = useState("");
  const [capName, setCapName] = useState("");
  const [capDescription, setCapDescription] = useState("");
  const [capCategory, setCapCategory] = useState("");
  const [capTechnicalStatus, setCapTechnicalStatus] = useState("");
  const [capCommercialAvailability, setCapCommercialAvailability] = useState("");
  const [capOwnerRef, setCapOwnerRef] = useState("");

  const [segmentOpen, setSegmentOpen] = useState(false);
  const [segmentEditOpen, setSegmentEditOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileEditOpen, setProfileEditOpen] = useState(false);
  const [profileEditId, setProfileEditId] = useState<string | null>(null);
  const [profileEditName, setProfileEditName] = useState("");
  const [profileEditStatus, setProfileEditStatus] = useState("");
  const [profileEditDescription, setProfileEditDescription] = useState("");
  const [profileEditMetadata, setProfileEditMetadata] = useState("");
  const [profileEditVersion, setProfileEditVersion] = useState<number | undefined>(undefined);
  const [architectureOpen, setArchitectureOpen] = useState(false);
  const [architectureProfile, setArchitectureProfile] =
    useState<EdgeBusinessProfile | null>(null);
  const [modelOpen, setModelOpen] = useState(false);
  const [contractOpen, setContractOpen] = useState(false);
  const [capabilityOpen, setCapabilityOpen] = useState(false);

  useEffect(() => {
    if (!verticalId && activeVerticalId) setVerticalId(activeVerticalId);
  }, [activeVerticalId, verticalId]);

  const verticalsQuery = useQuery({
    queryKey: ["edge", "verticals", "markets"],
    enabled: allowed,
    queryFn: async () => {
      const { data } = await edgeApi.listVerticals("page=1&limit=100");
      return data ?? [];
    },
  });

  const segmentsQuery = useQuery({
    queryKey: ["edge", "market-segments", verticalId],
    enabled:
      allowed &&
      Boolean(verticalId) &&
      (tab === "segments" || tab === "profiles" || segmentOpen || profileOpen),
    queryFn: async () => {
      const { data } = await edgeApi.listMarketSegments(verticalId);
      return data ?? [];
    },
  });

  const profilesQuery = useQuery({
    queryKey: ["edge", "business-profiles", verticalId],
    enabled: canProfiles && Boolean(verticalId) && tab === "profiles",
    queryFn: async () => {
      const { data } = await edgeApi.listBusinessProfiles(verticalId);
      return data ?? [];
    },
  });

  const modelsQuery = useQuery({
    queryKey: ["edge", "operating-models", verticalId],
    enabled: canProfiles && Boolean(verticalId) && tab === "models",
    queryFn: async () => {
      const { data } = await edgeApi.listOperatingModels(verticalId);
      return data ?? [];
    },
  });

  const capabilitiesQuery = useQuery({
    queryKey: ["edge", "capabilities", "markets"],
    enabled: canCapabilitiesRead && tab === "capabilities",
    queryFn: async () => {
      const { data } = await edgeApi.listCapabilities();
      return (data ?? []) as EdgeCapability[];
    },
  });

  const contractsQuery = useQuery({
    queryKey: ["edge", "integration-contracts"],
    enabled: canContracts && tab === "contracts",
    queryFn: async () => {
      const { data } = await edgeApi.listIntegrationContracts();
      return Array.isArray(data) ? data : [];
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const metadata = parseJsonObject(metadataText, "Metadata");
      return edgeApi.createMarketSegment({
        code: code.trim(),
        name: name.trim(),
        verticalId,
        description: description.trim() || null,
        parentSegmentId: parentSegmentId.trim() || null,
        ...(metadata ? { metadata } : {}),
      });
    },
    onSuccess: async () => {
      setCode("");
      setName("");
      setDescription("");
      setParentSegmentId("");
      setMetadataText("");
      setCreateError(null);
      setSegmentOpen(false);
      setMsg("Segment created.");
      await queryClient.invalidateQueries({
        queryKey: ["edge", "market-segments", verticalId],
      });
    },
    onError: (err) => setCreateError(errMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!editId) throw new Error("No segment selected");
      const metadata = parseJsonObject(editMetadataText, "Metadata");
      return edgeApi.updateMarketSegment(editId, {
        name: editName.trim() || undefined,
        status: editStatus.trim() || undefined,
        description: editDescription.trim() || null,
        parentSegmentId: editParentSegmentId.trim() || null,
        ...(metadata ? { metadata } : {}),
      });
    },
    onSuccess: async () => {
      setEditId(null);
      setSegmentEditOpen(false);
      setMsg("Segment updated.");
      await queryClient.invalidateQueries({
        queryKey: ["edge", "market-segments", verticalId],
      });
    },
    onError: (err) => setCreateError(errMessage(err)),
  });

  const createProfile = useMutation({
    mutationFn: async () => {
      const attributesSchema = parseJsonObject(
        profileAttributesSchema,
        "Attributes schema",
      );
      return edgeApi.createBusinessProfile({
        code: profileCode.trim(),
        name: profileName.trim(),
        verticalId,
        description: profileDescription.trim() || null,
        segmentId: profileSegmentId.trim() || null,
        ...(attributesSchema ? { attributesSchema } : {}),
      });
    },
    onSuccess: async () => {
      setProfileCode("");
      setProfileName("");
      setProfileDescription("");
      setProfileSegmentId("");
      setProfileAttributesSchema("");
      setProfileOpen(false);
      setMsg("Business profile created.");
      await queryClient.invalidateQueries({
        queryKey: ["edge", "business-profiles", verticalId],
      });
    },
    onError: (err) => setCreateError(errMessage(err)),
  });

  const updateProfile = useMutation({
    mutationFn: async () => {
      if (!profileEditId) throw new Error("No profile selected");
      const metadata = parseJsonObject(profileEditMetadata, "Metadata");
      return edgeApi.updateBusinessProfile(profileEditId, {
        name: profileEditName.trim() || undefined,
        status: profileEditStatus.trim() || undefined,
        description: profileEditDescription.trim() || null,
        ...(metadata ? { metadata } : {}),
        ...(profileEditVersion != null ? { expectedVersion: profileEditVersion } : {}),
      });
    },
    onSuccess: async () => {
      setProfileEditId(null);
      setProfileEditOpen(false);
      setMsg("Business profile updated (get-started metadata).");
      await queryClient.invalidateQueries({
        queryKey: ["edge", "business-profiles", verticalId],
      });
    },
    onError: (err) => setCreateError(errMessage(err)),
  });

  const createModel = useMutation({
    mutationFn: async () =>
      edgeApi.createOperatingModel({
        code: modelCode.trim(),
        name: modelName.trim(),
        verticalId,
        description: modelDescription.trim() || null,
        dimension: modelDimension.trim() || null,
      }),
    onSuccess: async () => {
      setModelCode("");
      setModelName("");
      setModelDescription("");
      setModelDimension("");
      setModelOpen(false);
      setMsg("Operating model created.");
      await queryClient.invalidateQueries({
        queryKey: ["edge", "operating-models", verticalId],
      });
    },
    onError: (err) => setCreateError(errMessage(err)),
  });

  const createCapability = useMutation({
    mutationFn: async () =>
      edgeApi.createCapability({
        code: capCode.trim(),
        name: capName.trim(),
        description: capDescription.trim() || null,
        category: capCategory.trim() || null,
        technicalStatus: capTechnicalStatus.trim() || null,
        commercialAvailability: capCommercialAvailability.trim() || null,
        ownerRef: capOwnerRef.trim() || null,
      }),
    onSuccess: async () => {
      setCapCode("");
      setCapName("");
      setCapDescription("");
      setCapCategory("");
      setCapTechnicalStatus("");
      setCapCommercialAvailability("");
      setCapOwnerRef("");
      setCapabilityOpen(false);
      setMsg("Capability created.");
      await queryClient.invalidateQueries({
        queryKey: ["edge", "capabilities"],
      });
    },
    onError: (err) => setCreateError(errMessage(err)),
  });

  const createContract = useMutation({
    mutationFn: async () =>
      edgeApi.createIntegrationContract({
        code: contractCode.trim(),
        name: contractName.trim(),
        version: contractVersion.trim() || "1.0.0",
        description: contractDescription.trim() || null,
        contractType: contractType.trim() || null,
        ownerRef: contractOwnerRef.trim() || null,
        schemaRef: contractSchemaRef.trim() || null,
        compatibilityPolicy: contractCompatibilityPolicy.trim() || null,
        documentationRef: contractDocumentationRef.trim() || null,
        status: contractStatus.trim() || undefined,
        effectiveFrom: contractEffectiveFrom.trim() || null,
      }),
    onSuccess: async () => {
      setContractCode("");
      setContractName("");
      setContractVersion("1.0.0");
      setContractDescription("");
      setContractType("");
      setContractOwnerRef("");
      setContractSchemaRef("");
      setContractCompatibilityPolicy("");
      setContractDocumentationRef("");
      setContractStatus("");
      setContractEffectiveFrom("");
      setContractOpen(false);
      setMsg("Integration contract created.");
      await queryClient.invalidateQueries({
        queryKey: ["edge", "integration-contracts"],
      });
    },
    onError: (err) => setCreateError(errMessage(err)),
  });

  if (!allowed) {
    return (
      <EdgeForbiddenState description="Requires platform:taxonomy:read (or profiles/contracts/capabilities manage)." />
    );
  }

  function onCreate(e: FormEvent) {
    e.preventDefault();
    setCreateError(null);
    if (!verticalId || !code.trim() || !name.trim()) {
      setCreateError("Vertical, code, and name are required.");
      return;
    }
    try {
      parseJsonObject(metadataText, "Metadata");
    } catch (err) {
      setCreateError(errMessage(err));
      return;
    }
    createMutation.mutate();
  }

  function openSegmentEdit(segment: EdgeMarketSegment) {
    setEditId(segment.id);
    setEditName(segment.name ?? "");
    setEditStatus(String(segment.status ?? ""));
    setEditDescription(segment.description ?? "");
    setEditParentSegmentId(segment.parentSegmentId ?? "");
    setEditMetadataText(
      segment.metadata && Object.keys(segment.metadata).length
        ? JSON.stringify(segment.metadata, null, 2)
        : "",
    );
    setCreateError(null);
    setMsg(null);
    setSegmentEditOpen(true);
  }

  function openProfileEdit(profile: {
    id: string;
    name: string;
    description?: string | null;
    status?: string;
    version?: number;
    metadata?: Record<string, unknown>;
  }) {
    setProfileEditId(profile.id);
    setProfileEditName(profile.name ?? "");
    setProfileEditStatus(String(profile.status ?? ""));
    setProfileEditDescription(profile.description ?? "");
    setProfileEditVersion(profile.version);
    setProfileEditMetadata(
      profile.metadata && Object.keys(profile.metadata).length
        ? JSON.stringify(profile.metadata, null, 2)
        : '{\n  "slug": "",\n  "labels": [],\n  "getStartedActivity": true\n}',
    );
    setCreateError(null);
    setMsg(null);
    setProfileEditOpen(true);
  }

  function openArchitectureEdit(profile: EdgeBusinessProfile) {
    setArchitectureProfile(profile);
    setCreateError(null);
    setMsg(null);
    setArchitectureOpen(true);
  }

  const parentOptions = (segmentsQuery.data ?? []).filter(
    (s) => s.id !== editId,
  );

  return (
    <EdgeStudioShell
      title="Markets"
      domainLabel="Verticals & Markets"
      description="Commercial market registry and market taxonomy. Markets are not verticals; segments are not market readiness."
      groups={studioGroups}
      section={tab}
      onSectionChange={(id) => setTab(id as TabId)}
      actions={
        <>
          {msg ? <p className="type-sm text-[var(--success)]">{msg}</p> : null}
        </>
      }
    >

      {tab === "markets" ? <EdgeCommercialMarketsPanel /> : null}

      {tab !== "contracts" && tab !== "markets" && tab !== "capabilities" ? (
        <label className="block max-w-md space-y-1">
          <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
            Vertical
          </span>
          <Select
            value={verticalId}
            onChange={(e) => setVerticalId(e.target.value)}
            disabled={verticalsQuery.isLoading}
          >
            <option value="">Select vertical…</option>
            {(verticalsQuery.data ?? []).map((v) => (
              <option key={v.id} value={v.id}>
                {v.displayName ?? v.name ?? v.code ?? v.id}
              </option>
            ))}
          </Select>
        </label>
      ) : null}

      {tab === "segments" ? (
        <>
          {!verticalId ? (
            <EdgeEmptyState
              title="Choose a vertical"
              description="Market segments are listed per vertical."
            />
          ) : null}
          {verticalId && segmentsQuery.isLoading ? <EdgeLoadingState /> : null}
          {verticalId && segmentsQuery.isError ? (
            <EdgeErrorState
              description={errMessage(segmentsQuery.error)}
              onRetry={() => void segmentsQuery.refetch()}
            />
          ) : null}
          {verticalId &&
          segmentsQuery.isSuccess &&
          !segmentsQuery.data.length ? (
            <EdgeEmptyState
              title="No segments"
              description="Create a market segment for this vertical."
            />
          ) : null}
          {verticalId && segmentsQuery.data?.length ? (
            <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)]">
              {segmentsQuery.data.map((segment) => (
                <li
                  key={segment.id}
                  className="space-y-2 px-[var(--space-4)] py-[var(--space-3)]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span>
                      <span className="block font-medium text-[var(--text-primary)]">
                        {segment.name}
                      </span>
                      <span className="type-xs text-[var(--text-muted)]">
                        {[segment.code, segment.status]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </span>
                    <div className="flex items-center gap-2">
                      <Badge>{segment.status ?? "—"}</Badge>
                      {canManageTaxonomy ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openSegmentEdit(segment)}
                          data-testid="segment-edit-open"
                        >
                          Edit
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}

          <EdgePermissionGate permission="platform:taxonomy:manage">
            {canManageTaxonomy && verticalId ? (
              <div className="space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-4)]">
                <h2 className="type-sm font-semibold text-[var(--text-primary)]">
                  Create segment
                </h2>
                <Button
                  size="sm"
                  onClick={() => {
                    setCreateError(null);
                    setMsg(null);
                    setSegmentOpen(true);
                  }}
                  data-testid="segment-open"
                >
                  Create segment
                </Button>
              </div>
            ) : null}
          </EdgePermissionGate>
        </>
      ) : null}

      {tab === "profiles" ? (
        <section className="space-y-4">
          {!canProfiles ? (
            <EdgeForbiddenState description="Requires platform:profiles:manage." />
          ) : !verticalId ? (
            <EdgeEmptyState title="Choose a vertical" description="Required." />
          ) : (
            <>
              {profilesQuery.isLoading ? <EdgeLoadingState /> : null}
              <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)]">
                {(profilesQuery.data ?? []).map((p) => (
                  <li
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 type-sm"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div>
                        <span className="font-medium">{p.name}</span>
                        <span className="type-xs text-[var(--text-muted)]">
                          {" "}
                          · {p.code}
                          {typeof p.metadata?.slug === "string"
                            ? ` · slug:${p.metadata.slug}`
                            : ""}
                        </span>
                      </div>
                      <ProfileArchitectureBadges profile={p} />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        data-testid={`profile-architecture-${p.code}`}
                        onClick={() => openArchitectureEdit(p)}
                      >
                        Architecture
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        data-testid={`profile-edit-${p.code}`}
                        onClick={() => openProfileEdit(p)}
                      >
                        Edit get-started
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
              {!profilesQuery.data?.length && profilesQuery.isSuccess ? (
                <EdgeEmptyState
                  title="No profiles"
                  description="Create a business profile for this vertical."
                />
              ) : null}
              <div className="grid gap-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-4 sm:grid-cols-2">
                <Button
                  size="sm"
                  onClick={() => {
                    setCreateError(null);
                    setMsg(null);
                    setProfileOpen(true);
                  }}
                  data-testid="profile-open"
                >
                  Create profile
                </Button>
              </div>
            </>
          )}
        </section>
      ) : null}

      {tab === "models" ? (
        <section className="space-y-4">
          {!canProfiles ? (
            <EdgeForbiddenState description="Requires platform:profiles:manage." />
          ) : !verticalId ? (
            <EdgeEmptyState title="Choose a vertical" description="Required." />
          ) : (
            <>
              {modelsQuery.isLoading ? <EdgeLoadingState /> : null}
              <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)]">
                {(modelsQuery.data ?? []).map((m) => (
                  <li key={m.id} className="px-4 py-3 type-sm">
                    <span className="font-medium">{m.name}</span>
                    <span className="type-xs text-[var(--text-muted)]">
                      {" "}
                      · {m.code}
                      {m.dimension ? ` · ${m.dimension}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="grid gap-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-4 sm:grid-cols-2">
                <Button
                  size="sm"
                  onClick={() => {
                    setCreateError(null);
                    setMsg(null);
                    setModelOpen(true);
                  }}
                  data-testid="model-open"
                >
                  Create operating model
                </Button>
              </div>
            </>
          )}
        </section>
      ) : null}

      {tab === "capabilities" ? (
        <section className="space-y-4">
          {!canCapabilitiesRead ? (
            <EdgeForbiddenState description="Requires platform:capabilities:read." />
          ) : (
            <>
              {capabilitiesQuery.isLoading ? <EdgeLoadingState /> : null}
              {capabilitiesQuery.isError ? (
                <EdgeErrorState
                  description={errMessage(capabilitiesQuery.error)}
                  onRetry={() => void capabilitiesQuery.refetch()}
                />
              ) : null}
              <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)]">
                {(capabilitiesQuery.data ?? []).map((c) => (
                  <li key={c.id} className="px-4 py-3 type-sm">
                    <span className="font-medium">{c.name}</span>
                    <span className="type-xs text-[var(--text-muted)]">
                      {" "}
                      · {c.code}
                      {c.category ? ` · ${c.category}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
              {!capabilitiesQuery.data?.length &&
              capabilitiesQuery.isSuccess ? (
                <EdgeEmptyState
                  title="No capabilities"
                  description="Register a technical capability for vertical mappings."
                />
              ) : null}
              {canCapabilitiesManage ? (
                <div className="grid gap-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-4 sm:grid-cols-2">
                  <Button
                    size="sm"
                    onClick={() => {
                      setCreateError(null);
                      setMsg(null);
                      setCapabilityOpen(true);
                    }}
                    data-testid="capability-open"
                  >
                    Create capability
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </section>
      ) : null}

      {tab === "contracts" ? (
        <section className="space-y-4">
          {!canContracts ? (
            <EdgeForbiddenState description="Requires platform:contracts:manage." />
          ) : (
            <>
              {contractsQuery.isLoading ? <EdgeLoadingState /> : null}
              <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)]">
                {(contractsQuery.data ?? []).map((c, i) => {
                  const row = c as Record<string, unknown>;
                  const id = String(row.id ?? i);
                  return (
                    <li key={id} className="px-4 py-3 type-sm">
                      <span className="font-medium">
                        {String(row.name ?? row.code ?? id)}
                      </span>
                      <span className="type-xs text-[var(--text-muted)]">
                        {" "}
                        · {String(row.version ?? "")} ·{" "}
                        {String(row.status ?? "")}
                      </span>
                    </li>
                  );
                })}
              </ul>
              {!contractsQuery.data?.length && contractsQuery.isSuccess ? (
                <EdgeEmptyState
                  title="No contracts"
                  description="Register an integration contract for BB compatibility."
                />
              ) : null}
              <div className="grid gap-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-4 sm:grid-cols-3">
                <Button
                  size="sm"
                  onClick={() => {
                    setCreateError(null);
                    setMsg(null);
                    setContractOpen(true);
                  }}
                  data-testid="contract-open"
                >
                  Create contract
                </Button>
              </div>
            </>
          )}
        </section>
      ) : null}

      {/* Modal forms live outside the section conditionals so success states
          survive section changes. Each keeps the permission gate of the
          original form. */}
      <EdgePermissionGate permission="platform:taxonomy:manage">
        {canManageTaxonomy && verticalId ? (
          <EdgeFormModal
            open={segmentOpen}
            onOpenChange={setSegmentOpen}
            title="Create segment"
            onSubmit={onCreate}
            submitting={createMutation.isPending}
            submitLabel="Add segment"
            error={createError}
            size="md"
            testId="segment-form"
          >
            <div className="grid gap-[var(--space-3)] sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                  Code
                </span>
                <input
                  className={fieldControlClass}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                />
              </label>
              <label className="block space-y-1">
                <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                  Name
                </span>
                <input
                  className={fieldControlClass}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </label>
              <label className="block space-y-1 sm:col-span-2">
                <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                  Description
                </span>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                />
              </label>
              <label className="block space-y-1 sm:col-span-2">
                <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                  Parent segment
                </span>
                <Select
                  value={parentSegmentId}
                  onChange={(e) => setParentSegmentId(e.target.value)}
                >
                  <option value="">None</option>
                  {(segmentsQuery.data ?? []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </Select>
              </label>
              <label className="block space-y-1 sm:col-span-2">
                <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                  Metadata (JSON object)
                </span>
                <Textarea
                  value={metadataText}
                  onChange={(e) => setMetadataText(e.target.value)}
                  rows={3}
                  placeholder="{}"
                />
              </label>
            </div>
          </EdgeFormModal>
        ) : null}
      </EdgePermissionGate>

      {canManageTaxonomy ? (
        <EdgeFormModal
          open={segmentEditOpen}
          onOpenChange={(open) => {
            setSegmentEditOpen(open);
            if (!open) setEditId(null);
          }}
          title="Edit segment"
          onSubmit={(e) => {
            e.preventDefault();
            setCreateError(null);
            try {
              parseJsonObject(editMetadataText, "Metadata");
            } catch (err) {
              setCreateError(errMessage(err));
              return;
            }
            updateMutation.mutate();
          }}
          submitting={updateMutation.isPending}
          submitLabel="Save"
          error={createError}
          size="md"
          testId="segment-edit-form"
        >
          <div className="grid gap-[var(--space-3)]">
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Name
              </span>
              <input
                className={fieldControlClass}
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </label>
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Status
              </span>
              <input
                className={fieldControlClass}
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
              />
            </label>
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Description
              </span>
              <Textarea
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                rows={3}
              />
            </label>
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Parent segment
              </span>
              <Select
                value={editParentSegmentId}
                onChange={(e) => setEditParentSegmentId(e.target.value)}
              >
                <option value="">None</option>
                {parentOptions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </Select>
            </label>
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Metadata (JSON object)
              </span>
              <Textarea
                value={editMetadataText}
                onChange={(e) => setEditMetadataText(e.target.value)}
                rows={3}
                placeholder="{}"
              />
            </label>
          </div>
        </EdgeFormModal>
      ) : null}

      {canProfiles ? (
        <ProfileArchitectureEditor
          open={architectureOpen}
          onOpenChange={(open) => {
            setArchitectureOpen(open);
            if (!open) setArchitectureProfile(null);
          }}
          profile={architectureProfile}
          verticalId={verticalId}
          onSaved={(message) => setMsg(message)}
        />
      ) : null}

      {canProfiles && verticalId ? (
        <EdgeFormModal
          open={profileEditOpen}
          onOpenChange={(open) => {
            setProfileEditOpen(open);
            if (!open) setProfileEditId(null);
          }}
          title="Edit profile (get-started)"
          onSubmit={(e) => {
            e.preventDefault();
            setCreateError(null);
            try {
              parseJsonObject(profileEditMetadata, "Metadata");
            } catch (err) {
              setCreateError(errMessage(err));
              return;
            }
            updateProfile.mutate();
          }}
          submitting={updateProfile.isPending}
          submitLabel="Save"
          error={createError}
          size="md"
          testId="profile-edit-form"
        >
          <div className="grid gap-[var(--space-3)]">
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Name
              </span>
              <input
                className={fieldControlClass}
                value={profileEditName}
                onChange={(e) => setProfileEditName(e.target.value)}
              />
            </label>
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Status
              </span>
              <input
                className={fieldControlClass}
                value={profileEditStatus}
                onChange={(e) => setProfileEditStatus(e.target.value)}
              />
            </label>
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Description
              </span>
              <Textarea
                value={profileEditDescription}
                onChange={(e) => setProfileEditDescription(e.target.value)}
                rows={3}
              />
            </label>
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Metadata (slug, labels, getStartedActivity)
              </span>
              <Textarea
                value={profileEditMetadata}
                onChange={(e) => setProfileEditMetadata(e.target.value)}
                rows={6}
                placeholder='{"slug":"pharmacy","labels":[],"getStartedActivity":true}'
              />
            </label>
          </div>
        </EdgeFormModal>
      ) : null}

      {canProfiles && verticalId ? (
        <EdgeFormModal
          open={profileOpen}
          onOpenChange={setProfileOpen}
          title="Create profile"
          onSubmit={(e) => {
            e.preventDefault();
            setCreateError(null);
            if (!profileCode.trim() || !profileName.trim()) {
              setCreateError("Code and name are required.");
              return;
            }
            try {
              parseJsonObject(profileAttributesSchema, "Attributes schema");
            } catch (err) {
              setCreateError(errMessage(err));
              return;
            }
            createProfile.mutate();
          }}
          submitting={createProfile.isPending}
          submitLabel="Create profile"
          error={createError}
          size="md"
          testId="profile-form"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Code
              </span>
              <input
                className={fieldControlClass}
                value={profileCode}
                onChange={(e) => setProfileCode(e.target.value)}
                required
              />
            </label>
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Name
              </span>
              <input
                className={fieldControlClass}
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                required
              />
            </label>
            <label className="block space-y-1 sm:col-span-2">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Description
              </span>
              <Textarea
                value={profileDescription}
                onChange={(e) => setProfileDescription(e.target.value)}
                rows={3}
              />
            </label>
            <label className="block space-y-1 sm:col-span-2">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Segment
              </span>
              <Select
                value={profileSegmentId}
                onChange={(e) => setProfileSegmentId(e.target.value)}
              >
                <option value="">None</option>
                {(segmentsQuery.data ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </Select>
            </label>
            <label className="block space-y-1 sm:col-span-2">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Attributes schema (JSON object)
              </span>
              <Textarea
                value={profileAttributesSchema}
                onChange={(e) => setProfileAttributesSchema(e.target.value)}
                rows={4}
                placeholder="{}"
              />
            </label>
          </div>
        </EdgeFormModal>
      ) : null}

      {canProfiles && verticalId ? (
        <EdgeFormModal
          open={modelOpen}
          onOpenChange={setModelOpen}
          title="Create operating model"
          onSubmit={(e) => {
            e.preventDefault();
            setCreateError(null);
            if (!modelCode.trim() || !modelName.trim()) {
              setCreateError("Code and name are required.");
              return;
            }
            createModel.mutate();
          }}
          submitting={createModel.isPending}
          submitLabel="Create operating model"
          error={createError}
          size="md"
          testId="model-form"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Code
              </span>
              <input
                className={fieldControlClass}
                value={modelCode}
                onChange={(e) => setModelCode(e.target.value)}
                required
              />
            </label>
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Name
              </span>
              <input
                className={fieldControlClass}
                value={modelName}
                onChange={(e) => setModelName(e.target.value)}
                required
              />
            </label>
            <label className="block space-y-1 sm:col-span-2">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Description
              </span>
              <Textarea
                value={modelDescription}
                onChange={(e) => setModelDescription(e.target.value)}
                rows={3}
              />
            </label>
            <label className="block space-y-1 sm:col-span-2">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Dimension
              </span>
              <input
                className={fieldControlClass}
                value={modelDimension}
                onChange={(e) => setModelDimension(e.target.value)}
                placeholder="e.g. channel, fulfillment"
              />
            </label>
          </div>
        </EdgeFormModal>
      ) : null}

      {canCapabilitiesManage ? (
        <EdgeFormModal
          open={capabilityOpen}
          onOpenChange={setCapabilityOpen}
          title="Create capability"
          onSubmit={(e) => {
            e.preventDefault();
            setCreateError(null);
            if (!capCode.trim() || !capName.trim()) {
              setCreateError("Code and name are required.");
              return;
            }
            createCapability.mutate();
          }}
          submitting={createCapability.isPending}
          submitLabel="Create capability"
          error={createError}
          size="md"
          testId="capability-form"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Code
              </span>
              <input
                className={fieldControlClass}
                value={capCode}
                onChange={(e) => setCapCode(e.target.value)}
                required
              />
            </label>
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Name
              </span>
              <input
                className={fieldControlClass}
                value={capName}
                onChange={(e) => setCapName(e.target.value)}
                required
              />
            </label>
            <label className="block space-y-1 sm:col-span-2">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Description
              </span>
              <Textarea
                value={capDescription}
                onChange={(e) => setCapDescription(e.target.value)}
                rows={3}
              />
            </label>
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Category
              </span>
              <input
                className={fieldControlClass}
                value={capCategory}
                onChange={(e) => setCapCategory(e.target.value)}
              />
            </label>
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Technical status
              </span>
              <input
                className={fieldControlClass}
                value={capTechnicalStatus}
                onChange={(e) => setCapTechnicalStatus(e.target.value)}
              />
            </label>
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Commercial availability
              </span>
              <input
                className={fieldControlClass}
                value={capCommercialAvailability}
                onChange={(e) => setCapCommercialAvailability(e.target.value)}
              />
            </label>
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Owner ref
              </span>
              <input
                className={fieldControlClass}
                value={capOwnerRef}
                onChange={(e) => setCapOwnerRef(e.target.value)}
              />
            </label>
          </div>
        </EdgeFormModal>
      ) : null}

      {canContracts ? (
        <EdgeFormModal
          open={contractOpen}
          onOpenChange={setContractOpen}
          title="Create contract"
          onSubmit={(e) => {
            e.preventDefault();
            setCreateError(null);
            if (
              !contractCode.trim() ||
              !contractName.trim() ||
              !contractVersion.trim()
            ) {
              setCreateError("Code, name, and version are required.");
              return;
            }
            createContract.mutate();
          }}
          submitting={createContract.isPending}
          submitLabel="Create contract"
          error={createError}
          size="lg"
          testId="contract-form"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Code
              </span>
              <input
                className={fieldControlClass}
                value={contractCode}
                onChange={(e) => setContractCode(e.target.value)}
                required
              />
            </label>
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Name
              </span>
              <input
                className={fieldControlClass}
                value={contractName}
                onChange={(e) => setContractName(e.target.value)}
                required
              />
            </label>
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Version
              </span>
              <input
                className={fieldControlClass}
                value={contractVersion}
                onChange={(e) => setContractVersion(e.target.value)}
                required
              />
            </label>
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Contract type
              </span>
              <input
                className={fieldControlClass}
                value={contractType}
                onChange={(e) => setContractType(e.target.value)}
              />
            </label>
            <label className="block space-y-1 sm:col-span-2">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Description
              </span>
              <Textarea
                value={contractDescription}
                onChange={(e) => setContractDescription(e.target.value)}
                rows={3}
              />
            </label>
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Owner ref
              </span>
              <input
                className={fieldControlClass}
                value={contractOwnerRef}
                onChange={(e) => setContractOwnerRef(e.target.value)}
              />
            </label>
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Schema ref
              </span>
              <input
                className={fieldControlClass}
                value={contractSchemaRef}
                onChange={(e) => setContractSchemaRef(e.target.value)}
              />
            </label>
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Compatibility policy
              </span>
              <input
                className={fieldControlClass}
                value={contractCompatibilityPolicy}
                onChange={(e) =>
                  setContractCompatibilityPolicy(e.target.value)
                }
              />
            </label>
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Documentation ref
              </span>
              <input
                className={fieldControlClass}
                value={contractDocumentationRef}
                onChange={(e) => setContractDocumentationRef(e.target.value)}
              />
            </label>
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Status
              </span>
              <input
                className={fieldControlClass}
                value={contractStatus}
                onChange={(e) => setContractStatus(e.target.value)}
              />
            </label>
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Effective from
              </span>
              <input
                className={fieldControlClass}
                type="date"
                value={contractEffectiveFrom}
                onChange={(e) => setContractEffectiveFrom(e.target.value)}
              />
            </label>
          </div>
        </EdgeFormModal>
      ) : null}
    </EdgeStudioShell>
  );
}
