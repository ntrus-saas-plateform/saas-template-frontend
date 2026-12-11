export type EdgeAdministrator = {
  id: string;
  email?: string;
  displayName?: string;
  status?: string;
  externalIdentityId?: string;
  preferredLanguage?: string;
  timezone?: string;
  profilePictureRef?: string | null;
  emailVerified?: boolean;
  mfaEnrolled?: boolean;
  lastSuccessfulAccessAt?: string | null;
  lastActivityAt?: string | null;
  identityType?: "HUMAN" | "EXTERNAL" | "SERVICE";
  department?: string | null;
  jobTitle?: string | null;
  phone?: string | null;
  managerAdministratorId?: string | null;
  accountExpiresAt?: string | null;
  administrativeNotes?: string | null;
  suspendedAt?: string | null;
  deactivatedAt?: string | null;
  suspensionReason?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type EdgeAdministratorInvitation = {
  id: string;
  email: string;
  invitedBy: string;
  status: "PENDING" | "ACCEPTED" | "EXPIRED" | "REVOKED" | "CANCELLED" | string;
  canResend: boolean;
  expiresAt: string;
  acceptedAt: string | null;
  verticalIds: string[];
  roleCodes: string[];
  workflowState: string | null;
  deliveryStatus: string | null;
  createdAt: string;
  updatedAt: string;
};

export type EdgeWorkspaceSession = {
  id: string;
  administratorId: string;
  membershipId: string;
  verticalId: string;
  status: "ACTIVE" | "REVOKED" | "EXPIRED" | string;
  expiresAt: string;
  lastRenewedAt: string | null;
  revokedAt: string | null;
  revocationReason: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  deviceName?: string | null;
  lastSeenAt?: string | null;
  createdAt: string;
};

export type EdgeAuditEvent = {
  id: string;
  eventType: string;
  actorId: string | null;
  subjectType: string | null;
  subjectId: string | null;
  verticalId: string | null;
  details: Record<string, unknown>;
  createdAt: string;
};

export type EdgeVertical = {
  id: string;
  code?: string;
  /** Prefer displayName from Edge API; name kept for older payloads. */
  name?: string;
  displayName?: string;
  status?: EdgeVerticalStatus | string;
  slug?: string;
  description?: string | null;
  iconRef?: string | null;
  visualIdentityRef?: string | null;
  imageRef?: string | null;
  themeColors?: Partial<Record<"primary" | "secondary" | "accent", string>>;
  translations?: Partial<
    Record<
      "en" | "fr" | "sw",
      { displayName?: string; description?: string | null }
    >
  >;
  keycloakOrganizationId?: string | null;
  configurationVersion?: number;
  activatedAt?: string | null;
  suspendedAt?: string | null;
  deactivatedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type EdgeClassificationStatus =
  "DRAFT" | "ACTIVE" | "INACTIVE" | "ARCHIVED";

export type EdgeIndustrySector = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  iconRef?: string | null;
  imageRef?: string | null;
  translations?: Partial<
    Record<"en" | "fr" | "sw", { name?: string; description?: string | null }>
  >;
  parentSectorId?: string | null;
  status: EdgeClassificationStatus;
  version: number;
  externalTaxonomy?: string | null;
  externalCode?: string | null;
  metadata?: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
};

export type EdgeBusinessProfileCatalogEntry = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  iconRef?: string | null;
  imageRef?: string | null;
  translations?: Partial<
    Record<"en" | "fr" | "sw", { name?: string; description?: string | null }>
  >;
  status: EdgeClassificationStatus;
  version: number;
  needsReview: boolean;
  metadata?: Record<string, unknown>;
  sectorIds: string[];
  verticalCount: number;
  createdAt?: string;
  updatedAt?: string;
};

export type EdgeVerticalClassification = {
  verticalId: string;
  sectors: Array<{
    sectorId: string;
    isPrimary: boolean;
    needsReview: boolean;
  }>;
  profiles: Array<{
    profileId: string;
    profileTemplateId?: string | null;
    isPrimary: boolean;
    needsReview: boolean;
  }>;
};

