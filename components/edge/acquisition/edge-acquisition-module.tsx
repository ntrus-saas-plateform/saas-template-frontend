"use client";

/**
 * P10 — Edge Admin Console: Acquisition CX.
 * Studio control plane — API state only; never invent conversion metrics.
 */
import { Suspense, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fieldControlClass } from "@/components/ui/field-control";
import { Select } from "@/components/ui/form";
import { ListOrUuidField } from "@/components/edge/list-or-uuid-field";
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
import { edgeApi } from "@/lib/api/edge";
import { hasAnyEdgePermission, hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type {
  Application,
  CheckoutSession,
  DocumentReference,
  FormPublication,
  FormSchema,
  FormSchemaDefinition,
  PlanPresentation,
  PriceDisplayMode,
  ProductPresentation,
  AcquisitionLead,
  Prospect,
  QuoteRequest,
  SubscriptionHandoff,
} from "@/types/edge-acquisition";

const PRICE_DISPLAY_MODES: PriceDisplayMode[] = [
  "INDICATIVE",
  "QUOTE_REQUIRED",
  "AUTHORITATIVE",
  "ENTERPRISE_CUSTOM",
];

function parseFeaturesDisplay(raw: string): unknown[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith("[")) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed) as unknown;
    } catch {
      throw new Error(
        'featuresDisplay JSON invalide — utilisez un tableau JSON ou une liste (une ligne par feature).',
      );
    }
    if (!Array.isArray(parsed)) {
      throw new Error("featuresDisplay JSON doit être un tableau.");
    }
    return parsed;
  }
  return trimmed
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

type TabId =
  | "overview"
  | "products"
  | "plans"
  | "forms"
  | "prospects"
  | "leads"
  | "applications"
  | "documents"
  | "quotes"
  | "checkout"
  | "journeys"
  | "analytics";

const TABS: { id: TabId; label: string; permission: string }[] = [
  { id: "overview", label: "Vue d’ensemble", permission: "platform:acquisition:read" },
  { id: "products", label: "Verticales", permission: "platform:acquisition:read" },
  { id: "plans", label: "Plans", permission: "platform:acquisition:read" },
  { id: "forms", label: "Formulaires", permission: "platform:acquisition:read" },
  { id: "prospects", label: "Prospects", permission: "platform:acquisition:read" },
  { id: "leads", label: "Prospects", permission: "platform:acquisition:read" },
  { id: "applications", label: "Candidatures", permission: "platform:acquisition:read" },
  { id: "documents", label: "Documents", permission: "platform:acquisition:read" },
  { id: "quotes", label: "Devis", permission: "platform:acquisition:read" },
  { id: "checkout", label: "Paiement", permission: "platform:acquisition:read" },
  { id: "journeys", label: "Parcours", permission: "platform:acquisition:read" },
  {
    id: "analytics",
    label: "Analytique",
    permission: "platform:acquisition:analytics:read",
  },
];

const ACQ_SECTION_IDS = TABS.map((t) => t.id) as TabId[];

const ACQ_STUDIO_GROUPS: { title: string; itemIds: TabId[] }[] = [
  { title: "Vue d’ensemble", itemIds: ["overview"] },
  { title: "Catalogue", itemIds: ["products", "plans", "forms"] },
  {
    title: "Entonnoir",
    itemIds: ["prospects", "leads", "applications", "documents"],
  },
  { title: "Commerce", itemIds: ["quotes", "checkout"] },
  { title: "Parcours et analytique", itemIds: ["journeys", "analytics"] },
];

const READ_ANY = [
  "platform:acquisition:read",
  "platform:acquisition:manage",
  "platform:acquisition:analytics:read",
];

const DEFAULT_SCHEMA_JSON = `{
  "sections": [
    { "key": "contact", "title": "Contact", "fields": [
      { "key": "email", "type": "email", "label": "Email", "required": true },
      { "key": "company", "type": "text", "label": "Company", "required": false }
    ]}
  ],
  "fields": [
    { "key": "email", "type": "email", "label": "Email", "required": true },
    { "key": "company", "type": "text", "label": "Company", "required": false }
  ]
}`;

function unwrapPage<T>(data: unknown): { items: T[]; total: number } {
  if (Array.isArray(data)) {
    return { items: data as T[], total: data.length };
  }
  const raw = data as
    | { data?: { items?: T[]; total?: number } | T[] }
    | { items?: T[]; total?: number }
    | undefined;
  if (raw && typeof raw === "object" && "items" in raw && Array.isArray(raw.items)) {
    return { items: raw.items, total: raw.total ?? raw.items.length };
  }
  if (raw && typeof raw === "object" && "data" in raw && raw.data) {
    const inner = raw.data;
    if (Array.isArray(inner)) return { items: inner as T[], total: inner.length };
    if (inner && typeof inner === "object" && "items" in inner && Array.isArray(inner.items)) {
      return { items: inner.items, total: inner.total ?? inner.items.length };
    }
  }
  return { items: [] as T[], total: 0 };
}

function unwrapData<T>(data: unknown): T | null {
  if (!data) return null;
  if (typeof data === "object" && data !== null && "data" in data) {
    return ((data as { data: T }).data ?? null) as T | null;
  }
  return data as T;
}

function errMsg(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}

function statusTone(
  status: string | undefined,
): "default" | "success" | "warning" | "danger" | "info" {
  if (!status) return "default";
  const s = status.toUpperCase();
  if (["PUBLISHED", "APPROVED", "COMPLETED", "ACTIVE", "CAPTURED", "CONVERTED"].includes(s)) {
    return "success";
  }
  if (["REJECTED", "FAILED", "EXPIRED", "DISQUALIFIED", "CANCELLED"].includes(s)) {
    return "danger";
  }
  if (["DRAFT", "PENDING", "SUBMITTED", "IN_REVIEW", "DOCUMENTS_PENDING", "REQUESTED"].includes(s)) {
    return "warning";
  }
  return "info";
}

function formatWhen(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("fr-FR");
  } catch {
    return iso;
  }
}

