import type { TenantDomain, TenantDomainsDetail } from "@/types/edge-tenant-domains";
import type { ProvisioningOverview } from "@/types/edge-provisioning-overview";
import type {
  TenantProvisioningRun,
  TenantProvisioningRunDetail,
} from "@/types/edge-tenant-provisioning";
import {
  OKAPI_EDGE_CSRF_COOKIE,
  OKAPI_EDGE_CSRF_HEADER,
} from "@/lib/edge-bff/csrf-constants";
import type {
  CreateEdgeMarketSegmentInput,
  CreateEdgeProductInput,
  CreateEdgeProductVersionInput,
  EdgeActiveWorkspace,
  EdgeAdministrator,
  EdgeAdministratorGroup,
  EdgeAdministratorInvitation,
  EdgeAuditEvent,
  EdgeBackend,
  EdgeBootstrapPayload,
  EdgeBusinessProfile,
  EdgeBusinessProfileCatalogEntry,
  EdgeCapability,
  EdgeClassificationStatus,
  EdgeClassifiedVertical,
  EdgeCommercialAddon,
  UpdateEdgeProfileArchitectureInput,
  EdgeCommercialMarket,
  EdgeCommercialMarketsPage,
  EdgeCommercialPlan,
  EdgeCommercialReadinessEvaluation,
  EdgeIcpDefinition,
  EdgeMarketSegment,
  EdgeIndustrySector,
  EdgeMembership,
  EdgeEffectivePermissions,
  EdgePermission,
  EdgeRole,
  EdgeRoleAssignment,
  EdgeRoleScope,
  EdgeOperatingModel,
  EdgePriceBook,
  EdgePricingUnit,
  EdgeProduct,
  EdgeProductBackendBinding,
  EdgeProductCapabilityMapping,
  EdgeProductCompatibility,
  EdgeProductLifecycleStatus,
  EdgeProductMarketReadinessAssessment,
  EdgeProductMarketTarget,
  EdgeProductVersion,
  EdgeReadinessEvaluation,
  EdgeSolutionPackage,
  EdgeVertical,
  EdgeVerticalClassification,
  EdgeVerticalClassificationGroup,
  EdgeWorkspaceOption,
  EdgeWorkspaceSession,
  EvaluateEdgeReadinessInput,
  PublishEdgeProductInput,
  UpdateEdgeProductInput,
} from "@/types/edge";
import type {
  CompatibilityEvaluation,
  CreateControlContractInput,
  CreateEnvironmentInput,
  CreatePlatformInput,
  CreateProductRegistryInput,
  CreateTechnicalVersionInput,
  DeploymentProfile,
  EvaluateCompatibilityInput,
  ProductControlContract,
  ProductPlatform,
  ProductRegistryRecord,
  ProductTechnicalVersion,
  RegistryHistoryEntry,
  RegistryListPage,
  RegistryListQuery,
  RegistryTransitionInput,
  RuntimeEnvironment,
  UpdateControlContractInput,
  UpdateEnvironmentInput,
  UpdatePlatformInput,
  UpdateProductRegistryInput,
  UpdateProfileInput,
} from "@/types/edge-registry";
import type {
  KeycloakCapabilitiesRecord,
  KeycloakClientRecord,
  KeycloakEvidenceRecord,
  KeycloakHealthCheckRecord,
  KeycloakHistoryRecord,
  KeycloakOidcConfigurationRecord,
  KeycloakProviderRecord,
  KeycloakRealmRecord,
  KeycloakReconciliationRunRecord,
  KeycloakServerRecord,
  KeycloakTopologyDetail,
  KeycloakTopologyRecord,
} from "@/types/edge-keycloak";
import type {
  ConfigurationBundleRecord,
  ConfigurationDeploymentRunRecord,
  ConfigurationEvidenceRecord,
  ConfigurationListPage,
  ConfigurationSchemaRecord,
  ConfigurationTemplateRecord,
  EntitlementDeploymentRecord,
  TenantConfigurationAssignmentDetail,
  TenantConfigurationAssignmentRecord,
} from "@/types/edge-configuration";
import type {
  ExperienceApplication,
  ExperienceDeploymentRun,
  ExperienceDomainBinding,
  ExperienceEvidence,
  ExperienceListPage,
  ExperienceProfile,
  TenantExperienceAssignment,
  TenantExperienceAssignmentDetail,
} from "@/types/edge-experience";
import type {
  ActivationEvidence,
  ActivationListPage,
  ActivationRecord,
  ActivationRecordDetail,
  ActivationRun,
  ReadinessEvaluationDetail,
  TenantReadinessEvaluation,
} from "@/types/edge-activation";
import type {
  LifecycleEvidence,
  LifecycleListPage,
  LifecycleRecordDetail,
  LifecycleRun,
  TenantLifecycleRecord,
} from "@/types/edge-lifecycle";
import type {
  OnboardingEvidence,
  OnboardingJourney,
  OnboardingJourneyDetail,
  OnboardingListPage,
  OnboardingRun,
  OnboardingTemplate,
} from "@/types/edge-onboarding";
import type {
  ReconciliationEvidence,
  ReconciliationFinding,
  ReconciliationListPage,
  ReconciliationPolicy,
  ReconciliationRun,
  ReconciliationRunDetail,
  ReconciliationWaiver,
} from "@/types/edge-reconciliation";
import type {
  AgentCommand,
  AgentEvidence,
  ConnectivityAgent,
  ConnectivityAgentDetail,
  ConnectivityAgentListPage,
} from "@/types/edge-connectivity-agent";
import type {
  CertificationEvidence,
  CertificationEvidenceItem,
  CertificationListPage,
  CertificationPackage,
  CertificationPackageDetail,
  CertificationRun,
} from "@/types/edge-certification";
import type {
  ActivityEventRecord,
  ExceptionRecord,
  LifecycleRequestRecord,
  MigrationRequestRecord,
  ReconciliationFindingRecord,
  ReconciliationRunRecord,
  RecoveryRequestRecord,
  Tenant360Overview,
  TenantBulkOperationRecord,
  TenantHealthSnapshotRecord,
  TenantManagementListPage,
  LegalHoldChangeRequestRecord,
  RequestLegalHoldChangeBody,
  AuthorizeTenantDeprovisionBody,
  TenantLegalHoldUpdate,
  TenantPoliciesPatch,
  TenantPortfolioMetrics,
  TenantRegistryRecord,
  TenantRiskAssessmentRecord,
  TerminationRequestRecord,
} from "@/types/edge-tenant-management";
import type {
  AckAlertBody,
  AddServiceDependencyBody,
  ApproveAutomationExecutionBody,
  ApproveChangeBody,
  ApproveStatusPublicationBody,
  AutomationDefinitionRecord,
  AutomationExecutionRecord,
  CapacityMeasurementRecord,
  ChangeRequestRecord,
  ConfirmRootCauseBody,
  CreateAutomationBody,
  ConnectMonitoringSourceBody,
  CreateChangeBody,
  CreateIncidentBody,
  CreateMaintenanceBody,
  CreateOnCallRotationBody,
  CreateOperationalExceptionBody,
  CreateOperationalRiskBody,
  CreateOperationalTaskBody,
  CreateProblemBody,
  CreateReleaseBody,
  CreateRunbookBody,
  CreateServiceRequestBody,
  CreateSloBody,
  DeclareMajorIncidentBody,
  ExecuteAutomationBody,
  IngestAlertBody,
  IngestAlertResult,
  IncidentRecord,
  LinkProblemIncidentBody,
  MaintenanceWindowRecord,
  MonitoringProbeRecord,
  MonitoringSourceRecord,
  NotificationDeliveryRecord,
  OnCallRotationRecord,
  OperationalAlertRecord,
  OperationalExceptionRecord,
  OperationalRiskRecord,
  OperationalTaskRecord,
  OperationsAnalytics,
  OperationsListFilter,
  OperationsListPage,
  OperationsOverview,
  PlatformServiceDetail,
  PlatformServiceRecord,
  ProblemRecord,
  PublishStatusBody,
  RecordCapacityBody,
  RecordHealthSnapshotBody,
  RecordMonitoringProbeBody,
  RecordNotificationDeliveryBody,
  RecordSloMeasurementBody,
  RecoveryOperationRecord,
  RegisterPlatformServiceBody,
  RejectChangeBody,
  ReleaseRecord,
  RequestAutomationExecutionBody,
  RequestRecoveryBody,
  ResolveAlertBody,
  RunbookRecord,
  ServiceCatalogListPage,
  ServiceDependencyRecord,
  ServiceRequestRecord,
  SloDefinitionRecord,
  SloMeasurementRecord,
  StatusComponentRecord,
  StatusPublicationRecord,
  SubmitChangeBody,
  TransitionIncidentBody,
  TransitionReleaseBody,
  UpdateNotificationDeliveryStatusBody,
  UpdatePlatformServiceBody,
  VerifyRecoveryBody,
} from "@/types/edge-platform-operations";
import type { RuntimeStatusReport } from "@/types/edge-runtime-status";
import type {
  AcquisitionCommunication,
  AcquisitionLead,
  AcquisitionListFilter,
  AcquisitionListPage,
  AcquisitionOverview,
  AdvanceJourneyBody,
  Application,
  AttachPaymentBody,
  AttachQuoteReferenceBody,
  CaptureLeadBody,
  CheckoutSession,
  CompleteHandoffBody,
  ConversionFunnel,
  CreateApplicationDraftBody,
  CreateCheckoutBody,
  InitiateAcquisitionPaymentBody,
  CreateFormSchemaBody,
  CreateFormVersionBody,
  CreatePlanPresentationBody,
  CreateProductPresentationBody,
  CreateProspectBody,
  CreateQuoteRequestBody,
  CreateSegmentPresentationBody,
  CustomerPortalSnapshot,
  DecideQualificationBody,
  DocumentReference,
  DocumentRequirement,
  FormPublication,
  FormSchema,
  FormVersion,
  JourneyInstance,
  PlanPresentation,
  ProductContentVersion,
  ProductPresentation,
  PromoteLeadBody,
  Prospect,
  PublicFormPayload,
  PublicProductDiscoveryItem,
  PublicProductPage,
  PublishContentBody,
  QueueCommunicationBody,
  QuoteReference,
  QuoteRequest,
  RecordAnalyticsBody,
  RecordPaymentResultBody,
  RegisterDocumentBody,
  RequestHandoffBody,
  RequestInformationBody,
  ReviewDocumentBody,
  SegmentPresentation,
  StartQualificationBody,
  SubscriptionHandoff,
  TransitionApplicationBody,
  TransitionProspectBody,
} from "@/types/edge-acquisition";
import type {
  AppendBusinessAuditBody,
  BusinessAuditEvent,
  CalculateCommissionBody,
  CommissionCalculation,
  CommissionPlan,
  CommissionPlansReadPlaceholder,
  ComputeCashRevenueBody,
  ComputeCashRevenueResponse,
  ComputeMrrMovementBody,
  ComputeMrrMovementResponse,
  CreateCommissionPlanBody,
  CreateForecastScenarioBody,
  CreateLeakageCaseBody,
  CreateRevenueForecastBody,
  MetricDefinition,
  MetricDefinitionVersion,
  MetricSnapshot,
  RecordMetricSnapshotBody,
  RegisterMetricDefinitionBody,
  RetentionOverview,
  RevenueForecast,
  RevenueForecastScenario,
  RevenueLeakageCase,
  RevenueListPage,
  RevenueOverview,
  TransitionLeakageCaseBody,
} from "@/types/edge-revenue-operations";
import type {
  CancelPlacementInput,
  CapacityInventoryQuery,
  CapacityInventoryRecord,
  CapacityReservationRecord,
  CapacityReservationsQuery,
  ConfirmPlacementInput,
  CreatePlacementPolicyInput,
  CreatePlacementRequestInput,
  EvaluatePlacementInput,
  EvaluatePlacementResult,
  PatchCapacityInventoryInput,
  PatchPlacementPolicyInput,
  PlacementCandidateEvaluation,
  PlacementDecisionRecord,
  PlacementHistoryEntry,
  PlacementHistoryQuery,
  PlacementListPage,
  PlacementListQuery,
  PlacementPolicyRecord,
  PlacementRequestRecord,
  ReEvaluatePlacementInput,
  ReleaseReservationInput,
  UpsertCapacityInventoryInput,
} from "@/types/edge-placement";
import type {
  AssignWorkflowTaskInput,
  CreateWorkflowDefinitionInput,
  CreateWorkflowInstanceInput,
  DecideWorkflowTaskInput,
  RejectWorkflowTaskInput,
  RetryWorkflowInput,
  WorkflowAttemptRecord,
  WorkflowCheckpointRecord,
  WorkflowCompensationRecord,
  WorkflowDeadLetterRecord,
  WorkflowDefinitionRecord,
  WorkflowHistoryEntry,
  WorkflowHumanTaskRecord,
  WorkflowInstanceRecord,
  WorkflowListPage,
  WorkflowListQuery,
  WorkflowReasonInput,
  WorkflowStepRecord,
  WorkflowWorkerRecord,
} from "@/types/edge-workflow";
import type {
  ControlExchangeRecord,
  CredentialBindingRecord,
  NegotiatedContractRecord,
  PatchProductControlEndpointInput,
  ProductControlCapabilityRecord,
  ProductControlEndpointRecord,
  ProductControlHealthCheckRecord,
  ProductControlHistoryEntry,
  ProductControlListPage,
  ProductControlListQuery,
  QuarantineProductControlEndpointInput,
  RegisterProductControlEndpointInput,
} from "@/types/edge-product-control";
import type {
  DatabaseResourceRecord,
  InfrastructureProviderRecord,
  InfrastructureResourceRecord,
  ResourceBackupRecord,
  ResourceHistoryRecord,
  ResourcePlanRecord,
} from "@/types/edge-infrastructure";