export type EdgeVerticalClassificationGroup = {
  id: string;
  code: string;
  name: string;
  translations?: Partial<
    Record<"en" | "fr" | "sw", { name?: string; description?: string | null }>
  >;
  verticalCount: number;
};

export type EdgeClassifiedVertical = {
  id: string;
  code: string;
  slug: string;
  displayName: string;
  description?: string | null;
  status: string;
  iconRef?: string | null;
  visualIdentityRef?: string | null;
  imageRef?: string | null;
  themeColors?: Partial<Record<"primary" | "secondary" | "accent", string>>;
  translations?: Partial<
    Record<
      "en" | "fr" | "sw",
      { displayName?: string; description?: string | null }
    >
  >;
  configurationVersion?: number;
  createdAt?: string;
  updatedAt?: string;
  sectors?: Array<{
    id: string;
    code: string;
    name: string;
    isPrimary: boolean;
    translations?: Record<
      string,
      { name?: string; description?: string | null }
    >;
    iconRef?: string | null;
    imageRef?: string | null;
  }>;
  profiles?: Array<{
    id: string;
    code: string;
    name: string;
    isPrimary: boolean;
    translations?: Record<
      string,
      { name?: string; description?: string | null }
    >;
    iconRef?: string | null;
    imageRef?: string | null;
  }>;
  applications?: Array<{
    profileId: string;
    profileCode: string;
    orientation?: string | null;
    application: ProfileApplicationTarget;
  }>;
};

/** A vertical is the canonical product identity. */
export type EdgeProductIdentity = EdgeVertical;

export type EdgeMembership = {
  id: string;
  administratorId?: string;
  verticalId: string;
  status?: string;
  invitationId?: string | null;
  invitedBy?: string | null;
  activatedAt?: string | null;
  suspendedAt?: string | null;
  revokedAt?: string | null;
  reason?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type EdgeRoleScope = "GLOBAL" | "VERTICAL";
export type EdgePermissionScope = "GLOBAL" | "VERTICAL" | "BOTH";

export type EdgeRole = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  scope: EdgeRoleScope;
  isSystem: boolean;
  isActive: boolean;
  version: number;
  permissionCodes: string[];
  createdAt: string;
  updatedAt: string;
};

export type EdgeAdministratorGroup = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
  roleIds: string[];
  memberIds: string[];
  createdAt: string;
  updatedAt: string;
};

export type EdgePermission = {
  id: string;
  code: string;
  description: string | null;
  scope: EdgePermissionScope;
  createdAt: string;
};

export type EdgeRoleAssignment = {
  id: string;
  membershipId: string | null;
  administratorId: string;
  roleId: string;
  scopeVerticalId: string | null;
  expiresAt: string | null;
  revokedAt: string | null;
  assignedBy: string | null;
  createdAt: string;
};

export type EdgeEffectivePermissions = {
  roleIds: string[];
  permissions: string[];
  assignments: EdgeRoleAssignment[];
};

export type EdgeVerticalStatus =
  | "DRAFT"
  | "CONFIGURING"
  | "READY_FOR_ACTIVATION"
  | "ACTIVE"
  | "SUSPENDED"
  | "DEACTIVATION_PENDING"
  | "DEACTIVATED"
  | "DEPRECATED"
  | "RETIRED"
  | "ARCHIVED";

export type EdgeWorkspaceOption = {
  membership: EdgeMembership;
  vertical: EdgeVertical;
};

export type EdgeActiveWorkspace = {
  session?: {
    id?: string;
    verticalId?: string;
    membershipId?: string;
    expiresAt?: string;
  };
  vertical?: EdgeVertical;
  membership?: EdgeMembership;
  administrator?: EdgeAdministrator;
};

export type EdgeBootstrapPayload = {
  me: EdgeAdministrator;
  workspaces: EdgeWorkspaceOption[];
  activeWorkspace: EdgeActiveWorkspace | null;
  permissions: string[];
  activeVerticalId: string | null;
  hasWorkspaceSession: boolean;
};