function DenseTable({
  headers,
  children,
  testId,
}: {
  headers: string[];
  children: ReactNode;
  testId?: string;
}) {
  return (
    <div className="overflow-x-auto border border-[var(--border)]" data-testid={testId}>
      <table className="w-full type-sm text-left">
        <thead className="bg-[var(--surface-muted)] text-[var(--text-muted)]">
          <tr>
            {headers.map((h) => (
              <th key={h} className="px-3 py-2 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border)]">{children}</tbody>
      </table>
    </div>
  );
}

function QueryShell({
  loading,
  error,
  empty,
  emptyTitle,
  emptyDescription,
  children,
}: {
  loading: boolean;
  error: unknown;
  empty: boolean;
  emptyTitle: string;
  emptyDescription: string;
  children: ReactNode;
}) {
  if (loading) return <EdgeLoadingState />;
  if (error) {
    return <EdgeErrorState title="Indisponible" description={errMsg(error)} />;
  }
  if (empty) {
    return <EdgeEmptyState title={emptyTitle} description={emptyDescription} />;
  }
  return <>{children}</>;
}

export function EdgeAcquisitionModule() {
  return (
    <Suspense fallback={<EdgeLoadingState label="Chargement de l’espace acquisition…" />}>
      <EdgeAcquisitionStudio />
    </Suspense>
  );
}

function EdgeAcquisitionStudio() {
  const { permissions, activeVerticalId } = useEdgePlatform();
  const qc = useQueryClient();
  const canAny = hasAnyEdgePermission(permissions, READ_ANY);

  const visibleTabs = useMemo(
    () =>
      TABS.filter((t) =>
        hasAnyEdgePermission(permissions, [
          t.permission,
          "platform:acquisition:manage",
          "platform:acquisition:read",
        ]),
      ),
    [permissions],
  );

  const [tab, setTab] = useStudioSectionParam<TabId>("overview", ACQ_SECTION_IDS);
  const activeTab = visibleTabs.some((t) => t.id === tab)
    ? tab
    : (visibleTabs[0]?.id ?? "overview");
  const [draftPreviewId, setDraftPreviewId] = useState<string | null>(null);

  const canRead = hasEdgePermission(permissions, "platform:acquisition:read");
  const canManage = hasEdgePermission(permissions, "platform:acquisition:manage");
  const canFormsManage = hasEdgePermission(
    permissions,
    "platform:acquisition:forms:manage",
  );
  const canFormsPublish = hasEdgePermission(
    permissions,
    "platform:acquisition:forms:publish",
  );
  const canReview = hasEdgePermission(permissions, "platform:acquisition:review");
  const canQuotes = hasEdgePermission(
    permissions,
    "platform:acquisition:quotes:manage",
  );
  const canCheckout = hasEdgePermission(
    permissions,
    "platform:acquisition:checkout:operate",
  );
  const canAnalytics = hasEdgePermission(
    permissions,
    "platform:acquisition:analytics:read",
  );
  const canGovernance = hasEdgePermission(
    permissions,
    "platform:acquisition:governance:manage",
  );

  const overviewQ = useQuery({
    queryKey: ["edge", "acquisition", "overview", activeVerticalId],
    queryFn: () =>
      edgeApi.getAcquisitionOverview({ verticalId: activeVerticalId ?? undefined }),
    enabled: canRead && activeTab === "overview",
  });

  const workspaceScope = { verticalId: activeVerticalId ?? undefined };

  const productsQ = useQuery({
    queryKey: ["edge", "acquisition", "products", activeVerticalId],
    queryFn: () =>
      edgeApi.listAcquisitionProducts({ limit: 100, ...workspaceScope }),
    enabled: canRead && activeTab === "products",
  });

  const catalogProductsQ = useQuery({
    queryKey: ["edge", "products", "for-acquisition", activeVerticalId],
    queryFn: async () => {
      const { data } = await edgeApi.listProducts({
        limit: 100,
        verticalId: activeVerticalId ?? undefined,
      });
      return data ?? [];
    },
    enabled: canRead && (activeTab === "products" || activeTab === "forms"),
    retry: false,
  });

  const plansQ = useQuery({
    queryKey: ["edge", "acquisition", "plans", activeVerticalId],
    queryFn: () =>
      edgeApi.listAcquisitionPlans({ limit: 100, ...workspaceScope }),
    enabled: canRead && activeTab === "plans",
  });

  const formsQ = useQuery({
    queryKey: ["edge", "acquisition", "forms", activeVerticalId],
    queryFn: () =>
      edgeApi.listAcquisitionForms({ limit: 100, ...workspaceScope }),
    enabled: canRead && activeTab === "forms",
  });

  const formPublicationsQ = useQuery({
    queryKey: ["edge", "acquisition", "form-publications"],
    queryFn: async () => {
      const res = await edgeApi.listAcquisitionFormPublications();
      return res.data ?? [];
    },
    enabled: canRead && activeTab === "forms",
  });

  const prospectsQ = useQuery({
    queryKey: ["edge", "acquisition", "prospects", activeVerticalId],
    queryFn: () =>
      edgeApi.listAcquisitionProspects({ limit: 100, ...workspaceScope }),
    enabled: canRead && activeTab === "prospects",
  });

  const leadsQ = useQuery({
    queryKey: ["edge", "acquisition", "leads", activeVerticalId],
    queryFn: () =>
      edgeApi.listAcquisitionLeads({ limit: 100, ...workspaceScope }),
    enabled: canRead && activeTab === "leads",
  });

  const applicationsQ = useQuery({
    queryKey: ["edge", "acquisition", "applications", activeVerticalId],
    queryFn: () =>
      edgeApi.listAcquisitionApplications({ limit: 100, ...workspaceScope }),
    enabled:
      canRead &&
      (activeTab === "applications" ||
        activeTab === "journeys" ||
        activeTab === "documents" ||
        activeTab === "checkout"),
  });

  const documentsQ = useQuery({
    queryKey: ["edge", "acquisition", "documents", activeVerticalId],
    queryFn: () =>
      edgeApi.listAcquisitionDocuments({ limit: 100, ...workspaceScope }),
    enabled: canRead && activeTab === "documents",
  });

  const quotationsQ = useQuery({
    queryKey: ["edge", "acquisition", "quotations", activeVerticalId],
    queryFn: () =>
      edgeApi.listAcquisitionQuotations({ limit: 100, ...workspaceScope }),
    enabled: canRead && activeTab === "quotes",
  });

  const checkoutsQ = useQuery({
    queryKey: ["edge", "acquisition", "checkouts", activeVerticalId],
    queryFn: () =>
      edgeApi.listAcquisitionCheckouts({ limit: 100, ...workspaceScope }),
    enabled: canRead && activeTab === "checkout",
  });

  const handoffsQ = useQuery({
    queryKey: ["edge", "acquisition", "handoffs", activeVerticalId],
    queryFn: () =>
      edgeApi.listAcquisitionHandoffs({ limit: 100, ...workspaceScope }),
    enabled: canRead && activeTab === "checkout",
  });

  const funnelQ = useQuery({
    queryKey: ["edge", "acquisition", "funnel", activeVerticalId],
    queryFn: () =>
      edgeApi.getAcquisitionConversionFunnel({
        limit: 5000,
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled: canAnalytics && activeTab === "analytics",
  });

  const [productForm, setProductForm] = useState({
    productId: "",
    code: "",
    slug: "",
    title: "",
    summary: "",
  });
  const [planForm, setPlanForm] = useState({
    commercialPlanId: "",
    code: "",
    title: "",
    summary: "",
    priceDisplayMode: "QUOTE_REQUIRED" as PriceDisplayMode | string,
    priceDisplayRef: "",
    productPresentationId: "",
    currencyHint: "XOF",
    featuresDisplay: "",
    ctaLabel: "Demander un devis",
  });
  const [planFormError, setPlanFormError] = useState<string | null>(null);
  const [formSchemaForm, setFormSchemaForm] = useState({
    code: "",
    name: "",
    description: "",
  });
  const [fromContractForm, setFromContractForm] = useState({
    productId: "",
    contractCode: "pharmacy.retail.v1",
    code: "",
    name: "",
  });
  const [selectedFormId, setSelectedFormId] = useState("");
  const [rowBusyId, setRowBusyId] = useState<string | null>(null);
  const [schemaJson, setSchemaJson] = useState(DEFAULT_SCHEMA_JSON);
  const [draftVersionId, setDraftVersionId] = useState<string | null>(null);
  const [publishForm, setPublishForm] = useState({
    publicSlug: "",
    channel: "PUBLIC_WEB",
  });
  const [prospectForm, setProspectForm] = useState({
    email: "",
    displayName: "",
    companyName: "",
  });
  const [prospectTransition, setProspectTransition] = useState({
    id: "",
    toStatus: "ENGAGED",
  });
  const [leadCaptureForm, setLeadCaptureForm] = useState({
    email: "",
    sourceType: "MANUAL",
    sourceRef: "",
  });
  const [docForm, setDocForm] = useState({
    applicationId: "",
    documentType: "",
    storageKey: "",
    fileName: "",
    contentType: "",
    byteSize: "" as string,
    privateLocator: "",
  });
  const [quoteForm, setQuoteForm] = useState({
    prospectId: "",
    notes: "",
  });
  const [checkoutForm, setCheckoutForm] = useState({
    prospectId: "",
    applicationId: "",
    idempotencyKey: "",
  });
  const [selectedCheckoutId, setSelectedCheckoutId] = useState("");
  const [paymentForm, setPaymentForm] = useState({
    billingAccountId: "",
    amount: "",
    currency: "EUR",
    paymentIntentRef: "",
  });
  const [paymentActionResult, setPaymentActionResult] = useState<string | null>(null);
  const [draftAppId, setDraftAppId] = useState<string | null>(null);
  const [draftAnswersJson, setDraftAnswersJson] = useState("{}");
  const [draftAnswersById, setDraftAnswersById] = useState<Record<string, string>>({});
  const [draftSaveError, setDraftSaveError] = useState<string | null>(null);
  const [journeyAppId, setJourneyAppId] = useState("");
  const [journeyLookupId, setJourneyLookupId] = useState("");

  const journeyQ = useQuery({
    queryKey: ["edge", "acquisition", "journey", journeyLookupId],
    queryFn: () => edgeApi.getAcquisitionJourneyByApplication(journeyLookupId),
    enabled: canRead && activeTab === "journeys" && journeyLookupId.length >= 8,
  });

  const createProduct = useMutation({
    mutationFn: () =>
      edgeApi.createAcquisitionProduct({
        productId: productForm.productId.trim(),
        code: productForm.code.trim(),
        slug: productForm.slug.trim(),
        title: productForm.title.trim(),
        summary: productForm.summary.trim() || null,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "products"] });
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "overview"] });
      setProductForm({ productId: "", code: "", slug: "", title: "", summary: "" });
    },
  });

  const createPlan = useMutation({
    mutationFn: () => {
      if (
        planForm.priceDisplayMode === "AUTHORITATIVE" &&
        planForm.priceDisplayRef.trim().length < 2
      ) {
        throw new Error(
          "AUTHORITATIVE exige priceDisplayRef (jamais de montant inventé).",
        );
      }
      return edgeApi.createAcquisitionPlan({
        commercialPlanId: planForm.commercialPlanId.trim(),
        code: planForm.code.trim(),
        title: planForm.title.trim(),
        summary: planForm.summary.trim() || null,
        priceDisplayMode: planForm.priceDisplayMode,
        priceDisplayRef: planForm.priceDisplayRef.trim() || null,
        productPresentationId: planForm.productPresentationId.trim() || null,
        currencyHint: planForm.currencyHint.trim() || null,
        featuresDisplay: parseFeaturesDisplay(planForm.featuresDisplay),
        ctaLabel: planForm.ctaLabel.trim() || null,
      });
    },
    onSuccess: () => {
      setPlanFormError(null);
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "plans"] });
      setPlanForm({
        commercialPlanId: "",
        code: "",
        title: "",
        summary: "",
        priceDisplayMode: "QUOTE_REQUIRED",
        priceDisplayRef: "",
        productPresentationId: "",
        currencyHint: "XOF",
        featuresDisplay: "",
        ctaLabel: "Demander un devis",
      });
    },
    onError: (err) => {
      setPlanFormError(
        err instanceof Error
          ? err.message
          : "Impossible de créer la présentation de plan",
      );
    },
  });

  const publishPlanPresentation = useMutation({
    mutationFn: (id: string) => edgeApi.publishAcquisitionPlan(id),
    onSuccess: () => {
      setPlanFormError(null);
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "plans"] });
    },
    onError: (err) => {
      setPlanFormError(
        err instanceof Error
          ? err.message
          : "Impossible de publier la présentation de plan",
      );
    },
  });

  const createFormSchema = useMutation({
    mutationFn: () =>
      edgeApi.createAcquisitionForm({
        code: formSchemaForm.code.trim(),
        name: formSchemaForm.name.trim(),
        description: formSchemaForm.description.trim() || null,
      }),
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "forms"] });
      if (res.data?.id) setSelectedFormId(res.data.id);
      setFormSchemaForm({ code: "", name: "", description: "" });
    },
  });

  const createFormFromContract = useMutation({
    mutationFn: () =>
      edgeApi.createAcquisitionFormFromContract({
        productId: fromContractForm.productId.trim(),
        contractCode: fromContractForm.contractCode.trim(),
        code: fromContractForm.code.trim(),
        name: fromContractForm.name.trim(),
      }),
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "forms"] });
      if (res.data?.id) setSelectedFormId(res.data.id);
      setFromContractForm({
        productId: "",
        contractCode: "pharmacy.retail.v1",
        code: "",
        name: "",
      });
    },
  });

  const promoteLead = useMutation({
    mutationFn: (id: string) =>
      edgeApi.promoteAcquisitionLead(id, { createProspectIfMissing: true }),
    onSuccess: () => {
      setRowBusyId(null);
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "leads"] });
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "prospects"] });
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "overview"] });
    },
    onError: () => setRowBusyId(null),
  });

  const createFormVersion = useMutation({
    mutationFn: () => {
      let parsed: FormSchemaDefinition;
      try {
        parsed = JSON.parse(schemaJson) as FormSchemaDefinition;
      } catch {
        throw new Error("Schema JSON invalide — sections/fields uniquement.");
      }
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("schemaDefinition doit être un objet JSON.");
      }
      const formId = selectedFormId.trim();
      if (!formId) throw new Error("Sélectionnez un schéma de formulaire.");
      return edgeApi.createAcquisitionFormVersion(formId, {
        schemaDefinition: parsed,
        versionNumber: 1,
      });
    },
    onSuccess: (res) => {
      setDraftVersionId(res.data?.id ?? null);
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "forms"] });
    },
  });

  const publishFormVersion = useMutation({
    mutationFn: (versionId: string) => {
      const slug =
        publishForm.publicSlug.trim() ||
        `form-${versionId.slice(0, 8)}`;
      return edgeApi.publishAcquisitionFormVersion(versionId, {
        channel: publishForm.channel.trim() || "PUBLIC_WEB",
        publicSlug: slug,
      });
    },
    onSuccess: () => {
      setDraftVersionId(null);
      setPublishForm({ publicSlug: "", channel: "PUBLIC_WEB" });
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "forms"] });
      void qc.invalidateQueries({
        queryKey: ["edge", "acquisition", "form-publications"],
      });
    },
  });

  const updateFormPublication = useMutation({
    mutationFn: (input: {
      id: string;
      publicSlug?: string | null;
      status?: string;
    }) => edgeApi.updateAcquisitionFormPublication(input.id, {
      publicSlug: input.publicSlug,
      status: input.status,
    }),
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: ["edge", "acquisition", "form-publications"],
      });
    },
  });

  const createProspect = useMutation({
    mutationFn: () =>
      edgeApi.createAcquisitionProspect({
        email: prospectForm.email.trim(),
        displayName: prospectForm.displayName.trim() || null,
        companyName: prospectForm.companyName.trim() || null,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "prospects"] });
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "overview"] });
      setProspectForm({ email: "", displayName: "", companyName: "" });
    },
  });

  const transitionProspect = useMutation({
    mutationFn: () => {
      const id = prospectTransition.id.trim();
      if (!id) throw new Error("prospectId requis");
      const app = prospects.items.find((p) => p.id === id);
      return edgeApi.transitionAcquisitionProspect(id, {
        toStatus: prospectTransition.toStatus.trim(),
        expectedVersion: app?.version,
      });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "prospects"] });
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "overview"] });
    },
  });

  const captureLead = useMutation({
    mutationFn: () =>
      edgeApi.captureAcquisitionLead({
        email: leadCaptureForm.email.trim(),
        sourceType: leadCaptureForm.sourceType.trim() || "MANUAL",
        sourceRef: leadCaptureForm.sourceRef.trim() || null,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "leads"] });
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "overview"] });
      setLeadCaptureForm({ email: "", sourceType: "MANUAL", sourceRef: "" });
    },
  });

  const submitApp = useMutation({
    mutationFn: (id: string) => edgeApi.submitAcquisitionApplication(id),
    onSuccess: () =>
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "applications"] }),
  });

  const saveDraftAnswers = useMutation({
    mutationFn: ({
      id,
      answers,
      expectedVersion,
    }: {
      id: string;
      answers: Record<string, unknown>;
      expectedVersion?: number;
    }) =>
      edgeApi.saveAcquisitionApplicationAnswers(id, {
        answers,
        ...(expectedVersion != null ? { expectedVersion } : {}),
      }),
    onSuccess: (_res, vars) => {
      setDraftAnswersById((prev) => ({
        ...prev,
        [vars.id]: JSON.stringify(vars.answers, null, 2),
      }));
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "applications"] });
    },
  });

  const transitionApp = useMutation({
    mutationFn: ({ id, toStatus }: { id: string; toStatus: string }) =>
      edgeApi.transitionAcquisitionApplication(id, { toStatus }),
    onSuccess: () =>
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "applications"] }),
  });

  const requestInfo = useMutation({
    mutationFn: (id: string) =>
      edgeApi.requestAcquisitionApplicationInformation(id, {
        reason: "Informations manquantes — revue acquisition",
      }),
    onSuccess: () =>
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "applications"] }),
  });

  const registerDoc = useMutation({
    mutationFn: () =>
      edgeApi.registerAcquisitionDocument({
        applicationId: docForm.applicationId.trim(),
        documentType: docForm.documentType.trim(),
        storageKey: docForm.storageKey.trim(),
        fileName: docForm.fileName.trim() || null,
        contentType: docForm.contentType.trim() || null,
        privateLocator: docForm.privateLocator.trim() || null,
        byteSize: docForm.byteSize.trim() ? Number(docForm.byteSize) : null,
      }),
    onSuccess: () => {
      setDocForm({
        applicationId: "",
        documentType: "",
        storageKey: "",
        fileName: "",
        contentType: "",
        byteSize: "",
        privateLocator: "",
      });
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "documents"] });
    },
  });

  const reviewDoc = useMutation({
    mutationFn: ({
      id,
      decision,
    }: {
      id: string;
      decision: "ACCEPTED" | "REJECTED";
    }) => edgeApi.reviewAcquisitionDocument(id, { decision }),
    onSuccess: () =>
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "documents"] }),
  });

  const createQuote = useMutation({
    mutationFn: () =>
      edgeApi.createAcquisitionQuotation({
        prospectId: quoteForm.prospectId.trim(),
        notes: quoteForm.notes.trim() || null,
      }),
    onSuccess: () => {
      setQuoteForm({ prospectId: "", notes: "" });
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "quotations"] });
    },
  });

  const createCheckout = useMutation({
    mutationFn: () =>
      edgeApi.createAcquisitionCheckout({
        prospectId: checkoutForm.prospectId.trim(),
        applicationId: checkoutForm.applicationId.trim() || null,
        idempotencyKey:
          checkoutForm.idempotencyKey.trim() ||
          (typeof crypto !== "undefined" ? crypto.randomUUID() : `acq-${Date.now()}`),
      }),
    onSuccess: () => {
      setCheckoutForm({ prospectId: "", applicationId: "", idempotencyKey: "" });
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "checkouts"] });
    },
  });

  const initiatePayment = useMutation({
    mutationFn: async (checkoutSessionId: string) => {
      setPaymentActionResult(null);
      const body = {
        billingAccountId: paymentForm.billingAccountId.trim(),
        amount: paymentForm.amount.trim(),
        currency: paymentForm.currency.trim() || "EUR",
      };
      if (
        typeof edgeApi.initiateAcquisitionPayment === "function"
      ) {
        try {
          return await edgeApi.initiateAcquisitionPayment(checkoutSessionId, body);
        } catch (err) {
          const msg = errMsg(err);
          if (
            /404|not found|initiate-payment|Unknown|Cannot POST/i.test(msg) &&
            paymentForm.paymentIntentRef.trim()
          ) {
            return edgeApi.attachAcquisitionPaymentReference(checkoutSessionId, {
              paymentIntentRef: paymentForm.paymentIntentRef.trim(),
              metadata: {
                fallback: "attachAcquisitionPaymentReference",
                billingAccountId: body.billingAccountId,
                amount: body.amount,
                currency: body.currency,
              },
            });
          }
          throw err;
        }
      }
      if (!paymentForm.paymentIntentRef.trim()) {
        throw new Error(
          "initiateAcquisitionPayment indisponible — fournissez paymentIntentRef pour attachAcquisitionPaymentReference.",
        );
      }
      return edgeApi.attachAcquisitionPaymentReference(checkoutSessionId, {
        paymentIntentRef: paymentForm.paymentIntentRef.trim(),
        metadata: {
          fallback: "attachAcquisitionPaymentReference",
          billingAccountId: body.billingAccountId,
          amount: body.amount,
          currency: body.currency,
        },
      });
    },
    onSuccess: (res) => {
      const data = unwrapData<{
        checkout?: CheckoutSession;
        paymentIntent?: { id?: string; providerIntentRef?: string | null };
        paymentIntentRef?: string;
        providerResult?: { status?: string };
        billingSessionRef?: string | null;
        status?: string;
      }>(res);
      const ref =
        data?.paymentIntentRef ??
        data?.paymentIntent?.providerIntentRef ??
        data?.paymentIntent?.id ??
        data?.checkout?.billingSessionRef ??
        data?.billingSessionRef ??
        null;
      const status =
        data?.providerResult?.status ??
        data?.checkout?.status ??
        data?.status ??
        null;
      setPaymentActionResult(
        [
          ref ? `paymentIntentRef: ${ref}` : null,
          status ? `status: ${status}` : null,
        ]
          .filter(Boolean)
          .join(" · ") || "Paiement initié / référence attachée (voir session).",
      );
      if (ref) {
        setPaymentForm((f) => ({ ...f, paymentIntentRef: String(ref) }));
      }
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "checkouts"] });
    },
  });

  const recordPayment = useMutation({
    mutationFn: ({
      checkoutSessionId,
      p6Status,
    }: {
      checkoutSessionId: string;
      p6Status: string;
    }) =>
      edgeApi.recordAcquisitionPaymentResult(checkoutSessionId, {
        p6Status,
        externalRef: paymentForm.paymentIntentRef.trim() || null,
      }),
    onSuccess: (_res, vars) => {
      setPaymentActionResult(`Résultat enregistré: ${vars.p6Status}`);
      void qc.invalidateQueries({ queryKey: ["edge", "acquisition", "checkouts"] });
    },
  });

  const advanceJourney = useMutation({
    mutationFn: ({ id, complete }: { id: string; complete?: boolean }) =>
      edgeApi.advanceAcquisitionJourney(id, { complete }),
    onSuccess: () =>
      void qc.invalidateQueries({
        queryKey: ["edge", "acquisition", "journey", journeyLookupId],
      }),
  });

  const studioGroups: StudioSectionGroup[] = useMemo(() => {
    const visibleIds = new Set(visibleTabs.map((t) => t.id));
    return ACQ_STUDIO_GROUPS.map((g) => ({
      title: g.title,
      items: g.itemIds
        .filter((id) => visibleIds.has(id))
        .map((id) => {
          const t = TABS.find((x) => x.id === id)!;
          return { id: t.id, label: t.label };
        }),
    })).filter((g) => g.items.length > 0);
  }, [visibleTabs]);

  if (!canAny) {
    return (
      <EdgeForbiddenState
        title="Acquisition inaccessible"
        description="Permissions platform:acquisition:* requises."
      />
    );
  }

  const overview = unwrapData<import("@/types/edge-acquisition").AcquisitionOverview>(
    overviewQ.data,
  );
  const products = unwrapPage<ProductPresentation>(productsQ.data);
  const plans = unwrapPage<PlanPresentation>(plansQ.data);
  const forms = unwrapPage<FormSchema>(formsQ.data);
  const prospects = unwrapPage<Prospect>(prospectsQ.data);
  const leads = unwrapPage<AcquisitionLead>(leadsQ.data);
  const applications = unwrapPage<Application>(applicationsQ.data);
  const documents = unwrapPage<DocumentReference>(documentsQ.data);
  const quotations = unwrapPage<QuoteRequest>(quotationsQ.data);
  const checkouts = unwrapPage<CheckoutSession>(checkoutsQ.data);
  const handoffs = unwrapPage<SubscriptionHandoff>(handoffsQ.data);
  const catalogProductOptions = (catalogProductsQ.data ?? []).map((p) => ({
    id: p.id,
    label: `${p.code} — ${p.name}`,
  }));
  const applicationPickOptions = applications.items.map((a) => ({
    id: a.id,
    label: `${a.applicationNumber || a.id.slice(0, 8)} · ${String(a.status)}`,
  }));
  const funnel = unwrapData<import("@/types/edge-acquisition").ConversionFunnel>(
    funnelQ.data,
  );
  const journey = unwrapData<import("@/types/edge-acquisition").JourneyInstance | null>(
    journeyQ.data,
  );

  const selectedCheckout =
    checkouts.items.find((c) => c.id === selectedCheckoutId) ?? null;

  const actionError =
    createProduct.error ??
    createPlan.error ??
    createFormSchema.error ??
    createFormFromContract.error ??
    createFormVersion.error ??
    publishFormVersion.error ??
    createProspect.error ??
    transitionProspect.error ??
    captureLead.error ??
    promoteLead.error ??
    submitApp.error ??
    saveDraftAnswers.error ??
    transitionApp.error ??
    requestInfo.error ??
    registerDoc.error ??
    reviewDoc.error ??
    createQuote.error ??
    createCheckout.error ??
    initiatePayment.error ??
    recordPayment.error ??
    advanceJourney.error;

  const draftPreview = products.items.find((p) => p.id === draftPreviewId) ?? null;

  return (
    <EdgeStudioShell
      title="Espace acquisition"
      domainLabel="Acquisition"
      description="Formulaires, candidatures et abonnements issus du site public."
      groups={studioGroups}
      section={activeTab}
      onSectionChange={(id) => setTab(id as TabId)}
      testId="edge-acquisition-module"
      actions={
        actionError ? (
          <p className="type-sm text-[var(--danger)]" role="alert">
            {errMsg(actionError)}
          </p>
        ) : null
      }
    >
      {activeTab === "overview" && canRead ? (
        <section className="space-y-4" data-testid="acq-overview">
          <h2 className="type-md font-medium">Vue d’ensemble de l’acquisition</h2>
          {overviewQ.isLoading ? <EdgeLoadingState /> : null}
          {overviewQ.isError ? (
            <EdgeErrorState title="Vue d’ensemble indisponible" description={errMsg(overviewQ.error)} />
          ) : null}
          {overview ? (
            <div className="flex flex-wrap gap-2 type-sm">
              <Badge>Présentations publiées : {overview.presentationsPublished}</Badge>
              <Badge>Prospects actifs : {overview.prospectsActive}</Badge>
              <Badge>Prospects capturés : {overview.leadsCaptured}</Badge>
              <Badge tone="warning">Candidatures ouvertes : {overview.applicationsOpen}</Badge>
              <Badge tone="warning">Paiements en attente : {overview.checkoutsPending}</Badge>
              <Badge>Passations demandées : {overview.handoffsRequested}</Badge>
            </div>
          ) : null}
          {!overviewQ.isLoading && !overviewQ.isError && !overview ? (
            <EdgeEmptyState
              title="Aucune donnée de vue d’ensemble"
              description="Chiffres enregistrés par la plateforme."
            />
          ) : null}
        </section>
      ) : null}

      {activeTab === "products" && canRead ? (
        <section className="space-y-4" data-testid="acq-products">
          <QueryShell
            loading={productsQ.isLoading}
            error={productsQ.isError ? productsQ.error : null}
            empty={!productsQ.isLoading && products.items.length === 0}
            emptyTitle="Aucune présentation de verticale"
            emptyDescription="Créez une présentation liée à une verticale avant de publier du contenu de découverte."
          >
            <DenseTable
              headers={[
                "Titre",
                "Code",
                "Slug",
                "Statut",
                "Langue",
                "Mis à jour",
                "Public",
              ]}
              testId="acq-products-table"
            >
              {products.items.map((p) => {
                const published = String(p.status).toUpperCase() === "PUBLISHED";
                const href = `/acquire/${encodeURIComponent(p.slug)}`;
                return (
                  <tr key={p.id}>
                    <td className="px-3 py-2 font-medium">{p.title}</td>
                    <td className="px-3 py-2 text-[var(--text-muted)]">{p.code}</td>
                    <td className="px-3 py-2">{p.slug}</td>
                    <td className="px-3 py-2">
                      <Badge tone={statusTone(p.status)}>{p.status}</Badge>
                    </td>
                    <td className="px-3 py-2 text-[var(--text-muted)]">{p.locale}</td>
                    <td className="px-3 py-2 text-[var(--text-muted)]">
                      {formatWhen(p.updatedAt)}
                    </td>
                    <td className="px-3 py-2">
                      {published ? (
                        <Link
                          href={href}
                          className="type-xs font-semibold text-[var(--primary)] underline-offset-2 hover:underline"
                          target="_blank"
                          rel="noreferrer"
                        >
                          Voir en public
                        </Link>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() => setDraftPreviewId(p.id)}
                          title="Aperçu brouillon interne — sans PUBLISH (catalogue public = PUBLISHED seulement)."
                        >
                          Prévisualiser
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </DenseTable>
          </QueryShell>
          {draftPreview ? (
            <div
              className="space-y-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-4"
              data-testid="acq-draft-preview"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="type-sm font-medium">Aperçu brouillon</h3>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setDraftPreviewId(null)}
                >
                  Fermer
                </Button>
              </div>
              <p className="type-xs text-[var(--text-muted)]">
                Prévisualisation console uniquement — pas de publication publique.
              </p>
              <dl className="grid gap-2 type-sm md:grid-cols-2">
                <div>
                  <dt className="type-xs text-[var(--text-muted)]">Titre</dt>
                  <dd className="font-medium">{draftPreview.title}</dd>
                </div>
                <div>
                  <dt className="type-xs text-[var(--text-muted)]">Slug</dt>
                  <dd>
                    <code>{draftPreview.slug}</code>
                  </dd>
                </div>
                <div>
                  <dt className="type-xs text-[var(--text-muted)]">Statut</dt>
                  <dd>
                    <Badge tone={statusTone(draftPreview.status)}>
                      {draftPreview.status}
                    </Badge>
                  </dd>
                </div>
                <div>
                  <dt className="type-xs text-[var(--text-muted)]">Langue</dt>
                  <dd>{draftPreview.locale}</dd>
                </div>
              </dl>
              {draftPreview.summary ? (
                <p className="type-sm text-[var(--text-secondary)]">
                  {draftPreview.summary}
                </p>
              ) : (
                <p className="type-sm text-[var(--text-muted)]">Aucun résumé.</p>
              )}
            </div>
          ) : null}
          <EdgePermissionGate permission="platform:acquisition:manage">
            <div className="space-y-3 border-t border-[var(--border)] pt-4">
              <h3 className="type-sm font-medium">Créer une présentation de verticale</h3>
              <div className="grid gap-3 md:grid-cols-2">
                <ListOrUuidField
                  aria-label="ID de la verticale"
                  value={productForm.productId}
                  onChange={(v) =>
                    setProductForm((f) => ({ ...f, productId: v }))
                  }
                  options={catalogProductOptions}
                  placeholder="Sélectionner une verticale"
                  fallbackPlaceholder="ID de la verticale (UUID)"
                />
                {(
                  [
                    ["code", "code"],
                    ["slug", "slug"],
                    ["title", "title"],
                    ["summary", "summary"],
                  ] as const
                ).map(([key, label]) => (
                  <input
                    key={key}
                    className={fieldControlClass}
                    placeholder={label}
                    aria-label={label}
                    value={productForm[key]}
                    onChange={(e) =>
                      setProductForm((f) => ({ ...f, [key]: e.target.value }))
                    }
                  />
                ))}
              </div>
              <Button
                type="button"
                disabled={
                  createProduct.isPending ||
                  productForm.productId.trim().length < 8 ||
                  productForm.code.trim().length < 1 ||
                  productForm.slug.trim().length < 1 ||
                  productForm.title.trim().length < 1
                }
                onClick={() => createProduct.mutate()}
              >
                Créer une présentation
              </Button>
            </div>
          </EdgePermissionGate>
        </section>
      ) : null}

      {activeTab === "plans" && canRead ? (
        <section className="space-y-4" data-testid="acq-plans">
          <QueryShell
            loading={plansQ.isLoading}
            error={plansQ.isError ? plansQ.error : null}
            empty={!plansQ.isLoading && plans.items.length === 0}
            emptyTitle="Aucune présentation de plan"
            emptyDescription="Les présentations de plan exposent les plans commerciaux pour la découverte et le paiement."
          >
            <DenseTable
              headers={[
                "Titre",
                "Code",
                "Mode de prix",
                "Devise",
                "Fonctionnalités",
                "Statut",
                "Actions",
              ]}
              testId="acq-plans-table"
            >
              {plans.items.map((p) => {
                const canPublishRow =
                  p.status === "DRAFT" || p.status === "REVIEW";
                const featureCount = Array.isArray(p.featuresDisplay)
                  ? p.featuresDisplay.length
                  : 0;
                return (
                  <tr key={p.id}>
                    <td className="px-3 py-2 font-medium">{p.title}</td>
                    <td className="px-3 py-2 text-[var(--text-muted)]">{p.code}</td>
                    <td className="px-3 py-2">{p.priceDisplayMode}</td>
                    <td className="px-3 py-2 text-[var(--text-muted)]">
                      {p.currencyHint ?? "—"}
                    </td>
                    <td className="px-3 py-2 text-[var(--text-muted)]">
                      {featureCount > 0 ? featureCount : "—"}
                    </td>
                    <td className="px-3 py-2">
                      <Badge tone={statusTone(p.status)}>{p.status}</Badge>
                    </td>
                    <td className="px-3 py-2">
                      {canPublishRow ? (
                        <EdgePermissionGate permission="platform:acquisition:manage">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={publishPlanPresentation.isPending}
                            onClick={() => {
                              setPlanFormError(null);
                              publishPlanPresentation.mutate(p.id);
                            }}
                          >
                            Publier
                          </Button>
                        </EdgePermissionGate>
                      ) : (
                        <span className="type-xs text-[var(--text-muted)]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </DenseTable>
          </QueryShell>
          <EdgePermissionGate permission="platform:acquisition:manage">
            <div className="space-y-3 border-t border-[var(--border)] pt-4">
              <h3 className="type-sm font-medium">Créer une présentation de plan</h3>
              <p className="type-xs text-[var(--text-muted)]">
                La comparaison publique utilise featuresDisplay. AUTHORITATIVE exige priceDisplayRef. La publication exige un plan commercial PUBLISHED.
              </p>
              {planFormError ? (
                <p className="type-sm text-[var(--danger)]" role="alert">
                  {planFormError}
                </p>
              ) : null}
              <div className="grid gap-3 md:grid-cols-2">
                <input
                  className={fieldControlClass}
                  placeholder="commercialPlanId"
                  aria-label="commercialPlanId"
                  value={planForm.commercialPlanId}
                  onChange={(e) =>
                    setPlanForm((f) => ({ ...f, commercialPlanId: e.target.value }))
                  }
                />
                <input
                  className={fieldControlClass}
                  placeholder="code"
                  aria-label="code du plan"
                  value={planForm.code}
                  onChange={(e) => setPlanForm((f) => ({ ...f, code: e.target.value }))}
                />
                <input
                  className={fieldControlClass}
                  placeholder="title"
                  aria-label="titre du plan"
                  value={planForm.title}
                  onChange={(e) => setPlanForm((f) => ({ ...f, title: e.target.value }))}
                />
                <Select
                  aria-label="priceDisplayMode"
                  value={planForm.priceDisplayMode}
                  onChange={(e) =>
                    setPlanForm((f) => ({
                      ...f,
                      priceDisplayMode: e.target.value,
                    }))
                  }
                >
                  {PRICE_DISPLAY_MODES.map((mode) => (
                    <option key={mode} value={mode}>
                      {mode}
                    </option>
                  ))}
                </Select>
                <input
                  className={fieldControlClass}
                  placeholder="priceDisplayRef (obligatoire si AUTHORITATIVE)"
                  aria-label="priceDisplayRef"
                  value={planForm.priceDisplayRef}
                  onChange={(e) =>
                    setPlanForm((f) => ({
                      ...f,
                      priceDisplayRef: e.target.value,
                    }))
                  }
                />
                <input
                  className={fieldControlClass}
                  placeholder="ID de la présentation de verticale (facultatif)"
                  aria-label="ID de la présentation de verticale"
                  value={planForm.productPresentationId}
                  onChange={(e) =>
                    setPlanForm((f) => ({
                      ...f,
                      productPresentationId: e.target.value,
                    }))
                  }
                />
                <input
                  className={fieldControlClass}
                  placeholder="currencyHint"
                  aria-label="currencyHint"
                  value={planForm.currencyHint}
                  onChange={(e) =>
                    setPlanForm((f) => ({ ...f, currencyHint: e.target.value }))
                  }
                />
                <input
                  className={fieldControlClass}
                  placeholder="ctaLabel"
                  aria-label="ctaLabel"
                  value={planForm.ctaLabel}
                  onChange={(e) =>
                    setPlanForm((f) => ({ ...f, ctaLabel: e.target.value }))
                  }
                />
              </div>
              <textarea
                className={`${fieldControlClass} min-h-[72px]`}
                placeholder="summary"
                aria-label="summary"
                value={planForm.summary}
                onChange={(e) =>
                  setPlanForm((f) => ({ ...f, summary: e.target.value }))
                }
              />
              <textarea
                className={`${fieldControlClass} min-h-[96px] font-mono type-xs`}
                placeholder='featuresDisplay — une par ligne, ou tableau JSON, ex. ["identity","pharmacy","pos"]'
                aria-label="featuresDisplay"
                value={planForm.featuresDisplay}
                onChange={(e) =>
                  setPlanForm((f) => ({
                    ...f,
                    featuresDisplay: e.target.value,
                  }))
                }
              />
              <Button
                type="button"
                disabled={
                  createPlan.isPending ||
                  planForm.commercialPlanId.trim().length < 8 ||
                  planForm.code.trim().length < 1 ||
                  planForm.title.trim().length < 1
                }
                onClick={() => {
                  setPlanFormError(null);
                  createPlan.mutate();
                }}
              >
                Créer une présentation de plan
              </Button>
            </div>
          </EdgePermissionGate>
        </section>
      ) : null}

      {activeTab === "forms" && canRead ? (
        <section className="space-y-4" data-testid="acq-forms">
          <QueryShell
            loading={formsQ.isLoading}
            error={formsQ.isError ? formsQ.error : null}
            empty={!formsQ.isLoading && forms.items.length === 0}
            emptyTitle="Aucun schéma de formulaire"
            emptyDescription="Créez un schéma, préparez une version (sections/champs JSON), puis publiez."
          >
            <DenseTable
              headers={["Nom", "Code", "Statut", "Version publiée", "Mis à jour"]}
              testId="acq-forms-table"
            >
              {forms.items.map((f) => (
                <tr key={f.id}>
                  <td className="px-3 py-2 font-medium">
                    <button
                      type="button"
                      className="text-left underline-offset-2 hover:underline"
                      onClick={() => setSelectedFormId(f.id)}
                    >
                      {f.name}
                    </button>
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{f.code}</td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(f.status)}>{f.status}</Badge>
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {f.currentPublishedVersionId ?? "—"}
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {formatWhen(f.updatedAt)}
                  </td>
                </tr>
              ))}
            </DenseTable>
          </QueryShell>

          <div
            className="space-y-3 border-t border-[var(--border)] pt-4"
            data-testid="acq-form-publications"
          >
            <h3 className="type-sm font-medium">Publications publiques de formulaires (démarrage)</h3>
            <p className="type-xs text-[var(--text-muted)]">
              Slugs PreferApi du site marketing — ACTIVE / SUSPENDED / RETIRED.
            </p>
            {formPublicationsQ.isLoading ? <EdgeLoadingState /> : null}
            {formPublicationsQ.isError ? (
              <EdgeErrorState description="Impossible de charger les publications de formulaires." />
            ) : null}
            <DenseTable
              headers={["Slug", "Canal", "Statut", "Schéma", "Actions"]}
              testId="acq-form-publications-table"
            >
              {(formPublicationsQ.data ?? []).map((pub: FormPublication) => (
                <tr key={pub.id}>
                  <td className="px-3 py-2 font-medium">
                    {pub.publicSlug ?? "—"}
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {pub.channel}
                  </td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(String(pub.status))}>
                      {pub.status}
                    </Badge>
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)] type-xs">
                    {pub.formSchemaId.slice(0, 8)}…
                  </td>
                  <td className="px-3 py-2">
                    <EdgePermissionGate permission="platform:acquisition:forms:manage">
                      <div className="flex flex-wrap gap-1">
                        {pub.status !== "ACTIVE" ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={updateFormPublication.isPending}
                            onClick={() =>
                              updateFormPublication.mutate({
                                id: pub.id,
                                status: "ACTIVE",
                              })
                            }
                          >
                            Activer
                          </Button>
                        ) : null}
                        {pub.status === "ACTIVE" ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={updateFormPublication.isPending}
                            onClick={() =>
                              updateFormPublication.mutate({
                                id: pub.id,
                                status: "SUSPENDED",
                              })
                            }
                          >
                            Suspendre
                          </Button>
                        ) : null}
                      </div>
                    </EdgePermissionGate>
                  </td>
                </tr>
              ))}
            </DenseTable>
          </div>

          <div className="space-y-4 border-t border-[var(--border)] pt-4">
            <h3 className="type-sm font-medium">Créateur de formulaires</h3>
            <p className="type-sm text-[var(--text-muted)]">
              Éditeur contraint : JSON sections/fields uniquement — pas de JavaScript arbitraire.
              {selectedFormId ? (
                <>
                  {" "}
                  Schéma sélectionné : <code>{selectedFormId}</code>
                </>
              ) : null}
            </p>

            <EdgePermissionGate permission="platform:acquisition:forms:manage">
              <div className="grid gap-3 md:grid-cols-3">
                <input
                  className={fieldControlClass}
                  placeholder="code"
                  aria-label="code du schéma de formulaire"
                  value={formSchemaForm.code}
                  onChange={(e) =>
                    setFormSchemaForm((f) => ({ ...f, code: e.target.value }))
                  }
                />
                <input
                  className={fieldControlClass}
                  placeholder="name"
                  aria-label="nom du schéma de formulaire"
                  value={formSchemaForm.name}
                  onChange={(e) =>
                    setFormSchemaForm((f) => ({ ...f, name: e.target.value }))
                  }
                />
                <input
                  className={fieldControlClass}
                  placeholder="description"
                  aria-label="description du schéma de formulaire"
                  value={formSchemaForm.description}
                  onChange={(e) =>
                    setFormSchemaForm((f) => ({ ...f, description: e.target.value }))
                  }
                />
              </div>
              <Button
                type="button"
                disabled={
                  createFormSchema.isPending ||
                  formSchemaForm.code.trim().length < 1 ||
                  formSchemaForm.name.trim().length < 1
                }
                onClick={() => createFormSchema.mutate()}
              >
                Créer un schéma
              </Button>

              <div
                className="space-y-3 border-t border-[var(--border)] pt-4"
                data-testid="acq-form-from-contract"
              >
                <h4 className="type-sm font-medium">À partir du modèle de contrat de la verticale</h4>
                <p className="type-xs text-[var(--text-muted)]">
                  Brouillon via POST /forms/from-contract — non publié automatiquement.
                </p>
                <div className="grid gap-3 md:grid-cols-2">
                  <ListOrUuidField
                    aria-label="ID de la verticale du formulaire de contrat"
                    value={fromContractForm.productId}
                    onChange={(v) =>
                      setFromContractForm((f) => ({ ...f, productId: v }))
                    }
                    options={catalogProductOptions}
                    placeholder="Sélectionner une verticale"
                    fallbackPlaceholder="ID de la verticale (UUID)"
                  />
                  <input
                    className={fieldControlClass}
                    placeholder="contractCode"
                    aria-label="contractCode"
                    value={fromContractForm.contractCode}
                    onChange={(e) =>
                      setFromContractForm((f) => ({
                        ...f,
                        contractCode: e.target.value,
                      }))
                    }
                  />
                  <input
                    className={fieldControlClass}
                    placeholder="code"
                    aria-label="code du formulaire de contrat"
                    value={fromContractForm.code}
                    onChange={(e) =>
                      setFromContractForm((f) => ({ ...f, code: e.target.value }))
                    }
                  />
                  <input
                    className={fieldControlClass}
                    placeholder="name"
                    aria-label="nom du formulaire de contrat"
                    value={fromContractForm.name}
                    onChange={(e) =>
                      setFromContractForm((f) => ({ ...f, name: e.target.value }))
                    }
                  />
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={
                    createFormFromContract.isPending ||
                    fromContractForm.productId.trim().length < 8 ||
                    fromContractForm.contractCode.trim().length < 3 ||
                    fromContractForm.code.trim().length < 1 ||
                    fromContractForm.name.trim().length < 1
                  }
                  onClick={() => createFormFromContract.mutate()}
                >
                  Instancier depuis le contrat
                </Button>
              </div>

              <label className="block type-xs text-[var(--text-muted)]" htmlFor="acq-schema-json">
                schemaDefinition de la version brouillon (JSON)
              </label>
              <textarea
                id="acq-schema-json"
                className={`${fieldControlClass} min-h-[180px] font-mono type-xs`}
                value={schemaJson}
                onChange={(e) => setSchemaJson(e.target.value)}
                spellCheck={false}
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  disabled={createFormVersion.isPending || selectedFormId.trim().length < 8}
                  onClick={() => createFormVersion.mutate()}
                >
                  Créer une version brouillon
                </Button>
              </div>
              {draftVersionId ? (
                <div className="space-y-3" data-testid="acq-form-draft-preview">
                  <p className="type-sm text-[var(--text-muted)]">
                    ID de la version brouillon : <code>{draftVersionId}</code>
                  </p>
                  <p className="type-xs text-[var(--text-muted)]">
                    Prévisualisation schéma (brouillon) — PUBLISH reste une action séparée.
                  </p>
                  <pre className="max-h-48 overflow-auto rounded-[var(--radius-sm)] bg-[var(--surface-muted)] p-3 type-xs">
                    {schemaJson}
                  </pre>
                  {canFormsPublish ? (
                    <div className="space-y-3">
                      <h4 className="type-sm font-medium">Publier (canal + publicSlug)</h4>
                      <div className="grid gap-3 md:grid-cols-2">
                        <input
                          className={fieldControlClass}
                          placeholder="canal (PUBLIC_WEB)"
                          aria-label="canal de publication"
                          value={publishForm.channel}
                          onChange={(e) =>
                            setPublishForm((f) => ({ ...f, channel: e.target.value }))
                          }
                        />
                        <input
                          className={fieldControlClass}
                          placeholder="publicSlug (obligatoire pour une candidature publique)"
                          aria-label="publicSlug de publication"
                          value={publishForm.publicSlug}
                          onChange={(e) =>
                            setPublishForm((f) => ({
                              ...f,
                              publicSlug: e.target.value,
                            }))
                          }
                        />
                      </div>
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={publishFormVersion.isPending}
                        onClick={() => {
                          const slug =
                            publishForm.publicSlug.trim() ||
                            `form-${draftVersionId.slice(0, 8)}`;
                          if (
                            typeof window !== "undefined" &&
                            window.confirm(
                              `Publier ${draftVersionId} sur ${publishForm.channel.trim() || "PUBLIC_WEB"} / ${slug} ? La version devient immuable.`,
                            )
                          ) {
                            publishFormVersion.mutate(draftVersionId);
                          }
                        }}
                      >
                        Publier la version
                      </Button>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </EdgePermissionGate>
            {!canFormsManage ? (
              <p className="type-sm text-[var(--text-muted)]">
                forms:manage requis pour créer des schémas / versions.
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      {activeTab === "prospects" && canRead ? (
        <section className="space-y-4" data-testid="acq-prospects">
          <QueryShell
            loading={prospectsQ.isLoading}
            error={prospectsQ.isError ? prospectsQ.error : null}
            empty={!prospectsQ.isLoading && prospects.items.length === 0}
            emptyTitle="Aucun prospect"
            emptyDescription="Les prospects apparaissent après une capture ou une création manuelle."
          >
            <DenseTable
              headers={["E-mail", "Nom", "Entreprise", "Statut", "Créé"]}
              testId="acq-prospects-table"
            >
              {prospects.items.map((p) => (
                <tr key={p.id}>
                  <td className="px-3 py-2 font-medium">{p.emailNormalized}</td>
                  <td className="px-3 py-2">{p.displayName ?? "—"}</td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {p.companyName ?? "—"}
                  </td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(p.status)}>{p.status}</Badge>
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {formatWhen(p.createdAt)}
                  </td>
                </tr>
              ))}
            </DenseTable>
          </QueryShell>
          <EdgePermissionGate permission="platform:acquisition:manage">
            <div
              className="space-y-3 border-t border-[var(--border)] pt-4"
              data-testid="acq-prospect-transition"
            >
              <h3 className="type-sm font-medium">Transition du prospect</h3>
              <p className="type-xs text-[var(--text-muted)]">
                POST transition — statut issu uniquement de la réponse API après refetch.
              </p>
              <div className="grid gap-3 md:grid-cols-3">
                {prospects.items.length ? (
                  <Select
                    className={fieldControlClass}
                    aria-label="prospectId de la transition"
                    value={prospectTransition.id}
                    onChange={(e) =>
                      setProspectTransition((f) => ({ ...f, id: e.target.value }))
                    }
                  >
                    <option value="">Sélectionner un prospect</option>
                    {prospects.items.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.emailNormalized}
                        {p.displayName ? ` · ${p.displayName}` : ""} · {p.status}
                      </option>
                    ))}
                  </Select>
                ) : (
                  <input
                    className={fieldControlClass}
                    placeholder="prospectId"
                    aria-label="prospectId de la transition"
                    value={prospectTransition.id}
                    onChange={(e) =>
                      setProspectTransition((f) => ({ ...f, id: e.target.value }))
                    }
                  />
                )}
                <input
                  className={fieldControlClass}
                  placeholder="toStatus (ex. ENGAGED)"
                  aria-label="toStatus de la transition"
                  value={prospectTransition.toStatus}
                  onChange={(e) =>
                    setProspectTransition((f) => ({ ...f, toStatus: e.target.value }))
                  }
                />
                <Button
                  type="button"
                  disabled={
                    transitionProspect.isPending || prospectTransition.id.trim().length < 8
                  }
                  onClick={() => transitionProspect.mutate()}
                >
                  Transition
                </Button>
              </div>
            </div>
            <div className="space-y-3 border-t border-[var(--border)] pt-4">
              <h3 className="type-sm font-medium">Créer un prospect</h3>
              <div className="grid gap-3 md:grid-cols-3">
                <input
                  className={fieldControlClass}
                  placeholder="email"
                  aria-label="e-mail du prospect"
                  value={prospectForm.email}
                  onChange={(e) =>
                    setProspectForm((f) => ({ ...f, email: e.target.value }))
                  }
                />
                <input
                  className={fieldControlClass}
                  placeholder="displayName"
                  aria-label="nom affiché du prospect"
                  value={prospectForm.displayName}
                  onChange={(e) =>
                    setProspectForm((f) => ({ ...f, displayName: e.target.value }))
                  }
                />
                <input
                  className={fieldControlClass}
                  placeholder="companyName"
                  aria-label="nom de l’entreprise du prospect"
                  value={prospectForm.companyName}
                  onChange={(e) =>
                    setProspectForm((f) => ({ ...f, companyName: e.target.value }))
                  }
                />
              </div>
              <Button
                type="button"
                disabled={createProspect.isPending || prospectForm.email.trim().length < 3}
                onClick={() => createProspect.mutate()}
              >
                Créer un prospect
              </Button>
            </div>
          </EdgePermissionGate>
        </section>
      ) : null}

      {activeTab === "leads" && canRead ? (
        <section className="space-y-4" data-testid="acq-leads">
          <p className="type-sm text-[var(--text-muted)]">
            Leads capturés — promotion via API uniquement (statut PROMOTED après refetch).
          </p>
          <QueryShell
            loading={leadsQ.isLoading}
            error={leadsQ.isError ? leadsQ.error : null}
            empty={!leadsQ.isLoading && leads.items.length === 0}
            emptyTitle="Aucun prospect"
            emptyDescription="Aucun lead renvoyé par l’API."
          >
            <DenseTable
              headers={[
                "E-mail",
                "Statut",
                "Source",
                "Prospect",
                "Score",
                "Actions",
              ]}
              testId="acq-leads-table"
            >
              {leads.items.map((l) => (
                <tr key={l.id}>
                  <td className="px-3 py-2 font-medium">{l.emailNormalized}</td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(l.status)}>{l.status}</Badge>
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {l.sourceType}
                    {l.sourceRef ? ` · ${l.sourceRef}` : ""}
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {l.prospectId ?? "—"}
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {l.score ?? "—"}
                    {l.scoreBand ? ` (${l.scoreBand})` : ""}
                  </td>
                  <td className="px-3 py-2">
                    <EdgePermissionGate permission="platform:acquisition:manage">
                      {!["PROMOTED", "MERGED", "REJECTED", "EXPIRED"].includes(
                        String(l.status),
                      ) ? (
                        <Button
                          type="button"
                          size="sm"
                          disabled={promoteLead.isPending}
                          onClick={() => {
                            setRowBusyId(l.id);
                            promoteLead.mutate(l.id);
                          }}
                        >
                          Promouvoir
                        </Button>
                      ) : (
                        <span className="type-xs text-[var(--text-muted)]">—</span>
                      )}
                    </EdgePermissionGate>
                  </td>
                </tr>
              ))}
            </DenseTable>
          </QueryShell>
          <EdgePermissionGate permission="platform:acquisition:manage">
            <div className="space-y-3 border-t border-[var(--border)] pt-4">
              <h3 className="type-sm font-medium">Capturer un prospect (admin)</h3>
              <div className="grid gap-3 md:grid-cols-3">
                <input
                  className={fieldControlClass}
                  placeholder="email"
                  aria-label="e-mail du prospect"
                  value={leadCaptureForm.email}
                  onChange={(e) =>
                    setLeadCaptureForm((f) => ({ ...f, email: e.target.value }))
                  }
                />
                <input
                  className={fieldControlClass}
                  placeholder="sourceType (MANUAL)"
                  aria-label="sourceType du prospect"
                  value={leadCaptureForm.sourceType}
                  onChange={(e) =>
                    setLeadCaptureForm((f) => ({ ...f, sourceType: e.target.value }))
                  }
                />
                <input
                  className={fieldControlClass}
                  placeholder="sourceRef (facultatif)"
                  aria-label="sourceRef du prospect"
                  value={leadCaptureForm.sourceRef}
                  onChange={(e) =>
                    setLeadCaptureForm((f) => ({ ...f, sourceRef: e.target.value }))
                  }
                />
              </div>
              <Button
                type="button"
                disabled={
                  captureLead.isPending || leadCaptureForm.email.trim().length < 3
                }
                onClick={() => captureLead.mutate()}
              >
                Capturer un prospect
              </Button>
            </div>
          </EdgePermissionGate>
        </section>
      ) : null}

      {activeTab === "applications" && canRead ? (
        <section className="space-y-4" data-testid="acq-applications">
          <h2 className="type-md font-medium">Boîte des candidatures</h2>
          <QueryShell
            loading={applicationsQ.isLoading}
            error={applicationsQ.isError ? applicationsQ.error : null}
            empty={!applicationsQ.isLoading && applications.items.length === 0}
            emptyTitle="Aucune candidature"
            emptyDescription="Inbox vide — les dossiers apparaîtront après soumission."
          >
            <DenseTable
              headers={["Nombre", "Prospect", "Statut", "Soumise", "Actions"]}
              testId="acq-applications-table"
            >
              {applications.items.map((a) => (
                <tr key={a.id}>
                  <td className="px-3 py-2 font-medium">{a.applicationNumber}</td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{a.prospectId}</td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(a.status)}>{a.status}</Badge>
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {formatWhen(a.submittedAt)}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-1">
                      <EdgePermissionGate permission="platform:acquisition:manage">
                        {a.status === "DRAFT" ? (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              onClick={() => {
                                setDraftSaveError(null);
                                setDraftAppId(a.id);
                                setDraftAnswersJson(
                                  draftAnswersById[a.id] ??
                                    JSON.stringify(
                                      (a.metadata?.answers as Record<string, unknown>) ??
                                        {},
                                      null,
                                      2,
                                    ),
                                );
                              }}
                            >
                              Reprendre
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              disabled={submitApp.isPending}
                              onClick={() => submitApp.mutate(a.id)}
                            >
                              Soumettre
                            </Button>
                          </>
                        ) : null}
                      </EdgePermissionGate>
                      <EdgePermissionGate permission="platform:acquisition:review">
                        {a.status === "SUBMITTED" ? (
                          <Button
                            type="button"
                            size="sm"
                            disabled={transitionApp.isPending}
                            onClick={() =>
                              transitionApp.mutate({ id: a.id, toStatus: "IN_REVIEW" })
                            }
                          >
                            Démarrer la revue
                          </Button>
                        ) : null}
                        {["IN_REVIEW", "QUALIFICATION_PENDING"].includes(String(a.status)) ? (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              disabled={transitionApp.isPending}
                              onClick={() =>
                                transitionApp.mutate({ id: a.id, toStatus: "APPROVED" })
                              }
                            >
                              Approuver
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              disabled={transitionApp.isPending}
                              onClick={() =>
                                transitionApp.mutate({ id: a.id, toStatus: "REJECTED" })
                              }
                            >
                              Rejeter
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              disabled={requestInfo.isPending}
                              onClick={() => requestInfo.mutate(a.id)}
                            >
                              Demander des informations
                            </Button>
                          </>
                        ) : null}
                      </EdgePermissionGate>
                    </div>
                  </td>
                </tr>
              ))}
            </DenseTable>
          </QueryShell>

          {draftAppId ? (
            <EdgePermissionGate permission="platform:acquisition:manage">
              <div
                className="space-y-3 border border-[var(--border)] p-4"
                data-testid="acq-draft-resume"
              >
                <h3 className="type-sm font-medium">
                  Reprise du brouillon — réponses JSON ({draftAppId})
                </h3>
                <p className="type-xs text-[var(--text-muted)]">
                  Pas de getApplication dédié : réponses chargées depuis l&apos;état local /
                  metadata.list. expectedVersion = version courante de la ligne liste si
                  disponible.
                </p>
                <textarea
                  className={`${fieldControlClass} min-h-[10rem] font-mono type-xs`}
                  aria-label="réponses brouillon (JSON)"
                  value={draftAnswersJson}
                  onChange={(e) => setDraftAnswersJson(e.target.value)}
                />
                {draftSaveError ? (
                  <p className="type-xs text-[var(--danger)]" role="alert">
                    {draftSaveError}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    disabled={saveDraftAnswers.isPending || !draftAppId}
                    onClick={() => {
                      setDraftSaveError(null);
                      if (!draftAppId) return;
                      let parsed: Record<string, unknown>;
                      try {
                        parsed = JSON.parse(draftAnswersJson) as Record<string, unknown>;
                      } catch {
                        setDraftSaveError("JSON des réponses non valide");
                        return;
                      }
                      if (
                        !parsed ||
                        typeof parsed !== "object" ||
                        Array.isArray(parsed)
                      ) {
                        setDraftSaveError("Answers doit être un objet JSON");
                        return;
                      }
                      const app = applications.items.find((x) => x.id === draftAppId);
                      saveDraftAnswers.mutate({
                        id: draftAppId,
                        answers: parsed,
                        expectedVersion: app?.version,
                      });
                    }}
                  >
                    Enregistrer les réponses
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setDraftAppId(null);
                      setDraftAnswersJson("{}");
                      setDraftSaveError(null);
                    }}
                  >
                    Clôturer
                  </Button>
                </div>
              </div>
            </EdgePermissionGate>
          ) : null}
        </section>
      ) : null}

      {activeTab === "documents" && canRead ? (
        <section className="space-y-4" data-testid="acq-documents">
          <p className="type-sm text-[var(--text-muted)]">
            Références de stockage privées uniquement — pas d&apos;URL publique exposée.
          </p>
          <QueryShell
            loading={documentsQ.isLoading}
            error={documentsQ.isError ? documentsQ.error : null}
            empty={!documentsQ.isLoading && documents.items.length === 0}
            emptyTitle="Aucune référence de document"
            emptyDescription="Aucune référence document renvoyée par l’API — rien n’est inventé."
          >
            <DenseTable
              headers={["Type", "Candidature", "Stockage", "Fichier", "Statut", "Actions"]}
              testId="acq-documents-table"
            >
              {documents.items.map((d) => (
                <tr key={d.id}>
                  <td className="px-3 py-2 font-medium">{d.documentType}</td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{d.applicationId}</td>
                  <td className="px-3 py-2 font-mono type-xs break-all">
                    {d.storageRef}
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {d.fileName ?? "—"}
                  </td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(d.status)}>{d.status}</Badge>
                  </td>
                  <td className="px-3 py-2">
                    <EdgePermissionGate permission="platform:acquisition:review">
                      <div className="flex flex-wrap gap-1">
                        <Button
                          type="button"
                          size="sm"
                          disabled={reviewDoc.isPending}
                          onClick={() =>
                            reviewDoc.mutate({ id: d.id, decision: "ACCEPTED" })
                          }
                        >
                          Accepter
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          disabled={reviewDoc.isPending}
                          onClick={() =>
                            reviewDoc.mutate({ id: d.id, decision: "REJECTED" })
                          }
                        >
                          Rejeter
                        </Button>
                      </div>
                    </EdgePermissionGate>
                  </td>
                </tr>
              ))}
            </DenseTable>
          </QueryShell>
          <EdgePermissionGate permission="platform:acquisition:manage">
            <div className="space-y-3 border-t border-[var(--border)] pt-4">
              <h3 className="type-sm font-medium">Enregistrer une référence de document</h3>
              <p className="type-xs text-[var(--text-muted)]">
                Métadonnées fichier uniquement — jamais d&apos;upload binaire vers une URL
                publique. storageKey privé + privateLocator edge-private://.
              </p>
              <div className="grid gap-3 md:grid-cols-2">
                <ListOrUuidField
                  aria-label="applicationId du document"
                  value={docForm.applicationId}
                  onChange={(v) =>
                    setDocForm((f) => ({ ...f, applicationId: v }))
                  }
                  options={applicationPickOptions}
                  placeholder="Sélectionner une candidature"
                  fallbackPlaceholder="applicationId"
                />
                <input
                  className={fieldControlClass}
                  placeholder="documentType"
                  aria-label="documentType"
                  value={docForm.documentType}
                  onChange={(e) =>
                    setDocForm((f) => ({ ...f, documentType: e.target.value }))
                  }
                />
                <input
                  className={fieldControlClass}
                  type="file"
                  aria-label="métadonnées du fichier"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const storageKey = `private/acq/${Date.now()}-${file.name}`;
                    setDocForm((f) => ({
                      ...f,
                      fileName: file.name,
                      contentType: file.type || "application/octet-stream",
                      byteSize: String(file.size),
                      storageKey,
                      privateLocator: `edge-private://${storageKey}`,
                    }));
                  }}
                />
                <input
                  className={fieldControlClass}
                  placeholder="storageKey (privé)"
                  aria-label="storageKey"
                  value={docForm.storageKey}
                  onChange={(e) => {
                    const storageKey = e.target.value;
                    setDocForm((f) => ({
                      ...f,
                      storageKey,
                      privateLocator: storageKey
                        ? `edge-private://${storageKey}`
                        : "",
                    }));
                  }}
                />
                <input
                  className={fieldControlClass}
                  placeholder="fileName"
                  aria-label="fileName"
                  value={docForm.fileName}
                  onChange={(e) =>
                    setDocForm((f) => ({ ...f, fileName: e.target.value }))
                  }
                />
                <input
                  className={fieldControlClass}
                  placeholder="contentType"
                  aria-label="contentType"
                  value={docForm.contentType}
                  readOnly
                />
                <input
                  className={fieldControlClass}
                  placeholder="byteSize"
                  aria-label="byteSize"
                  value={docForm.byteSize}
                  readOnly
                />
                <input
                  className={fieldControlClass}
                  placeholder="privateLocator"
                  aria-label="privateLocator"
                  value={docForm.privateLocator}
                  readOnly
                />
              </div>
              <Button
                type="button"
                disabled={
                  registerDoc.isPending ||
                  docForm.applicationId.trim().length < 8 ||
                  docForm.documentType.trim().length < 1 ||
                  docForm.storageKey.trim().length < 1
                }
                onClick={() => registerDoc.mutate()}
              >
                Enregistrer une référence de document
              </Button>
            </div>
          </EdgePermissionGate>
          {!canManage ? (
            <p className="type-sm text-[var(--text-muted)]">
              manage requis pour enregistrer une référence document.
            </p>
          ) : null}
        </section>
      ) : null}

      {activeTab === "quotes" && canRead ? (
        <section className="space-y-4" data-testid="acq-quotes">
          <QueryShell
            loading={quotationsQ.isLoading}
            error={quotationsQ.isError ? quotationsQ.error : null}
            empty={!quotationsQ.isLoading && quotations.items.length === 0}
            emptyTitle="Aucune demande de devis"
            emptyDescription="Aucune demande de devis renvoyée par l’API."
          >
            <DenseTable
              headers={["ID", "Prospect", "Candidature", "Statut", "Notes", "Créé"]}
              testId="acq-quotes-table"
            >
              {quotations.items.map((q) => (
                <tr key={q.id}>
                  <td className="px-3 py-2 font-mono type-xs">{q.id}</td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{q.prospectId}</td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {q.applicationId ?? "—"}
                  </td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(q.status)}>{q.status}</Badge>
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {q.notes ?? "—"}
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {formatWhen(q.createdAt)}
                  </td>
                </tr>
              ))}
            </DenseTable>
          </QueryShell>
          <EdgePermissionGate permission="platform:acquisition:quotes:manage">
            <div className="space-y-3 border-t border-[var(--border)] pt-4">
              <h3 className="type-sm font-medium">Créer une demande de devis</h3>
              <div className="grid gap-3 md:grid-cols-2">
                <input
                  className={fieldControlClass}
                  placeholder="prospectId"
                  aria-label="prospectId du devis"
                  value={quoteForm.prospectId}
                  onChange={(e) =>
                    setQuoteForm((f) => ({ ...f, prospectId: e.target.value }))
                  }
                />
                <input
                  className={fieldControlClass}
                  placeholder="notes"
                  aria-label="notes du devis"
                  value={quoteForm.notes}
                  onChange={(e) =>
                    setQuoteForm((f) => ({ ...f, notes: e.target.value }))
                  }
                />
              </div>
              <Button
                type="button"
                disabled={
                  createQuote.isPending || quoteForm.prospectId.trim().length < 8
                }
                onClick={() => createQuote.mutate()}
              >
                Créer une demande de devis
              </Button>
            </div>
          </EdgePermissionGate>
          {!canQuotes ? (
            <p className="type-sm text-[var(--text-muted)]">
              quotes:manage requis pour créer une demande de devis.
            </p>
          ) : null}
        </section>
      ) : null}

      {activeTab === "checkout" && canRead ? (
        <section className="space-y-4" data-testid="acq-checkout">
          <p className="type-sm text-[var(--text-muted)]">
            Sessions checkout et handoffs — aucun champ carte. Paiement via références P6.
          </p>
          <QueryShell
            loading={checkoutsQ.isLoading}
            error={checkoutsQ.isError ? checkoutsQ.error : null}
            empty={!checkoutsQ.isLoading && checkouts.items.length === 0}
            emptyTitle="Aucune session de paiement"
            emptyDescription="Aucune session checkout renvoyée par l’API."
          >
            <DenseTable
              headers={["ID", "Prospect", "Candidature", "Statut", "Réf. de facturation", "Sélectionner"]}
              testId="acq-checkouts-table"
            >
              {checkouts.items.map((c) => (
                <tr key={c.id}>
                  <td className="px-3 py-2 font-mono type-xs">{c.id}</td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{c.prospectId}</td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {c.applicationId ?? "—"}
                  </td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(c.status)}>{c.status}</Badge>
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {c.billingSessionRef ?? "—"}
                  </td>
                  <td className="px-3 py-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={selectedCheckoutId === c.id ? "default" : "secondary"}
                      onClick={() => {
                        setSelectedCheckoutId(c.id);
                        setPaymentActionResult(null);
                        setPaymentForm((f) => ({
                          ...f,
                          paymentIntentRef: c.billingSessionRef ?? f.paymentIntentRef,
                        }));
                      }}
                    >
                      {selectedCheckoutId === c.id ? "Sélectionné" : "Sélectionner"}
                    </Button>
                  </td>
                </tr>
              ))}
            </DenseTable>
          </QueryShell>

          <EdgePermissionGate permission="platform:acquisition:checkout:operate">
            <div
              className="space-y-3 border border-[var(--border)] p-4"
              data-testid="acq-checkout-payment"
            >
              <h3 className="type-sm font-medium">Paiement (réf. P6 uniquement)</h3>
              <p className="type-xs text-[var(--text-muted)]">
                Aucun champ carte / CVV. Initiate via P6 ou fallback attach payment
                reference.
              </p>
              {!selectedCheckoutId ? (
                <p className="type-sm text-[var(--text-muted)]">
                  Sélectionnez une session checkout ci-dessus.
                </p>
              ) : (
                <>
                  <dl className="grid gap-2 type-sm md:grid-cols-2">
                    <div>
                      <dt className="text-[var(--text-muted)]">Session</dt>
                      <dd className="font-mono type-xs break-all">{selectedCheckoutId}</dd>
                    </div>
                    <div>
                      <dt className="text-[var(--text-muted)]">Statut</dt>
                      <dd>{selectedCheckout?.status ?? "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-[var(--text-muted)]">paymentIntentRef / facturation</dt>
                      <dd className="font-mono type-xs break-all">
                        {(selectedCheckout?.billingSessionRef ??
                          paymentForm.paymentIntentRef) ||
                          "— (aucune ref encore)"}
                      </dd>
                    </div>
                  </dl>
                  <div className="grid gap-3 md:grid-cols-3">
                    <input
                      className={fieldControlClass}
                      placeholder="billingAccountId"
                      aria-label="billingAccountId"
                      value={paymentForm.billingAccountId}
                      onChange={(e) =>
                        setPaymentForm((f) => ({
                          ...f,
                          billingAccountId: e.target.value,
                        }))
                      }
                    />
                    <input
                      className={fieldControlClass}
                      placeholder="amount"
                      aria-label="montant du paiement"
                      value={paymentForm.amount}
                      onChange={(e) =>
                        setPaymentForm((f) => ({ ...f, amount: e.target.value }))
                      }
                    />
                    <input
                      className={fieldControlClass}
                      placeholder="currency"
                      aria-label="devise du paiement"
                      value={paymentForm.currency}
                      onChange={(e) =>
                        setPaymentForm((f) => ({ ...f, currency: e.target.value }))
                      }
                    />
                    <input
                      className={fieldControlClass}
                      placeholder="paymentIntentRef (rattachement de secours)"
                      aria-label="paymentIntentRef de secours"
                      value={paymentForm.paymentIntentRef}
                      onChange={(e) =>
                        setPaymentForm((f) => ({
                          ...f,
                          paymentIntentRef: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      disabled={
                        initiatePayment.isPending ||
                        paymentForm.billingAccountId.trim().length < 8 ||
                        !paymentForm.amount.trim() ||
                        !paymentForm.currency.trim()
                      }
                      onClick={() => initiatePayment.mutate(selectedCheckoutId)}
                    >
                      Lancer le paiement
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={recordPayment.isPending}
                      onClick={() =>
                        recordPayment.mutate({
                          checkoutSessionId: selectedCheckoutId,
                          p6Status: "FAILED",
                        })
                      }
                    >
                      Consigner l’échec
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={recordPayment.isPending}
                      onClick={() =>
                        recordPayment.mutate({
                          checkoutSessionId: selectedCheckoutId,
                          p6Status: "CAPTURED",
                        })
                      }
                    >
                      Consigner la capture
                    </Button>
                  </div>
                  {paymentActionResult ? (
                    <p className="type-sm text-[var(--text-secondary)]" role="status">
                      {paymentActionResult}
                    </p>
                  ) : null}
                </>
              )}
            </div>
          </EdgePermissionGate>

          <h3 className="type-sm font-medium">Passations d’abonnement</h3>
          <QueryShell
            loading={handoffsQ.isLoading}
            error={handoffsQ.isError ? handoffsQ.error : null}
            empty={!handoffsQ.isLoading && handoffs.items.length === 0}
            emptyTitle="Aucune passation"
            emptyDescription="Aucun handoff renvoyé — jamais marqué « provisionné » sans API."
          >
            <DenseTable
              headers={["ID", "Prospect", "Paiement", "Statut", "Abonnement", "Mis à jour"]}
              testId="acq-handoffs-table"
            >
              {handoffs.items.map((h) => (
                <tr key={h.id}>
                  <td className="px-3 py-2 font-mono type-xs">{h.id}</td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{h.prospectId}</td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {h.checkoutSessionId ?? "—"}
                  </td>
                  <td className="px-3 py-2">
                    <Badge tone={statusTone(h.status)}>{h.status}</Badge>
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {h.subscriptionRef ?? "—"}
                  </td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">
                    {formatWhen(h.updatedAt)}
                  </td>
                </tr>
              ))}
            </DenseTable>
          </QueryShell>

          <EdgePermissionGate permission="platform:acquisition:checkout:operate">
            <div className="space-y-3 border-t border-[var(--border)] pt-4">
              <h3 className="type-sm font-medium">Créer une session de paiement</h3>
              <div className="grid gap-3 md:grid-cols-2">
                <input
                  className={fieldControlClass}
                  placeholder="prospectId"
                  aria-label="prospectId du paiement"
                  value={checkoutForm.prospectId}
                  onChange={(e) =>
                    setCheckoutForm((f) => ({ ...f, prospectId: e.target.value }))
                  }
                />
                <ListOrUuidField
                  aria-label="applicationId du paiement"
                  value={checkoutForm.applicationId}
                  onChange={(v) =>
                    setCheckoutForm((f) => ({
                      ...f,
                      applicationId: v,
                    }))
                  }
                  options={applicationPickOptions}
                  placeholder="Sélectionner une candidature (facultatif)"
                  fallbackPlaceholder="applicationId (facultatif)"
                />
                <input
                  className={fieldControlClass}
                  placeholder="idempotencyKey (automatique si vide)"
                  aria-label="idempotencyKey du paiement"
                  value={checkoutForm.idempotencyKey}
                  onChange={(e) =>
                    setCheckoutForm((f) => ({
                      ...f,
                      idempotencyKey: e.target.value,
                    }))
                  }
                />
              </div>
              <Button
                type="button"
                disabled={
                  createCheckout.isPending || checkoutForm.prospectId.trim().length < 8
                }
                onClick={() => createCheckout.mutate()}
              >
                Créer une session de paiement
              </Button>
            </div>
          </EdgePermissionGate>
          {!canCheckout ? (
            <p className="type-sm text-[var(--text-muted)]">
              checkout:operate requis pour créer une session.
            </p>
          ) : null}
        </section>
      ) : null}

      {activeTab === "journeys" && canRead ? (
        <section className="space-y-4" data-testid="acq-journeys">
          <div className="flex flex-wrap items-end gap-2">
            <div className="grow max-w-md">
              <label className="type-xs text-[var(--text-muted)]" htmlFor="acq-journey-app">
                ID de la candidature
              </label>
              <ListOrUuidField
                id="acq-journey-app"
                value={journeyAppId}
                onChange={setJourneyAppId}
                options={applicationPickOptions}
                placeholder="Sélectionner une candidature"
                fallbackPlaceholder="UUID de la candidature"
              />
            </div>
            <Button
              type="button"
              onClick={() => setJourneyLookupId(journeyAppId.trim())}
              disabled={journeyAppId.trim().length < 8}
            >
              Charger le parcours
            </Button>
          </div>
          {journeyLookupId ? (
            <QueryShell
              loading={journeyQ.isLoading}
              error={journeyQ.isError ? journeyQ.error : null}
              empty={!journeyQ.isLoading && !journey}
              emptyTitle="Aucun parcours pour cette candidature"
              emptyDescription="Aucune instance de parcours liée — l’API ne fabrique pas de journey."
            >
              {journey ? (
                <div className="space-y-3 type-sm">
                  <div className="flex flex-wrap gap-2">
                    <Badge tone={statusTone(journey.status)}>{journey.status}</Badge>
                    <Badge>Étape : {journey.currentStepKey ?? "—"}</Badge>
                    <Badge>ID : {journey.id}</Badge>
                  </div>
                  <EdgePermissionGate permission="platform:acquisition:governance:manage">
                    <Button
                      type="button"
                      size="sm"
                      disabled={advanceJourney.isPending}
                      onClick={() =>
                        advanceJourney.mutate({ id: journey.id, complete: true })
                      }
                    >
                      Marquer comme terminé
                    </Button>
                  </EdgePermissionGate>
                  {!canGovernance ? (
                    <p className="text-[var(--text-muted)]">
                      governance:manage requis pour avancer le parcours.
                    </p>
                  ) : null}
                </div>
              ) : null}
            </QueryShell>
          ) : (
            <EdgeEmptyState
              title="Rechercher un parcours"
              description="Saisissez une référence de candidature pour la rechercher."
            />
          )}
        </section>
      ) : null}

      {activeTab === "analytics" ? (
        <section className="space-y-4" data-testid="acq-analytics">
          {!canAnalytics ? (
            <EdgeForbiddenState
              title="Analytique"
              description="platform:acquisition:analytics:read requis."
            />
          ) : (
            <>
              <h2 className="type-md font-medium">Entonnoir de conversion</h2>
              {funnelQ.isLoading ? <EdgeLoadingState /> : null}
              {funnelQ.isError ? (
                <EdgeErrorState
                  title="Entonnoir indisponible"
                  description={errMsg(funnelQ.error)}
                />
              ) : null}
              {funnel ? (
                <div className="space-y-3 type-sm">
                  {funnel.note ? (
                    <p className="text-[var(--text-muted)]">{funnel.note}</p>
                  ) : null}
                  <Badge>Total des événements : {funnel.totalEvents}</Badge>
                  {Object.keys(funnel.countsByEventName ?? {}).length === 0 ? (
                    <EdgeEmptyState
                      title="Aucun événement analytique"
                      description="Agrégats honnêtes uniquement — zéro n’est pas une conversion inventée."
                    />
                  ) : (
                    <DenseTable headers={["Événement", "Nombre"]} testId="acq-funnel-table">
                      {Object.entries(funnel.countsByEventName)
                        .sort((a, b) => b[1] - a[1])
                        .map(([name, count]) => (
                          <tr key={name}>
                            <td className="px-3 py-2 font-medium">{name}</td>
                            <td className="px-3 py-2">{count}</td>
                          </tr>
                        ))}
                    </DenseTable>
                  )}
                </div>
              ) : null}
            </>
          )}
        </section>
      ) : null}
    </EdgeStudioShell>
  );
}