function toQuery(
  params: Record<string, string | number | undefined | null>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export class EdgeApiError extends Error {
  readonly status: number;
  readonly body: unknown;

  constructor(message: string, status: number, body: unknown) {
    super(message);
    this.name = "EdgeApiError";
    this.status = status;
    this.body = body;
  }
}

function readEdgeCsrf(): string | undefined {
  if (typeof document === "undefined") return undefined;
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${OKAPI_EDGE_CSRF_COOKIE}=([^;]*)`),
  );
  return match?.[1] ? decodeURIComponent(match[1]) : undefined;
}

export async function edgeRequest<T>(
  path: string,
  init?: RequestInit,
): Promise<{ data: T; pagination?: { total?: number } }> {
  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type") && init?.body) {
    headers.set("Content-Type", "application/json");
  }
  headers.set("X-Correlation-Id", crypto.randomUUID());

  const method = (init?.method ?? "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD" && method !== "OPTIONS") {
    const csrf = readEdgeCsrf();
    if (csrf) headers.set(OKAPI_EDGE_CSRF_HEADER, csrf);
  }

  const url = path.startsWith("/") ? path : `/${path}`;
  const res = await fetch(url, {
    ...init,
    headers,
    credentials: "include",
  });

  const json = (await res.json().catch(() => ({}))) as {
    data?: T;
    pagination?: { total?: number };
    error?: { message?: string; code?: string };
  };

  if (!res.ok) {
    throw new EdgeApiError(
      json.error?.message ?? res.statusText ?? "Request failed",
      res.status,
      json,
    );
  }

  // Many Edge overview/aggregate endpoints return a bare domain payload
  // (no `{ data }` envelope). Prefer `json.data` when present; otherwise use
  // the body itself so callers never receive `{ data: undefined }` as T.
  if (
    json &&
    typeof json === "object" &&
    "data" in json &&
    json.data !== undefined
  ) {
    return { data: json.data as T, pagination: json.pagination };
  }

  return { data: json as T, pagination: json.pagination };
}

async function edgeRequestText(
  path: string,
  init?: RequestInit,
): Promise<{
  data: string;
  contentType: string | null;
  exportCount: number;
  matchingCount: number;
  truncated: boolean;
}> {
  const headers = new Headers(init?.headers);
  headers.set("X-Correlation-Id", crypto.randomUUID());

  const method = (init?.method ?? "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD" && method !== "OPTIONS") {
    const csrf = readEdgeCsrf();
    if (csrf) headers.set(OKAPI_EDGE_CSRF_HEADER, csrf);
  }

  const url = path.startsWith("/") ? path : `/${path}`;
  const res = await fetch(url, {
    ...init,
    headers,
    credentials: "include",
  });

  if (!res.ok) {
    const json = (await res.json().catch(() => ({}))) as {
      error?: { message?: string };
    };
    throw new EdgeApiError(
      json.error?.message ?? res.statusText ?? "Request failed",
      res.status,
      json,
    );
  }

  const data = await res.text();
  return {
    data,
    contentType: res.headers.get("content-type"),
    exportCount: Number(res.headers.get("X-Edge-Export-Count") ?? 0),
    matchingCount: Number(res.headers.get("X-Edge-Export-Matching-Count") ?? 0),
    truncated: res.headers.get("X-Edge-Export-Truncated") === "true",
  };
}

export const edgeApi = {
  bootstrap: () => edgeRequest<EdgeBootstrapPayload>("/api/edge-bootstrap"),

  session: () =>
    edgeRequest<{
      authenticated: boolean;
      user: {
        id?: string;
        username?: string;
        email?: string;
        name?: string;
      } | null;
      csrfToken: string;
      hasWorkspaceSession?: boolean;
      activeVerticalId?: string | null;
    }>("/api/edge-auth/session"),

  logout: async () => {
    const headers = new Headers();
    const csrf = readEdgeCsrf();
    if (csrf) headers.set(OKAPI_EDGE_CSRF_HEADER, csrf);
    const res = await fetch("/api/edge-auth/logout", {
      method: "POST",
      credentials: "include",
      headers,
    });
    const json = (await res.json().catch(() => ({}))) as {
      data?: { logoutUrl?: string };
      error?: { code?: string; message?: string };
    };
    if (!res.ok) {
      throw new EdgeApiError(
        json.error?.message ?? "Logout failed",
        res.status,
        json,
      );
    }
    return json.data?.logoutUrl ?? "/edge/login";
  },

  me: () =>
    edgeRequest<EdgeAdministrator>("/api/edge-backend/administrators/me"),

  listWorkspaces: () =>
    edgeRequest<EdgeWorkspaceOption[]>("/api/edge-backend/workspaces"),

  switchWorkspace: (verticalId: string) =>
    edgeRequest<{ session?: { verticalId?: string } }>(
      "/api/edge-backend/workspaces/switch",
      {
        method: "POST",
        body: JSON.stringify({ verticalId }),
      },
    ),

  bootstrapWorkspace: (verticalId: string) =>
    edgeRequest<EdgeActiveWorkspace>("/api/edge-backend/workspaces/bootstrap", {
      method: "POST",
      body: JSON.stringify({ verticalId }),
    }),

  activeWorkspace: () =>
    edgeRequest<EdgeActiveWorkspace>("/api/edge-backend/workspaces/active"),

  renewWorkspaceSession: () =>
    edgeRequest<EdgeActiveWorkspace>("/api/edge-backend/workspaces/renew", {
      method: "POST",
      body: JSON.stringify({}),
    }),

  revokeWorkspaceSession: () =>
    edgeRequest<{ ok?: boolean }>("/api/edge-backend/workspaces/revoke", {
      method: "POST",
      body: JSON.stringify({}),
    }),

  revokeAllWorkspaceSessions: () =>
    edgeRequest<{ revoked?: number }>(
      "/api/edge-backend/workspaces/revoke-all",
      {
        method: "POST",
        body: JSON.stringify({}),
      },
    ),

  listVerticals: (query = "") =>
    edgeRequest<EdgeVertical[]>(
      `/api/edge-backend/verticals${query ? "?" + query : ""}`,
    ),

  listIndustrySectors: () =>
    edgeRequest<EdgeIndustrySector[]>(
      "/api/edge-backend/industry-classification/sectors",
    ),

  createIndustrySector: (body: {
    code: string;
    name: string;
    description?: string | null;
    iconRef?: string | null;
    imageRef?: string | null;
    translations?: EdgeIndustrySector["translations"];
    parentSectorId?: string | null;
    status?: EdgeClassificationStatus;
    externalTaxonomy?: string | null;
    externalCode?: string | null;
  }) =>
    edgeRequest<EdgeIndustrySector>(
      "/api/edge-backend/industry-classification/sectors",
      { method: "POST", body: JSON.stringify(body) },
    ),

  updateIndustrySector: (
    id: string,
    body: {
      name?: string;
      description?: string | null;
      iconRef?: string | null;
      imageRef?: string | null;
      translations?: EdgeIndustrySector["translations"];
      parentSectorId?: string | null;
      status?: EdgeClassificationStatus;
      expectedVersion?: number;
      externalTaxonomy?: string | null;
      externalCode?: string | null;
    },
  ) =>
    edgeRequest<EdgeIndustrySector>(
      `/api/edge-backend/industry-classification/sectors/${id}`,
      { method: "PATCH", body: JSON.stringify(body) },
    ),

  setIndustrySectorStatus: (
    id: string,
    status: EdgeClassificationStatus,
    expectedVersion?: number,
  ) =>
    edgeRequest<EdgeIndustrySector>(
      `/api/edge-backend/industry-classification/sectors/${id}/status`,
      { method: "PATCH", body: JSON.stringify({ status, expectedVersion }) },
    ),

  deleteIndustrySector: (id: string) =>
    edgeRequest<{ deleted: boolean }>(
      `/api/edge-backend/industry-classification/sectors/${id}`,
      { method: "DELETE" },
    ),

  listProfileCatalog: (query?: {
    status?: EdgeClassificationStatus;
    search?: string;
    sectorId?: string;
  }) =>
    edgeRequest<EdgeBusinessProfileCatalogEntry[]>(
      `/api/edge-backend/industry-classification/profiles${toQuery(query ?? {})}`,
    ),

  createCatalogProfile: (body: {
    code: string;
    name: string;
    description?: string | null;
    status?: EdgeClassificationStatus;
    sectorIds?: string[];
    iconRef?: string | null;
    imageRef?: string | null;
    translations?: EdgeBusinessProfileCatalogEntry["translations"];
  }) =>
    edgeRequest<EdgeBusinessProfileCatalogEntry>(
      "/api/edge-backend/industry-classification/profiles",
      { method: "POST", body: JSON.stringify(body) },
    ),

  updateCatalogProfile: (
    id: string,
    body: {
      name?: string;
      description?: string | null;
      status?: EdgeClassificationStatus;
      expectedVersion?: number;
      sectorIds?: string[];
      iconRef?: string | null;
      imageRef?: string | null;
      translations?: EdgeBusinessProfileCatalogEntry["translations"];
    },
  ) =>
    edgeRequest<EdgeBusinessProfileCatalogEntry>(
      `/api/edge-backend/industry-classification/profiles/${id}`,
      { method: "PATCH", body: JSON.stringify(body) },
    ),

  setBusinessProfileStatus: (
    id: string,
    status: EdgeClassificationStatus,
    expectedVersion?: number,
  ) =>
    edgeRequest<EdgeBusinessProfileCatalogEntry>(
      `/api/edge-backend/industry-classification/profiles/${id}/status`,
      { method: "PATCH", body: JSON.stringify({ status, expectedVersion }) },
    ),

  deleteCatalogProfile: (id: string) =>
    edgeRequest<{ deleted: boolean }>(
      `/api/edge-backend/industry-classification/profiles/${id}`,
      { method: "DELETE" },
    ),

  getVerticalClassification: (verticalId: string) =>
    edgeRequest<EdgeVerticalClassification>(
      `/api/edge-backend/industry-classification/verticals/${verticalId}`,
    ),

  setVerticalClassification: (
    verticalId: string,
    body: {
      sectors: Array<{ sectorId: string; isPrimary: boolean }>;
      profiles: Array<{
        profileId: string;
        profileTemplateId?: string | null;
        isPrimary: boolean;
      }>;
    },
  ) =>
    edgeRequest<EdgeVerticalClassification>(
      `/api/edge-backend/industry-classification/verticals/${verticalId}`,
      { method: "PUT", body: JSON.stringify(body) },
    ),

  listVerticalClassificationGroups: (by: "sector" | "profile") =>
    edgeRequest<EdgeVerticalClassificationGroup[]>(
      `/api/edge-backend/industry-classification/groups${toQuery({ by })}`,
    ),

  listClassifiedVerticals: (
    by: "sector" | "profile",
    groupId: string,
    page = 1,
    limit = 25,
  ) =>
    edgeRequest<{ items: EdgeClassifiedVertical[]; total: number }>(
      `/api/edge-backend/industry-classification/groups/${groupId}/verticals${toQuery({ by, page, limit })}`,
    ),

  listAllClassifiedVerticals: (query: {
    page?: number;
    limit?: number;
    verticalId?: string;
    sectorId?: string;
    profileId?: string;
    groupBy?: "sector" | "profile";
    groupId?: string;
    status?: string;
    search?: string;
    applicationSlug?: string;
    applicationFamily?: string;
    applicationFitment?: string;
    mobileAssessment?: string;
    mobilePlatform?: string;
    mobileCapability?: string;
    orientation?: string;
  }) =>
    edgeRequest<{ items: EdgeClassifiedVertical[]; total: number }>(
      `/api/edge-backend/industry-classification/verticals${toQuery(query)}`,
    ),

  listVerticalsByProfile: (profileId: string, page = 1, limit = 25) =>
    edgeRequest<{ items: EdgeClassifiedVertical[]; total: number }>(
      `/api/edge-backend/industry-classification/profiles/${profileId}/verticals${toQuery({ page, limit })}`,
    ),

  listVerticalsBySector: (sectorId: string, page = 1, limit = 25) =>
    edgeRequest<{ items: EdgeClassifiedVertical[]; total: number }>(
      `/api/edge-backend/industry-classification/sectors/${sectorId}/verticals${toQuery({ page, limit })}`,
    ),

  getVertical: (id: string) =>
    edgeRequest<EdgeVertical>(`/api/edge-backend/verticals/${id}`),

  createVertical: (body: {
    code: string;
    slug: string;
    displayName: string;
    description?: string | null;
    iconRef?: string | null;
    visualIdentityRef?: string | null;
    imageRef?: string | null;
    themeColors?: EdgeVertical["themeColors"];
    translations?: EdgeVertical["translations"];
    keycloakOrganizationId?: string | null;
  }) =>
    edgeRequest<EdgeVertical>("/api/edge-backend/verticals", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateVertical: (
    id: string,
    body: {
      displayName?: string;
      description?: string | null;
      iconRef?: string | null;
      visualIdentityRef?: string | null;
      imageRef?: string | null;
      themeColors?: EdgeVertical["themeColors"];
      translations?: EdgeVertical["translations"];
      keycloakOrganizationId?: string | null;
    },
  ) =>
    edgeRequest<EdgeVertical>(`/api/edge-backend/verticals/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  getVerticalReadiness: (id: string) =>
    edgeRequest<{ ready?: boolean; checks?: unknown[]; blockers?: string[] }>(
      `/api/edge-backend/verticals/${id}/readiness`,
    ),

  activateVertical: (id: string) =>
    edgeRequest<EdgeVertical>(`/api/edge-backend/verticals/${id}/activate`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  suspendVertical: (id: string, reason?: string) =>
    edgeRequest<EdgeVertical>(`/api/edge-backend/verticals/${id}/suspend`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),

  reinstateVertical: (id: string) =>
    edgeRequest<EdgeVertical>(`/api/edge-backend/verticals/${id}/reinstate`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  deactivateVertical: (id: string, reason?: string) =>
    edgeRequest<EdgeVertical>(`/api/edge-backend/verticals/${id}/deactivate`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),

  deprecateVertical: (id: string, reason?: string) =>
    edgeRequest<EdgeVertical>(`/api/edge-backend/verticals/${id}/deprecate`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),

  retireVertical: (id: string, reason?: string) =>
    edgeRequest<EdgeVertical>(`/api/edge-backend/verticals/${id}/retire`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),

  archiveVertical: (id: string, reason?: string) =>
    edgeRequest<EdgeVertical>(`/api/edge-backend/verticals/${id}/archive`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),

  listVerticalLifecycleEvents: (id: string, query = "page=1&limit=50") =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/verticals/${id}/lifecycle-events?${query}`,
    ),

  listVerticalHistory: (id: string, query = "page=1&limit=50") =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/verticals/${id}/history?${query}`,
    ),

  listAdministrators: (
    query:
      | string
      | {
          page?: number;
          limit?: number;
          status?: string;
          search?: string;
          scope?: EdgeRoleScope;
          verticalId?: string;
          roleCode?: string;
          createdFrom?: string;
          createdTo?: string;
          lastAccessFrom?: string;
          lastAccessTo?: string;
          activityFrom?: string;
          activityTo?: string;
          sortBy?:
            | "createdAt"
            | "displayName"
            | "email"
            | "status"
            | "lastSuccessfulAccessAt"
            | "lastActivityAt";
          sortDirection?: "ASC" | "DESC";
        } = "page=1&limit=50",
  ) => {
    const queryString =
      typeof query === "string"
        ? query
        : toQuery({
            page: query.page ?? 1,
            limit: query.limit ?? 20,
            status: query.status,
            search: query.search,
            scope: query.scope,
            verticalId: query.verticalId,
            roleCode: query.roleCode,
            createdFrom: query.createdFrom,
            createdTo: query.createdTo,
            lastAccessFrom: query.lastAccessFrom,
            lastAccessTo: query.lastAccessTo,
            activityFrom: query.activityFrom,
            activityTo: query.activityTo,
            sortBy: query.sortBy,
            sortDirection: query.sortDirection,
          });
    return edgeRequest<EdgeAdministrator[]>(
      `/api/edge-backend/administrators?${queryString}`,
    );
  },

  exportAdministratorDirectory: (query: {
    status?: string;
    search?: string;
    scope?: EdgeRoleScope;
    verticalId?: string;
    roleCode?: string;
    createdFrom?: string;
    createdTo?: string;
    lastAccessFrom?: string;
    lastAccessTo?: string;
    activityFrom?: string;
    activityTo?: string;
    sortBy?: string;
    sortDirection?: "ASC" | "DESC";
  }) =>
    edgeRequestText(
      `/api/edge-backend/administrators/export${toQuery({
        status: query.status,
        search: query.search,
        scope: query.scope,
        verticalId: query.verticalId,
        roleCode: query.roleCode,
        createdFrom: query.createdFrom,
        createdTo: query.createdTo,
        lastAccessFrom: query.lastAccessFrom,
        lastAccessTo: query.lastAccessTo,
        activityFrom: query.activityFrom,
        activityTo: query.activityTo,
        sortBy: query.sortBy,
        sortDirection: query.sortDirection,
      })}`,
    ),

  getAdministrator: (id: string) =>
    edgeRequest<EdgeAdministrator>(`/api/edge-backend/administrators/${id}`),

  inviteAdministrator: (body: {
    email: string;
    displayName: string;
    verticalIds?: string[];
    roleCodes?: string[];
    expiresAt?: string;
  }) =>
    edgeRequest<{
      administrator?: EdgeAdministrator;
      invitationId?: string;
    }>("/api/edge-backend/administrators/invite", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listAdministratorInvitations: (query?: {
    page?: number;
    limit?: number;
    status?: string;
  }) =>
    edgeRequest<EdgeAdministratorInvitation[]>(
      `/api/edge-backend/administrators/invitations?${toQuery({
        page: query?.page ?? 1,
        limit: query?.limit ?? 20,
        status: query?.status,
      })}`,
    ),

  resendAdministratorInvitation: (id: string) =>
    edgeRequest<EdgeAdministratorInvitation>(
      `/api/edge-backend/administrators/invitations/${id}/resend`,
      { method: "POST", body: JSON.stringify({}) },
    ),

  revokeAdministratorInvitation: (id: string) =>
    edgeRequest<EdgeAdministratorInvitation>(
      `/api/edge-backend/administrators/invitations/${id}/revoke`,
      { method: "POST", body: JSON.stringify({}) },
    ),

  updateAdministrator: (
    id: string,
    body: {
      displayName?: string;
      preferredLanguage?: string;
      timezone?: string;
      profilePictureRef?: string | null;
      identityType?: "HUMAN" | "EXTERNAL" | "SERVICE";
      department?: string | null;
      jobTitle?: string | null;
      phone?: string | null;
      managerAdministratorId?: string | null;
      accountExpiresAt?: string | null;
      administrativeNotes?: string | null;
    },
  ) =>
    edgeRequest<EdgeAdministrator>(`/api/edge-backend/administrators/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  suspendAdministrator: (id: string, reason?: string) =>
    edgeRequest<EdgeAdministrator>(
      `/api/edge-backend/administrators/${id}/suspend`,
      {
        method: "POST",
        body: JSON.stringify({ reason }),
      },
    ),

  reinstateAdministrator: (id: string) =>
    edgeRequest<EdgeAdministrator>(
      `/api/edge-backend/administrators/${id}/reinstate`,
      {
        method: "POST",
        body: JSON.stringify({}),
      },
    ),

  deactivateAdministrator: (id: string, reason?: string) =>
    edgeRequest<EdgeAdministrator>(
      `/api/edge-backend/administrators/${id}/deactivate`,
      {
        method: "POST",
        body: JSON.stringify({ reason }),
      },
    ),

  listAdministratorMemberships: (id: string) =>
    edgeRequest<EdgeMembership[]>(
      `/api/edge-backend/administrators/${id}/memberships`,
    ),

  inviteAdministratorToVertical: (
    verticalId: string,
    administratorId: string,
  ) =>
    edgeRequest<EdgeMembership>(
      `/api/edge-backend/verticals/${verticalId}/memberships/invite`,
      {
        method: "POST",
        body: JSON.stringify({ administratorId }),
      },
    ),

  activateAdministratorMembership: (membershipId: string) =>
    edgeRequest<EdgeMembership>(
      `/api/edge-backend/memberships/${membershipId}/activate`,
      { method: "POST", body: JSON.stringify({}) },
    ),

  suspendAdministratorMembership: (membershipId: string, reason?: string) =>
    edgeRequest<EdgeMembership>(
      `/api/edge-backend/memberships/${membershipId}/suspend`,
      { method: "POST", body: JSON.stringify({ reason }) },
    ),

  reinstateAdministratorMembership: (membershipId: string) =>
    edgeRequest<EdgeMembership>(
      `/api/edge-backend/memberships/${membershipId}/reinstate`,
      { method: "POST", body: JSON.stringify({}) },
    ),

  revokeAdministratorMembership: (membershipId: string, reason?: string) =>
    edgeRequest<EdgeMembership>(
      `/api/edge-backend/memberships/${membershipId}/revoke`,
      { method: "POST", body: JSON.stringify({ reason }) },
    ),

  listAdministratorRoleAssignments: (id: string) =>
    edgeRequest<EdgeRoleAssignment[]>(
      `/api/edge-backend/administrators/${id}/role-assignments`,
    ),

  getAdministratorEffectivePermissions: (id: string, verticalId?: string) =>
    edgeRequest<EdgeEffectivePermissions>(
      `/api/edge-backend/administrators/${id}/effective-permissions${toQuery({
        verticalId,
      })}`,
    ),

  acceptInvitation: (body: { token: string; displayName?: string }) =>
    edgeRequest<EdgeAdministrator>("/api/edge-backend/invitations/accept", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listEdgeRoles: (scope?: EdgeRoleScope) =>
    edgeRequest<EdgeRole[]>(`/api/edge-backend/roles${toQuery({ scope })}`),

  createEdgeRole: (body: {
    code: string;
    name: string;
    description?: string | null;
    scope: EdgeRoleScope;
    permissionCodes: string[];
  }) =>
    edgeRequest<EdgeRole>("/api/edge-backend/roles", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateEdgeRole: (
    id: string,
    body: {
      name?: string;
      expectedVersion: number;
      description?: string | null;
      isActive?: boolean;
      permissionCodes?: string[];
    },
  ) =>
    edgeRequest<EdgeRole>(`/api/edge-backend/roles/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  deleteEdgeRole: (id: string) =>
    edgeRequest<{ deleted: boolean; roleId: string }>(
      `/api/edge-backend/roles/${id}`,
      { method: "DELETE" },
    ),

  listEdgePermissionsCatalog: () =>
    edgeRequest<EdgePermission[]>("/api/edge-backend/permissions"),

  assignEdgeRole: (body: {
    administratorId: string;
    roleId: string;
    membershipId?: string | null;
    scopeVerticalId?: string | null;
    expiresAt?: string | null;
  }) =>
    edgeRequest<EdgeRoleAssignment>("/api/edge-backend/role-assignments", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  revokeEdgeRoleAssignment: (id: string) =>
    edgeRequest<EdgeRoleAssignment>(
      `/api/edge-backend/role-assignments/${id}`,
      {
        method: "DELETE",
      },
    ),

  listAdministratorGroups: () =>
    edgeRequest<EdgeAdministratorGroup[]>(
      "/api/edge-backend/administrator-groups",
    ),
  createAdministratorGroup: (body: {
    code: string;
    name: string;
    description?: string | null;
    roleIds: string[];
  }) =>
    edgeRequest<EdgeAdministratorGroup>("/api/edge-backend/administrator-groups", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateAdministratorGroup: (
    groupId: string,
    body: { roleIds?: string[]; isActive?: boolean },
  ) =>
    edgeRequest<EdgeAdministratorGroup>(
      `/api/edge-backend/administrator-groups/${groupId}`,
      { method: "PATCH", body: JSON.stringify(body) },
    ),
  addAdministratorGroupMember: (
    groupId: string,
    administratorId: string,
    expiresAt?: string | null,
  ) =>
    edgeRequest<unknown>(
      `/api/edge-backend/administrator-groups/${groupId}/members`,
      {
        method: "POST",
        body: JSON.stringify({ administratorId, expiresAt }),
      },
    ),
  revokeAdministratorGroupMember: (
    groupId: string,
    administratorId: string,
  ) =>
    edgeRequest<unknown>(
      `/api/edge-backend/administrator-groups/${groupId}/members/${administratorId}`,
      { method: "DELETE" },
    ),

  listSecuritySessions: (administratorId?: string) =>
    edgeRequest<EdgeWorkspaceSession[]>(
      `/api/edge-backend/security/sessions${toQuery({ administratorId })}`,
    ),

  revokeSecuritySession: (sessionId: string, reason?: string) =>
    edgeRequest<EdgeWorkspaceSession>(
      `/api/edge-backend/security/sessions/${sessionId}/revoke`,
      {
        method: "POST",
        body: JSON.stringify({ reason }),
      },
    ),

  revokeAllSecuritySessions: (body?: {
    administratorId?: string;
    reason?: string;
  }) =>
    edgeRequest<{ revoked: number }>(
      "/api/edge-backend/security/sessions/revoke-all",
      {
        method: "POST",
        body: JSON.stringify(body ?? {}),
      },
    ),

  getSecurityMfaState: () =>
    edgeRequest<unknown>("/api/edge-backend/security/mfa"),

  requestEmergencyAccess: (body: {
    justification: string;
    scope?: Record<string, unknown>;
  }) =>
    edgeRequest<unknown>("/api/edge-backend/security/emergency-access", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  approveEmergencyAccess: (id: string, ttlMinutes?: number) =>
    edgeRequest<unknown>(
      `/api/edge-backend/security/emergency-access/${id}/approve`,
      {
        method: "POST",
        body: JSON.stringify({ ttlMinutes }),
      },
    ),

  revokeEmergencyAccess: (id: string) =>
    edgeRequest<unknown>(
      `/api/edge-backend/security/emergency-access/${id}/revoke`,
      {
        method: "POST",
        body: JSON.stringify({}),
      },
    ),

  listSecurityDelegations: () =>
    edgeRequest<unknown[]>("/api/edge-backend/security/delegations"),

  /** Second-person approval of a delegation (delegation:approve). */
  approveIamDelegation: (id: string) =>
    edgeRequest<unknown>(`/api/edge-backend/iam/delegations/${id}/approve`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  /** Ends an approved privileged access before its expiry (step-up required). */
  revokeIamPrivilegedRequest: (id: string, reason?: string) =>
    edgeRequest<unknown>(`/api/edge-backend/iam/privileged-access/${id}/revoke`, {
      method: "POST",
      body: JSON.stringify(reason ? { reason } : {}),
    }),

  listIamNotifications: (limit = 100) =>
    edgeRequest<unknown[]>(`/api/edge-backend/iam/notifications${toQuery({ limit })}`),

  createIamNotification: (body: {
    eventType: string;
    recipientAdministratorId?: string | null;
    subjectType?: string | null;
    subjectId?: string | null;
    payload?: Record<string, unknown>;
  }) =>
    edgeRequest<unknown>("/api/edge-backend/iam/notifications", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  addIamAccessReviewItem: (
    campaignId: string,
    body: { administratorId: string; roleIds?: string[] },
  ) =>
    edgeRequest<unknown>(`/api/edge-backend/iam/access-reviews/${campaignId}/items`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  createSecurityDelegation: (body: {
    granteeId: string;
    scope: Record<string, unknown>;
    permittedOperations: string[];
    expiresAt: string;
    justification?: string;
  }) =>
    edgeRequest<unknown>("/api/edge-backend/security/delegations", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  revokeSecurityDelegation: (id: string) =>
    edgeRequest<unknown>(
      `/api/edge-backend/security/delegations/${id}/revoke`,
      {
        method: "POST",
        body: JSON.stringify({}),
      },
    ),

  getIamDashboard: () =>
    edgeRequest<Record<string, unknown>>("/api/edge-backend/iam/dashboard"),
  listIamPrivilegedRequests: (status?: string) =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/iam/privileged-access${toQuery({ status })}`,
    ),
  createIamPrivilegedRequest: (body: {
    permissionCode: string;
    justification: string;
  }) =>
    edgeRequest<unknown>("/api/edge-backend/iam/privileged-access", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  approveIamPrivilegedRequest: (id: string, ttlMinutes = 60) =>
    edgeRequest<unknown>(
      `/api/edge-backend/iam/privileged-access/${id}/approve`,
      { method: "POST", body: JSON.stringify({ ttlMinutes }) },
    ),
  denyIamPrivilegedRequest: (id: string, reason: string) =>
    edgeRequest<unknown>(`/api/edge-backend/iam/privileged-access/${id}/deny`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
  listIamAccessReviews: (status?: string) =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/iam/access-reviews${toQuery({ status })}`,
    ),
  createIamAccessReview: (body: {
    name: string;
    description?: string | null;
    scope?: Record<string, unknown>;
    reviewerId?: string | null;
    dueAt?: string | null;
  }) =>
    edgeRequest<unknown>("/api/edge-backend/iam/access-reviews", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  listIamAccessReviewItems: (campaignId: string) =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/iam/access-reviews/${campaignId}/items`,
    ),
  decideIamAccessReviewItem: (
    itemId: string,
    decision: "KEEP" | "REDUCE" | "REMOVE",
    justification?: string,
    retainedAssignmentIds?: string[],
  ) =>
    edgeRequest<unknown>(
      `/api/edge-backend/iam/access-reviews/items/${itemId}/decide`,
      {
        method: "POST",
        body: JSON.stringify({
          decision,
          justification,
          retainedAssignmentIds,
        }),
      },
    ),
  completeIamAccessReview: (campaignId: string) =>
    edgeRequest<unknown>(
      `/api/edge-backend/iam/access-reviews/${campaignId}/complete`,
      { method: "POST", body: JSON.stringify({}) },
    ),
  listIamServiceIdentities: (status?: string) =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/iam/service-identities${toQuery({ status })}`,
    ),
  createIamServiceIdentity: (body: {
    code: string;
    name: string;
    description?: string | null;
    ownerAdministratorId?: string | null;
    oauthScopes?: string[];
    permissionCodes?: string[];
    resourceScopes?: string[];
    expiresAt?: string | null;
  }) =>
    edgeRequest<unknown>("/api/edge-backend/iam/service-identities", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  suspendIamServiceIdentity: (id: string) =>
    edgeRequest<unknown>(
      `/api/edge-backend/iam/service-identities/${id}/suspend`,
      { method: "POST", body: JSON.stringify({}) },
    ),
  activateIamServiceIdentity: (id: string) =>
    edgeRequest<unknown>(
      `/api/edge-backend/iam/service-identities/${id}/activate`,
      { method: "POST", body: JSON.stringify({}) },
    ),
  revokeIamServiceIdentity: (id: string) =>
    edgeRequest<unknown>(
      `/api/edge-backend/iam/service-identities/${id}/revoke`,
      { method: "POST", body: JSON.stringify({}) },
    ),
  rotateIamServiceCredential: (
    id: string,
    body: { expiresAt?: string | null },
  ) =>
    edgeRequest<unknown>(
      `/api/edge-backend/iam/service-identities/${id}/credentials`,
      { method: "POST", body: JSON.stringify(body) },
    ),
  listIamPolicies: (status?: string) =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/iam/policies${toQuery({ status })}`,
    ),
  upsertIamPolicy: (body: {
    code: string;
    name: string;
    description?: string | null;
    policyData: Record<string, unknown>;
    effectiveAt?: string | null;
  }) =>
    edgeRequest<unknown>("/api/edge-backend/iam/policies", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  activateIamPolicy: (id: string) =>
    edgeRequest<unknown>(`/api/edge-backend/iam/policies/${id}/activate`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  listAuditEvents: (opts?: {
    query?: string;
    verticalId?: string;
    subjectId?: string;
    from?: string;
    to?: string;
  }) => {
    const query = opts?.query ?? "page=1&limit=50";
    const vertical = opts?.verticalId
      ? `&verticalId=${encodeURIComponent(opts.verticalId)}`
      : "";
    const subject = opts?.subjectId
      ? `&subjectId=${encodeURIComponent(opts.subjectId)}`
      : "";
    const from = opts?.from ? `&from=${encodeURIComponent(opts.from)}` : "";
    const to = opts?.to ? `&to=${encodeURIComponent(opts.to)}` : "";
    return edgeRequest<EdgeAuditEvent[]>(
      `/api/edge-backend/security/events?${query}${vertical}${subject}${from}${to}`,
    );
  },

  getWorkspaceConfiguration: (verticalId: string) =>
    edgeRequest<unknown>(
      `/api/edge-backend/verticals/${verticalId}/configuration`,
    ),

  updateWorkspaceConfigurationDraft: (
    verticalId: string,
    body: { config: Record<string, unknown>; changeReason?: string },
  ) =>
    edgeRequest<unknown>(
      `/api/edge-backend/verticals/${verticalId}/configuration/draft`,
      {
        method: "PUT",
        body: JSON.stringify(body),
      },
    ),

  validateWorkspaceConfiguration: (verticalId: string) =>
    edgeRequest<unknown>(
      `/api/edge-backend/verticals/${verticalId}/configuration/validate`,
      {
        method: "POST",
        body: JSON.stringify({}),
      },
    ),

  activateWorkspaceConfiguration: (verticalId: string) =>
    edgeRequest<unknown>(
      `/api/edge-backend/verticals/${verticalId}/configuration/activate`,
      {
        method: "POST",
        body: JSON.stringify({}),
      },
    ),

  listWorkspaceConfigurationHistory: (verticalId: string) =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/verticals/${verticalId}/configuration/history`,
    ),

  listVerticalMemberships: (verticalId: string) =>
    edgeRequest<EdgeMembership[]>(
      `/api/edge-backend/verticals/${verticalId}/memberships`,
    ),

  inviteVerticalMembership: (
    verticalId: string,
    body: { administratorId: string },
  ) =>
    edgeRequest<EdgeMembership>(
      `/api/edge-backend/verticals/${verticalId}/memberships/invite`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  activateMembership: (membershipId: string) =>
    edgeRequest<EdgeMembership>(
      `/api/edge-backend/memberships/${membershipId}/activate`,
      {
        method: "POST",
        body: JSON.stringify({}),
      },
    ),

  suspendMembership: (membershipId: string, reason?: string) =>
    edgeRequest<EdgeMembership>(
      `/api/edge-backend/memberships/${membershipId}/suspend`,
      {
        method: "POST",
        body: JSON.stringify({ reason }),
      },
    ),

  reinstateMembership: (membershipId: string) =>
    edgeRequest<EdgeMembership>(
      `/api/edge-backend/memberships/${membershipId}/reinstate`,
      {
        method: "POST",
        body: JSON.stringify({}),
      },
    ),

  revokeMembership: (membershipId: string, reason?: string) =>
    edgeRequest<EdgeMembership>(
      `/api/edge-backend/memberships/${membershipId}/revoke`,
      {
        method: "POST",
        body: JSON.stringify({ reason }),
      },
    ),

  listProducts: (opts?: {
    verticalId?: string;
    status?: EdgeProductLifecycleStatus | string;
    page?: number;
    limit?: number;
  }) =>
    edgeRequest<EdgeProduct[]>(
      `/api/edge-backend/products${toQuery({
        page: opts?.page ?? 1,
        limit: opts?.limit ?? 50,
        verticalId: opts?.verticalId,
        status: opts?.status,
      })}`,
    ),

  getProduct: (id: string) =>
    edgeRequest<EdgeProduct>(`/api/edge-backend/products/${id}`),

  createProduct: (body: CreateEdgeProductInput) =>
    edgeRequest<EdgeProduct>("/api/edge-backend/products", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateProduct: (id: string, body: UpdateEdgeProductInput) =>
    edgeRequest<EdgeProduct>(`/api/edge-backend/products/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  transitionProductLifecycle: (
    id: string,
    toStatus: EdgeProductLifecycleStatus | string,
  ) =>
    edgeRequest<EdgeProduct>(`/api/edge-backend/products/${id}/lifecycle`, {
      method: "POST",
      body: JSON.stringify({ toStatus }),
    }),

  publishProduct: (id: string, body: PublishEdgeProductInput) =>
    edgeRequest<unknown>(`/api/edge-backend/products/${id}/publish`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listProductVersions: (productId: string) =>
    edgeRequest<EdgeProductVersion[]>(
      `/api/edge-backend/products/${productId}/versions`,
    ),

  createProductVersion: (
    productId: string,
    body: CreateEdgeProductVersionInput,
  ) =>
    edgeRequest<EdgeProductVersion>(
      `/api/edge-backend/products/${productId}/versions`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  getProductVersion: (productId: string, versionId: string) =>
    edgeRequest<EdgeProductVersion>(
      `/api/edge-backend/products/${productId}/versions/${versionId}`,
    ),

  updateProductVersion: (
    productId: string,
    versionId: string,
    body: Record<string, unknown>,
  ) =>
    edgeRequest<EdgeProductVersion>(
      `/api/edge-backend/products/${productId}/versions/${versionId}`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      },
    ),

  transitionProductVersion: (
    productId: string,
    versionId: string,
    toStatus: string,
  ) =>
    edgeRequest<EdgeProductVersion>(
      `/api/edge-backend/products/${productId}/versions/${versionId}/transition`,
      {
        method: "POST",
        body: JSON.stringify({ toStatus }),
      },
    ),

  publishProductVersion: (productId: string, versionId: string) =>
    edgeRequest<unknown>(
      `/api/edge-backend/products/${productId}/versions/${versionId}/publish`,
      {
        method: "POST",
        body: JSON.stringify({}),
      },
    ),

  listCompatibilities: (productId: string) =>
    edgeRequest<EdgeProductCompatibility[]>(
      `/api/edge-backend/products/${productId}/compatibilities`,
    ),

  upsertCompatibility: (
    productId: string,
    body: {
      productVersionId?: string | null;
      targetType: string;
      targetId: string;
      status: string;
      justification?: string | null;
      restrictions?: Record<string, unknown>;
      evidence?: Record<string, unknown>;
    },
  ) =>
    edgeRequest<EdgeProductCompatibility>(
      `/api/edge-backend/products/${productId}/compatibilities`,
      {
        method: "PUT",
        body: JSON.stringify(body),
      },
    ),

  listProductCapabilityMappings: (productId: string) =>
    edgeRequest<EdgeProductCapabilityMapping[]>(
      `/api/edge-backend/products/${productId}/capabilities`,
    ),

  upsertProductCapabilityMapping: (
    productId: string,
    body: {
      productVersionId?: string | null;
      capabilityId: string;
      classification: string;
      technicalStatus?: string | null;
      commercialAvailability?: string | null;
      restrictions?: Record<string, unknown>;
    },
  ) =>
    edgeRequest<EdgeProductCapabilityMapping>(
      `/api/edge-backend/products/${productId}/capabilities`,
      {
        method: "PUT",
        body: JSON.stringify(body),
      },
    ),

  listProductBackendBindings: (productId: string) =>
    edgeRequest<EdgeProductBackendBinding[]>(
      `/api/edge-backend/products/${productId}/bindings`,
    ),

  createProductBackendBinding: (
    productId: string,
    body: {
      productVersionId?: string | null;
      backendId: string;
      bindingType: string;
      deploymentMode?: string | null;
      compatibilityStatus?: string | null;
      effectiveFrom?: string | null;
      metadata?: Record<string, unknown>;
    },
  ) =>
    edgeRequest<EdgeProductBackendBinding>(
      `/api/edge-backend/products/${productId}/bindings`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  listMarketSegments: (verticalId: string) =>
    edgeRequest<EdgeMarketSegment[]>(
      `/api/edge-backend/market-segments${toQuery({ verticalId })}`,
    ),

  createMarketSegment: (body: CreateEdgeMarketSegmentInput) =>
    edgeRequest<EdgeMarketSegment>("/api/edge-backend/market-segments", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  getMarketSegment: (id: string) =>
    edgeRequest<EdgeMarketSegment>(`/api/edge-backend/market-segments/${id}`),

  updateMarketSegment: (id: string, body: Record<string, unknown>) =>
    edgeRequest<EdgeMarketSegment>(`/api/edge-backend/market-segments/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  listBusinessProfiles: (verticalId?: string) =>
    edgeRequest<EdgeBusinessProfile[]>(
      `/api/edge-backend/business-profiles${toQuery({ verticalId })}`,
    ),

  getBusinessProfile: (id: string) =>
    edgeRequest<EdgeBusinessProfile>(
      `/api/edge-backend/business-profiles/${id}`,
    ),

  createBusinessProfile: (body: Record<string, unknown>) =>
    edgeRequest<EdgeBusinessProfile>("/api/edge-backend/business-profiles", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateBusinessProfile: (id: string, body: Record<string, unknown>) =>
    edgeRequest<EdgeBusinessProfile>(
      `/api/edge-backend/business-profiles/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      },
    ),

  updateBusinessProfileArchitecture: (
    id: string,
    body: UpdateEdgeProfileArchitectureInput,
  ) =>
    edgeRequest<EdgeBusinessProfile>(
      `/api/edge-backend/business-profiles/${id}/architecture`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      },
    ),

  listOperatingModels: (verticalId?: string) =>
    edgeRequest<EdgeOperatingModel[]>(
      `/api/edge-backend/operating-models${toQuery({ verticalId })}`,
    ),

  getOperatingModel: (id: string) =>
    edgeRequest<EdgeOperatingModel>(`/api/edge-backend/operating-models/${id}`),

  createOperatingModel: (body: Record<string, unknown>) =>
    edgeRequest<EdgeOperatingModel>("/api/edge-backend/operating-models", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listCapabilities: () =>
    edgeRequest<EdgeCapability[]>("/api/edge-backend/capabilities"),

  getCapability: (id: string) =>
    edgeRequest<EdgeCapability>(`/api/edge-backend/capabilities/${id}`),

  createCapability: (body: Record<string, unknown>) =>
    edgeRequest<EdgeCapability>("/api/edge-backend/capabilities", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  addCapabilityDependency: (
    id: string,
    body: { dependsOnCapabilityId: string; dependencyType?: string },
  ) =>
    edgeRequest<unknown>(`/api/edge-backend/capabilities/${id}/dependencies`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listIntegrationContracts: () =>
    edgeRequest<unknown[]>("/api/edge-backend/integration-contracts"),

  getIntegrationContract: (id: string) =>
    edgeRequest<unknown>(`/api/edge-backend/integration-contracts/${id}`),

  createIntegrationContract: (body: Record<string, unknown>) =>
    edgeRequest<unknown>("/api/edge-backend/integration-contracts", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listBackends: () => edgeRequest<EdgeBackend[]>("/api/edge-backend/backends"),

  getBackend: (id: string) =>
    edgeRequest<EdgeBackend>(`/api/edge-backend/backends/${id}`),

  createBackend: (body: {
    code: string;
    name: string;
    description?: string | null;
    backendType?: string | null;
    lifecycleStatus?: string;
    deploymentModes?: readonly unknown[];
    supportedProtocols?: readonly unknown[];
    supportedApiVersions?: readonly unknown[];
    supportedEventVersions?: readonly unknown[];
    securityProfile?: Record<string, unknown>;
    metadata?: Record<string, unknown>;
  }) =>
    edgeRequest<EdgeBackend>("/api/edge-backend/backends", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  evaluateReadiness: (productId: string, body: EvaluateEdgeReadinessInput) =>
    edgeRequest<EdgeReadinessEvaluation>(
      `/api/edge-backend/products/${productId}/readiness`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  listReadinessEvaluations: (opts?: {
    productId?: string;
    page?: number;
    limit?: number;
  }) =>
    edgeRequest<EdgeReadinessEvaluation[]>(
      `/api/edge-backend/readiness-evaluations${toQuery({
        page: opts?.page ?? 1,
        limit: opts?.limit ?? 50,
        productId: opts?.productId,
      })}`,
    ),

  listCommercialMarkets: (opts?: {
    verticalId?: string;
    page?: number;
    limit?: number;
  }) =>
    edgeRequest<EdgeCommercialMarketsPage>(
      `/api/edge-backend/commercial/markets${toQuery({
        page: opts?.page ?? 1,
        limit: opts?.limit ?? 50,
        verticalId: opts?.verticalId,
      })}`,
    ),

  createCommercialMarket: (body: {
    code: string;
    name: string;
    verticalId: string;
    description?: string | null;
    geographicScope?: string | null;
  }) =>
    edgeRequest("/api/edge-backend/commercial/markets", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  getCommercialMarket: (id: string) =>
    edgeRequest<EdgeCommercialMarket>(
      `/api/edge-backend/commercial/markets/${id}`,
    ),

  transitionCommercialMarketStatus: (id: string, toStatus: string) =>
    edgeRequest<EdgeCommercialMarket>(
      `/api/edge-backend/commercial/markets/${id}/transition`,
      {
        method: "POST",
        body: JSON.stringify({ toStatus }),
      },
    ),

  listCommercialIcps: (productId?: string) =>
    edgeRequest<EdgeIcpDefinition[]>(
      `/api/edge-backend/commercial/icps${toQuery({ productId })}`,
    ),

  createCommercialIcp: (body: {
    code: string;
    name: string;
    verticalId: string;
    productId: string;
    description?: string | null;
    attributes?: Record<string, unknown>;
    scoring?: Record<string, unknown>;
    segmentIds?: string[];
  }) =>
    edgeRequest<EdgeIcpDefinition>("/api/edge-backend/commercial/icps", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listSolutionPackages: (productId?: string) =>
    edgeRequest<EdgeSolutionPackage[]>(
      `/api/edge-backend/commercial/packages${toQuery({ productId })}`,
    ),

  createSolutionPackage: (body: {
    code: string;
    name: string;
    productId: string;
    description?: string | null;
    packageType?: string | null;
  }) =>
    edgeRequest<EdgeSolutionPackage>("/api/edge-backend/commercial/packages", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateSolutionPackage: (
    id: string,
    body: {
      name?: string;
      description?: string | null;
      packageType?: string | null;
      metadata?: Record<string, unknown>;
      replaceMetadata?: boolean;
    },
  ) =>
    edgeRequest<EdgeSolutionPackage>(
      `/api/edge-backend/commercial/packages/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      },
    ),

  listCommercialPlans: (productId?: string) =>
    edgeRequest<EdgeCommercialPlan[]>(
      `/api/edge-backend/commercial/plans${toQuery({ productId })}`,
    ),

  getCommercialPlan: (planId: string) =>
    edgeRequest<EdgeCommercialPlan & { capabilities?: unknown[] }>(
      `/api/edge-backend/commercial/plans/${planId}`,
    ),

  listPriceBookEntries: (priceBookId: string) =>
    edgeRequest(
      `/api/edge-backend/commercial/price-books/${priceBookId}/entries`,
    ),

  createCommercialPlan: (body: {
    code: string;
    name: string;
    productId: string;
    planTier: string;
    description?: string | null;
    solutionPackageId?: string | null;
  }) =>
    edgeRequest<EdgeCommercialPlan>("/api/edge-backend/commercial/plans", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  evaluateCommercialPlanReadiness: (
    planId: string,
    body?: { priceBookId?: string | null },
  ) =>
    edgeRequest<EdgeCommercialReadinessEvaluation>(
      `/api/edge-backend/commercial/plans/${planId}/readiness`,
      {
        method: "POST",
        body: JSON.stringify(body ?? {}),
      },
    ),

  publishCommercialPlan: (
    planId: string,
    body?: { priceBookId?: string | null; approvalRefs?: unknown[] },
  ) =>
    edgeRequest(`/api/edge-backend/commercial/plans/${planId}/publish`, {
      method: "POST",
      body: JSON.stringify(body ?? {}),
    }),

  listCommercialAddons: (productId?: string) =>
    edgeRequest<EdgeCommercialAddon[]>(
      `/api/edge-backend/commercial/addons${toQuery({ productId })}`,
    ),

  createCommercialAddon: (body: {
    code: string;
    name: string;
    productId: string;
    description?: string | null;
    addonType?: string;
  }) =>
    edgeRequest<EdgeCommercialAddon>("/api/edge-backend/commercial/addons", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listPriceBooks: (productId?: string) =>
    edgeRequest<EdgePriceBook[]>(
      `/api/edge-backend/commercial/price-books${toQuery({ productId })}`,
    ),

  createPriceBook: (body: {
    code: string;
    name: string;
    productId: string;
    currency: string;
    geographicScope?: string | null;
  }) =>
    edgeRequest<EdgePriceBook>("/api/edge-backend/commercial/price-books", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  addPriceBookEntry: (
    priceBookId: string,
    body: {
      commercialItemType: string;
      commercialItemId: string;
      amount: string;
      currency?: string;
      billingFrequency?: string | null;
      /**
       * Défaut backend NEEDS_RESEARCH — le price book reste non publiable
       * (gate G11#3) tant que les prix ne sont pas recherchés.
       */
      priceSource?: "MEASURED" | "ESTIMATED" | "NEEDS_RESEARCH";
    },
  ) =>
    edgeRequest(
      `/api/edge-backend/commercial/price-books/${priceBookId}/entries`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  listPricingUnits: () =>
    edgeRequest<EdgePricingUnit[]>(
      "/api/edge-backend/commercial/pricing-units",
    ),

  createPricingUnit: (body: {
    code: string;
    name: string;
    description?: string | null;
    unitCategory?: string | null;
  }) =>
    edgeRequest("/api/edge-backend/commercial/pricing-units", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  previewCommercialPrice: (body: {
    baseAmount: string;
    currency: string;
    quantity?: number;
    modelType: string;
    tiers?: { upTo: number | null; unitAmount: string }[];
  }) =>
    edgeRequest("/api/edge-backend/commercial/pricing/preview", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  runCommercialOfferWizard: (body: {
    productCode: "SYNTIX_PHARMA" | "OKAPI_RESTAURANT";
    activityCodes?: string[];
    profileCode?: string | null;
    operatingModelCodes?: string[];
    sites?: number | null;
    users?: number | null;
    needs?: string[];
    mode?: "MANUAL" | "RULE_BASED" | "GUIDED";
    correctedProfileCode?: string | null;
  }) =>
    edgeRequest<{ data: Record<string, unknown> }>(
      "/api/edge-backend/commercial/offers/wizard",
      { method: "POST", body: JSON.stringify(body) },
    ),

  listGeographicPricingRules: (country?: string) =>
    edgeRequest<{ data: Record<string, unknown> }>(
      `/api/edge-backend/commercial/pricing/geographic-rules${toQuery({ country })}`,
    ),

  evaluateDiscountApproval: (body: {
    discountPercent?: number | null;
    actorTier: "AE" | "MANAGER" | "DIRECTOR" | "CFO";
  }) =>
    edgeRequest<{ data: Record<string, unknown> }>(
      "/api/edge-backend/commercial/discounts/evaluate-approval",
      { method: "POST", body: JSON.stringify(body) },
    ),

  getSalesEngineBeachhead: () =>
    edgeRequest<{ data: Record<string, unknown> }>(
      "/api/edge-backend/sales/engine/beachhead",
    ),

  scoreSalesLead: (body: {
    fitScore?: number | null;
    intentScore?: number | null;
    engagementScore?: number | null;
    readinessScore?: number | null;
  }) =>
    edgeRequest<{ data: Record<string, unknown> }>(
      "/api/edge-backend/sales/engine/lead-score",
      { method: "POST", body: JSON.stringify(body) },
    ),

  evaluateSalesBant: (body: {
    budget?: boolean | null;
    authority?: boolean | null;
    need?: boolean | null;
    timeline?: boolean | null;
  }) =>
    edgeRequest<{ data: Record<string, unknown> }>(
      "/api/edge-backend/sales/engine/bant",
      { method: "POST", body: JSON.stringify(body) },
    ),

  configureCommercialOffer: (body: {
    mode?: string;
    productId: string;
    planId: string;
    packageId?: string | null;
    addonIds?: string[];
    geographicScope?: string | null;
    deploymentMode?: string | null;
    allowedGeographicScopes?: string[] | null;
    validatedDeploymentModes?: string[] | null;
  }) =>
    edgeRequest("/api/edge-backend/commercial/offers/configure", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  getCommercialCatalog: (opts?: {
    view?: string;
    productId?: string;
    verticalId?: string;
  }) =>
    edgeRequest(
      `/api/edge-backend/commercial/catalog${toQuery({
        view: opts?.view ?? "GLOBAL",
        productId: opts?.productId,
        verticalId: opts?.verticalId,
      })}`,
    ),

  listPublicationSnapshots: (opts?: {
    offerType?: string;
    offerId?: string;
    productId?: string;
  }) =>
    edgeRequest(
      `/api/edge-backend/commercial/publication-snapshots${toQuery({
        offerType: opts?.offerType,
        offerId: opts?.offerId,
        productId: opts?.productId,
      })}`,
    ),

  listResearchProjects: (marketId?: string) =>
    edgeRequest(
      `/api/edge-backend/commercial/research-projects${toQuery({ marketId })}`,
    ),

  createCommercialResearchProject: (body: {
    marketId: string;
    code: string;
    title: string;
    researchQuestion?: string | null;
    hypothesis?: string | null;
    methodology?: string | null;
    ownerRef?: string | null;
    geographicScope?: string | null;
  }) =>
    edgeRequest("/api/edge-backend/commercial/research-projects", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  upsertCommercialSegmentIntelligence: (body: {
    segmentId: string;
    commercialDescription?: string | null;
    lifecycleStatus?: string;
    attractivenessScore?: string | null;
    strategicFitScore?: string | null;
    productReadinessScore?: string | null;
    notes?: string | null;
  }) =>
    edgeRequest("/api/edge-backend/commercial/segment-intelligence", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listSegmentIntelligence: (segmentId?: string) =>
    edgeRequest(
      `/api/edge-backend/commercial/segment-intelligence${toQuery({
        segmentId,
      })}`,
    ),

  listEnterpriseTemplates: (productId?: string) =>
    edgeRequest(
      `/api/edge-backend/commercial/enterprise-templates${toQuery({
        productId,
      })}`,
    ),

  createEnterpriseTemplate: (body: {
    code: string;
    name: string;
    productId: string;
    description?: string | null;
    solutionPackageId?: string | null;
    basePlanId?: string | null;
    deploymentProfile?: Record<string, unknown>;
    supportProfile?: Record<string, unknown>;
    slaProfile?: Record<string, unknown>;
    negotiableTerms?: unknown[];
    nonNegotiableTerms?: unknown[];
    approvalLevelRequired?: string | null;
  }) =>
    edgeRequest("/api/edge-backend/commercial/enterprise-templates", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listPersonas: (productId?: string) =>
    edgeRequest(
      `/api/edge-backend/commercial/personas${toQuery({ productId })}`,
    ),

  createCommercialPersona: (body: {
    code: string;
    name: string;
    roleLabel: string;
    verticalId?: string | null;
    productId?: string | null;
    attributes?: Record<string, unknown>;
    influenceLevel?: string | null;
    decisionAuthority?: string | null;
  }) =>
    edgeRequest("/api/edge-backend/commercial/personas", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listValuePropositions: (productId?: string) =>
    edgeRequest(
      `/api/edge-backend/commercial/value-propositions${toQuery({
        productId,
      })}`,
    ),

  createValueProposition: (body: {
    code: string;
    name: string;
    productId: string;
    verticalId: string;
    segmentId?: string | null;
    icpId?: string | null;
    targetAudience?: string | null;
    customerProblem?: string | null;
    proposedSolution?: string | null;
    expectedOutcome?: string | null;
    differentiation?: string | null;
    positioningStatement?: string | null;
    evidence?: unknown[];
    limitations?: string | null;
  }) =>
    edgeRequest("/api/edge-backend/commercial/value-propositions", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listEligibilityPolicies: (productId?: string) =>
    edgeRequest(
      `/api/edge-backend/commercial/eligibility-policies${toQuery({
        productId,
      })}`,
    ),

  createEligibilityPolicy: (body: {
    code: string;
    name: string;
    productId?: string | null;
    offerType?: string;
    offerId?: string | null;
    rules?: Record<string, unknown>;
  }) =>
    edgeRequest("/api/edge-backend/commercial/eligibility-policies", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listCommercialDiscountPolicies: (productId?: string) =>
    edgeRequest(
      `/api/edge-backend/commercial/discount-policies${toQuery({ productId })}`,
    ),

  createCommercialDiscountPolicy: (body: {
    code: string;
    name: string;
    productId?: string | null;
    discountType: string;
    maxPercentage?: string | null;
    maxAmount?: string | null;
    approvalMatrix?: unknown[];
  }) =>
    edgeRequest("/api/edge-backend/commercial/discount-policies", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listCommercialPricingModels: (productId?: string) =>
    edgeRequest(
      `/api/edge-backend/commercial/pricing-models${toQuery({ productId })}`,
    ),

  createCommercialPricingModel: (body: {
    code: string;
    name: string;
    modelType: string;
    productId: string;
    pricingUnitId?: string | null;
    components?: Record<string, unknown>;
    currency?: string | null;
  }) =>
    edgeRequest("/api/edge-backend/commercial/pricing-models", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listCommercialUsageMetrics: () =>
    edgeRequest("/api/edge-backend/commercial/usage-metrics"),

  createCommercialUsageMetric: (body: {
    code: string;
    name: string;
    description?: string | null;
    pricingUnitId?: string | null;
    sourceEvent?: string | null;
    aggregationWindow?: string | null;
    aggregationMethod?: string | null;
    deduplicationRequired?: boolean;
  }) =>
    edgeRequest("/api/edge-backend/commercial/usage-metrics", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listBuyingCommittees: (productId?: string) =>
    edgeRequest(
      `/api/edge-backend/commercial/buying-committees${toQuery({ productId })}`,
    ),

  createBuyingCommittee: (body: {
    code: string;
    name: string;
    productId?: string | null;
    verticalId?: string | null;
    segmentId?: string | null;
    roles?: unknown[];
  }) =>
    edgeRequest("/api/edge-backend/commercial/buying-committees", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listDecisionJourneys: (productId?: string) =>
    edgeRequest(
      `/api/edge-backend/commercial/decision-journeys${toQuery({ productId })}`,
    ),

  createDecisionJourney: (body: {
    code: string;
    name: string;
    productId?: string | null;
    verticalId?: string | null;
    stages?: unknown[];
  }) =>
    edgeRequest("/api/edge-backend/commercial/decision-journeys", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateCommercialAddon: (
    id: string,
    body: {
      name?: string;
      description?: string | null;
      addonType?: string;
      metadata?: Record<string, unknown>;
      replaceMetadata?: boolean;
    },
  ) =>
    edgeRequest<EdgeCommercialAddon>(
      `/api/edge-backend/commercial/addons/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      },
    ),

  publishSolutionPackage: (packageId: string) =>
    edgeRequest(`/api/edge-backend/commercial/packages/${packageId}/publish`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  publishPriceBook: (priceBookId: string) =>
    edgeRequest(
      `/api/edge-backend/commercial/price-books/${priceBookId}/publish`,
      {
        method: "POST",
        body: JSON.stringify({}),
      },
    ),

  publishCommercialAddon: (addonId: string) =>
    edgeRequest(`/api/edge-backend/commercial/addons/${addonId}/publish`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  getSolutionPackage: (id: string) =>
    edgeRequest<EdgeSolutionPackage>(
      `/api/edge-backend/commercial/packages/${id}`,
    ),

  getCommercialAddon: (id: string) =>
    edgeRequest<EdgeCommercialAddon & { capabilities?: unknown[] }>(
      `/api/edge-backend/commercial/addons/${id}`,
    ),

  addSolutionPackageCapability: (
    packageId: string,
    body: {
      capabilityId: string;
      inclusionType?: string;
      numericLimit?: number;
      restrictions?: Record<string, unknown>;
    },
  ) =>
    edgeRequest(
      `/api/edge-backend/commercial/packages/${packageId}/capabilities`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  addCommercialPlanCapability: (
    planId: string,
    body: {
      capabilityId: string;
      inclusionType?: string;
      numericLimit?: number;
      restrictions?: Record<string, unknown>;
    },
  ) =>
    edgeRequest(`/api/edge-backend/commercial/plans/${planId}/capabilities`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  linkCommercialAddonPlan: (
    addonId: string,
    body: { planId: string; compatibility?: string },
  ) =>
    edgeRequest(`/api/edge-backend/commercial/addons/${addonId}/plans`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  addCommercialAddonCapability: (
    addonId: string,
    body: {
      capabilityId: string;
      inclusionType?: string;
      numericLimit?: number;
      restrictions?: Record<string, unknown>;
    },
  ) =>
    edgeRequest(`/api/edge-backend/commercial/addons/${addonId}/capabilities`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listCommercialMarketAssessments: (marketId: string) =>
    edgeRequest(`/api/edge-backend/commercial/markets/${marketId}/assessments`),

  createCommercialMarketAssessment: (
    marketId: string,
    body: {
      dimension: string;
      valueText?: string | null;
      valueNumeric?: string | null;
      unknown?: boolean;
      sourceRef?: string | null;
      confidence?: string | null;
    },
  ) =>
    edgeRequest(
      `/api/edge-backend/commercial/markets/${marketId}/assessments`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  listProductMarketTargets: (opts?: {
    productId?: string;
    marketId?: string;
    limit?: number;
  }) =>
    edgeRequest<EdgeProductMarketTarget[]>(
      `/api/edge-backend/product-market/targets${toQuery({
        productId: opts?.productId,
        marketId: opts?.marketId,
        limit: opts?.limit ?? 50,
      })}`,
    ),

  upsertProductMarketTarget: (body: {
    productId: string;
    marketId: string;
    status?: string;
    notes?: string | null;
  }) =>
    edgeRequest<EdgeProductMarketTarget>(
      `/api/edge-backend/product-market/targets`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  listProductMarketReadiness: (opts?: {
    productId?: string;
    marketId?: string;
    limit?: number;
  }) =>
    edgeRequest<EdgeProductMarketReadinessAssessment[]>(
      `/api/edge-backend/product-market/readiness${toQuery({
        productId: opts?.productId,
        marketId: opts?.marketId,
        limit: opts?.limit ?? 50,
      })}`,
    ),

  evaluateProductMarketReadiness: (body: {
    productId: string;
    marketId: string;
  }) =>
    edgeRequest<EdgeProductMarketReadinessAssessment>(
      `/api/edge-backend/product-market/readiness/evaluate`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  transitionProductMarketReadiness: (
    id: string,
    body: {
      toStatus: string;
      decisionRationale?: string | null;
      expectedRowVersion: number;
    },
  ) =>
    edgeRequest<EdgeProductMarketReadinessAssessment>(
      `/api/edge-backend/product-market/readiness/${id}/transition`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  addCommercialResearchSource: (
    projectId: string,
    body: {
      sourceType: string;
      title: string;
      uri?: string | null;
      reliability?: string | null;
      confidence?: string | null;
      notes?: string | null;
    },
  ) =>
    edgeRequest(
      `/api/edge-backend/commercial/research-projects/${projectId}/sources`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  completeCommercialResearchProject: (
    projectId: string,
    body?: {
      findings?: string | null;
      conclusions?: string | null;
      limitations?: string | null;
      confidenceLevel?: string | null;
    },
  ) =>
    edgeRequest(
      `/api/edge-backend/commercial/research-projects/${projectId}/complete`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  scoreCommercialSegmentIntelligence: (
    segmentId: string,
    body: { scores: Record<string, number>; modelCode?: string },
  ) =>
    edgeRequest(
      `/api/edge-backend/commercial/segment-intelligence/${segmentId}/score`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  publishEnterpriseTemplate: (templateId: string) =>
    edgeRequest(
      `/api/edge-backend/commercial/enterprise-templates/${templateId}/publish`,
      {
        method: "POST",
        body: JSON.stringify({}),
      },
    ),

  evaluateOfferReadiness: (
    offerType: string,
    offerId: string,
    body?: { priceBookId?: string | null },
  ) =>
    edgeRequest(
      `/api/edge-backend/commercial/offers/${offerType}/${offerId}/readiness`,
      {
        method: "POST",
        body: JSON.stringify(body ?? {}),
      },
    ),

  // --- P3 Marketing ---
  listMarketingStrategies: (opts?: {
    productId?: string;
    verticalId?: string;
  }) =>
    edgeRequest(
      `/api/edge-backend/marketing/strategies${toQuery({
        productId: opts?.productId,
        verticalId: opts?.verticalId,
      })}`,
    ),

  createMarketingStrategy: (body: {
    code: string;
    name: string;
    scopeType: string;
    description?: string | null;
    productId?: string | null;
    verticalId?: string | null;
  }) =>
    edgeRequest("/api/edge-backend/marketing/strategies", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listMarketingAudiences: (opts?: {
    productId?: string;
    verticalId?: string;
  }) =>
    edgeRequest(
      `/api/edge-backend/marketing/audiences${toQuery({
        productId: opts?.productId,
        verticalId: opts?.verticalId,
      })}`,
    ),

  createMarketingAudience: (body: {
    code: string;
    name: string;
    description?: string | null;
    productId?: string | null;
    verticalId?: string | null;
    rules?: {
      ruleType: string;
      criterionType: string;
      criterionRef?: string | null;
    }[];
  }) =>
    edgeRequest("/api/edge-backend/marketing/audiences", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listMarketingCampaigns: (opts?: {
    productId?: string;
    status?: string;
    verticalId?: string;
  }) =>
    edgeRequest(
      `/api/edge-backend/marketing/campaigns${toQuery({
        productId: opts?.productId,
        status: opts?.status,
        verticalId: opts?.verticalId,
      })}`,
    ),

  getMarketingCampaign: (id: string) =>
    edgeRequest(`/api/edge-backend/marketing/campaigns/${id}`),

  createMarketingCampaign: (body: {
    code: string;
    name: string;
    campaignType: string;
    productId: string;
    description?: string | null;
    objective?: string | null;
    verticalId?: string | null;
    audienceId?: string | null;
    offerType?: string | null;
    offerId?: string | null;
  }) =>
    edgeRequest("/api/edge-backend/marketing/campaigns", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  transitionMarketingCampaign: (id: string, toStatus: string) =>
    edgeRequest(`/api/edge-backend/marketing/campaigns/${id}/transition`, {
      method: "POST",
      body: JSON.stringify({ toStatus }),
    }),

  approveMarketingCampaign: (
    id: string,
    body: {
      approvalType: string;
      decision: "APPROVED" | "REJECTED";
      notes?: string | null;
    },
  ) =>
    edgeRequest(`/api/edge-backend/marketing/campaigns/${id}/approvals`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  publishMarketingCampaign: (id: string) =>
    edgeRequest(`/api/edge-backend/marketing/campaigns/${id}/publish`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  listMarketingForms: (opts?: { productId?: string; verticalId?: string }) =>
    edgeRequest(
      `/api/edge-backend/marketing/forms${toQuery({
        productId: opts?.productId,
        verticalId: opts?.verticalId,
      })}`,
    ),

  createMarketingForm: (body: {
    code: string;
    name: string;
    formType: string;
    slug: string;
    productId?: string | null;
    campaignId?: string | null;
    fields?: unknown[];
    requiredConsents?: unknown[];
    metadata?: Record<string, unknown>;
  }) =>
    edgeRequest("/api/edge-backend/marketing/forms", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  publishMarketingForm: (id: string) =>
    edgeRequest(`/api/edge-backend/marketing/forms/${id}/publish`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  submitMarketingFormPublic: (
    slug: string,
    body: {
      payload: Record<string, unknown>;
      utm?: Record<string, unknown>;
      sourceUrl?: string | null;
      consents?: unknown[];
      idempotencyKey?: string;
    },
    idempotencyKey?: string,
  ) =>
    edgeRequest(
      `/api/edge-backend/marketing/forms/public/${slug}/submissions`,
      {
        method: "POST",
        body: JSON.stringify(body),
        headers: idempotencyKey
          ? { "Idempotency-Key": idempotencyKey }
          : undefined,
      },
    ),

  listMarketingLeads: (opts?: {
    status?: string;
    productId?: string;
    verticalId?: string;
  }) =>
    edgeRequest(
      `/api/edge-backend/marketing/leads${toQuery({
        status: opts?.status,
        productId: opts?.productId,
        verticalId: opts?.verticalId,
      })}`,
    ),

  getMarketingLead: (id: string) =>
    edgeRequest(`/api/edge-backend/marketing/leads/${id}`),

  withdrawMarketingLeadConsent: (
    id: string,
    body: {
      purpose: string;
      channel: string;
      consentTextVersion?: string;
      locale?: string;
    },
  ) =>
    edgeRequest(`/api/edge-backend/marketing/leads/${id}/consents/withdraw`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  scoreMarketingLead: (
    id: string,
    body: {
      signals: Record<string, boolean | number | null | undefined>;
      qualifyThreshold?: number;
    },
  ) =>
    edgeRequest(`/api/edge-backend/marketing/leads/${id}/score`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listMarketingBudgets: () =>
    edgeRequest("/api/edge-backend/marketing/budgets"),

  createMarketingBudget: (body: {
    code: string;
    name: string;
    scopeType: string;
    currency: string;
    plannedAmount: string;
    productId?: string | null;
  }) =>
    edgeRequest("/api/edge-backend/marketing/budgets", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listMarketingContents: (productId?: string) =>
    edgeRequest(
      `/api/edge-backend/marketing/contents${toQuery({ productId })}`,
    ),

  createMarketingContent: (body: {
    code: string;
    name: string;
    contentType: string;
    productId?: string | null;
    body?: Record<string, unknown>;
  }) =>
    edgeRequest("/api/edge-backend/marketing/contents", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  approveMarketingContent: (id: string) =>
    edgeRequest(`/api/edge-backend/marketing/contents/${id}/approve`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  publishMarketingContent: (id: string) =>
    edgeRequest(`/api/edge-backend/marketing/contents/${id}/publish`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  updateMarketingContentStudio: (
    id: string,
    studio: { version: 1; blocks: unknown[] },
  ) =>
    edgeRequest(`/api/edge-backend/marketing/contents/${id}/studio`, {
      method: "PUT",
      body: JSON.stringify({ studio }),
    }),

  listMarketingLandingPages: (productId?: string) =>
    edgeRequest(
      `/api/edge-backend/marketing/landing-pages${toQuery({ productId })}`,
    ),

  createMarketingLandingPage: (body: {
    code: string;
    name: string;
    pageType: string;
    slug: string;
    productId?: string | null;
    layout?: Record<string, unknown>;
  }) =>
    edgeRequest("/api/edge-backend/marketing/landing-pages", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  publishMarketingLandingPage: (id: string) =>
    edgeRequest(`/api/edge-backend/marketing/landing-pages/${id}/publish`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  updateMarketingLandingStudio: (
    id: string,
    studio: { version: 1; blocks: unknown[] },
  ) =>
    edgeRequest(`/api/edge-backend/marketing/landing-pages/${id}/studio`, {
      method: "PUT",
      body: JSON.stringify({ studio }),
    }),

  listMarketingChannels: () =>
    edgeRequest("/api/edge-backend/marketing/channels"),

  upsertMarketingChannel: (body: {
    code: string;
    channelType: string;
    displayName: string;
    status?: string;
    providerRef?: string | null;
    secretRef?: string | null;
  }) =>
    edgeRequest("/api/edge-backend/marketing/channels", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listMarketingTemplates: () =>
    edgeRequest("/api/edge-backend/marketing/templates"),

  createMarketingTemplate: (body: {
    code: string;
    name: string;
    channelType: string;
    locale?: string;
    subject?: string | null;
    body?: Record<string, unknown>;
  }) =>
    edgeRequest("/api/edge-backend/marketing/templates", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  requestMarketingDelivery: (body: {
    channelConfigId: string;
    leadId: string;
    templateId?: string | null;
    campaignId?: string | null;
    purpose: string;
    channel: string;
    idempotencyKey: string;
  }) =>
    edgeRequest("/api/edge-backend/marketing/deliveries/request", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listMarketingSuppressions: (opts?: { activeOnly?: boolean }) =>
    edgeRequest(
      `/api/edge-backend/marketing/suppressions${toQuery({
        activeOnly:
          opts?.activeOnly === undefined
            ? undefined
            : opts.activeOnly
              ? "true"
              : "false",
      })}`,
    ),

  createMarketingSuppression: (body: {
    leadId?: string | null;
    emailNormalized?: string | null;
    channel: string;
    reason: string;
  }) =>
    edgeRequest("/api/edge-backend/marketing/suppressions", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listMarketingJourneys: (opts?: { verticalId?: string }) =>
    edgeRequest(
      `/api/edge-backend/marketing/journeys${toQuery({
        verticalId: opts?.verticalId,
      })}`,
    ),

  createMarketingJourney: (body: {
    code: string;
    name: string;
    triggerType: string;
    productId?: string | null;
    definition: {
      entryStepKey: string;
      steps: {
        key: string;
        type: string;
        next?: string | null;
        toStatus?: string;
      }[];
    };
  }) =>
    edgeRequest("/api/edge-backend/marketing/journeys", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  activateMarketingJourney: (id: string) =>
    edgeRequest(`/api/edge-backend/marketing/journeys/${id}/activate`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  startMarketingJourneyExecution: (
    id: string,
    body: { leadId: string; idempotencyKey: string },
  ) =>
    edgeRequest(`/api/edge-backend/marketing/journeys/${id}/executions`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listMarketingAttributionModels: () =>
    edgeRequest("/api/edge-backend/marketing/attribution/models"),

  calculateMarketingAttribution: (body: {
    leadId: string;
    modelCode: string;
    conversionKey: string;
  }) =>
    edgeRequest("/api/edge-backend/marketing/attribution/calculate", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  ingestMarketingDeliveryReceipt: (body: {
    deliveryAttemptId: string;
    providerEventId: string;
    receiptStatus:
      "DELIVERED" | "FAILED" | "BOUNCED" | "OPENED" | "CLICKED" | "UNKNOWN";
    rawPayload?: Record<string, unknown>;
  }) =>
    edgeRequest("/api/edge-backend/marketing/deliveries/receipts", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listMarketingAnalyticsSnapshots: (params?: {
    scopeType?: string;
    verticalId?: string;
  }) =>
    edgeRequest(
      `/api/edge-backend/marketing/analytics/snapshots${toQuery({
        scopeType: params?.scopeType,
        verticalId: params?.verticalId,
      })}`,
    ),

  getMarketingAnalyticsSummary: (params?: {
    scopeType?: string;
    verticalId?: string;
  }) =>
    edgeRequest(
      `/api/edge-backend/marketing/analytics/summary${toQuery({
        scopeType: params?.scopeType,
        verticalId: params?.verticalId,
      })}`,
    ),

  createMarketingAnalyticsSnapshot: (body: {
    scopeType: string;
    scopeId?: string | null;
    periodStart: string;
    periodEnd: string;
    metrics: Record<string, unknown>;
    metricQuality: Record<string, string>;
  }) =>
    edgeRequest("/api/edge-backend/marketing/analytics/snapshots", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  resumeMarketingJourneyWaits: (limit?: number) =>
    edgeRequest("/api/edge-backend/marketing/journeys/waits/resume", {
      method: "POST",
      body: JSON.stringify({ limit }),
    }),

  assignMarketingLead: (id: string, assignedTo: string) =>
    edgeRequest(`/api/edge-backend/marketing/leads/${id}/assign`, {
      method: "POST",
      body: JSON.stringify({ assignedTo }),
    }),

  mergeMarketingLeads: (keepLeadId: string, duplicateLeadId: string) =>
    edgeRequest("/api/edge-backend/marketing/leads/merge", {
      method: "POST",
      body: JSON.stringify({ keepLeadId, duplicateLeadId }),
    }),

  // --- Site CMS (corporate adge-site) ---
  site: {
    getSettings: () => edgeRequest("/api/edge-backend/site/settings"),

    upsertSettings: (body: Record<string, unknown>) =>
      edgeRequest("/api/edge-backend/site/settings", {
        method: "PUT",
        body: JSON.stringify(body),
      }),

    listNav: (opts?: { publicationStatus?: string }) =>
      edgeRequest(
        `/api/edge-backend/site/nav${toQuery({
          publicationStatus: opts?.publicationStatus,
        })}`,
      ),

    upsertNav: (body: Record<string, unknown>) =>
      edgeRequest("/api/edge-backend/site/nav", {
        method: "POST",
        body: JSON.stringify(body),
      }),

    deleteNav: (id: string) =>
      edgeRequest(`/api/edge-backend/site/nav/${id}`, { method: "DELETE" }),

    listPages: (opts?: { publicationStatus?: string }) =>
      edgeRequest(
        `/api/edge-backend/site/pages${toQuery({
          publicationStatus: opts?.publicationStatus,
        })}`,
      ),

    getPage: (pageKey: string) =>
      edgeRequest(
        `/api/edge-backend/site/pages/${encodeURIComponent(pageKey)}`,
      ),

    upsertPage: (body: Record<string, unknown>) =>
      edgeRequest("/api/edge-backend/site/pages", {
        method: "PUT",
        body: JSON.stringify(body),
      }),

    listProducts: (opts?: { publicationStatus?: string }) =>
      edgeRequest(
        `/api/edge-backend/site/products${toQuery({
          publicationStatus: opts?.publicationStatus,
        })}`,
      ),

    getProduct: (slug: string) =>
      edgeRequest(
        `/api/edge-backend/site/products/${encodeURIComponent(slug)}`,
      ),

    upsertProduct: (body: Record<string, unknown>) =>
      edgeRequest("/api/edge-backend/site/products", {
        method: "PUT",
        body: JSON.stringify(body),
      }),

    listIndustries: (opts?: { publicationStatus?: string }) =>
      edgeRequest(
        `/api/edge-backend/site/industries${toQuery({
          publicationStatus: opts?.publicationStatus,
        })}`,
      ),

    upsertIndustry: (body: Record<string, unknown>) =>
      edgeRequest("/api/edge-backend/site/industries", {
        method: "PUT",
        body: JSON.stringify(body),
      }),

    listSegments: (opts?: { publicationStatus?: string }) =>
      edgeRequest(
        `/api/edge-backend/site/segments${toQuery({
          publicationStatus: opts?.publicationStatus,
        })}`,
      ),

    upsertSegment: (body: Record<string, unknown>) =>
      edgeRequest("/api/edge-backend/site/segments", {
        method: "PUT",
        body: JSON.stringify(body),
      }),

    listSolutions: (opts?: { publicationStatus?: string }) =>
      edgeRequest(
        `/api/edge-backend/site/solutions${toQuery({
          publicationStatus: opts?.publicationStatus,
        })}`,
      ),

    upsertSolution: (body: Record<string, unknown>) =>
      edgeRequest("/api/edge-backend/site/solutions", {
        method: "PUT",
        body: JSON.stringify(body),
      }),

    listCapabilities: (opts?: {
      publicationStatus?: string;
      productSlug?: string;
    }) =>
      edgeRequest(
        `/api/edge-backend/site/capabilities${toQuery({
          publicationStatus: opts?.publicationStatus,
          productSlug: opts?.productSlug,
        })}`,
      ),

    upsertCapability: (body: Record<string, unknown>) =>
      edgeRequest("/api/edge-backend/site/capabilities", {
        method: "PUT",
        body: JSON.stringify(body),
      }),

    listResourceCategories: (opts?: { publicationStatus?: string }) =>
      edgeRequest(
        `/api/edge-backend/site/resource-categories${toQuery({
          publicationStatus: opts?.publicationStatus,
        })}`,
      ),

    upsertResourceCategory: (body: Record<string, unknown>) =>
      edgeRequest("/api/edge-backend/site/resource-categories", {
        method: "PUT",
        body: JSON.stringify(body),
      }),

    listResources: (opts?: {
      publicationStatus?: string;
      productSlug?: string;
    }) =>
      edgeRequest(
        `/api/edge-backend/site/resources${toQuery({
          publicationStatus: opts?.publicationStatus,
          productSlug: opts?.productSlug,
        })}`,
      ),

    getResource: (slug: string) =>
      edgeRequest(
        `/api/edge-backend/site/resources/${encodeURIComponent(slug)}`,
      ),

    upsertResource: (body: Record<string, unknown>) =>
      edgeRequest("/api/edge-backend/site/resources", {
        method: "PUT",
        body: JSON.stringify(body),
      }),

    listPlanPresentations: (opts?: {
      publicationStatus?: string;
      productSlug?: string;
    }) =>
      edgeRequest(
        `/api/edge-backend/site/plan-presentations${toQuery({
          publicationStatus: opts?.publicationStatus,
          productSlug: opts?.productSlug,
        })}`,
      ),

    upsertPlanPresentation: (body: Record<string, unknown>) =>
      edgeRequest("/api/edge-backend/site/plan-presentations", {
        method: "PUT",
        body: JSON.stringify(body),
      }),

    getPricingCopy: (productSlug: string) =>
      edgeRequest(
        `/api/edge-backend/site/pricing/${encodeURIComponent(productSlug)}`,
      ),

    upsertPricingCopy: (productSlug: string, body: Record<string, unknown>) =>
      edgeRequest(
        `/api/edge-backend/site/pricing/${encodeURIComponent(productSlug)}`,
        {
          method: "PUT",
          body: JSON.stringify(body),
        },
      ),

    listMedia: (opts?: { publicationStatus?: string; productSlug?: string }) =>
      edgeRequest(
        `/api/edge-backend/site/media${toQuery({
          publicationStatus: opts?.publicationStatus,
          productSlug: opts?.productSlug,
        })}`,
      ),

    upsertMedia: (body: Record<string, unknown>) =>
      edgeRequest("/api/edge-backend/site/media", {
        method: "PUT",
        body: JSON.stringify(body),
      }),

    deleteMedia: (id: string) =>
      edgeRequest(`/api/edge-backend/site/media/${id}`, { method: "DELETE" }),

    listLeads: (opts?: { status?: string }) =>
      edgeRequest(
        `/api/edge-backend/site/leads${toQuery({ status: opts?.status })}`,
      ),

    updateLeadStatus: (id: string, status: string) =>
      edgeRequest(`/api/edge-backend/site/leads/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),

    listNewsletterSubscribers: (opts?: { status?: string }) =>
      edgeRequest(
        `/api/edge-backend/site/newsletter/subscribers${toQuery({
          status: opts?.status,
        })}`,
      ),

    updateNewsletterSubscriberStatus: (id: string, status: string) =>
      edgeRequest(`/api/edge-backend/site/newsletter/subscribers/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),

    listNewsletterCampaigns: () =>
      edgeRequest("/api/edge-backend/site/newsletter/campaigns"),

    createNewsletterCampaign: (body: {
      code: string;
      subject: string;
      htmlBody?: string;
      textBody?: string;
      fromAddress?: string;
      metadata?: Record<string, unknown>;
    }) =>
      edgeRequest("/api/edge-backend/site/newsletter/campaigns", {
        method: "POST",
        body: JSON.stringify(body),
      }),

    sendNewsletterCampaign: (id: string) =>
      edgeRequest(`/api/edge-backend/site/newsletter/campaigns/${id}/send`, {
        method: "POST",
        body: JSON.stringify({}),
      }),

    listPartners: (opts?: { publicationStatus?: string }) =>
      edgeRequest(
        `/api/edge-backend/site/partners${toQuery({
          publicationStatus: opts?.publicationStatus,
        })}`,
      ),

    upsertPartner: (body: Record<string, unknown>) =>
      edgeRequest("/api/edge-backend/site/partners", {
        method: "PUT",
        body: JSON.stringify(body),
      }),

    deletePartner: (id: string) =>
      edgeRequest(`/api/edge-backend/site/partners/${id}`, {
        method: "DELETE",
      }),

    uploadPartnerLogo: (
      id: string,
      body: { filename: string; mimeType: string; base64: string },
    ) =>
      edgeRequest(`/api/edge-backend/site/partners/${id}/logo`, {
        method: "POST",
        body: JSON.stringify(body),
      }),

    uploadMedia: (body: {
      code: string;
      filename: string;
      mimeType: string;
      base64: string;
      alt?: Record<string, unknown>;
      productSlug?: string;
      slot?: string;
      folder?: string;
    }) =>
      edgeRequest("/api/edge-backend/site/media/upload", {
        method: "POST",
        body: JSON.stringify(body),
      }),

    transition: (entityType: string, idOrKey: string, status: string) =>
      edgeRequest(
        `/api/edge-backend/site/${encodeURIComponent(entityType)}/${encodeURIComponent(idOrKey)}/transition`,
        {
          method: "POST",
          body: JSON.stringify({ status }),
        },
      ),
  },

  // --- P4 Sales ---
  getSalesOverview: (params?: { verticalId?: string }) =>
    edgeRequest(
      `/api/edge-backend/sales/overview${toQuery({ verticalId: params?.verticalId })}`,
    ),

  listSalesAccounts: (opts?: {
    status?: string;
    q?: string;
    ownerAdministratorId?: string;
    unassignedOnly?: boolean;
    verticalId?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest(
      `/api/edge-backend/sales/accounts${toQuery({
        status: opts?.status,
        q: opts?.q,
        ownerAdministratorId: opts?.ownerAdministratorId,
        unassignedOnly: opts?.unassignedOnly ? "true" : undefined,
        verticalId: opts?.verticalId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  createSalesAccount: (body: {
    legalName: string;
    tradeName?: string | null;
    accountType?: string;
    country?: string | null;
    region?: string | null;
    city?: string | null;
    addressLine1?: string | null;
    industry?: string | null;
    companySize?: string | null;
    website?: string | null;
    emailDomain?: string | null;
    phoneNormalized?: string | null;
    legalIdentifier?: string | null;
    legalIdentifierType?: string | null;
    ownerAdministratorId?: string | null;
    primaryProductId?: string | null;
    verticalId?: string | null;
    forceCreateDespiteDuplicates?: boolean;
  }) =>
    edgeRequest("/api/edge-backend/sales/accounts", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  getSalesAccount: (id: string) =>
    edgeRequest(`/api/edge-backend/sales/accounts/${id}`),

  updateSalesAccount: (
    id: string,
    body: {
      legalName?: string;
      tradeName?: string | null;
      accountType?: string;
      status?: string;
      country?: string | null;
      region?: string | null;
      city?: string | null;
      addressLine1?: string | null;
      industry?: string | null;
      companySize?: string | null;
      website?: string | null;
      emailDomain?: string | null;
      phoneNormalized?: string | null;
      legalIdentifier?: string | null;
      legalIdentifierType?: string | null;
      ownerAdministratorId?: string | null;
      verticalId?: string | null;
    },
  ) =>
    edgeRequest(`/api/edge-backend/sales/accounts/${id}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  getSalesAccountTimeline: (id: string, opts?: { limit?: number }) =>
    edgeRequest(
      `/api/edge-backend/sales/accounts/${id}/timeline${toQuery({
        limit: opts?.limit,
      })}`,
    ),

  listSalesContacts: (opts?: {
    accountId?: string;
    q?: string;
    verticalId?: string;
  }) =>
    edgeRequest(
      `/api/edge-backend/sales/contacts${toQuery({
        accountId: opts?.accountId,
        q: opts?.q,
        verticalId: opts?.verticalId,
      })}`,
    ),

  createSalesContact: (body: {
    accountId: string;
    firstName: string;
    lastName: string;
    email?: string | null;
    jobTitle?: string | null;
    stakeholderType?: string;
  }) =>
    edgeRequest("/api/edge-backend/sales/contacts", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listSalesLeads: (opts?: {
    status?: string;
    verticalId?: string;
    limit?: number;
  }) =>
    edgeRequest(
      `/api/edge-backend/sales/leads${toQuery({
        status: opts?.status,
        verticalId: opts?.verticalId,
        limit: opts?.limit,
      })}`,
    ),

  receiveSalesLead: (body: {
    marketingLeadId: string;
    salesPriority?: string;
    slaHours?: number;
  }) =>
    edgeRequest("/api/edge-backend/sales/leads/receive", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  acceptSalesLead: (
    id: string,
    body?: {
      accountId?: string | null;
      createAccount?: {
        legalName: string;
        country?: string | null;
        emailDomain?: string | null;
      };
      contact?: {
        firstName: string;
        lastName: string;
        email?: string | null;
      };
    },
  ) =>
    edgeRequest(`/api/edge-backend/sales/leads/${id}/acceptance`, {
      method: "POST",
      body: JSON.stringify(body ?? {}),
    }),

  rejectSalesLead: (
    id: string,
    body: { reasonCode?: string; reasonText?: string },
  ) =>
    edgeRequest(`/api/edge-backend/sales/leads/${id}/rejection`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  qualifySalesLead: (
    id: string,
    body: {
      needConfirmed: boolean;
      productFit: boolean;
      decisionCapacity: boolean;
      budgetIndicative?: string | null;
      decisionTimeline?: string | null;
    },
  ) =>
    edgeRequest(`/api/edge-backend/sales/leads/${id}/qualification`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listSalesTeams: () => edgeRequest("/api/edge-backend/sales/teams"),

  createSalesTeam: (body: {
    code: string;
    name: string;
    description?: string | null;
  }) =>
    edgeRequest("/api/edge-backend/sales/teams", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listSalesTerritories: () =>
    edgeRequest("/api/edge-backend/sales/territories"),

  createSalesTerritory: (body: {
    code: string;
    name: string;
    territoryType?: string;
    country?: string | null;
    region?: string | null;
    productId?: string | null;
    verticalId?: string | null;
    marketId?: string | null;
  }) =>
    edgeRequest("/api/edge-backend/sales/territories", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  createSalesNote: (body: {
    body: string;
    accountId?: string | null;
    contactId?: string | null;
    salesLeadId?: string | null;
    visibility?: string;
  }) =>
    edgeRequest("/api/edge-backend/sales/notes", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listSalesTasks: (opts?: { accountId?: string; status?: string }) =>
    edgeRequest(
      `/api/edge-backend/sales/tasks${toQuery({
        accountId: opts?.accountId,
        status: opts?.status,
      })}`,
    ),

  createSalesTask: (body: {
    title: string;
    accountId?: string | null;
    salesLeadId?: string | null;
    priority?: string;
    dueAt?: string | null;
  }) =>
    edgeRequest("/api/edge-backend/sales/tasks", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  completeSalesTask: (id: string) =>
    edgeRequest(`/api/edge-backend/sales/tasks/${id}/complete`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  listSalesPipelines: () => edgeRequest("/api/edge-backend/sales/pipelines"),

  getSalesPipelineBoard: (pipelineId?: string) =>
    edgeRequest(
      `/api/edge-backend/sales/pipeline/board${toQuery({ pipelineId })}`,
    ),

  listSalesOpportunities: (opts?: {
    status?: string;
    accountId?: string;
    verticalId?: string;
    limit?: number;
  }) =>
    edgeRequest(
      `/api/edge-backend/sales/opportunities${toQuery({
        status: opts?.status,
        accountId: opts?.accountId,
        verticalId: opts?.verticalId,
        limit: opts?.limit,
      })}`,
    ),

  createSalesOpportunity: (body: {
    name: string;
    accountId: string;
    salesLeadId?: string | null;
    productId?: string | null;
    estimatedValue?: number | null;
    currency?: string;
    needSummary?: string | null;
  }) =>
    edgeRequest("/api/edge-backend/sales/opportunities", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  getSalesOpportunity: (id: string) =>
    edgeRequest(`/api/edge-backend/sales/opportunities/${id}`),

  updateSalesOpportunity: (
    id: string,
    body: {
      name?: string;
      ownerAdministratorId?: string | null;
      productId?: string | null;
      verticalId?: string | null;
      needSummary?: string | null;
      scopeSummary?: string | null;
      estimatedValue?: number | null;
      currency?: string;
      probability?: number | null;
      expectedCloseDate?: string | null;
      forecastCategory?: string;
    },
  ) =>
    edgeRequest(`/api/edge-backend/sales/opportunities/${id}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  transitionSalesOpportunityStage: (
    id: string,
    body: {
      toStageId: string;
      reasonCode?: string | null;
      reasonText?: string | null;
      requireQuote?: boolean;
      requireContract?: boolean;
    },
  ) =>
    edgeRequest(`/api/edge-backend/sales/opportunities/${id}/stages`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  reopenSalesOpportunity: (id: string, body: { reason: string }) =>
    edgeRequest(`/api/edge-backend/sales/opportunities/${id}/reopen`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listSalesActivities: (opts?: {
    accountId?: string;
    opportunityId?: string;
    status?: string;
  }) =>
    edgeRequest(
      `/api/edge-backend/sales/activities${toQuery({
        accountId: opts?.accountId,
        opportunityId: opts?.opportunityId,
        status: opts?.status,
      })}`,
    ),

  createSalesActivity: (body: {
    activityType: string;
    subject: string;
    accountId?: string | null;
    opportunityId?: string | null;
    description?: string | null;
  }) =>
    edgeRequest("/api/edge-backend/sales/activities", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listSalesQuotes: (opts?: {
    opportunityId?: string;
    status?: string;
    verticalId?: string;
  }) =>
    edgeRequest(
      `/api/edge-backend/sales/quotes${toQuery({
        opportunityId: opts?.opportunityId,
        status: opts?.status,
        verticalId: opts?.verticalId,
      })}`,
    ),

  createSalesQuote: (body: {
    opportunityId: string;
    offerConfigurationId?: string | null;
    lines: Array<{
      lineNumber: number;
      description: string;
      quantity: number;
      unitPrice: number;
      discountPercent?: number;
      planId?: string | null;
    }>;
  }) =>
    edgeRequest("/api/edge-backend/sales/quotes", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  transitionSalesQuote: (
    id: string,
    body: { toStatus: string; approvalRequired?: boolean },
  ) =>
    edgeRequest(`/api/edge-backend/sales/quotes/${id}/transition`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listSalesDiscountRequests: (opts?: { status?: string }) =>
    edgeRequest(
      `/api/edge-backend/sales/discount-requests${toQuery({
        status: opts?.status,
      })}`,
    ),

  createSalesDiscountRequest: (body: {
    opportunityId: string;
    listAmount: number;
    requestedAmount: number;
    justification: string;
  }) =>
    edgeRequest("/api/edge-backend/sales/discount-requests", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  decideSalesDiscountRequest: (
    id: string,
    body: { decision: "APPROVED" | "REJECTED"; decisionNotes?: string },
  ) =>
    edgeRequest(`/api/edge-backend/sales/discount-requests/${id}/decision`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listSalesContracts: (opts?: {
    opportunityId?: string;
    status?: string;
    verticalId?: string;
  }) =>
    edgeRequest(
      `/api/edge-backend/sales/contracts${toQuery({
        opportunityId: opts?.opportunityId,
        status: opts?.status,
        verticalId: opts?.verticalId,
      })}`,
    ),

  createSalesContract: (body: {
    opportunityId: string;
    quoteId?: string | null;
    contractValue?: number | null;
  }) =>
    edgeRequest("/api/edge-backend/sales/contracts", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  transitionSalesContract: (
    id: string,
    body: {
      toStatus: string;
      signatureProviderConfirmed?: boolean;
      signatureProvider?: string;
      signatureExternalId?: string;
    },
  ) =>
    edgeRequest(`/api/edge-backend/sales/contracts/${id}/transition`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listSalesOrders: (opts?: { status?: string; verticalId?: string }) =>
    edgeRequest(
      `/api/edge-backend/sales/orders${toQuery({
        status: opts?.status,
        verticalId: opts?.verticalId,
      })}`,
    ),

  createSalesOrder: (body: {
    opportunityId?: string | null;
    contractId?: string | null;
    quoteId?: string | null;
  }) =>
    edgeRequest("/api/edge-backend/sales/orders", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  requestSalesHandoff: (
    orderId: string,
    body?: {
      requireContract?: boolean;
      requireQuote?: boolean;
      idempotencyKey?: string;
    },
  ) =>
    edgeRequest(`/api/edge-backend/sales/orders/${orderId}/handoff`, {
      method: "POST",
      body: JSON.stringify(body ?? {}),
    }),

  getSalesForecast: (opts?: {
    model?: string;
    productId?: string;
    verticalId?: string;
  }) =>
    edgeRequest(
      `/api/edge-backend/sales/forecast${toQuery({
        model: opts?.model,
        productId: opts?.productId,
        verticalId: opts?.verticalId,
      })}`,
    ),

  getSalesPerformance: (params?: { verticalId?: string }) =>
    edgeRequest(
      `/api/edge-backend/sales/analytics/performance${toQuery({
        verticalId: params?.verticalId,
      })}`,
    ),

  listSalesProposals: (opportunityId?: string) =>
    edgeRequest(
      `/api/edge-backend/sales/proposals${toQuery({ opportunityId })}`,
    ),

  createSalesProposal: (body: {
    opportunityId: string;
    quoteId?: string | null;
    title: string;
    language?: string;
    templateCode?: string | null;
    sections?: unknown[];
  }) =>
    edgeRequest("/api/edge-backend/sales/proposals", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  issueSalesProposal: (id: string) =>
    edgeRequest(`/api/edge-backend/sales/proposals/${id}/issue`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  listOpportunityAssessments: (opportunityId: string) =>
    edgeRequest(
      `/api/edge-backend/sales/opportunities/${opportunityId}/assessments`,
    ),

  createOpportunityAssessment: (
    opportunityId: string,
    body: {
      templateCode?: string | null;
      currentSituation?: string | null;
      objectives?: string | null;
      functionalRequirements?: unknown[];
      technicalRequirements?: unknown[];
    },
  ) =>
    edgeRequest(
      `/api/edge-backend/sales/opportunities/${opportunityId}/assessments`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  completeSalesAssessment: (
    assessmentId: string,
    body: {
      fitDecision: string;
      uncoveredNeeds?: unknown[];
      gapAnalysis?: unknown[];
      recommendations?: string | null;
      promisedCapabilities?: string[];
      commerciallyAuthorizedCapabilities?: string[];
    },
  ) =>
    edgeRequest(
      `/api/edge-backend/sales/assessments/${assessmentId}/complete`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  validateSalesAssessmentSolutionFit: (
    assessmentId: string,
    body?: { commerciallyAuthorizedCapabilities?: string[] },
  ) =>
    edgeRequest(
      `/api/edge-backend/sales/assessments/${assessmentId}/solution-fit`,
      {
        method: "POST",
        body: JSON.stringify(body ?? {}),
      },
    ),

  executeSalesAmendment: (amendmentId: string) =>
    edgeRequest(`/api/edge-backend/sales/amendments/${amendmentId}/execute`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  grantSalesVisibility: (body: {
    subjectType: string;
    subjectId: string;
    granteeAdministratorId?: string | null;
    granteeTeamId?: string | null;
    accessLevel?: string;
  }) =>
    edgeRequest("/api/edge-backend/sales/visibility/grants", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listSalesVisibilityGrants: (
    subjectType: string,
    subjectId: string,
    verticalId?: string,
  ) =>
    edgeRequest(
      `/api/edge-backend/sales/visibility/grants${toQuery({
        subjectType,
        subjectId,
        verticalId,
      })}`,
    ),

  listAllSalesVisibilityGrants: (opts?: { verticalId?: string }) =>
    edgeRequest(
      `/api/edge-backend/sales/visibility/grants${toQuery({
        verticalId: opts?.verticalId,
      })}`,
    ),

  assertSalesVisibility: (body: {
    subjectType: string;
    subjectId: string;
    ownerAdministratorId?: string | null;
    teamIds?: string[];
    isElevated?: boolean;
  }) =>
    edgeRequest("/api/edge-backend/sales/visibility/assert", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listSalesHandoffs: (opts?: { status?: string }) =>
    edgeRequest(
      `/api/edge-backend/sales/handoffs${toQuery({ status: opts?.status })}`,
    ),

  acceptSalesHandoff: (id: string) =>
    edgeRequest(`/api/edge-backend/sales/handoffs/${id}/accept`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  receiveSalesProvisioningStatus: (
    id: string,
    body: {
      confirmed: boolean;
      externalSystem?: string;
      externalRef?: string | null;
    },
  ) =>
    edgeRequest(`/api/edge-backend/sales/handoffs/${id}/provisioning-status`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  searchSales: (opts: {
    q: string;
    visibilityMode?: string;
    limit?: number;
    verticalId?: string;
  }) =>
    edgeRequest(
      `/api/edge-backend/sales/search${toQuery({
        q: opts.q,
        visibilityMode: opts.visibilityMode,
        limit: opts.limit,
        verticalId: opts.verticalId,
      })}`,
    ),

  getSalesAccountHierarchy: (id: string) =>
    edgeRequest(`/api/edge-backend/sales/accounts/${id}/hierarchy`),

  listSalesQuestionnaires: (opts?: { verticalId?: string }) =>
    edgeRequest(
      `/api/edge-backend/sales/questionnaires${toQuery({
        verticalId: opts?.verticalId,
      })}`,
    ),

  createSalesQuestionnaire: (body: {
    code: string;
    name: string;
    questions: unknown[];
    verticalId?: string | null;
    productId?: string | null;
    status?: string;
  }) =>
    edgeRequest("/api/edge-backend/sales/questionnaires", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listSalesSavedViews: (entityType?: string) =>
    edgeRequest(`/api/edge-backend/sales/views${toQuery({ entityType })}`),

  createSalesSavedView: (body: {
    name: string;
    scope: string;
    entityType: string;
    teamId?: string | null;
    filters?: Record<string, unknown>;
    columns?: unknown[];
    sortSpec?: unknown[];
    isDefault?: boolean;
  }) =>
    edgeRequest("/api/edge-backend/sales/views", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  deleteSalesSavedView: (id: string) =>
    edgeRequest(`/api/edge-backend/sales/views/${id}`, { method: "DELETE" }),

  exportSalesEntities: (body: {
    entityType: string;
    format?: "JSON" | "CSV";
    verticalId?: string;
    filters?: Record<string, unknown>;
  }) =>
    edgeRequest("/api/edge-backend/sales/exports", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listSalesExportJobs: (opts?: { verticalId?: string }) =>
    edgeRequest(
      `/api/edge-backend/sales/exports${toQuery({
        verticalId: opts?.verticalId,
      })}`,
    ),

  generateSalesProposalDocument: (id: string) =>
    edgeRequest(`/api/edge-backend/sales/proposals/${id}/document`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  listSalesApprovals: (opts?: {
    status?: string;
    subjectType?: string;
    verticalId?: string;
  }) =>
    edgeRequest(
      `/api/edge-backend/sales/approvals${toQuery({
        status: opts?.status,
        subjectType: opts?.subjectType,
        verticalId: opts?.verticalId,
      })}`,
    ),

  decideSalesApproval: (
    id: string,
    body: {
      decision: "APPROVED" | "REJECTED" | "CHANGES_REQUESTED";
      decisionNotes?: string | null;
    },
  ) =>
    edgeRequest(`/api/edge-backend/sales/approvals/${id}/decision`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  persistSalesForecastSnapshot: (body: {
    periodType: string;
    periodKey: string;
    model?: string;
    verticalId?: string;
  }) =>
    edgeRequest("/api/edge-backend/sales/forecast/snapshots", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listSalesForecastSnapshots: (opts?: {
    periodType?: string;
    periodKey?: string;
    model?: string;
    verticalId?: string;
  }) =>
    edgeRequest(
      `/api/edge-backend/sales/forecast/snapshots${toQuery({
        periodType: opts?.periodType,
        periodKey: opts?.periodKey,
        model: opts?.model,
        verticalId: opts?.verticalId,
      })}`,
    ),

  addSalesAccountRelationship: (
    accountId: string,
    body: {
      toAccountId: string;
      relationshipType: string;
      notes?: string | null;
    },
    idempotencyKey?: string,
  ) =>
    edgeRequest(`/api/edge-backend/sales/accounts/${accountId}/relationships`, {
      method: "POST",
      body: JSON.stringify(body),
      headers: idempotencyKey
        ? { "Idempotency-Key": idempotencyKey }
        : undefined,
    }),

  findSalesAccountDuplicates: (body: {
    legalName: string;
    legalIdentifier?: string | null;
    emailDomain?: string | null;
    phoneNormalized?: string | null;
    country?: string | null;
    excludeAccountId?: string | null;
    verticalId?: string | null;
  }) =>
    edgeRequest("/api/edge-backend/sales/accounts/duplicates", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  mergeSalesAccounts: (body: {
    survivingAccountId: string;
    mergedAccountId: string;
    reason: string;
  }) =>
    edgeRequest("/api/edge-backend/sales/accounts/merge", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  syncSalesActivityCalendar: (activityId: string) =>
    edgeRequest(
      `/api/edge-backend/sales/activities/${activityId}/calendar-sync`,
      { method: "POST", body: JSON.stringify({}) },
    ),

  completeSalesActivity: (
    id: string,
    body?: { outcomeSummary?: string | null },
  ) =>
    edgeRequest(`/api/edge-backend/sales/activities/${id}/complete`, {
      method: "POST",
      body: JSON.stringify(body ?? {}),
    }),

  getSalesContact: (id: string) =>
    edgeRequest(`/api/edge-backend/sales/contacts/${id}`),

  listSalesContactRoles: (contactId: string) =>
    edgeRequest(`/api/edge-backend/sales/contacts/${contactId}/roles`),

  addSalesContactRole: (
    contactId: string,
    body: {
      accountId: string;
      roleType: string;
      isPrimary?: boolean;
      effectiveUntil?: string | null;
    },
  ) =>
    edgeRequest(`/api/edge-backend/sales/contacts/${contactId}/roles`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listSalesContractAmendments: (contractId: string) =>
    edgeRequest(`/api/edge-backend/sales/contracts/${contractId}/amendments`),

  createSalesContractAmendment: (
    contractId: string,
    body: { summary: string; changes?: Record<string, unknown> },
    idempotencyKey?: string,
  ) =>
    edgeRequest(`/api/edge-backend/sales/contracts/${contractId}/amendments`, {
      method: "POST",
      body: JSON.stringify(body),
      headers: idempotencyKey
        ? { "Idempotency-Key": idempotencyKey }
        : undefined,
    }),

  getSalesLead: (id: string) =>
    edgeRequest(`/api/edge-backend/sales/leads/${id}`),

  assignSalesLead: (
    id: string,
    body: { ownerAdministratorId: string; teamId?: string | null },
  ) =>
    edgeRequest(`/api/edge-backend/sales/leads/${id}/assignment`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  closeSalesOpportunity: (
    id: string,
    body: {
      toStageId: string;
      reasonCode?: string | null;
      reasonText?: string | null;
      requireQuote?: boolean;
      requireContract?: boolean;
    },
  ) =>
    edgeRequest(`/api/edge-backend/sales/opportunities/${id}/close`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  addSalesOpportunityRisk: (
    opportunityId: string,
    body: {
      code: string;
      title: string;
      severity?: string;
      description?: string | null;
    },
  ) =>
    edgeRequest(
      `/api/edge-backend/sales/opportunities/${opportunityId}/risks`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  addSalesOpportunityCompetitor: (
    opportunityId: string,
    body: {
      competitorName: string;
      threatLevel?: string;
      notes?: string | null;
    },
  ) =>
    edgeRequest(
      `/api/edge-backend/sales/opportunities/${opportunityId}/competitors`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  addSalesOpportunityContact: (
    opportunityId: string,
    body: {
      contactId: string;
      roleOnOpportunity?: string;
      isPrimary?: boolean;
    },
  ) =>
    edgeRequest(
      `/api/edge-backend/sales/opportunities/${opportunityId}/contacts`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  listSalesOpportunityOffers: (opportunityId: string) =>
    edgeRequest(
      `/api/edge-backend/sales/opportunities/${opportunityId}/offers`,
    ),

  createSalesOpportunityOffer: (
    opportunityId: string,
    body: {
      productId: string;
      productLifecycleStatus: string;
      planId: string;
      planProductId: string;
      planStatus: string;
      packageId?: string | null;
      packageProductId?: string | null;
      addonIds?: string[];
      addonProductIds?: string[];
      currency?: string;
      listAmount?: number | null;
      netAmount?: number | null;
      geographicScope?: string | null;
      deploymentMode?: string | null;
      rulesVersion?: number;
    },
  ) =>
    edgeRequest(
      `/api/edge-backend/sales/opportunities/${opportunityId}/offers`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  listSalesOrderLines: (orderId: string) =>
    edgeRequest(`/api/edge-backend/sales/orders/${orderId}/lines`),

  setSalesOrderLines: (
    orderId: string,
    body: {
      lines: Array<{
        lineNumber: number;
        description: string;
        quantity: number;
        unitPrice: number;
        productId?: string | null;
        planId?: string | null;
        packageId?: string | null;
        addonId?: string | null;
        p2Refs?: Record<string, unknown>;
      }>;
    },
  ) =>
    edgeRequest(`/api/edge-backend/sales/orders/${orderId}/lines`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  transitionSalesOrder: (orderId: string, body: { toStatus: string }) =>
    edgeRequest(`/api/edge-backend/sales/orders/${orderId}/transition`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  getSalesQuote: (id: string) =>
    edgeRequest(`/api/edge-backend/sales/quotes/${id}`),

  createSalesQuoteRevision: (
    quoteId: string,
    body: {
      changeReason: string;
      lines: Array<{
        lineNumber: number;
        lineType?: string;
        description: string;
        quantity: number;
        unitPrice: number;
        discountPercent?: number;
        productId?: string | null;
        planId?: string | null;
        packageId?: string | null;
        addonId?: string | null;
        pricingModel?: string | null;
        p2Refs?: Record<string, unknown>;
      }>;
    },
  ) =>
    edgeRequest(`/api/edge-backend/sales/quotes/${quoteId}/revisions`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  addSalesTeamMember: (
    teamId: string,
    body: {
      administratorId: string;
      memberRole?: string;
      territoryId?: string | null;
    },
  ) =>
    edgeRequest(`/api/edge-backend/sales/teams/${teamId}/members`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  // --- P5 Subscriptions ---
  getSubscriptionOverview: (params?: { verticalId?: string }) =>
    edgeRequest(
      `/api/edge-backend/subscriptions/overview${toQuery({ verticalId: params?.verticalId })}`,
    ),

  getSubscriptionAnalytics: (params?: { verticalId?: string }) =>
    edgeRequest(
      `/api/edge-backend/subscriptions/analytics${toQuery({ verticalId: params?.verticalId })}`,
    ),

  listSubscriptions: (opts?: {
    accountId?: string;
    productId?: string;
    /** Workspace switch scope — produits de cette verticale uniquement. */
    verticalId?: string;
    status?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest(
      `/api/edge-backend/subscriptions${toQuery({
        accountId: opts?.accountId,
        productId: opts?.productId,
        verticalId: opts?.verticalId,
        status: opts?.status,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  getSubscription: (id: string) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}`),

  getSubscriptionWorkspace: (id: string) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}/workspace`),

  getSubscriptionHistory: (id: string) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}/history`),

  createSubscription: (body: {
    accountId: string;
    productId: string;
    contractId?: string;
    planId?: string;
    packageId?: string;
    /** Beachhead: SYNTIX_LITE|SYNTIX_PROFESSIONAL|… or OKAPI_REST_STARTER|… */
    planCode?: string;
    currency?: string;
    billingFrequency?: string;
    correlationId?: string;
    enterpriseProfile?: Record<string, unknown>;
    metadata?: Record<string, unknown>;
  }) =>
    edgeRequest("/api/edge-backend/subscriptions", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  createSubscriptionFromHandoff: (body: {
    handoffId: string;
    acceptHandoff?: boolean;
  }) =>
    edgeRequest("/api/edge-backend/subscriptions/from-handoff", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  submitSubscription: (id: string) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}/submit`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  approveSubscription: (id: string, body?: { requestedBy?: string }) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}/approve`, {
      method: "POST",
      body: JSON.stringify(body ?? {}),
    }),

  requestSubscriptionActivation: (id: string) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}/activate-request`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  activateSubscription: (id: string) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}/activate`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  suspendSubscription: (id: string, body: { reason: string }) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}/suspend`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  reactivateSubscription: (id: string) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}/reactivate`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  cancelSubscription: (
    id: string,
    body: { reason: string; noticeDays?: number },
  ) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}/cancel`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  terminateSubscription: (id: string, body?: { reason?: string }) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}/terminate`, {
      method: "POST",
      body: JSON.stringify(body ?? {}),
    }),

  listSubscriptionItems: (id: string) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}/items`),

  addSubscriptionItem: (
    id: string,
    body: {
      itemType: string;
      productId?: string;
      offerRef?: string;
      quantity?: number;
      snapshot?: Record<string, unknown>;
      available?: boolean;
      eligible?: boolean;
    },
  ) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}/items`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listSubscriptionEntitlements: (id: string) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}/entitlements`),

  calculateSubscriptionEntitlements: (id: string, body?: { reason?: string }) =>
    edgeRequest(
      `/api/edge-backend/subscriptions/${id}/entitlements/calculate`,
      {
        method: "POST",
        body: JSON.stringify(body ?? {}),
      },
    ),

  publishSubscriptionEntitlements: (
    id: string,
    body?: { snapshotId?: string },
  ) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}/entitlements/publish`, {
      method: "POST",
      body: JSON.stringify(body ?? {}),
    }),

  listSubscriptionChanges: (id: string) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}/changes`),

  createSubscriptionChange: (
    id: string,
    body: {
      changeType: string;
      proposedConfig?: Record<string, unknown>;
      reason?: string;
    },
  ) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}/changes`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  executeSubscriptionChange: (id: string, changeId: string) =>
    edgeRequest(
      `/api/edge-backend/subscriptions/${id}/changes/${changeId}/execute`,
      {
        method: "POST",
        body: JSON.stringify({}),
      },
    ),

  listSubscriptionRenewals: (id: string) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}/renewals`),

  createSubscriptionRenewal: (id: string, body?: { dueAt?: string }) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}/renewals`, {
      method: "POST",
      body: JSON.stringify(body ?? {}),
    }),

  confirmSubscriptionRenewal: (id: string, body?: { renewalId?: string }) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}/renewals/confirm`, {
      method: "POST",
      body: JSON.stringify(body ?? {}),
    }),

  listSubscriptionTrials: (opts?: {
    accountId?: string;
    subscriptionId?: string;
    status?: string;
    verticalId?: string;
  }) =>
    edgeRequest(
      `/api/edge-backend/subscriptions/trials${toQuery({
        accountId: opts?.accountId,
        subscriptionId: opts?.subscriptionId,
        status: opts?.status,
        verticalId: opts?.verticalId,
      })}`,
    ),

  startSubscriptionTrial: (body: {
    accountId: string;
    productId: string;
    subscriptionId?: string;
    durationDays?: number;
    packageId?: string;
  }) =>
    edgeRequest("/api/edge-backend/subscriptions/trials", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  convertSubscriptionTrial: (
    trialId: string,
    body: { subscriptionId: string },
  ) =>
    edgeRequest(`/api/edge-backend/subscriptions/trials/${trialId}/convert`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  expireSubscriptionTrial: (trialId: string) =>
    edgeRequest(`/api/edge-backend/subscriptions/trials/${trialId}/expire`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  requestSubscriptionBillingCoordination: (
    id: string,
    body?: { billingAccountRef?: string },
  ) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}/billing-coordination`, {
      method: "POST",
      body: JSON.stringify(body ?? {}),
    }),

  confirmSubscriptionBillingCoordination: (
    id: string,
    coordId: string,
    body?: { externalRef?: string },
  ) =>
    edgeRequest(
      `/api/edge-backend/subscriptions/${id}/billing-coordination/${coordId}/confirm`,
      {
        method: "POST",
        body: JSON.stringify(body ?? {}),
      },
    ),

  requestSubscriptionProvisioning: (id: string) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}/provisioning`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  completeSubscriptionProvisioning: (
    id: string,
    reqId: string,
    body?: { tenantRef?: string; externalRef?: string },
  ) =>
    edgeRequest(
      `/api/edge-backend/subscriptions/${id}/provisioning/${reqId}/complete`,
      {
        method: "POST",
        body: JSON.stringify(body ?? {}),
      },
    ),

  advanceSubscriptionProvisioningAfterPaid: (id: string) =>
    edgeRequest(
      `/api/edge-backend/subscriptions/${id}/provisioning/advance-after-paid`,
      { method: "POST", body: JSON.stringify({}) },
    ),

  processProvisioningJobs: (body?: { limit?: number }) =>
    edgeRequest("/api/edge-backend/provisioning-jobs/process", {
      method: "POST",
      body: JSON.stringify(body ?? {}),
    }),

  listProvisioningJobsBySubscription: (subscriptionId: string) =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/provisioning-jobs/by-subscription/${subscriptionId}`,
    ),

  listSubscriptionBillingCoordination: (id: string) =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/subscriptions/${id}/billing-coordination`,
    ),

  listSubscriptionProvisioning: (id: string) =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/subscriptions/${id}/provisioning`,
    ),

  listSubscriptionSuspensions: (id: string) =>
    edgeRequest<unknown[]>(`/api/edge-backend/subscriptions/${id}/suspensions`),

  listSubscriptionCancellations: (id: string) =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/subscriptions/${id}/cancellations`,
    ),

  approveSubscriptionChange: (
    id: string,
    changeId: string,
    body?: { decisionNote?: string },
  ) =>
    edgeRequest(
      `/api/edge-backend/subscriptions/${id}/changes/${changeId}/approve`,
      {
        method: "POST",
        body: JSON.stringify(body ?? {}),
      },
    ),

  rejectSubscriptionChange: (
    id: string,
    changeId: string,
    body?: { decisionNote?: string },
  ) =>
    edgeRequest(
      `/api/edge-backend/subscriptions/${id}/changes/${changeId}/reject`,
      {
        method: "POST",
        body: JSON.stringify(body ?? {}),
      },
    ),

  scheduleSubscriptionChange: (
    id: string,
    changeId: string,
    body: { executeAt: string },
  ) =>
    edgeRequest(
      `/api/edge-backend/subscriptions/${id}/changes/${changeId}/schedule`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  processDueScheduledSubscriptionChanges: () =>
    edgeRequest(
      "/api/edge-backend/subscriptions/scheduled-changes/process-due",
      {
        method: "POST",
        body: JSON.stringify({}),
      },
    ),

  listSubscriptionPublications: (id: string) =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/subscriptions/${id}/publications`,
    ),

  reconcileSubscriptionEntitlements: (
    id: string,
    body?: { reason?: string; force?: boolean; remediateBb?: boolean },
  ) =>
    edgeRequest(
      `/api/edge-backend/subscriptions/${id}/entitlements/reconcile`,
      {
        method: "POST",
        body: JSON.stringify(body ?? {}),
      },
    ),

  scanSubscriptionEntitlementDrift: (body?: {
    remediateBb?: boolean;
    limit?: number;
    status?: string;
  }) =>
    edgeRequest(`/api/edge-backend/subscriptions/entitlements/drift-scan`, {
      method: "POST",
      body: JSON.stringify(body ?? {}),
    }),

  listSubscriptionTenantAssociations: (id: string) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}/associations`),

  getActiveSubscriptionTenantAssociation: (id: string) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}/associations/active`),

  bindSubscriptionTenantAssociation: (
    id: string,
    body: {
      productTenantRef: string;
      productTenantId?: string;
      associationType?: string;
      environmentSlot?: string;
      supersedeExisting?: boolean;
    },
  ) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}/associations/bind`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  closeSubscriptionTenantAssociation: (
    id: string,
    body?: { associationId?: string; reason?: string },
  ) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}/associations/close`, {
      method: "POST",
      body: JSON.stringify(body ?? {}),
    }),

  patchSubscription: (
    id: string,
    body: {
      currency?: string;
      billingFrequency?: string;
      correlationId?: string;
      planId?: string;
      packageId?: string;
    },
  ) =>
    edgeRequest(`/api/edge-backend/subscriptions/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  getSubscriptionPolicies: () =>
    edgeRequest<unknown[]>("/api/edge-backend/subscriptions/policies"),

  putSubscriptionPolicy: (
    code: string,
    body: {
      policyType?: string;
      rules?: Record<string, unknown>;
      status?: string;
    },
  ) =>
    edgeRequest(`/api/edge-backend/subscriptions/policies/${code}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  listSubscriptionApprovals: (opts?: { limit?: number; verticalId?: string }) =>
    edgeRequest(
      `/api/edge-backend/subscriptions/approvals${toQuery({
        limit: typeof opts === "number" ? opts : opts?.limit,
        verticalId: typeof opts === "number" ? undefined : opts?.verticalId,
      })}`,
    ),

  // --- P6 Billing ---
  getBillingOverview: (params?: { verticalId?: string }) =>
    edgeRequest(
      `/api/edge-backend/billing/overview${toQuery({ verticalId: params?.verticalId })}`,
    ),

  getBillingAnalytics: (params?: { currency?: string; verticalId?: string }) =>
    edgeRequest(
      `/api/edge-backend/billing/analytics${toQuery({
        currency: params?.currency,
        verticalId: params?.verticalId,
      })}`,
    ),

  listBillingAccounts: (params?: { verticalId?: string }) =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/billing/accounts${toQuery({
        verticalId: params?.verticalId,
      })}`,
    ),

  getBillingAccount: (id: string) =>
    edgeRequest(`/api/edge-backend/billing/accounts/${id}`),

  createBillingAccount: (body: {
    commercialAccountId: string;
    currency?: string;
    paymentTermsDays?: number;
  }) =>
    edgeRequest("/api/edge-backend/billing/accounts", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  createDraftInvoiceFromSubscription: (body: {
    subscriptionId: string;
    periodId?: string | null;
  }) =>
    edgeRequest("/api/edge-backend/billing/invoices/draft-from-subscription", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  previewBillingInvoice: (body: {
    currency: string;
    lines: {
      description: string;
      quantity: string | number;
      unitPrice: string;
      discountAmount?: string;
      taxAmount?: string;
    }[];
    taxLines?: { taxAmount: string }[];
    discountTotal?: string;
  }) =>
    edgeRequest("/api/edge-backend/billing/invoices/preview", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  markOverdueBillingInvoices: () =>
    edgeRequest("/api/edge-backend/billing/invoices/mark-overdue", {
      method: "POST",
      body: JSON.stringify({}),
    }),

  approveBillingInvoice: (id: string) =>
    edgeRequest(`/api/edge-backend/billing/invoices/${id}/approve`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  issueBillingInvoice: (id: string) =>
    edgeRequest(`/api/edge-backend/billing/invoices/${id}/issue`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  voidBillingInvoice: (id: string, body: { reason: string }) =>
    edgeRequest(`/api/edge-backend/billing/invoices/${id}/void`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  createBillingPaymentIntent: (body: {
    billingAccountId: string;
    invoiceId?: string | null;
    amount: string;
    currency: string;
  }) =>
    edgeRequest("/api/edge-backend/billing/payments/intents", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  confirmBillingPaymentIntent: (id: string) =>
    edgeRequest(`/api/edge-backend/billing/payments/intents/${id}/confirm`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  approveBillingRefund: (id: string, body: { requesterId: string }) =>
    edgeRequest(`/api/edge-backend/billing/refunds/${id}/approve`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listBillingInvoices: (params?: {
    billingAccountId?: string;
    status?: string;
    /** Workspace switch scope — factures des abonnements de cette verticale. */
    verticalId?: string;
    limit?: number;
  }) =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/billing/invoices${toQuery({
        billingAccountId: params?.billingAccountId,
        status: params?.status,
        verticalId: params?.verticalId,
        limit: params?.limit,
      })}`,
    ),

  getBillingInvoice: (id: string) =>
    edgeRequest(`/api/edge-backend/billing/invoices/${id}`),

  upsertBillingProfile: (
    accountId: string,
    body: {
      legalName: string;
      tradeName?: string | null;
      country?: string | null;
      currency: string;
      paymentTermsDays: number;
    },
  ) =>
    edgeRequest(`/api/edge-backend/billing/accounts/${accountId}/profiles`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  applyBillingTax: (
    invoiceId: string,
    body?: { country?: string | null; category?: string },
  ) =>
    edgeRequest(`/api/edge-backend/billing/invoices/${invoiceId}/apply-tax`, {
      method: "POST",
      body: JSON.stringify(body ?? {}),
    }),

  createBillingRefund: (body: {
    paymentIntentId: string;
    amount: string;
    currency: string;
    reason?: string | null;
    invoiceId?: string | null;
  }) =>
    edgeRequest("/api/edge-backend/billing/refunds", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listBillingPayments: (params?: {
    billingAccountId?: string;
    status?: string;
    verticalId?: string;
    limit?: number;
  }) =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/billing/payments${toQuery({
        billingAccountId: params?.billingAccountId,
        status: params?.status,
        verticalId: params?.verticalId,
        limit: params?.limit,
      })}`,
    ),

  listCollectionCases: (params?: {
    billingAccountId?: string;
    status?: string;
    verticalId?: string;
  }) =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/billing/collections${toQuery({
        billingAccountId: params?.billingAccountId,
        status: params?.status,
        verticalId: params?.verticalId,
      })}`,
    ),

  openCollectionCase: (body: { billingAccountId: string; invoiceId: string }) =>
    edgeRequest("/api/edge-backend/billing/collections", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  escalateCollectionCase: (id: string) =>
    edgeRequest(`/api/edge-backend/billing/collections/${id}/escalate`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  resolveCollectionCase: (id: string) =>
    edgeRequest(`/api/edge-backend/billing/collections/${id}/resolve`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  applyCollectionDunningPolicy: (id: string) =>
    edgeRequest<{ data: unknown }>(
      `/api/edge-backend/billing/collections/${id}/apply-policy`,
      { method: "POST", body: JSON.stringify({}) },
    ),

  processDunningScan: (body?: { limit?: number }) =>
    edgeRequest<{ data: unknown }>(
      "/api/edge-backend/billing/collections/dunning-scan",
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  dispatchDunningNotification: (
    id: string,
    body?: {
      channel?: string;
      templateRef?: string | null;
      toEmail?: string | null;
    },
  ) =>
    edgeRequest<{ data: unknown }>(
      `/api/edge-backend/billing/collections/${id}/notify`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  getBillingCashTruth: (params?: {
    currency?: string;
    periodStart?: string;
    periodEnd?: string;
    verticalId?: string;
  }) =>
    edgeRequest<{ data: Record<string, unknown> }>(
      `/api/edge-backend/billing/cash-truth${toQuery({
        currency: params?.currency,
        periodStart: params?.periodStart,
        periodEnd: params?.periodEnd,
        verticalId: params?.verticalId,
      })}`,
    ),

  configureBillingCadence: (body: {
    subscriptionId: string;
    billingFrequency: string;
    setupFeeAmount?: string | number | null;
    nextBillAt?: string | null;
  }) =>
    edgeRequest<{ data: unknown }>("/api/edge-backend/billing/cadence", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listGeoPaymentMethods: (params?: {
    country?: string;
    currency?: string;
    methodType?: string;
  }) =>
    edgeRequest<{ data: Record<string, unknown> }>(
      `/api/edge-backend/billing/geo-payment-methods${toQuery({
        country: params?.country,
        currency: params?.currency,
        methodType: params?.methodType,
      })}`,
    ),

  registerBillingPaymentMethod: (
    billingAccountId: string,
    body: {
      provider: string;
      providerMethodRef: string;
      methodType: string;
      brand?: string | null;
      last4?: string | null;
      country?: string | null;
      currency?: string | null;
      isDefault?: boolean;
    },
  ) =>
    edgeRequest(
      `/api/edge-backend/billing/accounts/${billingAccountId}/payment-methods`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  listBillingRefunds: (params?: { paymentIntentId?: string; limit?: number }) =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/billing/refunds${toQuery({
        paymentIntentId: params?.paymentIntentId,
        limit: params?.limit,
      })}`,
    ),

  createBillingCreditNote: (
    invoiceId: string,
    body: { amount: string; reason: string },
  ) =>
    edgeRequest(
      `/api/edge-backend/billing/invoices/${invoiceId}/credit-notes`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  listBillingCreditNotes: (params?: {
    billingAccountId?: string;
    invoiceId?: string;
    verticalId?: string;
  }) =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/billing/credit-notes${toQuery({
        billingAccountId: params?.billingAccountId,
        invoiceId: params?.invoiceId,
        verticalId: params?.verticalId,
      })}`,
    ),

  runBillingReconciliation: (body: { provider: string }) =>
    edgeRequest("/api/edge-backend/billing/reconciliation/runs", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listBillingReconciliationRuns: () =>
    edgeRequest<unknown[]>("/api/edge-backend/billing/reconciliation/runs"),

  listReconciliationExceptions: (params?: {
    runId?: string;
    status?: string;
  }) =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/billing/reconciliation/exceptions${toQuery({
        runId: params?.runId,
        status: params?.status,
      })}`,
    ),

  resolveReconciliationException: (id: string) =>
    edgeRequest(
      `/api/edge-backend/billing/reconciliation/exceptions/${id}/resolve`,
      { method: "POST", body: JSON.stringify({}) },
    ),

  listBillingPolicies: (policyType?: string) =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/billing/policies${toQuery({ policyType })}`,
    ),

  upsertBillingPolicy: (body: {
    code: string;
    policyType: string;
    rules: Record<string, unknown>;
    status?: string;
  }) =>
    edgeRequest("/api/edge-backend/billing/policies", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listTaxJurisdictions: () =>
    edgeRequest<unknown[]>("/api/edge-backend/billing/tax/jurisdictions"),

  listBillingFxRates: () =>
    edgeRequest<unknown[]>("/api/edge-backend/billing/fx/rates"),

  createBillingFxRate: (body: {
    baseCurrency: string;
    quoteCurrency: string;
    rate: string;
    source?: string;
  }) =>
    edgeRequest("/api/edge-backend/billing/fx/rates", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  convertBillingFx: (body: { amount: string; from: string; to: string }) =>
    edgeRequest("/api/edge-backend/billing/fx/convert", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  ingestProviderTransaction: (body: {
    provider: string;
    providerTxnId: string;
    paymentIntentId?: string | null;
    amount: string;
    currency: string;
    status?: string;
    fees?: string;
  }) =>
    edgeRequest("/api/edge-backend/billing/provider-transactions", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listBillingSettlements: () =>
    edgeRequest<unknown[]>("/api/edge-backend/billing/settlements"),

  createBillingSettlement: (body: {
    provider: string;
    merchantAccount?: string | null;
    settlementDate: string;
    grossAmount: string;
    fees?: string;
    refunds?: string;
    chargebacks?: string;
    netAmount: string;
    currency: string;
    bankReference?: string | null;
  }) =>
    edgeRequest("/api/edge-backend/billing/settlements", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listBillingDisputes: (params?: {
    billingAccountId?: string;
    status?: string;
    verticalId?: string;
  }) =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/billing/disputes${toQuery({
        billingAccountId: params?.billingAccountId,
        status: params?.status,
        verticalId: params?.verticalId,
      })}`,
    ),

  getBillingPortal: (billingAccountId: string) =>
    edgeRequest(`/api/edge-backend/billing/portal/${billingAccountId}`),

  processDueBillingSchedules: () =>
    edgeRequest("/api/edge-backend/billing/schedules/process-due", {
      method: "POST",
      body: JSON.stringify({}),
    }),

  generateBillingExport: (body?: {
    exportType?: string;
    currency?: string;
    periodStart?: string | null;
    periodEnd?: string | null;
  }) =>
    edgeRequest("/api/edge-backend/billing/exports", {
      method: "POST",
      body: JSON.stringify(body ?? { exportType: "FULL" }),
    }),

  listBillingExports: () =>
    edgeRequest<unknown[]>("/api/edge-backend/billing/exports"),

  getBillingExport: (id: string) =>
    edgeRequest<unknown>(`/api/edge-backend/billing/exports/${id}`),

  listBillingAccountJournal: (accountId: string, limit?: number) =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/billing/accounts/${accountId}/journal${toQuery({
        limit,
      })}`,
    ),

  listBillingAccountParties: (accountId: string) =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/billing/accounts/${accountId}/parties`,
    ),

  listBillingAccountPaymentMethods: (accountId: string) =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/billing/accounts/${accountId}/payment-methods`,
    ),

  revokeBillingPaymentMethod: (accountId: string, methodId: string) =>
    edgeRequest(
      `/api/edge-backend/billing/accounts/${accountId}/payment-methods/${methodId}`,
      { method: "DELETE" },
    ),

  getBillingAccountCurrentProfile: (accountId: string) =>
    edgeRequest(
      `/api/edge-backend/billing/accounts/${accountId}/profiles/current`,
    ),

  /** Every billing profile version of an account, newest first. */
  listBillingAccountProfiles: (accountId: string) =>
    edgeRequest<unknown[]>(`/api/edge-backend/billing/accounts/${accountId}/profiles`),

  linkBillingAccountSubscription: (
    accountId: string,
    body: { subscriptionId: string },
  ) =>
    edgeRequest(
      `/api/edge-backend/billing/accounts/${accountId}/subscriptions`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  getBillingCollectionCase: (id: string) =>
    edgeRequest<unknown>(`/api/edge-backend/billing/collections/${id}`),

  recordBillingCollectionDunning: (
    id: string,
    body: { channel: string; templateRef?: string | null },
  ) =>
    edgeRequest(`/api/edge-backend/billing/collections/${id}/dunning`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  resolveBillingDispute: (
    id: string,
    body: { status: string; resolution?: Record<string, unknown> },
  ) =>
    edgeRequest(`/api/edge-backend/billing/disputes/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  listBillingSchedules: (subscriptionId: string) =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/billing/schedules${toQuery({ subscriptionId })}`,
    ),

  createBillingSchedule: (body: {
    subscriptionId: string;
    billingAccountId: string;
    frequency: string;
    nextBillAt?: string | null;
  }) =>
    edgeRequest("/api/edge-backend/billing/schedules", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  createBillingDispute: (body: {
    billingAccountId: string;
    paymentIntentId?: string | null;
    invoiceId?: string | null;
    provider: string;
    amount: string;
    currency: string;
    disputeType?: string;
    providerDisputeId?: string | null;
  }) =>
    edgeRequest("/api/edge-backend/billing/disputes", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  upsertBillingAccountParty: (
    accountId: string,
    body: {
      partyRole: string;
      legalName: string;
      taxId?: string | null;
      country?: string | null;
      email?: string | null;
    },
  ) =>
    edgeRequest(`/api/edge-backend/billing/accounts/${accountId}/parties`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listRevenuePolicies: () =>
    edgeRequest<unknown[]>("/api/edge-backend/billing/revenue-policies"),

  upsertRevenuePolicy: (body: {
    code: string;
    method: "CASH_BASED_NET" | "BILLING_BASED" | "DEFERRED_MANUAL";
    rules?: Record<string, unknown>;
    status?: "ACTIVE" | "INACTIVE";
  }) =>
    edgeRequest("/api/edge-backend/billing/revenue-policies", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  // P7 — Provisioning overview dashboard (state-derived indicators, read-only)
  getProvisioningOverview: (params?: {
    productId?: string;
    environmentSlot?: string;
    from?: string;
    to?: string;
  }) =>
    edgeRequest<ProvisioningOverview>(
      `/api/edge-backend/provisioning/overview${toQuery({
        productId: params?.productId,
        environmentSlot: params?.environmentSlot,
        from: params?.from,
        to: params?.to,
      })}`,
    ),

  // P7 — Tenant provisioning runs (end-to-end saga; the backend executes every step)
  listTenantProvisioningRuns: (params?: {
    status?: string;
    provisioningRequestId?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<TenantProvisioningRun[]>(
      `/api/edge-backend/provisioning/tenant-runs${toQuery({
        status: params?.status,
        provisioningRequestId: params?.provisioningRequestId,
        limit: params?.limit,
        offset: params?.offset,
      })}`,
    ),
  getTenantProvisioningRun: (id: string) =>
    edgeRequest<TenantProvisioningRunDetail>(
      `/api/edge-backend/provisioning/tenant-runs/${encodeURIComponent(id)}`,
    ),
  retryTenantProvisioningRun: (id: string, reason: string) =>
    edgeRequest<TenantProvisioningRun>(
      `/api/edge-backend/provisioning/tenant-runs/${encodeURIComponent(id)}/retry`,
      { method: "POST", body: JSON.stringify({ reason }) },
    ),
  cancelTenantProvisioningRun: (id: string, reason: string) =>
    edgeRequest<TenantProvisioningRun>(
      `/api/edge-backend/provisioning/tenant-runs/${encodeURIComponent(id)}/cancel`,
      { method: "POST", body: JSON.stringify({ reason }) },
    ),

  // P7 — Tenant domains: one subdomain per tenant + custom domains
  listTenantDomains: (params?: { q?: string; limit?: number; offset?: number }) =>
    edgeRequest<TenantDomain[]>(
      `/api/edge-backend/provisioning/tenant-domains${toQuery({ q: params?.q, limit: params?.limit, offset: params?.offset })}`,
    ),
  getTenantDomains: (tenantId: string) =>
    edgeRequest<TenantDomainsDetail>(`/api/edge-backend/provisioning/tenant-domains/tenants/${encodeURIComponent(tenantId)}`),
  addTenantDomain: (tenantId: string, hostname: string) =>
    edgeRequest<TenantDomain>(`/api/edge-backend/provisioning/tenant-domains/tenants/${encodeURIComponent(tenantId)}`, {
      method: "POST",
      body: JSON.stringify({ hostname }),
    }),
  assignTenantSubdomain: (tenantId: string) =>
    edgeRequest<TenantDomain>(`/api/edge-backend/provisioning/tenant-domains/tenants/${encodeURIComponent(tenantId)}/subdomain`, {
      method: "POST",
    }),
  checkTenantDomain: (id: string) =>
    edgeRequest<TenantDomain>(`/api/edge-backend/provisioning/tenant-domains/${encodeURIComponent(id)}/check`, { method: "POST" }),
  makeTenantDomainPrimary: (id: string) =>
    edgeRequest<TenantDomain>(`/api/edge-backend/provisioning/tenant-domains/${encodeURIComponent(id)}/primary`, { method: "POST" }),
  removeTenantDomain: (id: string, reason: string) =>
    edgeRequest<TenantDomain>(`/api/edge-backend/provisioning/tenant-domains/${encodeURIComponent(id)}/remove`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),

  // P7.1 — Provisioning requests (durable authorization foundation; not technical ACTIVE)
  getProvisioningRequestStats: (params?: { verticalId?: string }) =>
    edgeRequest<{
      total: number;
      requested: number;
      accepted: number;
      rejected: number;
      cancelled: number;
      failed: number;
    }>(
      `/api/edge-backend/provisioning-requests/stats${toQuery({
        verticalId: params?.verticalId,
      })}`,
    ),

  listProvisioningRequests: (opts?: {
    status?: string;
    accountId?: string;
    productId?: string;
    /** Workspace switch scope — produits de cette verticale uniquement. */
    verticalId?: string;
    subscriptionId?: string;
    environmentSlot?: string;
    from?: string;
    to?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<{ items: unknown[]; total: number }>(
      `/api/edge-backend/provisioning-requests${toQuery({
        status: opts?.status,
        accountId: opts?.accountId,
        productId: opts?.productId,
        verticalId: opts?.verticalId,
        subscriptionId: opts?.subscriptionId,
        environmentSlot: opts?.environmentSlot,
        from: opts?.from,
        to: opts?.to,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  getProvisioningRequest: (id: string) =>
    edgeRequest(`/api/edge-backend/provisioning-requests/${id}`),

  getProvisioningRequestHistory: (id: string) =>
    edgeRequest<unknown[]>(
      `/api/edge-backend/provisioning-requests/${id}/history`,
    ),

  getProvisioningRequestAuthorization: (id: string) =>
    edgeRequest(`/api/edge-backend/provisioning-requests/${id}/authorization`),

  cancelProvisioningRequest: (id: string, reason: string) =>
    edgeRequest(`/api/edge-backend/provisioning-requests/${id}/cancel`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),

  getProvisioningEventCompatibility: () =>
    edgeRequest("/api/edge-backend/provisioning-requests/event-compatibility"),

  // P7.2 — Product / Platform / Runtime Registry
  listRegistryProducts: (opts?: RegistryListQuery) =>
    edgeRequest<RegistryListPage<ProductRegistryRecord>>(
      `/api/edge-backend/registry/products${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
      })}`,
    ),

  getRegistryProduct: (id: string) =>
    edgeRequest<ProductRegistryRecord>(
      `/api/edge-backend/registry/products/${id}`,
    ),

  createRegistryProduct: (body: CreateProductRegistryInput) =>
    edgeRequest<ProductRegistryRecord>("/api/edge-backend/registry/products", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateRegistryProduct: (id: string, body: UpdateProductRegistryInput) =>
    edgeRequest<ProductRegistryRecord>(
      `/api/edge-backend/registry/products/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      },
    ),

  transitionRegistryProduct: (id: string, body: RegistryTransitionInput) =>
    edgeRequest<ProductRegistryRecord>(
      `/api/edge-backend/registry/products/${id}/transition`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  listRegistryProductVersions: (
    productRegistryId: string,
    opts?: RegistryListQuery,
  ) =>
    edgeRequest<RegistryListPage<ProductTechnicalVersion>>(
      `/api/edge-backend/registry/products/${productRegistryId}/versions${toQuery(
        {
          limit: opts?.limit,
          offset: opts?.offset,
          status: opts?.status,
          q: opts?.q,
        },
      )}`,
    ),

  createRegistryProductVersion: (
    productRegistryId: string,
    body: CreateTechnicalVersionInput,
  ) =>
    edgeRequest<ProductTechnicalVersion>(
      `/api/edge-backend/registry/products/${productRegistryId}/versions`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  transitionRegistryVersion: (id: string, body: RegistryTransitionInput) =>
    edgeRequest<ProductTechnicalVersion>(
      `/api/edge-backend/registry/versions/${id}/transition`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  getRegistryVersion: (id: string) =>
    edgeRequest<ProductTechnicalVersion>(
      `/api/edge-backend/registry/versions/${id}`,
    ),

  /** Draft-only edit: status and certification change through transitions. */
  patchRegistryVersion: (
    id: string,
    body: { availableFrom?: string; supportEndsAt?: string; changeSummary?: string },
  ) =>
    edgeRequest<ProductTechnicalVersion>(`/api/edge-backend/registry/versions/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  listRegistryPlatforms: (opts?: RegistryListQuery) =>
    edgeRequest<RegistryListPage<ProductPlatform>>(
      `/api/edge-backend/registry/platforms${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
      })}`,
    ),

  getRegistryPlatform: (id: string) =>
    edgeRequest<ProductPlatform>(`/api/edge-backend/registry/platforms/${id}`),

  createRegistryPlatform: (body: CreatePlatformInput) =>
    edgeRequest<ProductPlatform>("/api/edge-backend/registry/platforms", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateRegistryPlatform: (id: string, body: UpdatePlatformInput) =>
    edgeRequest<ProductPlatform>(`/api/edge-backend/registry/platforms/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  transitionRegistryPlatform: (id: string, body: RegistryTransitionInput) =>
    edgeRequest<ProductPlatform>(
      `/api/edge-backend/registry/platforms/${id}/transition`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  listRegistryEnvironments: (
    opts?: RegistryListQuery & { platformId?: string },
  ) =>
    edgeRequest<RegistryListPage<RuntimeEnvironment>>(
      `/api/edge-backend/registry/environments${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
        platformId: opts?.platformId,
      })}`,
    ),

  getRegistryEnvironment: (id: string) =>
    edgeRequest<RuntimeEnvironment>(
      `/api/edge-backend/registry/environments/${id}`,
    ),

  createRegistryEnvironment: (body: CreateEnvironmentInput) =>
    edgeRequest<RuntimeEnvironment>("/api/edge-backend/registry/environments", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateRegistryEnvironment: (id: string, body: UpdateEnvironmentInput) =>
    edgeRequest<RuntimeEnvironment>(
      `/api/edge-backend/registry/environments/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      },
    ),

  transitionRegistryEnvironment: (id: string, body: RegistryTransitionInput) =>
    edgeRequest<RuntimeEnvironment>(
      `/api/edge-backend/registry/environments/${id}/transition`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  listRegistryDeploymentProfiles: (opts?: RegistryListQuery) =>
    edgeRequest<RegistryListPage<DeploymentProfile>>(
      `/api/edge-backend/registry/deployment-profiles${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
      })}`,
    ),

  getRegistryDeploymentProfile: (id: string) =>
    edgeRequest<DeploymentProfile>(
      `/api/edge-backend/registry/deployment-profiles/${id}`,
    ),

  updateRegistryDeploymentProfile: (id: string, body: UpdateProfileInput) =>
    edgeRequest<DeploymentProfile>(
      `/api/edge-backend/registry/deployment-profiles/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      },
    ),

  transitionRegistryDeploymentProfile: (
    id: string,
    body: RegistryTransitionInput,
  ) =>
    edgeRequest<DeploymentProfile>(
      `/api/edge-backend/registry/deployment-profiles/${id}/transition`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  listRegistryControlContracts: (
    opts?: RegistryListQuery & { productId?: string; platformId?: string },
  ) =>
    edgeRequest<RegistryListPage<ProductControlContract>>(
      `/api/edge-backend/registry/control-contracts${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
        productId: opts?.productId,
        platformId: opts?.platformId,
      })}`,
    ),

  getRegistryControlContract: (id: string) =>
    edgeRequest<ProductControlContract>(
      `/api/edge-backend/registry/control-contracts/${id}`,
    ),

  createRegistryControlContract: (body: CreateControlContractInput) =>
    edgeRequest<ProductControlContract>(
      "/api/edge-backend/registry/control-contracts",
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  updateRegistryControlContract: (
    id: string,
    body: UpdateControlContractInput,
  ) =>
    edgeRequest<ProductControlContract>(
      `/api/edge-backend/registry/control-contracts/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      },
    ),

  transitionRegistryControlContract: (
    id: string,
    body: RegistryTransitionInput,
  ) =>
    edgeRequest<ProductControlContract>(
      `/api/edge-backend/registry/control-contracts/${id}/transition`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  evaluateRegistryCompatibility: (body: EvaluateCompatibilityInput) =>
    edgeRequest<CompatibilityEvaluation>(
      "/api/edge-backend/registry/compatibility/evaluate",
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  listRegistryCompatibilityEvaluations: (opts?: RegistryListQuery) =>
    edgeRequest<RegistryListPage<CompatibilityEvaluation>>(
      `/api/edge-backend/registry/compatibility/evaluations${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
      })}`,
    ),

  getRegistryCompatibilityEvaluation: (id: string) =>
    edgeRequest<CompatibilityEvaluation>(
      `/api/edge-backend/registry/compatibility/evaluations/${id}`,
    ),

  listRegistryHistory: (
    opts?: RegistryListQuery & {
      resourceType?: string;
      resourceId?: string;
    },
  ) =>
    edgeRequest<RegistryListPage<RegistryHistoryEntry>>(
      `/api/edge-backend/registry/history${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
        resourceType: opts?.resourceType,
        resourceId: opts?.resourceId,
      })}`,
    ),

  // P7.3 — Placement & Capacity
  listPlacementRequests: (opts?: PlacementListQuery) =>
    edgeRequest<PlacementListPage<PlacementRequestRecord>>(
      `/api/edge-backend/placement/requests${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
      })}`,
    ),

  getPlacementRequest: (id: string) =>
    edgeRequest<PlacementRequestRecord>(
      `/api/edge-backend/placement/requests/${id}`,
    ),

  createPlacementRequest: (body: CreatePlacementRequestInput) =>
    edgeRequest<PlacementRequestRecord>(
      "/api/edge-backend/placement/requests",
      {
        method: "POST",
        body: JSON.stringify(body),
        headers: body.idempotencyKey
          ? { "Idempotency-Key": body.idempotencyKey }
          : undefined,
      },
    ),

  evaluatePlacementRequest: (id: string, body?: EvaluatePlacementInput) =>
    edgeRequest<EvaluatePlacementResult>(
      `/api/edge-backend/placement/requests/${id}/evaluate`,
      {
        method: "POST",
        body: JSON.stringify(body ?? {}),
        headers: body?.idempotencyKey
          ? { "Idempotency-Key": body.idempotencyKey }
          : undefined,
      },
    ),

  confirmPlacementRequest: (id: string, body?: ConfirmPlacementInput) =>
    edgeRequest<PlacementDecisionRecord>(
      `/api/edge-backend/placement/requests/${id}/confirm`,
      {
        method: "POST",
        body: JSON.stringify(body ?? {}),
      },
    ),

  cancelPlacementRequest: (id: string, body?: CancelPlacementInput) =>
    edgeRequest<PlacementRequestRecord>(
      `/api/edge-backend/placement/requests/${id}/cancel`,
      {
        method: "POST",
        body: JSON.stringify(body ?? {}),
      },
    ),

  reEvaluatePlacementRequest: (id: string, body: ReEvaluatePlacementInput) =>
    edgeRequest<EvaluatePlacementResult>(
      `/api/edge-backend/placement/requests/${id}/re-evaluate`,
      {
        method: "POST",
        body: JSON.stringify(body),
        headers: { "Idempotency-Key": body.idempotencyKey },
      },
    ),

  getPlacementDecision: (id: string) =>
    edgeRequest<PlacementDecisionRecord>(
      `/api/edge-backend/placement/decisions/${id}`,
    ),

  listPlacementDecisionCandidates: (decisionId: string) =>
    edgeRequest<PlacementCandidateEvaluation[]>(
      `/api/edge-backend/placement/decisions/${decisionId}/candidates`,
    ),

  listPlacementHistory: (opts?: PlacementHistoryQuery) =>
    edgeRequest<PlacementListPage<PlacementHistoryEntry>>(
      `/api/edge-backend/placement/history${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
        resourceType: opts?.resourceType,
        resourceId: opts?.resourceId,
      })}`,
    ),

  listCapacityInventory: (opts?: CapacityInventoryQuery) =>
    edgeRequest<PlacementListPage<CapacityInventoryRecord>>(
      `/api/edge-backend/capacity/inventory${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
        platformId: opts?.platformId,
        environmentId: opts?.environmentId,
        resourceType: opts?.resourceType,
      })}`,
    ),

  upsertCapacityInventory: (body: UpsertCapacityInventoryInput) =>
    edgeRequest<CapacityInventoryRecord>(
      "/api/edge-backend/capacity/inventory",
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  patchCapacityInventory: (id: string, body: PatchCapacityInventoryInput) =>
    edgeRequest<CapacityInventoryRecord>(
      `/api/edge-backend/capacity/inventory/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      },
    ),

  listCapacityReservations: (opts?: CapacityReservationsQuery) =>
    edgeRequest<PlacementListPage<CapacityReservationRecord>>(
      `/api/edge-backend/capacity/reservations${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
        placementRequestId: opts?.placementRequestId,
        environmentId: opts?.environmentId,
      })}`,
    ),

  getCapacityReservation: (id: string) =>
    edgeRequest<CapacityReservationRecord>(
      `/api/edge-backend/capacity/reservations/${id}`,
    ),

  releaseCapacityReservation: (id: string, body: ReleaseReservationInput) =>
    edgeRequest<CapacityReservationRecord>(
      `/api/edge-backend/capacity/reservations/${id}/release`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  expireCapacityReservation: (id: string, body: { expectedVersion: number }) =>
    edgeRequest<CapacityReservationRecord>(
      `/api/edge-backend/capacity/reservations/${id}/expire`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  listPlacementPolicies: (opts?: PlacementListQuery) =>
    edgeRequest<PlacementListPage<PlacementPolicyRecord>>(
      `/api/edge-backend/placement/policies${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
      })}`,
    ),

  createPlacementPolicy: (body: CreatePlacementPolicyInput) =>
    edgeRequest<PlacementPolicyRecord>("/api/edge-backend/placement/policies", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  patchPlacementPolicy: (id: string, body: PatchPlacementPolicyInput) =>
    edgeRequest<PlacementPolicyRecord>(
      `/api/edge-backend/placement/policies/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      },
    ),

  // P7.4 — Workflow Operations
  listWorkflowDefinitions: (opts?: WorkflowListQuery) =>
    edgeRequest<WorkflowListPage<WorkflowDefinitionRecord>>(
      `/api/edge-backend/workflows/definitions${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
      })}`,
    ),

  getWorkflowDefinition: (id: string) =>
    edgeRequest<WorkflowDefinitionRecord>(
      `/api/edge-backend/workflows/definitions/${id}`,
    ),

  createWorkflowDefinition: (body: CreateWorkflowDefinitionInput) =>
    edgeRequest<{
      definition: WorkflowDefinitionRecord;
      version?: { versionNumber?: number };
    }>("/api/edge-backend/workflows/definitions", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  validateWorkflowDefinition: (id: string) =>
    edgeRequest<WorkflowDefinitionRecord>(
      `/api/edge-backend/workflows/definitions/${id}/validate`,
      { method: "POST", body: JSON.stringify({}) },
    ),

  publishWorkflowDefinition: (id: string) =>
    edgeRequest<{
      definition: WorkflowDefinitionRecord;
      version?: { versionNumber?: number };
    }>(`/api/edge-backend/workflows/definitions/${id}/publish`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  deprecateWorkflowDefinition: (id: string, body?: WorkflowReasonInput) =>
    edgeRequest<WorkflowDefinitionRecord>(
      `/api/edge-backend/workflows/definitions/${id}/deprecate`,
      {
        method: "POST",
        body: JSON.stringify(body ?? {}),
      },
    ),

  listWorkflowInstances: (opts?: WorkflowListQuery) =>
    edgeRequest<WorkflowListPage<WorkflowInstanceRecord>>(
      `/api/edge-backend/workflows${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
        verticalId: opts?.verticalId,
        productId: opts?.productId,
        createdAfter: opts?.createdAfter,
      })}`,
    ),

  getWorkflowInstance: (id: string) =>
    edgeRequest<WorkflowInstanceRecord>(`/api/edge-backend/workflows/${id}`),

  createWorkflowInstance: (body: CreateWorkflowInstanceInput) =>
    edgeRequest<WorkflowInstanceRecord>("/api/edge-backend/workflows", {
      method: "POST",
      body: JSON.stringify(body),
      headers: body.idempotencyKey
        ? { "Idempotency-Key": body.idempotencyKey }
        : undefined,
    }),

  listWorkflowHistory: (id: string, opts?: WorkflowListQuery) =>
    edgeRequest<WorkflowListPage<WorkflowHistoryEntry>>(
      `/api/edge-backend/workflows/${id}/history${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
      })}`,
    ),

  listWorkflowSteps: (id: string) =>
    edgeRequest<WorkflowStepRecord[] | WorkflowListPage<WorkflowStepRecord>>(
      `/api/edge-backend/workflows/${id}/steps`,
    ),

  listWorkflowAttempts: (id: string) =>
    edgeRequest<
      WorkflowAttemptRecord[] | WorkflowListPage<WorkflowAttemptRecord>
    >(`/api/edge-backend/workflows/${id}/attempts`),

  listWorkflowCheckpoints: (id: string) =>
    edgeRequest<
      WorkflowCheckpointRecord[] | WorkflowListPage<WorkflowCheckpointRecord>
    >(`/api/edge-backend/workflows/${id}/checkpoints`),

  listWorkflowCompensations: (id: string) =>
    edgeRequest<
      | WorkflowCompensationRecord[]
      | WorkflowListPage<WorkflowCompensationRecord>
    >(`/api/edge-backend/workflows/${id}/compensations`),

  startWorkflow: (id: string) =>
    edgeRequest<WorkflowInstanceRecord>(
      `/api/edge-backend/workflows/${id}/start`,
      { method: "POST", body: JSON.stringify({}) },
    ),

  pauseWorkflow: (id: string, body?: WorkflowReasonInput) =>
    edgeRequest<WorkflowInstanceRecord>(
      `/api/edge-backend/workflows/${id}/pause`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  resumeWorkflow: (id: string) =>
    edgeRequest<WorkflowInstanceRecord>(
      `/api/edge-backend/workflows/${id}/resume`,
      { method: "POST", body: JSON.stringify({}) },
    ),

  cancelWorkflow: (id: string, body?: WorkflowReasonInput) =>
    edgeRequest<WorkflowInstanceRecord>(
      `/api/edge-backend/workflows/${id}/cancel`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  retryWorkflow: (id: string, body?: RetryWorkflowInput) =>
    edgeRequest<unknown>(`/api/edge-backend/workflows/${id}/retry`, {
      method: "POST",
      body: JSON.stringify(body ?? {}),
    }),

  reconcileWorkflow: (id: string) =>
    edgeRequest<unknown>(`/api/edge-backend/workflows/${id}/reconcile`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  listWorkflowTasks: (opts?: WorkflowListQuery) =>
    edgeRequest<WorkflowListPage<WorkflowHumanTaskRecord>>(
      `/api/edge-backend/workflow-tasks${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
        workflowId: opts?.workflowId,
        verticalId: opts?.verticalId,
        assignee: opts?.assignee,
        unassignedOnly: opts?.unassignedOnly ? "true" : undefined,
        createdAfter: opts?.createdAfter,
        dueBefore: opts?.dueBefore,
      })}`,
    ),

  getWorkflowTask: (id: string) =>
    edgeRequest<WorkflowHumanTaskRecord>(
      `/api/edge-backend/workflow-tasks/${id}`,
    ),

  assignWorkflowTask: (id: string, body: AssignWorkflowTaskInput) =>
    edgeRequest<WorkflowHumanTaskRecord>(
      `/api/edge-backend/workflow-tasks/${id}/assign`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  approveWorkflowTask: (id: string, body?: DecideWorkflowTaskInput) =>
    edgeRequest<WorkflowHumanTaskRecord>(
      `/api/edge-backend/workflow-tasks/${id}/approve`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  rejectWorkflowTask: (id: string, body: RejectWorkflowTaskInput) =>
    edgeRequest<WorkflowHumanTaskRecord>(
      `/api/edge-backend/workflow-tasks/${id}/reject`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  completeWorkflowTask: (id: string) =>
    edgeRequest<WorkflowHumanTaskRecord>(
      `/api/edge-backend/workflow-tasks/${id}/complete`,
      { method: "POST", body: JSON.stringify({}) },
    ),

  startWorkflowCompensation: (workflowId: string) =>
    edgeRequest(
      `/api/edge-backend/workflows/${workflowId}/compensation/start`,
      {
        method: "POST",
        body: JSON.stringify({}),
      },
    ),

  completeWorkflowCompensation: (workflowId: string) =>
    edgeRequest(
      `/api/edge-backend/workflows/${workflowId}/compensation/complete`,
      { method: "POST", body: JSON.stringify({}) },
    ),

  listWorkflowWorkers: (opts?: WorkflowListQuery) =>
    edgeRequest<WorkflowListPage<WorkflowWorkerRecord>>(
      `/api/edge-backend/workflow-workers${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
      })}`,
    ),

  listWorkflowDeadLetters: (opts?: WorkflowListQuery) =>
    edgeRequest<WorkflowListPage<WorkflowDeadLetterRecord>>(
      `/api/edge-backend/workflows/dead-letters${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
      })}`,
    ),

  // P7.5 — Product Control Integration
  listProductControlEndpoints: (opts?: ProductControlListQuery) =>
    edgeRequest<ProductControlListPage<ProductControlEndpointRecord>>(
      `/api/edge-backend/product-controls/endpoints${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
        productId: opts?.productId,
        platformId: opts?.platformId,
      })}`,
    ),

  getProductControlEndpoint: (id: string) =>
    edgeRequest<ProductControlEndpointRecord>(
      `/api/edge-backend/product-controls/endpoints/${id}`,
    ),

  createProductControlEndpoint: (body: RegisterProductControlEndpointInput) =>
    edgeRequest<ProductControlEndpointRecord>(
      "/api/edge-backend/product-controls/endpoints",
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  patchProductControlEndpoint: (
    id: string,
    body: PatchProductControlEndpointInput,
  ) =>
    edgeRequest<ProductControlEndpointRecord>(
      `/api/edge-backend/product-controls/endpoints/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      },
    ),

  validateProductControlEndpoint: (id: string) =>
    edgeRequest<ProductControlEndpointRecord>(
      `/api/edge-backend/product-controls/endpoints/${id}/validate`,
      { method: "POST", body: JSON.stringify({}) },
    ),

  handshakeProductControlEndpoint: (id: string) =>
    edgeRequest<ProductControlEndpointRecord>(
      `/api/edge-backend/product-controls/endpoints/${id}/handshake`,
      { method: "POST", body: JSON.stringify({}) },
    ),

  discoverProductControlContract: (id: string) =>
    edgeRequest<NegotiatedContractRecord | ProductControlEndpointRecord>(
      `/api/edge-backend/product-controls/endpoints/${id}/discover-contract`,
      { method: "POST", body: JSON.stringify({}) },
    ),

  discoverProductControlCapabilities: (id: string) =>
    edgeRequest<
      | ProductControlCapabilityRecord[]
      | ProductControlListPage<ProductControlCapabilityRecord>
    >(
      `/api/edge-backend/product-controls/endpoints/${id}/discover-capabilities`,
      { method: "POST", body: JSON.stringify({}) },
    ),

  healthCheckProductControlEndpoint: (id: string) =>
    edgeRequest<ProductControlHealthCheckRecord | ProductControlEndpointRecord>(
      `/api/edge-backend/product-controls/endpoints/${id}/health-check`,
      { method: "POST", body: JSON.stringify({}) },
    ),

  quarantineProductControlEndpoint: (
    id: string,
    body: QuarantineProductControlEndpointInput,
  ) =>
    edgeRequest<ProductControlEndpointRecord>(
      `/api/edge-backend/product-controls/endpoints/${id}/quarantine`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  listProductControlEndpointExchanges: (
    id: string,
    opts?: ProductControlListQuery,
  ) =>
    edgeRequest<ProductControlListPage<ControlExchangeRecord>>(
      `/api/edge-backend/product-controls/endpoints/${id}/exchanges${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
      })}`,
    ),

  listProductControlEndpointContracts: (id: string) =>
    edgeRequest<
      | NegotiatedContractRecord[]
      | ProductControlListPage<NegotiatedContractRecord>
    >(`/api/edge-backend/product-controls/endpoints/${id}/contracts`),

  listProductControlEndpointCapabilities: (id: string) =>
    edgeRequest<
      | ProductControlCapabilityRecord[]
      | ProductControlListPage<ProductControlCapabilityRecord>
    >(`/api/edge-backend/product-controls/endpoints/${id}/capabilities`),

  listProductControlEndpointHealthChecks: (
    id: string,
    opts?: ProductControlListQuery,
  ) =>
    edgeRequest<
      | ProductControlHealthCheckRecord[]
      | ProductControlListPage<ProductControlHealthCheckRecord>
    >(
      `/api/edge-backend/product-controls/endpoints/${id}/health-checks${toQuery(
        {
          limit: opts?.limit,
          offset: opts?.offset,
        },
      )}`,
    ),

  listProductControlEndpointHistory: (
    id: string,
    opts?: ProductControlListQuery,
  ) =>
    edgeRequest<ProductControlListPage<ProductControlHistoryEntry>>(
      `/api/edge-backend/product-controls/endpoints/${id}/history${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  listProductControlExchanges: (opts?: ProductControlListQuery) =>
    edgeRequest<ProductControlListPage<ControlExchangeRecord>>(
      `/api/edge-backend/product-controls/exchanges${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
        endpointId: opts?.endpointId,
      })}`,
    ),

  getProductControlExchange: (id: string) =>
    edgeRequest<ControlExchangeRecord>(
      `/api/edge-backend/product-controls/exchanges/${id}`,
    ),

  reconcileProductControlExchange: (id: string) =>
    edgeRequest<ControlExchangeRecord>(
      `/api/edge-backend/product-controls/exchanges/${id}/reconcile`,
      { method: "POST", body: JSON.stringify({}) },
    ),

  listProductControlCredentials: (opts?: ProductControlListQuery) =>
    edgeRequest<ProductControlListPage<CredentialBindingRecord>>(
      `/api/edge-backend/product-controls/credentials${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
        endpointId: opts?.endpointId,
      })}`,
    ),

  // --- P7.6 Infrastructure & Database ---
  listInfrastructureProviders: () =>
    edgeRequest<{ items: InfrastructureProviderRecord[]; total: number }>(
      `/api/edge-backend/infrastructure/providers`,
    ),

  getInfrastructureProvider: (id: string) =>
    edgeRequest<InfrastructureProviderRecord>(
      `/api/edge-backend/infrastructure/providers/${id}`,
    ),

  listInfrastructureResources: (opts?: {
    limit?: number;
    offset?: number;
    status?: string;
    tenantId?: string;
    resourceType?: string;
  }) =>
    edgeRequest<{ items: InfrastructureResourceRecord[]; total: number }>(
      `/api/edge-backend/infrastructure/resources${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        tenantId: opts?.tenantId,
        resourceType: opts?.resourceType,
      })}`,
    ),

  getInfrastructureResource: (id: string) =>
    edgeRequest<InfrastructureResourceRecord>(
      `/api/edge-backend/infrastructure/resources/${id}`,
    ),

  reconcileInfrastructureResource: (
    id: string,
    body?: Record<string, unknown>,
  ) =>
    edgeRequest<InfrastructureResourceRecord>(
      `/api/edge-backend/infrastructure/resources/${id}/reconcile`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  listResourcePlans: (opts?: {
    limit?: number;
    offset?: number;
    status?: string;
    tenantId?: string;
    productId?: string;
  }) =>
    edgeRequest<{ items: ResourcePlanRecord[]; total: number }>(
      `/api/edge-backend/infrastructure/resource-plans${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        tenantId: opts?.tenantId,
        productId: opts?.productId,
      })}`,
    ),

  getResourcePlan: (id: string) =>
    edgeRequest<ResourcePlanRecord>(
      `/api/edge-backend/infrastructure/resource-plans/${id}`,
    ),

  createResourcePlan: (body: Record<string, unknown>) =>
    edgeRequest<ResourcePlanRecord>(
      `/api/edge-backend/infrastructure/resource-plans`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  validateResourcePlan: (id: string, body?: Record<string, unknown>) =>
    edgeRequest<ResourcePlanRecord>(
      `/api/edge-backend/infrastructure/resource-plans/${id}/validate`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  listDatabaseResources: (opts?: {
    limit?: number;
    offset?: number;
    status?: string;
    tenantId?: string;
    engine?: string;
  }) =>
    edgeRequest<{ items: DatabaseResourceRecord[]; total: number }>(
      `/api/edge-backend/databases/resources${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        tenantId: opts?.tenantId,
        engine: opts?.engine,
      })}`,
    ),

  getDatabaseResource: (id: string) =>
    edgeRequest<DatabaseResourceRecord>(
      `/api/edge-backend/databases/resources/${id}`,
    ),

  verifyDatabaseResource: (id: string, body?: Record<string, unknown>) =>
    edgeRequest<DatabaseResourceRecord>(
      `/api/edge-backend/databases/resources/${id}/verify`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  rotateDatabaseCredentials: (id: string, body?: Record<string, unknown>) =>
    edgeRequest<{ credentialRef: string }>(
      `/api/edge-backend/databases/resources/${id}/rotate-credentials`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  listResourceHistory: (id: string, opts?: { limit?: number }) =>
    edgeRequest<{ items: ResourceHistoryRecord[]; total: number }>(
      `/api/edge-backend/resources/${id}/history${toQuery({ limit: opts?.limit })}`,
    ),

  listResourceBackups: (id: string) =>
    edgeRequest<{ items: ResourceBackupRecord[]; total: number }>(
      `/api/edge-backend/resources/${id}/backups`,
    ),

  createResourceBackup: (id: string, body?: Record<string, unknown>) =>
    edgeRequest<ResourceBackupRecord>(
      `/api/edge-backend/resources/${id}/backups`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  deprovisionResource: (id: string, body?: Record<string, unknown>) =>
    edgeRequest<InfrastructureResourceRecord>(
      `/api/edge-backend/resources/${id}/deprovision`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  // --- P7.7 Keycloak Topology & Identity Infrastructure ---
  listKeycloakProviders: () =>
    edgeRequest<{ items: KeycloakProviderRecord[]; total: number }>(
      `/api/edge-backend/keycloak/providers`,
    ),

  getKeycloakProvider: (id: string) =>
    edgeRequest<KeycloakProviderRecord>(
      `/api/edge-backend/keycloak/providers/${id}`,
    ),

  listKeycloakServers: () =>
    edgeRequest<{ items: KeycloakServerRecord[]; total: number }>(
      `/api/edge-backend/keycloak/servers`,
    ),

  getKeycloakServer: (id: string) =>
    edgeRequest<KeycloakServerRecord>(
      `/api/edge-backend/keycloak/servers/${id}`,
    ),

  registerKeycloakServer: (body: {
    providerId: string;
    code: string;
    name: string;
    baseUrl: string;
    adminRealm?: string;
    adminClientId: string;
    adminCredential?: string;
    tlsMode?: string;
    allowPrivateNetwork?: boolean;
    environment?: string;
  }) =>
    edgeRequest<KeycloakServerRecord>(`/api/edge-backend/keycloak/servers`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  discoverKeycloakCapabilities: (
    serverId: string,
    body?: Record<string, unknown>,
  ) =>
    edgeRequest<KeycloakCapabilitiesRecord>(
      `/api/edge-backend/keycloak/servers/${serverId}/capabilities`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  getKeycloakCapabilities: (serverId: string) =>
    edgeRequest<KeycloakCapabilitiesRecord | null>(
      `/api/edge-backend/keycloak/servers/${serverId}/capabilities`,
    ),

  listKeycloakTopologies: (opts?: {
    limit?: number;
    offset?: number;
    tenantId?: string;
    productId?: string;
    status?: string;
    topologyType?: string;
    serverId?: string;
  }) =>
    edgeRequest<{ items: KeycloakTopologyRecord[]; total: number }>(
      `/api/edge-backend/keycloak/topologies${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        tenantId: opts?.tenantId,
        productId: opts?.productId,
        status: opts?.status,
        topologyType: opts?.topologyType,
        serverId: opts?.serverId,
      })}`,
    ),

  getKeycloakTopology: (id: string) =>
    edgeRequest<KeycloakTopologyDetail>(
      `/api/edge-backend/keycloak/topologies/${id}`,
    ),

  createKeycloakTopology: (body: {
    tenantId: string;
    productId: string;
    providerId: string;
    serverId: string;
    topologyType: string;
    subscriptionId?: string;
    placementDecisionId?: string;
    deploymentProfileId?: string;
    runtimeProfileId?: string;
    profileOptions?: Record<string, unknown>;
    provisioningRequestId?: string;
  }) =>
    edgeRequest<KeycloakTopologyRecord>(
      `/api/edge-backend/keycloak/topologies`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  reconcileKeycloakTopology: (id: string, body?: Record<string, unknown>) =>
    edgeRequest<unknown>(
      `/api/edge-backend/keycloak/topologies/${id}/reconcile`,
      {
        method: "POST",
        body: JSON.stringify(body ?? {}),
      },
    ),

  deprovisionKeycloakTopology: (id: string, body: Record<string, unknown>) =>
    edgeRequest<unknown>(
      `/api/edge-backend/keycloak/topologies/${id}/deprovision`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  declareKeycloakClient: (body: Record<string, unknown>) =>
    edgeRequest<unknown>(`/api/edge-backend/keycloak/clients`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listKeycloakEvidence: (topologyId: string, opts?: { limit?: number }) =>
    edgeRequest<{ items: KeycloakEvidenceRecord[]; total: number }>(
      `/api/edge-backend/keycloak/topologies/${topologyId}/evidence${toQuery({
        limit: opts?.limit,
      })}`,
    ),

  listKeycloakHistory: (topologyId: string, opts?: { limit?: number }) =>
    edgeRequest<{ items: KeycloakHistoryRecord[]; total: number }>(
      `/api/edge-backend/keycloak/topologies/${topologyId}/history${toQuery({
        limit: opts?.limit,
      })}`,
    ),

  listKeycloakReconciliations: (
    topologyId: string,
    opts?: { limit?: number },
  ) =>
    edgeRequest<{ items: KeycloakReconciliationRunRecord[]; total: number }>(
      `/api/edge-backend/keycloak/topologies/${topologyId}/reconciliations${toQuery(
        {
          limit: opts?.limit,
        },
      )}`,
    ),

  // --- P7.8 Configuration & Entitlement Deployment ---
  listConfigurationSchemas: (opts?: {
    limit?: number;
    offset?: number;
    status?: string;
    q?: string;
  }) =>
    edgeRequest<ConfigurationListPage<ConfigurationSchemaRecord>>(
      `/api/edge-backend/configuration/schemas${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
      })}`,
    ),

  createConfigurationSchema: (body: {
    code: string;
    name: string;
    description?: string;
    productId?: string;
    schemaVersion?: number;
    jsonSchema: Record<string, unknown>;
    metadata?: Record<string, unknown>;
  }) =>
    edgeRequest<ConfigurationSchemaRecord>(
      `/api/edge-backend/configuration/schemas`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  getConfigurationSchema: (id: string) =>
    edgeRequest<ConfigurationSchemaRecord>(
      `/api/edge-backend/configuration/schemas/${id}`,
    ),

  listConfigurationTemplates: (opts?: {
    limit?: number;
    offset?: number;
    status?: string;
    q?: string;
  }) =>
    edgeRequest<ConfigurationListPage<ConfigurationTemplateRecord>>(
      `/api/edge-backend/configuration/templates${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
      })}`,
    ),

  createConfigurationTemplate: (body: {
    code: string;
    name: string;
    description?: string;
    productId?: string;
    schemaId: string;
    runtimeProfileCode?: string;
    deploymentProfileCode?: string;
    draftPayload: Record<string, unknown>;
    metadata?: Record<string, unknown>;
  }) =>
    edgeRequest<ConfigurationTemplateRecord>(
      `/api/edge-backend/configuration/templates`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  publishConfigurationTemplate: (
    id: string,
    body: { expectedVersion: number; versionNumber?: number },
  ) =>
    edgeRequest<ConfigurationTemplateRecord>(
      `/api/edge-backend/configuration/templates/${id}/publish`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  getConfigurationTemplate: (id: string) =>
    edgeRequest<ConfigurationTemplateRecord>(
      `/api/edge-backend/configuration/templates/${id}`,
    ),

  listConfigurationBundles: (opts?: {
    limit?: number;
    offset?: number;
    status?: string;
    q?: string;
  }) =>
    edgeRequest<ConfigurationListPage<ConfigurationBundleRecord>>(
      `/api/edge-backend/configuration/bundles${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
      })}`,
    ),

  createConfigurationBundle: (body: {
    code: string;
    name: string;
    description?: string;
    productId?: string;
    templateRefs: Array<{ templateId: string; versionNumber: number }>;
    dependencyRefs?: string[];
    payload?: Record<string, unknown>;
    rolloutPolicy?: Record<string, unknown>;
    metadata?: Record<string, unknown>;
  }) =>
    edgeRequest<ConfigurationBundleRecord>(
      `/api/edge-backend/configuration/bundles`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  publishConfigurationBundle: (
    id: string,
    body: { expectedVersion: number; versionNumber?: number },
  ) =>
    edgeRequest<ConfigurationBundleRecord>(
      `/api/edge-backend/configuration/bundles/${id}/publish`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  getConfigurationBundle: (id: string) =>
    edgeRequest<ConfigurationBundleRecord>(
      `/api/edge-backend/configuration/bundles/${id}`,
    ),

  listTenantConfigurationAssignments: (opts?: {
    tenantId?: string;
    productId?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<ConfigurationListPage<TenantConfigurationAssignmentRecord>>(
      `/api/edge-backend/configuration/assignments${toQuery({
        tenantId: opts?.tenantId,
        productId: opts?.productId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  getTenantConfigurationAssignment: (id: string) =>
    edgeRequest<TenantConfigurationAssignmentDetail | null>(
      `/api/edge-backend/configuration/assignments/${id}`,
    ),

  assignTenantConfiguration: (body: {
    tenantId: string;
    productId: string;
    provisioningRequestId: string;
    bundleId: string;
    bundleVersion: number;
    desiredConfig: Record<string, unknown>;
    grantedEntitlements: {
      capabilities?: Record<string, unknown>;
      featureFlags?: Record<string, unknown>;
      quotas?: Record<string, unknown>;
      limits?: Record<string, unknown>;
    };
    subscriptionId?: string;
    accountId?: string;
    entitlementSnapshotRef?: string;
    entitlementVersion?: string;
    deploymentStrategy?: string;
    metadata?: Record<string, unknown>;
  }) =>
    edgeRequest<TenantConfigurationAssignmentRecord>(
      `/api/edge-backend/configuration/assignments`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  deployTenantConfiguration: (
    id: string,
    body?: {
      idempotencyKey?: string;
      correlationId?: string;
      provisioningRequestId?: string;
    },
  ) =>
    edgeRequest<unknown>(
      `/api/edge-backend/configuration/assignments/${id}/deploy`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  rollbackTenantConfiguration: (
    id: string,
    body?: {
      idempotencyKey?: string;
      correlationId?: string;
      reason?: string;
    },
  ) =>
    edgeRequest<unknown>(
      `/api/edge-backend/configuration/assignments/${id}/rollback`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  listConfigurationDeploymentRuns: (assignmentId: string) =>
    edgeRequest<ConfigurationListPage<ConfigurationDeploymentRunRecord>>(
      `/api/edge-backend/configuration/assignments/${assignmentId}/runs`,
    ),

  listConfigurationEvidence: (assignmentId: string) =>
    edgeRequest<ConfigurationListPage<ConfigurationEvidenceRecord>>(
      `/api/edge-backend/configuration/assignments/${assignmentId}/evidence`,
    ),

  listEntitlementDeployments: (assignmentId: string) =>
    edgeRequest<ConfigurationListPage<EntitlementDeploymentRecord>>(
      `/api/edge-backend/entitlements/assignments/${assignmentId}`,
    ),

  reconcileTenantEntitlements: (
    assignmentId: string,
    body?: {
      idempotencyKey?: string;
      correlationId?: string;
      reason?: string;
    },
  ) =>
    edgeRequest<unknown>(
      `/api/edge-backend/entitlements/assignments/${assignmentId}/reconcile`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  // --- P7.9 Product Experience Provisioning ---
  listExperienceProfiles: (opts?: {
    limit?: number;
    offset?: number;
    status?: string;
    q?: string;
    productId?: string;
  }) =>
    edgeRequest<ExperienceListPage<ExperienceProfile>>(
      `/api/edge-backend/experience/profiles${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
        productId: opts?.productId,
      })}`,
    ),

  createExperienceProfile: (body: {
    code: string;
    name: string;
    description?: string;
    productId?: string;
    compatibleRuntimeCodes?: string[];
    compatibleDeploymentProfileCodes?: string[];
    metadata?: Record<string, unknown>;
  }) =>
    edgeRequest<ExperienceProfile>(`/api/edge-backend/experience/profiles`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  publishExperienceProfile: (id: string, body: { expectedVersion: number }) =>
    edgeRequest<ExperienceProfile>(
      `/api/edge-backend/experience/profiles/${id}/publish`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  getExperienceProfile: (id: string) =>
    edgeRequest<ExperienceProfile>(
      `/api/edge-backend/experience/profiles/${id}`,
    ),

  listExperienceApplications: (opts?: {
    limit?: number;
    offset?: number;
    status?: string;
    q?: string;
    productId?: string;
    experienceProfileId?: string;
  }) =>
    edgeRequest<ExperienceListPage<ExperienceApplication>>(
      `/api/edge-backend/experience/applications${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
        status: opts?.status,
        q: opts?.q,
        productId: opts?.productId,
        experienceProfileId: opts?.experienceProfileId,
      })}`,
    ),

  createExperienceApplication: (body: {
    code: string;
    name: string;
    description?: string;
    productId?: string;
    applicationKind: string;
    experienceProfileId?: string;
    draftManifest: Record<string, unknown>;
    productVersion?: string;
    runtimeVersion?: string;
    apiCompatibilityVersion?: string;
    deploymentProfileCode?: string;
    configurationBundleCode?: string;
    entitlementSnapshotVersion?: string;
    metadata?: Record<string, unknown>;
  }) =>
    edgeRequest<ExperienceApplication>(
      `/api/edge-backend/experience/applications`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  publishExperienceApplication: (
    id: string,
    body: { expectedVersion: number; versionNumber?: number },
  ) =>
    edgeRequest<ExperienceApplication>(
      `/api/edge-backend/experience/applications/${id}/publish`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  getExperienceApplication: (id: string) =>
    edgeRequest<ExperienceApplication>(
      `/api/edge-backend/experience/applications/${id}`,
    ),

  updateExperienceApplication: (
    id: string,
    body: {
      name?: string;
      description?: string | null;
      productId?: string | null;
      applicationKind?: string;
      experienceProfileId?: string | null;
      metadata?: Record<string, unknown>;
      replaceMetadata?: boolean;
      expectedVersion?: number;
    },
  ) =>
    edgeRequest<ExperienceApplication>(
      `/api/edge-backend/experience/applications/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      },
    ),

  listTenantExperienceAssignments: (opts?: {
    tenantId?: string;
    productId?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<ExperienceListPage<TenantExperienceAssignment>>(
      `/api/edge-backend/experience/assignments${toQuery({
        tenantId: opts?.tenantId,
        productId: opts?.productId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  getTenantExperienceAssignment: (id: string) =>
    edgeRequest<TenantExperienceAssignmentDetail | null>(
      `/api/edge-backend/experience/assignments/${id}`,
    ),

  assignTenantExperience: (body: {
    tenantId: string;
    productId: string;
    provisioningRequestId: string;
    experienceProfileId?: string;
    desiredManifest: Record<string, unknown>;
    subscriptionId?: string;
    accountId?: string;
    metadata?: Record<string, unknown>;
  }) =>
    edgeRequest<TenantExperienceAssignment>(
      `/api/edge-backend/experience/assignments`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  provisionTenantExperience: (
    id: string,
    body?: {
      idempotencyKey?: string;
      correlationId?: string;
      provisioningRequestId?: string;
    },
  ) =>
    edgeRequest<unknown>(
      `/api/edge-backend/experience/assignments/${id}/provision`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  deactivateTenantExperience: (
    id: string,
    body?: {
      idempotencyKey?: string;
      correlationId?: string;
      provisioningRequestId?: string;
    },
  ) =>
    edgeRequest<unknown>(
      `/api/edge-backend/experience/assignments/${id}/deactivate`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  listExperienceDeploymentRuns: (assignmentId: string) =>
    edgeRequest<ExperienceListPage<ExperienceDeploymentRun>>(
      `/api/edge-backend/experience/assignments/${assignmentId}/runs`,
    ),

  listExperienceEvidence: (assignmentId: string) =>
    edgeRequest<ExperienceListPage<ExperienceEvidence>>(
      `/api/edge-backend/experience/assignments/${assignmentId}/evidence`,
    ),

  listExperienceDomains: (assignmentId: string) =>
    edgeRequest<ExperienceListPage<ExperienceDomainBinding>>(
      `/api/edge-backend/experience/assignments/${assignmentId}/domains`,
    ),

  createExperienceDomain: (body: {
    assignmentId: string;
    hostname: string;
    domainKind?: "SUBDOMAIN" | "CUSTOM";
  }) =>
    edgeRequest<ExperienceDomainBinding>(
      `/api/edge-backend/experience/domains`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  // --- P7.10 Technical Readiness & Activation ---
  listActivationEvaluations: (opts?: {
    tenantId?: string;
    productId?: string;
    status?: string;
    provisioningRequestId?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<ActivationListPage<TenantReadinessEvaluation>>(
      `/api/edge-backend/activation/evaluations${toQuery({
        tenantId: opts?.tenantId,
        productId: opts?.productId,
        status: opts?.status,
        provisioningRequestId: opts?.provisioningRequestId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  getActivationEvaluation: (id: string) =>
    edgeRequest<ReadinessEvaluationDetail | null>(
      `/api/edge-backend/activation/evaluations/${id}`,
    ),

  createActivationEvaluation: (body: {
    tenantId: string;
    productId: string;
    provisioningRequestId: string;
    subscriptionId?: string;
    accountId?: string;
    metadata?: Record<string, unknown>;
  }) =>
    edgeRequest<TenantReadinessEvaluation>(
      `/api/edge-backend/activation/evaluations`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  evaluateActivationEvaluation: (
    id: string,
    body?: {
      idempotencyKey?: string;
      correlationId?: string;
      provisioningRequestId?: string;
      activationRecordId?: string;
    },
  ) =>
    edgeRequest<unknown>(
      `/api/edge-backend/activation/evaluations/${id}/evaluate`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  listActivationRecords: (opts?: {
    tenantId?: string;
    productId?: string;
    status?: string;
    provisioningRequestId?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<ActivationListPage<ActivationRecord>>(
      `/api/edge-backend/activation/records${toQuery({
        tenantId: opts?.tenantId,
        productId: opts?.productId,
        status: opts?.status,
        provisioningRequestId: opts?.provisioningRequestId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  getActivationRecord: (id: string) =>
    edgeRequest<ActivationRecordDetail | null>(
      `/api/edge-backend/activation/records/${id}`,
    ),

  createActivationRecord: (body: {
    tenantId: string;
    productId: string;
    provisioningRequestId: string;
    readinessEvaluationId?: string;
    subscriptionId?: string;
    accountId?: string;
    metadata?: Record<string, unknown>;
  }) =>
    edgeRequest<ActivationRecord>(`/api/edge-backend/activation/records`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  evaluateActivationRecord: (
    id: string,
    body?: {
      idempotencyKey?: string;
      correlationId?: string;
      provisioningRequestId?: string;
    },
  ) =>
    edgeRequest<unknown>(
      `/api/edge-backend/activation/records/${id}/evaluate`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  activateActivationRecord: (
    id: string,
    body?: {
      idempotencyKey?: string;
      correlationId?: string;
      provisioningRequestId?: string;
    },
  ) =>
    edgeRequest<unknown>(
      `/api/edge-backend/activation/records/${id}/activate`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  listActivationRuns: (recordId: string) =>
    edgeRequest<ActivationListPage<ActivationRun>>(
      `/api/edge-backend/activation/records/${recordId}/runs`,
    ),

  listActivationEvidence: (recordId: string) =>
    edgeRequest<ActivationListPage<ActivationEvidence>>(
      `/api/edge-backend/activation/records/${recordId}/evidence`,
    ),

  // --- P7.11 Tenant Technical Lifecycle ---
  listLifecycleRecords: (opts?: {
    tenantId?: string;
    productId?: string;
    status?: string;
    activationRecordId?: string;
    provisioningRequestId?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<LifecycleListPage<TenantLifecycleRecord>>(
      `/api/edge-backend/lifecycle/records${toQuery({
        tenantId: opts?.tenantId,
        productId: opts?.productId,
        status: opts?.status,
        activationRecordId: opts?.activationRecordId,
        provisioningRequestId: opts?.provisioningRequestId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  getLifecycleRecord: (id: string) =>
    edgeRequest<LifecycleRecordDetail | null>(
      `/api/edge-backend/lifecycle/records/${id}`,
    ),

  createLifecycleRecord: (body: {
    activationRecordId: string;
    retentionPolicyRef?: string;
    exportEvidenceRef?: string;
    metadata?: Record<string, unknown>;
  }) =>
    edgeRequest<TenantLifecycleRecord>(`/api/edge-backend/lifecycle/records`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  suspendLifecycleRecord: (
    id: string,
    body?: {
      idempotencyKey?: string;
      correlationId?: string;
      provisioningRequestId?: string;
      reason?: string;
    },
  ) =>
    edgeRequest<unknown>(`/api/edge-backend/lifecycle/records/${id}/suspend`, {
      method: "POST",
      body: JSON.stringify(body ?? {}),
    }),

  resumeLifecycleRecord: (
    id: string,
    body?: {
      idempotencyKey?: string;
      correlationId?: string;
      provisioningRequestId?: string;
      reason?: string;
    },
  ) =>
    edgeRequest<unknown>(`/api/edge-backend/lifecycle/records/${id}/resume`, {
      method: "POST",
      body: JSON.stringify(body ?? {}),
    }),

  deprovisionLifecycleRecord: (
    id: string,
    body: {
      authorized: true;
      confirmed: true;
      reason: string;
      idempotencyKey?: string;
      correlationId?: string;
      provisioningRequestId?: string;
      exportEvidenceRef?: string;
    },
  ) =>
    edgeRequest<unknown>(
      `/api/edge-backend/lifecycle/records/${id}/deprovision`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  listLifecycleRuns: (recordId: string) =>
    edgeRequest<LifecycleListPage<LifecycleRun>>(
      `/api/edge-backend/lifecycle/records/${recordId}/runs`,
    ),

  listLifecycleEvidence: (recordId: string) =>
    edgeRequest<LifecycleListPage<LifecycleEvidence>>(
      `/api/edge-backend/lifecycle/records/${recordId}/evidence`,
    ),

  // --- RGOM-E11 Partner opportunities ---
  registerPartnerOpportunity: (body: {
    partnerCode: string;
    accountName: string;
    territoryCode?: string | null;
    productSegment?: string | null;
    estimatedMrr?: number | null;
    conflictWindowDays?: number;
    notes?: string | null;
    metadata?: Record<string, unknown>;
  }) =>
    edgeRequest<{ data: Record<string, unknown> }>(
      "/api/edge-backend/partners/opportunities",
      { method: "POST", body: JSON.stringify(body) },
    ),

  listPartnerOpportunities: (params?: {
    partnerCode?: string;
    status?: string;
    limit?: number;
  }) =>
    edgeRequest<{ data: { items: unknown[]; total: number } }>(
      `/api/edge-backend/partners/opportunities${toQuery({
        partnerCode: params?.partnerCode,
        status: params?.status,
        limit: params?.limit,
      })}`,
    ),

  transitionPartnerOpportunity: (id: string, body: { status: string }) =>
    edgeRequest<{ data: Record<string, unknown> }>(
      `/api/edge-backend/partners/opportunities/${encodeURIComponent(id)}/transition`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  // --- RGOM-E9 Customer Success ---
  // edgeRequest already wraps JSON `data` → do not nest another `{ data: ... }` here.
  listAhaMoments: (segment?: "RETAIL_PHARMACY" | "WHOLESALE" | "RESTAURANT") =>
    edgeRequest<{
      segment: string;
      moments: Array<{
        code: string;
        productSegment: string;
        title: string;
        description: string;
        targetDay: number;
      }>;
    }>(`/api/edge-backend/cs/aha-moments${toQuery({ segment })}`),

  computeCustomerHealthScore: (body: {
    adoptionScore?: number | null;
    ahaCompletionPct?: number | null;
    supportLoadInverseScore?: number | null;
    paymentHealthScore?: number | null;
    delinquent?: boolean;
    suspended?: boolean;
  }) =>
    edgeRequest<Record<string, unknown>>("/api/edge-backend/cs/health-score", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  ingestAdoptionEvent: (body: {
    subscriptionId: string;
    productTenantRef?: string | null;
    eventCode: string;
    occurredAt?: string | null;
    source?: "BB" | "EDGE_OPS" | "MANUAL";
    correlationId?: string | null;
    payload?: Record<string, unknown>;
  }) =>
    edgeRequest<Record<string, unknown>>(
      "/api/edge-backend/cs/adoption-events",
      { method: "POST", body: JSON.stringify(body) },
    ),

  listAdoptionEvents: (params: {
    subscriptionId: string;
    segment?: "RETAIL_PHARMACY" | "WHOLESALE" | "RESTAURANT";
    limit?: number;
  }) =>
    edgeRequest<{
      ahaCompletion?: { completionPct?: number };
      [key: string]: unknown;
    }>(
      `/api/edge-backend/cs/adoption-events${toQuery({
        subscriptionId: params.subscriptionId,
        segment: params.segment,
        limit: params.limit,
      })}`,
    ),

  evaluateExpansionSignals: (body: {
    signals: Array<{
      kind: "ORGS" | "USERS" | "MODULES" | "VOLUME" | "SITES";
      observed: number | null;
      granted: number | null;
      softThresholdRatio?: number;
    }>;
  }) =>
    edgeRequest<{ data: Record<string, unknown> }>(
      "/api/edge-backend/cs/expansion-signals",
      { method: "POST", body: JSON.stringify(body) },
    ),

  computeChurnRisk: (body: {
    healthBand?: "HIGH" | "MID" | "LOW" | "UNKNOWN" | null;
    healthScore?: number | null;
    delinquent?: boolean | null;
    suspended?: boolean | null;
    daysToRenewal?: number | null;
    ahaCompletionPct?: number | null;
  }) =>
    edgeRequest<Record<string, unknown>>("/api/edge-backend/cs/churn-risk", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  // --- P7.12 Onboarding Operations ---
  listOnboardingTemplates: (opts?: {
    status?: string;
    productId?: string;
    q?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<OnboardingListPage<OnboardingTemplate>>(
      `/api/edge-backend/onboarding/templates${toQuery({
        status: opts?.status,
        productId: opts?.productId,
        q: opts?.q,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  getOnboardingTemplate: (id: string) =>
    edgeRequest<OnboardingTemplate | null>(
      `/api/edge-backend/onboarding/templates/${id}`,
    ),

  createOnboardingTemplate: (body: {
    code: string;
    name: string;
    description?: string;
    productId?: string;
    deploymentProfileCode?: string;
    stepPlan?: Array<Record<string, unknown>>;
    slaPolicy?: Record<string, unknown>;
    metadata?: Record<string, unknown>;
  }) =>
    edgeRequest<OnboardingTemplate>(`/api/edge-backend/onboarding/templates`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  publishOnboardingTemplate: (id: string, body: { expectedVersion: number }) =>
    edgeRequest<OnboardingTemplate>(
      `/api/edge-backend/onboarding/templates/${id}/publish`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  listOnboardingJourneys: (opts?: {
    tenantId?: string;
    productId?: string;
    status?: string;
    activationRecordId?: string;
    templateId?: string;
    provisioningRequestId?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<OnboardingListPage<OnboardingJourney>>(
      `/api/edge-backend/onboarding/journeys${toQuery({
        tenantId: opts?.tenantId,
        productId: opts?.productId,
        status: opts?.status,
        activationRecordId: opts?.activationRecordId,
        templateId: opts?.templateId,
        provisioningRequestId: opts?.provisioningRequestId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  getOnboardingJourney: (id: string) =>
    edgeRequest<OnboardingJourneyDetail | null>(
      `/api/edge-backend/onboarding/journeys/${id}`,
    ),

  createOnboardingJourney: (body: {
    activationRecordId: string;
    templateId?: string;
    metadata?: Record<string, unknown>;
  }) =>
    edgeRequest<OnboardingJourney>(`/api/edge-backend/onboarding/journeys`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  startOnboardingJourney: (
    id: string,
    body?: {
      idempotencyKey?: string;
      correlationId?: string;
      provisioningRequestId?: string;
      reason?: string;
    },
  ) =>
    edgeRequest<unknown>(`/api/edge-backend/onboarding/journeys/${id}/start`, {
      method: "POST",
      body: JSON.stringify(body ?? {}),
    }),

  advanceOnboardingJourney: (
    id: string,
    body?: {
      idempotencyKey?: string;
      correlationId?: string;
      provisioningRequestId?: string;
      reason?: string;
      handoverEvidenceRef?: string;
    },
  ) =>
    edgeRequest<unknown>(
      `/api/edge-backend/onboarding/journeys/${id}/advance`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  closeOnboardingJourney: (
    id: string,
    body?: {
      idempotencyKey?: string;
      correlationId?: string;
      provisioningRequestId?: string;
      reason?: string;
    },
  ) =>
    edgeRequest<unknown>(`/api/edge-backend/onboarding/journeys/${id}/close`, {
      method: "POST",
      body: JSON.stringify(body ?? {}),
    }),

  decideOnboardingTask: (
    journeyId: string,
    taskId: string,
    body: {
      decision: "APPROVE" | "REJECT";
      reason?: string;
      idempotencyKey?: string;
      correlationId?: string;
      provisioningRequestId?: string;
    },
  ) =>
    edgeRequest<unknown>(
      `/api/edge-backend/onboarding/journeys/${journeyId}/tasks/${taskId}/decide`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  listOnboardingRuns: (journeyId: string) =>
    edgeRequest<OnboardingListPage<OnboardingRun>>(
      `/api/edge-backend/onboarding/journeys/${journeyId}/runs`,
    ),

  listOnboardingEvidence: (journeyId: string) =>
    edgeRequest<OnboardingListPage<OnboardingEvidence>>(
      `/api/edge-backend/onboarding/journeys/${journeyId}/evidence`,
    ),

  // --- P7.13 Reconciliation & Operational Governance ---
  listReconciliationPolicies: (opts?: {
    status?: string;
    scope?: string;
    q?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<ReconciliationListPage<ReconciliationPolicy>>(
      `/api/edge-backend/reconciliation/policies${toQuery({
        status: opts?.status,
        scope: opts?.scope,
        q: opts?.q,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  getReconciliationPolicy: (id: string) =>
    edgeRequest<ReconciliationPolicy | null>(
      `/api/edge-backend/reconciliation/policies/${id}`,
    ),

  createReconciliationPolicy: (body: {
    code: string;
    name: string;
    description?: string;
    scope?: string;
    autoRemediate?: boolean;
    requireApproval?: boolean;
    rules?: Record<string, unknown>;
    metadata?: Record<string, unknown>;
  }) =>
    edgeRequest<ReconciliationPolicy>(
      `/api/edge-backend/reconciliation/policies`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  listReconciliationRuns: (opts?: {
    tenantId?: string;
    productId?: string;
    status?: string;
    policyId?: string;
    providerCode?: string;
    provisioningRequestId?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<ReconciliationListPage<ReconciliationRun>>(
      `/api/edge-backend/reconciliation/runs${toQuery({
        tenantId: opts?.tenantId,
        productId: opts?.productId,
        status: opts?.status,
        policyId: opts?.policyId,
        providerCode: opts?.providerCode,
        provisioningRequestId: opts?.provisioningRequestId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  getReconciliationRun: (id: string) =>
    edgeRequest<ReconciliationRunDetail | null>(
      `/api/edge-backend/reconciliation/runs/${id}`,
    ),

  createReconciliationRun: (body: {
    tenantId?: string;
    productId?: string;
    providerCode?: string;
    policyId?: string;
    triggerKind?: string;
    provisioningRequestId?: string;
    authorizationRowId?: string;
    authorizationVersion?: number;
    desiredSnapshot?: Record<string, unknown>;
    observedSnapshot?: Record<string, unknown>;
    metadata?: Record<string, unknown>;
    correlationId?: string;
  }) =>
    edgeRequest<ReconciliationRun>(`/api/edge-backend/reconciliation/runs`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  observeReconciliationRun: (
    id: string,
    body?: {
      idempotencyKey?: string;
      correlationId?: string;
      provisioningRequestId?: string;
      desired?: Array<Record<string, unknown>>;
      observed?: Array<Record<string, unknown>>;
      providerUnreachable?: boolean;
      reason?: string;
    },
  ) =>
    edgeRequest<unknown>(
      `/api/edge-backend/reconciliation/runs/${id}/observe`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  remediateReconciliationRun: (
    id: string,
    body?: {
      idempotencyKey?: string;
      correlationId?: string;
      provisioningRequestId?: string;
      findingId?: string;
      remediationId?: string;
      reason?: string;
    },
  ) =>
    edgeRequest<unknown>(
      `/api/edge-backend/reconciliation/runs/${id}/remediate`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  decideReconciliationRemediation: (
    runId: string,
    remediationId: string,
    body: {
      decision: "APPROVE" | "REJECT";
      reason?: string;
      idempotencyKey?: string;
      correlationId?: string;
      provisioningRequestId?: string;
    },
  ) =>
    edgeRequest<unknown>(
      `/api/edge-backend/reconciliation/runs/${runId}/remediations/${remediationId}/decide`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  listReconciliationFindings: (opts?: {
    runId?: string;
    tenantId?: string;
    status?: string;
    observationClass?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<ReconciliationListPage<ReconciliationFinding>>(
      `/api/edge-backend/reconciliation/findings${toQuery({
        runId: opts?.runId,
        tenantId: opts?.tenantId,
        status: opts?.status,
        observationClass: opts?.observationClass,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  quarantineReconciliationFinding: (
    id: string,
    body?: { reason?: string; provisioningRequestId?: string },
  ) =>
    edgeRequest<ReconciliationFinding>(
      `/api/edge-backend/reconciliation/findings/${id}/quarantine`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  createReconciliationWaiver: (body: {
    waiverCode: string;
    reason: string;
    expiresAt: string;
    findingId?: string;
    tenantId?: string;
    productId?: string;
    metadata?: Record<string, unknown>;
  }) =>
    edgeRequest<ReconciliationWaiver>(
      `/api/edge-backend/reconciliation/waivers`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  listReconciliationWaivers: (opts?: {
    findingId?: string;
    tenantId?: string;
    status?: string;
    limit?: number;
  }) =>
    edgeRequest<ReconciliationWaiver[]>(
      `/api/edge-backend/reconciliation/waivers${toQuery({
        findingId: opts?.findingId,
        tenantId: opts?.tenantId,
        status: opts?.status,
        limit: opts?.limit,
      })}`,
    ),

  listReconciliationEvidence: (runId: string, opts?: { limit?: number }) =>
    edgeRequest<ReconciliationEvidence[]>(
      `/api/edge-backend/reconciliation/runs/${runId}/evidence${toQuery({
        limit: opts?.limit,
      })}`,
    ),

  /** Cross-run evidence history (GET /reconciliation/history). */
  listReconciliationHistory: (opts?: {
    runId?: string;
    findingId?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<
      ReconciliationEvidence[] | { items?: ReconciliationEvidence[] }
    >(
      `/api/edge-backend/reconciliation/history${toQuery({
        runId: opts?.runId,
        findingId: opts?.findingId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  // --- P7.14 Connectivity Agent & Edge Agent Registry ---
  listConnectivityAgents: (opts?: {
    status?: string;
    tenantId?: string;
    productId?: string;
    q?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<ConnectivityAgentListPage<ConnectivityAgent>>(
      `/api/edge-backend/agents${toQuery({
        status: opts?.status,
        tenantId: opts?.tenantId,
        productId: opts?.productId,
        q: opts?.q,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  /** Agent history events (GET /agent-history). */
  listConnectivityAgentHistory: (opts?: {
    agentId?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<unknown[] | { items?: unknown[] }>(
      `/api/edge-backend/agent-history${toQuery({
        agentId: opts?.agentId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  getConnectivityAgent: (id: string) =>
    edgeRequest<ConnectivityAgentDetail | null>(
      `/api/edge-backend/agents/${id}`,
    ),

  createConnectivityAgent: (body: {
    agentCode: string;
    displayName: string;
    publicKeyRef: string;
    tenantId?: string;
    productId?: string;
    deploymentProfileCode?: string;
    certificateRef?: string;
    outboundOnly?: boolean;
    provisioningRequestId?: string;
    authorizationRowId?: string;
    authorizationVersion?: number;
    metadata?: Record<string, unknown>;
  }) =>
    edgeRequest<ConnectivityAgent>(`/api/edge-backend/agents`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  registerConnectivityAgent: (
    id: string,
    body?: {
      idempotencyKey?: string;
      correlationId?: string;
      provisioningRequestId?: string;
      reason?: string;
    },
  ) =>
    edgeRequest<unknown>(`/api/edge-backend/agents/${id}/register`, {
      method: "POST",
      body: JSON.stringify(body ?? {}),
    }),

  commandConnectivityAgent: (
    id: string,
    body: {
      commandType: string;
      nonce: string;
      payloadRef?: string;
      signatureRef?: string;
      expiresAt?: string;
      idempotencyKey?: string;
      correlationId?: string;
      provisioningRequestId?: string;
      authorizationRowId?: string;
      authorizationVersion?: number;
      reason?: string;
      metadata?: Record<string, unknown>;
    },
  ) =>
    edgeRequest<unknown>(`/api/edge-backend/agents/${id}/command`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  revokeConnectivityAgent: (
    id: string,
    body?: {
      idempotencyKey?: string;
      correlationId?: string;
      provisioningRequestId?: string;
      reason?: string;
    },
  ) =>
    edgeRequest<unknown>(`/api/edge-backend/agents/${id}/revoke`, {
      method: "POST",
      body: JSON.stringify(body ?? {}),
    }),

  listConnectivityAgentCommands: (
    id: string,
    opts?: { status?: string; limit?: number; offset?: number },
  ) =>
    edgeRequest<ConnectivityAgentListPage<AgentCommand>>(
      `/api/edge-backend/agents/${id}/commands${toQuery({
        status: opts?.status,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  listConnectivityAgentEvidence: (id: string, opts?: { limit?: number }) =>
    edgeRequest<AgentEvidence[]>(
      `/api/edge-backend/agents/${id}/evidence${toQuery({
        limit: opts?.limit,
      })}`,
    ),

  // --- P7.15 Production Certification & Evidence Pack ---
  listCertificationPackages: (opts?: {
    status?: string;
    productId?: string;
    deploymentProfileCode?: string;
    q?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<CertificationListPage<CertificationPackage>>(
      `/api/edge-backend/certification/packages${toQuery({
        status: opts?.status,
        productId: opts?.productId,
        deploymentProfileCode: opts?.deploymentProfileCode,
        q: opts?.q,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  getCertificationPackage: (id: string) =>
    edgeRequest<CertificationPackageDetail | null>(
      `/api/edge-backend/certification/packages/${id}`,
    ),

  createCertificationPackage: (body: {
    code: string;
    name: string;
    description?: string;
    productId?: string;
    deploymentProfileCode?: string;
    scope?: Record<string, unknown>;
    provisioningRequestId?: string;
    authorizationRowId?: string;
    authorizationVersion?: number;
    metadata?: Record<string, unknown>;
  }) =>
    edgeRequest<CertificationPackage>(
      `/api/edge-backend/certification/packages`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  assembleCertificationPackage: (
    id: string,
    body?: {
      idempotencyKey?: string;
      correlationId?: string;
      provisioningRequestId?: string;
      reason?: string;
      includeOptionalAgents?: boolean;
    },
  ) =>
    edgeRequest<unknown>(
      `/api/edge-backend/certification/packages/${id}/assemble`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  certifyCertificationPackage: (
    id: string,
    body?: {
      idempotencyKey?: string;
      correlationId?: string;
      provisioningRequestId?: string;
      reason?: string;
    },
  ) =>
    edgeRequest<unknown>(
      `/api/edge-backend/certification/packages/${id}/certify`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  revokeCertificationPackage: (
    id: string,
    body?: {
      idempotencyKey?: string;
      correlationId?: string;
      provisioningRequestId?: string;
      reason?: string;
    },
  ) =>
    edgeRequest<unknown>(
      `/api/edge-backend/certification/packages/${id}/revoke`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  attachCertificationEvidence: (
    id: string,
    body: {
      evidenceKey: string;
      phaseCode?: string;
      required?: boolean;
      itemStatus?: string;
      sourceRef?: string;
      checksum?: string;
      details?: Record<string, unknown>;
    },
  ) =>
    edgeRequest<CertificationEvidenceItem>(
      `/api/edge-backend/certification/packages/${id}/evidence`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  listCertificationEvidenceItems: (id: string) =>
    edgeRequest<CertificationEvidenceItem[]>(
      `/api/edge-backend/certification/packages/${id}/evidence-items`,
    ),

  listCertificationRuns: (
    id: string,
    opts?: {
      operation?: string;
      outcome?: string;
      limit?: number;
      offset?: number;
    },
  ) =>
    edgeRequest<CertificationListPage<CertificationRun>>(
      `/api/edge-backend/certification/packages/${id}/runs${toQuery({
        operation: opts?.operation,
        outcome: opts?.outcome,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  listCertificationEvidence: (id: string, opts?: { limit?: number }) =>
    edgeRequest<CertificationEvidence[]>(
      `/api/edge-backend/certification/packages/${id}/evidence${toQuery({
        limit: opts?.limit,
      })}`,
    ),

  /** Cross-package evidence history (GET /certification/history). */
  listCertificationHistory: (opts?: {
    packageId?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<CertificationEvidence[] | { items?: CertificationEvidence[] }>(
      `/api/edge-backend/certification/history${toQuery({
        packageId: opts?.packageId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  // --- P8 Tenant Management & Governance ---
  listTenants: (opts?: {
    q?: string;
    productId?: string;
    /** Workspace switch scope — produits de cette verticale uniquement. */
    verticalId?: string;
    accountId?: string;
    subscriptionId?: string;
    region?: string;
    classification?: string;
    administrativeStatus?: string;
    technicalStatus?: string;
    governanceStatus?: string;
    healthStatus?: string;
    riskLevel?: string;
    tagKey?: string;
    tagValue?: string;
    sortBy?: string;
    sortDir?: "asc" | "desc";
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<TenantManagementListPage<TenantRegistryRecord>>(
      `/api/edge-backend/tenants${toQuery({
        q: opts?.q,
        productId: opts?.productId,
        verticalId: opts?.verticalId,
        accountId: opts?.accountId,
        subscriptionId: opts?.subscriptionId,
        region: opts?.region,
        classification: opts?.classification,
        administrativeStatus: opts?.administrativeStatus,
        technicalStatus: opts?.technicalStatus,
        governanceStatus: opts?.governanceStatus,
        healthStatus: opts?.healthStatus,
        riskLevel: opts?.riskLevel,
        tagKey: opts?.tagKey,
        tagValue: opts?.tagValue,
        sortBy: opts?.sortBy,
        sortDir: opts?.sortDir,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  getTenant: (id: string) =>
    edgeRequest<TenantRegistryRecord | null>(`/api/edge-backend/tenants/${id}`),

  getTenant360: (id: string) =>
    edgeRequest<Tenant360Overview | null>(
      `/api/edge-backend/tenants/${id}/360`,
    ),

  getTenantPortfolioAnalytics: (params?: { verticalId?: string }) =>
    edgeRequest<TenantPortfolioMetrics>(
      `/api/edge-backend/tenant-management/analytics/portfolio${toQuery({
        verticalId: params?.verticalId,
      })}`,
    ),

  getTenantsAnalyticsPortfolio: (params?: { verticalId?: string }) =>
    edgeRequest<TenantPortfolioMetrics>(
      `/api/edge-backend/tenants/analytics/portfolio${toQuery({
        verticalId: params?.verticalId,
      })}`,
    ),

  registerTenant: (body: {
    productTenantId: string;
    tenantCode: string;
    displayName: string;
    productId: string;
    tenantSlug?: string;
    productCode?: string;
    accountId?: string;
    subscriptionId?: string;
    classification?: string;
    region?: string;
    metadata?: Record<string, unknown>;
    correlationId?: string;
  }) =>
    edgeRequest<TenantRegistryRecord>(`/api/edge-backend/tenants`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  syncTenantsFromP7: () =>
    edgeRequest<unknown>(`/api/edge-backend/tenants/sync-from-p7`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  updateTenantMetadata: (
    id: string,
    body: {
      expectedVersion: number;
      displayName?: string;
      classification?: string;
      segment?: string | null;
      region?: string | null;
      locale?: string | null;
      timezone?: string | null;
      defaultLanguage?: string | null;
      supportClassification?: string | null;
      deploymentProfile?: string | null;
      environmentClassification?: string;
      metadata?: Record<string, unknown>;
      correlationId?: string;
    },
  ) =>
    edgeRequest<TenantRegistryRecord>(`/api/edge-backend/tenants/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  assignTenantOwner: (
    id: string,
    body: {
      expectedVersion: number;
      internalOwnerId?: string | null;
      operationalTeam?: string | null;
      correlationId?: string;
    },
  ) =>
    edgeRequest<TenantRegistryRecord>(`/api/edge-backend/tenants/${id}/owner`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  addTenantTag: (id: string, body: { tagKey: string; tagValue: string }) =>
    edgeRequest<unknown>(`/api/edge-backend/tenants/${id}/tags`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  removeTenantTag: (id: string, tagKey: string, tagValue: string) =>
    edgeRequest<unknown>(
      `/api/edge-backend/tenants/${id}/tags${toQuery({ tagKey, tagValue })}`,
      { method: "DELETE" },
    ),

  addTenantNote: (id: string, body: { body: string; noteType?: string }) =>
    edgeRequest<unknown>(`/api/edge-backend/tenants/${id}/notes`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listTenantActivity: (
    id: string,
    opts?: { limit?: number; offset?: number },
  ) =>
    edgeRequest<TenantManagementListPage<ActivityEventRecord>>(
      `/api/edge-backend/tenants/${id}/activity${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  requestTenantLifecycle: (
    id: string,
    body: {
      requestType: string;
      justification: string;
      idempotencyKey: string;
      riskAssessment?: string;
      correlationId?: string;
    },
  ) =>
    edgeRequest<LifecycleRequestRecord>(
      `/api/edge-backend/tenants/${id}/lifecycle-requests`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  listTenantLifecycleRequests: (opts?: {
    tenantRegistryId?: string;
    status?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<TenantManagementListPage<LifecycleRequestRecord>>(
      `/api/edge-backend/tenant-management/lifecycle-requests${toQuery({
        tenantRegistryId: opts?.tenantRegistryId,
        status: opts?.status,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  approveTenantLifecycleRequest: (
    id: string,
    body?: { correlationId?: string },
  ) =>
    edgeRequest<LifecycleRequestRecord>(
      `/api/edge-backend/tenant-management/lifecycle-requests/${id}/approve`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  rejectTenantLifecycleRequest: (
    id: string,
    body: { rejectedReason: string; correlationId?: string },
  ) =>
    edgeRequest<LifecycleRequestRecord>(
      `/api/edge-backend/tenant-management/lifecycle-requests/${id}/reject`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  listTenantExceptions: (opts?: {
    tenantRegistryId?: string;
    verticalId?: string;
    status?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<TenantManagementListPage<ExceptionRecord>>(
      `/api/edge-backend/tenant-management/exceptions${toQuery({
        tenantRegistryId: opts?.tenantRegistryId,
        verticalId: opts?.verticalId,
        status: opts?.status,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  requestTenantException: (body: {
    tenantRegistryId: string;
    exceptionType?: string;
    description: string;
    businessJustification: string;
    startsAt: string;
    expiresAt: string;
    idempotencyKey: string;
    riskAssessment?: string;
    scope?: Record<string, unknown>;
    correlationId?: string;
  }) =>
    edgeRequest<ExceptionRecord>(
      `/api/edge-backend/tenant-management/exceptions`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  approveTenantException: (id: string) =>
    edgeRequest<ExceptionRecord>(
      `/api/edge-backend/tenant-management/exceptions/${id}/approve`,
      { method: "POST", body: JSON.stringify({}) },
    ),

  revokeTenantException: (
    id: string,
    body: { revokeReason: string; correlationId?: string },
  ) =>
    edgeRequest<ExceptionRecord>(
      `/api/edge-backend/tenant-management/exceptions/${id}/revoke`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  expireTenantExceptions: () =>
    edgeRequest<unknown>(
      `/api/edge-backend/tenant-management/exceptions/expire-due`,
      { method: "POST", body: JSON.stringify({}) },
    ),

  runTenantReconciliation: (body?: {
    mode?: string;
    dryRun?: boolean;
    correlationId?: string;
  }) =>
    edgeRequest<unknown>(
      `/api/edge-backend/tenant-management/reconciliation/runs`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  listTenantReconciliationFindings: (opts?: {
    tenantRegistryId?: string;
    status?: string;
    runId?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<TenantManagementListPage<ReconciliationFindingRecord>>(
      `/api/edge-backend/tenant-management/reconciliation/findings${toQuery({
        tenantRegistryId: opts?.tenantRegistryId,
        status: opts?.status,
        runId: opts?.runId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  listTenantReconciliationRuns: (opts?: { limit?: number; offset?: number }) =>
    edgeRequest<TenantManagementListPage<ReconciliationRunRecord>>(
      `/api/edge-backend/tenant-management/reconciliation/runs${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  acknowledgeTenantFinding: (
    id: string,
    body?: { note?: string; correlationId?: string },
  ) =>
    edgeRequest<ReconciliationFindingRecord>(
      `/api/edge-backend/tenant-management/reconciliation/findings/${id}/acknowledge`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  listTenantMigrations: (opts?: {
    tenantRegistryId?: string;
    status?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<TenantManagementListPage<MigrationRequestRecord>>(
      `/api/edge-backend/tenant-management/migrations${toQuery({
        tenantRegistryId: opts?.tenantRegistryId,
        status: opts?.status,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  requestTenantMigration: (body: {
    tenantRegistryId: string;
    migrationType: string;
    justification: string;
    idempotencyKey: string;
    impactAssessment?: string;
    compatibilityAssessment?: string;
    dataResidencyReview?: string;
    downtimeAssessment?: string;
    targetRef?: Record<string, unknown>;
    scheduleAt?: string;
    correlationId?: string;
  }) =>
    edgeRequest<MigrationRequestRecord>(
      `/api/edge-backend/tenant-management/migrations`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  approveTenantMigration: (id: string, body?: { correlationId?: string }) =>
    edgeRequest<MigrationRequestRecord>(
      `/api/edge-backend/tenant-management/migrations/${id}/approve`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  rejectTenantMigration: (
    id: string,
    body: { rejectedReason: string; correlationId?: string },
  ) =>
    edgeRequest<MigrationRequestRecord>(
      `/api/edge-backend/tenant-management/migrations/${id}/reject`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  listTenantRecoveries: (opts?: {
    tenantRegistryId?: string;
    status?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<TenantManagementListPage<RecoveryRequestRecord>>(
      `/api/edge-backend/tenant-management/recoveries${toQuery({
        tenantRegistryId: opts?.tenantRegistryId,
        status: opts?.status,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  requestTenantRecovery: (body: {
    tenantRegistryId: string;
    recoveryType: string;
    justification: string;
    idempotencyKey: string;
    priority?: string;
    scope?: Record<string, unknown>;
    backupRef?: string;
    restorePointRef?: string;
    rpoAssessment?: string;
    rtoMeasurement?: string;
    correlationId?: string;
  }) =>
    edgeRequest<RecoveryRequestRecord>(
      `/api/edge-backend/tenant-management/recoveries`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  approveTenantRecovery: (id: string, body?: { correlationId?: string }) =>
    edgeRequest<RecoveryRequestRecord>(
      `/api/edge-backend/tenant-management/recoveries/${id}/approve`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  rejectTenantRecovery: (
    id: string,
    body: { rejectedReason: string; correlationId?: string },
  ) =>
    edgeRequest<RecoveryRequestRecord>(
      `/api/edge-backend/tenant-management/recoveries/${id}/reject`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  listTenantTerminations: (opts?: {
    tenantRegistryId?: string;
    status?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<TenantManagementListPage<TerminationRequestRecord>>(
      `/api/edge-backend/tenant-management/terminations${toQuery({
        tenantRegistryId: opts?.tenantRegistryId,
        status: opts?.status,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  requestTenantTermination: (body: {
    tenantRegistryId: string;
    justification: string;
    idempotencyKey: string;
    dataExportRef?: string;
    graceUntil?: string;
    correlationId?: string;
  }) =>
    edgeRequest<TerminationRequestRecord>(
      `/api/edge-backend/tenant-management/terminations`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  approveTenantTermination: (id: string, body?: { correlationId?: string }) =>
    edgeRequest<TerminationRequestRecord>(
      `/api/edge-backend/tenant-management/terminations/${id}/approve`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  rejectTenantTermination: (
    id: string,
    body: { rejectedReason: string; correlationId?: string },
  ) =>
    edgeRequest<TerminationRequestRecord>(
      `/api/edge-backend/tenant-management/terminations/${id}/reject`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  exportTenants: (opts?: {
    q?: string;
    productId?: string;
    accountId?: string;
    subscriptionId?: string;
    region?: string;
    classification?: string;
    administrativeStatus?: string;
    technicalStatus?: string;
    governanceStatus?: string;
    healthStatus?: string;
    riskLevel?: string;
    tagKey?: string;
    tagValue?: string;
    sortBy?: string;
    sortDir?: "asc" | "desc";
    format?: string;
  }) =>
    edgeRequestText(
      `/api/edge-backend/tenants/export${toQuery({
        q: opts?.q,
        productId: opts?.productId,
        accountId: opts?.accountId,
        subscriptionId: opts?.subscriptionId,
        region: opts?.region,
        classification: opts?.classification,
        administrativeStatus: opts?.administrativeStatus,
        technicalStatus: opts?.technicalStatus,
        governanceStatus: opts?.governanceStatus,
        healthStatus: opts?.healthStatus,
        riskLevel: opts?.riskLevel,
        tagKey: opts?.tagKey,
        tagValue: opts?.tagValue,
        sortBy: opts?.sortBy,
        sortDir: opts?.sortDir,
        format: opts?.format,
      })}`,
    ),

  previewBulkTenantOperation: (body: {
    operationType: "TAG" | "ASSIGN" | "CLASSIFY";
    filter: Record<string, unknown>;
    payload: Record<string, unknown>;
    idempotencyKey: string;
    correlationId?: string;
  }) =>
    edgeRequest<TenantBulkOperationRecord>(
      `/api/edge-backend/tenant-management/bulk/preview`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  executeBulkTenantOperation: (
    id: string,
    body: {
      expectedPreviewCount: number;
      correlationId?: string;
    },
  ) =>
    edgeRequest<TenantBulkOperationRecord>(
      `/api/edge-backend/tenant-management/bulk/${id}/execute`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  listBulkTenantOperations: (opts?: {
    status?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<TenantManagementListPage<TenantBulkOperationRecord>>(
      `/api/edge-backend/tenant-management/bulk${toQuery({
        status: opts?.status,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  recordTenantHealthSnapshot: (
    tenantId: string,
    body: {
      overallStatus?: string;
      indicators?: Record<string, unknown>;
      sourceSystem: string;
      observedAt: string;
      staleAfter: string;
      correlationId?: string;
    },
  ) =>
    edgeRequest<TenantHealthSnapshotRecord>(
      `/api/edge-backend/tenants/${tenantId}/health-snapshots`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  listTenantHealthSnapshots: (
    tenantId: string,
    opts?: { limit?: number; offset?: number },
  ) =>
    edgeRequest<TenantManagementListPage<TenantHealthSnapshotRecord>>(
      `/api/edge-backend/tenants/${tenantId}/health-snapshots${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  evaluateTenantRisk: (
    tenantId: string,
    body?: { correlationId?: string; reviewerId?: string },
  ) =>
    edgeRequest<TenantRiskAssessmentRecord>(
      `/api/edge-backend/tenants/${tenantId}/risk-assessments`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  listTenantRiskAssessments: (
    tenantId: string,
    opts?: { limit?: number; offset?: number },
  ) =>
    edgeRequest<TenantManagementListPage<TenantRiskAssessmentRecord>>(
      `/api/edge-backend/tenants/${tenantId}/risk-assessments${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  updateTenantPolicies: (tenantId: string, body: TenantPoliciesPatch) =>
    edgeRequest<TenantRegistryRecord>(
      `/api/edge-backend/tenants/${tenantId}/policies`,
      { method: "PATCH", body: JSON.stringify(body) },
    ),

  updateTenantLegalHold: (tenantId: string, body: TenantLegalHoldUpdate) =>
    edgeRequest<TenantRegistryRecord>(
      `/api/edge-backend/tenants/${tenantId}/legal-hold`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  authorizeTenantDeprovision: (
    tenantId: string,
    body: AuthorizeTenantDeprovisionBody,
  ) =>
    edgeRequest<TenantRegistryRecord>(
      `/api/edge-backend/tenants/${tenantId}/deprovision-authorization`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  requestTenantLegalHoldChange: (
    tenantId: string,
    body: RequestLegalHoldChangeBody,
  ) =>
    edgeRequest<LegalHoldChangeRequestRecord>(
      `/api/edge-backend/tenants/${tenantId}/legal-hold-requests`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  listTenantLegalHoldChangeRequests: (opts?: {
    tenantRegistryId?: string;
    status?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<TenantManagementListPage<LegalHoldChangeRequestRecord>>(
      `/api/edge-backend/tenant-management/legal-hold-requests${toQuery({
        tenantRegistryId: opts?.tenantRegistryId,
        status: opts?.status,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  approveTenantLegalHoldChangeRequest: (requestId: string) =>
    edgeRequest<{
      request: LegalHoldChangeRequestRecord;
      tenant: TenantRegistryRecord;
    }>(
      `/api/edge-backend/tenant-management/legal-hold-requests/${requestId}/approve`,
      { method: "POST", body: JSON.stringify({}) },
    ),

  rejectTenantLegalHoldChangeRequest: (
    requestId: string,
    body?: { reason?: string },
  ) =>
    edgeRequest<{
      request: LegalHoldChangeRequestRecord;
      tenant?: TenantRegistryRecord;
    }>(
      `/api/edge-backend/tenant-management/legal-hold-requests/${requestId}/reject`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  // --- P9 Platform Operations -------------------------------------------------
  listPlatformServices: (opts?: {
    q?: string;
    category?: string;
    environment?: string;
    observationStatus?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<ServiceCatalogListPage>(
      `/api/edge-backend/operations/services${toQuery({
        q: opts?.q,
        category: opts?.category,
        environment: opts?.environment,
        observationStatus: opts?.observationStatus,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  getPlatformService: (id: string) =>
    edgeRequest<PlatformServiceDetail>(
      `/api/edge-backend/operations/services/${id}`,
    ),

  registerPlatformService: (body: RegisterPlatformServiceBody) =>
    edgeRequest<PlatformServiceRecord>(
      `/api/edge-backend/operations/services`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  updatePlatformService: (id: string, body: UpdatePlatformServiceBody) =>
    edgeRequest<PlatformServiceRecord>(
      `/api/edge-backend/operations/services/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      },
    ),

  addPlatformServiceDependency: (id: string, body: AddServiceDependencyBody) =>
    edgeRequest<ServiceDependencyRecord>(
      `/api/edge-backend/operations/services/${id}/dependencies`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  removePlatformServiceDependency: (
    id: string,
    opts: { dependsOnServiceId: string; dependencyType: string },
  ) =>
    edgeRequest<{ ok: true }>(
      `/api/edge-backend/operations/services/${id}/dependencies${toQuery({
        dependsOnServiceId: opts.dependsOnServiceId,
        dependencyType: opts.dependencyType,
      })}`,
      { method: "DELETE" },
    ),

  getOperationsOverview: (opts?: { verticalId?: string }) =>
    edgeRequest<OperationsOverview>(
      `/api/edge-backend/operations/overview${toQuery({
        verticalId: opts?.verticalId,
      })}`,
    ),

  /** Mandate alias of overview. */
  getOperationsHealth: (opts?: { verticalId?: string }) =>
    edgeRequest<OperationsOverview>(
      `/api/edge-backend/operations/health${toQuery({
        verticalId: opts?.verticalId,
      })}`,
    ),

  /** Live status lights: business backend reachability + per-vertical BB runtime. */
  getRuntimeStatus: () =>
    edgeRequest<RuntimeStatusReport>(
      "/api/edge-backend/platform/runtime-status",
    ),

  recordServiceHealthSnapshot: (body: RecordHealthSnapshotBody) =>
    edgeRequest<unknown>(`/api/edge-backend/operations/health/snapshots`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listOperationalAlerts: (opts?: OperationsListFilter) =>
    edgeRequest<OperationsListPage<OperationalAlertRecord>>(
      `/api/edge-backend/operations/alerts${toQuery({
        status: opts?.status,
        serviceId: opts?.serviceId,
        verticalId: opts?.verticalId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  ingestOperationalAlert: (body: IngestAlertBody) =>
    edgeRequest<IngestAlertResult>(`/api/edge-backend/operations/alerts`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  acknowledgeOperationalAlert: (id: string, body?: AckAlertBody) =>
    edgeRequest<OperationalAlertRecord>(
      `/api/edge-backend/operations/alerts/${id}/acknowledge`,
      {
        method: "POST",
        body: JSON.stringify(body ?? {}),
      },
    ),

  resolveOperationalAlert: (id: string, body?: ResolveAlertBody) =>
    edgeRequest<OperationalAlertRecord>(
      `/api/edge-backend/operations/alerts/${id}/resolve`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  listIncidents: (opts?: OperationsListFilter & { isMajor?: boolean }) =>
    edgeRequest<OperationsListPage<IncidentRecord>>(
      `/api/edge-backend/operations/incidents${toQuery({
        status: opts?.status,
        serviceId: opts?.serviceId,
        verticalId: opts?.verticalId,
        limit: opts?.limit,
        offset: opts?.offset,
        isMajor: opts?.isMajor === undefined ? undefined : opts.isMajor ? 1 : 0,
      })}`,
    ),

  listMajorIncidents: (opts?: OperationsListFilter) =>
    edgeRequest<OperationsListPage<IncidentRecord>>(
      `/api/edge-backend/operations/major-incidents${toQuery({
        status: opts?.status,
        serviceId: opts?.serviceId,
        verticalId: opts?.verticalId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  getIncident: (id: string) =>
    edgeRequest<IncidentRecord>(`/api/edge-backend/operations/incidents/${id}`),

  createIncident: (body: CreateIncidentBody) =>
    edgeRequest<IncidentRecord>(`/api/edge-backend/operations/incidents`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  transitionIncident: (id: string, body: TransitionIncidentBody) =>
    edgeRequest<IncidentRecord>(
      `/api/edge-backend/operations/incidents/${id}/transition`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  declareMajorIncident: (id: string, body?: DeclareMajorIncidentBody) =>
    edgeRequest<IncidentRecord>(
      `/api/edge-backend/operations/incidents/${id}/major`,
      {
        method: "POST",
        body: JSON.stringify(body ?? {}),
      },
    ),

  listProblems: (opts?: OperationsListFilter) =>
    edgeRequest<OperationsListPage<ProblemRecord>>(
      `/api/edge-backend/operations/problems${toQuery({
        status: opts?.status,
        serviceId: opts?.serviceId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  createProblem: (body: CreateProblemBody) =>
    edgeRequest<ProblemRecord>(`/api/edge-backend/operations/problems`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  confirmProblemRootCause: (id: string, body: ConfirmRootCauseBody) =>
    edgeRequest<ProblemRecord>(
      `/api/edge-backend/operations/problems/${id}/root-cause`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  linkProblemIncident: (id: string, body: LinkProblemIncidentBody) =>
    edgeRequest<{ ok: true }>(
      `/api/edge-backend/operations/problems/${id}/incidents`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  listChanges: (opts?: OperationsListFilter) =>
    edgeRequest<OperationsListPage<ChangeRequestRecord>>(
      `/api/edge-backend/operations/changes${toQuery({
        status: opts?.status,
        serviceId: opts?.serviceId,
        verticalId: opts?.verticalId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  /** Real release registry (not change alias). DEPLOYED requires evidence. */
  listReleases: (opts?: OperationsListFilter) =>
    edgeRequest<OperationsListPage<ReleaseRecord>>(
      `/api/edge-backend/operations/releases${toQuery({
        status: opts?.status,
        serviceId: opts?.serviceId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  createRelease: (body: CreateReleaseBody) =>
    edgeRequest<ReleaseRecord>(`/api/edge-backend/operations/releases`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  transitionRelease: (id: string, body: TransitionReleaseBody) =>
    edgeRequest<ReleaseRecord>(
      `/api/edge-backend/operations/releases/${id}/transition`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  createChange: (body: CreateChangeBody) =>
    edgeRequest<ChangeRequestRecord>(`/api/edge-backend/operations/changes`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  submitChange: (id: string, body?: SubmitChangeBody) =>
    edgeRequest<ChangeRequestRecord>(
      `/api/edge-backend/operations/changes/${id}/submit`,
      {
        method: "POST",
        body: JSON.stringify(body ?? {}),
      },
    ),

  approveChange: (id: string, body?: ApproveChangeBody) =>
    edgeRequest<ChangeRequestRecord>(
      `/api/edge-backend/operations/changes/${id}/approve`,
      {
        method: "POST",
        body: JSON.stringify(body ?? {}),
      },
    ),

  rejectChange: (id: string, body: RejectChangeBody) =>
    edgeRequest<ChangeRequestRecord>(
      `/api/edge-backend/operations/changes/${id}/reject`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  listMaintenanceWindows: (opts?: OperationsListFilter) =>
    edgeRequest<OperationsListPage<MaintenanceWindowRecord>>(
      `/api/edge-backend/operations/maintenance${toQuery({
        status: opts?.status,
        serviceId: opts?.serviceId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  createMaintenanceWindow: (body: CreateMaintenanceBody) =>
    edgeRequest<MaintenanceWindowRecord>(
      `/api/edge-backend/operations/maintenance`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  listServiceRequests: (opts?: OperationsListFilter) =>
    edgeRequest<OperationsListPage<ServiceRequestRecord>>(
      `/api/edge-backend/operations/requests${toQuery({
        status: opts?.status,
        serviceId: opts?.serviceId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  createServiceRequest: (body: CreateServiceRequestBody) =>
    edgeRequest<ServiceRequestRecord>(`/api/edge-backend/operations/requests`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listOperationalTasks: (
    opts?: OperationsListFilter & { teamOnly?: boolean },
  ) =>
    edgeRequest<OperationsListPage<OperationalTaskRecord>>(
      `/api/edge-backend/operations/tasks${toQuery({
        status: opts?.status,
        serviceId: opts?.serviceId,
        verticalId: opts?.verticalId,
        limit: opts?.limit,
        offset: opts?.offset,
        teamOnly: opts?.teamOnly ? "true" : undefined,
      })}`,
    ),

  createOperationalTask: (body: CreateOperationalTaskBody) =>
    edgeRequest<OperationalTaskRecord>(`/api/edge-backend/operations/tasks`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listOnCallRotations: (opts?: {
    teamId?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<OperationsListPage<OnCallRotationRecord>>(
      `/api/edge-backend/operations/on-call/rotations${toQuery({
        teamId: opts?.teamId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  createOnCallRotation: (body: CreateOnCallRotationBody) =>
    edgeRequest<OnCallRotationRecord>(
      `/api/edge-backend/operations/on-call/rotations`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  listSloDefinitions: (opts?: {
    serviceId?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<OperationsListPage<SloDefinitionRecord>>(
      `/api/edge-backend/operations/slo${toQuery({
        serviceId: opts?.serviceId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  createSloDefinition: (body: CreateSloBody) =>
    edgeRequest<SloDefinitionRecord>(`/api/edge-backend/operations/slo`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  recordSloMeasurement: (id: string, body: RecordSloMeasurementBody) =>
    edgeRequest<SloMeasurementRecord>(
      `/api/edge-backend/operations/slo/measurements`,
      {
        method: "POST",
        body: JSON.stringify({ ...body, sloId: id }),
      },
    ),

  listCapacityMeasurements: (opts?: {
    serviceId?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<OperationsListPage<CapacityMeasurementRecord>>(
      `/api/edge-backend/operations/capacity${toQuery({
        serviceId: opts?.serviceId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  recordCapacityMeasurement: (body: RecordCapacityBody) =>
    edgeRequest<CapacityMeasurementRecord>(
      `/api/edge-backend/operations/capacity`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  listRecoveryOperations: (opts?: OperationsListFilter) =>
    edgeRequest<OperationsListPage<RecoveryOperationRecord>>(
      `/api/edge-backend/operations/recovery${toQuery({
        status: opts?.status,
        serviceId: opts?.serviceId,
        verticalId: opts?.verticalId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  requestRecoveryOperation: (body: RequestRecoveryBody) =>
    edgeRequest<RecoveryOperationRecord>(
      `/api/edge-backend/operations/recovery`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  verifyRecoveryOperation: (id: string, body: VerifyRecoveryBody) =>
    edgeRequest<RecoveryOperationRecord>(
      `/api/edge-backend/operations/recovery/${id}/verify`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  listNotificationDeliveries: (opts?: OperationsListFilter) =>
    edgeRequest<OperationsListPage<NotificationDeliveryRecord>>(
      `/api/edge-backend/operations/notifications${toQuery({
        status: opts?.status,
        serviceId: opts?.serviceId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  recordNotificationDelivery: (body: RecordNotificationDeliveryBody) =>
    edgeRequest<NotificationDeliveryRecord>(
      `/api/edge-backend/operations/notifications`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  updateNotificationDeliveryStatus: (
    id: string,
    body: UpdateNotificationDeliveryStatusBody,
  ) =>
    edgeRequest<NotificationDeliveryRecord>(
      `/api/edge-backend/operations/notifications/${id}/status`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  connectMonitoringSource: (body: ConnectMonitoringSourceBody) =>
    edgeRequest<MonitoringSourceRecord>(
      `/api/edge-backend/operations/monitoring/sources`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  recordMonitoringProbe: (body: RecordMonitoringProbeBody) =>
    edgeRequest<MonitoringProbeRecord>(
      `/api/edge-backend/operations/monitoring/probes`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  listMonitoringProbes: (opts?: { sourceId?: string; limit?: number }) =>
    edgeRequest<
      OperationsListPage<MonitoringProbeRecord> | MonitoringProbeRecord[]
    >(
      `/api/edge-backend/operations/monitoring/probes${toQuery({
        sourceId: opts?.sourceId,
        limit: opts?.limit,
      })}`,
    ),

  listRunbooks: (opts?: {
    serviceId?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<OperationsListPage<RunbookRecord>>(
      `/api/edge-backend/operations/runbooks${toQuery({
        serviceId: opts?.serviceId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  createRunbook: (body: CreateRunbookBody) =>
    edgeRequest<{ runbook: RunbookRecord } | RunbookRecord>(
      `/api/edge-backend/operations/runbooks`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  listStatusComponents: (opts?: { limit?: number; offset?: number }) =>
    edgeRequest<OperationsListPage<StatusComponentRecord>>(
      `/api/edge-backend/operations/status/components${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  /** Mandate alias of status/components. */
  listStatusPages: (opts?: { limit?: number; offset?: number }) =>
    edgeRequest<OperationsListPage<StatusComponentRecord>>(
      `/api/edge-backend/operations/status-pages${toQuery({
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  publishStatusUpdate: (body: PublishStatusBody) =>
    edgeRequest<StatusPublicationRecord>(
      `/api/edge-backend/operations/status/publications`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  approveStatusPublication: (id: string, body?: ApproveStatusPublicationBody) =>
    edgeRequest<StatusPublicationRecord>(
      `/api/edge-backend/operations/status/publications/${id}/approve`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  listOperationalRisks: (opts?: OperationsListFilter) =>
    edgeRequest<OperationsListPage<OperationalRiskRecord>>(
      `/api/edge-backend/operations/risks${toQuery({
        status: opts?.status,
        serviceId: opts?.serviceId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  createOperationalRisk: (body: CreateOperationalRiskBody) =>
    edgeRequest<OperationalRiskRecord>(`/api/edge-backend/operations/risks`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listOperationalExceptions: (opts?: OperationsListFilter) =>
    edgeRequest<OperationsListPage<OperationalExceptionRecord>>(
      `/api/edge-backend/operations/exceptions${toQuery({
        status: opts?.status,
        verticalId: opts?.verticalId,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  createOperationalException: (body: CreateOperationalExceptionBody) =>
    edgeRequest<OperationalExceptionRecord>(
      `/api/edge-backend/operations/exceptions`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  flagExpiredOperationalExceptions: () =>
    edgeRequest<{ flagged: number } | { count: number } | unknown>(
      `/api/edge-backend/operations/exceptions/flag-expired`,
      { method: "POST", body: JSON.stringify({}) },
    ),

  listAutomations: (opts?: OperationsListFilter) =>
    edgeRequest<OperationsListPage<AutomationDefinitionRecord>>(
      `/api/edge-backend/operations/automation${toQuery({
        status: opts?.status,
        limit: opts?.limit,
        offset: opts?.offset,
      })}`,
    ),

  createAutomation: (body: CreateAutomationBody) =>
    edgeRequest<AutomationDefinitionRecord>(
      `/api/edge-backend/operations/automation`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  requestAutomationExecution: (body: RequestAutomationExecutionBody) =>
    edgeRequest<AutomationExecutionRecord>(
      `/api/edge-backend/operations/automation/executions`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  approveAutomationExecution: (
    id: string,
    body?: ApproveAutomationExecutionBody,
  ) =>
    edgeRequest<AutomationExecutionRecord>(
      `/api/edge-backend/operations/automation/executions/${id}/approve`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  executeAutomation: (id: string, body?: ExecuteAutomationBody) =>
    edgeRequest<AutomationExecutionRecord>(
      `/api/edge-backend/operations/automation/executions/${id}/execute`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  getOperationsAnalytics: (opts?: { verticalId?: string }) =>
    edgeRequest<OperationsAnalytics>(
      `/api/edge-backend/operations/analytics${toQuery({
        verticalId: opts?.verticalId,
      })}`,
    ),

  // --- P10 Acquisition --------------------------------------------------------

  getAcquisitionOverview: (params?: { verticalId?: string }) =>
    edgeRequest<AcquisitionOverview>(
      `/api/edge-backend/acquisition/overview${toQuery({
        verticalId: params?.verticalId,
      })}`,
    ),

  listAcquisitionProducts: (params?: AcquisitionListFilter) =>
    edgeRequest<AcquisitionListPage<ProductPresentation>>(
      `/api/edge-backend/acquisition/products${toQuery({
        status: params?.status,
        productId: params?.productId,
        verticalId: params?.verticalId,
        limit: params?.limit,
        offset: params?.offset,
      })}`,
    ),

  createAcquisitionProduct: (body: CreateProductPresentationBody) =>
    edgeRequest<ProductPresentation>(`/api/edge-backend/acquisition/products`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  createAcquisitionProductContent: (
    presentationId: string,
    body: PublishContentBody,
  ) =>
    edgeRequest<ProductContentVersion>(
      `/api/edge-backend/acquisition/products/${presentationId}/content`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  publishAcquisitionProductContent: (
    presentationId: string,
    versionId: string,
    body?: PublishContentBody,
  ) =>
    edgeRequest<ProductContentVersion>(
      `/api/edge-backend/acquisition/products/${presentationId}/content/${versionId}/publish`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  listAcquisitionPlans: (params?: AcquisitionListFilter) =>
    edgeRequest<AcquisitionListPage<PlanPresentation>>(
      `/api/edge-backend/acquisition/plans${toQuery({
        status: params?.status,
        productPresentationId: params?.productPresentationId,
        verticalId: params?.verticalId,
        limit: params?.limit,
        offset: params?.offset,
      })}`,
    ),

  createAcquisitionPlan: (body: CreatePlanPresentationBody) =>
    edgeRequest<PlanPresentation>(`/api/edge-backend/acquisition/plans`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  publishAcquisitionPlan: (
    planPresentationId: string,
    body?: { correlationId?: string },
  ) =>
    edgeRequest<PlanPresentation>(
      `/api/edge-backend/acquisition/plans/${planPresentationId}/publish`,
      {
        method: "POST",
        body: JSON.stringify(body ?? {}),
      },
    ),

  listAcquisitionSegments: (params?: AcquisitionListFilter) =>
    edgeRequest<AcquisitionListPage<SegmentPresentation>>(
      `/api/edge-backend/acquisition/segments${toQuery({
        status: params?.status,
        productPresentationId: params?.productPresentationId,
        limit: params?.limit,
        offset: params?.offset,
      })}`,
    ),

  createAcquisitionSegment: (body: CreateSegmentPresentationBody) =>
    edgeRequest<SegmentPresentation>(`/api/edge-backend/acquisition/segments`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listAcquisitionProspects: (params?: AcquisitionListFilter) =>
    edgeRequest<AcquisitionListPage<Prospect>>(
      `/api/edge-backend/acquisition/prospects${toQuery({
        status: params?.status,
        productId: params?.productId,
        verticalId: params?.verticalId,
        limit: params?.limit,
        offset: params?.offset,
      })}`,
    ),

  createAcquisitionProspect: (body: CreateProspectBody) =>
    edgeRequest<Prospect>(`/api/edge-backend/acquisition/prospects`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  transitionAcquisitionProspect: (id: string, body: TransitionProspectBody) =>
    edgeRequest<Prospect>(
      `/api/edge-backend/acquisition/prospects/${id}/transition`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  listAcquisitionLeads: (params?: AcquisitionListFilter) =>
    edgeRequest<AcquisitionListPage<AcquisitionLead>>(
      `/api/edge-backend/acquisition/leads${toQuery({
        status: params?.status,
        prospectId: params?.prospectId,
        verticalId: params?.verticalId,
        limit: params?.limit,
        offset: params?.offset,
      })}`,
    ),

  captureAcquisitionLead: (body: CaptureLeadBody) =>
    edgeRequest<AcquisitionLead>(`/api/edge-backend/acquisition/leads`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  promoteAcquisitionLead: (id: string, body?: PromoteLeadBody) =>
    edgeRequest<AcquisitionLead>(
      `/api/edge-backend/acquisition/leads/${id}/promote`,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    ),

  listAcquisitionForms: (params?: AcquisitionListFilter) =>
    edgeRequest<AcquisitionListPage<FormSchema>>(
      `/api/edge-backend/acquisition/forms${toQuery({
        status: params?.status,
        productId: params?.productId,
        verticalId: params?.verticalId,
        limit: params?.limit,
        offset: params?.offset,
      })}`,
    ),

  createAcquisitionForm: (body: CreateFormSchemaBody) =>
    edgeRequest<FormSchema>(`/api/edge-backend/acquisition/forms`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  /** Instantiate a product-owned acquisition contract template as a draft form (not auto-published). */
  createAcquisitionFormFromContract: (body: {
    productId: string;
    contractCode:
      | "pharmacy.retail.v1"
      | "restaurant.hospitality.v1"
      | "retail.commerce.v1"
      | "enterprise.deployment.v1"
      | string;
    code: string;
    name: string;
    correlationId?: string;
  }) =>
    edgeRequest<FormSchema>(
      `/api/edge-backend/acquisition/forms/from-contract`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  createAcquisitionFormVersion: (
    formSchemaId: string,
    body: CreateFormVersionBody,
  ) =>
    edgeRequest<FormVersion>(
      `/api/edge-backend/acquisition/forms/${formSchemaId}/versions`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  publishAcquisitionFormVersion: (
    versionId: string,
    body?: {
      channel?: string;
      publicSlug?: string | null;
      expiresAt?: string;
      metadata?: Record<string, unknown>;
      correlationId?: string;
    },
  ) =>
    edgeRequest<FormVersion>(
      `/api/edge-backend/acquisition/forms/versions/${versionId}/publish`,
      {
        method: "POST",
        body: JSON.stringify(
          body ?? {
            channel: "PUBLIC_WEB",
            publicSlug: `form-${versionId.slice(0, 8)}`,
          },
        ),
      },
    ),

  listAcquisitionFormPublications: (params?: {
    formSchemaId?: string;
    channel?: string;
    status?: string;
  }) =>
    edgeRequest<FormPublication[]>(
      `/api/edge-backend/acquisition/form-publications${toQuery({
        formSchemaId: params?.formSchemaId,
        channel: params?.channel,
        status: params?.status,
      })}`,
    ),

  updateAcquisitionFormPublication: (
    id: string,
    body: {
      publicSlug?: string | null;
      status?: string;
      expiresAt?: string | null;
      metadata?: Record<string, unknown>;
      replaceMetadata?: boolean;
      correlationId?: string;
    },
  ) =>
    edgeRequest<FormPublication>(
      `/api/edge-backend/acquisition/form-publications/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      },
    ),

  listAcquisitionCheckouts: (params?: AcquisitionListFilter) =>
    edgeRequest<AcquisitionListPage<CheckoutSession>>(
      `/api/edge-backend/acquisition/checkout${toQuery({
        status: params?.status,
        prospectId: params?.prospectId,
        verticalId: params?.verticalId,
        limit: params?.limit,
        offset: params?.offset,
      })}`,
    ),

  getAcquisitionCheckout: (id: string) =>
    edgeRequest<CheckoutSession>(
      `/api/edge-backend/acquisition/checkout/${encodeURIComponent(id)}`,
    ),

  listAcquisitionHandoffs: (params?: AcquisitionListFilter) =>
    edgeRequest<AcquisitionListPage<SubscriptionHandoff>>(
      `/api/edge-backend/acquisition/handoffs${toQuery({
        status: params?.status,
        prospectId: params?.prospectId,
        verticalId: params?.verticalId,
        limit: params?.limit,
        offset: params?.offset,
      })}`,
    ),

  listAcquisitionApplications: (params?: AcquisitionListFilter) =>
    edgeRequest<AcquisitionListPage<Application>>(
      `/api/edge-backend/acquisition/applications${toQuery({
        status: params?.status,
        prospectId: params?.prospectId,
        productId: params?.productId,
        verticalId: params?.verticalId,
        limit: params?.limit,
        offset: params?.offset,
      })}`,
    ),

  createAcquisitionApplication: (body: CreateApplicationDraftBody) =>
    edgeRequest<Application>(`/api/edge-backend/acquisition/applications`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  saveAcquisitionApplicationAnswers: (
    id: string,
    body: {
      answers:
        Record<string, unknown> | Array<{ fieldKey: string; value: unknown }>;
      expectedVersion?: number;
      correlationId?: string;
    },
  ) =>
    edgeRequest<Application>(
      `/api/edge-backend/acquisition/applications/${id}/answers`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  submitAcquisitionApplication: (id: string) =>
    edgeRequest<Application>(
      `/api/edge-backend/acquisition/applications/${id}/submit`,
      { method: "POST", body: JSON.stringify({}) },
    ),

  transitionAcquisitionApplication: (
    id: string,
    body: TransitionApplicationBody,
  ) =>
    edgeRequest<Application>(
      `/api/edge-backend/acquisition/applications/${id}/transition`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  requestAcquisitionApplicationInformation: (
    id: string,
    body: RequestInformationBody,
  ) =>
    edgeRequest<Application>(
      `/api/edge-backend/acquisition/applications/${id}/request-information`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  listAcquisitionDocuments: (params?: AcquisitionListFilter) =>
    edgeRequest<AcquisitionListPage<DocumentReference>>(
      `/api/edge-backend/acquisition/documents${toQuery({
        status: params?.status,
        applicationId: params?.applicationId,
        verticalId: params?.verticalId,
        limit: params?.limit,
        offset: params?.offset,
      })}`,
    ),

  registerAcquisitionDocument: (body: RegisterDocumentBody) =>
    edgeRequest<DocumentReference>(`/api/edge-backend/acquisition/documents`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  reviewAcquisitionDocument: (id: string, body: ReviewDocumentBody) =>
    edgeRequest<DocumentReference>(
      `/api/edge-backend/acquisition/documents/${id}/review`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  createAcquisitionDocumentRequirement: (body: {
    code: string;
    name: string;
    documentType: string;
    description?: string | null;
    formSchemaId?: string | null;
    required?: boolean;
    conditionRules?: unknown;
    metadata?: Record<string, unknown>;
    correlationId?: string;
  }) =>
    edgeRequest<DocumentRequirement>(
      `/api/edge-backend/acquisition/document-requirements`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  startAcquisitionQualification: (body: StartQualificationBody) =>
    edgeRequest(`/api/edge-backend/acquisition/qualification/start`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  decideAcquisitionQualification: (
    applicationId: string,
    body: DecideQualificationBody,
  ) =>
    edgeRequest(
      `/api/edge-backend/acquisition/qualification/${applicationId}/decide`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  listAcquisitionQuotations: (params?: AcquisitionListFilter) =>
    edgeRequest<AcquisitionListPage<QuoteRequest>>(
      `/api/edge-backend/acquisition/quotations${toQuery({
        status: params?.status,
        prospectId: params?.prospectId,
        applicationId: params?.applicationId,
        verticalId: params?.verticalId,
        limit: params?.limit,
        offset: params?.offset,
      })}`,
    ),

  createAcquisitionQuotation: (body: CreateQuoteRequestBody) =>
    edgeRequest<QuoteRequest>(`/api/edge-backend/acquisition/quotations`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  attachAcquisitionQuoteReference: (
    quoteRequestId: string,
    body: AttachQuoteReferenceBody,
  ) =>
    edgeRequest<QuoteReference>(
      `/api/edge-backend/acquisition/quotations/${quoteRequestId}/references`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  acceptAcquisitionQuote: (quoteRequestId: string) =>
    edgeRequest<QuoteRequest>(
      `/api/edge-backend/acquisition/quotations/${quoteRequestId}/accept`,
      { method: "POST", body: JSON.stringify({}) },
    ),

  createAcquisitionCheckout: (body: CreateCheckoutBody) =>
    edgeRequest<CheckoutSession>(`/api/edge-backend/acquisition/checkout`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  attachAcquisitionPaymentReference: (
    checkoutSessionId: string,
    body: AttachPaymentBody,
  ) =>
    edgeRequest<CheckoutSession>(
      `/api/edge-backend/acquisition/checkout/${checkoutSessionId}/payment-reference`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  /** P6 orchestration — no card credentials; amount/currency from revalidated terms. */
  initiateAcquisitionPayment: (
    checkoutSessionId: string,
    body: InitiateAcquisitionPaymentBody,
  ) =>
    edgeRequest<{
      checkout?: CheckoutSession;
      paymentIntent?: { id?: string; providerIntentRef?: string | null };
      providerResult?: { status?: string };
      paymentIntentRef?: string;
    }>(
      `/api/edge-backend/acquisition/checkout/${encodeURIComponent(checkoutSessionId)}/initiate-payment`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  recordAcquisitionPaymentResult: (
    checkoutSessionId: string,
    body: RecordPaymentResultBody,
  ) =>
    edgeRequest<CheckoutSession>(
      `/api/edge-backend/acquisition/checkout/${checkoutSessionId}/payment-result`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  revalidateAcquisitionPlanBeforeCheckout: (body: {
    commercialPlanId?: string;
    planPresentationId?: string;
  }) =>
    edgeRequest(`/api/edge-backend/acquisition/checkout/revalidate-plan`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  requestAcquisitionHandoff: (body: RequestHandoffBody) =>
    edgeRequest<SubscriptionHandoff>(`/api/edge-backend/acquisition/handoffs`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  completeAcquisitionHandoff: (id: string, body: CompleteHandoffBody) =>
    edgeRequest<SubscriptionHandoff>(
      `/api/edge-backend/acquisition/handoffs/${id}/complete`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  getAcquisitionJourneyByApplication: (applicationId: string) =>
    edgeRequest<JourneyInstance | null>(
      `/api/edge-backend/acquisition/journeys/${applicationId}`,
    ),

  advanceAcquisitionJourney: (id: string, body: AdvanceJourneyBody) =>
    edgeRequest<JourneyInstance>(
      `/api/edge-backend/acquisition/journeys/${id}/advance`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  getAcquisitionCustomerPortal: (prospectId: string) =>
    edgeRequest<CustomerPortalSnapshot>(
      `/api/edge-backend/acquisition/customer-portal/${prospectId}`,
    ),

  queueAcquisitionCommunication: (body: QueueCommunicationBody) =>
    edgeRequest<AcquisitionCommunication>(
      `/api/edge-backend/acquisition/communications`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  updateAcquisitionCommunicationStatus: (
    id: string,
    body: {
      status: string;
      providerRef?: string | null;
      metadata?: Record<string, unknown>;
      correlationId?: string;
    },
  ) =>
    edgeRequest<AcquisitionCommunication>(
      `/api/edge-backend/acquisition/communications/${id}/status`,
      { method: "PATCH", body: JSON.stringify(body) },
    ),

  recordAcquisitionAnalyticsEvent: (body: RecordAnalyticsBody) =>
    edgeRequest(`/api/edge-backend/acquisition/analytics/events`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  getAcquisitionConversionFunnel: (params?: {
    prospectId?: string;
    verticalId?: string;
    limit?: number;
  }) =>
    edgeRequest<ConversionFunnel>(
      `/api/edge-backend/acquisition/analytics/funnel${toQuery({
        prospectId: params?.prospectId,
        verticalId: params?.verticalId,
        limit: params?.limit,
      })}`,
    ),

  /** Public acquisition — unauthenticated proxy (`/api/acquisition-public`). */
  getPublicAcquisitionProducts: (params?: AcquisitionListFilter) =>
    edgeRequest<AcquisitionListPage<PublicProductDiscoveryItem>>(
      `/api/acquisition-public/products${toQuery({
        limit: params?.limit,
        offset: params?.offset,
      })}`,
    ),

  getPublicAcquisitionProduct: (slug: string) =>
    edgeRequest<PublicProductPage>(
      `/api/acquisition-public/products/${encodeURIComponent(slug)}`,
    ),

  getPublicAcquisitionPlans: (params?: {
    productPresentationId?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<AcquisitionListPage<PlanPresentation>>(
      `/api/acquisition-public/plans${toQuery({
        productPresentationId: params?.productPresentationId,
        limit: params?.limit,
        offset: params?.offset,
      })}`,
    ),

  getPublicAcquisitionForm: (publicSlug: string) =>
    edgeRequest<PublicFormPayload>(
      `/api/acquisition-public/forms/${encodeURIComponent(publicSlug)}`,
    ),

  getPublicAcquisitionCheckout: (id: string) =>
    edgeRequest<{
      id: string;
      status: string;
      applicationId: string | null;
      prospectId: string;
      planPresentationId: string | null;
      commercialPlanId: string | null;
      quoteReferenceId: string | null;
      createdAt: string;
      updatedAt: string;
      note?: string;
    }>(`/api/acquisition-public/checkout/${encodeURIComponent(id)}`),

  getPublicAcquisitionChallenge: () =>
    edgeRequest<{
      challengeId: string;
      challengeToken: string;
      issuedAt: string;
      expiresAt: string;
      operandA: number;
      operandB: number;
      prompt: string;
    }>(`/api/acquisition-public/challenge`),

  getPublicAcquisitionSegments: (params?: AcquisitionListFilter) =>
    edgeRequest<AcquisitionListPage<SegmentPresentation>>(
      `/api/acquisition-public/segments${toQuery({
        productId: params?.productId,
        limit: params?.limit,
        offset: params?.offset,
      })}`,
    ),

  getPublicAcquisitionCatalog: (params?: {
    productId?: string;
    verticalId?: string;
  }) =>
    edgeRequest<{ data: unknown }>(
      `/api/acquisition-public/catalog${toQuery({
        productId: params?.productId,
        verticalId: params?.verticalId,
      })}`,
    ),

  postPublicAcquisitionApplication: (body: Record<string, unknown>) =>
    edgeRequest(`/api/acquisition-public/applications`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  postPublicAcquisitionCheckout: (body: Record<string, unknown>) =>
    edgeRequest(`/api/acquisition-public/checkout`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  postPublicAcquisitionLead: (body: CaptureLeadBody) =>
    edgeRequest<AcquisitionLead>(`/api/acquisition-public/leads`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  postPublicAcquisitionAnalytics: (body: RecordAnalyticsBody) =>
    edgeRequest(`/api/acquisition-public/analytics/events`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  // --- P11 Revenue Operations -------------------------------------------------

  getRevenueOverview: (params?: {
    businessUnitId?: string;
    asOf?: string;
    verticalId?: string;
  }) =>
    edgeRequest<RevenueOverview>(
      `/api/edge-backend/revenue/overview${toQuery({
        businessUnitId: params?.businessUnitId,
        asOf: params?.asOf,
        verticalId: params?.verticalId,
      })}`,
    ),

  getBusinessOverview: (params?: { businessUnitId?: string; asOf?: string }) =>
    edgeRequest<RevenueOverview>(
      `/api/edge-backend/business/overview${toQuery({
        businessUnitId: params?.businessUnitId,
        asOf: params?.asOf,
      })}`,
    ),

  /** Lab adapter readiness (payment / P7 / BB) — no secrets. */
  getLiveCompleteLabStatus: () =>
    edgeRequest<{
      paymentAdapter: string;
      provisioningAdapter: string;
      bbControlConfigured: boolean;
      mode: "LIVE" | "PARTIAL" | "UNAVAILABLE";
      note?: string;
    }>("/api/edge-backend/live-complete/status"),

  listRevenueMetricDefinitions: (params?: {
    status?: string;
    verticalId?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<RevenueListPage<MetricDefinition>>(
      `/api/edge-backend/revenue/metrics/definitions${toQuery({
        status: params?.status,
        verticalId: params?.verticalId,
        limit: params?.limit,
        offset: params?.offset,
      })}`,
    ),

  registerRevenueMetricDefinition: (body: RegisterMetricDefinitionBody) =>
    edgeRequest<MetricDefinition>(
      `/api/edge-backend/revenue/metrics/definitions`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  publishRevenueMetricDefinition: (definitionId: string) =>
    edgeRequest<{
      definition: MetricDefinition;
      version: MetricDefinitionVersion;
    }>(
      `/api/edge-backend/revenue/metrics/definitions/${encodeURIComponent(definitionId)}/publish`,
      { method: "POST", body: JSON.stringify({}) },
    ),

  recordRevenueMetricSnapshot: (body: RecordMetricSnapshotBody) =>
    edgeRequest<MetricSnapshot>(`/api/edge-backend/revenue/metrics/snapshots`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  computeRevenueMrrMovement: (body: ComputeMrrMovementBody) =>
    edgeRequest<ComputeMrrMovementResponse>(
      `/api/edge-backend/revenue/mrr/compute`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  /** INVOICED/COLLECTED/RECEIVABLES from P6 — unpaid never counts as collected. */
  computeRevenueCash: (body: ComputeCashRevenueBody) =>
    edgeRequest<ComputeCashRevenueResponse>(
      `/api/edge-backend/revenue/cash/compute`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    ),

  /** Retention overview — GRR excludes expansion; missing snapshots → UNAVAILABLE. */
  getRevenueRetentionOverview: (params?: {
    businessUnitId?: string;
    cohortId?: string;
    asOf?: string;
    verticalId?: string;
  }) =>
    edgeRequest<RetentionOverview>(
      `/api/edge-backend/revenue/retention${toQuery({
        businessUnitId: params?.businessUnitId,
        cohortId: params?.cohortId,
        asOf: params?.asOf,
        verticalId: params?.verticalId,
      })}`,
    ),

  getRenewalIntelligence: (params?: {
    withinDays?: number;
    limit?: number;
    verticalId?: string;
  }) =>
    edgeRequest(
      `/api/edge-backend/revenue/renewals/intelligence${toQuery({
        withinDays: params?.withinDays,
        limit: params?.limit,
        verticalId: params?.verticalId,
      })}`,
    ),

  listBusinessAlerts: (params?: {
    status?: string;
    verticalId?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest(
      `/api/edge-backend/business/alerts${toQuery({
        status: params?.status,
        verticalId: params?.verticalId,
        limit: params?.limit,
        offset: params?.offset,
      })}`,
    ),

  acknowledgeBusinessAlert: (alertId: string) =>
    edgeRequest(
      `/api/edge-backend/business/alerts/${encodeURIComponent(alertId)}/acknowledge`,
      {
        method: "POST",
        body: JSON.stringify({}),
      },
    ),

  createBusinessAlertPolicy: (body: {
    code: string;
    name: string;
    description?: string;
    metricCode: string;
    businessUnitId?: string;
    verticalId?: string;
    comparator?: string;
    thresholdValue: number;
    severity?: string;
    metadata?: Record<string, unknown>;
  }) =>
    edgeRequest("/api/edge-backend/business/alerts/policies", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  evaluateBusinessAlert: (body: {
    policyId: string;
    observedValue?: number | null;
    asOf?: string;
    title?: string;
    verticalId?: string;
  }) =>
    edgeRequest("/api/edge-backend/business/alerts/evaluate", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  recordRevenueRetentionSnapshot: (body: {
    cohortId: string;
    periodStart: string;
    periodEnd: string;
    asOf?: string;
    startingMrr?: number | null;
    contraction?: number | null;
    churned?: number | null;
    expansion?: number | null;
    reactivation?: number | null;
    includeReactivationInNrr?: boolean;
    currency?: string;
    sourceProvenance?: Record<string, unknown>;
    metadata?: Record<string, unknown>;
  }) =>
    edgeRequest("/api/edge-backend/revenue/retention/snapshots", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listBusinessTargets: (params?: {
    limit?: number;
    offset?: number;
    verticalId?: string;
  }) =>
    edgeRequest(
      `/api/edge-backend/business/targets${toQuery({
        limit: params?.limit,
        offset: params?.offset,
        verticalId: params?.verticalId,
      })}`,
    ),

  createBusinessTarget: (body: {
    code: string;
    name: string;
    metricCode: string;
    periodStart: string;
    periodEnd: string;
    targetValue: number;
    currency: string;
  }) =>
    edgeRequest("/api/edge-backend/business/targets", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listBusinessReports: (params?: {
    limit?: number;
    offset?: number;
    verticalId?: string;
  }) =>
    edgeRequest(
      `/api/edge-backend/business/reports${toQuery({
        limit: params?.limit,
        offset: params?.offset,
        verticalId: params?.verticalId,
      })}`,
    ),

  generateBusinessReport: (body: {
    code: string;
    title: string;
    reportType: string;
    periodStart: string;
    periodEnd: string;
    asOf?: string;
    currency?: string;
    businessUnitId?: string;
    verticalId?: string;
  }) =>
    edgeRequest(`/api/edge-backend/business/reports/generate`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  runRevenueAssuranceScan: (body?: Record<string, unknown>) =>
    edgeRequest(`/api/edge-backend/revenue/assurance/scan`, {
      method: "POST",
      body: JSON.stringify(body ?? {}),
    }),

  createRevenueForecast: (body: CreateRevenueForecastBody) =>
    edgeRequest<RevenueForecast>(`/api/edge-backend/revenue/forecasts`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  listRevenueForecasts: (params?: { verticalId?: string; status?: string }) =>
    edgeRequest<RevenueForecast[]>(
      `/api/edge-backend/revenue/forecasts${toQuery({
        verticalId: params?.verticalId,
        status: params?.status,
      })}`,
    ),

  createRevenueForecastScenario: (
    forecastId: string,
    body: CreateForecastScenarioBody,
  ) =>
    edgeRequest<RevenueForecastScenario>(
      `/api/edge-backend/revenue/forecasts/${encodeURIComponent(forecastId)}/scenarios`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  buildNamedForecastScenarios: (body: { actuals: number[] }) =>
    edgeRequest<{ data: Record<string, unknown> }>(
      `/api/edge-backend/revenue/forecasts/named-scenarios`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  createRevenueLeakageCase: (body: CreateLeakageCaseBody) =>
    edgeRequest<RevenueLeakageCase>(`/api/edge-backend/revenue/leakage-cases`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  transitionRevenueLeakageCase: (
    caseId: string,
    body: TransitionLeakageCaseBody,
  ) =>
    edgeRequest<RevenueLeakageCase>(
      `/api/edge-backend/revenue/leakage-cases/${encodeURIComponent(caseId)}/transition`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  createCommissionPlan: (body: CreateCommissionPlanBody) =>
    edgeRequest<CommissionPlan>(`/api/edge-backend/revenue/commission/plans`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  calculateCommission: (body: CalculateCommissionBody) =>
    edgeRequest<CommissionCalculation>(
      `/api/edge-backend/revenue/commission/calculations`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  approveCommissionCalculation: (
    id: string,
    body: { notes?: string; expectedVersion?: number },
  ) =>
    edgeRequest<CommissionCalculation>(
      `/api/edge-backend/commission/calculations/${encodeURIComponent(id)}/approve`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  listCommissionPlans: () =>
    edgeRequest<CommissionPlansReadPlaceholder>(
      `/api/edge-backend/revenue/commission/plans`,
    ),

  listBusinessAudit: (params?: {
    aggregateType?: string;
    aggregateId?: string;
    eventType?: string;
    limit?: number;
    offset?: number;
  }) =>
    edgeRequest<RevenueListPage<BusinessAuditEvent>>(
      `/api/edge-backend/business/audit${toQuery({
        aggregateType: params?.aggregateType,
        aggregateId: params?.aggregateId,
        eventType: params?.eventType,
        limit: params?.limit,
        offset: params?.offset,
      })}`,
    ),

  appendBusinessAudit: (body: AppendBusinessAuditBody) =>
    edgeRequest<BusinessAuditEvent>(`/api/edge-backend/business/audit`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  computeRevenueChurnRates: (body: {
    periodStart: string;
    periodEnd: string;
    asOf?: string;
    currency?: string;
    businessUnitId?: string;
    startingLogos?: number | null;
    churnedLogos?: number | null;
    startingSubscriptions?: number | null;
    churnedSubscriptions?: number | null;
    persistSnapshots?: boolean;
  }) =>
    edgeRequest(`/api/edge-backend/revenue/churn/compute`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  recordRevenueUnitEconomicsSnapshot: (body: {
    periodStart: string;
    periodEnd: string;
    asOf?: string;
    currency: string;
    businessUnitId?: string;
    acquisitionSpend?: number | null;
    newCustomers?: number | null;
    avgRecurringRevenue?: number | null;
    grossMarginPct?: number | null;
    churnRate?: number | null;
    monthlyContribution?: number | null;
    mirrorMetricSnapshots?: boolean;
    sourceProvenance?: Record<string, unknown>;
    metadata?: Record<string, unknown>;
  }) =>
    edgeRequest(`/api/edge-backend/revenue/unit-economics/snapshots`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  recordRevenueProductProfitabilitySnapshot: (body: {
    productRefId?: string;
    commercialPlanRefId?: string;
    businessUnitId?: string;
    periodStart: string;
    periodEnd: string;
    asOf?: string;
    revenueAmount: number;
    revenueDataQuality?: string;
    directCostAmount?: number | null;
    costDataQuality?: string;
    currency: string;
    mirrorMetricSnapshots?: boolean;
    sourceProvenance?: Record<string, unknown>;
    metadata?: Record<string, unknown>;
  }) =>
    edgeRequest(`/api/edge-backend/revenue/product-profitability/snapshots`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  createBusinessDecision: (body: {
    code: string;
    title: string;
    decisionType?: string;
    rationale?: string;
    relatedReportId?: string;
    metadata?: Record<string, unknown>;
  }) =>
    edgeRequest(`/api/edge-backend/business/decisions`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
};