/** Product lifecycle statuses from Edge catalog API. */
export type EdgeProductLifecycleStatus =
  | "DRAFT"
  | "CONFIGURING"
  | "TECHNICAL_VALIDATION"
  | "READY_FOR_PUBLICATION"
  | "PUBLISHED"
  | "DEPRECATED"
  | "RETIRED"
  | "ARCHIVED";

export type EdgeCommercialAvailability =
  | "UNAVAILABLE"
  | "INTERNAL_ONLY"
  | "BETA"
  | "CONTROLLED_ROLLOUT"
  | "AVAILABLE"
  | "DEPRECATED";

export type EdgeProduct = {
  id: string;
  code: string;
  slug: string;
  name: string;
  shortDescription?: string | null;
  description?: string | null;
  /** @deprecated Product identity is the vertical identity. */
  verticalId: string;
  productType?: string | null;
  lifecycleStatus: EdgeProductLifecycleStatus;
  technicalStatus?: string | null;
  commercialAvailability?: EdgeCommercialAvailability;
  defaultVersionId?: string | null;
  iconRef?: string | null;
  metadata?: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string | null;
  updatedBy?: string | null;
  rowVersion?: number;
};

export type EdgeProductVersionStatus =
  | "DRAFT"
  | "CONFIGURING"
  | "VALIDATION"
  | "VALIDATED"
  | "PUBLISHED"
  | "DEPRECATED"
  | "RETIRED"
  | "ARCHIVED";

export type EdgeProductReleaseType =
  "MAJOR" | "MINOR" | "PATCH" | "HOTFIX" | "SECURITY" | "LTS";

export type EdgeProductVersion = {
  id: string;
  productId: string;
  version: string;
  releaseName?: string | null;
  description?: string | null;
  status: EdgeProductVersionStatus;
  releaseType: EdgeProductReleaseType;
  apiCompatibility?: string | null;
  eventCompatibility?: string | null;
  minimumBackendVersion?: string | null;
  releaseDate?: string | null;
  effectiveFrom?: string | null;
  deprecatedAt?: string | null;
  retiredAt?: string | null;
  metadata?: Record<string, unknown>;
  createdAt?: string;
  createdBy?: string | null;
};

export type EdgeMarketSegment = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  verticalId: string;
  parentSegmentId?: string | null;
  status?: string;
  version?: number;
  metadata?: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
};

/** Portfolio orientation for business-profile architecture assessment. */
export const PROFILE_ORIENTATIONS = [
  "pos_first",
  "operations_first",
  "hybrid",
  "business_suite",
  "specialized_workflow",
] as const;
export type ProfileOrientation = (typeof PROFILE_ORIENTATIONS)[number];

/** Target vs observed architecture status — never invent live claims. */
export const ARCHITECTURE_STATUSES = [
  "target_to_validate",
  "partially_validated",
  "validated",
] as const;
export type ArchitectureStatus = (typeof ARCHITECTURE_STATUSES)[number];

export const APPLICATION_FITMENTS = [
  "required",
  "recommended",
  "optional",
  "not_required",
  "deferred",
] as const;
export type ApplicationFitment = (typeof APPLICATION_FITMENTS)[number];

export const APPLICATION_FAMILIES = [
  "pos",
  "operations",
  "specialized",
  "shared",
] as const;
export type ApplicationFamily = (typeof APPLICATION_FAMILIES)[number];

export const COVERAGE_ASSESSMENTS = [
  "fully_covered",
  "covered_with_configuration",
  "covered_with_specialized_workflows",
  "partially_covered",
  "requires_specialized_application",
  "not_applicable",
  "not_assessed",
] as const;
export type CoverageAssessment = (typeof COVERAGE_ASSESSMENTS)[number];

export const MOBILE_PLATFORMS = [
  "android",
  "ios",
  "pwa",
  "web",
  "desktop",
  "kiosk",
] as const;
export type MobilePlatform = (typeof MOBILE_PLATFORMS)[number];
export type MobileApplicationAssessment = ApplicationFitment | "not_assessed";

export type ArchitectureLocalizedStringList = {
  en: string[];
  fr?: string[];
  sw?: string[];
};

export type ArchitectureLocalizedString = {
  en: string;
  fr?: string;
  sw?: string;
};

