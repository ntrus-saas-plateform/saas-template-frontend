"use client";

import { Suspense, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Checkbox,
  Field,
  Input,
  Select,
  Textarea,
  fieldControlClass,
} from "@/components/ui/form";
import { ListOrUuidField } from "@/components/edge/list-or-uuid-field";
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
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
import { EdgeCommercialEcosystem } from "@/components/edge/commercial/edge-commercial-ecosystem";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";

type Tab =
  | "supervision"
  | "catalog"
  | "markets"
  | "segments"
  | "icps"
  | "packages"
  | "plans"
  | "addons"
  | "pricing"
  | "enterprise"
  | "personas"
  | "configurator";

/** Capabilité liée renvoyée par GET plan/package/addon (restrictions = quotas JSONB). */
type OfferCapabilityRow = {
  capabilityId: string;
  capabilityCode?: string;
  inclusionType?: string;
  restrictions?: Record<string, unknown> | null;
};

/** Entry de price book telle que renvoyée par GET price-books/:id/entries. */
type PriceEntryRow = {
  id: string;
  amount: string;
  currency: string;
  commercialItemType?: string;
  conditions?: Record<string, unknown> | null;
};

const INCLUSION_TYPES = [
  "INCLUDED",
  "OPTIONAL",
  "RESTRICTED",
  "NOT_INCLUDED",
  "ADD_ON_REQUIRED",
  "ENTERPRISE_NEGOTIATED",
] as const;

const PLAN_TIERS = [
  "LITE",
  "PROFESSIONAL",
  "BUSINESS",
  "ENTERPRISE",
  "CUSTOM",
] as const;

const PACKAGE_TYPES = [
  "STANDARD",
  "VERTICAL",
  "ENTERPRISE",
  "CUSTOM",
] as const;

const ADDON_TYPES = [
  "CAPABILITY",
  "FEATURE",
  "CAPACITY",
  "SUPPORT",
  "INTEGRATION",
  "OTHER",
] as const;

const ADDON_PLAN_COMPATIBILITY = [
  "COMPATIBLE",
  "REQUIRED",
  "OPTIONAL",
  "INCOMPATIBLE",
] as const;

const CAPABILITY_MANAGE_PERMISSIONS = [
  "platform:commercial:packages:manage",
  "platform:commercial:plans:manage",
  "platform:commercial:addons:manage",
] as const;

const DEPLOYMENT_MODES = [
  "SHARED",
  "DEDICATED",
  "HYBRID",
  "PRIVATE",
] as const;

const DISCOUNT_TYPES = ["PERCENT", "FIXED_AMOUNT", "TIERED"] as const;

const PRICE_ITEM_TYPES = ["PLAN", "PACKAGE", "ADDON"] as const;

const BILLING_FREQUENCIES = [
  "MONTHLY",
  "YEARLY",
  "QUARTERLY",
  "ONE_TIME",
] as const;

const PRICING_MODEL_TYPES = [
  "FLAT_FEE",
  "PER_USER",
  "PER_LOCATION",
  "PER_DEVICE",
  "PER_TRANSACTION",
  "ONE_TIME",
  "RECURRING",
  "HYBRID",
  "USAGE",
] as const;

const AGGREGATION_WINDOWS = [
  "HOUR",
  "DAY",
  "WEEK",
  "MONTH",
  "BILLING_PERIOD",
] as const;

const AGGREGATION_METHODS = [
  "SUM",
  "COUNT",
  "MAX",
  "MIN",
  "AVG",
  "UNIQUE_COUNT",
] as const;

function parseOptionalJsonObject(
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
  } catch (err) {
    throw new Error(
      err instanceof Error ? err.message : `Invalid ${label} JSON`,
    );
  }
}

function parseOptionalJsonArray(
  raw: string,
  label: string,
): unknown[] | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (!Array.isArray(parsed)) {
      throw new Error(`${label} must be a JSON array`);
    }
    return parsed;
  } catch (err) {
    throw new Error(
      err instanceof Error ? err.message : `Invalid ${label} JSON`,
    );
  }
}

const CONFIGURATOR_MODES = [
  "MANUAL_CONFIGURATION",
  "RULE_BASED_RECOMMENDATION",
  "GUIDED_CONFIGURATION",
] as const;

const ELIGIBILITY_OFFER_TYPES = [
  "PLAN",
  "PACKAGE",
  "ADDON",
  "ENTERPRISE_TEMPLATE",
] as const;

const CATALOG_VIEWS = [
  "GLOBAL",
  "PRODUCT",
  "PUBLISHED",
  "INTERNAL",
  "VERTICAL",
] as const;

const TABS: { id: Tab; label: string; permission: string }[] = [
  {
    id: "supervision",
    label: "Supervision",
    permission: "platform:commercial:catalog:read",
  },
  { id: "catalog", label: "Catalog", permission: "platform:commercial:catalog:read" },
  { id: "markets", label: "Markets", permission: "platform:commercial:markets:read" },
  { id: "segments", label: "Segments", permission: "platform:commercial:catalog:read" },
  { id: "icps", label: "ICPs", permission: "platform:commercial:icp:manage" },
  { id: "packages", label: "Packages", permission: "platform:commercial:packages:read" },
  { id: "plans", label: "Plans", permission: "platform:commercial:plans:read" },
  { id: "addons", label: "Add-ons", permission: "platform:commercial:catalog:read" },
  { id: "pricing", label: "Pricing", permission: "platform:pricing:read" },
  { id: "enterprise", label: "Enterprise", permission: "platform:commercial:plans:read" },
  { id: "personas", label: "Personas", permission: "platform:commercial:personas:manage" },
  {
    id: "configurator",
    label: "Configurator",
    permission: "platform:commercial:catalog:read",
  },
];

const COMMERCIAL_SECTION_IDS = TABS.map((t) => t.id) as Tab[];

const COMMERCIAL_STUDIO_GROUPS: { title: string; itemIds: Tab[] }[] = [
  { title: "Supervision", itemIds: ["supervision"] },
  { title: "Catalog offers", itemIds: ["catalog", "addons", "configurator"] },
  { title: "Markets/ICP", itemIds: ["markets", "segments", "icps"] },
  { title: "Packages/Plans", itemIds: ["packages", "plans", "pricing", "enterprise"] },
  { title: "Research", itemIds: ["personas"] },
];

export default function EdgeCommercialPage() {
  return (
    <Suspense fallback={<EdgeLoadingState label="Loading commercial studio…" />}>
      <EdgeCommercialStudio />
    </Suspense>
  );
}

