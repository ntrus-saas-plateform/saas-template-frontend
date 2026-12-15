"use client";

import {
  BillingProfileHistory,
  FxRatesPanel,
  RevenuePoliciesPanel,
  SettlementsPanel,
} from "@/components/edge/billing/billing-governance-panels";
import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ListOrUuidField } from "@/components/edge/list-or-uuid-field";
import { fieldControlClass } from "@/components/ui/field-control";
import { Field, Input, Select } from "@/components/ui/form";
import { LiveCompleteAdapterStatusBadge } from "@/components/edge/live-complete/adapter-status-badge";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeForbiddenState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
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
  | "accounts"
  | "invoices"
  | "payments"
  | "collections"
  | "reconciliation"
  | "reports"
  | "configuration";

const TABS: { id: Tab; label: string; permission: string }[] = [
  {
    id: "overview",
    label: "Vue d’ensemble",
    permission: "platform:billing:reports:read",
  },
  {
    id: "accounts",
    label: "Comptes",
    permission: "platform:billing:accounts:read",
  },
  {
    id: "invoices",
    label: "Factures",
    permission: "platform:billing:invoices:read",
  },
  {
    id: "payments",
    label: "Paiements",
    permission: "platform:billing:payments:read",
  },
  {
    id: "collections",
    label: "Recouvrement",
    permission: "platform:billing:collections:manage",
  },
  {
    id: "reconciliation",
    label: "Rapprochement",
    permission: "platform:billing:reconciliation:execute",
  },
  {
    id: "reports",
    label: "Rapports",
    permission: "platform:billing:reports:read",
  },
  {
    id: "configuration",
    label: "Configuration",
    permission: "platform:billing:policies:manage",
  },
];

const BILLING_SECTION_IDS = TABS.map((t) => t.id) as Tab[];

const BILLING_STUDIO_GROUPS: {
  title: string;
  itemIds: Tab[];
}[] = [
  { title: "Vue d’ensemble", itemIds: ["overview", "reports"] },
  { title: "Comptes", itemIds: ["accounts"] },
  { title: "Factures et paiements", itemIds: ["invoices", "payments"] },
  {
    title: "Recouvrement et litiges",
    itemIds: ["collections", "reconciliation"],
  },
  { title: "Échéanciers et taxes", itemIds: ["configuration"] },
];