export type ProfileApplicationTarget = {
  applicationSlug: string;
  family?: ApplicationFamily;
  fitment: ApplicationFitment;
  coverage?: CoverageAssessment;
  mobileSupport?: {
    assessment: MobileApplicationAssessment;
    platforms: MobilePlatform[];
    capabilities: string[];
  };
  note?: ArchitectureLocalizedString;
};

export type ArchitectureProvenance = {
  evidence: string;
  source?: string;
  note?: string;
};

/** Stored at profile.metadata.architecture (PreferApi / corporate site). */
export type ProfileArchitecture = {
  orientation: ProfileOrientation;
  status: ArchitectureStatus;
  essentialDomains: ArchitectureLocalizedStringList;
  applications: ProfileApplicationTarget[];
  boundaryNotes?: ArchitectureLocalizedString;
  provenance?: ArchitectureProvenance;
};

export type UpdateEdgeProfileArchitectureInput = {
  orientation?: ProfileOrientation;
  status?: ArchitectureStatus;
  essentialDomains?: ArchitectureLocalizedStringList;
  applications?: ProfileApplicationTarget[];
  boundaryNotes?: ArchitectureLocalizedString | null;
  provenance?: ArchitectureProvenance | null;
  expectedVersion?: number;
};

export type EdgeBusinessProfileMetadata = {
  slug?: string;
  labels?: unknown;
  getStartedActivity?: boolean;
  architecture?: ProfileArchitecture;
  [key: string]: unknown;
};

export type EdgeBusinessProfile = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  verticalId: string;
  segmentId?: string | null;
  status?: string;
  version?: number;
  attributesSchema?: Record<string, unknown>;
  metadata?: EdgeBusinessProfileMetadata;
  createdAt?: string;
  updatedAt?: string;
};

/** Soft-read architecture from profile metadata when shape is present. */
export function getProfileArchitecture(
  metadata?: EdgeBusinessProfileMetadata | Record<string, unknown> | null,
): ProfileArchitecture | null {
  if (!metadata || typeof metadata !== "object") return null;
  const raw = metadata.architecture;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const arch = raw as Partial<ProfileArchitecture>;
  if (
    typeof arch.orientation !== "string" ||
    typeof arch.status !== "string" ||
    !arch.essentialDomains ||
    !Array.isArray(arch.applications)
  ) {
    return null;
  }
  return arch as ProfileArchitecture;
}

export type EdgeOperatingModel = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  dimension?: string | null;
  verticalId?: string | null;
  status?: string;
  version?: number;
  metadata?: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
};

export type EdgeCapability = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  category?: string | null;
  technicalStatus?: string | null;
  commercialAvailability?: string | null;
  ownerRef?: string | null;
  version?: number;
  metadata?: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
};

export type EdgeProductCapabilityMapping = {
  id: string;
  productId: string;
  productVersionId?: string | null;
  capabilityId: string;
  classification: string;
  technicalStatus?: string | null;
  commercialAvailability?: string | null;
  restrictions?: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
};

export type EdgeProductBackendBinding = {
  id: string;
  productId: string;
  productVersionId?: string | null;
  backendId: string;
  bindingType: string;
  deploymentMode?: string | null;
  compatibilityStatus?: string | null;
  effectiveFrom?: string | null;
  metadata?: Record<string, unknown>;
  createdAt?: string;
};

export type EdgeBackend = {
  id: string;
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
  createdAt?: string;
  updatedAt?: string;
};

export type EdgeReadinessResult =
  "NOT_READY" | "NEEDS_REVIEW" | "READY" | "BLOCKED";

export type EdgeReadinessCheck = {
  code: string;
  passed: boolean;
  message: string;
};

export type EdgeReadinessEvaluation = {
  id: string;
  productId: string;
  productVersionId: string;
  profileId?: string | null;
  result: EdgeReadinessResult;
  checks?: readonly EdgeReadinessCheck[];
  blockers?: readonly string[];
  warnings?: readonly string[];
  triggeredBy?: string | null;
  createdAt?: string;
};

