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
      throw new Error(`${label} doit être un objet JSON`);
    }
    return parsed as Record<string, unknown>;
  } catch (err) {
    throw new Error(
      err instanceof Error ? err.message : `Non valide ${label} JSON`,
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
      throw new Error(`${label} doit être un tableau JSON`);
    }
    return parsed;
  } catch (err) {
    throw new Error(
      err instanceof Error ? err.message : `Non valide ${label} JSON`,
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
  { id: "catalog", label: "Catalogue", permission: "platform:commercial:catalog:read" },
  { id: "markets", label: "Marchés", permission: "platform:commercial:markets:read" },
  { id: "segments", label: "Segments", permission: "platform:commercial:catalog:read" },
  { id: "icps", label: "ICP", permission: "platform:commercial:icp:manage" },
  { id: "packages", label: "Packs", permission: "platform:commercial:packages:read" },
  { id: "plans", label: "Plans", permission: "platform:commercial:plans:read" },
  { id: "addons", label: "Modules complémentaires", permission: "platform:commercial:catalog:read" },
  { id: "pricing", label: "Tarification", permission: "platform:pricing:read" },
  { id: "enterprise", label: "Entreprise", permission: "platform:commercial:plans:read" },
  { id: "personas", label: "Personas", permission: "platform:commercial:personas:manage" },
  {
    id: "configurator",
    label: "Configurateur",
    permission: "platform:commercial:catalog:read",
  },
];

const COMMERCIAL_SECTION_IDS = TABS.map((t) => t.id) as Tab[];

const COMMERCIAL_STUDIO_GROUPS: { title: string; itemIds: Tab[] }[] = [
  { title: "Supervision", itemIds: ["supervision"] },
  { title: "Offres du catalogue", itemIds: ["catalog", "addons", "configurator"] },
  { title: "Markets/ICP", itemIds: ["markets", "segments", "icps"] },
  { title: "Packages/Plans", itemIds: ["packages", "plans", "pricing", "enterprise"] },
  { title: "Étude", itemIds: ["personas"] },
];

export default function EdgeCommercialPage() {
  return (
    <Suspense fallback={<EdgeLoadingState label="Chargement de l’espace commercial…" />}>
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

  const [offerMetaOpen, setOfferMetaOpen] = useState(false);
  const [offerMetaKind, setOfferMetaKind] = useState<"package" | "addon">("package");
  const [offerMetaId, setOfferMetaId] = useState<string | null>(null);
  const [offerMetaName, setOfferMetaName] = useState("");
  const [offerMetaDescription, setOfferMetaDescription] = useState("");
  const [offerMetaJson, setOfferMetaJson] = useState("");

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
   * One vertical is the canonical identity and workspace scope.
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
          "Sélectionnez une verticale ou entrez dans un espace de travail pour le marché.",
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
        err instanceof EdgeApiError ? err.message : "Impossible de créer le marché",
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
        err instanceof EdgeApiError ? err.message : "Impossible de créer le plan",
      );
    },
  });

  const createIcp = useMutation({
    mutationFn: async () => {
      const verticalId =
        selectedProduct?.verticalId?.trim() || scopeVerticalId;
      if (!productId.trim() || !verticalId) {
        throw new Error(
          "Sélectionnez une verticale pour l’ICP.",
        );
      }
      const segmentIds = icpSegmentIds
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const attributes = parseOptionalJsonObject(
        icpAttributesJson,
        "Attributs",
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
            : "Impossible de créer l’ICP",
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
        err instanceof EdgeApiError ? err.message : "Impossible de créer le pack",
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
        err instanceof EdgeApiError ? err.message : "Impossible de créer le module complémentaire",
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
          : "Impossible de lier le module au plan",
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
        err instanceof EdgeApiError ? err.message : "Impossible d’ajouter l’entrée de prix",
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
            throw new Error(`${label} doit être un objet JSON`);
          }
          return parsed as Record<string, unknown>;
        } catch (err) {
          throw new Error(
            err instanceof Error ? err.message : `Non valide ${label} JSON`,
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
        supportProfile: parseProfile(entSupportProfile, "Profil de support"),
        slaProfile: parseProfile(entSlaProfile, "Profil de SLA"),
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
            : "Impossible de créer le modèle entreprise",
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
          "Attributs",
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
            : "Impossible de créer le persona",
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
        err instanceof EdgeApiError ? err.message : "Impossible de publier le pack",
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
        err instanceof EdgeApiError ? err.message : "Impossible de publier le module complémentaire",
      );
    },
  });

  const updateOfferMetadata = useMutation({
    mutationFn: async (): Promise<unknown> => {
      if (!offerMetaId) return;
      const raw = offerMetaJson.trim();
      const body = {
        name: offerMetaName.trim(),
        description: offerMetaDescription.trim() || null,
        ...(raw ? { metadata: JSON.parse(raw) as Record<string, unknown> } : {}),
      };
      return offerMetaKind === "package"
        ? edgeApi.updateSolutionPackage(offerMetaId, body)
        : edgeApi.updateCommercialAddon(offerMetaId, body);
    },
    onSuccess: async () => {
      setFormError(null);
      setOfferMetaOpen(false);
      setOfferMetaId(null);
      await queryClient.invalidateQueries({ queryKey: ["edge", "commercial"] });
    },
    onError: (err) => {
      setFormError(err instanceof EdgeApiError ? err.message : "Enregistrement impossible");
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
          : "Impossible de publier le modèle entreprise",
      );
    },
  });

  const evaluateOffer = useMutation({
    mutationFn: async (input: { offerType: string; offerId: string }) =>
      edgeApi.evaluateOfferReadiness(input.offerType, input.offerId),
    onSuccess: async (_data, vars) => {
      setFormError(null);
      setConfigResult(
        `Préparation ${vars.offerType}/${vars.offerId}: évalué`,
      );
    },
    onError: (err) => {
      setFormError(
        err instanceof EdgeApiError
          ? err.message
          : "Impossible d’évaluer la préparation",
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
          : "Impossible de créer la grille tarifaire",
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
          "Matrice d’approbation",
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
            : "Échec de la politique de remise",
      );
    },
  });

  const createPricingModel = useMutation({
    mutationFn: async () => {
      if (!productId) throw new Error("Sélectionnez d’abord une verticale.");
      return edgeApi.createCommercialPricingModel({
        code: pricingModelCode.trim(),
        name: pricingModelName.trim(),
        modelType: pricingModelType,
        productId,
        pricingUnitId: pricingModelUnitId.trim() || null,
        components: parseOptionalJsonObject(
          pricingModelComponentsJson,
          "Composants",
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
            : "Échec du modèle de tarification",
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
        err instanceof EdgeApiError ? err.message : "Échec de la métrique d’usage",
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
        err instanceof EdgeApiError ? err.message : "Échec du chargement des comités d’achat",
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
        err instanceof EdgeApiError ? err.message : "Échec du parcours de décision",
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
        `Décision : ${data.decision ?? "?"} · droits accordés : ${
          data.grantsEntitlements === false ? "no" : "?"
        } · non satisfaits : ${(data.unsatisfied ?? []).length}`,
      );
      setFormError(null);
    },
    onError: (err) => {
      setConfigResult(null);
      setFormError(
        err instanceof EdgeApiError ? err.message : "La configuration a échoué",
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
          : "Impossible de créer l’unité de tarification",
      );
    },
  });

  const createValueProp = useMutation({
    mutationFn: async () => {
      const verticalId =
        selectedProduct?.verticalId?.trim() || scopeVerticalId;
      if (!productId.trim() || !verticalId) {
        throw new Error(
          "Sélectionnez une verticale pour la proposition de valeur.",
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
            : "Impossible de créer la proposition de valeur",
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
            throw new Error("Les règles doivent être un objet JSON");
          }
          rules = parsed as Record<string, unknown>;
        } catch (err) {
          throw new Error(
            err instanceof Error ? err.message : "JSON des règles non valide",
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
            : "Impossible de créer la politique d’éligibilité",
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
          `Profil : ${data.resolvedProfileCode ?? "—"}`,
          `Plan : ${data.recommendedPlanCode ?? "—"}`,
          data.recommendedPackageCode
            ? `Pack : ${data.recommendedPackageCode}`
            : null,
          `Décision : ${decision}`,
          `grantsEntitlements: ${grants}`,
          `Non satisfaits : ${unsatisfiedCount}`,
          "Aucun abonnement créé",
        ]
          .filter(Boolean)
          .join(" · "),
      );
      setFormError(null);
    },
    onError: (err) => {
      setWizardResult(null);
      setFormError(
        err instanceof EdgeApiError ? err.message : "Échec de l’assistant d’offre",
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
        err instanceof EdgeApiError ? err.message : "L’aperçu a échoué",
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
      <EdgeForbiddenState description="Nécessite les permissions du catalogue commercial." />
    );
  }

  return (
    <EdgeStudioShell
      title="Écosystème commercial"
      domainLabel="Écosystème commercial"
      description="Une vue unique des verticales, marchés, ventes, abonnements et facturation. Le pipeline est présenté à part du revenu."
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
            label="Verticale"
            hint="Identité commerciale et technique de cet espace de travail."
          >
            <Select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              aria-label="Verticale"
            >
              <option value="">
                {activeVerticalId
                  ? "Espace de travail de la verticale active"
                  : "Toutes les verticales"}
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
              Périmètre technique de la verticale : {scopeVerticalLabel}
            </p>
          ) : null}
        </div>
      )}

      {tab === "catalog" ? (
        <section className="space-y-[var(--space-4)]">
          <div className="max-w-md">
            <Field label="Vue catalogue">
              <Select
                value={catalogView}
                onChange={(e) => setCatalogView(e.target.value)}
                aria-label="Vue catalogue"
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
            <EdgeErrorState description="Le catalogue n’a pas pu être chargé." />
          ) : (
            <div className="space-y-[var(--space-3)]">
              <p className="type-sm text-[var(--text-secondary)]">
                {catalogQuery.data?.note}
              </p>
              <p className="type-xs text-[var(--text-muted)]">
                Plans {catalogQuery.data?.plans?.length ?? 0} · Packs{" "}
                {catalogQuery.data?.packages?.length ?? 0} · Modules complémentaires{" "}
                {catalogQuery.data?.addons?.length ?? 0} · Grilles tarifaires{" "}
                {catalogQuery.data?.priceBooks?.length ?? 0} · Entreprise{" "}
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
                  title="Vue catalogue vide"
                  description="Aucune offre ne correspond encore à ces filtres."
                />
              ) : null}
            </div>
          )}

          <div className="space-y-[var(--space-4)] border-t border-[var(--border)] pt-[var(--space-4)]">
            <h2 className="type-md font-semibold">Politiques d’éligibilité</h2>
            <p className="type-xs text-[var(--text-muted)]">
              Règles d’éligibilité déterministes — n’inventez jamais de périmètres ni de modes de déploiement.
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
                Créer une politique d’éligibilité
              </Button>
            </EdgePermissionGate>
            {eligibilityQuery.isLoading ? (
              <EdgeLoadingState />
            ) : (eligibilityQuery.data?.length ?? 0) === 0 ? (
              <EdgeEmptyState
                title="Aucune politique d’éligibilité"
                description="Les politiques restent vides tant que la gouvernance du catalogue ne les a pas définies."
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
            <h2 className="type-md font-semibold">Taxonomie de lancement</h2>
            <p className="type-sm text-[var(--text-secondary)]">
              Limité à la verticale active
              {scopeVerticalLabel ? (
                <>
                  : <span className="font-medium text-[var(--text-primary)]">{scopeVerticalLabel}</span>
                </>
              ) : (
                " — sélectionnez une verticale ci-dessus (ou entrez dans un espace de travail)."
              )}
            </p>
            <p className="type-xs text-[var(--text-muted)]">
              Liste les segments de marché, profils métier et modèles opérationnels à partir des données de marché publiées du plan de contrôle Edge.
            </p>
          </div>
          {!segmentsVerticalId ? (
            <EdgeEmptyState
              title="Verticale obligatoire"
              description="Entrez dans un espace de travail ou sélectionnez une verticale."
            />
          ) : segmentsQuery.isLoading ||
            profilesQuery.isLoading ||
            operatingModelsQuery.isLoading ? (
            <EdgeLoadingState />
          ) : segmentsQuery.isError ? (
            <EdgeErrorState
              description="Impossible de charger les segments de marché."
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
                      Aucun segment pour cette verticale
                    </li>
                  ) : null}
                </ul>
              </div>
              <div>
                <h3 className="type-sm font-semibold mb-2">Profils</h3>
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
                <h3 className="type-sm font-semibold mb-2">Modèles opérationnels</h3>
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
            <h3 className="type-sm font-semibold">Score d’intelligence du segment</h3>
            <div className="flex flex-wrap gap-2">
              <input
                className={fieldControlClass}
                placeholder="ID du segment de marché"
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
                    setFormError("JSON des scores non valide");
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
                Évaluer le segment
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
              <h2 className="type-md font-semibold">Enregistrer le marché</h2>
              <Button
                size="sm"
                data-testid="market-open"
                onClick={() => {
                  setFormError(null);
                  setMarketOpen(true);
                }}
              >
                Créer un marché
              </Button>
            </div>
          </EdgePermissionGate>
          {marketsQuery.isLoading ? (
            <EdgeLoadingState />
          ) : marketsQuery.isError ? (
            <EdgeErrorState
              description="Impossible de charger les marchés commerciaux."
              onRetry={() => marketsQuery.refetch()}
            />
          ) : (marketsQuery.data?.items?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="Aucun marché pour l’instant"
              description="Les marchés restent vides tant qu’aucune étude n’est enregistrée. Un TAM/SAM inconnu reste inconnu."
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
                      Étude
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {researchMarketId ? (
            <div className="space-y-3 rounded-xl border border-[var(--border)] p-4">
              <h2 className="type-sm font-semibold">Projets d’étude</h2>
              <div className="grid max-w-xl gap-2">
                <Button
                  size="sm"
                  data-testid="research-project-open"
                  onClick={() => {
                    setFormError(null);
                    setResearchProjectOpen(true);
                  }}
                >
                  Démarrer le projet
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
                        Sélectionner
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              {researchProjectId ? (
                <div className="flex flex-wrap gap-2">
                  <input
                    className={fieldControlClass}
                    placeholder="Titre de la source"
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
                    Ajouter une source
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      void edgeApi
                        .completeCommercialResearchProject(researchProjectId, {
                          findings: "Terminé depuis la console",
                        })
                        .then(() => void researchProjectsQuery.refetch())
                    }
                  >
                    Terminer le projet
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
              <h2 className="type-md font-semibold">Créer un ICP</h2>
              <Button
                size="sm"
                data-testid="icp-open"
                onClick={() => {
                  setFormError(null);
                  setIcpOpen(true);
                }}
              >
                Créer un ICP
              </Button>
            </div>
          </EdgePermissionGate>
          {icpsQuery.isLoading ? (
            <EdgeLoadingState />
          ) : icpsQuery.isError ? (
            <EdgeErrorState description="Impossible de charger les ICP." />
          ) : (icpsQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="Aucun ICP"
              description="Les profils de clients idéaux sont propres à une verticale et versionnés."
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
              <h2 className="type-md font-semibold">Créer un pack de solutions</h2>
              <Button
                size="sm"
                data-testid="package-open"
                onClick={() => {
                  setFormError(null);
                  setPackageOpen(true);
                }}
              >
                Créer un pack
              </Button>
            </div>
          </EdgePermissionGate>
          {packagesQuery.isLoading ? (
            <EdgeLoadingState />
          ) : packagesQuery.isError ? (
            <EdgeErrorState description="Impossible de charger les packs." />
          ) : (packagesQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="Aucun pack de solutions"
              description="Un pack regroupe des capacités d’une verticale en une offre vendable."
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
                        Évaluer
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
                        Méta de démarrage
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
                          Publier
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
                Lier la capacité
              </Button>
            </div>
            {capabilityTarget.offerId.trim() !== "" &&
            capabilityTarget.offerType === "package" ? (
              <div className="mt-3 rounded-xl border border-[var(--border)] p-4">
                <h3 className="type-sm font-semibold mb-2">
                  Capacités et quotas liés
                </h3>
                {offerCapabilitiesQuery.isLoading ? (
                  <EdgeLoadingState />
                ) : offerCapabilitiesQuery.isError ? (
                  <EdgeErrorState description="Impossible de charger les capacités liées." />
                ) : (offerCapabilitiesQuery.data?.length ?? 0) === 0 ? (
                  <p className="type-xs text-[var(--text-muted)]">
                    Aucune capacité liée pour l’instant.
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
              <h2 className="type-md font-semibold">Créer un plan</h2>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  data-testid="plan-open"
                  onClick={() => {
                    setFormError(null);
                    setPlanOpen(true);
                  }}
                >
                  Créer un plan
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
                  Lier la capacité
                </Button>
              </div>
            </div>
          </EdgePermissionGate>
          {capabilityTarget.offerId.trim() !== "" &&
          capabilityTarget.offerType === "plan" ? (
            <div className="rounded-xl border border-[var(--border)] p-4">
              <h3 className="type-sm font-semibold mb-2">
                Capacités et quotas liés
              </h3>
              {offerCapabilitiesQuery.isLoading ? (
                <EdgeLoadingState />
              ) : offerCapabilitiesQuery.isError ? (
                <EdgeErrorState description="Impossible de charger les capacités liées." />
              ) : (offerCapabilitiesQuery.data?.length ?? 0) === 0 ? (
                <p className="type-xs text-[var(--text-muted)]">
                  Aucune capacité liée pour l’instant.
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
            <EdgeErrorState description="Impossible de charger les plans." />
          ) : (plansQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="Aucun plan commercial"
              description="Les plans sont propres à chaque verticale. La publication exige la préparation commerciale."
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
                        Ouvrir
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
              <h2 className="type-md font-semibold">Créer un module complémentaire</h2>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  data-testid="addon-open"
                  onClick={() => {
                    setFormError(null);
                    setAddonOpen(true);
                  }}
                >
                  Créer un module complémentaire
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
                  Lier la capacité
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
                  Lier au plan
                </Button>
              </div>
            </div>
          </EdgePermissionGate>
          {capabilityTarget.offerId.trim() !== "" &&
          capabilityTarget.offerType === "addon" ? (
            <div className="rounded-xl border border-[var(--border)] p-4">
              <h3 className="type-sm font-semibold mb-2">
                Capacités et quotas liés
              </h3>
              {offerCapabilitiesQuery.isLoading ? (
                <EdgeLoadingState />
              ) : offerCapabilitiesQuery.isError ? (
                <EdgeErrorState description="Impossible de charger les capacités liées." />
              ) : (offerCapabilitiesQuery.data?.length ?? 0) === 0 ? (
                <p className="type-xs text-[var(--text-muted)]">
                  Aucune capacité liée pour l’instant.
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
            <EdgeErrorState description="Impossible de charger les modules complémentaires." />
          ) : (addonsQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="Aucun module complémentaire"
              description="Les modules complémentaires appartiennent à une verticale et ne peuvent pas la dépasser."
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
                        Évaluer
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
                        Méta de démarrage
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
                          Publier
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
              <h2 className="type-md font-semibold">Créer une grille tarifaire</h2>
              <p className="type-xs text-[var(--text-muted)]">
                La devise est obligatoire. Les montants sont en précision décimale — saisissez uniquement des décisions commerciales validées, jamais de tarifs inventés.
              </p>
              <Button
                size="sm"
                data-testid="price-book-open"
                onClick={() => {
                  setFormError(null);
                  setPriceBookOpen(true);
                }}
              >
                Créer une grille tarifaire
              </Button>
            </div>
          </EdgePermissionGate>

          <EdgePermissionGate permission="platform:pricing:manage">
            <div className="grid max-w-xl gap-[var(--space-3)]">
              <h2 className="type-md font-semibold">Ajouter une entrée de prix</h2>
              <p className="type-xs text-[var(--text-muted)]">
                Saisissez uniquement des montants commerciaux validés — jamais de tarifs inventés.
              </p>
              <Button
                size="sm"
                data-testid="price-entry-open"
                onClick={() => {
                  setFormError(null);
                  setPriceEntryOpen(true);
                }}
              >
                Ajouter une entrée
              </Button>
            </div>
            {selectedBookId !== "" ? (
              <div className="mt-3 max-w-xl rounded-xl border border-[var(--border)] p-4">
                <h3 className="type-sm font-semibold mb-2">
                  Entrées et sources de prix
                </h3>
                {bookEntriesQuery.isLoading ? (
                  <EdgeLoadingState />
                ) : bookEntriesQuery.isError ? (
                  <EdgeErrorState description="Impossible de charger les entrées." />
                ) : (bookEntriesQuery.data?.length ?? 0) === 0 ? (
                  <p className="type-xs text-[var(--text-muted)]">
                    Aucune entrée pour l’instant — la publication est bloquée tant qu’il n’y en a pas.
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
            <EdgeErrorState description="Impossible de charger les grilles tarifaires." />
          ) : (booksQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="Aucune grille tarifaire"
              description="Les grilles tarifaires géographiques restent vides tant qu’aucune décision tarifaire locale n’est enregistrée."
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
            <h2 className="type-md font-semibold">Aperçu de la tarification</h2>
            <p className="type-xs text-[var(--text-muted)]">
              Calcul déterministe uniquement — ne crée ni facture ni abonnement.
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
              Aperçu
            </Button>
          </div>

          <div className="space-y-[var(--space-4)] border-t border-[var(--border)] pt-[var(--space-4)]">
            <h2 className="type-md font-semibold">Politiques de remise</h2>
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
                  Créer une politique de remise
                </Button>
              </div>
            </EdgePermissionGate>
            {(discountPoliciesQuery.data?.length ?? 0) === 0 ? (
              <EdgeEmptyState
                title="Aucune politique de remise"
                description="Les matrices d’approbation restent vides tant que la gouvernance tarifaire ne les a pas définies."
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
            <h2 className="type-md font-semibold">Unités de tarification</h2>
            <EdgePermissionGate permission="platform:pricing:manage">
              <Button
                size="sm"
                data-testid="pricing-unit-open"
                onClick={() => {
                  setFormError(null);
                  setPricingUnitOpen(true);
                }}
              >
                Créer une unité de tarification
              </Button>
            </EdgePermissionGate>
            {pricingUnitsQuery.isLoading ? (
              <EdgeLoadingState />
            ) : (pricingUnitsQuery.data?.length ?? 0) === 0 ? (
              <EdgeEmptyState
                title="Aucune unité de tarification"
                description="Les unités restent vides tant qu’aucune définition de mesure validée n’existe."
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
            <h2 className="type-md font-semibold">Modèles de tarification et métriques d’usage</h2>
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
                  Créer un modèle de tarification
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
                  Créer une métrique d’usage
                </Button>
              </div>
            </EdgePermissionGate>
            {(pricingModelsQuery.data?.length ?? 0) === 0 &&
            (usageMetricsQuery.data?.length ?? 0) === 0 ? (
              <EdgeEmptyState
                title="Aucun modèle ni métrique d’usage"
                description="Alimenté uniquement par des décisions tarifaires approuvées."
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
                Créer un modèle entreprise
              </h2>
              <p className="type-xs text-[var(--text-muted)]">
                Le profil de déploiement est requis pour la préparation. Entreprise se négocie — ce n’est pas automatiquement On-Premise.
              </p>
              <Button
                size="sm"
                data-testid="enterprise-template-open"
                onClick={() => {
                  setFormError(null);
                  setEnterpriseOpen(true);
                }}
              >
                Créer un modèle entreprise
              </Button>
            </div>
          </EdgePermissionGate>
          {enterpriseQuery.isLoading ? (
            <EdgeLoadingState />
          ) : enterpriseQuery.isError ? (
            <EdgeErrorState description="Impossible de charger les modèles entreprise." />
          ) : (enterpriseQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="Aucun modèle entreprise"
              description="Entreprise est un modèle commercial négocié — pas automatiquement On-Premise."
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
                        Évaluer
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
                          Publier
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
            <EdgeErrorState description="Impossible de charger les personas." />
          ) : (personasQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="Aucun persona"
              description="Les personas sont des modèles de rôle, pas des contacts CRM."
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
                Créer un persona
              </Button>
            </EdgePermissionGate>

            <h2 className="type-md font-semibold">Propositions de valeur</h2>
            <p className="type-xs text-[var(--text-muted)]">
              Énoncés de positionnement liés à la verticale. Les affirmations chiffrées exigent des preuves.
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
                Créer une proposition de valeur
              </Button>
            </EdgePermissionGate>
            {valuePropsQuery.isLoading ? (
              <EdgeLoadingState />
            ) : (valuePropsQuery.data?.length ?? 0) === 0 ? (
              <EdgeEmptyState
                title="Aucune proposition de valeur"
                description="Les propositions de valeur restent vides tant que le marketing de la verticale ne les a pas enregistrées."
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

            <h2 className="type-md font-semibold">Comités d’achat et parcours</h2>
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
                  Créer un comité d’achat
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
                  Créer un parcours de décision
                </Button>
              </div>
            </EdgePermissionGate>
            {(buyingCommitteesQuery.data?.length ?? 0) === 0 &&
            (decisionJourneysQuery.data?.length ?? 0) === 0 ? (
              <EdgeEmptyState
                title="Aucun comité ni parcours"
                description="Les cartes d’achat commerciales restent vides tant que le marketing de la verticale ne les a pas définies."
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
            Contrôle d’éligibilité déterministe. N’accorde jamais de droits et ne crée pas d’abonnement.
          </p>
          <div className="grid max-w-xl gap-[var(--space-3)]">
            <h2 className="type-md font-semibold">Configuration manuelle</h2>
            <Button
              size="sm"
              data-testid="manual-configure-open"
              onClick={() => {
                setFormError(null);
                setConfigResult(null);
                setManualConfigureOpen(true);
              }}
            >
              Évaluer la configuration
            </Button>
          </div>

          <div className="grid max-w-xl gap-[var(--space-3)] border-t border-[var(--border)] pt-[var(--space-4)]">
            <h2 className="type-md font-semibold">Assistant d’offre guidé</h2>
            <p className="type-xs text-[var(--text-muted)]">
              Recommandation uniquement — n’accorde pas de droits et ne crée pas d’abonnement.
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
              Lancer l’assistant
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
          title="Enregistrer le marché"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!scopeVerticalId) {
              setFormError(
                "Sélectionnez une verticale ou entrez dans un espace de travail avant d’enregistrer un marché.",
              );
              return;
            }
            createMarket.mutate();
          }}
          submitting={createMarket.isPending}
          submitLabel="Créer un marché"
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
          <Field label="Nom" required>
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
          <Field label="Périmètre géographique" hint="ex. FR, EU, GLOBAL">
            <Input
              value={marketGeographicScope}
              onChange={(e) => setMarketGeographicScope(e.target.value)}
            />
          </Field>
          <p className="type-sm text-[var(--text-secondary)]">
            Périmètre de la verticale :{" "}
            <span className="font-medium text-[var(--text-primary)]">
              {scopeVerticalLabel ?? "non défini — sélectionnez une verticale ci-dessus"}
            </span>
          </p>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgeFormModal
        open={researchProjectOpen}
        onOpenChange={setResearchProjectOpen}
        title="Projets d’étude"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          if (!researchMarketId.trim()) {
            setFormError("Sélectionnez un marché avant de lancer l’étude.");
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
                  : "Échec du projet d’étude",
              );
            });
        }}
        submitLabel="Démarrer le projet"
        error={formError}
        testId="research-project-form"
      >
        <Field label="Marché" required>
          <ListOrUuidField
            value={researchMarketId}
            onChange={setResearchMarketId}
            options={(marketsQuery.data?.items ?? []).map((m) => ({
              id: m.id,
              label: `${m.code} — ${m.name}`,
            }))}
            placeholder="Sélectionner un marché"
            fallbackPlaceholder="ID du marché"
            required
          />
        </Field>
        <Field label="Code du projet" required>
          <Input
            value={researchCode}
            onChange={(e) => setResearchCode(e.target.value)}
            required
          />
        </Field>
        <Field label="Titre" required>
          <Input
            value={researchTitle}
            onChange={(e) => setResearchTitle(e.target.value)}
            required
          />
        </Field>
        <Field label="Question d’étude">
          <Textarea
            value={researchQuestion}
            onChange={(e) => setResearchQuestion(e.target.value)}
            rows={2}
          />
        </Field>
        <Field label="Hypothèse">
          <Textarea
            value={researchHypothesis}
            onChange={(e) => setResearchHypothesis(e.target.value)}
            rows={2}
          />
        </Field>
        <Field label="Méthodologie">
          <Input
            value={researchMethodology}
            onChange={(e) => setResearchMethodology(e.target.value)}
          />
        </Field>
        <Field label="Réf. du responsable">
          <Input
            value={researchOwnerRef}
            onChange={(e) => setResearchOwnerRef(e.target.value)}
            placeholder="ex. research-ops@entreprise"
          />
        </Field>
        <Field label="Périmètre géographique" hint="ex. FR, EU, GLOBAL">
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
          title="Créer un ICP"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!productId || !scopeVerticalId) {
              setFormError(
                "Sélectionnez une verticale ci-dessus.",
              );
              return;
            }
            createIcp.mutate();
          }}
          submitting={createIcp.isPending}
          submitLabel="Créer un ICP"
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
          <Field label="Nom" required>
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
            Périmètre de la verticale :{" "}
            <span className="font-medium text-[var(--text-primary)]">
              {selectedProduct
                ? `${selectedProduct.code} — ${selectedProduct.name}`
                : scopeVerticalLabel ?? "sélectionnez une verticale ci-dessus"}
            </span>
          </p>
          <Field label="ID des segments" hint="UUID de segments séparés par des virgules">
            <Input
              value={icpSegmentIds}
              onChange={(e) => setIcpSegmentIds(e.target.value)}
              placeholder="uuid, uuid"
            />
          </Field>
          <Field
            label="Attributs"
            hint='Objet JSON facultatif, ex. {"companySize":"50-200"}'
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
            hint='Objet JSON facultatif, ex. {"priority":0.8}'
          >
            <Textarea
              value={icpScoringJson}
              onChange={(e) => setIcpScoringJson(e.target.value)}
              rows={3}
              placeholder="{}"
            />
          </Field>
          <Field label="Score d’attractivité" hint="Intégré au scoring">
            <Input
              type="number"
              step="any"
              value={icpScoreAttractiveness}
              onChange={(e) => setIcpScoreAttractiveness(e.target.value)}
            />
          </Field>
          <Field label="Score d’adéquation" hint="Intégré au scoring">
            <Input
              type="number"
              step="any"
              value={icpScoreFit}
              onChange={(e) => setIcpScoreFit(e.target.value)}
            />
          </Field>
          <Field label="Score de préparation" hint="Intégré au scoring">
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
              ? "Modifier les métadonnées de démarrage du pack"
              : "Modifier les métadonnées de démarrage du module"
          }
          onSubmit={(e) => {
            e.preventDefault();
            setFormError(null);
            try {
              const raw = offerMetaJson.trim();
              if (raw) JSON.parse(raw);
            } catch {
              setFormError("Les métadonnées doivent être un JSON valide");
              return;
            }
            updateOfferMetadata.mutate();
          }}
          submitting={updateOfferMetadata.isPending}
          submitLabel="Enregistrer"
          error={formError}
          size="md"
          testId="offer-meta-edit-form"
        >
          <div className="grid gap-[var(--space-3)]">
            <label className="block space-y-1">
              <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Nom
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
                Métadonnées JSON (profileSlugs, slug, marketingCode…)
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
          title="Créer un pack de solutions"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!productId) {
              setFormError(
                "Sélectionnez une verticale ci-dessus.",
              );
              return;
            }
            createPackage.mutate();
          }}
          submitting={createPackage.isPending}
          submitLabel="Créer un pack"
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
          <Field label="Nom" required>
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
          <Field label="Type de pack">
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
          title="Lier la capacité"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (
              !capabilityTarget.offerId.trim() ||
              !capabilityTarget.capabilityId.trim()
            ) {
              setFormError("L’offre et la capacité sont obligatoires.");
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
                      : "Impossible de lier la capacité",
                );
              });
          }}
          submitLabel="Lier la capacité"
          error={formError}
          testId="capability-form"
          steps={[
            {
              id: "offer",
              label: "Offre",
              content: (
                <>
                  <Field label="Type d’offre" required>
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
                      <option value="package">Pack</option>
                      <option value="plan">Plan</option>
                      <option value="addon">Module complémentaire</option>
                    </Select>
                  </Field>
                  <Field label="Offre" required>
                    <ListOrUuidField
                      value={capabilityTarget.offerId}
                      onChange={(offerId) =>
                        setCapabilityTarget((c) => ({ ...c, offerId }))
                      }
                      options={capabilityOfferOptions}
                      placeholder="Sélectionner une offre"
                      fallbackPlaceholder="ID de l’offre"
                      required
                      aria-label="Offre de capacité"
                    />
                  </Field>
                </>
              ),
            },
            {
              id: "capability",
              label: "Capacité et quota",
              content: (
                <>
                  <Field label="Capacité" required>
                    <ListOrUuidField
                      value={capabilityTarget.capabilityId}
                      onChange={(capabilityId) =>
                        setCapabilityTarget((c) => ({ ...c, capabilityId }))
                      }
                      options={capabilityPickOptions}
                      placeholder="Sélectionner une capacité"
                      fallbackPlaceholder="ID de capacité P1"
                      required
                      aria-label="Capacité"
                    />
                  </Field>
                  <Field label="Type d’inclusion">
                    <Select
                      value={capabilityTarget.inclusionType}
                      onChange={(e) =>
                        setCapabilityTarget((c) => ({
                          ...c,
                          inclusionType: e.target.value,
                        }))
                      }
                      aria-label="Type d’inclusion"
                    >
                      {INCLUSION_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Limite numérique du quota">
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
                      aria-label="Limite numérique"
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
          title="Créer un plan"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!productId) {
              setFormError(
                "Sélectionnez une verticale ci-dessus.",
              );
              return;
            }
            createPlan.mutate();
          }}
          submitting={createPlan.isPending}
          submitLabel="Créer un plan"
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
          <Field label="Nom" required>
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
          <Field label="Niveau du plan" required>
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
          <Field label="Pack de solutions">
            <Select
              value={planPackageId}
              onChange={(e) => setPlanPackageId(e.target.value)}
            >
              <option value="">Aucun</option>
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
          title="Créer un module complémentaire"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!productId) {
              setFormError(
                "Sélectionnez une verticale ci-dessus.",
              );
              return;
            }
            createAddon.mutate();
          }}
          submitting={createAddon.isPending}
          submitLabel="Créer un module complémentaire"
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
          <Field label="Nom" required>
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
          <Field label="Type de module complémentaire">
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
          title="Lier le module au plan"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (
              !addonPlanLink.addonId.trim() ||
              !addonPlanLink.planId.trim()
            ) {
              setFormError("Le module complémentaire et le plan sont obligatoires.");
              return;
            }
            linkAddonPlan.mutate();
          }}
          submitting={linkAddonPlan.isPending}
          submitLabel="Lier le module"
          error={formError}
          testId="addon-plan-form"
        >
          <Field label="Module complémentaire" required>
            <ListOrUuidField
              value={addonPlanLink.addonId}
              onChange={(addonId) =>
                setAddonPlanLink((s) => ({ ...s, addonId }))
              }
              options={(addonsQuery.data ?? []).map((a) => ({
                id: a.id,
                label: `${a.code} — ${a.name}`,
              }))}
              placeholder="Sélectionner un module complémentaire"
              fallbackPlaceholder="ID du module complémentaire"
              required
              aria-label="Module complémentaire"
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
              placeholder="Sélectionner un plan"
              fallbackPlaceholder="ID du plan"
              required
              aria-label="Plan"
            />
          </Field>
          <Field label="Compatibilité">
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
          title="Créer une grille tarifaire"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!productId) {
              setFormError(
                "Sélectionnez une verticale ci-dessus.",
              );
              return;
            }
            createBook.mutate();
          }}
          submitting={createBook.isPending}
          submitLabel="Créer une grille tarifaire"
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
          <Field label="Nom" required>
            <Input
              value={bookName}
              onChange={(e) => setBookName(e.target.value)}
              required
            />
          </Field>
          <Field label="Devise" required>
            <Input
              value={bookCurrency}
              onChange={(e) => setBookCurrency(e.target.value)}
              required
              maxLength={3}
              placeholder="USD"
            />
          </Field>
          <Field label="Périmètre géographique">
            <Input
              value={bookGeographicScope}
              onChange={(e) => setBookGeographicScope(e.target.value)}
              placeholder="ex. FR, EU"
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:pricing:manage">
        <EdgeFormModal
          open={priceEntryOpen}
          onOpenChange={setPriceEntryOpen}
          title="Ajouter une entrée de prix"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!selectedBookId || !entryItemId || !entryAmount.trim()) {
              setFormError(
                "La grille tarifaire, l’article commercial et le montant décimal sont obligatoires.",
              );
              return;
            }
            addEntry.mutate();
          }}
          submitting={addEntry.isPending}
          submitLabel="Ajouter une entrée"
          error={formError}
          testId="price-entry-form"
        >
          <Field label="Grille tarifaire" required>
            <Select
              value={selectedBookId}
              onChange={(e) => setSelectedBookId(e.target.value)}
              required
            >
              <option value="">Sélectionner une grille tarifaire</option>
              {(booksQuery.data ?? []).map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} ({b.currency})
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Type d’article" required>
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
          <Field label="Article commercial" required>
            <Select
              value={entryItemId}
              onChange={(e) => setEntryItemId(e.target.value)}
              required
            >
              <option value="">Sélectionner un article</option>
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
          <Field label="Montant" required>
            <Input
              value={entryAmount}
              onChange={(e) => setEntryAmount(e.target.value)}
              required
              placeholder="Chaîne décimale"
            />
          </Field>
          <Field label="Devise">
            <Input
              value={entryCurrency}
              onChange={(e) => setEntryCurrency(e.target.value)}
              maxLength={3}
            />
          </Field>
          <Field label="Fréquence de facturation">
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
          <Field label="Source de prix">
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
              aria-label="Source de prix"
            >
              <option value="NEEDS_RESEARCH">NEEDS_RESEARCH (par défaut)</option>
              <option value="ESTIMATED">ESTIMATED</option>
              <option value="MEASURED">MEASURED</option>
            </Select>
          </Field>
          <p className="type-xs text-[var(--text-muted)]">
            NEEDS_RESEARCH rend la grille tarifaire non publiable tant que les prix ne sont pas étudiés (étape G11).
          </p>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgeFormModal
        open={pricingPreviewOpen}
        onOpenChange={setPricingPreviewOpen}
        title="Aperçu de la tarification"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          previewPrice.mutate();
        }}
        submitting={previewPrice.isPending}
        submitLabel="Aperçu"
        error={formError}
        testId="pricing-preview-form"
      >
        <Field label="Montant de base" required>
          <Input
            value={previewAmount}
            onChange={(e) => setPreviewAmount(e.target.value)}
            required
          />
        </Field>
        <Field label="Devise" required>
          <Input
            value={previewCurrency}
            onChange={(e) => setPreviewCurrency(e.target.value)}
            required
            maxLength={3}
          />
        </Field>
        <Field label="Quantité" required>
          <Input
            value={previewQty}
            onChange={(e) => setPreviewQty(e.target.value)}
            required
          />
        </Field>
        <Field label="Type de modèle">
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
            Résultat : {previewResult}
          </p>
        ) : null}
      </EdgeFormModal>

      <EdgePermissionGate permission="platform:pricing:discounts:manage">
        <EdgeFormModal
          open={discountPolicyOpen}
          onOpenChange={setDiscountPolicyOpen}
          title="Politiques de remise"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            createDiscountPolicy.mutate();
          }}
          submitting={createDiscountPolicy.isPending}
          submitLabel="Créer une politique de remise"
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
          <Field label="Nom" required>
            <Input
              value={discountName}
              onChange={(e) => setDiscountName(e.target.value)}
              required
            />
          </Field>
          <Field label="Type de remise" required>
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
          <Field label="Pourcentage maximum" hint="Chaîne décimale, ex. 15">
            <Input
              value={discountMaxPercentage}
              onChange={(e) => setDiscountMaxPercentage(e.target.value)}
            />
          </Field>
          <Field label="Montant maximum" hint="Chaîne décimale">
            <Input
              value={discountMaxAmount}
              onChange={(e) => setDiscountMaxAmount(e.target.value)}
            />
          </Field>
          <Field
            label="Matrice d’approbation"
            hint='Tableau JSON facultatif, ex. [{"maxPercent":10,"actorTier":"AE"}]'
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
          title="Créer un modèle de tarification"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            createPricingModel.mutate();
          }}
          submitting={createPricingModel.isPending}
          submitLabel="Créer un modèle de tarification"
          error={formError}
          testId="pricing-model-form"
        >
          <Field label="Code du modèle" required>
            <Input
              value={pricingModelCode}
              onChange={(e) => setPricingModelCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Nom du modèle" required>
            <Input
              value={pricingModelName}
              onChange={(e) => setPricingModelName(e.target.value)}
              required
            />
          </Field>
          <Field label="Type de modèle">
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
          <Field label="Devise">
            <Input
              value={pricingModelCurrency}
              onChange={(e) => setPricingModelCurrency(e.target.value)}
              maxLength={3}
            />
          </Field>
          <Field label="Unité de tarification">
            <Select
              value={pricingModelUnitId}
              onChange={(e) => setPricingModelUnitId(e.target.value)}
            >
              <option value="">Aucun</option>
              {(pricingUnitsQuery.data ?? []).map((u) => (
                <option key={u.id} value={u.id}>
                  {u.code} — {u.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Composants"
            hint='Objet JSON facultatif, ex. {"baseFee":100,"includedUnits":10}'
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
          title="Créer une métrique d’usage"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            createUsageMetric.mutate();
          }}
          submitting={createUsageMetric.isPending}
          submitLabel="Créer une métrique d’usage"
          error={formError}
          testId="usage-metric-form"
        >
          <Field label="Code de la métrique" required>
            <Input
              value={usageMetricCode}
              onChange={(e) => setUsageMetricCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Nom de la métrique" required>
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
          <Field label="Événement source">
            <Input
              value={usageMetricSourceEvent}
              onChange={(e) => setUsageMetricSourceEvent(e.target.value)}
              placeholder="ex. api.request.completed"
            />
          </Field>
          <Field label="Unité de tarification">
            <Select
              value={usageMetricPricingUnitId}
              onChange={(e) => setUsageMetricPricingUnitId(e.target.value)}
            >
              <option value="">Aucun</option>
              {(pricingUnitsQuery.data ?? []).map((u) => (
                <option key={u.id} value={u.id}>
                  {u.code} — {u.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Fenêtre d’agrégation">
            <Select
              value={usageMetricAggregationWindow}
              onChange={(e) => setUsageMetricAggregationWindow(e.target.value)}
            >
              <option value="">Aucun</option>
              {AGGREGATION_WINDOWS.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Méthode d’agrégation">
            <Select
              value={usageMetricAggregationMethod}
              onChange={(e) => setUsageMetricAggregationMethod(e.target.value)}
            >
              <option value="">Aucun</option>
              {AGGREGATION_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Dédoublonnage">
            <Checkbox
              checked={usageMetricDedupRequired}
              onChange={(e) => setUsageMetricDedupRequired(e.target.checked)}
            >
              Dédoublonnage requis
            </Checkbox>
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:pricing:manage">
        <EdgeFormModal
          open={pricingUnitOpen}
          onOpenChange={setPricingUnitOpen}
          title="Créer une unité de tarification"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            createPricingUnit.mutate();
          }}
          submitting={createPricingUnit.isPending}
          submitLabel="Créer une unité de tarification"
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
          <Field label="Nom" required>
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
          <Field label="Catégorie d’unité">
            <Input
              value={pricingUnitCategory}
              onChange={(e) => setPricingUnitCategory(e.target.value)}
              placeholder="ex. USER, LOCATION, TRANSACTION"
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:commercial:value_props:manage">
        <EdgeFormModal
          open={valuePropOpen}
          onOpenChange={setValuePropOpen}
          title="Créer une proposition de valeur"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!productId.trim() || !scopeVerticalId) {
              setFormError(
                "Sélectionnez une verticale ci-dessus.",
              );
              return;
            }
            createValueProp.mutate();
          }}
          submitting={createValueProp.isPending}
          submitLabel="Créer une proposition de valeur"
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
          <Field label="Nom" required>
            <Input
              value={vpName}
              onChange={(e) => setVpName(e.target.value)}
              required
            />
          </Field>
          <p className="type-sm text-[var(--text-secondary)]">
            Périmètre de la verticale :{" "}
            <span className="font-medium text-[var(--text-primary)]">
              {selectedProduct
                ? `${selectedProduct.code} — ${selectedProduct.name}`
                : scopeVerticalLabel ?? "sélectionnez une verticale ci-dessus"}
            </span>
          </p>
          <Field label="Public cible">
            <Input
              value={vpTargetAudience}
              onChange={(e) => setVpTargetAudience(e.target.value)}
            />
          </Field>
          <Field label="Problème du client">
            <Textarea
              value={vpCustomerProblem}
              onChange={(e) => setVpCustomerProblem(e.target.value)}
              rows={2}
            />
          </Field>
          <Field label="Solution proposée">
            <Textarea
              value={vpProposedSolution}
              onChange={(e) => setVpProposedSolution(e.target.value)}
              rows={2}
            />
          </Field>
          <Field
            label="Résultat attendu"
            hint="Les affirmations en % exigent des preuves côté API"
          >
            <Textarea
              value={vpExpectedOutcome}
              onChange={(e) => setVpExpectedOutcome(e.target.value)}
              rows={2}
            />
          </Field>
          <Field label="Différenciation">
            <Textarea
              value={vpDifferentiation}
              onChange={(e) => setVpDifferentiation(e.target.value)}
              rows={2}
            />
          </Field>
          <Field label="Énoncé de positionnement">
            <Textarea
              value={vpPositioning}
              onChange={(e) => setVpPositioning(e.target.value)}
              rows={2}
            />
          </Field>
          <Field label="Limites">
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
          title="Créer une politique d’éligibilité"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            createEligibility.mutate();
          }}
          submitting={createEligibility.isPending}
          submitLabel="Créer une politique d’éligibilité"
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
          <Field label="Nom" required>
            <Input
              value={eligName}
              onChange={(e) => setEligName(e.target.value)}
              required
            />
          </Field>
          <Field label="Type d’offre">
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
          <Field label="ID de l’offre" hint="UUID facultatif de l’offre cible">
            <Input
              value={eligOfferId}
              onChange={(e) => setEligOfferId(e.target.value)}
              placeholder="Facultatif"
            />
          </Field>
          <Field
            label="Règles"
            hint='Objet JSON, ex. {"allowedGeographicScopes":["EU"]}'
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
          title="Créer un modèle entreprise"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!productId) {
              setFormError("Sélectionnez une verticale ci-dessus.");
              return;
            }
            createEnterprise.mutate();
          }}
          submitting={createEnterprise.isPending}
          submitLabel="Créer un modèle entreprise"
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
          <Field label="Nom" required>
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
          <Field label="Mode de déploiement" required>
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
          <Field label="Pack de solutions">
            <Select
              value={entPackageId}
              onChange={(e) => setEntPackageId(e.target.value)}
            >
              <option value="">Aucun</option>
              {(packagesQuery.data ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Plan de base">
            <Select
              value={entBasePlanId}
              onChange={(e) => setEntBasePlanId(e.target.value)}
            >
              <option value="">Aucun</option>
              {(plansQuery.data ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Profil de support"
            hint='Objet JSON, ex. {"tier":"PREMIUM"}'
          >
            <Textarea
              value={entSupportProfile}
              onChange={(e) => setEntSupportProfile(e.target.value)}
              rows={2}
              placeholder="{}"
            />
          </Field>
          <Field
            label="Profil de SLA"
            hint='Objet JSON, ex. {"uptime":"99.9"}'
          >
            <Textarea
              value={entSlaProfile}
              onChange={(e) => setEntSlaProfile(e.target.value)}
              rows={2}
              placeholder="{}"
            />
          </Field>
          <Field label="Niveau d’approbation requis">
            <Input
              value={entApprovalLevel}
              onChange={(e) => setEntApprovalLevel(e.target.value)}
              placeholder="ex. DIRECTOR"
            />
          </Field>
          <Field label="Conditions négociables" hint="Séparés par des virgules">
            <Input
              value={entNegotiableTerms}
              onChange={(e) => setEntNegotiableTerms(e.target.value)}
              placeholder="conditions de paiement, remise sur volume"
            />
          </Field>
          <Field label="Conditions non négociables" hint="Séparés par des virgules">
            <Input
              value={entNonNegotiableTerms}
              onChange={(e) => setEntNonNegotiableTerms(e.target.value)}
              placeholder="résidence des données, droits d’audit"
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:commercial:personas:manage">
        <EdgeFormModal
          open={personaOpen}
          onOpenChange={setPersonaOpen}
          title="Créer un persona"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!personaRoleLabel.trim()) {
              setFormError("Le libellé du rôle est obligatoire.");
              return;
            }
            createPersona.mutate();
          }}
          submitting={createPersona.isPending}
          submitLabel="Créer un persona"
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
          <Field label="Nom" required>
            <Input
              value={personaName}
              onChange={(e) => setPersonaName(e.target.value)}
              required
            />
          </Field>
          <Field label="Libellé du rôle" required>
            <Input
              value={personaRoleLabel}
              onChange={(e) => setPersonaRoleLabel(e.target.value)}
              required
              placeholder="ex. Titulaire de pharmacie"
            />
          </Field>
          <Field label="Niveau d’influence">
            <Input
              value={personaInfluence}
              onChange={(e) => setPersonaInfluence(e.target.value)}
              placeholder="HIGH | MEDIUM | LOW"
            />
          </Field>
          <Field label="Pouvoir de décision">
            <Input
              value={personaAuthority}
              onChange={(e) => setPersonaAuthority(e.target.value)}
              placeholder="APPROVER | INFLUENCER | USER"
            />
          </Field>
          <Field
            label="Attributs"
            hint='Objet JSON facultatif, ex. {"painPoints":["inventory"]}'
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
          title="Créer un comité d’achat"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            createBuyingCommittee.mutate();
          }}
          submitting={createBuyingCommittee.isPending}
          submitLabel="Créer un comité d’achat"
          error={formError}
          testId="buying-committee-form"
        >
          <Field label="Code du comité" required>
            <Input
              value={committeeCode}
              onChange={(e) => setCommitteeCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Nom du comité" required>
            <Input
              value={committeeName}
              onChange={(e) => setCommitteeName(e.target.value)}
              required
            />
          </Field>
          <Field label="Rôles" hint="Libellés de rôles séparés par des virgules">
            <Input
              value={committeeRoles}
              onChange={(e) => setCommitteeRoles(e.target.value)}
              placeholder="Acheteur, Champion, Décideur économique"
            />
          </Field>
          {(Array.isArray(segmentsQuery.data) &&
            segmentsQuery.data.length > 0) ||
          segmentsVerticalId ? (
            <Field label="Segment" hint="Segment de marché facultatif">
              <Select
                value={committeeSegmentId}
                onChange={(e) => setCommitteeSegmentId(e.target.value)}
              >
                <option value="">Aucun</option>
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
          title="Créer un parcours de décision"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            createDecisionJourney.mutate();
          }}
          submitting={createDecisionJourney.isPending}
          submitLabel="Créer un parcours de décision"
          error={formError}
          testId="decision-journey-form"
        >
          <Field label="Code du parcours" required>
            <Input
              value={journeyCode}
              onChange={(e) => setJourneyCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Nom du parcours" required>
            <Input
              value={journeyName}
              onChange={(e) => setJourneyName(e.target.value)}
              required
            />
          </Field>
          <Field label="Étapes" hint="Noms d’étapes séparés par des virgules">
            <Input
              value={journeyStages}
              onChange={(e) => setJourneyStages(e.target.value)}
              placeholder="Découverte, Évaluation, Décision"
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgeFormModal
        open={manualConfigureOpen}
        onOpenChange={setManualConfigureOpen}
        title="Configuration manuelle"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          if (!productId || !configPlanId) {
            setFormError("Sélectionnez une verticale et un plan.");
            return;
          }
          configureOffer.mutate();
        }}
        submitting={configureOffer.isPending}
        submitLabel="Évaluer la configuration"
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
            <option value="">Sélectionner un plan</option>
            {(plansQuery.data ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} — {p.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Pack">
          <Select
            value={configPackageId}
            onChange={(e) => setConfigPackageId(e.target.value)}
          >
            <option value="">Aucun</option>
            {(packagesQuery.data ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} — {p.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Modules complémentaires" hint="Sélectionnez zéro ou plusieurs modules complémentaires">
          <div className="flex max-h-40 flex-col gap-[var(--space-2)] overflow-y-auto rounded-lg border border-[var(--border)] p-[var(--space-3)]">
            {(addonsQuery.data ?? []).length === 0 ? (
              <p className="type-xs text-[var(--text-muted)]">
                Aucun module complémentaire pour cette verticale.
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
        <Field label="Périmètre géographique">
          <Input
            value={configGeographicScope}
            onChange={(e) => setConfigGeographicScope(e.target.value)}
          />
        </Field>
        <Field label="Mode de déploiement">
          <Select
            value={configDeploymentMode}
            onChange={(e) => setConfigDeploymentMode(e.target.value)}
          >
            <option value="">Non précisé</option>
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
        title="Assistant d’offre guidé"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          runOfferWizard.mutate();
        }}
        submitting={runOfferWizard.isPending}
        submitLabel="Lancer l’assistant"
        error={formError}
        testId="offer-wizard-form"
        steps={[
          {
            id: "scope",
            label: "Périmètre",
            content: (
              <>
                <Field label="Code de la verticale" required>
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
                <Field label="Utilisateurs">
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
            label: "Besoins et mode",
            content: (
              <>
                <Field
                  label="Besoins"
                  hint="Séparés par des virgules, ex. livraison, analytique"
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