function unwrap<T>(payload: unknown): T | undefined {
  if (payload == null) return undefined;
  if (typeof payload === "object" && payload !== null && "data" in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

function asRows(payload: unknown): Record<string, unknown>[] {
  const inner = unwrap<unknown>(payload);
  if (Array.isArray(inner)) {
    return inner as Record<string, unknown>[];
  }
  const items = (inner as { items?: unknown[] } | undefined)?.items;
  return (items as Record<string, unknown>[] | undefined) ?? [];
}

export default function EdgeBillingPage() {
  return (
    <Suspense fallback={<EdgeLoadingState label="Chargement de l’espace facturation…" />}>
      <EdgeBillingStudio />
    </Suspense>
  );
}

function EdgeBillingStudio() {
  const { permissions, isLoading: platformLoading, activeVerticalId } =
    useEdgePlatform();
  const queryClient = useQueryClient();
  const [tab, setTab] = useStudioSectionParam<Tab>(
    "overview",
    BILLING_SECTION_IDS,
  );
  const [accountForm, setAccountForm] = useState({
    commercialAccountId: "",
    currency: "USD",
    paymentTermsDays: "30",
  });
  const [lookupAccountId, setLookupAccountId] = useState("");
  const [draftInvoiceForm, setDraftInvoiceForm] = useState({
    subscriptionId: "",
    periodId: "",
  });
  const [invoiceOps, setInvoiceOps] = useState({
    invoiceId: "",
    voidReason: "",
  });
  const [previewForm, setPreviewForm] = useState({
    currency: "USD",
    description: "Ligne",
    quantity: "1",
    unitPrice: "100",
  });
  const [previewResult, setPreviewResult] = useState<Record<
    string,
    unknown
  > | null>(null);
  const [paymentForm, setPaymentForm] = useState({
    billingAccountId: "",
    invoiceId: "",
    amount: "",
    currency: "USD",
  });
  const [confirmIntentId, setConfirmIntentId] = useState("");
  const [cadenceForm, setCadenceForm] = useState({
    subscriptionId: "",
    billingFrequency: "MONTHLY",
    setupFeeAmount: "",
  });
  const [scheduleForm, setScheduleForm] = useState({
    subscriptionId: "",
    billingAccountId: "",
    frequency: "MONTHLY",
  });
  const [scheduleLookupSubId, setScheduleLookupSubId] = useState("");
  const [partyForm, setPartyForm] = useState({
    partyRole: "BILL_TO",
    legalName: "",
    email: "",
  });
  const [disputeForm, setDisputeForm] = useState({
    billingAccountId: "",
    amount: "",
    currency: "USD",
    provider: "sandbox",
    invoiceId: "",
  });
  const [collectionInspectId, setCollectionInspectId] = useState("");
  const [refundForm, setRefundForm] = useState({
    paymentIntentId: "",
    amount: "",
    currency: "USD",
    reason: "",
  });
  const [geoFilter, setGeoFilter] = useState({ country: "CI", currency: "XOF" });
  const [pmForm, setPmForm] = useState({
    billingAccountId: "",
    provider: "sandbox",
    providerMethodRef: "",
    methodType: "MOBILE_MONEY",
    brand: "MTN",
    country: "CI",
    currency: "XOF",
  });
  const [recentInvoices, setRecentInvoices] = useState<
    Record<string, unknown>[]
  >([]);
  const [recentIntents, setRecentIntents] = useState<
    Record<string, unknown>[]
  >([]);
  const [createAccountOpen, setCreateAccountOpen] = useState(false);
  const [partyOpen, setPartyOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [draftOpen, setDraftOpen] = useState(false);
  const [pmOpen, setPmOpen] = useState(false);
  const [paymentIntentOpen, setPaymentIntentOpen] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);
  const [collectionOpen, setCollectionOpen] = useState(false);
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [cadenceOpen, setCadenceOpen] = useState(false);

  const canReadAny = useMemo(
    () =>
      TABS.some((t) => hasEdgePermission(permissions, t.permission)) ||
      hasEdgePermission(permissions, "platform:billing:accounts:read"),
    [permissions],
  );

  const overviewQuery = useQuery({
    queryKey: ["edge", "billing", "overview", activeVerticalId],
    queryFn: () =>
      edgeApi.getBillingOverview({ verticalId: activeVerticalId ?? undefined }),
    enabled:
      (tab === "overview" || tab === "reports") && canReadAny,
  });

  const analyticsQuery = useQuery({
    queryKey: ["edge", "billing", "analytics", activeVerticalId],
    queryFn: () =>
      edgeApi.getBillingAnalytics({ verticalId: activeVerticalId ?? undefined }),
    enabled:
      (tab === "overview" || tab === "reports") && canReadAny,
  });

  const cashTruthQuery = useQuery({
    queryKey: ["edge", "billing", "cash-truth", activeVerticalId],
    queryFn: async () => {
      const res = await edgeApi.getBillingCashTruth({
        currency: "USD",
        verticalId: activeVerticalId ?? undefined,
      });
      return (
        unwrap<Record<string, unknown>>(res) ??
        (res as { data?: Record<string, unknown> })?.data ??
        (res as Record<string, unknown>)
      );
    },
    enabled:
      (tab === "overview" || tab === "reports") && canReadAny,
  });

  const accountsQuery = useQuery({
    queryKey: ["edge", "billing", "accounts", activeVerticalId],
    queryFn: () =>
      edgeApi.listBillingAccounts({
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled:
      (tab === "accounts" ||
        tab === "payments" ||
        tab === "invoices" ||
        tab === "collections" ||
        tab === "configuration" ||
        tab === "reconciliation") &&
      canReadAny,
  });

  const commercialAccountsQuery = useQuery({
    queryKey: ["edge", "sales", "accounts", "billing-picker", activeVerticalId],
    queryFn: () =>
      edgeApi.listSalesAccounts({
        limit: 100,
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled: tab === "accounts" && canReadAny,
  });

  const invoicesQuery = useQuery({
    queryKey: ["edge", "billing", "invoices", activeVerticalId],
    queryFn: () =>
      edgeApi.listBillingInvoices({
        limit: 50,
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled:
      (tab === "invoices" ||
        tab === "collections" ||
        tab === "payments" ||
        tab === "reconciliation") &&
      canReadAny,
  });

  const creditNotesQuery = useQuery({
    queryKey: ["edge", "billing", "credit-notes", activeVerticalId],
    queryFn: () =>
      edgeApi.listBillingCreditNotes({
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled: tab === "invoices" && canReadAny,
  });

  const paymentsQuery = useQuery({
    queryKey: ["edge", "billing", "payments", activeVerticalId],
    queryFn: () =>
      edgeApi.listBillingPayments({
        limit: 50,
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled: tab === "payments" && canReadAny,
  });

  const geoMethodsQuery = useQuery({
    queryKey: ["edge", "billing", "geo-payment-methods", geoFilter, activeVerticalId],
    queryFn: async () => {
      const res = await edgeApi.listGeoPaymentMethods(geoFilter);
      return unwrap<Record<string, unknown>>(res) ?? res;
    },
    enabled: tab === "payments" && canReadAny,
  });

  const collectionsQuery = useQuery({
    queryKey: ["edge", "billing", "collections", activeVerticalId],
    queryFn: () =>
      edgeApi.listCollectionCases({
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled: tab === "collections" && canReadAny,
  });

  const reconRunsQuery = useQuery({
    queryKey: ["edge", "billing", "recon-runs", activeVerticalId],
    queryFn: () => edgeApi.listBillingReconciliationRuns(),
    enabled: tab === "reconciliation" && canReadAny,
  });

  const reconExceptionsQuery = useQuery({
    queryKey: ["edge", "billing", "recon-exceptions", activeVerticalId],
    queryFn: () => edgeApi.listReconciliationExceptions({ status: "OPEN" }),
    enabled: tab === "reconciliation" && canReadAny,
  });

  const policiesQuery = useQuery({
    queryKey: ["edge", "billing", "policies", activeVerticalId],
    queryFn: () => edgeApi.listBillingPolicies(),
    enabled: tab === "configuration" && canReadAny,
  });

  const taxJurisdictionsQuery = useQuery({
    queryKey: ["edge", "billing", "tax-jurisdictions", activeVerticalId],
    queryFn: () => edgeApi.listTaxJurisdictions(),
    enabled: tab === "configuration" && canReadAny,
  });


  const accountDetailQuery = useQuery({
    queryKey: ["edge", "billing", "account", lookupAccountId],
    queryFn: () => edgeApi.getBillingAccount(lookupAccountId),
    enabled: Boolean(lookupAccountId) && tab === "accounts" && canReadAny,
  });

  const accountJournalQuery = useQuery({
    queryKey: ["edge", "billing", "journal", lookupAccountId],
    queryFn: () => edgeApi.listBillingAccountJournal(lookupAccountId, 40),
    enabled:
      Boolean(lookupAccountId) && tab === "accounts" && canReadAny,
  });

  const accountPartiesQuery = useQuery({
    queryKey: ["edge", "billing", "parties", lookupAccountId],
    queryFn: () => edgeApi.listBillingAccountParties(lookupAccountId),
    enabled:
      Boolean(lookupAccountId) && tab === "accounts" && canReadAny,
  });

  const billingSchedulesQuery = useQuery({
    queryKey: ["edge", "billing", "schedules", scheduleLookupSubId],
    queryFn: () => edgeApi.listBillingSchedules(scheduleLookupSubId.trim()),
    enabled:
      tab === "configuration" &&
      Boolean(scheduleLookupSubId.trim()) &&
      canReadAny,
  });

  const disputesQuery = useQuery({
    queryKey: ["edge", "billing", "disputes", activeVerticalId],
    queryFn: () =>
      edgeApi.listBillingDisputes({
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled: tab === "reconciliation" && canReadAny,
  });

  const collectionDetailQuery = useQuery({
    queryKey: ["edge", "billing", "collection", collectionInspectId],
    queryFn: () => edgeApi.getBillingCollectionCase(collectionInspectId),
    enabled:
      tab === "collections" &&
      Boolean(collectionInspectId.trim()) &&
      canReadAny,
  });

  const subscriptionsQuery = useQuery({
    queryKey: ["edge", "subscriptions", "billing-picker", activeVerticalId],
    queryFn: () =>
      edgeApi.listSubscriptions({
        limit: 100,
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled: (tab === "invoices" || tab === "configuration") && canReadAny,
  });

  const billingAccountPickOptions = useMemo(
    () =>
      asRows(accountsQuery.data).map((a) => ({
        id: String(a.id),
        label: `${String(a.accountNumber ?? a.id)} · ${String(a.currency ?? "")}`,
      })),
    [accountsQuery.data],
  );

  const commercialAccountPickOptions = useMemo(
    () =>
      asRows(commercialAccountsQuery.data).map((ca) => ({
        id: String(ca.id),
        label: String(ca.name ?? ca.legalName ?? ca.accountNumber ?? ca.id),
      })),
    [commercialAccountsQuery.data],
  );

  const invoicePickOptions = useMemo(() => {
    const map = new Map<string, { id: string; label: string }>();
    for (const inv of [...asRows(invoicesQuery.data), ...recentInvoices]) {
      const id = String(inv.id);
      if (!map.has(id)) {
        map.set(id, {
          id,
          label: `${String(inv.invoiceNumber ?? id.slice(0, 8))} · ${String(inv.status ?? "")}`,
        });
      }
    }
    return [...map.values()];
  }, [invoicesQuery.data, recentInvoices]);

  const subscriptionPickOptions = useMemo(
    () =>
      asRows(subscriptionsQuery.data).map((s) => ({
        id: String(s.id),
        label: `${String(s.subscriptionNumber ?? s.id).slice(0, 16)} · ${String(s.status ?? "")}`,
      })),
    [subscriptionsQuery.data],
  );

  const collectionCasePickOptions = useMemo(
    () =>
      asRows(collectionsQuery.data).map((c) => ({
        id: String(c.id),
        label: `Dossier ${String(c.id).slice(0, 8)} · ${String(c.status ?? "")}`,
      })),
    [collectionsQuery.data],
  );

  const paymentIntentPickOptions = useMemo(() => {
    const map = new Map<string, { id: string; label: string }>();
    for (const pi of [...asRows(paymentsQuery.data), ...recentIntents]) {
      if (!pi.id) continue;
      const id = String(pi.id);
      map.set(id, {
        id,
        label: `${id.slice(0, 8)}… · ${String(pi.status)} · ${String(pi.amount)} ${String(pi.currency)}`,
      });
    }
    return [...map.values()];
  }, [paymentsQuery.data, recentIntents]);

  const [collectionForm, setCollectionForm] = useState({
    billingAccountId: "",
    invoiceId: "",
  });
  const [reconProvider, setReconProvider] = useState("http_webhook");

  const createAccount = useMutation({
    mutationFn: () =>
      edgeApi.createBillingAccount({
        commercialAccountId: accountForm.commercialAccountId,
        currency: accountForm.currency || undefined,
        paymentTermsDays: accountForm.paymentTermsDays
          ? Number(accountForm.paymentTermsDays)
          : undefined,
      }),
    onSuccess: () => {
      setCreateAccountOpen(false);
      setAccountForm({
        commercialAccountId: "",
        currency: "USD",
        paymentTermsDays: "30",
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "billing", "accounts"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "billing", "overview"],
      });
    },
  });

  const draftInvoice = useMutation({
    mutationFn: () =>
      edgeApi.createDraftInvoiceFromSubscription({
        subscriptionId: draftInvoiceForm.subscriptionId,
        periodId: draftInvoiceForm.periodId || null,
      }),
    onSuccess: (res) => {
      const inv = unwrap<Record<string, unknown>>(res);
      if (inv) {
        const withSub = {
          ...inv,
          subscriptionId:
            inv.subscriptionId ?? draftInvoiceForm.subscriptionId ?? null,
        };
        setRecentInvoices((prev) => [withSub, ...prev].slice(0, 20));
      }
      setDraftOpen(false);
      setDraftInvoiceForm({ subscriptionId: "", periodId: "" });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "billing", "overview"],
      });
    },
  });

  const approveInvoice = useMutation({
    mutationFn: () => edgeApi.approveBillingInvoice(invoiceOps.invoiceId),
    onSuccess: (res) => {
      const inv = unwrap<Record<string, unknown>>(res);
      if (inv?.id) {
        setRecentInvoices((prev) =>
          prev.map((r) =>
            String(r.id) === String(inv.id) ? { ...r, ...inv } : r,
          ),
        );
      }
    },
  });

  const issueInvoice = useMutation({
    mutationFn: () => edgeApi.issueBillingInvoice(invoiceOps.invoiceId),
    onSuccess: (res) => {
      const inv = unwrap<Record<string, unknown>>(res);
      if (inv?.id) {
        setRecentInvoices((prev) =>
          prev.map((r) =>
            String(r.id) === String(inv.id) ? { ...r, ...inv } : r,
          ),
        );
      }
      void queryClient.invalidateQueries({
        queryKey: ["edge", "billing", "overview"],
      });
    },
  });

  const voidInvoice = useMutation({
    mutationFn: () =>
      edgeApi.voidBillingInvoice(invoiceOps.invoiceId, {
        reason: invoiceOps.voidReason,
      }),
    onSuccess: (res) => {
      const inv = unwrap<Record<string, unknown>>(res);
      if (inv?.id) {
        setRecentInvoices((prev) =>
          prev.map((r) =>
            String(r.id) === String(inv.id) ? { ...r, ...inv } : r,
          ),
        );
      }
      setInvoiceOps((s) => ({ ...s, voidReason: "" }));
    },
  });

  const previewInvoice = useMutation({
    mutationFn: () =>
      edgeApi.previewBillingInvoice({
        currency: previewForm.currency,
        lines: [
          {
            description: previewForm.description,
            quantity: previewForm.quantity,
            unitPrice: previewForm.unitPrice,
          },
        ],
      }),
    onSuccess: (res) => {
      setPreviewResult(
        unwrap<Record<string, unknown>>(res) ??
          (res as Record<string, unknown>),
      );
    },
  });

  const markOverdue = useMutation({
    mutationFn: () => edgeApi.markOverdueBillingInvoices(),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["edge", "billing", "invoices"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "billing", "overview"],
      });
    },
  });

  const createPaymentIntent = useMutation({
    mutationFn: () =>
      edgeApi.createBillingPaymentIntent({
        billingAccountId: paymentForm.billingAccountId,
        invoiceId: paymentForm.invoiceId || null,
        amount: paymentForm.amount,
        currency: paymentForm.currency,
      }),
    onSuccess: (res) => {
      const intent = unwrap<Record<string, unknown>>(res);
      if (intent) {
        setRecentIntents((prev) => [intent, ...prev].slice(0, 20));
      }
      setPaymentIntentOpen(false);
      setPaymentForm((s) => ({ ...s, amount: "", invoiceId: "" }));
    },
  });

  const confirmPayment = useMutation({
    mutationFn: () =>
      edgeApi.confirmBillingPaymentIntent(confirmIntentId),
    onSuccess: (res) => {
      const intent = unwrap<Record<string, unknown>>(res);
      if (intent?.id) {
        setRecentIntents((prev) =>
          prev.map((r) =>
            String(r.id) === String(intent.id) ? { ...r, ...intent } : r,
          ),
        );
      }
      setConfirmIntentId("");
      void queryClient.invalidateQueries({
        queryKey: ["edge", "billing", "overview"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "billing", "analytics"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "billing", "payments"],
      });
    },
  });

  const openCollection = useMutation({
    mutationFn: () => edgeApi.openCollectionCase(collectionForm),
    onSuccess: () => {
      setCollectionOpen(false);
      setCollectionForm({ billingAccountId: "", invoiceId: "" });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "billing", "collections"],
      });
    },
  });

  const runRecon = useMutation({
    mutationFn: () =>
      edgeApi.runBillingReconciliation({ provider: reconProvider }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["edge", "billing", "recon-runs"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "billing", "recon-exceptions"],
      });
    },
  });

  const studioGroups: StudioSectionGroup[] = useMemo(() => {
    return BILLING_STUDIO_GROUPS.map((g) => ({
      title: g.title,
      items: g.itemIds
        .map((id) => TABS.find((t) => t.id === id))
        .filter((t): t is (typeof TABS)[number] => Boolean(t))
        .filter((t) => hasEdgePermission(permissions, t.permission))
        .map((t) => ({ id: t.id, label: t.label })),
    })).filter((g) => g.items.length > 0);
  }, [permissions]);

  if (platformLoading) {
    return <EdgeLoadingState label="Chargement de la facturation…" />;
  }
  if (!canReadAny) return <EdgeForbiddenState />;

  const overview = unwrap<{
    accounts?: number;
    openInvoices?: number;
    issuedUnpaidTotal?: string;
    collectedTotal?: string;
    refundedTotal?: string;
    recognizedRevenue?: string | null;
    recognitionMethod?: string;
    disclaimer?: string;
  }>(overviewQuery.data);

  const analytics = unwrap<{
    billedTotal?: string;
    collectedTotal?: string;
    refundedTotal?: string;
    recognizedRevenue?: string | null;
    recognitionMethod?: string;
    currency?: string;
    disclaimer?: string;
  }>(analyticsQuery.data);

  const accounts = asRows(accountsQuery.data);
  const serverInvoices = asRows(invoicesQuery.data);
  const creditNotes = asRows(creditNotesQuery.data);
  const collections = asRows(collectionsQuery.data);
  const reconRuns = asRows(reconRunsQuery.data);
  const reconExceptions = asRows(reconExceptionsQuery.data);
  const policies = asRows(policiesQuery.data);
  const taxJurisdictions = asRows(taxJurisdictionsQuery.data);
  const serverPayments = asRows(paymentsQuery.data);

  return (
    <EdgeStudioShell
      title="Espace facturation"
      domainLabel="Facturation"
      description="Comptes de facturation, facturation, intentions de paiement et rapports financiers. Encaissé = intentions réussies ; le revenu reconnu suit la politique active (CASH_BASED_NET par défaut après la migration 094)."
      groups={studioGroups}
      section={tab}
      onSectionChange={(id) => setTab(id as Tab)}
      actions={
        <>
          <LiveCompleteAdapterStatusBadge />
          <Link
            href="/edge/subscriptions"
            className="type-sm text-[var(--primary)] underline-offset-2 hover:underline"
          >
            Abonnements →
          </Link>
          <Link
            href="/edge/billing/portal"
            className="type-sm text-[var(--primary)] underline-offset-2 hover:underline"
          >
            Portail client →
          </Link>
        </>
      }
    >
      {tab === "overview" || tab === "reports" ? (
        overviewQuery.isLoading && analyticsQuery.isLoading ? (
          <EdgeLoadingState label="Chargement de l’instantané financier…" />
        ) : overviewQuery.isError ? (
          <EdgeErrorState
            description={
              (overviewQuery.error as EdgeApiError)?.message ?? "Échec de la vue d’ensemble"
            }
            onRetry={() => void overviewQuery.refetch()}
          />
        ) : (
          <section className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <MetricCard
                label="Comptes de facturation"
                value={overview?.accounts ?? null}
              />
              <MetricCard
                label="Factures ouvertes"
                value={overview?.openInvoices ?? null}
              />
              <MoneyCard
                label="Émises impayées (créances)"
                amount={overview?.issuedUnpaidTotal ?? "—"}
              />
              <MoneyCard
                label="Encaissé (intentions réussies)"
                amount={overview?.collectedTotal ?? "—"}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <MoneyCard
                label={`Facturé (${analytics?.currency ?? "USD"})`}
                amount={analytics?.billedTotal ?? "—"}
              />
              <MoneyCard
                label={`Encaissé (${analytics?.currency ?? "USD"})`}
                amount={analytics?.collectedTotal ?? "—"}
              />
              <div className="rounded-xl border border-border/70 p-4">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  Reconnu ({overview?.recognitionMethod ?? analytics?.recognitionMethod ?? "—"})
                </p>
                <p className="mt-2 font-display text-3xl tabular-nums">
                  {overview?.recognizedRevenue ??
                    analytics?.recognizedRevenue ??
                    "—"}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {overview?.disclaimer ??
                    analytics?.disclaimer ??
                    "Reconnaissance selon la politique ; distincte du revenu facturé."}
                </p>
              </div>
            </div>
            <CashTruthPanel
              truth={cashTruthQuery.data as Record<string, unknown> | undefined}
              loading={cashTruthQuery.isLoading}
              error={cashTruthQuery.isError ? cashTruthQuery.error : null}
              onRetry={() => void cashTruthQuery.refetch()}
            />
            {tab === "reports" ? (
              <p className="text-sm text-muted-foreground">
                Contracté ≠ facturé ≠ encaissé ≠ reconnu. Les remboursements sont déduits en CASH_BASED_NET. DEFERRED_MANUAL laisse le reconnu vide.
              </p>
            ) : null}
          </section>
        )
      ) : null}

      {tab === "accounts" ? (
        <EdgePermissionGate permission="platform:billing:accounts:read">
          <section className="space-y-4">
            <EdgePermissionGate permission="platform:billing:accounts:create">
              <div className="grid gap-3 rounded-xl border border-border/70 p-4 sm:grid-cols-2">
                <h2 className="sm:col-span-2 text-sm font-medium">
                  Créer un compte de facturation
                </h2>
                <div className="sm:col-span-2">
                  <Button
                    size="sm"
                    onClick={() => {
                      createAccount.reset();
                      setCreateAccountOpen(true);
                    }}
                    data-testid="create-billing-account-open"
                  >
                    Créer le compte
                  </Button>
                </div>
              </div>
            </EdgePermissionGate>

            <ListOrUuidField
              className="max-w-md"
              value={lookupAccountId}
              onChange={setLookupAccountId}
              options={billingAccountPickOptions}
              placeholder="Examiner un compte de facturation…"
              fallbackPlaceholder="ID du compte de facturation"
            />

            {accountsQuery.isLoading ? (
              <EdgeLoadingState label="Chargement des comptes…" />
            ) : accountsQuery.isError ? (
              <EdgeErrorState
                description={
                  (accountsQuery.error as EdgeApiError)?.message ??
                  "Échec du chargement des comptes"
                }
                onRetry={() => void accountsQuery.refetch()}
              />
            ) : !accounts.length ? (
              <EdgeEmptyState
                title="Aucun compte de facturation"
                description="Créez un compte de facturation lié à un compte commercial pour commencer à facturer."
              />
            ) : (
              <ul className="divide-y rounded-xl border border-border/70 text-sm">
                {accounts.map((a) => (
                  <li
                    key={String(a.id)}
                    className="flex flex-wrap items-center justify-between gap-2 p-3"
                  >
                    <div>
                      <p className="font-medium">
                        {String(a.accountNumber ?? a.id)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Commercial · {String(a.commercialAccountId)} ·{" "}
                        {String(a.currency)} ·{" "}
                        <Badge tone="default">{String(a.status)}</Badge>
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setLookupAccountId(String(a.id))}
                    >
                      Examiner
                    </Button>
                  </li>
                ))}
              </ul>
            )}

            {lookupAccountId ? (
              accountDetailQuery.isLoading ? (
                <EdgeLoadingState label="Chargement du compte…" />
              ) : accountDetailQuery.isError ? (
                <EdgeErrorState
                  description={
                    (accountDetailQuery.error as EdgeApiError)?.message ??
                    "La recherche du compte a échoué"
                  }
                  onRetry={() => void accountDetailQuery.refetch()}
                />
              ) : (
                <pre className="max-h-64 overflow-auto rounded-xl border border-border/70 bg-muted/30 p-3 text-xs">
                  {JSON.stringify(unwrap(accountDetailQuery.data), null, 2)}
                </pre>
              )
            ) : null}

            {lookupAccountId ? <BillingProfileHistory accountId={lookupAccountId} /> : null}

            {lookupAccountId ? (
              <div className="space-y-4 rounded-xl border border-border/70 p-4">
                <h2 className="text-sm font-medium">Journal et parties</h2>
                <div className="grid gap-4 lg:grid-cols-2">
                  <div>
                    <p className="mb-2 text-xs text-muted-foreground">Journal comptable</p>
                    {accountJournalQuery.isLoading ? (
                      <EdgeLoadingState label="Journal…" />
                    ) : (
                      <pre className="max-h-48 overflow-auto rounded-lg bg-muted/30 p-2 text-xs">
                        {JSON.stringify(
                          unwrap(accountJournalQuery.data) ?? [],
                          null,
                          2,
                        )}
                      </pre>
                    )}
                  </div>
                  <div>
                    <p className="mb-2 text-xs text-muted-foreground">Parties</p>
                    {accountPartiesQuery.isLoading ? (
                      <EdgeLoadingState label="Parties…" />
                    ) : (
                      <pre className="max-h-48 overflow-auto rounded-lg bg-muted/30 p-2 text-xs">
                        {JSON.stringify(
                          unwrap(accountPartiesQuery.data) ?? [],
                          null,
                          2,
                        )}
                      </pre>
                    )}
                  </div>
                </div>
                <EdgePermissionGate permission="platform:billing:accounts:update">
                  <Button
                    size="sm"
                    onClick={() => setPartyOpen(true)}
                    data-testid="upsert-party-open"
                  >
                    Créer ou mettre à jour la partie
                  </Button>
                </EdgePermissionGate>
              </div>
            ) : null}
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "invoices" ? (
        <EdgePermissionGate permission="platform:billing:invoices:read">
          <section className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Aperçu des totaux, brouillon depuis un abonnement, actions de cycle de vie par ID, traitement des retards et avoirs. Les montants dus et payés viennent de l’API — aucun statut payé n’est inventé.
            </p>

            <EdgePermissionGate permission="platform:billing:invoices:preview">
              <div className="grid gap-3 rounded-xl border border-border/70 p-4 sm:grid-cols-2">
                <h2 className="sm:col-span-2 text-sm font-medium">
                  Aperçu de la facture
                </h2>
                <div className="sm:col-span-2">
                  <Button
                    size="sm"
                    onClick={() => {
                      previewInvoice.reset();
                      setPreviewResult(null);
                      setPreviewOpen(true);
                    }}
                    data-testid="invoice-preview-open"
                  >
                    Aperçu des totaux
                  </Button>
                </div>
              </div>
            </EdgePermissionGate>

            <EdgePermissionGate permission="platform:billing:invoices:create">
              <div className="grid gap-3 rounded-xl border border-border/70 p-4 sm:grid-cols-2">
                <h2 className="sm:col-span-2 text-sm font-medium">
                  Brouillon de facture depuis un abonnement
                </h2>
                <div className="sm:col-span-2">
                  <Button
                    size="sm"
                    onClick={() => {
                      draftInvoice.reset();
                      setDraftOpen(true);
                    }}
                    data-testid="draft-invoice-open"
                  >
                    Créer un brouillon
                  </Button>
                </div>
              </div>
            </EdgePermissionGate>

            <div className="grid gap-3 rounded-xl border border-border/70 p-4 sm:grid-cols-2">
              <h2 className="sm:col-span-2 text-sm font-medium">
                Cycle de vie de la facture (par ID)
              </h2>
              <ListOrUuidField
                className="sm:col-span-2"
                value={invoiceOps.invoiceId}
                onChange={(invoiceId) =>
                  setInvoiceOps((s) => ({ ...s, invoiceId }))
                }
                options={invoicePickOptions}
                placeholder="Sélectionner une facture"
                fallbackPlaceholder="ID de facture"
              />
              <EdgePermissionGate permission="platform:billing:invoices:approve">
                <Button
                  disabled={!invoiceOps.invoiceId || approveInvoice.isPending}
                  onClick={() => approveInvoice.mutate()}
                >
                  Approuver
                </Button>
              </EdgePermissionGate>
              <EdgePermissionGate permission="platform:billing:invoices:issue">
                <Button
                  disabled={!invoiceOps.invoiceId || issueInvoice.isPending}
                  onClick={() => issueInvoice.mutate()}
                >
                  Émettre
                </Button>
              </EdgePermissionGate>
              <input
                className={fieldControlClass + " sm:col-span-2"}
                placeholder="Motif de l’annulation"
                value={invoiceOps.voidReason}
                onChange={(e) =>
                  setInvoiceOps((s) => ({ ...s, voidReason: e.target.value }))
                }
              />
              <EdgePermissionGate permission="platform:billing:invoices:void">
                <Button
                  variant="danger"
                  disabled={
                    !invoiceOps.invoiceId ||
                    !invoiceOps.voidReason ||
                    voidInvoice.isPending
                  }
                  onClick={() => voidInvoice.mutate()}
                >
                  Annuler la facture
                </Button>
              </EdgePermissionGate>
              <EdgePermissionGate permission="platform:billing:invoices:issue">
                <Button
                  variant="secondary"
                  disabled={markOverdue.isPending}
                  onClick={() => markOverdue.mutate()}
                >
                  Marquer les factures en retard
                </Button>
                {markOverdue.isError ? (
                  <p className="sm:col-span-2 text-sm text-destructive">
                    {(markOverdue.error as EdgeApiError)?.message ??
                      "Le passage en retard a échoué"}
                  </p>
                ) : null}
                {markOverdue.isSuccess ? (
                  <p className="sm:col-span-2 text-xs text-muted-foreground">
                    Traitement des retards terminé — liste des factures actualisée.
                  </p>
                ) : null}
              </EdgePermissionGate>
            </div>

            {invoicesQuery.isLoading ? (
              <EdgeLoadingState label="Chargement des factures…" />
            ) : serverInvoices.length ? (
              <ul className="divide-y rounded-xl border border-border/70 text-sm">
                {serverInvoices.map((inv) => (
                  <li key={String(inv.id)} className="p-3">
                    <p className="font-medium">
                      {String(inv.invoiceNumber ?? inv.id)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Statut <Badge tone="default">{String(inv.status)}</Badge>
                      · Total {String(inv.total ?? "—")}{" "}
                      {String(inv.currency ?? "")} · Dû{" "}
                      {String(inv.amountDue ?? "—")} · Payé{" "}
                      {String(inv.amountPaid ?? "0")}
                    </p>
                  </li>
                ))}
              </ul>
            ) : recentInvoices.length ? (
              <ul className="divide-y rounded-xl border border-border/70 text-sm">
                {recentInvoices.map((inv) => {
                  const subId =
                    inv.subscriptionId != null &&
                    String(inv.subscriptionId).trim()
                      ? String(inv.subscriptionId).trim()
                      : null;
                  return (
                    <li key={String(inv.id)} className="p-3">
                      <p className="font-medium">
                        {String(inv.invoiceNumber ?? inv.id)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Statut <Badge tone="default">{String(inv.status)}</Badge>
                        · Total {String(inv.total)} {String(inv.currency)} · Dû{" "}
                        {String(inv.amountDue)} · Payé{" "}
                        {String(inv.amountPaid ?? "0")}
                        {subId ? (
                          <>
                            {" "}
                            ·{" "}
                            <Link
                              href={`/edge/subscriptions/${encodeURIComponent(subId)}`}
                              className="text-primary underline-offset-2 hover:underline"
                            >
                              Abonnement
                            </Link>
                          </>
                        ) : null}
                      </p>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EdgeEmptyState
                title="Aucune facture"
                description="Préparez une facture à partir d’un abonnement ou lancez des actions de cycle de vie par ID."
              />
            )}

            <div>
              <h2 className="mb-2 text-sm font-medium">Avoirs</h2>
              {creditNotesQuery.isLoading ? (
                <EdgeLoadingState label="Chargement des avoirs…" />
              ) : creditNotesQuery.isError ? (
                <EdgeErrorState
                  description={
                    (creditNotesQuery.error as EdgeApiError)?.message ??
                    "Échec du chargement des avoirs"
                  }
                  onRetry={() => void creditNotesQuery.refetch()}
                />
              ) : !creditNotes.length ? (
                <EdgeEmptyState
                  title="Aucun avoir"
                  description="Les avoirs apparaissent après une annulation ou un avoir sur une facture émise."
                />
              ) : (
                <ul className="divide-y rounded-xl border border-border/70 text-sm">
                  {creditNotes.map((cn) => (
                    <li key={String(cn.id)} className="p-3">
                      <p className="font-medium">
                        {String(cn.creditNoteNumber ?? cn.id)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Facture {String(cn.invoiceId ?? "—")} · Montant{" "}
                        {String(cn.amount ?? cn.total ?? "—")}{" "}
                        {String(cn.currency ?? "")} ·{" "}
                        {String(cn.reason ?? "—")}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "payments" ? (
        <EdgePermissionGate permission="platform:billing:payments:read">
          <section className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Les totaux encaissés ne comptent que les intentions au statut{" "}
              <code className="text-xs">SUCCEEDED</code>. Les moyens géographiques indiquent la disponibilité de lancement — pas une preuve d’encaissement.
            </p>

            <div className="space-y-3 rounded-xl border border-border/70 p-4">
              <div className="flex flex-wrap items-end gap-2">
                <label className="grid gap-1 text-sm">
                  Pays
                  <input
                    className={fieldControlClass}
                    value={geoFilter.country}
                    onChange={(e) =>
                      setGeoFilter((s) => ({ ...s, country: e.target.value }))
                    }
                  />
                </label>
                <label className="grid gap-1 text-sm">
                  Devise
                  <input
                    className={fieldControlClass}
                    value={geoFilter.currency}
                    onChange={(e) =>
                      setGeoFilter((s) => ({ ...s, currency: e.target.value }))
                    }
                  />
                </label>
              </div>
              {geoMethodsQuery.isLoading ? (
                <EdgeLoadingState label="Chargement des moyens géographiques…" />
              ) : (
                <ul className="divide-y rounded-xl border border-border/60 text-sm">
                  {(
                    ((geoMethodsQuery.data as { methods?: Record<string, unknown>[] })
                      ?.methods ?? []) as Record<string, unknown>[]
                  ).map((m) => (
                    <li key={String(m.code)} className="p-2">
                      <span className="font-medium">{String(m.code)}</span> ·{" "}
                      <Badge>{String(m.methodType)}</Badge>
                      {m.brand ? ` · ${String(m.brand)}` : ""} ·{" "}
                      {String(m.status)}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <EdgePermissionGate permission="platform:billing:payments:initiate">
              <div className="grid gap-3 rounded-xl border border-border/70 p-4 sm:grid-cols-2">
                <h2 className="sm:col-span-2 text-sm font-medium">
                  Enregistrer un moyen de paiement tokenisé (selon la zone)
                </h2>
                <div className="sm:col-span-2">
                  <Button
                    size="sm"
                    onClick={() => setPmOpen(true)}
                    data-testid="register-payment-method-open"
                  >
                    Enregistrer le moyen
                  </Button>
                </div>
              </div>
            </EdgePermissionGate>

            <EdgePermissionGate permission="platform:billing:payments:initiate">
              <div className="grid gap-3 rounded-xl border border-border/70 p-4 sm:grid-cols-2">
                <h2 className="sm:col-span-2 text-sm font-medium">
                  Créer une intention de paiement
                </h2>
                <div className="sm:col-span-2">
                  <Button
                    size="sm"
                    onClick={() => setPaymentIntentOpen(true)}
                    data-testid="payment-intent-open"
                  >
                    Lancer
                  </Button>
                </div>
              </div>
            </EdgePermissionGate>

            <EdgePermissionGate permission="platform:billing:payments:confirm">
              <div className="flex flex-wrap items-end gap-2 rounded-xl border border-border/70 p-4">
                <ListOrUuidField
                  className="min-w-[16rem] flex-1"
                  value={confirmIntentId}
                  onChange={setConfirmIntentId}
                  options={paymentIntentPickOptions}
                  placeholder="Sélectionner une intention de paiement"
                  fallbackPlaceholder="ID de l’intention de paiement à confirmer"
                />
                <Button
                  disabled={!confirmIntentId || confirmPayment.isPending}
                  onClick={() => confirmPayment.mutate()}
                >
                  Confirmer la capture
                </Button>
              </div>
            </EdgePermissionGate>

            <EdgePermissionGate permission="platform:billing:refunds:create">
              <div className="grid gap-3 rounded-xl border border-border/70 p-4 sm:grid-cols-2">
                <p className="sm:col-span-2 text-sm text-muted-foreground">
                  Un remboursement nécessite une intention SUCCEEDED — jamais d’encaissement inventé.
                </p>
                <div className="sm:col-span-2">
                  <Button
                    size="sm"
                    onClick={() => setRefundOpen(true)}
                    data-testid="request-refund-open"
                  >
                    Demander un remboursement
                  </Button>
                </div>
              </div>
            </EdgePermissionGate>

            {recentIntents.length ? (
              <ul className="divide-y rounded-xl border border-border/70 text-sm">
                {recentIntents.map((pi) => (
                  <li key={String(pi.id)} className="p-3">
                    <p className="font-medium">{String(pi.id)}</p>
                    <p className="text-xs text-muted-foreground">
                      <Badge tone="default">{String(pi.status)}</Badge> ·{" "}
                      {String(pi.amount)} {String(pi.currency)}
                      {pi.status === "SUCCEEDED"
                        ? " · capturé"
                        : " · non compté dans l’encaissé avant SUCCEEDED"}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <EdgeEmptyState
                title="Aucune intention de paiement dans la session"
                description="Lancez un paiement. Seuls les paiements réussis comptent comme encaissés."
              />
            )}
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "collections" ? (
        <EdgePermissionGate permission="platform:billing:collections:manage">
          <section className="space-y-4">
            <div className="grid gap-3 rounded-xl border border-border/70 p-4 sm:grid-cols-2">
              <h2 className="sm:col-span-2 text-sm font-medium">
                Ouvrir un dossier de recouvrement
              </h2>
              <div className="sm:col-span-2">
                <Button
                  size="sm"
                  onClick={() => setCollectionOpen(true)}
                  data-testid="collection-case-open"
                >
                  Ouvrir le dossier
                </Button>
              </div>
            </div>
            {collectionsQuery.isLoading ? (
              <EdgeLoadingState label="Chargement du recouvrement…" />
            ) : !collections.length ? (
              <EdgeEmptyState
                title="Aucun dossier de recouvrement"
                description="Ouvrez un dossier pour une facture émise en retard afin de démarrer les relances."
              />
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      void edgeApi
                        .processDunningScan({ limit: 50 })
                        .then(() => collectionsQuery.refetch())
                    }
                  >
                    Lancer l’analyse des relances
                  </Button>
                </div>
                <ul className="divide-y rounded-xl border border-border/70 text-sm">
                  {collections.map((c) => (
                    <li
                      key={String(c.id)}
                      className="flex flex-wrap items-center justify-between gap-2 p-3"
                    >
                      <div>
                        <p className="font-medium">
                          Dossier {String(c.id).slice(0, 8)} ·{" "}
                          <Badge>{String(c.status)}</Badge>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Facture {String(c.invoiceId)} · politique{" "}
                          {String(c.policyCode ?? "—")}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            void edgeApi
                              .applyCollectionDunningPolicy(String(c.id))
                              .then(() => collectionsQuery.refetch())
                          }
                        >
                          Appliquer la politique
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            void edgeApi
                              .dispatchDunningNotification(String(c.id))
                              .then(() => collectionsQuery.refetch())
                          }
                        >
                          Notifier
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            void edgeApi
                              .escalateCollectionCase(String(c.id))
                              .then(() => collectionsQuery.refetch())
                          }
                        >
                          Escalader → suspendre
                        </Button>
                        <Button
                          size="sm"
                          onClick={() =>
                            void edgeApi
                              .resolveCollectionCase(String(c.id))
                              .then(() => collectionsQuery.refetch())
                          }
                        >
                          Résoudre → réactiver
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setCollectionInspectId(String(c.id))}
                        >
                          Détail
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            void edgeApi
                              .recordBillingCollectionDunning(String(c.id), {
                                channel: "EMAIL",
                              })
                              .then(() => collectionsQuery.refetch())
                          }
                        >
                          Consigner une relance
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
                <ListOrUuidField
                  className="max-w-md"
                  value={collectionInspectId}
                  onChange={setCollectionInspectId}
                  options={collectionCasePickOptions}
                  placeholder="Examiner un dossier de recouvrement…"
                  fallbackPlaceholder="ID du dossier de recouvrement"
                />
                {collectionInspectId ? (
                  <pre className="max-h-56 overflow-auto rounded-xl border border-border/70 bg-muted/30 p-3 text-xs">
                    {collectionDetailQuery.isLoading
                      ? "Chargement…"
                      : JSON.stringify(
                          unwrap(collectionDetailQuery.data),
                          null,
                          2,
                        )}
                  </pre>
                ) : null}
              </>
            )}
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "reconciliation" ? (
        <EdgePermissionGate permission="platform:billing:reconciliation:execute">
          <section className="space-y-4">
            <div className="flex flex-wrap items-end gap-3 rounded-xl border border-border/70 p-4">
              <label className="grid gap-1 text-sm">
                Prestataire
                <Select
                  value={reconProvider}
                  onChange={(e) => setReconProvider(e.target.value)}
                >
                  <option value="http_webhook">http_webhook</option>
                  <option value="unavailable">indisponible</option>
                </Select>
              </label>
              <Button
                onClick={() => runRecon.mutate()}
                disabled={runRecon.isPending}
              >
                Lancer le rapprochement
              </Button>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <div>
                <h2 className="mb-2 text-sm font-medium">Exécutions</h2>
                {!reconRuns.length ? (
                  <EdgeEmptyState
                    title="Aucune exécution"
                    description="Lancez un rapprochement avec les relevés de transactions du prestataire."
                  />
                ) : (
                  <ul className="divide-y rounded-xl border border-border/70 text-sm">
                    {reconRuns.map((r) => (
                      <li key={String(r.id)} className="p-3">
                        <p className="font-medium">
                          {String(r.provider)} ·{" "}
                          <Badge>{String(r.status)}</Badge>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {JSON.stringify(r.summary ?? {})}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <h2 className="mb-2 text-sm font-medium">Exceptions ouvertes</h2>
                {!reconExceptions.length ? (
                  <EdgeEmptyState
                    title="Aucune exception ouverte"
                    description="Les exécutions rapprochées ne génèrent aucune exception ouverte."
                  />
                ) : (
                  <ul className="divide-y rounded-xl border border-border/70 text-sm">
                    {reconExceptions.map((ex) => (
                      <li
                        key={String(ex.id)}
                        className="flex items-center justify-between gap-2 p-3"
                      >
                        <div>
                          <p className="font-medium">
                            {String(ex.exceptionType)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {String(ex.internalRef ?? "—")} /{" "}
                            {String(ex.providerRef ?? "—")}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          onClick={() =>
                            void edgeApi
                              .resolveReconciliationException(String(ex.id))
                              .then(() => reconExceptionsQuery.refetch())
                          }
                        >
                          Résoudre
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            <div className="space-y-3 rounded-xl border border-border/70 p-4">
              <h2 className="text-sm font-medium">Litiges de paiement</h2>
              <Button
                size="sm"
                onClick={() => setDisputeOpen(true)}
                data-testid="dispute-open"
              >
                Ouvrir un litige
              </Button>
              {disputesQuery.isLoading ? (
                <EdgeLoadingState label="Litiges…" />
              ) : (
                <ul className="divide-y rounded-lg border border-border/70 text-sm">
                  {asRows(disputesQuery.data).map((d) => (
                    <li
                      key={String(d.id)}
                      className="flex flex-wrap items-center justify-between gap-2 p-3"
                    >
                      <span>
                        {String(d.amount)} {String(d.currency)} ·{" "}
                        <Badge>{String(d.status)}</Badge>
                      </span>
                      {String(d.status) === "OPEN" ? (
                        <Button
                          size="sm"
                          onClick={() =>
                            void edgeApi
                              .resolveBillingDispute(String(d.id), {
                                status: "RESOLVED",
                              })
                              .then(() => disputesQuery.refetch())
                          }
                        >
                          Résoudre
                        </Button>
                      ) : null}
                    </li>
                  ))}
                  {!asRows(disputesQuery.data).length ? (
                    <li className="p-3 text-xs text-muted-foreground">
                      Aucun litige
                    </li>
                  ) : null}
                </ul>
              )}
            </div>
            <SettlementsPanel />
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "configuration" ? (
        <EdgePermissionGate permission="platform:billing:policies:manage">
          <section className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                onClick={() =>
                  void edgeApi.generateBillingExport({ exportType: "FULL" })
                }
              >
                Générer l’export comptable
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => void edgeApi.processDueBillingSchedules()}
              >
                Traiter les échéanciers de facturation arrivés à échéance
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              Politiques de facturation, registre des taux de change, reconnaissance du revenu et instantanés d’export ERP. Le moteur de paiement est enfichable via{" "}
              <code>BILLING_PAYMENT_ADAPTER</code> (
              <code>hyperswitch</code> = orchestration uniquement, jamais source de vérité du catalogue).
            </p>
            <EdgePermissionGate permission="platform:billing:schedules:manage">
              <div className="mb-4 grid gap-3 rounded-xl border border-border/70 p-4 sm:grid-cols-2 lg:grid-cols-4">
                <p className="sm:col-span-2 lg:col-span-4 text-sm font-medium">
                  Créer un échéancier de facturation
                </p>
                <div className="sm:col-span-2">
                  <Button
                    size="sm"
                    onClick={() => setScheduleOpen(true)}
                    data-testid="billing-schedule-open"
                  >
                    Créer l’échéancier
                  </Button>
                </div>
              </div>
              <div className="mb-4 flex flex-wrap items-end gap-3">
                <ListOrUuidField
                  value={scheduleLookupSubId}
                  onChange={setScheduleLookupSubId}
                  options={subscriptionPickOptions}
                  placeholder="Lister les échéanciers de l’abonnement"
                  fallbackPlaceholder="ID de l’abonnement"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!scheduleLookupSubId.trim()}
                  onClick={() => void billingSchedulesQuery.refetch()}
                >
                  Lister les échéanciers
                </Button>
              </div>
              {billingSchedulesQuery.data ? (
                <pre className="mb-4 max-h-40 overflow-auto rounded-lg bg-muted/30 p-2 text-xs">
                  {JSON.stringify(
                    unwrap(billingSchedulesQuery.data) ?? [],
                    null,
                    2,
                  )}
                </pre>
              ) : null}
              <div className="grid gap-3 rounded-xl border border-border/70 p-4 sm:grid-cols-2">
                <p className="sm:col-span-2 text-sm font-medium">
                  Fréquence et frais de mise en service
                </p>
                <div className="sm:col-span-2">
                  <Button
                    size="sm"
                    onClick={() => setCadenceOpen(true)}
                    data-testid="cadence-open"
                  >
                    Enregistrer la fréquence
                  </Button>
                </div>
              </div>
            </EdgePermissionGate>
            <div className="grid gap-4 lg:grid-cols-2">
              <div>
                <h2 className="mb-2 text-sm font-medium">Politiques</h2>
                {policiesQuery.isLoading ? (
                  <EdgeLoadingState label="Chargement des politiques…" />
                ) : !policies.length ? (
                  <EdgeEmptyState
                    title="Aucune politique"
                    description="Aucune politique de facturation n’est configurée."
                  />
                ) : (
                  <ul className="divide-y rounded-xl border border-border/70 text-sm">
                    {policies.map((p) => (
                      <li key={String(p.id)} className="p-3">
                        <p className="font-medium">
                          {String(p.code)} · {String(p.policyType)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {JSON.stringify(p.rules ?? {})}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="lg:col-span-2">
                <FxRatesPanel />
              </div>
              <div className="lg:col-span-2">
                <RevenuePoliciesPanel />
              </div>
              <div className="lg:col-span-2">
                <h2 className="mb-2 text-sm font-medium">Juridictions fiscales</h2>
                {taxJurisdictionsQuery.isLoading ? (
                  <EdgeLoadingState label="Chargement des juridictions fiscales…" />
                ) : !taxJurisdictions.length ? (
                  <EdgeEmptyState
                    title="Aucune juridiction fiscale"
                    description="Aucune juridiction fiscale n’est configurée."
                  />
                ) : (
                  <ul className="divide-y rounded-xl border border-border/70 text-sm">
                    {taxJurisdictions.map((j) => (
                      <li key={String(j.id ?? j.code)} className="p-3">
                        <p className="font-medium">
                          {String(j.code ?? j.name ?? j.id)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {String(j.country ?? "—")} ·{" "}
                          {String(j.category ?? j.taxType ?? "—")} ·{" "}
                          {String(j.rate ?? j.status ?? "")}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            <p className="text-sm">
              <Link
                href="/edge/subscriptions"
                className="text-primary underline-offset-2 hover:underline"
              >
                Ouvrir la console des abonnements
              </Link>
            </p>
          </section>
        </EdgePermissionGate>
      ) : null}

      {/* Modal forms live outside the section conditionals so success states
          survive section changes (cf. administrators studio). */}
      <EdgePermissionGate permission="platform:billing:accounts:read">
        <EdgePermissionGate permission="platform:billing:accounts:create">
          <EdgeFormModal
            open={createAccountOpen}
            onOpenChange={setCreateAccountOpen}
            title="Créer un compte de facturation"
            onSubmit={() => createAccount.mutate()}
            submitting={createAccount.isPending}
            submitLabel="Créer le compte"
            error={
              createAccount.isError
                ? ((createAccount.error as EdgeApiError)?.message ??
                  "La création a échoué")
                : null
            }
            testId="create-billing-account-form"
          >
            <ListOrUuidField
              value={accountForm.commercialAccountId}
              onChange={(commercialAccountId) =>
                setAccountForm((s) => ({ ...s, commercialAccountId }))
              }
              options={commercialAccountPickOptions}
              placeholder="Sélectionner un compte commercial…"
              fallbackPlaceholder="ID du compte commercial"
              required
            />
            <input
              className={fieldControlClass}
              placeholder="Devise"
              value={accountForm.currency}
              onChange={(e) =>
                setAccountForm((s) => ({ ...s, currency: e.target.value }))
              }
            />
            <input
              className={fieldControlClass}
              placeholder="Délai de paiement (jours)"
              value={accountForm.paymentTermsDays}
              onChange={(e) =>
                setAccountForm((s) => ({
                  ...s,
                  paymentTermsDays: e.target.value,
                }))
              }
            />
          </EdgeFormModal>
        </EdgePermissionGate>

        <EdgePermissionGate permission="platform:billing:accounts:update">
          <EdgeFormModal
            open={partyOpen}
            onOpenChange={setPartyOpen}
            title="Créer ou mettre à jour la partie"
            onSubmit={() =>
              void edgeApi
                .upsertBillingAccountParty(lookupAccountId, {
                  partyRole: partyForm.partyRole,
                  legalName: partyForm.legalName,
                  email: partyForm.email || null,
                })
                .then(() => accountPartiesQuery.refetch())
                .then(() => setPartyOpen(false))
            }
            submitLabel="Créer ou mettre à jour la partie"
            testId="upsert-party-form"
          >
            <Field label="Rôle de la partie">
              <Select
                value={partyForm.partyRole}
                onChange={(e) =>
                  setPartyForm((f) => ({
                    ...f,
                    partyRole: e.target.value,
                  }))
                }
              >
                <option value="BILL_TO">BILL_TO</option>
                <option value="SHIP_TO">SHIP_TO</option>
                <option value="LEGAL_ENTITY">LEGAL_ENTITY</option>
              </Select>
            </Field>
            <Field label="Raison sociale" required>
              <Input
                value={partyForm.legalName}
                onChange={(e) =>
                  setPartyForm((f) => ({
                    ...f,
                    legalName: e.target.value,
                  }))
                }
                required
              />
            </Field>
            <Field label="E-mail">
              <Input
                value={partyForm.email}
                onChange={(e) =>
                  setPartyForm((f) => ({ ...f, email: e.target.value }))
                }
              />
            </Field>
          </EdgeFormModal>
        </EdgePermissionGate>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:billing:invoices:read">
        <EdgePermissionGate permission="platform:billing:invoices:preview">
          <EdgeFormModal
            open={previewOpen}
            onOpenChange={setPreviewOpen}
            title="Aperçu de la facture"
            onSubmit={() => previewInvoice.mutate()}
            submitting={previewInvoice.isPending}
            submitLabel="Aperçu des totaux"
            error={
              previewInvoice.isError
                ? ((previewInvoice.error as EdgeApiError)?.message ??
                  "L’aperçu a échoué")
                : null
            }
            testId="invoice-preview-form"
          >
            <input
              className={fieldControlClass}
              placeholder="Devise"
              value={previewForm.currency}
              onChange={(e) =>
                setPreviewForm((s) => ({ ...s, currency: e.target.value }))
              }
              required
            />
            <input
              className={fieldControlClass}
              placeholder="Description"
              value={previewForm.description}
              onChange={(e) =>
                setPreviewForm((s) => ({
                  ...s,
                  description: e.target.value,
                }))
              }
              required
            />
            <input
              className={fieldControlClass}
              placeholder="Quantité"
              value={previewForm.quantity}
              onChange={(e) =>
                setPreviewForm((s) => ({ ...s, quantity: e.target.value }))
              }
              required
            />
            <input
              className={fieldControlClass}
              placeholder="Prix unitaire"
              value={previewForm.unitPrice}
              onChange={(e) =>
                setPreviewForm((s) => ({ ...s, unitPrice: e.target.value }))
              }
              required
            />
            {previewResult ? (
              <pre className="mt-2 max-h-40 overflow-auto rounded-lg border border-border/60 bg-muted/30 p-2 text-xs">
                {JSON.stringify(previewResult, null, 2)}
              </pre>
            ) : null}
          </EdgeFormModal>
        </EdgePermissionGate>

        <EdgePermissionGate permission="platform:billing:invoices:create">
          <EdgeFormModal
            open={draftOpen}
            onOpenChange={setDraftOpen}
            title="Brouillon de facture depuis un abonnement"
            onSubmit={() => draftInvoice.mutate()}
            submitting={draftInvoice.isPending}
            submitLabel="Créer un brouillon"
            error={
              draftInvoice.isError
                ? ((draftInvoice.error as EdgeApiError)?.message ??
                  "Le brouillon a échoué")
                : null
            }
            testId="draft-invoice-form"
          >
            <ListOrUuidField
              value={draftInvoiceForm.subscriptionId}
              onChange={(subscriptionId) =>
                setDraftInvoiceForm((s) => ({ ...s, subscriptionId }))
              }
              options={subscriptionPickOptions}
              placeholder="Sélectionner un abonnement"
              fallbackPlaceholder="ID de l’abonnement"
              required
            />
            <input
              className={fieldControlClass}
              placeholder="ID de période (facultatif)"
              value={draftInvoiceForm.periodId}
              onChange={(e) =>
                setDraftInvoiceForm((s) => ({
                  ...s,
                  periodId: e.target.value,
                }))
              }
            />
          </EdgeFormModal>
        </EdgePermissionGate>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:billing:payments:read">
        <EdgePermissionGate permission="platform:billing:payments:initiate">
          <EdgeFormModal
            open={pmOpen}
            onOpenChange={setPmOpen}
            title="Enregistrer un moyen de paiement tokenisé (selon la zone)"
            onSubmit={() =>
              void edgeApi
                .registerBillingPaymentMethod(pmForm.billingAccountId, {
                  provider: pmForm.provider,
                  providerMethodRef: pmForm.providerMethodRef,
                  methodType: pmForm.methodType,
                  brand: pmForm.brand || null,
                  country: pmForm.country,
                  currency: pmForm.currency,
                })
                .then(() => setPmOpen(false))
            }
            submitLabel="Enregistrer le moyen"
            testId="register-payment-method-form"
            steps={[
              {
                id: "account-token",
                label: "Compte et jeton",
                content: (
                  <>
                    <ListOrUuidField
                      value={pmForm.billingAccountId}
                      onChange={(billingAccountId) =>
                        setPmForm((s) => ({ ...s, billingAccountId }))
                      }
                      options={billingAccountPickOptions}
                      placeholder="Sélectionner un compte de facturation"
                      fallbackPlaceholder="ID du compte de facturation"
                      required
                    />
                    <input
                      className={fieldControlClass}
                      placeholder="Référence du moyen chez le prestataire (jeton)"
                      value={pmForm.providerMethodRef}
                      onChange={(e) =>
                        setPmForm((s) => ({
                          ...s,
                          providerMethodRef: e.target.value,
                        }))
                      }
                      required
                    />
                  </>
                ),
              },
              {
                id: "method-details",
                label: "Détails du moyen",
                content: (
                  <>
                    <Field label="Type de moyen">
                      <Select
                        value={pmForm.methodType}
                        onChange={(e) =>
                          setPmForm((s) => ({
                            ...s,
                            methodType: e.target.value,
                          }))
                        }
                      >
                        <option value="MOBILE_MONEY">MOBILE_MONEY</option>
                        <option value="CARD">CARD</option>
                        <option value="BANK_TRANSFER">BANK_TRANSFER</option>
                        <option value="MANUAL">MANUAL</option>
                      </Select>
                    </Field>
                    <input
                      className={fieldControlClass}
                      placeholder="Marque (MTN/ORANGE/WAVE/MOOV)"
                      value={pmForm.brand}
                      onChange={(e) =>
                        setPmForm((s) => ({ ...s, brand: e.target.value }))
                      }
                    />
                    <input
                      className={fieldControlClass}
                      placeholder="Pays"
                      value={pmForm.country}
                      onChange={(e) =>
                        setPmForm((s) => ({ ...s, country: e.target.value }))
                      }
                    />
                    <input
                      className={fieldControlClass}
                      placeholder="Devise"
                      value={pmForm.currency}
                      onChange={(e) =>
                        setPmForm((s) => ({ ...s, currency: e.target.value }))
                      }
                    />
                  </>
                ),
              },
            ]}
          />
        </EdgePermissionGate>

        <EdgePermissionGate permission="platform:billing:payments:initiate">
          <EdgeFormModal
            open={paymentIntentOpen}
            onOpenChange={setPaymentIntentOpen}
            title="Créer une intention de paiement"
            onSubmit={() => createPaymentIntent.mutate()}
            submitting={createPaymentIntent.isPending}
            submitLabel="Lancer"
            testId="payment-intent-form"
            steps={[
              {
                id: "billing-target",
                label: "Cible de facturation",
                content: (
                  <>
                    <ListOrUuidField
                      value={paymentForm.billingAccountId}
                      onChange={(billingAccountId) =>
                        setPaymentForm((s) => ({ ...s, billingAccountId }))
                      }
                      options={billingAccountPickOptions}
                      placeholder="Sélectionner un compte de facturation"
                      fallbackPlaceholder="ID du compte de facturation"
                      required
                    />
                    <ListOrUuidField
                      value={paymentForm.invoiceId}
                      onChange={(invoiceId) =>
                        setPaymentForm((s) => ({ ...s, invoiceId }))
                      }
                      options={invoicePickOptions}
                      placeholder="Sélectionner une facture (facultatif)"
                      fallbackPlaceholder="ID de facture (facultatif)"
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
                      placeholder="Montant (chaîne décimale)"
                      value={paymentForm.amount}
                      onChange={(e) =>
                        setPaymentForm((s) => ({
                          ...s,
                          amount: e.target.value,
                        }))
                      }
                      required
                    />
                    <input
                      className={fieldControlClass}
                      placeholder="Devise"
                      value={paymentForm.currency}
                      onChange={(e) =>
                        setPaymentForm((s) => ({
                          ...s,
                          currency: e.target.value,
                        }))
                      }
                    />
                  </>
                ),
              },
            ]}
          />
        </EdgePermissionGate>

        <EdgePermissionGate permission="platform:billing:refunds:create">
          <EdgeFormModal
            open={refundOpen}
            onOpenChange={setRefundOpen}
            title="Demander un remboursement"
            onSubmit={() =>
              void edgeApi
                .createBillingRefund({
                  paymentIntentId: refundForm.paymentIntentId,
                  amount: refundForm.amount,
                  currency: refundForm.currency,
                  reason: refundForm.reason || undefined,
                })
                .then(() => paymentsQuery.refetch())
                .then(() => setRefundOpen(false))
            }
            submitLabel="Demander un remboursement"
            testId="request-refund-form"
          >
            <ListOrUuidField
              value={refundForm.paymentIntentId}
              onChange={(paymentIntentId) =>
                setRefundForm((s) => ({ ...s, paymentIntentId }))
              }
              options={paymentIntentPickOptions}
              placeholder="Sélectionner une intention de paiement"
              fallbackPlaceholder="ID de l’intention de paiement"
              required
            />
            <input
              className={fieldControlClass}
              placeholder="Montant"
              value={refundForm.amount}
              onChange={(e) =>
                setRefundForm((s) => ({ ...s, amount: e.target.value }))
              }
              required
            />
            <input
              className={fieldControlClass}
              placeholder="Devise"
              value={refundForm.currency}
              onChange={(e) =>
                setRefundForm((s) => ({ ...s, currency: e.target.value }))
              }
            />
            <input
              className={fieldControlClass}
              placeholder="Motif"
              value={refundForm.reason}
              onChange={(e) =>
                setRefundForm((s) => ({ ...s, reason: e.target.value }))
              }
            />
          </EdgeFormModal>
        </EdgePermissionGate>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:billing:collections:manage">
        <EdgeFormModal
          open={collectionOpen}
          onOpenChange={setCollectionOpen}
          title="Ouvrir un dossier de recouvrement"
          onSubmit={() => openCollection.mutate()}
          submitting={openCollection.isPending}
          submitLabel="Ouvrir le dossier"
          testId="collection-case-form"
        >
          <ListOrUuidField
            value={collectionForm.billingAccountId}
            onChange={(billingAccountId) =>
              setCollectionForm((s) => ({ ...s, billingAccountId }))
            }
            options={billingAccountPickOptions}
            placeholder="Compte de facturation…"
            fallbackPlaceholder="ID du compte de facturation"
            required
          />
          <ListOrUuidField
            value={collectionForm.invoiceId}
            onChange={(invoiceId) =>
              setCollectionForm((s) => ({ ...s, invoiceId }))
            }
            options={invoicePickOptions}
            placeholder="Facture…"
            fallbackPlaceholder="ID de facture"
            required
          />
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:billing:reconciliation:execute">
        <EdgeFormModal
          open={disputeOpen}
          onOpenChange={setDisputeOpen}
          title="Litiges de paiement"
          onSubmit={() =>
            void edgeApi
              .createBillingDispute({
                billingAccountId: disputeForm.billingAccountId,
                amount: disputeForm.amount,
                currency: disputeForm.currency,
                provider: disputeForm.provider,
                invoiceId: disputeForm.invoiceId || null,
              })
              .then(() => disputesQuery.refetch())
              .then(() => setDisputeOpen(false))
          }
          submitLabel="Ouvrir un litige"
          testId="dispute-form"
        >
          <ListOrUuidField
            value={disputeForm.billingAccountId}
            onChange={(billingAccountId) =>
              setDisputeForm((f) => ({ ...f, billingAccountId }))
            }
            options={billingAccountPickOptions}
            placeholder="Compte de facturation…"
            fallbackPlaceholder="ID du compte de facturation"
            required
          />
          <input
            className={fieldControlClass}
            placeholder="Montant"
            value={disputeForm.amount}
            onChange={(e) =>
              setDisputeForm((f) => ({ ...f, amount: e.target.value }))
            }
            required
          />
          <input
            className={fieldControlClass}
            placeholder="Devise"
            value={disputeForm.currency}
            onChange={(e) =>
              setDisputeForm((f) => ({ ...f, currency: e.target.value }))
            }
          />
          <ListOrUuidField
            value={disputeForm.invoiceId}
            onChange={(invoiceId) =>
              setDisputeForm((f) => ({ ...f, invoiceId }))
            }
            options={invoicePickOptions}
            placeholder="Facture (facultatif)"
            fallbackPlaceholder="ID de facture (facultatif)"
          />
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:billing:policies:manage">
        <EdgePermissionGate permission="platform:billing:schedules:manage">
          <EdgeFormModal
            open={scheduleOpen}
            onOpenChange={setScheduleOpen}
            title="Créer un échéancier de facturation"
            onSubmit={() =>
              void edgeApi
                .createBillingSchedule({
                  subscriptionId: scheduleForm.subscriptionId,
                  billingAccountId: scheduleForm.billingAccountId,
                  frequency: scheduleForm.frequency,
                })
                .then(() => {
                  setScheduleLookupSubId(scheduleForm.subscriptionId);
                  setScheduleOpen(false);
                })
            }
            submitLabel="Créer l’échéancier"
            testId="billing-schedule-form"
          >
            <ListOrUuidField
              value={scheduleForm.subscriptionId}
              onChange={(subscriptionId) =>
                setScheduleForm((s) => ({ ...s, subscriptionId }))
              }
              options={subscriptionPickOptions}
              placeholder="Sélectionner un abonnement"
              fallbackPlaceholder="ID de l’abonnement"
              required
            />
            <ListOrUuidField
              value={scheduleForm.billingAccountId}
              onChange={(billingAccountId) =>
                setScheduleForm((s) => ({ ...s, billingAccountId }))
              }
              options={billingAccountPickOptions}
              placeholder="Compte de facturation…"
              fallbackPlaceholder="ID du compte de facturation"
              required
            />
            <Field label="Fréquence">
              <Select
                value={scheduleForm.frequency}
                onChange={(e) =>
                  setScheduleForm((s) => ({ ...s, frequency: e.target.value }))
                }
              >
                <option value="MONTHLY">MONTHLY</option>
                <option value="QUARTERLY">QUARTERLY</option>
                <option value="ANNUAL">ANNUAL</option>
              </Select>
            </Field>
          </EdgeFormModal>

          <EdgeFormModal
            open={cadenceOpen}
            onOpenChange={setCadenceOpen}
            title="Fréquence et frais de mise en service"
            onSubmit={() =>
              void edgeApi
                .configureBillingCadence({
                  subscriptionId: cadenceForm.subscriptionId,
                  billingFrequency: cadenceForm.billingFrequency,
                  setupFeeAmount: cadenceForm.setupFeeAmount || null,
                })
                .then(() => setCadenceOpen(false))
            }
            submitLabel="Enregistrer la fréquence"
            testId="cadence-form"
          >
            <ListOrUuidField
              value={cadenceForm.subscriptionId}
              onChange={(subscriptionId) =>
                setCadenceForm((s) => ({ ...s, subscriptionId }))
              }
              options={subscriptionPickOptions}
              placeholder="Sélectionner un abonnement"
              fallbackPlaceholder="ID de l’abonnement"
              required
            />
            <Field label="Fréquence de facturation">
              <Select
                value={cadenceForm.billingFrequency}
                onChange={(e) =>
                  setCadenceForm((s) => ({
                    ...s,
                    billingFrequency: e.target.value,
                  }))
                }
              >
                <option value="MONTHLY">MONTHLY</option>
                <option value="QUARTERLY">QUARTERLY</option>
                <option value="SEMI_ANNUAL">SEMI_ANNUAL</option>
                <option value="ANNUAL">ANNUAL</option>
                <option value="ENTERPRISE_CONTRACT">ENTERPRISE_CONTRACT</option>
                <option value="ONE_TIME">ONE_TIME</option>
              </Select>
            </Field>
            <Field label="Frais de mise en service" hint="Facultatif, une seule fois">
              <Input
                value={cadenceForm.setupFeeAmount}
                onChange={(e) =>
                  setCadenceForm((s) => ({
                    ...s,
                    setupFeeAmount: e.target.value,
                  }))
                }
              />
            </Field>
          </EdgeFormModal>
        </EdgePermissionGate>
      </EdgePermissionGate>
    </EdgeStudioShell>
  );
}

function formatCashBucket(bucket: unknown): string {
  if (!bucket || typeof bucket !== "object") return "—";
  const b = bucket as { amount?: number | null; dataQuality?: string };
  if (b.dataQuality === "UNAVAILABLE" || b.amount == null) {
    return "UNAVAILABLE";
  }
  return String(b.amount);
}

function CashTruthPanel({
  truth,
  loading,
  error,
  onRetry,
}: {
  truth?: Record<string, unknown>;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
}) {
  if (loading) {
    return <EdgeLoadingState label="Chargement de la trésorerie…" />;
  }
  if (error) {
    return (
      <EdgeErrorState
        description={(error as EdgeApiError)?.message ?? "Échec du chargement de la trésorerie"}
        onRetry={onRetry}
      />
    );
  }
  if (!truth) return null;
  const currency = String(truth.currency ?? "USD");
  return (
    <div className="space-y-3 rounded-xl border border-border/70 p-4">
      <div>
        <h2 className="text-sm font-medium">Réalité de trésorerie</h2>
        <p className="text-xs text-muted-foreground">
          Contracté ≠ facturé ≠ encaissé ({currency})
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <MoneyCard
          label="Contracté (MRR)"
          amount={formatCashBucket(truth.contracted)}
        />
        <MoneyCard
          label="Facturé"
          amount={formatCashBucket(truth.invoiced)}
        />
        <MoneyCard
          label="Encaissé"
          amount={formatCashBucket(truth.collected)}
        />
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
}: {
  label: string;
  value: number | null;
}) {
  return (
    <div className="rounded-xl border border-border/70 p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p
        className={
          value == null
            ? "mt-2 type-md text-[var(--text-muted)]"
            : "mt-2 font-display text-3xl tabular-nums"
        }
      >
        {value == null ? "Indisponible" : value}
      </p>
    </div>
  );
}

function MoneyCard({ label, amount }: { label: string; amount: string }) {
  return (
    <div className="rounded-xl border border-border/70 p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-2 font-display text-3xl tabular-nums">{amount}</p>
    </div>
  );
}