export type EdgeProductCompatibility = {
  id: string;
  productId: string;
  productVersionId?: string | null;
  targetType: string;
  targetId: string;
  status: string;
  justification?: string | null;
  restrictions?: Record<string, unknown>;
  evidence?: Record<string, unknown>;
  validatedBy?: string | null;
  validatedAt?: string | null;
  createdAt?: string;
};

export type CreateEdgeProductInput = {
  code: string;
  slug: string;
  name: string;
  verticalId: string;
  shortDescription?: string | null;
  description?: string | null;
  productType?: string | null;
  technicalStatus?: string | null;
  commercialAvailability?: EdgeCommercialAvailability;
  iconRef?: string | null;
  metadata?: Record<string, unknown>;
};

export type UpdateEdgeProductInput = {
  name?: string;
  shortDescription?: string | null;
  description?: string | null;
  productType?: string | null;
  technicalStatus?: string | null;
  commercialAvailability?: EdgeCommercialAvailability;
  iconRef?: string | null;
  metadata?: Record<string, unknown>;
};

export type CreateEdgeProductVersionInput = {
  version: string;
  releaseType: EdgeProductReleaseType;
  releaseName?: string | null;
  description?: string | null;
  apiCompatibility?: string | null;
  eventCompatibility?: string | null;
  minimumBackendVersion?: string | null;
  metadata?: Record<string, unknown>;
};

export type CreateEdgeMarketSegmentInput = {
  code: string;
  name: string;
  verticalId: string;
  description?: string | null;
  parentSegmentId?: string | null;
  status?: string;
  metadata?: Record<string, unknown>;
};

export type EvaluateEdgeReadinessInput = {
  productVersionId: string;
  profileId?: string | null;
  profileCode?: string | null;
};

export type PublishEdgeProductInput = {
  productVersionId: string;
  profileId?: string | null;
  approvalRefs?: readonly unknown[];
};

export type EdgeCommercialMarket = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  verticalId: string;
  geographicScope: string | null;
  marketStatus: string;
  researchStatus: string;
  metadata?: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
};

export type EdgeProductMarketTarget = {
  id: string;
  productId: string;
  marketId: string;
  status: string;
  notes: string | null;
  metadata?: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
};

export type EdgeProductMarketReadinessCheck = {
  code: string;
  passed: boolean;
  message: string;
  mandatory?: boolean;
};

export type EdgeProductMarketReadinessAssessment = {
  id: string;
  productId: string;
  marketId: string;
  targetId: string | null;
  assessmentVersion: number;
  status: string;
  result: string | null;
  checks: EdgeProductMarketReadinessCheck[];
  blockers: string[];
  warnings: string[];
  decisionRationale: string | null;
  reviewerId: string | null;
  assessedAt: string | null;
  expiresAt: string | null;
  rowVersion: number;
  createdAt?: string;
  updatedAt?: string;
};

export type EdgeIcpDefinition = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  verticalId: string;
  productId: string;
  status: string;
  version: number;
  attributes?: Record<string, unknown>;
  scoring?: Record<string, unknown>;
};

export type EdgeSolutionPackage = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  productId: string;
  verticalId: string;
  packageType?: string | null;
  status: string;
  version: number;
  metadata?: Record<string, unknown>;
};

export type EdgeCommercialPlan = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  productId: string;
  verticalId: string;
  planTier: string;
  solutionPackageId: string | null;
  status: string;
  version: number;
};

export type EdgeCommercialAddon = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  productId: string;
  addonType: string;
  status: string;
  version: number;
  metadata?: Record<string, unknown>;
};

export type EdgePriceBook = {
  id: string;
  code: string;
  name: string;
  productId: string;
  currency: string;
  geographicScope: string | null;
  status: string;
  version: number;
};

export type EdgePricingUnit = {
  id: string;
  code: string;
  name: string;
};

export type EdgeCommercialReadinessEvaluation = {
  id: string;
  offerType: string;
  offerId: string;
  productId: string;
  result: string;
  checks: unknown[];
  blockers: unknown[];
  warnings: unknown[];
  createdAt?: string;
};

export type EdgeCommercialMarketsPage = {
  items: EdgeCommercialMarket[];
  total: number;
};
