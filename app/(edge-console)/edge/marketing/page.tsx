"use client";

import { Suspense, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fieldControlClass } from "@/components/ui/field-control";
import {
  Checkbox,
  Field,
  Input,
  Select,
  Textarea,
} from "@/components/ui/form";
import { ListOrUuidField } from "@/components/edge/list-or-uuid-field";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeForbiddenState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
import {
  MarketingStudioEditor,
  emptyStudio,
  type StudioDocument,
} from "@/components/edge/marketing-studio-editor";
import {
  EdgeStudioShell,
  useStudioSectionParam,
  type StudioSectionGroup,
} from "@/components/edge/studio";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";

type Tab =
  | "overview"
  | "strategies"
  | "audiences"
  | "campaigns"
  | "content"
  | "templates"
  | "landing"
  | "forms"
  | "leads"
  | "suppressions"
  | "channels"
  | "journeys"
  | "attribution"
  | "budgets";

const TABS: { id: Tab; label: string; permission: string }[] = [
  {
    id: "overview",
    label: "Vue d’ensemble",
    permission: "platform:marketing:campaign:read",
  },
  {
    id: "strategies",
    label: "Stratégie",
    permission: "platform:marketing:strategy:read",
  },
  {
    id: "audiences",
    label: "Audiences",
    permission: "platform:marketing:audience:read",
  },
  {
    id: "campaigns",
    label: "Campagnes",
    permission: "platform:marketing:campaign:read",
  },
  {
    id: "content",
    label: "Contenu",
    permission: "platform:marketing:content:read",
  },
  {
    id: "templates",
    label: "Modèles",
    permission: "platform:marketing:content:read",
  },
  {
    id: "landing",
    label: "Atterrissage",
    permission: "platform:marketing:landing_page:manage",
  },
  {
    id: "forms",
    label: "Formulaires",
    permission: "platform:marketing:form:manage",
  },
  { id: "leads", label: "Prospects", permission: "platform:marketing:lead:read" },
  {
    id: "suppressions",
    label: "Exclusions",
    permission: "platform:marketing:lead:read",
  },
  {
    id: "channels",
    label: "Canaux",
    permission: "platform:marketing:integrations:manage",
  },
  {
    id: "journeys",
    label: "Parcours",
    permission: "platform:marketing:automation:manage",
  },
  {
    id: "attribution",
    label: "Attribution",
    permission: "platform:marketing:analytics:read",
  },
  {
    id: "budgets",
    label: "Budgets",
    permission: "platform:marketing:budget:read",
  },
];

const MARKETING_SECTION_IDS = TABS.map((t) => t.id) as Tab[];

const MARKETING_STUDIO_GROUPS: {
  title: string;
  itemIds: Tab[];
}[] = [
  { title: "Vue d’ensemble", itemIds: ["overview"] },
  {
    title: "Campagnes",
    itemIds: ["campaigns", "strategies", "audiences", "budgets", "channels"],
  },
  {
    title: "Prospects et consentement",
    itemIds: ["leads", "forms", "suppressions"],
  },
  { title: "Parcours", itemIds: ["journeys"] },
  {
    title: "Contenu",
    itemIds: ["content", "templates", "landing"],
  },
  { title: "Attribution", itemIds: ["attribution"] },
];

type Row = {
  id: string;
  code?: string;
  name?: string;
  status?: string;
  campaignType?: string;
  formType?: string;
  scopeType?: string;
  emailNormalized?: string | null;
  email?: string | null;
  plannedAmount?: string;
  currency?: string;
};

type FormFieldRow = {
  name: string;
  type: string;
  required: boolean;
};

type JourneyStepRow = {
  key: string;
  type: string;
  next: string;
  toStatus: string;
};

const CONTENT_TYPES = [
  "ARTICLE",
  "PRODUCT_PAGE",
  "VERTICAL_PAGE",
  "PRESENTATION",
  "OFFER_DESCRIPTION",
  "CASE_STUDY",
  "TESTIMONIAL",
  "WHITEPAPER",
  "GUIDE",
  "COMMERCIAL_DOC",
  "INFOGRAPHIC",
  "VIDEO",
  "IMAGE",
  "BANNER",
  "SOCIAL_POST",
  "NEWSLETTER",
  "EVENT_INVITE",
  "WHATSAPP_MESSAGE",
  "DEMO_SCRIPT",
] as const;

const LANDING_PAGE_TYPES = [
  "PRODUCT",
  "VERTICAL",
  "SEGMENT",
  "CAMPAIGN",
  "LAUNCH",
  "DEMO",
  "TRIAL",
  "EVENT",
  "PARTNER",
  "CONTACT",
  "RESOURCE_DOWNLOAD",
] as const;

const CHANNEL_TYPES = [
  "EMAIL",
  "WHATSAPP_BUSINESS",
  "WEB_NOTIFICATION",
  "SOCIAL",
  "DIGITAL_ADS",
  "PHYSICAL_EVENT",
  "WEBINAR",
  "PARTNER",
  "REFERRAL",
  "WEB_PUBLICATION",
  "DIRECT_SALES",
] as const;

const CHANNEL_STATUSES = [
  "DISABLED",
  "CONFIGURING",
  "ACTIVE",
  "SUSPENDED",
] as const;

const JOURNEY_TRIGGER_TYPES = [
  "FORM_SUBMITTED",
  "DEMO_REQUESTED",
  "RESOURCE_DOWNLOADED",
  "WEBINAR_REGISTERED",
  "EVENT_ATTENDED",
  "TRIAL_REQUESTED",
  "INACTIVE_AFTER_INTERACTION",
  "MANUAL",
] as const;

const JOURNEY_STEP_TYPES = [
  "SEND_MESSAGE",
  "UPDATE_STATUS",
  "SCORE_LEAD",
  "WAIT",
  "STOP",
  "BRANCH",
] as const;

const LEAD_STATUS_OPTIONS = [
  "NEW",
  "IDENTIFIED",
  "ENGAGED",
  "MARKETING_QUALIFIED",
  "SALES_ACCEPTED",
  "DISQUALIFIED",
  "CONVERTED",
  "RECYCLED",
  "NURTURING",
] as const;

const FORM_FIELD_TYPES = [
  "text",
  "email",
  "tel",
  "textarea",
  "number",
  "select",
  "checkbox",
] as const;

const DEFAULT_FORM_FIELDS: FormFieldRow[] = [
  { name: "email", type: "email", required: true },
  { name: "fullName", type: "text", required: false },
];

const DEFAULT_JOURNEY_STEPS: JourneyStepRow[] = [
  { key: "engage", type: "UPDATE_STATUS", next: "stop", toStatus: "ENGAGED" },
  { key: "stop", type: "STOP", next: "", toStatus: "" },
];

const DEFAULT_CONTENT_BODY = '{\n  "draft": true\n}';

export default function EdgeMarketingPage() {
  return (
    <Suspense fallback={<EdgeLoadingState label="Chargement de l’espace marketing…" />}>
      <EdgeMarketingStudio />
    </Suspense>
  );
}