function EdgeCommercialStudio() {
  const queryClient = useQueryClient();
  const { permissions, activeVerticalId } = useEdgePlatform();
  const permissionKnown = permissions.length > 0;
  const anyAllowed =
    !permissionKnown ||
    TABS.some((t) => hasEdgePermission(permissions, t.permission));

  const [tab, setTab] = useStudioSectionParam<Tab>(
    "supervision",
    COMMERCIAL_SECTION_IDS,
  );
  const [productId, setProductId] = useState("");
  const [catalogView, setCatalogView] = useState("GLOBAL");
  const [formError, setFormError] = useState<string | null>(null);

  const [marketCode, setMarketCode] = useState("");
  const [marketName, setMarketName] = useState("");
  const [marketDescription, setMarketDescription] = useState("");
  const [marketGeographicScope, setMarketGeographicScope] = useState("");
  const [marketVerticalId, setMarketVerticalId] = useState(
    activeVerticalId ?? "",
  );
  const [researchMarketId, setResearchMarketId] = useState("");
  const [researchCode, setResearchCode] = useState("");
  const [researchTitle, setResearchTitle] = useState("");
  const [researchQuestion, setResearchQuestion] = useState("");
  const [researchHypothesis, setResearchHypothesis] = useState("");
  const [researchMethodology, setResearchMethodology] = useState("");
  const [researchOwnerRef, setResearchOwnerRef] = useState("");
  const [researchGeographicScope, setResearchGeographicScope] = useState("");
  const [researchProjectId, setResearchProjectId] = useState("");
  const [researchSourceTitle, setResearchSourceTitle] = useState("");
  const [segmentIntelId, setSegmentIntelId] = useState("");
  const [segmentScoreJson, setSegmentScoreJson] = useState('{"fit":0.7}');
  const [capabilityTarget, setCapabilityTarget] = useState({
    offerType: "package" as "package" | "plan" | "addon",
    offerId: "",
    capabilityId: "",
    inclusionType: "INCLUDED",
    numericLimit: "",
  });

  const [planCode, setPlanCode] = useState("");
  const [planName, setPlanName] = useState("");
  const [planDescription, setPlanDescription] = useState("");
  const [planTier, setPlanTier] = useState("PROFESSIONAL");
  const [planPackageId, setPlanPackageId] = useState("");

  const [icpCode, setIcpCode] = useState("");
  const [icpName, setIcpName] = useState("");
  const [icpDescription, setIcpDescription] = useState("");
  const [icpSegmentIds, setIcpSegmentIds] = useState("");
  const [icpVerticalId, setIcpVerticalId] = useState(activeVerticalId ?? "");
  const [icpAttributesJson, setIcpAttributesJson] = useState("");
  const [icpScoringJson, setIcpScoringJson] = useState("");
  const [icpScoreAttractiveness, setIcpScoreAttractiveness] = useState("");
  const [icpScoreFit, setIcpScoreFit] = useState("");
  const [icpScoreReadiness, setIcpScoreReadiness] = useState("");

  const [pkgCode, setPkgCode] = useState("");
  const [pkgName, setPkgName] = useState("");
  const [pkgDescription, setPkgDescription] = useState("");
  const [pkgType, setPkgType] = useState("STANDARD");

  const [addonCode, setAddonCode] = useState("");
  const [addonName, setAddonName] = useState("");
  const [addonDescription, setAddonDescription] = useState("");
  const [addonType, setAddonType] = useState("CAPABILITY");
  const [addonPlanOpen, setAddonPlanOpen] = useState(false);
  const [addonPlanLink, setAddonPlanLink] = useState({
    addonId: "",
    planId: "",
    compatibility: "COMPATIBLE",
  });

  const [entCode, setEntCode] = useState("");
  const [entName, setEntName] = useState("");
  const [entDescription, setEntDescription] = useState("");
  const [entDeploymentMode, setEntDeploymentMode] = useState("DEDICATED");
  const [entPackageId, setEntPackageId] = useState("");
  const [entBasePlanId, setEntBasePlanId] = useState("");
  const [entSupportProfile, setEntSupportProfile] = useState("");
  const [entSlaProfile, setEntSlaProfile] = useState("");
  const [entApprovalLevel, setEntApprovalLevel] = useState("");
  const [entNegotiableTerms, setEntNegotiableTerms] = useState("");
  const [entNonNegotiableTerms, setEntNonNegotiableTerms] = useState("");

  const [entryItemType, setEntryItemType] = useState<"PLAN" | "PACKAGE" | "ADDON">(
    "PLAN",
  );
  const [entryItemId, setEntryItemId] = useState("");
  const [entryAmount, setEntryAmount] = useState("");
  const [entryCurrency, setEntryCurrency] = useState("USD");
  const [entryBillingFrequency, setEntryBillingFrequency] = useState("MONTHLY");
  const [entryPriceSource, setEntryPriceSource] = useState<
    "MEASURED" | "ESTIMATED" | "NEEDS_RESEARCH"
  >("NEEDS_RESEARCH");
  const [selectedBookId, setSelectedBookId] = useState("");

  const [bookCode, setBookCode] = useState("");
  const [bookName, setBookName] = useState("");
  const [bookCurrency, setBookCurrency] = useState("USD");
  const [bookGeographicScope, setBookGeographicScope] = useState("");

  const [previewAmount, setPreviewAmount] = useState("");
  const [previewCurrency, setPreviewCurrency] = useState("USD");
  const [previewQty, setPreviewQty] = useState("1");
  const [previewModel, setPreviewModel] = useState("PER_USER");
  const [previewResult, setPreviewResult] = useState<string | null>(null);
  const [configPlanId, setConfigPlanId] = useState("");
  const [configPackageId, setConfigPackageId] = useState("");
  const [configMode, setConfigMode] = useState<
    (typeof CONFIGURATOR_MODES)[number]
  >("MANUAL_CONFIGURATION");
  const [configAddonIds, setConfigAddonIds] = useState<string[]>([]);
  const [configGeographicScope, setConfigGeographicScope] = useState("");
  const [configDeploymentMode, setConfigDeploymentMode] = useState("");
  const [configResult, setConfigResult] = useState<string | null>(null);
  const [wizardProductCode, setWizardProductCode] = useState<
    "SYNTIX_PHARMA" | "OKAPI_RESTAURANT"
  >("SYNTIX_PHARMA");
  const [wizardSites, setWizardSites] = useState("");
  const [wizardUsers, setWizardUsers] = useState("");
  const [wizardNeeds, setWizardNeeds] = useState("");
  const [wizardMode, setWizardMode] = useState<"MANUAL" | "RULE_BASED" | "GUIDED">(
    "GUIDED",
  );
  const [wizardResult, setWizardResult] = useState<string | null>(null);

  // États d'ouverture des modals (un par formulaire converti).
  const [marketOpen, setMarketOpen] = useState(false);
  const [researchProjectOpen, setResearchProjectOpen] = useState(false);
  const [icpOpen, setIcpOpen] = useState(false);
  const [packageOpen, setPackageOpen] = useState(false);
  const [capabilityOpen, setCapabilityOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [addonOpen, setAddonOpen] = useState(false);
  const [priceBookOpen, setPriceBookOpen] = useState(false);
  const [priceEntryOpen, setPriceEntryOpen] = useState(false);
  const [pricingPreviewOpen, setPricingPreviewOpen] = useState(false);
  const [discountPolicyOpen, setDiscountPolicyOpen] = useState(false);
  const [pricingModelOpen, setPricingModelOpen] = useState(false);
  const [usageMetricOpen, setUsageMetricOpen] = useState(false);
  const [enterpriseOpen, setEnterpriseOpen] = useState(false);
  const [buyingCommitteeOpen, setBuyingCommitteeOpen] = useState(false);
  const [decisionJourneyOpen, setDecisionJourneyOpen] = useState(false);
  const [manualConfigureOpen, setManualConfigureOpen] = useState(false);
  const [offerWizardOpen, setOfferWizardOpen] = useState(false);
  const [pricingUnitOpen, setPricingUnitOpen] = useState(false);
  const [valuePropOpen, setValuePropOpen] = useState(false);
  const [eligibilityOpen, setEligibilityOpen] = useState(false);

  const productsQuery = useQuery({
    queryKey: ["edge", "products", "commercial", activeVerticalId],
    enabled: anyAllowed,
    queryFn: async () => {
      const { data } = await edgeApi.listProducts({
        limit: 100,
        verticalId: activeVerticalId ?? undefined,
      });
      return data ?? [];
    },
  });

  const verticalsQuery = useQuery({
    queryKey: ["edge", "verticals", "commercial-pick"],
    enabled: anyAllowed,
    queryFn: async () => {
      const { data } = await edgeApi.listVerticals("page=1&limit=100");
      return data ?? [];
    },
    retry: false,
  });

  /**
   * Canonical UX: one vertical = one product = one workspace.
   * "Vertical" is the technical name; "Product" is the commercial name for the same scope.
   * Never ask operators to pick both as independent dimensions.
   */
  const selectedProduct = useMemo(
    () => (productsQuery.data ?? []).find((p) => p.id === productId) ?? null,
    [productsQuery.data, productId],
  );

  const scopeVerticalId = useMemo(
    () =>
      selectedProduct?.verticalId?.trim() || activeVerticalId?.trim() || "",
    [selectedProduct?.verticalId, activeVerticalId],
  );

  const scopeVerticalLabel = useMemo(() => {
    const v = (verticalsQuery.data ?? []).find((x) => x.id === scopeVerticalId);
    if (!v) return scopeVerticalId || null;
    return `${v.code ?? v.slug ?? v.id} — ${v.displayName ?? v.name ?? v.id}`;
  }, [verticalsQuery.data, scopeVerticalId]);

  useEffect(() => {
    if (!scopeVerticalId) return;
    setMarketVerticalId((prev) => (prev === scopeVerticalId ? prev : scopeVerticalId));
    setIcpVerticalId((prev) => (prev === scopeVerticalId ? prev : scopeVerticalId));
    setVpVerticalId((prev) => (prev === scopeVerticalId ? prev : scopeVerticalId));
  }, [scopeVerticalId]);

  useEffect(() => {
    if (!activeVerticalId || !productId) return;
    const match = (productsQuery.data ?? []).find((p) => p.id === productId);
    if (match && match.verticalId !== activeVerticalId) {
      setProductId("");
    }
  }, [activeVerticalId, productId, productsQuery.data]);

  useEffect(() => {
    if (!activeVerticalId || productId) return;
    const inScope = (productsQuery.data ?? []).filter(
      (p) => p.verticalId === activeVerticalId,
    );
    if (inScope.length === 1) {
      setProductId(inScope[0]!.id);
    }
  }, [activeVerticalId, productId, productsQuery.data]);

  const catalogQuery = useQuery({
    queryKey: ["edge", "commercial", "catalog", catalogView, productId || "all"],
    enabled: anyAllowed && tab === "catalog",
    queryFn: async () => {
      const { data } = await edgeApi.getCommercialCatalog({
        view: catalogView,
        productId: productId || undefined,
      });
      return data as {
        view: string;
        note?: string;
        plans?: { id: string; code: string; name: string; status: string }[];
        packages?: { id: string; code: string; name: string; status: string }[];
        addons?: { id: string; code: string; name: string; status: string }[];
        priceBooks?: { id: string; code: string; currency: string; status: string }[];
        enterpriseTemplates?: {
          id: string;
          code: string;
          name: string;
          status: string;
        }[];
      };
    },
  });

  const marketsQuery = useQuery({
    queryKey: ["edge", "commercial", "markets", activeVerticalId],
    enabled: anyAllowed && (tab === "markets" || researchProjectOpen),
    queryFn: async () => {
      const { data } = await edgeApi.listCommercialMarkets({
        limit: 100,
        verticalId: activeVerticalId ?? undefined,
      });
      return data;
    },
  });

  const researchProjectsQuery = useQuery({
    queryKey: ["edge", "commercial", "research", researchMarketId],
    enabled: tab === "markets" && Boolean(researchMarketId),
    queryFn: async () => {
      const res = await edgeApi.listResearchProjects(researchMarketId);
      return (res as { data?: unknown[] }).data ?? res;
    },
  });

  const segmentIntelQuery = useQuery({
    queryKey: ["edge", "commercial", "segment-intel", segmentIntelId],
    enabled: tab === "segments" && Boolean(segmentIntelId.trim()),
    queryFn: async () => {
      const res = await edgeApi.listSegmentIntelligence(
        segmentIntelId.trim() || undefined,
      );
      return (res as { data?: unknown[] }).data ?? res;
    },
  });

  const segmentsVerticalId = scopeVerticalId;
  const segmentsQuery = useQuery({
    queryKey: ["edge", "commercial", "segments", segmentsVerticalId],
    enabled:
      anyAllowed &&
      Boolean(segmentsVerticalId) &&
      (tab === "segments" || tab === "personas" || buyingCommitteeOpen),
    queryFn: async () => {
      const { data } = await edgeApi.listMarketSegments(segmentsVerticalId);
      return data ?? [];
    },
  });
  const profilesQuery = useQuery({
    queryKey: ["edge", "commercial", "profiles", segmentsVerticalId],
    enabled: anyAllowed && tab === "segments" && Boolean(segmentsVerticalId),
    queryFn: async () => {
      const { data } = await edgeApi.listBusinessProfiles(segmentsVerticalId);
      return data ?? [];
    },
  });
  const operatingModelsQuery = useQuery({
    queryKey: ["edge", "commercial", "operating-models", segmentsVerticalId],
    enabled: anyAllowed && tab === "segments" && Boolean(segmentsVerticalId),
    queryFn: async () => {
      const { data } = await edgeApi.listOperatingModels(segmentsVerticalId);
      return data ?? [];
    },
  });

  const enterpriseQuery = useQuery({
    queryKey: ["edge", "commercial", "enterprise", productId || "all"],
    enabled: anyAllowed && tab === "enterprise",
    queryFn: async () => {
      const { data } = await edgeApi.listEnterpriseTemplates(
        productId || undefined,
      );
      return (data as { id: string; code: string; name: string; status: string }[]) ?? [];
    },
  });

  const personasQuery = useQuery({
    queryKey: ["edge", "commercial", "personas", productId || "all"],
    enabled: anyAllowed && tab === "personas",
    queryFn: async () => {
      const { data } = await edgeApi.listPersonas(productId || undefined);
      return (
        (data as {
          id: string;
          code: string;
          name: string;
          roleLabel: string;
          status: string;
        }[]) ?? []
      );
    },
  });

  const icpsQuery = useQuery({
    queryKey: ["edge", "commercial", "icps", productId || "all"],
    enabled: anyAllowed && tab === "icps",
    queryFn: async () => {
      const { data } = await edgeApi.listCommercialIcps(productId || undefined);
      return data ?? [];
    },
  });

  const packagesQuery = useQuery({
    queryKey: ["edge", "commercial", "packages", productId || "all"],
    enabled:
      anyAllowed &&
      (tab === "packages" ||
        tab === "plans" ||
        tab === "pricing" ||
        tab === "enterprise" ||
        tab === "configurator" ||
        packageOpen ||
        planOpen ||
        priceEntryOpen ||
        enterpriseOpen ||
        manualConfigureOpen ||
        capabilityOpen),
    queryFn: async () => {
      const { data } = await edgeApi.listSolutionPackages(
        productId || undefined,
      );
      return data ?? [];
    },
  });

  const plansQuery = useQuery({
    queryKey: ["edge", "commercial", "plans", productId || "all"],
    enabled:
      anyAllowed &&
      (tab === "plans" ||
        tab === "packages" ||
        tab === "addons" ||
        tab === "pricing" ||
        tab === "enterprise" ||
        tab === "configurator" ||
        planOpen ||
        priceEntryOpen ||
        enterpriseOpen ||
        manualConfigureOpen ||
        capabilityOpen ||
        addonPlanOpen),
    queryFn: async () => {
      const { data } = await edgeApi.listCommercialPlans(
        productId || undefined,
      );
      return data ?? [];
    },
  });

  const addonsQuery = useQuery({
    queryKey: ["edge", "commercial", "addons", productId || "all"],
    enabled:
      anyAllowed &&
      (tab === "addons" ||
        tab === "packages" ||
        tab === "pricing" ||
        tab === "configurator" ||
        addonOpen ||
        priceEntryOpen ||
        manualConfigureOpen ||
        capabilityOpen ||
        addonPlanOpen),
    queryFn: async () => {
      const { data } = await edgeApi.listCommercialAddons(
        productId || undefined,
      );
      return data ?? [];
    },
  });

  const capabilitiesQuery = useQuery({
    queryKey: ["edge", "capabilities", "commercial-link"],
    enabled:
      anyAllowed &&
      (capabilityOpen ||
        tab === "packages" ||
        tab === "plans" ||
        tab === "addons"),
    queryFn: async () => {
      const { data } = await edgeApi.listCapabilities();
      return data ?? [];
    },
  });

  const capabilityOfferOptions = useMemo(() => {
    const rows =
      capabilityTarget.offerType === "plan"
        ? (plansQuery.data ?? [])
        : capabilityTarget.offerType === "addon"
          ? (addonsQuery.data ?? [])
          : (packagesQuery.data ?? []);
    return rows.map((row) => ({
      id: row.id,
      label: `${row.code ?? row.id} — ${row.name ?? row.id}`,
    }));
  }, [
    capabilityTarget.offerType,
    packagesQuery.data,
    plansQuery.data,
    addonsQuery.data,
  ]);

  const capabilityPickOptions = useMemo(
    () =>
      (capabilitiesQuery.data ?? []).map((cap) => ({
        id: cap.id,
        label: `${cap.code ?? cap.id} — ${cap.name ?? cap.id}`,
      })),
    [capabilitiesQuery.data],
  );

  // Caps déjà liées à l'offre sélectionnée — montre capabilityCode + numericLimit (quota).
  const offerCapabilitiesQuery = useQuery({
    queryKey: [
      "edge",
      "commercial",
      "offer-capabilities",
      capabilityTarget.offerType,
      capabilityTarget.offerId,
    ],
    enabled:
      anyAllowed &&
      (tab === "packages" ||
        tab === "plans" ||
        tab === "addons" ||
        capabilityOpen) &&
      capabilityTarget.offerId.trim().length > 0,
    queryFn: async (): Promise<OfferCapabilityRow[]> => {
      const { data } =
        capabilityTarget.offerType === "plan"
          ? await edgeApi.getCommercialPlan(capabilityTarget.offerId)
          : capabilityTarget.offerType === "addon"
            ? await edgeApi.getCommercialAddon(capabilityTarget.offerId)
            : await edgeApi.getSolutionPackage(capabilityTarget.offerId);
      return ((data as { capabilities?: OfferCapabilityRow[] })?.capabilities ??
        []) as OfferCapabilityRow[];
    },
  });

  const booksQuery = useQuery({
    queryKey: ["edge", "commercial", "price-books", productId || "all"],
    enabled: anyAllowed && (tab === "pricing" || priceEntryOpen || priceBookOpen),
    queryFn: async () => {
      const { data } = await edgeApi.listPriceBooks(productId || undefined);
      return data ?? [];
    },
  });

  // Entries du book sélectionné — montre amount + priceSource (gate G11#3 :
  // un book reste DRAFT tant que ses prix sont NEEDS_RESEARCH).
  const bookEntriesQuery = useQuery({
    queryKey: [
      "edge",
      "commercial",
      "price-book-entries",
      selectedBookId,
    ],
    enabled: anyAllowed && tab === "pricing" && selectedBookId !== "",
    queryFn: async (): Promise<PriceEntryRow[]> => {
      const { data } = await edgeApi.listPriceBookEntries(selectedBookId);
      return (data ?? []) as PriceEntryRow[];
    },
  });

  const discountPoliciesQuery = useQuery({
    queryKey: ["edge", "commercial", "discount-policies", productId || "all"],
    enabled: anyAllowed && tab === "pricing",
    queryFn: async () => {
      const { data } = await edgeApi.listCommercialDiscountPolicies(
        productId || undefined,
      );
      return (data as Record<string, unknown>[]) ?? [];
    },
  });

  const pricingModelsQuery = useQuery({
    queryKey: ["edge", "commercial", "pricing-models", productId || "all"],
    enabled: anyAllowed && tab === "pricing",
    queryFn: async () => {
      const { data } = await edgeApi.listCommercialPricingModels(
        productId || undefined,
      );
      return (data as Record<string, unknown>[]) ?? [];
    },
  });

  const usageMetricsQuery = useQuery({
    queryKey: ["edge", "commercial", "usage-metrics"],
    enabled: anyAllowed && tab === "pricing",
    queryFn: async () => {
      const { data } = await edgeApi.listCommercialUsageMetrics();
      return (data as Record<string, unknown>[]) ?? [];
    },
  });

  const pricingUnitsQuery = useQuery({
    queryKey: ["edge", "commercial", "pricing-units"],
    enabled:
      anyAllowed &&
      (tab === "pricing" ||
        pricingUnitOpen ||
        pricingModelOpen ||
        usageMetricOpen),
    queryFn: async () => {
      const { data } = await edgeApi.listPricingUnits();
      return data ?? [];
    },
  });

  const valuePropsQuery = useQuery({
    queryKey: ["edge", "commercial", "value-propositions", productId || "all"],
    enabled: anyAllowed && (tab === "personas" || valuePropOpen),
    queryFn: async () => {
      const { data } = await edgeApi.listValuePropositions(
        productId || undefined,
      );
      return (data as Record<string, unknown>[]) ?? [];
    },
  });

  const eligibilityQuery = useQuery({
    queryKey: ["edge", "commercial", "eligibility", productId || "all"],
    enabled:
      anyAllowed &&
      (tab === "catalog" || tab === "configurator" || eligibilityOpen),
    queryFn: async () => {
      const { data } = await edgeApi.listEligibilityPolicies(
        productId || undefined,
      );
      return (data as Record<string, unknown>[]) ?? [];
    },
  });

  const buyingCommitteesQuery = useQuery({
    queryKey: ["edge", "commercial", "buying-committees", productId || "all"],
    enabled: anyAllowed && tab === "personas",
    queryFn: async () => {
      const { data } = await edgeApi.listBuyingCommittees(productId || undefined);
      return (data as Record<string, unknown>[]) ?? [];
    },
  });

  const decisionJourneysQuery = useQuery({
    queryKey: ["edge", "commercial", "decision-journeys", productId || "all"],
    enabled: anyAllowed && tab === "personas",
    queryFn: async () => {
      const { data } = await edgeApi.listDecisionJourneys(productId || undefined);
      return (data as Record<string, unknown>[]) ?? [];
    },
  });

  const [discountCode, setDiscountCode] = useState("");
  const [discountName, setDiscountName] = useState("");
  const [discountType, setDiscountType] = useState("PERCENT");
  const [discountMaxPercentage, setDiscountMaxPercentage] = useState("");
  const [discountMaxAmount, setDiscountMaxAmount] = useState("");
  const [discountApprovalMatrixJson, setDiscountApprovalMatrixJson] =
    useState("");
  const [pricingModelCode, setPricingModelCode] = useState("");
  const [pricingModelName, setPricingModelName] = useState("");
  const [pricingModelType, setPricingModelType] = useState("PER_USER");
  const [pricingModelCurrency, setPricingModelCurrency] = useState("USD");
  const [pricingModelUnitId, setPricingModelUnitId] = useState("");
  const [pricingModelComponentsJson, setPricingModelComponentsJson] =
    useState("");
  const [usageMetricCode, setUsageMetricCode] = useState("");
  const [usageMetricName, setUsageMetricName] = useState("");
  const [usageMetricDescription, setUsageMetricDescription] = useState("");
  const [usageMetricSourceEvent, setUsageMetricSourceEvent] = useState("");
  const [usageMetricPricingUnitId, setUsageMetricPricingUnitId] = useState("");
  const [usageMetricAggregationWindow, setUsageMetricAggregationWindow] =
    useState("");
  const [usageMetricAggregationMethod, setUsageMetricAggregationMethod] =
    useState("");
  const [usageMetricDedupRequired, setUsageMetricDedupRequired] =
    useState(false);
  const [committeeCode, setCommitteeCode] = useState("");
  const [committeeName, setCommitteeName] = useState("");
  const [committeeRoles, setCommitteeRoles] = useState("");
  const [committeeSegmentId, setCommitteeSegmentId] = useState("");
  const [journeyCode, setJourneyCode] = useState("");
  const [journeyName, setJourneyName] = useState("");
  const [journeyStages, setJourneyStages] = useState("");
  const [personaOpen, setPersonaOpen] = useState(false);
  const [personaCode, setPersonaCode] = useState("");
  const [personaName, setPersonaName] = useState("");
  const [personaRoleLabel, setPersonaRoleLabel] = useState("");
  const [personaInfluence, setPersonaInfluence] = useState("");
  const [personaAuthority, setPersonaAuthority] = useState("");
  const [personaAttributesJson, setPersonaAttributesJson] = useState("");
  const [pricingUnitCode, setPricingUnitCode] = useState("");
  const [pricingUnitName, setPricingUnitName] = useState("");
  const [pricingUnitDescription, setPricingUnitDescription] = useState("");
  const [pricingUnitCategory, setPricingUnitCategory] = useState("");
  const [vpCode, setVpCode] = useState("");
  const [vpName, setVpName] = useState("");
  const [vpVerticalId, setVpVerticalId] = useState(activeVerticalId ?? "");
  const [vpTargetAudience, setVpTargetAudience] = useState("");
  const [vpCustomerProblem, setVpCustomerProblem] = useState("");
  const [vpProposedSolution, setVpProposedSolution] = useState("");
  const [vpExpectedOutcome, setVpExpectedOutcome] = useState("");
  const [vpDifferentiation, setVpDifferentiation] = useState("");
  const [vpPositioning, setVpPositioning] = useState("");
  const [vpLimitations, setVpLimitations] = useState("");
  const [eligCode, setEligCode] = useState("");
  const [eligName, setEligName] = useState("");
  const [eligOfferType, setEligOfferType] = useState("PLAN");
  const [eligOfferId, setEligOfferId] = useState("");
  const [eligRulesJson, setEligRulesJson] = useState("{}");

  const createMarket = useMutation({
    mutationFn: async () => {
      const verticalId = scopeVerticalId;
      if (!verticalId) {
        throw new Error(
          "Select a product (vertical) or enter a workspace for the market.",
        );
      }
      return edgeApi.createCommercialMarket({
        code: marketCode.trim(),
        name: marketName.trim(),
        verticalId,
        description: marketDescription.trim() || null,
        geographicScope: marketGeographicScope.trim() || null,
      });
    },
    onSuccess: async () => {
      setMarketCode("");
      setMarketName("");
      setMarketDescription("");
      setMarketGeographicScope("");
      setFormError(null);
      setMarketOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "commercial", "markets"],
      });
    },
    onError: (err) => {
      setFormError(
        err instanceof EdgeApiError ? err.message : "Failed to create market",
      );
    },
  });

  const createPlan = useMutation({
    mutationFn: async () =>
      edgeApi.createCommercialPlan({
        code: planCode.trim(),
        name: planName.trim(),
        productId,
        planTier,
        description: planDescription.trim() || null,
        solutionPackageId: planPackageId.trim() || null,
      }),
    onSuccess: async () => {
      setPlanCode("");
      setPlanName("");
      setPlanDescription("");
      setPlanPackageId("");
      setFormError(null);
      setPlanOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "commercial", "plans"],
      });
    },
    onError: (err) => {
      setFormError(
        err instanceof EdgeApiError ? err.message : "Failed to create plan",
      );
    },
  });

  const createIcp = useMutation({
    mutationFn: async () => {
      const verticalId =
        selectedProduct?.verticalId?.trim() || scopeVerticalId;
      if (!productId.trim() || !verticalId) {
        throw new Error(
          "Select a product (commercial name for the vertical) for the ICP.",
        );
      }
      const segmentIds = icpSegmentIds
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const attributes = parseOptionalJsonObject(
        icpAttributesJson,
        "Attributes",
      );
      let scoring = parseOptionalJsonObject(icpScoringJson, "Scoring");
      const simpleScores: Record<string, number> = {};
      const attractiveness = Number(icpScoreAttractiveness.trim());
      const fit = Number(icpScoreFit.trim());
      const readiness = Number(icpScoreReadiness.trim());
      if (icpScoreAttractiveness.trim() && Number.isFinite(attractiveness)) {
        simpleScores.attractiveness = attractiveness;
      }
      if (icpScoreFit.trim() && Number.isFinite(fit)) {
        simpleScores.fit = fit;
      }
      if (icpScoreReadiness.trim() && Number.isFinite(readiness)) {
        simpleScores.readiness = readiness;
      }
      if (Object.keys(simpleScores).length > 0) {
        scoring = { ...(scoring ?? {}), ...simpleScores };
      }
      return edgeApi.createCommercialIcp({
        code: icpCode.trim(),
        name: icpName.trim(),
        productId: productId.trim(),
        verticalId,
        description: icpDescription.trim() || null,
        attributes,
        scoring,
        segmentIds: segmentIds.length ? segmentIds : undefined,
      });
    },
    onSuccess: async () => {
      setIcpCode("");
      setIcpName("");
      setIcpDescription("");
      setIcpSegmentIds("");
      setIcpAttributesJson("");
      setIcpScoringJson("");
      setIcpScoreAttractiveness("");
      setIcpScoreFit("");
      setIcpScoreReadiness("");
      setFormError(null);
      setIcpOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "commercial", "icps"],
      });
    },
    onError: (err) => {
      setFormError(
        err instanceof EdgeApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Failed to create ICP",
      );
    },
  });

  const createPackage = useMutation({
    mutationFn: async () =>
      edgeApi.createSolutionPackage({
        code: pkgCode.trim(),
        name: pkgName.trim(),
        productId,
        description: pkgDescription.trim() || null,
        packageType: pkgType || null,
      }),
    onSuccess: async () => {
      setPkgCode("");
      setPkgName("");
      setPkgDescription("");
      setPkgType("STANDARD");
      setFormError(null);
      setPackageOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "commercial", "packages"],
      });
    },
    onError: (err) => {
      setFormError(
        err instanceof EdgeApiError ? err.message : "Failed to create package",
      );
    },
  });

  const createAddon = useMutation({
    mutationFn: async () =>
      edgeApi.createCommercialAddon({
        code: addonCode.trim(),
        name: addonName.trim(),
        productId,
        description: addonDescription.trim() || null,
        addonType,
      }),
    onSuccess: async () => {
      setAddonCode("");
      setAddonName("");
      setAddonDescription("");
      setAddonType("CAPABILITY");
      setFormError(null);
      setAddonOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "commercial", "addons"],
      });
    },
    onError: (err) => {
      setFormError(
        err instanceof EdgeApiError ? err.message : "Failed to create add-on",
      );
    },
  });

  const linkAddonPlan = useMutation({
    mutationFn: async () =>
      edgeApi.linkCommercialAddonPlan(addonPlanLink.addonId, {
        planId: addonPlanLink.planId,
        compatibility: addonPlanLink.compatibility,
      }),
    onSuccess: async () => {
      setFormError(null);
      setAddonPlanOpen(false);
      setAddonPlanLink({
        addonId: "",
        planId: "",
        compatibility: "COMPATIBLE",
      });
      await queryClient.invalidateQueries({
        queryKey: ["edge", "commercial", "addons"],
      });
    },
    onError: (err) => {
      setFormError(
        err instanceof EdgeApiError
          ? err.message
          : "Failed to link add-on to plan",
      );
    },
  });

  const addEntry = useMutation({
    mutationFn: async () =>
      edgeApi.addPriceBookEntry(selectedBookId, {
        commercialItemType: entryItemType,
        commercialItemId: entryItemId,
        amount: entryAmount.trim(),
        currency: entryCurrency.trim().toUpperCase() || undefined,
        billingFrequency: entryBillingFrequency || null,
        priceSource: entryPriceSource,
      }),
    onSuccess: async () => {
      setEntryAmount("");
      setEntryItemId("");
      setFormError(null);
      setPriceEntryOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "commercial", "price-books"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["edge", "commercial", "price-book-entries"],
      });
    },
    onError: (err) => {
      setFormError(
        err instanceof EdgeApiError ? err.message : "Failed to add price entry",
      );
    },
  });

  const createEnterprise = useMutation({
    mutationFn: async () => {
      const parseProfile = (raw: string, label: string) => {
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
        } catch (err) {
          throw new Error(
            err instanceof Error ? err.message : `Invalid ${label} JSON`,
          );
        }
      };
      const splitTerms = (raw: string) =>
        raw
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);
      const negotiable = splitTerms(entNegotiableTerms);
      const nonNegotiable = splitTerms(entNonNegotiableTerms);
      return edgeApi.createEnterpriseTemplate({
        code: entCode.trim(),
        name: entName.trim(),
        productId,
        description: entDescription.trim() || null,
        solutionPackageId: entPackageId.trim() || null,
        basePlanId: entBasePlanId.trim() || null,
        deploymentProfile: { mode: entDeploymentMode.trim() || "DEDICATED" },
        supportProfile: parseProfile(entSupportProfile, "Support profile"),
        slaProfile: parseProfile(entSlaProfile, "SLA profile"),
        negotiableTerms: negotiable.length ? negotiable : undefined,
        nonNegotiableTerms: nonNegotiable.length ? nonNegotiable : undefined,
        approvalLevelRequired: entApprovalLevel.trim() || null,
      });
    },
    onSuccess: async () => {
      setEntCode("");
      setEntName("");
      setEntDescription("");
      setEntPackageId("");
      setEntBasePlanId("");
      setEntSupportProfile("");
      setEntSlaProfile("");
      setEntApprovalLevel("");
      setEntNegotiableTerms("");
      setEntNonNegotiableTerms("");
      setFormError(null);
      setEnterpriseOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "commercial", "enterprise"],
      });
    },
    onError: (err) => {
      setFormError(
        err instanceof EdgeApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Failed to create enterprise template",
      );
    },
  });

  const createPersona = useMutation({
    mutationFn: async () =>
      edgeApi.createCommercialPersona({
        code: personaCode.trim(),
        name: personaName.trim(),
        roleLabel: personaRoleLabel.trim(),
        productId: productId || null,
        verticalId: activeVerticalId || null,
        attributes: parseOptionalJsonObject(
          personaAttributesJson,
          "Attributes",
        ),
        influenceLevel: personaInfluence.trim() || null,
        decisionAuthority: personaAuthority.trim() || null,
      }),
    onSuccess: async () => {
      setPersonaCode("");
      setPersonaName("");
      setPersonaRoleLabel("");
      setPersonaInfluence("");
      setPersonaAuthority("");
      setPersonaAttributesJson("");
      setFormError(null);
      setPersonaOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "commercial", "personas"],
      });
    },
    onError: (err) => {
      setFormError(
        err instanceof EdgeApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Failed to create persona",
      );
    },
  });

  const publishPackage = useMutation({
    mutationFn: async (packageId: string) =>
      edgeApi.publishSolutionPackage(packageId),
    onSuccess: async () => {
      setFormError(null);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "commercial", "packages"],
      });
    },
    onError: (err) => {
      setFormError(
        err instanceof EdgeApiError ? err.message : "Failed to publish package",
      );
    },
  });

  const publishAddon = useMutation({
    mutationFn: async (addonId: string) =>
      edgeApi.publishCommercialAddon(addonId),
    onSuccess: async () => {
      setFormError(null);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "commercial", "addons"],
      });
    },
    onError: (err) => {
      setFormError(
        err instanceof EdgeApiError ? err.message : "Failed to publish add-on",
      );
    },
  });

  const publishEnterprise = useMutation({
    mutationFn: async (templateId: string) =>
      edgeApi.publishEnterpriseTemplate(templateId),
    onSuccess: async () => {
      setFormError(null);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "commercial", "enterprise"],
      });
    },
    onError: (err) => {
      setFormError(
        err instanceof EdgeApiError
          ? err.message
          : "Failed to publish enterprise template",
      );
    },
  });

  const evaluateOffer = useMutation({
    mutationFn: async (input: { offerType: string; offerId: string }) =>
      edgeApi.evaluateOfferReadiness(input.offerType, input.offerId),
    onSuccess: async (_data, vars) => {
      setFormError(null);
      setConfigResult(
        `Readiness ${vars.offerType}/${vars.offerId}: evaluated`,
      );
    },
    onError: (err) => {
      setFormError(
        err instanceof EdgeApiError
          ? err.message
          : "Failed to evaluate readiness",
      );
    },
  });

  const createBook = useMutation({
    mutationFn: async () =>
      edgeApi.createPriceBook({
        code: bookCode.trim(),
        name: bookName.trim(),
        productId,
        currency: bookCurrency.trim().toUpperCase(),
        geographicScope: bookGeographicScope.trim() || null,
      }),
    onSuccess: async () => {
      setBookCode("");
      setBookName("");
      setBookGeographicScope("");
      setFormError(null);
      setPriceBookOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "commercial", "price-books"],
      });
    },
    onError: (err) => {
      setFormError(
        err instanceof EdgeApiError
          ? err.message
          : "Failed to create price book",
      );
    },
  });

  const createDiscountPolicy = useMutation({
    mutationFn: async () =>
      edgeApi.createCommercialDiscountPolicy({
        code: discountCode.trim(),
        name: discountName.trim(),
        productId: productId || null,
        discountType,
        maxPercentage: discountMaxPercentage.trim() || null,
        maxAmount: discountMaxAmount.trim() || null,
        approvalMatrix: parseOptionalJsonArray(
          discountApprovalMatrixJson,
          "Approval matrix",
        ),
      }),
    onSuccess: async () => {
      setDiscountCode("");
      setDiscountName("");
      setDiscountType("PERCENT");
      setDiscountMaxPercentage("");
      setDiscountMaxAmount("");
      setDiscountApprovalMatrixJson("");
      setDiscountPolicyOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "commercial", "discount-policies"],
      });
    },
    onError: (err) => {
      setFormError(
        err instanceof EdgeApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Discount policy failed",
      );
    },
  });

  const createPricingModel = useMutation({
    mutationFn: async () => {
      if (!productId) throw new Error("Select a product first.");
      return edgeApi.createCommercialPricingModel({
        code: pricingModelCode.trim(),
        name: pricingModelName.trim(),
        modelType: pricingModelType,
        productId,
        pricingUnitId: pricingModelUnitId.trim() || null,
        components: parseOptionalJsonObject(
          pricingModelComponentsJson,
          "Components",
        ),
        currency: pricingModelCurrency.trim().toUpperCase() || null,
      });
    },
    onSuccess: async () => {
      setPricingModelCode("");
      setPricingModelName("");
      setPricingModelUnitId("");
      setPricingModelComponentsJson("");
      setPricingModelOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "commercial", "pricing-models"],
      });
    },
    onError: (err) => {
      setFormError(
        err instanceof EdgeApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Pricing model failed",
      );
    },
  });

  const createUsageMetric = useMutation({
    mutationFn: async () =>
      edgeApi.createCommercialUsageMetric({
        code: usageMetricCode.trim(),
        name: usageMetricName.trim(),
        description: usageMetricDescription.trim() || null,
        pricingUnitId: usageMetricPricingUnitId.trim() || null,
        sourceEvent: usageMetricSourceEvent.trim() || null,
        aggregationWindow: usageMetricAggregationWindow.trim() || null,
        aggregationMethod: usageMetricAggregationMethod.trim() || null,
        deduplicationRequired: usageMetricDedupRequired,
      }),
    onSuccess: async () => {
      setUsageMetricCode("");
      setUsageMetricName("");
      setUsageMetricDescription("");
      setUsageMetricSourceEvent("");
      setUsageMetricPricingUnitId("");
      setUsageMetricAggregationWindow("");
      setUsageMetricAggregationMethod("");
      setUsageMetricDedupRequired(false);
      setUsageMetricOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "commercial", "usage-metrics"],
      });
    },
    onError: (err) => {
      setFormError(
        err instanceof EdgeApiError ? err.message : "Usage metric failed",
      );
    },
  });

  const createBuyingCommittee = useMutation({
    mutationFn: async () => {
      const roles = committeeRoles
        .split(",")
        .map((r) => r.trim())
        .filter(Boolean)
        .map((role) => ({ role }));
      return edgeApi.createBuyingCommittee({
        code: committeeCode.trim(),
        name: committeeName.trim(),
        productId: productId || null,
        verticalId: activeVerticalId || null,
        segmentId: committeeSegmentId.trim() || null,
        roles: roles.length ? roles : undefined,
      });
    },
    onSuccess: async () => {
      setCommitteeCode("");
      setCommitteeName("");
      setCommitteeRoles("");
      setCommitteeSegmentId("");
      setBuyingCommitteeOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "commercial", "buying-committees"],
      });
    },
    onError: (err) => {
      setFormError(
        err instanceof EdgeApiError ? err.message : "Buying committee failed",
      );
    },
  });

  const createDecisionJourney = useMutation({
    mutationFn: async () => {
      const stages = journeyStages
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((name, index) => ({ name, order: index + 1 }));
      return edgeApi.createDecisionJourney({
        code: journeyCode.trim(),
        name: journeyName.trim(),
        productId: productId || null,
        verticalId: activeVerticalId || null,
        stages: stages.length ? stages : undefined,
      });
    },
    onSuccess: async () => {
      setJourneyCode("");
      setJourneyName("");
      setJourneyStages("");
      setDecisionJourneyOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "commercial", "decision-journeys"],
      });
    },
    onError: (err) => {
      setFormError(
        err instanceof EdgeApiError ? err.message : "Decision journey failed",
      );
    },
  });

  const configureOffer = useMutation({
    mutationFn: async () =>
      edgeApi.configureCommercialOffer({
        productId,
        planId: configPlanId,
        packageId: configPackageId.trim() || null,
        addonIds: configAddonIds.length ? configAddonIds : undefined,
        geographicScope: configGeographicScope.trim() || null,
        deploymentMode: configDeploymentMode.trim() || null,
        mode: configMode,
      }),
    onSuccess: (res) => {
      const data = res.data as {
        decision?: string;
        grantsEntitlements?: boolean;
        unsatisfied?: string[];
      };
      setConfigResult(
        `Decision: ${data.decision ?? "?"} · entitlements granted: ${
          data.grantsEntitlements === false ? "no" : "?"
        } · unsatisfied: ${(data.unsatisfied ?? []).length}`,
      );
      setFormError(null);
    },
    onError: (err) => {
      setConfigResult(null);
      setFormError(
        err instanceof EdgeApiError ? err.message : "Configuration failed",
      );
    },
  });

  const createPricingUnit = useMutation({
    mutationFn: async () =>
      edgeApi.createPricingUnit({
        code: pricingUnitCode.trim(),
        name: pricingUnitName.trim(),
        description: pricingUnitDescription.trim() || null,
        unitCategory: pricingUnitCategory.trim() || null,
      }),
    onSuccess: async () => {
      setPricingUnitCode("");
      setPricingUnitName("");
      setPricingUnitDescription("");
      setPricingUnitCategory("");
      setFormError(null);
      setPricingUnitOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "commercial", "pricing-units"],
      });
    },
    onError: (err) => {
      setFormError(
        err instanceof EdgeApiError
          ? err.message
          : "Failed to create pricing unit",
      );
    },
  });

  const createValueProp = useMutation({
    mutationFn: async () => {
      const verticalId =
        selectedProduct?.verticalId?.trim() || scopeVerticalId;
      if (!productId.trim() || !verticalId) {
        throw new Error(
          "Select a product (commercial name for the vertical) for the value proposition.",
        );
      }
      return edgeApi.createValueProposition({
        code: vpCode.trim(),
        name: vpName.trim(),
        productId: productId.trim(),
        verticalId,
        targetAudience: vpTargetAudience.trim() || null,
        customerProblem: vpCustomerProblem.trim() || null,
        proposedSolution: vpProposedSolution.trim() || null,
        expectedOutcome: vpExpectedOutcome.trim() || null,
        differentiation: vpDifferentiation.trim() || null,
        positioningStatement: vpPositioning.trim() || null,
        limitations: vpLimitations.trim() || null,
      });
    },
    onSuccess: async () => {
      setVpCode("");
      setVpName("");
      setVpTargetAudience("");
      setVpCustomerProblem("");
      setVpProposedSolution("");
      setVpExpectedOutcome("");
      setVpDifferentiation("");
      setVpPositioning("");
      setVpLimitations("");
      setFormError(null);
      setValuePropOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "commercial", "value-propositions"],
      });
    },
    onError: (err) => {
      setFormError(
        err instanceof EdgeApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Failed to create value proposition",
      );
    },
  });

  const createEligibility = useMutation({
    mutationFn: async () => {
      let rules: Record<string, unknown> | undefined;
      const rulesRaw = eligRulesJson.trim();
      if (rulesRaw && rulesRaw !== "{}") {
        try {
          const parsed = JSON.parse(rulesRaw) as unknown;
          if (
            parsed === null ||
            typeof parsed !== "object" ||
            Array.isArray(parsed)
          ) {
            throw new Error("Rules must be a JSON object");
          }
          rules = parsed as Record<string, unknown>;
        } catch (err) {
          throw new Error(
            err instanceof Error ? err.message : "Invalid rules JSON",
          );
        }
      }
      return edgeApi.createEligibilityPolicy({
        code: eligCode.trim(),
        name: eligName.trim(),
        productId: productId.trim() || null,
        offerType: eligOfferType || undefined,
        offerId: eligOfferId.trim() || null,
        rules,
      });
    },
    onSuccess: async () => {
      setEligCode("");
      setEligName("");
      setEligOfferType("PLAN");
      setEligOfferId("");
      setEligRulesJson("{}");
      setFormError(null);
      setEligibilityOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ["edge", "commercial", "eligibility"],
      });
    },
    onError: (err) => {
      setFormError(
        err instanceof EdgeApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Failed to create eligibility policy",
      );
    },
  });

  const runOfferWizard = useMutation({
    mutationFn: async () => {
      const sitesTrim = wizardSites.trim();
      const usersTrim = wizardUsers.trim();
      const needs = wizardNeeds
        .split(",")
        .map((n) => n.trim())
        .filter(Boolean);
      return edgeApi.runCommercialOfferWizard({
        productCode: wizardProductCode,
        sites: sitesTrim === "" ? null : Number(sitesTrim),
        users: usersTrim === "" ? null : Number(usersTrim),
        needs: needs.length > 0 ? needs : undefined,
        mode: wizardMode,
      });
    },
    onSuccess: (res) => {
      const data = (res.data ?? {}) as {
        resolvedProfileCode?: string | null;
        recommendedPlanCode?: string | null;
        recommendedPackageCode?: string | null;
        eligibilityLabel?: string;
        decision?: string;
        grantsEntitlements?: boolean;
        unsatisfied?: string[];
      };
      const decision = data.decision ?? data.eligibilityLabel ?? "?";
      const grants =
        data.grantsEntitlements === false
          ? "false"
          : data.grantsEntitlements === true
            ? "true"
            : "?";
      const unsatisfiedCount = Array.isArray(data.unsatisfied)
        ? data.unsatisfied.length
        : 0;
      setWizardResult(
        [
          `Profile: ${data.resolvedProfileCode ?? "—"}`,
          `Plan: ${data.recommendedPlanCode ?? "—"}`,
          data.recommendedPackageCode
            ? `Package: ${data.recommendedPackageCode}`
            : null,
          `Decision: ${decision}`,
          `grantsEntitlements: ${grants}`,
          `Unsatisfied: ${unsatisfiedCount}`,
          "No subscription created",
        ]
          .filter(Boolean)
          .join(" · "),
      );
      setFormError(null);
    },
    onError: (err) => {
      setWizardResult(null);
      setFormError(
        err instanceof EdgeApiError ? err.message : "Offer wizard failed",
      );
    },
  });

  const previewPrice = useMutation({
    mutationFn: async () =>
      edgeApi.previewCommercialPrice({
        baseAmount: previewAmount.trim(),
        currency: previewCurrency.trim().toUpperCase(),
        quantity: Number(previewQty) || 1,
        modelType: previewModel,
      }),
    onSuccess: (res) => {
      const data = res.data as { amount?: string; currency?: string };
      setPreviewResult(
        data?.amount && data?.currency
          ? `${data.amount} ${data.currency}`
          : JSON.stringify(res.data),
      );
      setFormError(null);
    },
    onError: (err) => {
      setPreviewResult(null);
      setFormError(
        err instanceof EdgeApiError ? err.message : "Preview failed",
      );
    },
  });

  const products = useMemo(
    () => productsQuery.data ?? [],
    [productsQuery.data],
  );

  const studioGroups: StudioSectionGroup[] = useMemo(() => {
    return COMMERCIAL_STUDIO_GROUPS.map((g) => ({
      title: g.title,
      items: g.itemIds
        .map((id) => TABS.find((t) => t.id === id))
        .filter((t): t is (typeof TABS)[number] => Boolean(t))
        .filter(
          (t) =>
            !permissionKnown || hasEdgePermission(permissions, t.permission),
        )
        .map((t) => ({ id: t.id, label: t.label })),
    })).filter((g) => g.items.length > 0);
  }, [permissionKnown, permissions]);

  if (!anyAllowed) {
    return (
      <EdgeForbiddenState description="Requires commercial catalog permissions." />
    );
  }

  return (
    <EdgeStudioShell
      title="Commercial Ecosystem"
      domainLabel="Commercial Ecosystem"
      description="Supervision aggregates Product & Market, Sales, Subscriptions and Billing. Product = vertical (commercial vs technical name for the same workspace). Pipeline ≠ revenue."
      groups={studioGroups}
      section={tab}
      onSectionChange={(id) => {
        setTab(id as Tab);
        setFormError(null);
      }}
      actions={
        formError ? (
          <p className="type-sm text-[var(--danger)]" role="alert">
            {formError}
          </p>
        ) : null
      }
    >
      {tab === "supervision" ? <EdgeCommercialEcosystem /> : null}

      {(tab === "catalog" ||
        tab === "segments" ||
        tab === "icps" ||
        tab === "packages" ||
        tab === "plans" ||
        tab === "addons" ||
        tab === "pricing" ||
        tab === "enterprise" ||
        tab === "personas" ||
        tab === "configurator") && (
        <div className="max-w-md space-y-[var(--space-1)]">
          <Field
            label="Product"
            hint="Commercial name for the vertical workspace (same scope — not a second entity)."
          >
            <Select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              aria-label="Product (vertical)"
            >
              <option value="">
                {activeVerticalId
                  ? "Active workspace vertical (no catalog product selected)"
                  : "All products / verticals"}
              </option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </Select>
          </Field>
          {scopeVerticalLabel ? (
            <p className="type-xs text-[var(--text-muted)]">
              Technical vertical id scope: {scopeVerticalLabel}
            </p>
          ) : null}
        </div>
      )}

      {tab === "catalog" ? (
        <section className="space-y-[var(--space-4)]">
          <div className="max-w-md">
            <Field label="Catalog view">
              <Select
                value={catalogView}
                onChange={(e) => setCatalogView(e.target.value)}
                aria-label="Catalog view"
              >
                {CATALOG_VIEWS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          {catalogQuery.isLoading ? (
            <EdgeLoadingState />
          ) : catalogQuery.isError ? (
            <EdgeErrorState description="Unable to load catalog projection." />
          ) : (
            <div className="space-y-[var(--space-3)]">
              <p className="type-sm text-[var(--text-secondary)]">
                {catalogQuery.data?.note}
              </p>
              <p className="type-xs text-[var(--text-muted)]">
                Plans {catalogQuery.data?.plans?.length ?? 0} · Packages{" "}
                {catalogQuery.data?.packages?.length ?? 0} · Add-ons{" "}
                {catalogQuery.data?.addons?.length ?? 0} · Price books{" "}
                {catalogQuery.data?.priceBooks?.length ?? 0} · Enterprise{" "}
                {catalogQuery.data?.enterpriseTemplates?.length ?? 0}
              </p>
              <ul className="divide-y divide-[var(--border)]">
                {(catalogQuery.data?.plans ?? []).map((p) => (
                  <li
                    key={p.id}
                    className="flex justify-between gap-2 py-[var(--space-3)]"
                  >
                    <span className="type-sm">
                      {p.name}{" "}
                      <span className="text-[var(--text-muted)]">({p.code})</span>
                    </span>
                    <Badge
                      tone={p.status === "PUBLISHED" ? "success" : "default"}
                    >
                      {p.status}
                    </Badge>
                  </li>
                ))}
              </ul>
              {(catalogQuery.data?.plans?.length ?? 0) === 0 ? (
                <EdgeEmptyState
                  title="Empty catalog view"
                  description="No commercial items match this projection yet."
                />
              ) : null}
            </div>
          )}

          <div className="space-y-[var(--space-4)] border-t border-[var(--border)] pt-[var(--space-4)]">
            <h2 className="type-md font-semibold">Eligibility policies</h2>
            <p className="type-xs text-[var(--text-muted)]">
              Deterministic offer eligibility rules — never invent scopes or
              deployment modes.
            </p>
            <EdgePermissionGate permission="platform:commercial:catalog:manage">
              <Button
                size="sm"
                data-testid="eligibility-policy-open"
                onClick={() => {
                  setFormError(null);
                  setEligibilityOpen(true);
                }}
              >
                Create eligibility policy
              </Button>
            </EdgePermissionGate>
            {eligibilityQuery.isLoading ? (
              <EdgeLoadingState />
            ) : (eligibilityQuery.data?.length ?? 0) === 0 ? (
              <EdgeEmptyState
                title="No eligibility policies"
                description="Policies stay empty until catalog governance defines them."
              />
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {(eligibilityQuery.data ?? []).map((row) => (
                  <li key={String(row.id)} className="py-[var(--space-2)]">
                    <p className="type-sm font-medium">{String(row.name)}</p>
                    <p className="type-xs text-[var(--text-muted)]">
                      {String(row.code)}
                      {row.offerType ? ` · ${String(row.offerType)}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      ) : null}

      {tab === "segments" ? (
        <section className="space-y-[var(--space-4)]">
          <div className="grid max-w-xl gap-[var(--space-3)]">
            <h2 className="type-md font-semibold">Beachhead taxonomy</h2>
            <p className="type-sm text-[var(--text-secondary)]">
              Scoped to the active product / vertical
              {scopeVerticalLabel ? (
                <>
                  : <span className="font-medium text-[var(--text-primary)]">{scopeVerticalLabel}</span>
                </>
              ) : (
                " — select a product above (or enter a workspace)."
              )}
            </p>
            <p className="type-xs text-[var(--text-muted)]">
              Lists market segments, business profiles and operating models from
              Edge control-plane (Syntix seed via migrate/seed:rgom:syntix).
            </p>
          </div>
          {!segmentsVerticalId ? (
            <EdgeEmptyState
              title="Product / vertical required"
              description="Enter a workspace or select a product — they are the same commercial scope."
            />
          ) : segmentsQuery.isLoading ||
            profilesQuery.isLoading ||
            operatingModelsQuery.isLoading ? (
            <EdgeLoadingState />
          ) : segmentsQuery.isError ? (
            <EdgeErrorState
              description="Unable to load market segments."
              onRetry={() => segmentsQuery.refetch()}
            />
          ) : (
            <div className="grid gap-[var(--space-6)] lg:grid-cols-3">
              <div>
                <h3 className="type-sm font-semibold mb-2">Segments</h3>
                <ul className="divide-y divide-[var(--border)]">
                  {(Array.isArray(segmentsQuery.data)
                    ? segmentsQuery.data
                    : []
                  ).map((s) => (
                    <li key={String(s.id)} className="py-[var(--space-2)]">
                      <p className="type-sm font-medium">{String(s.name)}</p>
                      <p className="type-xs text-[var(--text-muted)] font-mono">
                        {String(s.code)}
                      </p>
                    </li>
                  ))}
                  {!Array.isArray(segmentsQuery.data) ||
                  segmentsQuery.data.length === 0 ? (
                    <li className="type-xs text-[var(--text-muted)]">
                      No segments for this vertical
                    </li>
                  ) : null}
                </ul>
              </div>
              <div>
                <h3 className="type-sm font-semibold mb-2">Profiles</h3>
                <ul className="divide-y divide-[var(--border)]">
                  {(Array.isArray(profilesQuery.data)
                    ? profilesQuery.data
                    : []
                  ).map((p) => (
                    <li key={String(p.id)} className="py-[var(--space-2)]">
                      <p className="type-sm font-medium">{String(p.name)}</p>
                      <p className="type-xs text-[var(--text-muted)] font-mono">
                        {String(p.code)}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="type-sm font-semibold mb-2">Operating models</h3>
                <ul className="divide-y divide-[var(--border)]">
                  {(Array.isArray(operatingModelsQuery.data)
                    ? operatingModelsQuery.data
                    : []
                  ).map((o) => (
                    <li key={String(o.id)} className="py-[var(--space-2)]">
                      <p className="type-sm font-medium">{String(o.name)}</p>
                      <p className="type-xs text-[var(--text-muted)] font-mono">
                        {String(o.code)} · {String(o.dimension ?? "—")}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
          <div className="mt-6 space-y-3 rounded-xl border border-[var(--border)] p-4">
            <h3 className="type-sm font-semibold">Segment intelligence score</h3>
            <div className="flex flex-wrap gap-2">
              <input
                className={fieldControlClass}
                placeholder="Market segment ID"
                value={segmentIntelId}
                onChange={(e) => setSegmentIntelId(e.target.value)}
              />
              <textarea
                className={fieldControlClass + " min-h-[3rem] min-w-[12rem] flex-1"}
                value={segmentScoreJson}
                onChange={(e) => setSegmentScoreJson(e.target.value)}
              />
              <Button
                type="button"
                size="sm"
                disabled={!segmentIntelId.trim()}
                onClick={() => {
                  let scores: Record<string, number> = {};
                  try {
                    scores = JSON.parse(segmentScoreJson) as Record<
                      string,
                      number
                    >;
                  } catch {
                    setFormError("Invalid scores JSON");
                    return;
                  }
                  void edgeApi
                    .scoreCommercialSegmentIntelligence(
                      segmentIntelId.trim(),
                      { scores },
                    )
                    .then(() => segmentIntelQuery.refetch());
                }}
              >
                Score segment
              </Button>
            </div>
            {segmentIntelId ? (
              <pre className="max-h-40 overflow-auto rounded-lg bg-[var(--surface-muted)] p-2 text-xs">
                {JSON.stringify(segmentIntelQuery.data ?? [], null, 2)}
              </pre>
            ) : null}
          </div>
        </section>
      ) : null}

      {tab === "markets" ? (
        <section className="space-y-[var(--space-4)]">
          <EdgePermissionGate permission="platform:commercial:markets:manage">
            <div className="grid max-w-xl gap-[var(--space-3)]">
              <h2 className="type-md font-semibold">Register market</h2>
              <Button
                size="sm"
                data-testid="market-open"
                onClick={() => {
                  setFormError(null);
                  setMarketOpen(true);
                }}
              >
                Create market
              </Button>
            </div>
          </EdgePermissionGate>
          {marketsQuery.isLoading ? (
            <EdgeLoadingState />
          ) : marketsQuery.isError ? (
            <EdgeErrorState
              description="Unable to load commercial markets."
              onRetry={() => marketsQuery.refetch()}
            />
          ) : (marketsQuery.data?.items?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="No markets yet"
              description="Markets stay empty until research is registered. Unknown TAM/SAM remains unknown."
            />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {marketsQuery.data?.items.map((m) => (
                <li
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-[var(--space-3)]"
                >
                  <div>
                    <p className="type-sm font-medium text-[var(--text-primary)]">
                      {m.name}
                    </p>
                    <p className="type-xs text-[var(--text-muted)]">{m.code}</p>
                  </div>
                  <div className="flex gap-2">
                    <Badge>{m.marketStatus}</Badge>
                    <Badge tone="warning">{m.researchStatus}</Badge>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setResearchMarketId(m.id)}
                    >
                      Research
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {researchMarketId ? (
            <div className="space-y-3 rounded-xl border border-[var(--border)] p-4">
              <h2 className="type-sm font-semibold">Research projects</h2>
              <div className="grid max-w-xl gap-2">
                <Button
                  size="sm"
                  data-testid="research-project-open"
                  onClick={() => {
                    setFormError(null);
                    setResearchProjectOpen(true);
                  }}
                >
                  Start project
                </Button>
              </div>
              {researchProjectsQuery.isLoading ? (
                <EdgeLoadingState />
              ) : (
                <ul className="divide-y divide-[var(--border)] text-sm">
                  {(Array.isArray(researchProjectsQuery.data)
                    ? researchProjectsQuery.data
                    : []
                  ).map((p) => (
                    <li
                      key={String((p as { id?: string }).id)}
                      className="flex flex-wrap items-center justify-between gap-2 py-2"
                    >
                      <span>
                        {String((p as { title?: string }).title)} ·{" "}
                        {String((p as { status?: string }).status)}
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setResearchProjectId(String((p as { id: string }).id))
                        }
                      >
                        Select
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              {researchProjectId ? (
                <div className="flex flex-wrap gap-2">
                  <input
                    className={fieldControlClass}
                    placeholder="Source title"
                    value={researchSourceTitle}
                    onChange={(e) => setResearchSourceTitle(e.target.value)}
                  />
                  <Button
                    type="button"
                    size="sm"
                    disabled={!researchSourceTitle.trim()}
                    onClick={() =>
                      void edgeApi
                        .addCommercialResearchSource(researchProjectId, {
                          sourceType: "INTERVIEW",
                          title: researchSourceTitle,
                        })
                        .then(() => setResearchSourceTitle(""))
                    }
                  >
                    Add source
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      void edgeApi
                        .completeCommercialResearchProject(researchProjectId, {
                          findings: "Completed from console",
                        })
                        .then(() => void researchProjectsQuery.refetch())
                    }
                  >
                    Complete project
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>
      ) : null}

      {tab === "icps" ? (
        <section className="space-y-[var(--space-4)]">
          <EdgePermissionGate permission="platform:commercial:icp:manage">
            <div className="grid max-w-xl gap-[var(--space-3)]">
              <h2 className="type-md font-semibold">Create ICP</h2>
              <Button
                size="sm"
                data-testid="icp-open"
                onClick={() => {
                  setFormError(null);
                  setIcpOpen(true);
                }}
              >
                Create ICP
              </Button>
            </div>
          </EdgePermissionGate>
          {icpsQuery.isLoading ? (
            <EdgeLoadingState />
          ) : icpsQuery.isError ? (
            <EdgeErrorState description="Unable to load ICPs." />
          ) : (icpsQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="No ICPs"
              description="Ideal customer profiles are product-scoped and versioned."
            />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {icpsQuery.data?.map((icp) => (
                <li
                  key={icp.id}
                  className="flex justify-between gap-2 py-[var(--space-3)]"
                >
                  <div>
                    <p className="type-sm font-medium">{icp.name}</p>
                    <p className="type-xs text-[var(--text-muted)]">
                      {icp.code} · v{icp.version}
                    </p>
                  </div>
                  <Badge>{icp.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {tab === "packages" ? (
        <section className="space-y-[var(--space-4)]">
          <EdgePermissionGate permission="platform:commercial:packages:manage">
            <div className="grid max-w-xl gap-[var(--space-3)]">
              <h2 className="type-md font-semibold">Create solution package</h2>
              <Button
                size="sm"
                data-testid="package-open"
                onClick={() => {
                  setFormError(null);
                  setPackageOpen(true);
                }}
              >
                Create package
              </Button>
            </div>
          </EdgePermissionGate>
          {packagesQuery.isLoading ? (
            <EdgeLoadingState />
          ) : packagesQuery.isError ? (
            <EdgeErrorState description="Unable to load packages." />
          ) : (packagesQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="No solution packages"
              description="Packages compose P1 capabilities for a single product."
            />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {packagesQuery.data?.map((pkg) => (
                <li
                  key={pkg.id}
                  className="flex justify-between gap-2 py-[var(--space-3)]"
                >
                  <div>
                    <p className="type-sm font-medium">{pkg.name}</p>
                    <p className="type-xs text-[var(--text-muted)]">
                      {pkg.code} · v{pkg.version}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge>{pkg.status}</Badge>
                    <EdgePermissionGate permission="platform:commercial:readiness:evaluate">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={evaluateOffer.isPending}
                        onClick={() =>
                          evaluateOffer.mutate({
                            offerType: "PACKAGE",
                            offerId: pkg.id,
                          })
                        }
                      >
                        Evaluate
                      </Button>
                    </EdgePermissionGate>
                    <EdgePermissionGate permission="platform:commercial:packages:manage">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        data-testid={`package-edit-meta-${pkg.code}`}
                        onClick={() => {
                          setOfferMetaKind("package");
                          setOfferMetaId(pkg.id);
                          setOfferMetaName(pkg.name);
                          setOfferMetaDescription(pkg.description ?? "");
                          setOfferMetaJson(
                            pkg.metadata && Object.keys(pkg.metadata).length
                              ? JSON.stringify(pkg.metadata, null, 2)
                              : '{\n  "profileSlugs": [],\n  "slug": ""\n}',
                          );
                          setFormError(null);
                          setOfferMetaOpen(true);
                        }}
                      >
                        Get-started meta
                      </Button>
                    </EdgePermissionGate>
                    {pkg.status !== "PUBLISHED" ? (
                      <EdgePermissionGate permission="platform:commercial:offers:publish">
                        <Button
                          type="button"
                          size="sm"
                          disabled={publishPackage.isPending}
                          onClick={() => publishPackage.mutate(pkg.id)}
                        >
                          Publish
                        </Button>
                      </EdgePermissionGate>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <EdgePermissionGate
            permission={[...CAPABILITY_MANAGE_PERMISSIONS]}
            match="any"
          >
            <div className="flex flex-wrap items-end gap-2 rounded-xl border border-[var(--border)] p-4">
              <Button
                size="sm"
                data-testid="capability-open"
                onClick={() => {
                  setFormError(null);
                  setCapabilityTarget((c) => ({ ...c, offerType: "package" }));
                  setCapabilityOpen(true);
                }}
              >
                Link capability
              </Button>
            </div>
            {capabilityTarget.offerId.trim() !== "" &&
            capabilityTarget.offerType === "package" ? (
              <div className="mt-3 rounded-xl border border-[var(--border)] p-4">
                <h3 className="type-sm font-semibold mb-2">
                  Linked capabilities & quotas
                </h3>
                {offerCapabilitiesQuery.isLoading ? (
                  <EdgeLoadingState />
                ) : offerCapabilitiesQuery.isError ? (
                  <EdgeErrorState description="Unable to load linked capabilities." />
                ) : (offerCapabilitiesQuery.data?.length ?? 0) === 0 ? (
                  <p className="type-xs text-[var(--text-muted)]">
                    No capability linked yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--border)]">
                    {offerCapabilitiesQuery.data?.map((row) => {
                      const limit = row.restrictions?.numericLimit;
                      return (
                        <li
                          key={row.capabilityId}
                          className="flex flex-wrap items-center justify-between gap-2 py-[var(--space-2)]"
                        >
                          <span className="type-sm font-medium">
                            {row.capabilityCode ?? row.capabilityId}
                          </span>
                          <span className="flex items-center gap-2">
                            <Badge>{row.inclusionType ?? "INCLUDED"}</Badge>
                            {limit != null ? (
                              <Badge tone="info">quota ≤ {String(limit)}</Badge>
                            ) : null}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            ) : null}
          </EdgePermissionGate>
        </section>
      ) : null}

      {tab === "plans" ? (
        <section className="space-y-[var(--space-4)]">
          <EdgePermissionGate permission="platform:commercial:plans:manage">
            <div className="grid max-w-xl gap-[var(--space-3)]">
              <h2 className="type-md font-semibold">Create plan</h2>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  data-testid="plan-open"
                  onClick={() => {
                    setFormError(null);
                    setPlanOpen(true);
                  }}
                >
                  Create plan
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  data-testid="plan-capability-open"
                  onClick={() => {
                    setFormError(null);
                    setCapabilityTarget((c) => ({ ...c, offerType: "plan" }));
                    setCapabilityOpen(true);
                  }}
                >
                  Link capability
                </Button>
              </div>
            </div>
          </EdgePermissionGate>
          {capabilityTarget.offerId.trim() !== "" &&
          capabilityTarget.offerType === "plan" ? (
            <div className="rounded-xl border border-[var(--border)] p-4">
              <h3 className="type-sm font-semibold mb-2">
                Linked capabilities & quotas
              </h3>
              {offerCapabilitiesQuery.isLoading ? (
                <EdgeLoadingState />
              ) : offerCapabilitiesQuery.isError ? (
                <EdgeErrorState description="Unable to load linked capabilities." />
              ) : (offerCapabilitiesQuery.data?.length ?? 0) === 0 ? (
                <p className="type-xs text-[var(--text-muted)]">
                  No capability linked yet.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--border)]">
                  {offerCapabilitiesQuery.data?.map((row) => {
                    const limit = row.restrictions?.numericLimit;
                    return (
                      <li
                        key={row.capabilityId}
                        className="flex flex-wrap items-center justify-between gap-2 py-[var(--space-2)]"
                      >
                        <span className="type-sm font-medium">
                          {row.capabilityCode ?? row.capabilityId}
                        </span>
                        <span className="flex items-center gap-2">
                          <Badge>{row.inclusionType ?? "INCLUDED"}</Badge>
                          {limit != null ? (
                            <Badge tone="info">quota ≤ {String(limit)}</Badge>
                          ) : null}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ) : null}
          {plansQuery.isLoading ? (
            <EdgeLoadingState />
          ) : plansQuery.isError ? (
            <EdgeErrorState description="Unable to load plans." />
          ) : (plansQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="No commercial plans"
              description="Plans are per product. Publication requires commercial readiness."
            />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {plansQuery.data?.map((plan) => (
                <li
                  key={plan.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-[var(--space-3)]"
                >
                  <div>
                    <p className="type-sm font-medium">{plan.name}</p>
                    <p className="type-xs text-[var(--text-muted)]">
                      {plan.code} · {plan.planTier} · v{plan.version}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      tone={plan.status === "PUBLISHED" ? "success" : "default"}
                    >
                      {plan.status}
                    </Badge>
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/edge/commercial/plans/${plan.id}`}>
                        Open
                      </Link>
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {tab === "addons" ? (
        <section className="space-y-[var(--space-4)]">
          <EdgePermissionGate permission="platform:commercial:addons:manage">
            <div className="grid max-w-xl gap-[var(--space-3)]">
              <h2 className="type-md font-semibold">Create add-on</h2>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  data-testid="addon-open"
                  onClick={() => {
                    setFormError(null);
                    setAddonOpen(true);
                  }}
                >
                  Create add-on
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  data-testid="addon-capability-open"
                  onClick={() => {
                    setFormError(null);
                    setCapabilityTarget((c) => ({ ...c, offerType: "addon" }));
                    setCapabilityOpen(true);
                  }}
                >
                  Link capability
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  data-testid="addon-plan-open"
                  onClick={() => {
                    setFormError(null);
                    setAddonPlanOpen(true);
                  }}
                >
                  Link to plan
                </Button>
              </div>
            </div>
          </EdgePermissionGate>
          {capabilityTarget.offerId.trim() !== "" &&
          capabilityTarget.offerType === "addon" ? (
            <div className="rounded-xl border border-[var(--border)] p-4">
              <h3 className="type-sm font-semibold mb-2">
                Linked capabilities & quotas
              </h3>
              {offerCapabilitiesQuery.isLoading ? (
                <EdgeLoadingState />
              ) : offerCapabilitiesQuery.isError ? (
                <EdgeErrorState description="Unable to load linked capabilities." />
              ) : (offerCapabilitiesQuery.data?.length ?? 0) === 0 ? (
                <p className="type-xs text-[var(--text-muted)]">
                  No capability linked yet.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--border)]">
                  {offerCapabilitiesQuery.data?.map((row) => {
                    const limit = row.restrictions?.numericLimit;
                    return (
                      <li
                        key={row.capabilityId}
                        className="flex flex-wrap items-center justify-between gap-2 py-[var(--space-2)]"
                      >
                        <span className="type-sm font-medium">
                          {row.capabilityCode ?? row.capabilityId}
                        </span>
                        <span className="flex items-center gap-2">
                          <Badge>{row.inclusionType ?? "INCLUDED"}</Badge>
                          {limit != null ? (
                            <Badge tone="info">quota ≤ {String(limit)}</Badge>
                          ) : null}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ) : null}
          {addonsQuery.isLoading ? (
            <EdgeLoadingState />
          ) : addonsQuery.isError ? (
            <EdgeErrorState description="Unable to load add-ons." />
          ) : (addonsQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="No add-ons"
              description="Add-ons belong to one product and cannot cross product boundaries."
            />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {addonsQuery.data?.map((addon) => (
                <li
                  key={addon.id}
                  className="flex justify-between gap-2 py-[var(--space-3)]"
                >
                  <div>
                    <p className="type-sm font-medium">{addon.name}</p>
                    <p className="type-xs text-[var(--text-muted)]">
                      {addon.code} · {addon.addonType}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge>{addon.status}</Badge>
                    <EdgePermissionGate permission="platform:commercial:readiness:evaluate">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={evaluateOffer.isPending}
                        onClick={() =>
                          evaluateOffer.mutate({
                            offerType: "ADDON",
                            offerId: addon.id,
                          })
                        }
                      >
                        Evaluate
                      </Button>
                    </EdgePermissionGate>
                    <EdgePermissionGate permission="platform:commercial:addons:manage">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        data-testid={`addon-edit-meta-${addon.code}`}
                        onClick={() => {
                          setOfferMetaKind("addon");
                          setOfferMetaId(addon.id);
                          setOfferMetaName(addon.name);
                          setOfferMetaDescription(addon.description ?? "");
                          setOfferMetaJson(
                            addon.metadata && Object.keys(addon.metadata).length
                              ? JSON.stringify(addon.metadata, null, 2)
                              : '{\n  "marketingCode": "",\n  "pricingMethod": "quote"\n}',
                          );
                          setFormError(null);
                          setOfferMetaOpen(true);
                        }}
                      >
                        Get-started meta
                      </Button>
                    </EdgePermissionGate>
                    {addon.status !== "PUBLISHED" ? (
                      <EdgePermissionGate permission="platform:commercial:offers:publish">
                        <Button
                          type="button"
                          size="sm"
                          disabled={publishAddon.isPending}
                          onClick={() => publishAddon.mutate(addon.id)}
                        >
                          Publish
                        </Button>
                      </EdgePermissionGate>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {tab === "pricing" ? (
        <section className="space-y-[var(--space-5)]">
          <EdgePermissionGate permission="platform:pricing:manage">
            <div className="grid max-w-xl gap-[var(--space-3)]">
              <h2 className="type-md font-semibold">Create price book</h2>
              <p className="type-xs text-[var(--text-muted)]">
                Currency is mandatory. Amounts use decimal precision — enter only
                validated commercial decisions, never invented tariffs.
              </p>
              <Button
                size="sm"
                data-testid="price-book-open"
                onClick={() => {
                  setFormError(null);
                  setPriceBookOpen(true);
                }}
              >
                Create price book
              </Button>
            </div>
          </EdgePermissionGate>

          <EdgePermissionGate permission="platform:pricing:manage">
            <div className="grid max-w-xl gap-[var(--space-3)]">
              <h2 className="type-md font-semibold">Add price entry</h2>
              <p className="type-xs text-[var(--text-muted)]">
                Enter only validated commercial amounts — never invent tariffs.
              </p>
              <Button
                size="sm"
                data-testid="price-entry-open"
                onClick={() => {
                  setFormError(null);
                  setPriceEntryOpen(true);
                }}
              >
                Add entry
              </Button>
            </div>
            {selectedBookId !== "" ? (
              <div className="mt-3 max-w-xl rounded-xl border border-[var(--border)] p-4">
                <h3 className="type-sm font-semibold mb-2">
                  Entries & price sources
                </h3>
                {bookEntriesQuery.isLoading ? (
                  <EdgeLoadingState />
                ) : bookEntriesQuery.isError ? (
                  <EdgeErrorState description="Unable to load entries." />
                ) : (bookEntriesQuery.data?.length ?? 0) === 0 ? (
                  <p className="type-xs text-[var(--text-muted)]">
                    No entry yet — publish is blocked until entries exist.
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--border)]">
                    {bookEntriesQuery.data?.map((row) => {
                      const source = String(
                        (row.conditions as { priceSource?: unknown } | null)
                          ?.priceSource ?? "NEEDS_RESEARCH",
                      ).toUpperCase();
                      return (
                        <li
                          key={row.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-[var(--space-2)]"
                        >
                          <span className="type-sm font-medium">
                            {row.amount} {row.currency}
                            {row.commercialItemType
                              ? ` · ${row.commercialItemType}`
                              : ""}
                          </span>
                          <Badge
                            tone={
                              source === "MEASURED"
                                ? "success"
                                : source === "ESTIMATED"
                                  ? "warning"
                                  : "danger"
                            }
                          >
                            {source}
                          </Badge>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            ) : null}
          </EdgePermissionGate>

          {booksQuery.isLoading ? (
            <EdgeLoadingState />
          ) : booksQuery.isError ? (
            <EdgeErrorState description="Unable to load price books." />
          ) : (booksQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="No price books"
              description="Geographic price books stay empty until local pricing decisions are recorded."
            />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {booksQuery.data?.map((book) => (
                <li
                  key={book.id}
                  className="flex justify-between gap-2 py-[var(--space-3)]"
                >
                  <div>
                    <p className="type-sm font-medium">{book.name}</p>
                    <p className="type-xs text-[var(--text-muted)]">
                      {book.code} · {book.currency}
                      {book.geographicScope
                        ? ` · ${book.geographicScope}`
                        : ""}
                    </p>
                  </div>
                  <Badge>{book.status}</Badge>
                </li>
              ))}
            </ul>
          )}

          <div className="grid max-w-xl gap-[var(--space-3)] border-t border-[var(--border)] pt-[var(--space-4)]">
            <h2 className="type-md font-semibold">Pricing preview</h2>
            <p className="type-xs text-[var(--text-muted)]">
              Deterministic calculation only — does not create invoices or
              subscriptions.
            </p>
            <Button
              size="sm"
              data-testid="pricing-preview-open"
              onClick={() => {
                setFormError(null);
                setPreviewResult(null);
                setPricingPreviewOpen(true);
              }}
            >
              Preview
            </Button>
          </div>

          <div className="space-y-[var(--space-4)] border-t border-[var(--border)] pt-[var(--space-4)]">
            <h2 className="type-md font-semibold">Discount policies</h2>
            <EdgePermissionGate permission="platform:pricing:discounts:manage">
              <div className="grid max-w-xl gap-[var(--space-3)]">
                <Button
                  size="sm"
                  data-testid="discount-policy-open"
                  onClick={() => {
                    setFormError(null);
                    setDiscountPolicyOpen(true);
                  }}
                >
                  Create discount policy
                </Button>
              </div>
            </EdgePermissionGate>
            {(discountPoliciesQuery.data?.length ?? 0) === 0 ? (
              <EdgeEmptyState
                title="No discount policies"
                description="Approval matrices stay empty until pricing governance defines them."
              />
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {discountPoliciesQuery.data?.map((row) => (
                  <li key={String(row.id)} className="py-[var(--space-2)]">
                    <p className="type-sm font-medium">{String(row.name)}</p>
                    <p className="type-xs text-[var(--text-muted)]">
                      {String(row.code)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-[var(--space-4)] border-t border-[var(--border)] pt-[var(--space-4)]">
            <h2 className="type-md font-semibold">Pricing units</h2>
            <EdgePermissionGate permission="platform:pricing:manage">
              <Button
                size="sm"
                data-testid="pricing-unit-open"
                onClick={() => {
                  setFormError(null);
                  setPricingUnitOpen(true);
                }}
              >
                Create pricing unit
              </Button>
            </EdgePermissionGate>
            {pricingUnitsQuery.isLoading ? (
              <EdgeLoadingState />
            ) : (pricingUnitsQuery.data?.length ?? 0) === 0 ? (
              <EdgeEmptyState
                title="No pricing units"
                description="Units stay empty until validated metering definitions exist."
              />
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {(pricingUnitsQuery.data ?? []).map((row) => (
                  <li key={row.id} className="py-[var(--space-2)]">
                    <p className="type-sm font-medium">{row.name}</p>
                    <p className="type-xs text-[var(--text-muted)]">{row.code}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-[var(--space-4)] border-t border-[var(--border)] pt-[var(--space-4)]">
            <h2 className="type-md font-semibold">Pricing models & usage metrics</h2>
            <EdgePermissionGate permission="platform:pricing:manage">
              <div className="grid max-w-xl gap-[var(--space-3)]">
                <Button
                  size="sm"
                  data-testid="pricing-model-open"
                  onClick={() => {
                    setFormError(null);
                    setPricingModelOpen(true);
                  }}
                >
                  Create pricing model
                </Button>
              </div>
              <div className="grid max-w-xl gap-[var(--space-3)] mt-[var(--space-4)]">
                <Button
                  size="sm"
                  data-testid="usage-metric-open"
                  onClick={() => {
                    setFormError(null);
                    setUsageMetricOpen(true);
                  }}
                >
                  Create usage metric
                </Button>
              </div>
            </EdgePermissionGate>
            {(pricingModelsQuery.data?.length ?? 0) === 0 &&
            (usageMetricsQuery.data?.length ?? 0) === 0 ? (
              <EdgeEmptyState
                title="No models or usage metrics"
                description="Recorded only from validated pricing decisions — never invented."
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <ul className="divide-y divide-[var(--border)]">
                  {(pricingModelsQuery.data ?? []).map((row) => (
                    <li key={String(row.id)} className="py-[var(--space-2)]">
                      <p className="type-sm font-medium">{String(row.name)}</p>
                      <p className="type-xs text-[var(--text-muted)]">
                        {String(row.code)} · {String(row.modelType ?? "—")}
                      </p>
                    </li>
                  ))}
                </ul>
                <ul className="divide-y divide-[var(--border)]">
                  {(usageMetricsQuery.data ?? []).map((row) => (
                    <li key={String(row.id)} className="py-[var(--space-2)]">
                      <p className="type-sm font-medium">{String(row.name)}</p>
                      <p className="type-xs text-[var(--text-muted)]">
                        {String(row.code)}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      ) : null}

      {tab === "enterprise" ? (
        <section className="space-y-[var(--space-4)]">
          <EdgePermissionGate permission="platform:commercial:plans:manage">
            <div className="grid max-w-xl gap-[var(--space-3)]">
              <h2 className="type-md font-semibold">
                Create enterprise template
              </h2>
              <p className="type-xs text-[var(--text-muted)]">
                Deployment profile is required for readiness. Enterprise is
                negotiated — not automatically On-Premise.
              </p>
              <Button
                size="sm"
                data-testid="enterprise-template-open"
                onClick={() => {
                  setFormError(null);
                  setEnterpriseOpen(true);
                }}
              >
                Create enterprise template
              </Button>
            </div>
          </EdgePermissionGate>
          {enterpriseQuery.isLoading ? (
            <EdgeLoadingState />
          ) : enterpriseQuery.isError ? (
            <EdgeErrorState description="Unable to load enterprise templates." />
          ) : (enterpriseQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="No enterprise templates"
              description="Enterprise is a negotiated commercial model — not automatically On-Premise."
            />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {enterpriseQuery.data?.map((row) => (
                <li
                  key={row.id}
                  className="flex justify-between gap-2 py-[var(--space-3)]"
                >
                  <div>
                    <p className="type-sm font-medium">{row.name}</p>
                    <p className="type-xs text-[var(--text-muted)]">{row.code}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge>{row.status}</Badge>
                    <EdgePermissionGate permission="platform:commercial:readiness:evaluate">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={evaluateOffer.isPending}
                        onClick={() =>
                          evaluateOffer.mutate({
                            offerType: "ENTERPRISE_TEMPLATE",
                            offerId: row.id,
                          })
                        }
                      >
                        Evaluate
                      </Button>
                    </EdgePermissionGate>
                    {row.status !== "PUBLISHED" ? (
                      <EdgePermissionGate permission="platform:commercial:offers:publish">
                        <Button
                          type="button"
                          size="sm"
                          disabled={publishEnterprise.isPending}
                          onClick={() => publishEnterprise.mutate(row.id)}
                        >
                          Publish
                        </Button>
                      </EdgePermissionGate>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {tab === "personas" ? (
        <section className="space-y-[var(--space-5)]">
          {personasQuery.isLoading ? (
            <EdgeLoadingState />
          ) : personasQuery.isError ? (
            <EdgeErrorState description="Unable to load personas." />
          ) : (personasQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="No personas"
              description="Personas are role models, not CRM contacts."
            />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {personasQuery.data?.map((row) => (
                <li
                  key={row.id}
                  className="flex justify-between gap-2 py-[var(--space-3)]"
                >
                  <div>
                    <p className="type-sm font-medium">{row.name}</p>
                    <p className="type-xs text-[var(--text-muted)]">
                      {row.code} · {row.roleLabel}
                    </p>
                  </div>
                  <Badge>{row.status}</Badge>
                </li>
              ))}
            </ul>
          )}

          <div className="border-t border-[var(--border)] pt-[var(--space-4)] space-y-[var(--space-4)]">
            <EdgePermissionGate permission="platform:commercial:personas:manage">
              <Button
                size="sm"
                data-testid="persona-open"
                onClick={() => {
                  setFormError(null);
                  setPersonaOpen(true);
                }}
              >
                Create persona
              </Button>
            </EdgePermissionGate>

            <h2 className="type-md font-semibold">Value propositions</h2>
            <p className="type-xs text-[var(--text-muted)]">
              Positioning statements tied to product + vertical. Quantitative
              claims require evidence.
            </p>
            <EdgePermissionGate permission="platform:commercial:value_props:manage">
              <Button
                size="sm"
                data-testid="value-prop-open"
                onClick={() => {
                  setFormError(null);
                  setValuePropOpen(true);
                }}
              >
                Create value proposition
              </Button>
            </EdgePermissionGate>
            {valuePropsQuery.isLoading ? (
              <EdgeLoadingState />
            ) : (valuePropsQuery.data?.length ?? 0) === 0 ? (
              <EdgeEmptyState
                title="No value propositions"
                description="Value props stay empty until product marketing records them."
              />
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {(valuePropsQuery.data ?? []).map((row) => (
                  <li key={String(row.id)} className="py-[var(--space-2)]">
                    <p className="type-sm font-medium">{String(row.name)}</p>
                    <p className="type-xs text-[var(--text-muted)]">
                      {String(row.code)}
                    </p>
                  </li>
                ))}
              </ul>
            )}

            <h2 className="type-md font-semibold">Buying committees & journeys</h2>
            <EdgePermissionGate permission="platform:commercial:personas:manage">
              <div className="grid max-w-xl gap-[var(--space-3)]">
                <Button
                  size="sm"
                  data-testid="buying-committee-open"
                  onClick={() => {
                    setFormError(null);
                    setBuyingCommitteeOpen(true);
                  }}
                >
                  Create buying committee
                </Button>
              </div>
              <div className="grid max-w-xl gap-[var(--space-3)]">
                <Button
                  size="sm"
                  data-testid="decision-journey-open"
                  onClick={() => {
                    setFormError(null);
                    setDecisionJourneyOpen(true);
                  }}
                >
                  Create decision journey
                </Button>
              </div>
            </EdgePermissionGate>
            {(buyingCommitteesQuery.data?.length ?? 0) === 0 &&
            (decisionJourneysQuery.data?.length ?? 0) === 0 ? (
              <EdgeEmptyState
                title="No committees or journeys"
                description="Commercial buying maps stay empty until product marketing defines them."
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <ul className="divide-y divide-[var(--border)]">
                  {(buyingCommitteesQuery.data ?? []).map((row) => (
                    <li key={String(row.id)} className="py-[var(--space-2)]">
                      <p className="type-sm font-medium">{String(row.name)}</p>
                      <p className="type-xs text-[var(--text-muted)]">
                        {String(row.code)}
                      </p>
                    </li>
                  ))}
                </ul>
                <ul className="divide-y divide-[var(--border)]">
                  {(decisionJourneysQuery.data ?? []).map((row) => (
                    <li key={String(row.id)} className="py-[var(--space-2)]">
                      <p className="type-sm font-medium">{String(row.name)}</p>
                      <p className="type-xs text-[var(--text-muted)]">
                        {String(row.code)}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      ) : null}

      {tab === "configurator" ? (
        <section className="space-y-[var(--space-5)]">
          <p className="type-sm text-[var(--text-secondary)]">
            Deterministic eligibility check. Never grants entitlements or
            creates subscriptions.
          </p>
          <div className="grid max-w-xl gap-[var(--space-3)]">
            <h2 className="type-md font-semibold">Manual configure</h2>
            <Button
              size="sm"
              data-testid="manual-configure-open"
              onClick={() => {
                setFormError(null);
                setConfigResult(null);
                setManualConfigureOpen(true);
              }}
            >
              Evaluate configuration
            </Button>
          </div>

          <div className="grid max-w-xl gap-[var(--space-3)] border-t border-[var(--border)] pt-[var(--space-4)]">
            <h2 className="type-md font-semibold">Guided offer wizard</h2>
            <p className="type-xs text-[var(--text-muted)]">
              Recommendation only — does not grant entitlements or create a
              subscription.
            </p>
            <Button
              size="sm"
              data-testid="offer-wizard-open"
              onClick={() => {
                setFormError(null);
                setWizardResult(null);
                setOfferWizardOpen(true);
              }}
            >
              Run wizard
            </Button>
          </div>
        </section>
      ) : null}

            {/* Formulaires convertis en EdgeFormModal : rendus hors des
          conditionnels de section/onglet (même gate de permission que le
          formulaire d'origine) pour survivre aux changements d'onglet. */}
      <EdgePermissionGate permission="platform:commercial:markets:manage">
        <EdgeFormModal
          open={marketOpen}
          onOpenChange={setMarketOpen}
          title="Register market"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!scopeVerticalId) {
              setFormError(
                "Select a product (vertical) or enter a workspace before registering a market.",
              );
              return;
            }
            createMarket.mutate();
          }}
          submitting={createMarket.isPending}
          submitLabel="Create market"
          error={formError}
          testId="market-form"
        >
          <Field label="Code" required>
            <Input
              value={marketCode}
              onChange={(e) => setMarketCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Name" required>
            <Input
              value={marketName}
              onChange={(e) => setMarketName(e.target.value)}
              required
            />
          </Field>
          <Field label="Description">
            <Textarea
              value={marketDescription}
              onChange={(e) => setMarketDescription(e.target.value)}
              rows={3}
            />
          </Field>
          <Field label="Geographic scope" hint="e.g. FR, EU, GLOBAL">
            <Input
              value={marketGeographicScope}
              onChange={(e) => setMarketGeographicScope(e.target.value)}
            />
          </Field>
          <p className="type-sm text-[var(--text-secondary)]">
            Product / vertical scope:{" "}
            <span className="font-medium text-[var(--text-primary)]">
              {scopeVerticalLabel ?? "not set — select a product above"}
            </span>
          </p>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgeFormModal
        open={researchProjectOpen}
        onOpenChange={setResearchProjectOpen}
        title="Research projects"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          if (!researchMarketId.trim()) {
            setFormError("Select a market before starting research.");
            return;
          }
          void edgeApi
            .createCommercialResearchProject({
              marketId: researchMarketId,
              code: researchCode,
              title: researchTitle,
              researchQuestion: researchQuestion.trim() || null,
              hypothesis: researchHypothesis.trim() || null,
              methodology: researchMethodology.trim() || null,
              ownerRef: researchOwnerRef.trim() || null,
              geographicScope: researchGeographicScope.trim() || null,
            })
            .then(() => {
              setResearchCode("");
              setResearchTitle("");
              setResearchQuestion("");
              setResearchHypothesis("");
              setResearchMethodology("");
              setResearchOwnerRef("");
              setResearchGeographicScope("");
              setResearchProjectOpen(false);
              void researchProjectsQuery.refetch();
            })
            .catch((err) => {
              setFormError(
                err instanceof EdgeApiError
                  ? err.message
                  : "Research project failed",
              );
            });
        }}
        submitLabel="Start project"
        error={formError}
        testId="research-project-form"
      >
        <Field label="Market" required>
          <ListOrUuidField
            value={researchMarketId}
            onChange={setResearchMarketId}
            options={(marketsQuery.data?.items ?? []).map((m) => ({
              id: m.id,
              label: `${m.code} — ${m.name}`,
            }))}
            placeholder="Select market"
            fallbackPlaceholder="Market ID"
            required
          />
        </Field>
        <Field label="Project code" required>
          <Input
            value={researchCode}
            onChange={(e) => setResearchCode(e.target.value)}
            required
          />
        </Field>
        <Field label="Title" required>
          <Input
            value={researchTitle}
            onChange={(e) => setResearchTitle(e.target.value)}
            required
          />
        </Field>
        <Field label="Research question">
          <Textarea
            value={researchQuestion}
            onChange={(e) => setResearchQuestion(e.target.value)}
            rows={2}
          />
        </Field>
        <Field label="Hypothesis">
          <Textarea
            value={researchHypothesis}
            onChange={(e) => setResearchHypothesis(e.target.value)}
            rows={2}
          />
        </Field>
        <Field label="Methodology">
          <Input
            value={researchMethodology}
            onChange={(e) => setResearchMethodology(e.target.value)}
          />
        </Field>
        <Field label="Owner ref">
          <Input
            value={researchOwnerRef}
            onChange={(e) => setResearchOwnerRef(e.target.value)}
            placeholder="e.g. research-ops@company"
          />
        </Field>
        <Field label="Geographic scope" hint="e.g. FR, EU, GLOBAL">
          <Input
            value={researchGeographicScope}
            onChange={(e) => setResearchGeographicScope(e.target.value)}
          />
        </Field>
      </EdgeFormModal>

      <EdgePermissionGate permission="platform:commercial:icp:manage">
        <EdgeFormModal
          open={icpOpen}
          onOpenChange={setIcpOpen}
          title="Create ICP"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!productId || !scopeVerticalId) {
              setFormError(
                "Select a product above — it is the commercial name for the vertical.",
              );
              return;
            }
            createIcp.mutate();
          }}
          submitting={createIcp.isPending}
          submitLabel="Create ICP"
          error={formError}
          testId="icp-form"
        >
          <Field label="Code" required>
            <Input
              value={icpCode}
              onChange={(e) => setIcpCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Name" required>
            <Input
              value={icpName}
              onChange={(e) => setIcpName(e.target.value)}
              required
            />
          </Field>
          <Field label="Description">
            <Textarea
              value={icpDescription}
              onChange={(e) => setIcpDescription(e.target.value)}
              rows={3}
            />
          </Field>
          <p className="type-sm text-[var(--text-secondary)]">
            Product / vertical scope:{" "}
            <span className="font-medium text-[var(--text-primary)]">
              {selectedProduct
                ? `${selectedProduct.code} — ${selectedProduct.name}`
                : scopeVerticalLabel ?? "select a product above"}
            </span>
          </p>
          <Field label="Segment IDs" hint="Comma-separated segment UUIDs">
            <Input
              value={icpSegmentIds}
              onChange={(e) => setIcpSegmentIds(e.target.value)}
              placeholder="uuid, uuid"
            />
          </Field>
          <Field
            label="Attributes"
            hint='Optional JSON object, e.g. {"companySize":"50-200"}'
          >
            <Textarea
              value={icpAttributesJson}
              onChange={(e) => setIcpAttributesJson(e.target.value)}
              rows={3}
              placeholder="{}"
            />
          </Field>
          <Field
            label="Scoring"
            hint='Optional JSON object, e.g. {"priority":0.8}'
          >
            <Textarea
              value={icpScoringJson}
              onChange={(e) => setIcpScoringJson(e.target.value)}
              rows={3}
              placeholder="{}"
            />
          </Field>
          <Field label="Attractiveness score" hint="Merged into scoring">
            <Input
              type="number"
              step="any"
              value={icpScoreAttractiveness}
              onChange={(e) => setIcpScoreAttractiveness(e.target.value)}
            />
          </Field>
          <Field label="Fit score" hint="Merged into scoring">
            <Input
              type="number"
              step="any"
              value={icpScoreFit}
              onChange={(e) => setIcpScoreFit(e.target.value)}
            />
          </Field>
          <Field label="Readiness score" hint="Merged into scoring">
            <Input
              type="number"
              step="any"
              value={icpScoreReadiness}
              onChange={(e) => setIcpScoreReadiness(e.target.value)}
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:commercial:packages:manage">
              <EdgeFormModal
          open={offerMetaOpen}
          onOpenChange={(open) => {
            setOfferMetaOpen(open);
            if (!open) setOfferMetaId(null);
          }}
          title={
            offerMetaKind === "package"
              ? "Edit package get-started metadata"
              : "Edit addon get-started metadata"
          }
          onSubmit={(e) => {
            e.preventDefault();
            setFormError(null);
            try {
              const raw = offerMetaJson.trim();
              if (raw) JSON.parse(raw);
            } catch {
              setFormError("Metadata must be valid JSON");
              return;
            }
            updateOfferMetadata.mutate();
          }}
          submitting={updateOfferMetadata.isPending}
          submitLabel="Save"
          error={formError}
          size="md"
          testId="offer-meta-edit-form"
        >
          <div className="grid gap-[var(--space-3)]">
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Name
              </span>
              <input
                className={fieldControlClass}
                value={offerMetaName}
                onChange={(e) => setOfferMetaName(e.target.value)}
              />
            </label>
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Description
              </span>
              <Textarea
                value={offerMetaDescription}
                onChange={(e) => setOfferMetaDescription(e.target.value)}
                rows={2}
              />
            </label>
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Metadata JSON (profileSlugs, slug, marketingCode…)
              </span>
              <Textarea
                value={offerMetaJson}
                onChange={(e) => setOfferMetaJson(e.target.value)}
                rows={8}
              />
            </label>
          </div>
        </EdgeFormModal>

<EdgeFormModal
          open={packageOpen}
          onOpenChange={setPackageOpen}
          title="Create solution package"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!productId) {
              setFormError(
                "Select a product above (commercial name for the vertical).",
              );
              return;
            }
            createPackage.mutate();
          }}
          submitting={createPackage.isPending}
          submitLabel="Create package"
          error={formError}
          testId="package-form"
        >
          <Field label="Code" required>
            <Input
              value={pkgCode}
              onChange={(e) => setPkgCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Name" required>
            <Input
              value={pkgName}
              onChange={(e) => setPkgName(e.target.value)}
              required
            />
          </Field>
          <Field label="Description">
            <Textarea
              value={pkgDescription}
              onChange={(e) => setPkgDescription(e.target.value)}
              rows={3}
            />
          </Field>
          <Field label="Package type">
            <Select
              value={pkgType}
              onChange={(e) => setPkgType(e.target.value)}
            >
              {PACKAGE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate
        permission={[...CAPABILITY_MANAGE_PERMISSIONS]}
        match="any"
      >
        <EdgeFormModal
          open={capabilityOpen}
          onOpenChange={setCapabilityOpen}
          title="Link capability"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (
              !capabilityTarget.offerId.trim() ||
              !capabilityTarget.capabilityId.trim()
            ) {
              setFormError("Offer and capability are required.");
              return;
            }
            const fn =
              capabilityTarget.offerType === "plan"
                ? edgeApi.addCommercialPlanCapability
                : capabilityTarget.offerType === "addon"
                  ? edgeApi.addCommercialAddonCapability
                  : edgeApi.addSolutionPackageCapability;
            const parsedLimit = Number(capabilityTarget.numericLimit);
            const numericLimit =
              capabilityTarget.numericLimit.trim() !== "" &&
              Number.isFinite(parsedLimit) &&
              parsedLimit >= 0
                ? Math.floor(parsedLimit)
                : undefined;
            setFormError(null);
            void fn(capabilityTarget.offerId, {
              capabilityId: capabilityTarget.capabilityId,
              inclusionType: capabilityTarget.inclusionType,
              ...(numericLimit != null ? { numericLimit } : {}),
            })
              .then(() => {
                setCapabilityTarget((c) => ({
                  ...c,
                  capabilityId: "",
                  numericLimit: "",
                }));
                setCapabilityOpen(false);
                void queryClient.invalidateQueries({
                  queryKey: ["edge", "commercial", "offer-capabilities"],
                });
                void queryClient.invalidateQueries({
                  queryKey: ["edge", "commercial", "plans"],
                });
              })
              .catch((err: unknown) => {
                setFormError(
                  err instanceof EdgeApiError
                    ? err.message
                    : err instanceof Error
                      ? err.message
                      : "Failed to link capability",
                );
              });
          }}
          submitLabel="Link capability"
          error={formError}
          testId="capability-form"
          steps={[
            {
              id: "offer",
              label: "Offer",
              content: (
                <>
                  <Field label="Offer type" required>
                    <Select
                      value={capabilityTarget.offerType}
                      onChange={(e) =>
                        setCapabilityTarget((c) => ({
                          ...c,
                          offerType: e.target.value as
                            | "package"
                            | "plan"
                            | "addon",
                          offerId: "",
                        }))
                      }
                    >
                      <option value="package">Package</option>
                      <option value="plan">Plan</option>
                      <option value="addon">Add-on</option>
                    </Select>
                  </Field>
                  <Field label="Offer" required>
                    <ListOrUuidField
                      value={capabilityTarget.offerId}
                      onChange={(offerId) =>
                        setCapabilityTarget((c) => ({ ...c, offerId }))
                      }
                      options={capabilityOfferOptions}
                      placeholder="Select offer"
                      fallbackPlaceholder="Offer ID"
                      required
                      aria-label="Capability offer"
                    />
                  </Field>
                </>
              ),
            },
            {
              id: "capability",
              label: "Capability & quota",
              content: (
                <>
                  <Field label="Capability" required>
                    <ListOrUuidField
                      value={capabilityTarget.capabilityId}
                      onChange={(capabilityId) =>
                        setCapabilityTarget((c) => ({ ...c, capabilityId }))
                      }
                      options={capabilityPickOptions}
                      placeholder="Select capability"
                      fallbackPlaceholder="P1 capability ID"
                      required
                      aria-label="Capability"
                    />
                  </Field>
                  <Field label="Inclusion type">
                    <Select
                      value={capabilityTarget.inclusionType}
                      onChange={(e) =>
                        setCapabilityTarget((c) => ({
                          ...c,
                          inclusionType: e.target.value,
                        }))
                      }
                      aria-label="Inclusion type"
                    >
                      {INCLUSION_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Numeric quota limit">
                    <Input
                      type="number"
                      min={0}
                      step={1}
                      value={capabilityTarget.numericLimit}
                      onChange={(e) =>
                        setCapabilityTarget((c) => ({
                          ...c,
                          numericLimit: e.target.value,
                        }))
                      }
                      aria-label="Numeric limit"
                    />
                  </Field>
                </>
              ),
            },
          ]}
        />
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:commercial:plans:manage">
        <EdgeFormModal
          open={planOpen}
          onOpenChange={setPlanOpen}
          title="Create plan"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!productId) {
              setFormError(
                "Select a product above (commercial name for the vertical).",
              );
              return;
            }
            createPlan.mutate();
          }}
          submitting={createPlan.isPending}
          submitLabel="Create plan"
          error={formError}
          testId="plan-form"
        >
          <Field label="Code" required>
            <Input
              value={planCode}
              onChange={(e) => setPlanCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Name" required>
            <Input
              value={planName}
              onChange={(e) => setPlanName(e.target.value)}
              required
            />
          </Field>
          <Field label="Description">
            <Textarea
              value={planDescription}
              onChange={(e) => setPlanDescription(e.target.value)}
              rows={3}
            />
          </Field>
          <Field label="Plan tier" required>
            <Select
              value={planTier}
              onChange={(e) => setPlanTier(e.target.value)}
            >
              {PLAN_TIERS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Solution package">
            <Select
              value={planPackageId}
              onChange={(e) => setPlanPackageId(e.target.value)}
            >
              <option value="">None</option>
              {(packagesQuery.data ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </Select>
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:commercial:addons:manage">
        <EdgeFormModal
          open={addonOpen}
          onOpenChange={setAddonOpen}
          title="Create add-on"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!productId) {
              setFormError(
                "Select a product above (commercial name for the vertical).",
              );
              return;
            }
            createAddon.mutate();
          }}
          submitting={createAddon.isPending}
          submitLabel="Create add-on"
          error={formError}
          testId="addon-form"
        >
          <Field label="Code" required>
            <Input
              value={addonCode}
              onChange={(e) => setAddonCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Name" required>
            <Input
              value={addonName}
              onChange={(e) => setAddonName(e.target.value)}
              required
            />
          </Field>
          <Field label="Description">
            <Textarea
              value={addonDescription}
              onChange={(e) => setAddonDescription(e.target.value)}
              rows={3}
            />
          </Field>
          <Field label="Add-on type">
            <Select
              value={addonType}
              onChange={(e) => setAddonType(e.target.value)}
            >
              {ADDON_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:commercial:addons:manage">
        <EdgeFormModal
          open={addonPlanOpen}
          onOpenChange={setAddonPlanOpen}
          title="Link add-on to plan"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (
              !addonPlanLink.addonId.trim() ||
              !addonPlanLink.planId.trim()
            ) {
              setFormError("Add-on and plan are required.");
              return;
            }
            linkAddonPlan.mutate();
          }}
          submitting={linkAddonPlan.isPending}
          submitLabel="Link add-on"
          error={formError}
          testId="addon-plan-form"
        >
          <Field label="Add-on" required>
            <ListOrUuidField
              value={addonPlanLink.addonId}
              onChange={(addonId) =>
                setAddonPlanLink((s) => ({ ...s, addonId }))
              }
              options={(addonsQuery.data ?? []).map((a) => ({
                id: a.id,
                label: `${a.code} — ${a.name}`,
              }))}
              placeholder="Select add-on"
              fallbackPlaceholder="Add-on ID"
              required
              aria-label="Add-on"
            />
          </Field>
          <Field label="Plan" required>
            <ListOrUuidField
              value={addonPlanLink.planId}
              onChange={(planId) =>
                setAddonPlanLink((s) => ({ ...s, planId }))
              }
              options={(plansQuery.data ?? []).map((p) => ({
                id: p.id,
                label: `${p.code} — ${p.name}`,
              }))}
              placeholder="Select plan"
              fallbackPlaceholder="Plan ID"
              required
              aria-label="Plan"
            />
          </Field>
          <Field label="Compatibility">
            <Select
              value={addonPlanLink.compatibility}
              onChange={(e) =>
                setAddonPlanLink((s) => ({
                  ...s,
                  compatibility: e.target.value,
                }))
              }
            >
              {ADDON_PLAN_COMPATIBILITY.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:pricing:manage">
        <EdgeFormModal
          open={priceBookOpen}
          onOpenChange={setPriceBookOpen}
          title="Create price book"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!productId) {
              setFormError(
                "Select a product above (commercial name for the vertical).",
              );
              return;
            }
            createBook.mutate();
          }}
          submitting={createBook.isPending}
          submitLabel="Create price book"
          error={formError}
          testId="price-book-form"
        >
          <Field label="Code" required>
            <Input
              value={bookCode}
              onChange={(e) => setBookCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Name" required>
            <Input
              value={bookName}
              onChange={(e) => setBookName(e.target.value)}
              required
            />
          </Field>
          <Field label="Currency" required>
            <Input
              value={bookCurrency}
              onChange={(e) => setBookCurrency(e.target.value)}
              required
              maxLength={3}
              placeholder="USD"
            />
          </Field>
          <Field label="Geographic scope">
            <Input
              value={bookGeographicScope}
              onChange={(e) => setBookGeographicScope(e.target.value)}
              placeholder="e.g. FR, EU"
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:pricing:manage">
        <EdgeFormModal
          open={priceEntryOpen}
          onOpenChange={setPriceEntryOpen}
          title="Add price entry"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!selectedBookId || !entryItemId || !entryAmount.trim()) {
              setFormError(
                "Price book, commercial item and decimal amount are required.",
              );
              return;
            }
            addEntry.mutate();
          }}
          submitting={addEntry.isPending}
          submitLabel="Add entry"
          error={formError}
          testId="price-entry-form"
        >
          <Field label="Price book" required>
            <Select
              value={selectedBookId}
              onChange={(e) => setSelectedBookId(e.target.value)}
              required
            >
              <option value="">Select price book</option>
              {(booksQuery.data ?? []).map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} ({b.currency})
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Item type" required>
            <Select
              value={entryItemType}
              onChange={(e) => {
                setEntryItemType(
                  e.target.value as "PLAN" | "PACKAGE" | "ADDON",
                );
                setEntryItemId("");
              }}
            >
              {PRICE_ITEM_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Commercial item" required>
            <Select
              value={entryItemId}
              onChange={(e) => setEntryItemId(e.target.value)}
              required
            >
              <option value="">Select item</option>
              {(entryItemType === "PLAN"
                ? (plansQuery.data ?? [])
                : entryItemType === "PACKAGE"
                  ? (packagesQuery.data ?? [])
                  : (addonsQuery.data ?? [])
              ).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.code} — {item.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Amount" required>
            <Input
              value={entryAmount}
              onChange={(e) => setEntryAmount(e.target.value)}
              required
              placeholder="Decimal string"
            />
          </Field>
          <Field label="Currency">
            <Input
              value={entryCurrency}
              onChange={(e) => setEntryCurrency(e.target.value)}
              maxLength={3}
            />
          </Field>
          <Field label="Billing frequency">
            <Select
              value={entryBillingFrequency}
              onChange={(e) => setEntryBillingFrequency(e.target.value)}
            >
              {BILLING_FREQUENCIES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Price source">
            <Select
              value={entryPriceSource}
              onChange={(e) =>
                setEntryPriceSource(
                  e.target.value as
                    | "MEASURED"
                    | "ESTIMATED"
                    | "NEEDS_RESEARCH",
                )
              }
              aria-label="Price source"
            >
              <option value="NEEDS_RESEARCH">NEEDS_RESEARCH (default)</option>
              <option value="ESTIMATED">ESTIMATED</option>
              <option value="MEASURED">MEASURED</option>
            </Select>
          </Field>
          <p className="type-xs text-[var(--text-muted)]">
            NEEDS_RESEARCH keeps the price book non-publishable until prices
            are researched (gate G11).
          </p>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgeFormModal
        open={pricingPreviewOpen}
        onOpenChange={setPricingPreviewOpen}
        title="Pricing preview"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          previewPrice.mutate();
        }}
        submitting={previewPrice.isPending}
        submitLabel="Preview"
        error={formError}
        testId="pricing-preview-form"
      >
        <Field label="Base amount" required>
          <Input
            value={previewAmount}
            onChange={(e) => setPreviewAmount(e.target.value)}
            required
          />
        </Field>
        <Field label="Currency" required>
          <Input
            value={previewCurrency}
            onChange={(e) => setPreviewCurrency(e.target.value)}
            required
            maxLength={3}
          />
        </Field>
        <Field label="Quantity" required>
          <Input
            value={previewQty}
            onChange={(e) => setPreviewQty(e.target.value)}
            required
          />
        </Field>
        <Field label="Model type">
          <Select
            value={previewModel}
            onChange={(e) => setPreviewModel(e.target.value)}
          >
            {PRICING_MODEL_TYPES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </Select>
        </Field>
        {previewResult ? (
          <p className="type-sm text-[var(--text-primary)]">
            Result: {previewResult}
          </p>
        ) : null}
      </EdgeFormModal>

      <EdgePermissionGate permission="platform:pricing:discounts:manage">
        <EdgeFormModal
          open={discountPolicyOpen}
          onOpenChange={setDiscountPolicyOpen}
          title="Discount policies"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            createDiscountPolicy.mutate();
          }}
          submitting={createDiscountPolicy.isPending}
          submitLabel="Create discount policy"
          error={formError}
          testId="discount-policy-form"
        >
          <Field label="Code" required>
            <Input
              value={discountCode}
              onChange={(e) => setDiscountCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Name" required>
            <Input
              value={discountName}
              onChange={(e) => setDiscountName(e.target.value)}
              required
            />
          </Field>
          <Field label="Discount type" required>
            <Select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value)}
            >
              {DISCOUNT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Max percentage" hint="Decimal string, e.g. 15">
            <Input
              value={discountMaxPercentage}
              onChange={(e) => setDiscountMaxPercentage(e.target.value)}
            />
          </Field>
          <Field label="Max amount" hint="Decimal string">
            <Input
              value={discountMaxAmount}
              onChange={(e) => setDiscountMaxAmount(e.target.value)}
            />
          </Field>
          <Field
            label="Approval matrix"
            hint='Optional JSON array, e.g. [{"maxPercent":10,"actorTier":"AE"}]'
          >
            <Textarea
              value={discountApprovalMatrixJson}
              onChange={(e) => setDiscountApprovalMatrixJson(e.target.value)}
              rows={4}
              placeholder="[]"
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:pricing:manage">
        <EdgeFormModal
          open={pricingModelOpen}
          onOpenChange={setPricingModelOpen}
          title="Create pricing model"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            createPricingModel.mutate();
          }}
          submitting={createPricingModel.isPending}
          submitLabel="Create pricing model"
          error={formError}
          testId="pricing-model-form"
        >
          <Field label="Model code" required>
            <Input
              value={pricingModelCode}
              onChange={(e) => setPricingModelCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Model name" required>
            <Input
              value={pricingModelName}
              onChange={(e) => setPricingModelName(e.target.value)}
              required
            />
          </Field>
          <Field label="Model type">
            <Select
              value={pricingModelType}
              onChange={(e) => setPricingModelType(e.target.value)}
            >
              {PRICING_MODEL_TYPES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Currency">
            <Input
              value={pricingModelCurrency}
              onChange={(e) => setPricingModelCurrency(e.target.value)}
              maxLength={3}
            />
          </Field>
          <Field label="Pricing unit">
            <Select
              value={pricingModelUnitId}
              onChange={(e) => setPricingModelUnitId(e.target.value)}
            >
              <option value="">None</option>
              {(pricingUnitsQuery.data ?? []).map((u) => (
                <option key={u.id} value={u.id}>
                  {u.code} — {u.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Components"
            hint='Optional JSON object, e.g. {"baseFee":100,"includedUnits":10}'
          >
            <Textarea
              value={pricingModelComponentsJson}
              onChange={(e) => setPricingModelComponentsJson(e.target.value)}
              rows={3}
              placeholder="{}"
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:pricing:manage">
        <EdgeFormModal
          open={usageMetricOpen}
          onOpenChange={setUsageMetricOpen}
          title="Create usage metric"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            createUsageMetric.mutate();
          }}
          submitting={createUsageMetric.isPending}
          submitLabel="Create usage metric"
          error={formError}
          testId="usage-metric-form"
        >
          <Field label="Metric code" required>
            <Input
              value={usageMetricCode}
              onChange={(e) => setUsageMetricCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Metric name" required>
            <Input
              value={usageMetricName}
              onChange={(e) => setUsageMetricName(e.target.value)}
              required
            />
          </Field>
          <Field label="Description">
            <Textarea
              value={usageMetricDescription}
              onChange={(e) => setUsageMetricDescription(e.target.value)}
              rows={2}
            />
          </Field>
          <Field label="Source event">
            <Input
              value={usageMetricSourceEvent}
              onChange={(e) => setUsageMetricSourceEvent(e.target.value)}
              placeholder="e.g. api.request.completed"
            />
          </Field>
          <Field label="Pricing unit">
            <Select
              value={usageMetricPricingUnitId}
              onChange={(e) => setUsageMetricPricingUnitId(e.target.value)}
            >
              <option value="">None</option>
              {(pricingUnitsQuery.data ?? []).map((u) => (
                <option key={u.id} value={u.id}>
                  {u.code} — {u.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Aggregation window">
            <Select
              value={usageMetricAggregationWindow}
              onChange={(e) => setUsageMetricAggregationWindow(e.target.value)}
            >
              <option value="">None</option>
              {AGGREGATION_WINDOWS.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Aggregation method">
            <Select
              value={usageMetricAggregationMethod}
              onChange={(e) => setUsageMetricAggregationMethod(e.target.value)}
            >
              <option value="">None</option>
              {AGGREGATION_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Deduplication">
            <Checkbox
              checked={usageMetricDedupRequired}
              onChange={(e) => setUsageMetricDedupRequired(e.target.checked)}
            >
              Deduplication required
            </Checkbox>
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:pricing:manage">
        <EdgeFormModal
          open={pricingUnitOpen}
          onOpenChange={setPricingUnitOpen}
          title="Create pricing unit"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            createPricingUnit.mutate();
          }}
          submitting={createPricingUnit.isPending}
          submitLabel="Create pricing unit"
          error={formError}
          testId="pricing-unit-form"
        >
          <Field label="Code" required>
            <Input
              value={pricingUnitCode}
              onChange={(e) => setPricingUnitCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Name" required>
            <Input
              value={pricingUnitName}
              onChange={(e) => setPricingUnitName(e.target.value)}
              required
            />
          </Field>
          <Field label="Description">
            <Textarea
              value={pricingUnitDescription}
              onChange={(e) => setPricingUnitDescription(e.target.value)}
              rows={2}
            />
          </Field>
          <Field label="Unit category">
            <Input
              value={pricingUnitCategory}
              onChange={(e) => setPricingUnitCategory(e.target.value)}
              placeholder="e.g. USER, LOCATION, TRANSACTION"
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:commercial:value_props:manage">
        <EdgeFormModal
          open={valuePropOpen}
          onOpenChange={setValuePropOpen}
          title="Create value proposition"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!productId.trim() || !scopeVerticalId) {
              setFormError(
                "Select a product above — it is the commercial name for the vertical.",
              );
              return;
            }
            createValueProp.mutate();
          }}
          submitting={createValueProp.isPending}
          submitLabel="Create value proposition"
          error={formError}
          testId="value-prop-form"
        >
          <Field label="Code" required>
            <Input
              value={vpCode}
              onChange={(e) => setVpCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Name" required>
            <Input
              value={vpName}
              onChange={(e) => setVpName(e.target.value)}
              required
            />
          </Field>
          <p className="type-sm text-[var(--text-secondary)]">
            Product / vertical scope:{" "}
            <span className="font-medium text-[var(--text-primary)]">
              {selectedProduct
                ? `${selectedProduct.code} — ${selectedProduct.name}`
                : scopeVerticalLabel ?? "select a product above"}
            </span>
          </p>
          <Field label="Target audience">
            <Input
              value={vpTargetAudience}
              onChange={(e) => setVpTargetAudience(e.target.value)}
            />
          </Field>
          <Field label="Customer problem">
            <Textarea
              value={vpCustomerProblem}
              onChange={(e) => setVpCustomerProblem(e.target.value)}
              rows={2}
            />
          </Field>
          <Field label="Proposed solution">
            <Textarea
              value={vpProposedSolution}
              onChange={(e) => setVpProposedSolution(e.target.value)}
              rows={2}
            />
          </Field>
          <Field
            label="Expected outcome"
            hint="Quantitative % claims require evidence on the API"
          >
            <Textarea
              value={vpExpectedOutcome}
              onChange={(e) => setVpExpectedOutcome(e.target.value)}
              rows={2}
            />
          </Field>
          <Field label="Differentiation">
            <Textarea
              value={vpDifferentiation}
              onChange={(e) => setVpDifferentiation(e.target.value)}
              rows={2}
            />
          </Field>
          <Field label="Positioning statement">
            <Textarea
              value={vpPositioning}
              onChange={(e) => setVpPositioning(e.target.value)}
              rows={2}
            />
          </Field>
          <Field label="Limitations">
            <Textarea
              value={vpLimitations}
              onChange={(e) => setVpLimitations(e.target.value)}
              rows={2}
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:commercial:catalog:manage">
        <EdgeFormModal
          open={eligibilityOpen}
          onOpenChange={setEligibilityOpen}
          title="Create eligibility policy"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            createEligibility.mutate();
          }}
          submitting={createEligibility.isPending}
          submitLabel="Create eligibility policy"
          error={formError}
          testId="eligibility-policy-form"
        >
          <Field label="Code" required>
            <Input
              value={eligCode}
              onChange={(e) => setEligCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Name" required>
            <Input
              value={eligName}
              onChange={(e) => setEligName(e.target.value)}
              required
            />
          </Field>
          <Field label="Offer type">
            <Select
              value={eligOfferType}
              onChange={(e) => setEligOfferType(e.target.value)}
            >
              {ELIGIBILITY_OFFER_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Offer ID" hint="Optional UUID of the target offer">
            <Input
              value={eligOfferId}
              onChange={(e) => setEligOfferId(e.target.value)}
              placeholder="Optional"
            />
          </Field>
          <Field
            label="Rules"
            hint='JSON object, e.g. {"allowedGeographicScopes":["EU"]}'
          >
            <Textarea
              value={eligRulesJson}
              onChange={(e) => setEligRulesJson(e.target.value)}
              rows={4}
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:commercial:plans:manage">
        <EdgeFormModal
          open={enterpriseOpen}
          onOpenChange={setEnterpriseOpen}
          title="Create enterprise template"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!productId) {
              setFormError(
                "Select a product above (commercial name for the vertical).",
              );
              return;
            }
            createEnterprise.mutate();
          }}
          submitting={createEnterprise.isPending}
          submitLabel="Create enterprise template"
          error={formError}
          testId="enterprise-template-form"
        >
          <Field label="Code" required>
            <Input
              value={entCode}
              onChange={(e) => setEntCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Name" required>
            <Input
              value={entName}
              onChange={(e) => setEntName(e.target.value)}
              required
            />
          </Field>
          <Field label="Description">
            <Textarea
              value={entDescription}
              onChange={(e) => setEntDescription(e.target.value)}
              rows={3}
            />
          </Field>
          <Field label="Deployment mode" required>
            <Select
              value={entDeploymentMode}
              onChange={(e) => setEntDeploymentMode(e.target.value)}
            >
              {DEPLOYMENT_MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Solution package">
            <Select
              value={entPackageId}
              onChange={(e) => setEntPackageId(e.target.value)}
            >
              <option value="">None</option>
              {(packagesQuery.data ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Base plan">
            <Select
              value={entBasePlanId}
              onChange={(e) => setEntBasePlanId(e.target.value)}
            >
              <option value="">None</option>
              {(plansQuery.data ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Support profile"
            hint='JSON object, e.g. {"tier":"PREMIUM"}'
          >
            <Textarea
              value={entSupportProfile}
              onChange={(e) => setEntSupportProfile(e.target.value)}
              rows={2}
              placeholder="{}"
            />
          </Field>
          <Field
            label="SLA profile"
            hint='JSON object, e.g. {"uptime":"99.9"}'
          >
            <Textarea
              value={entSlaProfile}
              onChange={(e) => setEntSlaProfile(e.target.value)}
              rows={2}
              placeholder="{}"
            />
          </Field>
          <Field label="Approval level required">
            <Input
              value={entApprovalLevel}
              onChange={(e) => setEntApprovalLevel(e.target.value)}
              placeholder="e.g. DIRECTOR"
            />
          </Field>
          <Field label="Negotiable terms" hint="Comma-separated">
            <Input
              value={entNegotiableTerms}
              onChange={(e) => setEntNegotiableTerms(e.target.value)}
              placeholder="payment terms, volume discount"
            />
          </Field>
          <Field label="Non-negotiable terms" hint="Comma-separated">
            <Input
              value={entNonNegotiableTerms}
              onChange={(e) => setEntNonNegotiableTerms(e.target.value)}
              placeholder="data residency, audit rights"
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:commercial:personas:manage">
        <EdgeFormModal
          open={personaOpen}
          onOpenChange={setPersonaOpen}
          title="Create persona"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!personaRoleLabel.trim()) {
              setFormError("Role label is required.");
              return;
            }
            createPersona.mutate();
          }}
          submitting={createPersona.isPending}
          submitLabel="Create persona"
          error={formError}
          testId="persona-form"
        >
          <Field label="Code" required>
            <Input
              value={personaCode}
              onChange={(e) => setPersonaCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Name" required>
            <Input
              value={personaName}
              onChange={(e) => setPersonaName(e.target.value)}
              required
            />
          </Field>
          <Field label="Role label" required>
            <Input
              value={personaRoleLabel}
              onChange={(e) => setPersonaRoleLabel(e.target.value)}
              required
              placeholder="e.g. Pharmacy Owner"
            />
          </Field>
          <Field label="Influence level">
            <Input
              value={personaInfluence}
              onChange={(e) => setPersonaInfluence(e.target.value)}
              placeholder="HIGH | MEDIUM | LOW"
            />
          </Field>
          <Field label="Decision authority">
            <Input
              value={personaAuthority}
              onChange={(e) => setPersonaAuthority(e.target.value)}
              placeholder="APPROVER | INFLUENCER | USER"
            />
          </Field>
          <Field
            label="Attributes"
            hint='Optional JSON object, e.g. {"painPoints":["inventory"]}'
          >
            <Textarea
              value={personaAttributesJson}
              onChange={(e) => setPersonaAttributesJson(e.target.value)}
              rows={3}
              placeholder="{}"
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:commercial:personas:manage">
        <EdgeFormModal
          open={buyingCommitteeOpen}
          onOpenChange={setBuyingCommitteeOpen}
          title="Create buying committee"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            createBuyingCommittee.mutate();
          }}
          submitting={createBuyingCommittee.isPending}
          submitLabel="Create buying committee"
          error={formError}
          testId="buying-committee-form"
        >
          <Field label="Committee code" required>
            <Input
              value={committeeCode}
              onChange={(e) => setCommitteeCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Committee name" required>
            <Input
              value={committeeName}
              onChange={(e) => setCommitteeName(e.target.value)}
              required
            />
          </Field>
          <Field label="Roles" hint="Comma-separated role labels">
            <Input
              value={committeeRoles}
              onChange={(e) => setCommitteeRoles(e.target.value)}
              placeholder="Buyer, Champion, Economic buyer"
            />
          </Field>
          {(Array.isArray(segmentsQuery.data) &&
            segmentsQuery.data.length > 0) ||
          segmentsVerticalId ? (
            <Field label="Segment" hint="Optional market segment">
              <Select
                value={committeeSegmentId}
                onChange={(e) => setCommitteeSegmentId(e.target.value)}
              >
                <option value="">None</option>
                {(Array.isArray(segmentsQuery.data)
                  ? segmentsQuery.data
                  : []
                ).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:commercial:personas:manage">
        <EdgeFormModal
          open={decisionJourneyOpen}
          onOpenChange={setDecisionJourneyOpen}
          title="Create decision journey"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            createDecisionJourney.mutate();
          }}
          submitting={createDecisionJourney.isPending}
          submitLabel="Create decision journey"
          error={formError}
          testId="decision-journey-form"
        >
          <Field label="Journey code" required>
            <Input
              value={journeyCode}
              onChange={(e) => setJourneyCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Journey name" required>
            <Input
              value={journeyName}
              onChange={(e) => setJourneyName(e.target.value)}
              required
            />
          </Field>
          <Field label="Stages" hint="Comma-separated stage names">
            <Input
              value={journeyStages}
              onChange={(e) => setJourneyStages(e.target.value)}
              placeholder="Awareness, Evaluation, Decision"
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgeFormModal
        open={manualConfigureOpen}
        onOpenChange={setManualConfigureOpen}
        title="Manual configure"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          if (!productId || !configPlanId) {
            setFormError("Select a product and plan.");
            return;
          }
          configureOffer.mutate();
        }}
        submitting={configureOffer.isPending}
        submitLabel="Evaluate configuration"
        error={formError}
        testId="manual-configure-form"
      >
        <Field label="Mode" required>
          <Select
            value={configMode}
            onChange={(e) =>
              setConfigMode(
                e.target.value as (typeof CONFIGURATOR_MODES)[number],
              )
            }
          >
            {CONFIGURATOR_MODES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Plan" required>
          <Select
            value={configPlanId}
            onChange={(e) => setConfigPlanId(e.target.value)}
            required
          >
            <option value="">Select plan</option>
            {(plansQuery.data ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} — {p.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Package">
          <Select
            value={configPackageId}
            onChange={(e) => setConfigPackageId(e.target.value)}
          >
            <option value="">None</option>
            {(packagesQuery.data ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} — {p.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Add-ons" hint="Select zero or more add-ons">
          <div className="flex max-h-40 flex-col gap-[var(--space-2)] overflow-y-auto rounded-lg border border-[var(--border)] p-[var(--space-3)]">
            {(addonsQuery.data ?? []).length === 0 ? (
              <p className="type-xs text-[var(--text-muted)]">
                No add-ons for this product.
              </p>
            ) : (
              (addonsQuery.data ?? []).map((addon) => (
                <Checkbox
                  key={addon.id}
                  compact
                  checked={configAddonIds.includes(addon.id)}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setConfigAddonIds((prev) =>
                      checked
                        ? [...prev, addon.id]
                        : prev.filter((id) => id !== addon.id),
                    );
                  }}
                >
                  {addon.code} — {addon.name}
                </Checkbox>
              ))
            )}
          </div>
        </Field>
        <Field label="Geographic scope">
          <Input
            value={configGeographicScope}
            onChange={(e) => setConfigGeographicScope(e.target.value)}
          />
        </Field>
        <Field label="Deployment mode">
          <Select
            value={configDeploymentMode}
            onChange={(e) => setConfigDeploymentMode(e.target.value)}
          >
            <option value="">Unspecified</option>
            {DEPLOYMENT_MODES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </Select>
        </Field>
        {configResult ? (
          <p className="type-sm text-[var(--text-primary)]">{configResult}</p>
        ) : null}
      </EdgeFormModal>

      <EdgeFormModal
        open={offerWizardOpen}
        onOpenChange={setOfferWizardOpen}
        title="Guided offer wizard"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          runOfferWizard.mutate();
        }}
        submitting={runOfferWizard.isPending}
        submitLabel="Run wizard"
        error={formError}
        testId="offer-wizard-form"
        steps={[
          {
            id: "scope",
            label: "Scope",
            content: (
              <>
                <Field label="Product code" required>
                  <Select
                    value={wizardProductCode}
                    onChange={(e) =>
                      setWizardProductCode(
                        e.target.value as
                          | "SYNTIX_PHARMA"
                          | "OKAPI_RESTAURANT",
                      )
                    }
                  >
                    <option value="SYNTIX_PHARMA">SYNTIX_PHARMA</option>
                    <option value="OKAPI_RESTAURANT">OKAPI_RESTAURANT</option>
                  </Select>
                </Field>
                <Field label="Sites">
                  <Input
                    type="number"
                    min={0}
                    value={wizardSites}
                    onChange={(e) => setWizardSites(e.target.value)}
                  />
                </Field>
                <Field label="Users">
                  <Input
                    type="number"
                    min={0}
                    value={wizardUsers}
                    onChange={(e) => setWizardUsers(e.target.value)}
                  />
                </Field>
              </>
            ),
          },
          {
            id: "recommendation",
            label: "Needs & mode",
            content: (
              <>
                <Field
                  label="Needs"
                  hint="Comma-separated, e.g. delivery, analytics"
                >
                  <Input
                    value={wizardNeeds}
                    onChange={(e) => setWizardNeeds(e.target.value)}
                  />
                </Field>
                <Field label="Mode">
                  <Select
                    value={wizardMode}
                    onChange={(e) =>
                      setWizardMode(
                        e.target.value as "MANUAL" | "RULE_BASED" | "GUIDED",
                      )
                    }
                  >
                    <option value="GUIDED">GUIDED</option>
                    <option value="RULE_BASED">RULE_BASED</option>
                    <option value="MANUAL">MANUAL</option>
                  </Select>
                </Field>
                {wizardResult ? (
                  <p className="type-sm text-[var(--text-primary)]">
                    {wizardResult}
                  </p>
                ) : null}
              </>
            ),
          },
        ]}
      />
    </EdgeStudioShell>
  );
}