function EdgeMarketingStudio() {
  const queryClient = useQueryClient();
  const { permissions, activeVerticalId } = useEdgePlatform();
  const permissionKnown = permissions.length > 0;
  const anyAllowed =
    !permissionKnown ||
    TABS.some((t) => hasEdgePermission(permissions, t.permission));

  const [tab, setTab] = useStudioSectionParam<Tab>(
    "overview",
    MARKETING_SECTION_IDS,
  );
  const [productId, setProductId] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const [strategyOpen, setStrategyOpen] = useState(false);
  const [audienceOpen, setAudienceOpen] = useState(false);
  const [campaignOpen, setCampaignOpen] = useState(false);
  const [acquisitionFormOpen, setAcquisitionFormOpen] = useState(false);
  const [consentOpen, setConsentOpen] = useState(false);
  const [suppressionOpen, setSuppressionOpen] = useState(false);
  const [contentOpen, setContentOpen] = useState(false);
  const [templateOpen, setTemplateOpen] = useState(false);
  const [landingOpen, setLandingOpen] = useState(false);
  const [channelOpen, setChannelOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [journeyOpen, setJourneyOpen] = useState(false);
  const [journeyExecOpen, setJourneyExecOpen] = useState(false);
  const [attributionOpen, setAttributionOpen] = useState(false);
  const [budgetOpen, setBudgetOpen] = useState(false);

  const [strategyCode, setStrategyCode] = useState("");
  const [strategyName, setStrategyName] = useState("");
  const [audienceCode, setAudienceCode] = useState("");
  const [audienceName, setAudienceName] = useState("");
  const [campaignCode, setCampaignCode] = useState("");
  const [campaignName, setCampaignName] = useState("");
  const [campaignType, setCampaignType] = useState("LEAD_GENERATION");
  const [campaignObjective, setCampaignObjective] = useState("");
  const [formCode, setFormCode] = useState("");
  const [formName, setFormName] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [formType, setFormType] = useState("DEMO_REQUEST");
  const [formFields, setFormFields] =
    useState<FormFieldRow[]>(DEFAULT_FORM_FIELDS);
  const [budgetCode, setBudgetCode] = useState("");
  const [budgetName, setBudgetName] = useState("");
  const [budgetAmount, setBudgetAmount] = useState("");
  const [budgetCurrency, setBudgetCurrency] = useState("USD");

  const [contentCode, setContentCode] = useState("");
  const [contentName, setContentName] = useState("");
  const [contentType, setContentType] = useState<string>("ARTICLE");
  const [contentBodyJson, setContentBodyJson] = useState(DEFAULT_CONTENT_BODY);
  const [landingCode, setLandingCode] = useState("");
  const [landingName, setLandingName] = useState("");
  const [landingSlug, setLandingSlug] = useState("");
  const [landingPageType, setLandingPageType] = useState<string>("CAMPAIGN");
  const [channelCode, setChannelCode] = useState("");
  const [channelName, setChannelName] = useState("");
  const [channelType, setChannelType] = useState<string>("EMAIL");
  const [channelStatus, setChannelStatus] = useState<string>("CONFIGURING");
  const [channelSecretRef, setChannelSecretRef] = useState(
    "vault:marketing/email/default",
  );
  const [journeyCode, setJourneyCode] = useState("");
  const [journeyName, setJourneyName] = useState("");
  const [journeyTriggerType, setJourneyTriggerType] =
    useState<string>("FORM_SUBMITTED");
  const [journeyEntryStepKey, setJourneyEntryStepKey] = useState("engage");
  const [journeySteps, setJourneySteps] =
    useState<JourneyStepRow[]>(DEFAULT_JOURNEY_STEPS);
  const [templateCode, setTemplateCode] = useState("");
  const [templateName, setTemplateName] = useState("");
  const [templateChannelType, setTemplateChannelType] = useState("EMAIL");
  const [templateSubject, setTemplateSubject] = useState("");
  const [templateLocale, setTemplateLocale] = useState("en");
  const [suppressionEmail, setSuppressionEmail] = useState("");
  const [suppressionLeadId, setSuppressionLeadId] = useState("");
  const [suppressionChannel, setSuppressionChannel] = useState("EMAIL");
  const [suppressionReason, setSuppressionReason] = useState("MANUAL");
  const [suppressionsActiveOnly, setSuppressionsActiveOnly] = useState(true);
  const [attrLeadId, setAttrLeadId] = useState("");
  const [attrModelCode, setAttrModelCode] = useState("");
  const [attrConversionKey, setAttrConversionKey] = useState("");
  const [attrCalcResult, setAttrCalcResult] = useState<string | null>(null);
  const [receiptAttemptId, setReceiptAttemptId] = useState("");
  const [receiptEventId, setReceiptEventId] = useState("");
  const [receiptStatus, setReceiptStatus] = useState("DELIVERED");
  const [campaignInspectId, setCampaignInspectId] = useState("");
  const [leadInspectId, setLeadInspectId] = useState("");
  const [consentPurpose, setConsentPurpose] = useState("MARKETING");
  const [consentChannel, setConsentChannel] = useState("EMAIL");
  const [consentWithdrawResult, setConsentWithdrawResult] = useState<
    string | null
  >(null);
  const [journeyExecJourneyId, setJourneyExecJourneyId] = useState("");
  const [journeyExecLeadId, setJourneyExecLeadId] = useState("");
  const [journeyExecResult, setJourneyExecResult] = useState<string | null>(
    null,
  );

  const productsQuery = useQuery({
    queryKey: ["edge", "products", "marketing", activeVerticalId],
    enabled: anyAllowed,
    queryFn: async () => {
      const { data } = await edgeApi.listProducts({
        limit: 100,
        verticalId: activeVerticalId ?? undefined,
      });
      return data ?? [];
    },
  });

  const strategiesQuery = useQuery({
    queryKey: [
      "edge",
      "marketing",
      "strategies",
      productId || "all",
      activeVerticalId ?? "all",
    ],
    enabled: anyAllowed && (tab === "strategies" || tab === "overview"),
    queryFn: async () => {
      const { data } = await edgeApi.listMarketingStrategies({
        productId: productId || undefined,
        verticalId: activeVerticalId ?? undefined,
      });
      return (data as Row[]) ?? [];
    },
  });

  const audiencesQuery = useQuery({
    queryKey: [
      "edge",
      "marketing",
      "audiences",
      productId || "all",
      activeVerticalId ?? "all",
    ],
    enabled: anyAllowed && (tab === "audiences" || tab === "overview"),
    queryFn: async () => {
      const { data } = await edgeApi.listMarketingAudiences({
        productId: productId || undefined,
        verticalId: activeVerticalId ?? undefined,
      });
      return (data as Row[]) ?? [];
    },
  });

  const campaignsQuery = useQuery({
    queryKey: [
      "edge",
      "marketing",
      "campaigns",
      productId || "all",
      activeVerticalId ?? "all",
    ],
    enabled: anyAllowed && (tab === "campaigns" || tab === "overview"),
    queryFn: async () => {
      const { data } = await edgeApi.listMarketingCampaigns({
        productId: productId || undefined,
        verticalId: activeVerticalId ?? undefined,
      });
      return (data as Row[]) ?? [];
    },
  });

  const formsQuery = useQuery({
    queryKey: [
      "edge",
      "marketing",
      "forms",
      productId || "all",
      activeVerticalId ?? "all",
    ],
    enabled: anyAllowed && tab === "forms",
    queryFn: async () => {
      const { data } = await edgeApi.listMarketingForms({
        productId: productId || undefined,
        verticalId: activeVerticalId ?? undefined,
      });
      return (data as Row[]) ?? [];
    },
  });

  const leadsQuery = useQuery({
    queryKey: [
      "edge",
      "marketing",
      "leads",
      productId || "all",
      activeVerticalId ?? "all",
    ],
    enabled:
      anyAllowed &&
      (tab === "leads" ||
        tab === "overview" ||
        tab === "attribution" ||
        tab === "suppressions" ||
        tab === "journeys"),
    queryFn: async () => {
      const { data } = await edgeApi.listMarketingLeads({
        productId: productId || undefined,
        verticalId: activeVerticalId ?? undefined,
      });
      return (data as Row[]) ?? [];
    },
  });

  const leadPickOptions = useMemo(
    () =>
      (leadsQuery.data ?? [])
        .map((row) => {
          const id = String(row.id ?? "").trim();
          if (!id) return null;
          const email = String(row.emailNormalized ?? row.email ?? "").trim();
          return {
            id,
            label: email
              ? `${email} · ${id.slice(0, 8)}…`
              : `${id.slice(0, 8)}… · prospect`,
          };
        })
        .filter((o): o is { id: string; label: string } => Boolean(o)),
    [leadsQuery.data],
  );

  const campaignPickOptions = useMemo(
    () =>
      (campaignsQuery.data ?? [])
        .map((row) => {
          const id = String(row.id ?? "").trim();
          if (!id) return null;
          const name = String(row.name ?? row.code ?? "").trim();
          return {
            id,
            label: name
              ? `${name} · ${id.slice(0, 8)}…`
              : `${id.slice(0, 8)}… · campagne`,
          };
        })
        .filter((o): o is { id: string; label: string } => Boolean(o)),
    [campaignsQuery.data],
  );

  const budgetsQuery = useQuery({
    queryKey: ["edge", "marketing", "budgets", activeVerticalId],
    enabled: anyAllowed && tab === "budgets",
    queryFn: async () => {
      const { data } = await edgeApi.listMarketingBudgets();
      return (data as Row[]) ?? [];
    },
  });

  const contentsQuery = useQuery({
    queryKey: ["edge", "marketing", "contents", productId || "all"],
    enabled: anyAllowed && tab === "content",
    queryFn: async () => {
      const { data } = await edgeApi.listMarketingContents(productId || undefined);
      return (
        (data as (Row & { body?: { studio?: StudioDocument } })[]) ?? []
      );
    },
  });

  const landingsQuery = useQuery({
    queryKey: ["edge", "marketing", "landing", productId || "all"],
    enabled: anyAllowed && tab === "landing",
    queryFn: async () => {
      const { data } = await edgeApi.listMarketingLandingPages(
        productId || undefined,
      );
      return (
        (data as (Row & {
          slug?: string;
          layout?: { studio?: StudioDocument };
        })[]) ?? []
      );
    },
  });

  const channelsQuery = useQuery({
    queryKey: ["edge", "marketing", "channels", activeVerticalId],
    enabled: anyAllowed && tab === "channels",
    queryFn: async () => {
      const { data } = await edgeApi.listMarketingChannels();
      return (data as (Row & { channelType?: string; displayName?: string })[]) ?? [];
    },
  });

  const templatesQuery = useQuery({
    queryKey: ["edge", "marketing", "templates", activeVerticalId],
    enabled: anyAllowed && tab === "templates",
    queryFn: async () => {
      const { data } = await edgeApi.listMarketingTemplates();
      return (
        (data as (Row & {
          channelType?: string;
          locale?: string;
          subject?: string | null;
          version?: number;
        })[]) ?? []
      );
    },
  });

  const suppressionsQuery = useQuery({
    queryKey: [
      "edge",
      "marketing",
      "suppressions",
      suppressionsActiveOnly ? "active" : "all",
    ],
    enabled: anyAllowed && tab === "suppressions",
    queryFn: async () => {
      const { data } = await edgeApi.listMarketingSuppressions({
        activeOnly: suppressionsActiveOnly,
      });
      return (
        (data as {
          id: string;
          emailNormalized: string | null;
          leadId: string | null;
          channel: string;
          reason: string;
          active: boolean;
          createdAt?: string;
        }[]) ?? []
      );
    },
  });

  const journeysQuery = useQuery({
    queryKey: ["edge", "marketing", "journeys", activeVerticalId ?? "all"],
    enabled: anyAllowed && tab === "journeys",
    queryFn: async () => {
      const { data } = await edgeApi.listMarketingJourneys({
        verticalId: activeVerticalId ?? undefined,
      });
      return (data as (Row & { triggerType?: string })[]) ?? [];
    },
  });

  const journeyPickOptions = useMemo(
    () =>
      (journeysQuery.data ?? [])
        .map((row) => {
          const id = String(row.id ?? "").trim();
          if (!id) return null;
          const name = String(row.name ?? row.code ?? "").trim();
          return {
            id,
            label: name
              ? `${name} · ${id.slice(0, 8)}…`
              : `${id.slice(0, 8)}… · parcours`,
          };
        })
        .filter((o): o is { id: string; label: string } => Boolean(o)),
    [journeysQuery.data],
  );

  const campaignDetailQuery = useQuery({
    queryKey: ["edge", "marketing", "campaign", campaignInspectId],
    queryFn: () => edgeApi.getMarketingCampaign(campaignInspectId.trim()),
    enabled:
      anyAllowed && tab === "campaigns" && Boolean(campaignInspectId.trim()),
  });

  const leadDetailQuery = useQuery({
    queryKey: ["edge", "marketing", "lead", leadInspectId],
    queryFn: () => edgeApi.getMarketingLead(leadInspectId.trim()),
    enabled: anyAllowed && tab === "leads" && Boolean(leadInspectId.trim()),
  });

  const attributionQuery = useQuery({
    queryKey: ["edge", "marketing", "attribution", activeVerticalId],
    enabled: anyAllowed && tab === "attribution",
    queryFn: async () => {
      const { data } = await edgeApi.listMarketingAttributionModels();
      return (data as (Row & { modelType?: string })[]) ?? [];
    },
  });

  const snapshotsQuery = useQuery({
    queryKey: ["edge", "marketing", "snapshots", activeVerticalId],
    enabled: anyAllowed && tab === "attribution",
    queryFn: async () => {
      const { data } = await edgeApi.listMarketingAnalyticsSnapshots({
        verticalId: activeVerticalId ?? undefined,
      });
      return (
        (data as {
          id: string;
          scopeType: string;
          periodStart?: string;
          periodEnd?: string;
          metrics: Record<string, unknown>;
          metricQuality: Record<string, unknown>;
        }[]) ?? []
      );
    },
  });

  const analyticsSummaryQuery = useQuery({
    queryKey: ["edge", "marketing", "analytics-summary", activeVerticalId],
    enabled: anyAllowed && tab === "attribution",
    queryFn: async () => {
      const { data } = await edgeApi.getMarketingAnalyticsSummary({
        verticalId: activeVerticalId ?? undefined,
      });
      return data as {
        snapshotCount: number;
        qualityCounts: {
          MEASURED: number;
          ESTIMATED: number;
          UNAVAILABLE: number;
        };
        metricKeys: string[];
        cac: { status: string; reason: string };
        roas: { status: string; reason: string };
        ltv: { status: string; reason: string };
        revenueAttributed: { status: string; reason: string };
        revenueReconciled: boolean;
      };
    },
  });

  const invalidate = async (key: string) => {
    setFormError(null);
    await queryClient.invalidateQueries({ queryKey: ["edge", "marketing", key] });
  };

  const createStrategy = useMutation({
    mutationFn: async () =>
      edgeApi.createMarketingStrategy({
        code: strategyCode.trim(),
        name: strategyName.trim(),
        scopeType: productId ? "PRODUCT" : "GLOBAL",
        productId: productId || null,
      }),
    onSuccess: async () => {
      setStrategyCode("");
      setStrategyName("");
      setStrategyOpen(false);
      await invalidate("strategies");
    },
    onError: (err) =>
      setFormError(err instanceof EdgeApiError ? err.message : "La création a échoué"),
  });

  const createAudience = useMutation({
    mutationFn: async () =>
      edgeApi.createMarketingAudience({
        code: audienceCode.trim(),
        name: audienceName.trim(),
        productId: productId || null,
        rules: productId
          ? [
              {
                ruleType: "INCLUDE",
                criterionType: "PRODUCT_INTEREST",
                criterionRef: productId,
              },
            ]
          : [],
      }),
    onSuccess: async () => {
      setAudienceCode("");
      setAudienceName("");
      setAudienceOpen(false);
      await invalidate("audiences");
    },
    onError: (err) =>
      setFormError(err instanceof EdgeApiError ? err.message : "La création a échoué"),
  });

  const createCampaign = useMutation({
    mutationFn: async () =>
      edgeApi.createMarketingCampaign({
        code: campaignCode.trim(),
        name: campaignName.trim(),
        campaignType,
        productId,
        objective: campaignObjective.trim() || null,
      }),
    onSuccess: async () => {
      setCampaignCode("");
      setCampaignName("");
      setCampaignObjective("");
      setCampaignOpen(false);
      await invalidate("campaigns");
    },
    onError: (err) =>
      setFormError(err instanceof EdgeApiError ? err.message : "La création a échoué"),
  });

  const createForm = useMutation({
    mutationFn: async () => {
      const leadCapture =
        formType === "CONTACT" || formType === "DEMO_REQUEST";
      const fields = formFields
        .map((f) => ({
          name: f.name.trim(),
          type: f.type.trim() || "text",
          required: Boolean(f.required),
        }))
        .filter((f) => f.name.length > 0);
      return edgeApi.createMarketingForm({
        code: formCode.trim(),
        name: formName.trim(),
        formType,
        slug: formSlug.trim(),
        productId: productId || null,
        fields,
        ...(leadCapture
          ? {
              metadata: {
                publicSubmitMode: "LEAD",
                formIntent: "LEAD",
                formType,
              },
            }
          : {}),
      });
    },
    onSuccess: async () => {
      setFormCode("");
      setFormName("");
      setFormSlug("");
      setFormFields(DEFAULT_FORM_FIELDS);
      setAcquisitionFormOpen(false);
      await invalidate("forms");
    },
    onError: (err) =>
      setFormError(err instanceof EdgeApiError ? err.message : "La création a échoué"),
  });

  const createBudget = useMutation({
    mutationFn: async () =>
      edgeApi.createMarketingBudget({
        code: budgetCode.trim(),
        name: budgetName.trim(),
        scopeType: productId ? "PRODUCT" : "GLOBAL",
        currency: budgetCurrency.trim().toUpperCase(),
        plannedAmount: budgetAmount.trim(),
        productId: productId || null,
      }),
    onSuccess: async () => {
      setBudgetCode("");
      setBudgetName("");
      setBudgetAmount("");
      setBudgetOpen(false);
      await invalidate("budgets");
    },
    onError: (err) =>
      setFormError(err instanceof EdgeApiError ? err.message : "La création a échoué"),
  });

  const parseContentBody = (): Record<string, unknown> | null => {
    const raw = contentBodyJson.trim();
    if (!raw) return { draft: true };
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (
        parsed == null ||
        typeof parsed !== "object" ||
        Array.isArray(parsed)
      ) {
        setFormError("Le corps du contenu doit être un objet JSON.");
        return null;
      }
      return parsed as Record<string, unknown>;
    } catch {
      setFormError("Le corps du contenu doit être un JSON valide.");
      return null;
    }
  };

  const createContent = useMutation({
    mutationFn: async (body: Record<string, unknown>) =>
      edgeApi.createMarketingContent({
        code: contentCode.trim(),
        name: contentName.trim(),
        contentType,
        productId: productId || null,
        body,
      }),
    onSuccess: async () => {
      setContentCode("");
      setContentName("");
      setContentType("ARTICLE");
      setContentBodyJson(DEFAULT_CONTENT_BODY);
      setContentOpen(false);
      await invalidate("contents");
    },
    onError: (err) =>
      setFormError(err instanceof EdgeApiError ? err.message : "La création a échoué"),
  });

  const createLanding = useMutation({
    mutationFn: async () =>
      edgeApi.createMarketingLandingPage({
        code: landingCode.trim(),
        name: landingName.trim(),
        pageType: landingPageType,
        slug: landingSlug.trim(),
        productId: productId || null,
      }),
    onSuccess: async () => {
      setLandingCode("");
      setLandingName("");
      setLandingSlug("");
      setLandingPageType("CAMPAIGN");
      setLandingOpen(false);
      await invalidate("landing");
    },
    onError: (err) =>
      setFormError(err instanceof EdgeApiError ? err.message : "La création a échoué"),
  });

  const upsertChannel = useMutation({
    mutationFn: async () =>
      edgeApi.upsertMarketingChannel({
        code: channelCode.trim(),
        channelType,
        displayName: channelName.trim(),
        status: channelStatus,
        secretRef: channelSecretRef.trim() || null,
      }),
    onSuccess: async () => {
      setChannelCode("");
      setChannelName("");
      setChannelType("EMAIL");
      setChannelStatus("CONFIGURING");
      setChannelSecretRef("vault:marketing/email/default");
      setChannelOpen(false);
      await invalidate("channels");
    },
    onError: (err) =>
      setFormError(err instanceof EdgeApiError ? err.message : "La création a échoué"),
  });

  const calculateAttribution = useMutation({
    mutationFn: async () =>
      edgeApi.calculateMarketingAttribution({
        leadId: attrLeadId.trim(),
        modelCode: attrModelCode.trim(),
        conversionKey: attrConversionKey.trim(),
      }),
    onSuccess: (res) => {
      setAttrCalcResult(JSON.stringify(res ?? {}, null, 2));
      setFormError(null);
    },
    onError: (err) => {
      setAttrCalcResult(null);
      setFormError(
        err instanceof EdgeApiError ? err.message : "L’attribution a échoué",
      );
    },
  });

  const ingestDeliveryReceipt = useMutation({
    mutationFn: async () =>
      edgeApi.ingestMarketingDeliveryReceipt({
        deliveryAttemptId: receiptAttemptId.trim(),
        providerEventId: receiptEventId.trim(),
        receiptStatus: receiptStatus as
          | "DELIVERED"
          | "FAILED"
          | "BOUNCED"
          | "OPENED"
          | "CLICKED"
          | "UNKNOWN",
      }),
    onSuccess: async () => {
      setReceiptAttemptId("");
      setReceiptEventId("");
      setFormError(null);
      setReceiptOpen(false);
      await invalidate("channels");
    },
    onError: (err) =>
      setFormError(
        err instanceof EdgeApiError ? err.message : "L’enregistrement de l’accusé a échoué",
      ),
  });

  const createTemplate = useMutation({
    mutationFn: async () =>
      edgeApi.createMarketingTemplate({
        code: templateCode.trim(),
        name: templateName.trim(),
        channelType: templateChannelType,
        locale: templateLocale.trim() || "en",
        subject: templateSubject.trim() || null,
        body: { draft: true },
      }),
    onSuccess: async () => {
      setTemplateCode("");
      setTemplateName("");
      setTemplateSubject("");
      setTemplateOpen(false);
      await invalidate("templates");
    },
    onError: (err) =>
      setFormError(err instanceof EdgeApiError ? err.message : "La création a échoué"),
  });

  const createSuppression = useMutation({
    mutationFn: async () =>
      edgeApi.createMarketingSuppression({
        emailNormalized: suppressionEmail.trim().toLowerCase() || null,
        leadId: suppressionLeadId.trim() || null,
        channel: suppressionChannel,
        reason: suppressionReason,
      }),
    onSuccess: async () => {
      setSuppressionEmail("");
      setSuppressionLeadId("");
      setSuppressionOpen(false);
      await invalidate("suppressions");
    },
    onError: (err) =>
      setFormError(err instanceof EdgeApiError ? err.message : "La création a échoué"),
  });

  const createJourney = useMutation({
    mutationFn: async () => {
      const steps = journeySteps
        .map((s) => {
          const key = s.key.trim();
          const type = s.type.trim();
          if (!key || !type) return null;
          const step: {
            key: string;
            type: string;
            next?: string | null;
            toStatus?: string;
          } = { key, type };
          const next = s.next.trim();
          if (next) step.next = next;
          else if (type === "STOP") step.next = null;
          const toStatus = s.toStatus.trim();
          if (toStatus) step.toStatus = toStatus;
          return step;
        })
        .filter(
          (
            s,
          ): s is {
            key: string;
            type: string;
            next?: string | null;
            toStatus?: string;
          } => Boolean(s),
        );
      return edgeApi.createMarketingJourney({
        code: journeyCode.trim(),
        name: journeyName.trim(),
        triggerType: journeyTriggerType,
        productId: productId || null,
        definition: {
          entryStepKey: journeyEntryStepKey.trim() || steps[0]?.key || "start",
          steps,
        },
      });
    },
    onSuccess: async () => {
      setJourneyCode("");
      setJourneyName("");
      setJourneyTriggerType("FORM_SUBMITTED");
      setJourneyEntryStepKey("engage");
      setJourneySteps(DEFAULT_JOURNEY_STEPS);
      setJourneyOpen(false);
      await invalidate("journeys");
    },
    onError: (err) =>
      setFormError(err instanceof EdgeApiError ? err.message : "La création a échoué"),
  });

  const withdrawLeadConsent = useMutation({
    mutationFn: async () =>
      edgeApi.withdrawMarketingLeadConsent(leadInspectId.trim(), {
        purpose: consentPurpose,
        channel: consentChannel,
      }),
    onSuccess: (res) => {
      setConsentWithdrawResult(JSON.stringify(res ?? {}, null, 2));
      setFormError(null);
      void leadDetailQuery.refetch();
      void invalidate("leads");
    },
    onError: (err) => {
      setConsentWithdrawResult(null);
      setFormError(
        err instanceof EdgeApiError ? err.message : "Le retrait du consentement a échoué",
      );
    },
  });

  const startJourneyExecution = useMutation({
    mutationFn: async () =>
      edgeApi.startMarketingJourneyExecution(journeyExecJourneyId.trim(), {
        leadId: journeyExecLeadId.trim(),
        idempotencyKey: crypto.randomUUID(),
      }),
    onSuccess: (res) => {
      setJourneyExecResult(JSON.stringify(res ?? {}, null, 2));
      setFormError(null);
    },
    onError: (err) => {
      setJourneyExecResult(null);
      setFormError(
        err instanceof EdgeApiError
          ? err.message
          : "L’exécution du parcours a échoué",
      );
    },
  });

  const studioGroups: StudioSectionGroup[] = useMemo(() => {
    return MARKETING_STUDIO_GROUPS.map((g) => ({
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
      <EdgeForbiddenState description="Nécessite les permissions platform:marketing:*." />
    );
  }

  return (
    <EdgeStudioShell
      title="Espace marketing"
      description="Plan d’acquisition Okapi Edge — stratégies, audiences, campagnes, formulaires et prospects. Ne crée ni locataire ni abonnement. Les métriques distinguent les valeurs mesurées, estimées et indisponibles."
      groups={studioGroups}
      section={tab}
      onSectionChange={(id) => setTab(id as Tab)}
      actions={
        <>
          <Select
            className={fieldControlClass}
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            aria-label="Filtrer par verticale"
          >
            <option value="">Toutes les verticales</option>
            {(productsQuery.data ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.code})
              </option>
            ))}
          </Select>
          {formError ? (
            <p className="type-sm text-[var(--danger)]" role="alert">
              {formError}
            </p>
          ) : null}
        </>
      }
    >
      {tab === "overview" ? (
        <section className="grid gap-[var(--space-4)] md:grid-cols-2">
          <p className="type-sm text-[var(--text-secondary)] md:col-span-2">
            Vue d’ensemble de l’acquisition (chiffres des API en direct — aucune impression inventée).
          </p>
          <div>
            <p className="type-xs text-[var(--text-muted)]">Stratégies</p>
            <p className="type-lg font-semibold">
              {strategiesQuery.data?.length ?? "—"}
            </p>
          </div>
          <div>
            <p className="type-xs text-[var(--text-muted)]">Campagnes</p>
            <p className="type-lg font-semibold">
              {campaignsQuery.data?.length ?? "—"}
            </p>
          </div>
          <div>
            <p className="type-xs text-[var(--text-muted)]">Audiences</p>
            <p className="type-lg font-semibold">
              {audiencesQuery.data?.length ?? "—"}
            </p>
          </div>
          <div>
            <p className="type-xs text-[var(--text-muted)]">Prospects</p>
            <p className="type-lg font-semibold">
              {leadsQuery.data?.length ?? "—"}
            </p>
          </div>
        </section>
      ) : null}

      {tab === "strategies" ? (
        <section className="space-y-[var(--space-4)]">
          <EdgePermissionGate permission="platform:marketing:strategy:manage">
            <div className="grid max-w-xl gap-[var(--space-3)]">
              <h2 className="type-md font-semibold">Créer une stratégie</h2>
              <Button
                size="sm"
                onClick={() => {
                  setFormError(null);
                  setStrategyOpen(true);
                }}
                data-testid="strategy-open"
              >
                Créer une stratégie
              </Button>
            </div>
          </EdgePermissionGate>
          {strategiesQuery.isLoading ? (
            <EdgeLoadingState />
          ) : strategiesQuery.isError ? (
            <EdgeErrorState description="Impossible de charger les stratégies." />
          ) : (strategiesQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="Aucune stratégie"
              description="Définissez d’abord des stratégies marketing de verticale ou globales."
            />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {strategiesQuery.data?.map((row) => (
                <li
                  key={row.id}
                  className="flex justify-between gap-2 py-[var(--space-3)]"
                >
                  <div>
                    <p className="type-sm font-medium">{row.name}</p>
                    <p className="type-xs text-[var(--text-muted)]">
                      {row.code} · {row.scopeType}
                    </p>
                  </div>
                  <Badge>{row.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {tab === "audiences" ? (
        <section className="space-y-[var(--space-4)]">
          <EdgePermissionGate permission="platform:marketing:audience:manage">
            <div className="grid max-w-xl gap-[var(--space-3)]">
              <h2 className="type-md font-semibold">Créer une audience</h2>
              <Button
                size="sm"
                onClick={() => {
                  setFormError(null);
                  setAudienceOpen(true);
                }}
                data-testid="audience-open"
              >
                Créer une audience
              </Button>
            </div>
          </EdgePermissionGate>
          {audiencesQuery.isLoading ? (
            <EdgeLoadingState />
          ) : audiencesQuery.isError ? (
            <EdgeErrorState description="Impossible de charger les audiences." />
          ) : (audiencesQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="Aucune audience"
              description="Les audiences sont des critères de ciblage versionnés, pas des listes CRM."
            />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {audiencesQuery.data?.map((row) => (
                <li
                  key={row.id}
                  className="flex justify-between gap-2 py-[var(--space-3)]"
                >
                  <div>
                    <p className="type-sm font-medium">{row.name}</p>
                    <p className="type-xs text-[var(--text-muted)]">{row.code}</p>
                  </div>
                  <Badge>{row.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {tab === "campaigns" ? (
        <section className="space-y-[var(--space-4)]">
          <EdgePermissionGate permission="platform:marketing:campaign:create">
            <div className="grid max-w-xl gap-[var(--space-3)]">
              <h2 className="type-md font-semibold">Créer une campagne</h2>
              <Button
                size="sm"
                onClick={() => {
                  setFormError(null);
                  setCampaignOpen(true);
                }}
                data-testid="campaign-open"
              >
                Créer une campagne
              </Button>
            </div>
          </EdgePermissionGate>
          {campaignsQuery.isLoading ? (
            <EdgeLoadingState />
          ) : campaignsQuery.isError ? (
            <EdgeErrorState description="Impossible de charger les campagnes." />
          ) : (campaignsQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="Aucune campagne"
              description="La publication exige une approbation FINAL et une verticale commercialement disponible."
            />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {campaignsQuery.data?.map((row) => (
                <li
                  key={row.id}
                  className="flex justify-between gap-2 py-[var(--space-3)]"
                >
                  <div>
                    <p className="type-sm font-medium">{row.name}</p>
                    <p className="type-xs text-[var(--text-muted)]">
                      {row.code} · {row.campaignType}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge>{row.status}</Badge>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setCampaignInspectId(row.id)}
                    >
                      Détail
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="space-y-[var(--space-3)] border-t border-[var(--border)] pt-[var(--space-4)]">
            <h2 className="type-md font-semibold">Examiner la campagne</h2>
            <ListOrUuidField
              value={campaignInspectId}
              onChange={setCampaignInspectId}
              options={campaignPickOptions}
              placeholder="Sélectionner une campagne"
              fallbackPlaceholder="ID de campagne"
            />
            {campaignInspectId ? (
              campaignDetailQuery.isLoading ? (
                <EdgeLoadingState />
              ) : campaignDetailQuery.isError ? (
                <EdgeErrorState description="Impossible de charger le détail de la campagne." />
              ) : (
                <pre className="type-xs max-h-48 overflow-auto rounded border border-[var(--border)] p-2">
                  {JSON.stringify(campaignDetailQuery.data, null, 2)}
                </pre>
              )
            ) : null}
          </div>
        </section>
      ) : null}

      {tab === "forms" ? (
        <section className="space-y-[var(--space-4)]">
          <EdgePermissionGate permission="platform:marketing:form:manage">
            <div className="grid max-w-xl gap-[var(--space-3)]">
              <h2 className="type-md font-semibold">
                Créer un formulaire d’acquisition
              </h2>
              <Button
                size="sm"
                onClick={() => {
                  setFormError(null);
                  setAcquisitionFormOpen(true);
                }}
                data-testid="acquisition-open"
              >
                Créer un formulaire
              </Button>
            </div>
          </EdgePermissionGate>
          {formsQuery.isLoading ? (
            <EdgeLoadingState />
          ) : formsQuery.isError ? (
            <EdgeErrorState description="Impossible de charger les formulaires." />
          ) : (formsQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="Aucun formulaire"
              description="Publiez un formulaire avant d’accepter des soumissions publiques."
            />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {formsQuery.data?.map((row) => (
                <li
                  key={row.id}
                  className="flex justify-between gap-2 py-[var(--space-3)]"
                >
                  <div>
                    <p className="type-sm font-medium">{row.name}</p>
                    <p className="type-xs text-[var(--text-muted)]">
                      {row.code} · {row.formType}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge>{row.status}</Badge>
                    {row.status !== "PUBLISHED" ? (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() =>
                          edgeApi
                            .publishMarketingForm(row.id)
                            .then(() => invalidate("forms"))
                            .catch((err) =>
                              setFormError(
                                err instanceof EdgeApiError
                                  ? err.message
                                  : "La publication a échoué",
                              ),
                            )
                        }
                      >
                        Publier
                      </Button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {tab === "leads" ? (
        <section>
          {leadsQuery.isLoading ? (
            <EdgeLoadingState />
          ) : leadsQuery.isError ? (
            <EdgeErrorState description="Impossible de charger les prospects." />
          ) : (leadsQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="Aucun prospect"
              description="Les prospects sont créés à partir de soumissions de formulaires publiés — impossibles à inventer."
            />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {leadsQuery.data?.map((row) => (
                <li
                  key={row.id}
                  className="flex justify-between gap-2 py-[var(--space-3)]"
                >
                  <div>
                    <p className="type-sm font-medium">
                      {row.emailNormalized ?? row.id}
                    </p>
                    <p className="type-xs text-[var(--text-muted)]">{row.id}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge>{row.status}</Badge>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setLeadInspectId(row.id)}
                    >
                      Détail
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="space-y-[var(--space-3)] border-t border-[var(--border)] pt-[var(--space-4)]">
            <h2 className="type-md font-semibold">Examiner le prospect</h2>
            <ListOrUuidField
              value={leadInspectId}
              onChange={(id) => {
                setLeadInspectId(id);
                setConsentWithdrawResult(null);
              }}
              options={leadPickOptions}
              placeholder="Sélectionner un prospect"
              fallbackPlaceholder="ID du prospect"
            />
            {leadInspectId ? (
              leadDetailQuery.isLoading ? (
                <EdgeLoadingState />
              ) : leadDetailQuery.isError ? (
                <EdgeErrorState description="Impossible de charger le détail du prospect." />
              ) : (
                <pre className="type-xs max-h-48 overflow-auto rounded border border-[var(--border)] p-2">
                  {JSON.stringify(leadDetailQuery.data, null, 2)}
                </pre>
              )
            ) : null}
            <EdgePermissionGate permission="platform:marketing:lead:manage">
              <div className="grid max-w-xl gap-[var(--space-3)]">
                <h3 className="type-sm font-semibold">Retirer le consentement</h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!leadInspectId.trim()}
                  onClick={() => {
                    setFormError(null);
                    setConsentWithdrawResult(null);
                    setConsentOpen(true);
                  }}
                  data-testid="consent-open"
                >
                  Retirer le consentement
                </Button>
              </div>
            </EdgePermissionGate>
          </div>
        </section>
      ) : null}

      {tab === "suppressions" ? (
        <section className="space-y-[var(--space-4)]">
          <EdgePermissionGate permission="platform:marketing:lead:manage">
            <div className="grid max-w-xl gap-[var(--space-3)]">
              <h2 className="type-md font-semibold">Ajouter une exclusion</h2>
              <Button
                size="sm"
                onClick={() => {
                  setFormError(null);
                  setSuppressionOpen(true);
                }}
                data-testid="suppression-open"
              >
                Ajouter une exclusion
              </Button>
            </div>
          </EdgePermissionGate>
          <label className="flex items-center gap-2 type-sm text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={suppressionsActiveOnly}
              onChange={(e) => setSuppressionsActiveOnly(e.target.checked)}
            />
            Actifs uniquement
          </label>
          {suppressionsQuery.isLoading ? (
            <EdgeLoadingState />
          ) : suppressionsQuery.isError ? (
            <EdgeErrorState description="Impossible de charger les exclusions." />
          ) : (suppressionsQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="Aucune exclusion"
              description="Aucune exclusion active pour le filtre actuel."
            />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {suppressionsQuery.data?.map((row) => (
                <li
                  key={row.id}
                  className="flex justify-between gap-2 py-[var(--space-3)]"
                >
                  <div>
                    <p className="type-sm font-medium">
                      {row.emailNormalized ?? row.leadId ?? row.id}
                    </p>
                    <p className="type-xs text-[var(--text-muted)]">
                      {row.channel} · {row.reason}
                      {row.leadId ? ` · prospect ${row.leadId}` : ""}
                    </p>
                  </div>
                  <Badge tone={row.active ? "success" : "info"}>
                    {row.active ? "ACTIVE" : "INACTIVE"}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {tab === "content" ? (
        <section className="space-y-[var(--space-4)]">
          <EdgePermissionGate permission="platform:marketing:content:manage">
            <div className="grid max-w-xl gap-[var(--space-3)]">
              <h2 className="type-md font-semibold">Créer un contenu</h2>
              <Button
                size="sm"
                onClick={() => {
                  setFormError(null);
                  setContentOpen(true);
                }}
                data-testid="content-open"
              >
                Créer un contenu
              </Button>
            </div>
          </EdgePermissionGate>
          {contentsQuery.isLoading ? (
            <EdgeLoadingState />
          ) : contentsQuery.isError ? (
            <EdgeErrorState description="Impossible de charger le contenu." />
          ) : (contentsQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="Aucun contenu"
              description="Approuvez, puis publiez. Les affirmations doivent correspondre au catalogue et aux prix publiés."
            />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {contentsQuery.data?.map((row) => (
                <li
                  key={row.id}
                  className="space-y-[var(--space-3)] py-[var(--space-3)]"
                >
                  <div className="flex justify-between gap-2">
                    <div>
                      <p className="type-sm font-medium">{row.name}</p>
                      <p className="type-xs text-[var(--text-muted)]">
                        {row.code}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge>{row.status}</Badge>
                      {row.status === "DRAFT" ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            edgeApi
                              .approveMarketingContent(row.id)
                              .then(() => invalidate("contents"))
                              .catch((err) =>
                                setFormError(
                                  err instanceof EdgeApiError
                                    ? err.message
                                    : "L’approbation a échoué",
                                ),
                              )
                          }
                        >
                          Approuver
                        </Button>
                      ) : null}
                      {row.status === "APPROVED" ? (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() =>
                            edgeApi
                              .publishMarketingContent(row.id)
                              .then(() => invalidate("contents"))
                              .catch((err) =>
                                setFormError(
                                  err instanceof EdgeApiError
                                    ? err.message
                                    : "La publication a échoué",
                                ),
                              )
                          }
                        >
                          Publier
                        </Button>
                      ) : null}
                    </div>
                  </div>
                  {row.status === "DRAFT" || row.status === "APPROVED" ? (
                    <MarketingStudioEditor
                      initial={row.body?.studio ?? emptyStudio()}
                      onSave={async (studio) => {
                        await edgeApi.updateMarketingContentStudio(
                          row.id,
                          studio,
                        );
                        await invalidate("contents");
                      }}
                    />
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {tab === "templates" ? (
        <section className="space-y-[var(--space-4)]">
          <EdgePermissionGate permission="platform:marketing:content:manage">
            <div className="grid max-w-xl gap-[var(--space-3)]">
              <h2 className="type-md font-semibold">
                Créer un modèle de message
              </h2>
              <Button
                size="sm"
                onClick={() => {
                  setFormError(null);
                  setTemplateOpen(true);
                }}
                data-testid="template-open"
              >
                Créer un modèle
              </Button>
            </div>
          </EdgePermissionGate>
          {templatesQuery.isLoading ? (
            <EdgeLoadingState />
          ) : templatesQuery.isError ? (
            <EdgeErrorState description="Impossible de charger les modèles." />
          ) : (templatesQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="Aucun modèle"
              description="Créez un modèle de message avant de demander des envois."
            />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {templatesQuery.data?.map((row) => (
                <li
                  key={row.id}
                  className="flex justify-between gap-2 py-[var(--space-3)]"
                >
                  <div>
                    <p className="type-sm font-medium">{row.name}</p>
                    <p className="type-xs text-[var(--text-muted)]">
                      {row.code} · {row.channelType} · {row.locale}
                      {row.subject ? ` · ${row.subject}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {row.version != null ? (
                      <span className="type-xs text-[var(--text-muted)]">
                        v{row.version}
                      </span>
                    ) : null}
                    <Badge>{row.status}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {tab === "landing" ? (
        <section className="space-y-[var(--space-4)]">
          <EdgePermissionGate permission="platform:marketing:landing_page:manage">
            <div className="grid max-w-xl gap-[var(--space-3)]">
              <h2 className="type-md font-semibold">Créer une page d’atterrissage</h2>
              <Button
                size="sm"
                onClick={() => {
                  setFormError(null);
                  setLandingOpen(true);
                }}
                data-testid="landing-open"
              >
                Créer une page d’atterrissage
              </Button>
            </div>
          </EdgePermissionGate>
          {landingsQuery.isLoading ? (
            <EdgeLoadingState />
          ) : landingsQuery.isError ? (
            <EdgeErrorState description="Impossible de charger les pages d’atterrissage." />
          ) : (landingsQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="Aucune page d’atterrissage"
              description="Modèles approuvés pour les campagnes et les messages."
            />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {landingsQuery.data?.map((row) => (
                <li
                  key={row.id}
                  className="space-y-[var(--space-3)] py-[var(--space-3)]"
                >
                  <div className="flex justify-between gap-2">
                    <div>
                      <p className="type-sm font-medium">{row.name}</p>
                      <p className="type-xs text-[var(--text-muted)]">
                        {row.code} · /{row.slug}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge>{row.status}</Badge>
                      {row.status !== "PUBLISHED" ? (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() =>
                            edgeApi
                              .publishMarketingLandingPage(row.id)
                              .then(() => invalidate("landing"))
                              .catch((err) =>
                                setFormError(
                                  err instanceof EdgeApiError
                                    ? err.message
                                    : "La publication a échoué",
                                ),
                              )
                          }
                        >
                          Publier
                        </Button>
                      ) : null}
                    </div>
                  </div>
                  {row.status !== "PUBLISHED" && row.status !== "ARCHIVED" ? (
                    <MarketingStudioEditor
                      initial={row.layout?.studio ?? emptyStudio()}
                      onSave={async (studio) => {
                        await edgeApi.updateMarketingLandingStudio(
                          row.id,
                          studio,
                        );
                        await invalidate("landing");
                      }}
                    />
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {tab === "channels" ? (
        <section className="space-y-[var(--space-4)]">
          <EdgePermissionGate permission="platform:marketing:integrations:manage">
            <div className="grid max-w-xl gap-[var(--space-3)]">
              <h2 className="type-md font-semibold">Enregistrer un canal</h2>
              <Button
                size="sm"
                onClick={() => {
                  setFormError(null);
                  setChannelOpen(true);
                }}
                data-testid="channel-open"
              >
                Enregistrer le canal
              </Button>
            </div>
          </EdgePermissionGate>
          {channelsQuery.isLoading ? (
            <EdgeLoadingState />
          ) : channelsQuery.isError ? (
            <EdgeErrorState description="Impossible de charger les canaux." />
          ) : (channelsQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="Aucun canal"
              description="Configurez les adaptateurs avant de demander des envois."
            />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {channelsQuery.data?.map((row) => (
                <li
                  key={row.id}
                  className="flex justify-between gap-2 py-[var(--space-3)]"
                >
                  <div>
                    <p className="type-sm font-medium">
                      {row.displayName ?? row.name}
                    </p>
                    <p className="type-xs text-[var(--text-muted)]">
                      {row.code} · {row.channelType}
                    </p>
                  </div>
                  <Badge>{row.status}</Badge>
                </li>
              ))}
            </ul>
          )}
          <EdgePermissionGate permission="platform:marketing:integrations:manage">
            <div className="grid max-w-xl gap-[var(--space-3)] border-t border-[var(--border)] pt-[var(--space-4)]">
              <h2 className="type-md font-semibold">
                Accusé d’envoi manuel
              </h2>
              <Button
                size="sm"
                onClick={() => {
                  setFormError(null);
                  setReceiptOpen(true);
                }}
                data-testid="receipt-open"
              >
                Enregistrer un accusé
              </Button>
            </div>
          </EdgePermissionGate>
        </section>
      ) : null}

      {tab === "journeys" ? (
        <section className="space-y-[var(--space-4)]">
          <EdgePermissionGate permission="platform:marketing:automation:manage">
            <div className="grid max-w-xl gap-[var(--space-3)]">
              <h2 className="type-md font-semibold">Créer un parcours</h2>
              <Button
                size="sm"
                onClick={() => {
                  setFormError(null);
                  setJourneyOpen(true);
                }}
                data-testid="journey-open"
              >
                Créer un parcours
              </Button>
            </div>
          </EdgePermissionGate>
          {journeysQuery.isLoading ? (
            <EdgeLoadingState />
          ) : journeysQuery.isError ? (
            <EdgeErrorState description="Impossible de charger les parcours." />
          ) : (journeysQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="Aucun parcours"
              description="Activez un parcours avant de lancer des exécutions."
            />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {journeysQuery.data?.map((row) => (
                <li
                  key={row.id}
                  className="flex justify-between gap-2 py-[var(--space-3)]"
                >
                  <div>
                    <p className="type-sm font-medium">{row.name}</p>
                    <p className="type-xs text-[var(--text-muted)]">
                      {row.code} · {row.triggerType}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge>{row.status}</Badge>
                    {row.status === "DRAFT" ? (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() =>
                          edgeApi
                            .activateMarketingJourney(row.id)
                            .then(() => invalidate("journeys"))
                            .catch((err) =>
                              setFormError(
                                err instanceof EdgeApiError
                                  ? err.message
                                  : "L’activation a échoué",
                              ),
                            )
                        }
                      >
                        Activer
                      </Button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <EdgePermissionGate permission="platform:marketing:automation:manage">
            <div className="grid max-w-xl gap-[var(--space-3)] border-t border-[var(--border)] pt-[var(--space-4)]">
              <h2 className="type-md font-semibold">
                Lancer l’exécution du parcours
              </h2>
              <Button
                size="sm"
                onClick={() => {
                  setFormError(null);
                  setJourneyExecResult(null);
                  setJourneyExecOpen(true);
                }}
                data-testid="journey-exec-open"
              >
                Lancer l’exécution
              </Button>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                edgeApi
                  .resumeMarketingJourneyWaits(25)
                  .then(() => invalidate("journeys"))
                  .catch((err) =>
                    setFormError(
                      err instanceof EdgeApiError
                        ? err.message
                        : "La reprise des attentes a échoué",
                    ),
                  )
              }
            >
              Reprendre les attentes échues
            </Button>
          </EdgePermissionGate>
        </section>
      ) : null}

      {tab === "attribution" ? (
        <section className="space-y-[var(--space-5)]">
          <p className="type-sm text-[var(--text-secondary)]">
            Les modèles d’attribution sont versionnés. Les points de contact manquants restent UNAVAILABLE — jamais inventés. Les instantanés exigent des libellés explicites de qualité des métriques. Le CAC reste indisponible tant que le revenu n’est pas rapproché.
          </p>
          {analyticsSummaryQuery.data ? (
            <div className="space-y-[var(--space-3)]">
              <div className="flex flex-wrap gap-[var(--space-3)] type-xs text-[var(--text-secondary)]">
                <span>
                  Instantanés : {analyticsSummaryQuery.data.snapshotCount}
                </span>
                <Badge tone="success">
                  MEASURED {analyticsSummaryQuery.data.qualityCounts.MEASURED}
                </Badge>
                <Badge tone="warning">
                  ESTIMATED {analyticsSummaryQuery.data.qualityCounts.ESTIMATED}
                </Badge>
                <Badge tone="info">
                  UNAVAILABLE{" "}
                  {analyticsSummaryQuery.data.qualityCounts.UNAVAILABLE}
                </Badge>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {(
                  [
                    ["CAC", analyticsSummaryQuery.data.cac],
                    ["ROAS", analyticsSummaryQuery.data.roas],
                    ["LTV", analyticsSummaryQuery.data.ltv],
                    [
                      "Revenu attribué",
                      analyticsSummaryQuery.data.revenueAttributed,
                    ],
                  ] as const
                ).map(([label, metric]) => (
                  <div
                    key={label}
                    className="rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-3)]"
                    title={metric.reason}
                  >
                    <p className="type-xs text-[var(--text-muted)]">{label}</p>
                    <p className="type-sm font-medium">{metric.status}</p>
                    <p className="type-xs text-[var(--text-muted)]">
                      revenueReconciled=
                      {String(analyticsSummaryQuery.data.revenueReconciled)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
          <EdgePermissionGate permission="platform:marketing:analytics:read">
            <div className="flex flex-wrap gap-[var(--space-2)]">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const today = new Date().toISOString().slice(0, 10);
                  edgeApi
                    .createMarketingAnalyticsSnapshot({
                      scopeType: "GLOBAL",
                      periodStart: today,
                      periodEnd: today,
                      metrics: { leadsCreated: leadsQuery.data?.length ?? 0 },
                      metricQuality: { leadsCreated: "MEASURED" },
                    })
                    .then(() => {
                      void queryClient.invalidateQueries({
                        queryKey: ["edge", "marketing", "snapshots"],
                      });
                      void queryClient.invalidateQueries({
                        queryKey: ["edge", "marketing", "analytics-summary"],
                      });
                    })
                    .catch((err) =>
                      setFormError(
                        err instanceof EdgeApiError
                          ? err.message
                          : "L’instantané a échoué",
                      ),
                    );
                }}
              >
                Consigner un instantané mesuré des prospects
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  const today = new Date().toISOString().slice(0, 10);
                  edgeApi
                    .createMarketingAnalyticsSnapshot({
                      scopeType: "GLOBAL",
                      periodStart: today,
                      periodEnd: today,
                      metrics: { cac: null },
                      metricQuality: { cac: "UNAVAILABLE" },
                    })
                    .then(() => {
                      void queryClient.invalidateQueries({
                        queryKey: ["edge", "marketing", "snapshots"],
                      });
                      void queryClient.invalidateQueries({
                        queryKey: ["edge", "marketing", "analytics-summary"],
                      });
                    })
                    .catch((err) =>
                      setFormError(
                        err instanceof EdgeApiError
                          ? err.message
                          : "L’instantané a échoué",
                      ),
                    );
                }}
              >
                Consigner un CAC indisponible
              </Button>
            </div>
          </EdgePermissionGate>
          <EdgePermissionGate permission="platform:marketing:analytics:read">
            <div className="grid max-w-xl gap-[var(--space-3)]">
              <h2 className="type-md font-semibold">Calculer l’attribution</h2>
              <Button
                size="sm"
                onClick={() => {
                  setFormError(null);
                  setAttrCalcResult(null);
                  setAttributionOpen(true);
                }}
                data-testid="attribution-open"
              >
                Calculer
              </Button>
            </div>
          </EdgePermissionGate>
          {attributionQuery.isLoading ? (
            <EdgeLoadingState />
          ) : attributionQuery.isError ? (
            <EdgeErrorState description="Impossible de charger les modèles d’attribution." />
          ) : (attributionQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="Aucun modèle d’attribution"
              description="Configurez les modèles d’attribution dans le plan de contrôle."
            />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {attributionQuery.data?.map((row) => (
                <li
                  key={row.id}
                  className="flex justify-between gap-2 py-[var(--space-3)]"
                >
                  <div>
                    <p className="type-sm font-medium">{row.name}</p>
                    <p className="type-xs text-[var(--text-muted)]">
                      {row.code} · {row.modelType}
                    </p>
                  </div>
                  <Badge>{row.status}</Badge>
                </li>
              ))}
            </ul>
          )}
          <div>
            <h2 className="type-md font-semibold mb-[var(--space-2)]">
              Instantanés de performance
            </h2>
            {snapshotsQuery.isLoading ? (
              <EdgeLoadingState />
            ) : (snapshotsQuery.data?.length ?? 0) === 0 ? (
              <EdgeEmptyState
                title="Aucun instantané"
                description="Saisissez des chiffres mesurés, ou des estimations signalées comme telles."
              />
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {snapshotsQuery.data?.map((row) => (
                  <li key={row.id} className="py-[var(--space-3)] space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="type-sm font-medium">{row.scopeType}</p>
                      {row.periodStart && row.periodEnd ? (
                        <span className="type-xs text-[var(--text-muted)]">
                          {row.periodStart} → {row.periodEnd}
                        </span>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(row.metricQuality).map(([key, quality]) => (
                        <Badge
                          key={key}
                          tone={
                            quality === "MEASURED"
                              ? "success"
                              : quality === "ESTIMATED"
                                ? "warning"
                                : "info"
                          }
                        >
                          {key}: {String(quality)} ={" "}
                          {JSON.stringify(row.metrics[key] ?? null)}
                        </Badge>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      ) : null}

      {tab === "budgets" ? (
        <section className="space-y-[var(--space-4)]">
          <EdgePermissionGate permission="platform:marketing:budget:manage">
            <div className="grid max-w-xl gap-[var(--space-3)]">
              <h2 className="type-md font-semibold">Créer un budget</h2>
              <Button
                size="sm"
                onClick={() => {
                  setFormError(null);
                  setBudgetOpen(true);
                }}
                data-testid="budget-open"
              >
                Créer un budget
              </Button>
            </div>
          </EdgePermissionGate>
          {budgetsQuery.isLoading ? (
            <EdgeLoadingState />
          ) : budgetsQuery.isError ? (
            <EdgeErrorState description="Impossible de charger les budgets." />
          ) : (budgetsQuery.data?.length ?? 0) === 0 ? (
            <EdgeEmptyState
              title="Aucun budget"
              description="Saisissez le budget prévu ; les dépenses réelles viennent des canaux."
            />
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {budgetsQuery.data?.map((row) => (
                <li
                  key={row.id}
                  className="flex justify-between gap-2 py-[var(--space-3)]"
                >
                  <div>
                    <p className="type-sm font-medium">{row.name}</p>
                    <p className="type-xs text-[var(--text-muted)]">
                      {row.code} · {row.plannedAmount} {row.currency}
                    </p>
                  </div>
                  <Badge>{row.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {/* Modal forms live outside the section conditionals so success states
          survive section changes. Each keeps the permission gate of the
          original form. */}
      <EdgePermissionGate permission="platform:marketing:strategy:manage">
        <EdgeFormModal
          open={strategyOpen}
          onOpenChange={setStrategyOpen}
          title="Créer une stratégie"
          onSubmit={() => createStrategy.mutate()}
          submitting={createStrategy.isPending}
          submitLabel="Créer une stratégie"
          error={formError}
          size="sm"
          testId="strategy-form"
        >
          <input
            className={fieldControlClass}
            placeholder="Code"
            value={strategyCode}
            onChange={(e) => setStrategyCode(e.target.value)}
            required
          />
          <input
            className={fieldControlClass}
            placeholder="Nom"
            value={strategyName}
            onChange={(e) => setStrategyName(e.target.value)}
            required
          />
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:marketing:audience:manage">
        <EdgeFormModal
          open={audienceOpen}
          onOpenChange={setAudienceOpen}
          title="Créer une audience"
          onSubmit={() => createAudience.mutate()}
          submitting={createAudience.isPending}
          submitLabel="Créer une audience"
          error={formError}
          size="sm"
          testId="audience-form"
        >
          <p className="type-xs text-[var(--text-muted)]">
            Les règles font référence aux ICP/segments P2 — ne dupliquez jamais les définitions commerciales.
          </p>
          <input
            className={fieldControlClass}
            placeholder="Code"
            value={audienceCode}
            onChange={(e) => setAudienceCode(e.target.value)}
            required
          />
          <input
            className={fieldControlClass}
            placeholder="Nom"
            value={audienceName}
            onChange={(e) => setAudienceName(e.target.value)}
            required
          />
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:marketing:campaign:create">
        <EdgeFormModal
          open={campaignOpen}
          onOpenChange={setCampaignOpen}
          title="Créer une campagne"
          onSubmit={() => {
            if (!productId) {
              setFormError("Sélectionnez une verticale avant de créer une campagne.");
              return;
            }
            createCampaign.mutate();
          }}
          submitting={createCampaign.isPending}
          submitLabel="Créer une campagne"
          error={formError}
          size="sm"
          testId="campaign-form"
        >
          <Field label="Code" required>
            <Input
              placeholder="Code"
              value={campaignCode}
              onChange={(e) => setCampaignCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Nom" required>
            <Input
              placeholder="Nom"
              value={campaignName}
              onChange={(e) => setCampaignName(e.target.value)}
              required
            />
          </Field>
          <Field label="Type de campagne" required>
            <Select
              value={campaignType}
              onChange={(e) => setCampaignType(e.target.value)}
            >
              <option value="LEAD_GENERATION">Génération de prospects</option>
              <option value="DEMO_REQUEST">Demande de démo</option>
              <option value="PRODUCT_LAUNCH">Lancement de la verticale</option>
              <option value="VERTICAL_ACQUISITION">Acquisition de la verticale</option>
              <option value="FREE_TRIAL_ACQUISITION">Essai gratuit</option>
            </Select>
          </Field>
          <Field label="Objectif" hint="Facultatif — résultats mesurés uniquement">
            <Textarea
              placeholder="Générer une demande qualifiée — mesurée uniquement"
              value={campaignObjective}
              onChange={(e) => setCampaignObjective(e.target.value)}
              rows={3}
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:marketing:form:manage">
        <EdgeFormModal
          open={acquisitionFormOpen}
          onOpenChange={setAcquisitionFormOpen}
          title="Créer un formulaire d’acquisition"
          onSubmit={() => {
            if (
              formFields.filter((f) => f.name.trim()).length === 0
            ) {
              setFormError("Ajoutez au moins un champ de formulaire avec un nom.");
              return;
            }
            createForm.mutate();
          }}
          submitting={createForm.isPending}
          submitLabel="Créer un formulaire"
          error={formError}
          size="md"
          testId="acquisition-form"
          validateStep={(index) => {
            if (index !== 2) return true;
            if (formFields.filter((f) => f.name.trim()).length === 0) {
              return "Ajoutez au moins un champ de formulaire avec un nom.";
            }
            return true;
          }}
          steps={[
            {
              id: "identification",
              label: "Identification",
              content: (
                <>
                  <p className="type-xs text-[var(--text-muted)]">
                    Les soumissions publiques ne créent jamais de locataire ni d’abonnement.
                  </p>
                  <Field label="Code" required>
                    <Input
                      placeholder="Code"
                      value={formCode}
                      onChange={(e) => setFormCode(e.target.value)}
                      required
                    />
                  </Field>
                  <Field label="Nom" required>
                    <Input
                      placeholder="Nom"
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      required
                    />
                  </Field>
                  <Field label="Slug public" required>
                    <Input
                      placeholder="Slug public"
                      value={formSlug}
                      onChange={(e) => setFormSlug(e.target.value)}
                      required
                    />
                  </Field>
                </>
              ),
            },
            {
              id: "type",
              label: "Type",
              content: (
                <Field label="Type de formulaire" required>
                  <Select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value)}
                  >
                    <option value="DEMO_REQUEST">Demande de démo</option>
                    <option value="CONTACT">Contact</option>
                    <option value="TRIAL_REQUEST">Demande d’essai</option>
                    <option value="QUOTE_REQUEST">Demande de devis</option>
                    <option value="PARTNERSHIP">Partenariat</option>
                  </Select>
                </Field>
              ),
            },
            {
              id: "fields",
              label: "Champs",
              content: (
                <div className="space-y-[var(--space-3)]">
                  <p className="type-xs text-[var(--text-muted)]">
                    Définissez le schéma des champs de soumission (nom, type, obligatoire).
                  </p>
                  {formFields.map((row, index) => (
                    <div
                      key={`form-field-${index}`}
                      className="grid gap-[var(--space-2)] sm:grid-cols-[1fr_8rem_auto_auto]"
                    >
                      <Field label={index === 0 ? "Nom" : ""}>
                        <Input
                          placeholder="Nom du champ"
                          value={row.name}
                          onChange={(e) =>
                            setFormFields((prev) =>
                              prev.map((f, i) =>
                                i === index
                                  ? { ...f, name: e.target.value }
                                  : f,
                              ),
                            )
                          }
                          required
                        />
                      </Field>
                      <Field label={index === 0 ? "Type" : ""}>
                        <Select
                          value={row.type}
                          onChange={(e) =>
                            setFormFields((prev) =>
                              prev.map((f, i) =>
                                i === index
                                  ? { ...f, type: e.target.value }
                                  : f,
                              ),
                            )
                          }
                        >
                          {FORM_FIELD_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </Select>
                      </Field>
                      <div
                        className={
                          index === 0
                            ? "flex items-end pb-[var(--space-1)]"
                            : "flex items-center"
                        }
                      >
                        <Checkbox
                          checked={row.required}
                          onChange={(e) =>
                            setFormFields((prev) =>
                              prev.map((f, i) =>
                                i === index
                                  ? { ...f, required: e.target.checked }
                                  : f,
                              ),
                            )
                          }
                        >
                          Obligatoire
                        </Checkbox>
                      </div>
                      <div
                        className={
                          index === 0
                            ? "flex items-end pb-[var(--space-1)]"
                            : "flex items-center"
                        }
                      >
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={formFields.length <= 1}
                          onClick={() =>
                            setFormFields((prev) =>
                              prev.filter((_, i) => i !== index),
                            )
                          }
                        >
                          Retirer
                        </Button>
                      </div>
                    </div>
                  ))}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setFormFields((prev) => [
                        ...prev,
                        { name: "", type: "text", required: false },
                      ])
                    }
                  >
                    Ajouter un champ
                  </Button>
                </div>
              ),
            },
          ]}
        />
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:marketing:lead:manage">
        <EdgeFormModal
          open={consentOpen}
          onOpenChange={setConsentOpen}
          title="Retirer le consentement"
          onSubmit={() => {
            if (!leadInspectId.trim()) {
              setFormError("Sélectionnez un prospect avant de retirer le consentement.");
              return;
            }
            withdrawLeadConsent.mutate();
          }}
          submitting={withdrawLeadConsent.isPending}
          submitLabel="Retirer le consentement"
          error={formError}
          size="sm"
          testId="consent-form"
        >
          <Field label="Finalité">
            <Select
              value={consentPurpose}
              onChange={(e) => setConsentPurpose(e.target.value)}
            >
              <option value="MARKETING">Marketing</option>
              <option value="PRODUCT_UPDATES">Nouveautés de la verticale</option>
              <option value="SALES_OUTREACH">Prospection commerciale</option>
            </Select>
          </Field>
          <Field label="Canal">
            <Select
              value={consentChannel}
              onChange={(e) => setConsentChannel(e.target.value)}
            >
              <option value="EMAIL">E-mail</option>
              <option value="SMS">SMS</option>
              <option value="WHATSAPP">WhatsApp</option>
              <option value="PUSH">Push</option>
            </Select>
          </Field>
          {consentWithdrawResult ? (
            <pre className="type-xs overflow-auto rounded border border-[var(--border)] p-2">
              {consentWithdrawResult}
            </pre>
          ) : null}
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:marketing:lead:manage">
        <EdgeFormModal
          open={suppressionOpen}
          onOpenChange={setSuppressionOpen}
          title="Ajouter une exclusion"
          onSubmit={() => {
            if (!suppressionEmail.trim() && !suppressionLeadId.trim()) {
              setFormError("Indiquez un e-mail ou un ID de prospect pour l’exclusion.");
              return;
            }
            createSuppression.mutate();
          }}
          submitting={createSuppression.isPending}
          submitLabel="Ajouter une exclusion"
          error={formError}
          size="md"
          testId="suppression-form"
          validateStep={(index) => {
            if (index !== 0) return true;
            if (!suppressionEmail.trim() && !suppressionLeadId.trim()) {
              return "Indiquez un e-mail ou un ID de prospect pour l’exclusion.";
            }
            return true;
          }}
          steps={[
            {
              id: "target",
              label: "Cible",
              content: (
                <>
                  <p className="type-xs text-[var(--text-muted)]">
                    Les exclusions bloquent les envois sur les canaux — hygiène du consentement et des rebonds.
                  </p>
                  <input
                    className={fieldControlClass}
                    placeholder="E-mail (normalisé)"
                    value={suppressionEmail}
                    onChange={(e) => setSuppressionEmail(e.target.value)}
                  />
                  <ListOrUuidField
                    value={suppressionLeadId}
                    onChange={setSuppressionLeadId}
                    options={leadPickOptions}
                    placeholder="Sélectionner un prospect (facultatif)"
                    fallbackPlaceholder="ID du prospect (facultatif)"
                  />
                </>
              ),
            },
            {
              id: "channel-reason",
              label: "Canal et motif",
              content: (
                <>
                  <Field label="Canal">
                    <Select
                      value={suppressionChannel}
                      onChange={(e) => setSuppressionChannel(e.target.value)}
                    >
                      <option value="EMAIL">E-mail</option>
                      <option value="SMS">SMS</option>
                      <option value="WHATSAPP">WhatsApp</option>
                      <option value="PUSH">Push</option>
                    </Select>
                  </Field>
                  <Field label="Motif">
                    <Select
                      value={suppressionReason}
                      onChange={(e) => setSuppressionReason(e.target.value)}
                    >
                      <option value="MANUAL">Manuel</option>
                      <option value="UNSUBSCRIBE">Désinscription</option>
                      <option value="CONSENT_WITHDRAWN">
                        Consentement retiré
                      </option>
                      <option value="BOUNCE">Rebond</option>
                      <option value="COMPLAINT">Plainte</option>
                    </Select>
                  </Field>
                </>
              ),
            },
          ]}
        />
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:marketing:content:manage">
        <EdgeFormModal
          open={contentOpen}
          onOpenChange={setContentOpen}
          title="Créer un contenu"
          onSubmit={() => {
            const body = parseContentBody();
            if (!body) return;
            createContent.mutate(body);
          }}
          submitting={createContent.isPending}
          submitLabel="Créer un contenu"
          error={formError}
          size="md"
          testId="content-form"
        >
          <Field label="Code" required>
            <Input
              placeholder="Code"
              value={contentCode}
              onChange={(e) => setContentCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Nom" required>
            <Input
              placeholder="Nom"
              value={contentName}
              onChange={(e) => setContentName(e.target.value)}
              required
            />
          </Field>
          <Field label="Type de contenu" required>
            <Select
              value={contentType}
              onChange={(e) => setContentType(e.target.value)}
            >
              {CONTENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Corps (JSON)"
            hint="Doit être un objet JSON — envoyé comme createMarketingContent.body"
          >
            <Textarea
              value={contentBodyJson}
              onChange={(e) => setContentBodyJson(e.target.value)}
              rows={6}
              spellCheck={false}
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:marketing:content:manage">
        <EdgeFormModal
          open={templateOpen}
          onOpenChange={setTemplateOpen}
          title="Créer un modèle de message"
          onSubmit={() => createTemplate.mutate()}
          submitting={createTemplate.isPending}
          submitLabel="Créer un modèle"
          error={formError}
          size="md"
          testId="template-form"
          steps={[
            {
              id: "identification",
              label: "Identification",
              content: (
                <>
                  <p className="type-xs text-[var(--text-muted)]">
                    Modèles par canal pour des envois encadrés — pas un CMS généraliste.
                  </p>
                  <input
                    className={fieldControlClass}
                    placeholder="Code"
                    value={templateCode}
                    onChange={(e) => setTemplateCode(e.target.value)}
                    required
                  />
                  <input
                    className={fieldControlClass}
                    placeholder="Nom"
                    value={templateName}
                    onChange={(e) => setTemplateName(e.target.value)}
                    required
                  />
                </>
              ),
            },
            {
              id: "delivery",
              label: "Envoi",
              content: (
                <>
                  <Field label="Canal">
                    <Select
                      value={templateChannelType}
                      onChange={(e) => setTemplateChannelType(e.target.value)}
                    >
                      <option value="EMAIL">E-mail</option>
                      <option value="SMS">SMS</option>
                      <option value="WHATSAPP">WhatsApp</option>
                      <option value="PUSH">Push</option>
                    </Select>
                  </Field>
                  <input
                    className={fieldControlClass}
                    placeholder="Langue"
                    value={templateLocale}
                    onChange={(e) => setTemplateLocale(e.target.value)}
                  />
                  <input
                    className={fieldControlClass}
                    placeholder="Objet (e-mail)"
                    value={templateSubject}
                    onChange={(e) => setTemplateSubject(e.target.value)}
                  />
                </>
              ),
            },
          ]}
        />
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:marketing:landing_page:manage">
        <EdgeFormModal
          open={landingOpen}
          onOpenChange={setLandingOpen}
          title="Créer une page d’atterrissage"
          onSubmit={() => createLanding.mutate()}
          submitting={createLanding.isPending}
          submitLabel="Créer une page d’atterrissage"
          error={formError}
          size="sm"
          testId="landing-form"
        >
          <Field label="Code" required>
            <Input
              placeholder="Code"
              value={landingCode}
              onChange={(e) => setLandingCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Nom" required>
            <Input
              placeholder="Nom"
              value={landingName}
              onChange={(e) => setLandingName(e.target.value)}
              required
            />
          </Field>
          <Field label="Slug" required>
            <Input
              placeholder="Slug"
              value={landingSlug}
              onChange={(e) => setLandingSlug(e.target.value)}
              required
            />
          </Field>
          <Field label="Type de page" required>
            <Select
              value={landingPageType}
              onChange={(e) => setLandingPageType(e.target.value)}
            >
              {LANDING_PAGE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:marketing:integrations:manage">
        <EdgeFormModal
          open={channelOpen}
          onOpenChange={setChannelOpen}
          title="Enregistrer un canal"
          onSubmit={() => upsertChannel.mutate()}
          submitting={upsertChannel.isPending}
          submitLabel="Enregistrer le canal"
          error={formError}
          size="md"
          testId="channel-form"
        >
          <p className="type-xs text-[var(--text-muted)]">
            L’e-mail passe par Resend lorsque MARKETING_CHANNEL_ADAPTER=resend (ou auto). Secrets uniquement via env/secretRef. La remise est ACCEPTED ; DELIVERED seulement après un accusé webhook Resend signé.
          </p>
          <Field label="Code" required>
            <Input
              placeholder="Code"
              value={channelCode}
              onChange={(e) => setChannelCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Nom affiché" required>
            <Input
              placeholder="Nom affiché"
              value={channelName}
              onChange={(e) => setChannelName(e.target.value)}
              required
            />
          </Field>
          <Field label="Type de canal" required>
            <Select
              value={channelType}
              onChange={(e) => setChannelType(e.target.value)}
            >
              {CHANNEL_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Statut" required>
            <Select
              value={channelStatus}
              onChange={(e) => setChannelStatus(e.target.value)}
            >
              {CHANNEL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Réf. du secret"
            hint="Référence vault/env facultative — ne collez jamais de secret en clair"
          >
            <Input
              placeholder="vault:marketing/email/default"
              value={channelSecretRef}
              onChange={(e) => setChannelSecretRef(e.target.value)}
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:marketing:integrations:manage">
        <EdgeFormModal
          open={receiptOpen}
          onOpenChange={setReceiptOpen}
          title="Accusé d’envoi manuel"
          onSubmit={() => ingestDeliveryReceipt.mutate()}
          submitting={ingestDeliveryReceipt.isPending}
          submitLabel="Enregistrer un accusé"
          error={formError}
          size="sm"
          testId="receipt-form"
        >
          <p className="type-xs text-[var(--text-muted)]">
            Saisie opérateur uniquement — en production, DELIVERED provient des webhooks Resend signés.
          </p>
          <input
            className={fieldControlClass}
            placeholder="ID de la tentative d’envoi"
            value={receiptAttemptId}
            onChange={(e) => setReceiptAttemptId(e.target.value)}
            required
          />
          <input
            className={fieldControlClass}
            placeholder="ID d’événement du prestataire"
            value={receiptEventId}
            onChange={(e) => setReceiptEventId(e.target.value)}
            required
          />
          <Field label="Statut">
            <Select
              value={receiptStatus}
              onChange={(e) => setReceiptStatus(e.target.value)}
            >
              {[
                "DELIVERED",
                "FAILED",
                "BOUNCED",
                "OPENED",
                "CLICKED",
                "UNKNOWN",
              ].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:marketing:automation:manage">
        <EdgeFormModal
          open={journeyOpen}
          onOpenChange={setJourneyOpen}
          title="Créer un parcours"
          onSubmit={() => {
            if (journeySteps.filter((s) => s.key.trim() && s.type.trim()).length === 0) {
              setFormError("Ajoutez au moins une étape de parcours avec une clé et un type.");
              return;
            }
            if (!journeyEntryStepKey.trim()) {
              setFormError("La clé de l’étape d’entrée est obligatoire.");
              return;
            }
            createJourney.mutate();
          }}
          submitting={createJourney.isPending}
          submitLabel="Créer un parcours"
          error={formError}
          size="lg"
          testId="journey-form"
          validateStep={(index) => {
            if (index === 1 && !journeyEntryStepKey.trim()) {
              return "La clé de l’étape d’entrée est obligatoire.";
            }
            if (
              index === 1 &&
              journeySteps.filter((s) => s.key.trim() && s.type.trim()).length ===
                0
            ) {
              return "Ajoutez au moins une étape de parcours avec une clé et un type.";
            }
            return true;
          }}
          steps={[
            {
              id: "identification",
              label: "Identification",
              content: (
                <>
                  <p className="type-xs text-[var(--text-muted)]">
                    Étapes déterministes — les contrôles de consentement bloquent les envois marketing.
                  </p>
                  <Field label="Code" required>
                    <Input
                      placeholder="Code"
                      value={journeyCode}
                      onChange={(e) => setJourneyCode(e.target.value)}
                      required
                    />
                  </Field>
                  <Field label="Nom" required>
                    <Input
                      placeholder="Nom"
                      value={journeyName}
                      onChange={(e) => setJourneyName(e.target.value)}
                      required
                    />
                  </Field>
                  <Field label="Type de déclencheur" required>
                    <Select
                      value={journeyTriggerType}
                      onChange={(e) => setJourneyTriggerType(e.target.value)}
                    >
                      {JOURNEY_TRIGGER_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </>
              ),
            },
            {
              id: "definition",
              label: "Définition",
              content: (
                <div className="space-y-[var(--space-3)]">
                  <Field
                    label="Clé de l’étape d’entrée"
                    required
                    hint="Doit correspondre à l’une des clés d’étape ci-dessous"
                  >
                    <Input
                      placeholder="engage"
                      value={journeyEntryStepKey}
                      onChange={(e) => setJourneyEntryStepKey(e.target.value)}
                      required
                    />
                  </Field>
                  {journeySteps.map((row, index) => (
                    <div
                      key={`journey-step-${index}`}
                      className="space-y-[var(--space-2)] border-t border-[var(--border)] pt-[var(--space-3)]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="type-xs font-medium text-[var(--text-secondary)]">
                          Étape {index + 1}
                        </p>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={journeySteps.length <= 1}
                          onClick={() =>
                            setJourneySteps((prev) =>
                              prev.filter((_, i) => i !== index),
                            )
                          }
                        >
                          Retirer
                        </Button>
                      </div>
                      <div className="grid gap-[var(--space-2)] sm:grid-cols-2">
                        <Field label="Clé" required>
                          <Input
                            placeholder="step-key"
                            value={row.key}
                            onChange={(e) =>
                              setJourneySteps((prev) =>
                                prev.map((s, i) =>
                                  i === index
                                    ? { ...s, key: e.target.value }
                                    : s,
                                ),
                              )
                            }
                            required
                          />
                        </Field>
                        <Field label="Type" required>
                          <Select
                            value={row.type}
                            onChange={(e) =>
                              setJourneySteps((prev) =>
                                prev.map((s, i) =>
                                  i === index
                                    ? { ...s, type: e.target.value }
                                    : s,
                                ),
                              )
                            }
                          >
                            {JOURNEY_STEP_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </Select>
                        </Field>
                        <Field label="Clé de l’étape suivante">
                          <Input
                            placeholder="clé suivante facultative"
                            value={row.next}
                            onChange={(e) =>
                              setJourneySteps((prev) =>
                                prev.map((s, i) =>
                                  i === index
                                    ? { ...s, next: e.target.value }
                                    : s,
                                ),
                              )
                            }
                          />
                        </Field>
                        <Field
                          label="Vers le statut"
                          hint="Utilisé lorsque le type est UPDATE_STATUS"
                        >
                          <Select
                            value={row.toStatus}
                            onChange={(e) =>
                              setJourneySteps((prev) =>
                                prev.map((s, i) =>
                                  i === index
                                    ? { ...s, toStatus: e.target.value }
                                    : s,
                                ),
                              )
                            }
                          >
                            <option value="">—</option>
                            {LEAD_STATUS_OPTIONS.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </Select>
                        </Field>
                      </div>
                    </div>
                  ))}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setJourneySteps((prev) => [
                        ...prev,
                        {
                          key: "",
                          type: "STOP",
                          next: "",
                          toStatus: "",
                        },
                      ])
                    }
                  >
                    Ajouter une étape
                  </Button>
                </div>
              ),
            },
          ]}
        />
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:marketing:automation:manage">
        <EdgeFormModal
          open={journeyExecOpen}
          onOpenChange={setJourneyExecOpen}
          title="Lancer l’exécution du parcours"
          onSubmit={() => {
            if (!journeyExecJourneyId.trim() || !journeyExecLeadId.trim()) {
              setFormError("Sélectionnez un parcours et un prospect pour l’exécution.");
              return;
            }
            startJourneyExecution.mutate();
          }}
          submitting={startJourneyExecution.isPending}
          submitLabel="Lancer l’exécution"
          error={formError}
          size="sm"
          testId="journey-exec-form"
        >
          <ListOrUuidField
            value={journeyExecJourneyId}
            onChange={setJourneyExecJourneyId}
            options={journeyPickOptions}
            placeholder="Sélectionner un parcours"
            fallbackPlaceholder="ID du parcours"
            required
          />
          <ListOrUuidField
            value={journeyExecLeadId}
            onChange={setJourneyExecLeadId}
            options={leadPickOptions}
            placeholder="Sélectionner un prospect"
            fallbackPlaceholder="ID du prospect"
            required
          />
          {journeyExecResult ? (
            <pre className="type-xs overflow-auto rounded border border-[var(--border)] p-2">
              {journeyExecResult}
            </pre>
          ) : null}
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:marketing:analytics:read">
        <EdgeFormModal
          open={attributionOpen}
          onOpenChange={setAttributionOpen}
          title="Calculer l’attribution"
          onSubmit={() => calculateAttribution.mutate()}
          submitting={calculateAttribution.isPending}
          submitLabel="Calculer"
          error={formError}
          size="sm"
          testId="attribution-form"
        >
          <ListOrUuidField
            value={attrLeadId}
            onChange={setAttrLeadId}
            options={leadPickOptions}
            placeholder="Sélectionner un prospect"
            fallbackPlaceholder="ID du prospect"
            required
          />
          <input
            className={fieldControlClass}
            placeholder="Code du modèle"
            value={attrModelCode}
            onChange={(e) => setAttrModelCode(e.target.value)}
            required
          />
          <input
            className={fieldControlClass}
            placeholder="Clé de conversion"
            value={attrConversionKey}
            onChange={(e) => setAttrConversionKey(e.target.value)}
            required
          />
          {attrCalcResult ? (
            <pre className="type-xs overflow-auto rounded border border-[var(--border)] p-2">
              {attrCalcResult}
            </pre>
          ) : null}
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:marketing:budget:manage">
        <EdgeFormModal
          open={budgetOpen}
          onOpenChange={setBudgetOpen}
          title="Créer un budget"
          onSubmit={() => createBudget.mutate()}
          submitting={createBudget.isPending}
          submitLabel="Créer un budget"
          error={formError}
          size="md"
          testId="budget-form"
          steps={[
            {
              id: "identification",
              label: "Identification",
              content: (
                <>
                  <p className="type-xs text-[var(--text-muted)]">
                    Pilotage uniquement — pas la source de vérité comptable.
                  </p>
                  <input
                    className={fieldControlClass}
                    placeholder="Code"
                    value={budgetCode}
                    onChange={(e) => setBudgetCode(e.target.value)}
                    required
                  />
                  <input
                    className={fieldControlClass}
                    placeholder="Nom"
                    value={budgetName}
                    onChange={(e) => setBudgetName(e.target.value)}
                    required
                  />
                </>
              ),
            },
            {
              id: "amount",
              label: "Montant",
              content: (
                <>
                  <input
                    className={fieldControlClass}
                    placeholder="Montant prévu"
                    value={budgetAmount}
                    onChange={(e) => setBudgetAmount(e.target.value)}
                    required
                  />
                  <input
                    className={fieldControlClass}
                    placeholder="Devise"
                    value={budgetCurrency}
                    onChange={(e) => setBudgetCurrency(e.target.value)}
                    required
                  />
                </>
              ),
            },
          ]}
        />
      </EdgePermissionGate>
    </EdgeStudioShell>
  );
}
