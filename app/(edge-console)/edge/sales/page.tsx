"use client";

import { Suspense, useMemo, useState } from "react";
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
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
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
import { EdgeCustomersModule } from "@/components/edge/customers/edge-customers-module";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import {
  COMPANY_SIZE_OPTIONS,
} from "@/lib/edge/customers";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";

type Tab =
  | "overview"
  | "accounts"
  | "contacts"
  | "leads"
  | "opportunities"
  | "pipeline"
  | "activities"
  | "quotes"
  | "proposals"
  | "consulting"
  | "dealdesk"
  | "contracts"
  | "orders"
  | "governance"
  | "performance"
  | "teams"
  | "partners"
  | "tasks";

function asRecordList(data: unknown): Record<string, unknown>[] {
  if (Array.isArray(data)) return data as Record<string, unknown>[];
  if (!data || typeof data !== "object") return [];
  const obj = data as { data?: unknown; items?: unknown };
  if (Array.isArray(obj.data)) return obj.data as Record<string, unknown>[];
  if (Array.isArray(obj.items)) return obj.items as Record<string, unknown>[];
  return [];
}

const TABS: { id: Tab; label: string; permission: string }[] = [
  {
    id: "overview",
    label: "Vue d’ensemble",
    permission: "platform:sales:analytics:read",
  },
  {
    id: "accounts",
    label: "Comptes",
    permission: "platform:sales:accounts:read",
  },
  {
    id: "contacts",
    label: "Contacts",
    permission: "platform:sales:contacts:read",
  },
  { id: "leads", label: "Boîte des prospects", permission: "platform:sales:leads:read" },
  {
    id: "opportunities",
    label: "Opportunités",
    permission: "platform:sales:opportunities:read",
  },
  {
    id: "pipeline",
    label: "Pipeline",
    permission: "platform:sales:opportunities:read",
  },
  {
    id: "activities",
    label: "Activités",
    permission: "platform:sales:activities:manage",
  },
  {
    id: "quotes",
    label: "Devis",
    permission: "platform:sales:quotes:read",
  },
  {
    id: "proposals",
    label: "Propositions",
    permission: "platform:sales:proposals:manage",
  },
  {
    id: "consulting",
    label: "Conseil",
    permission: "platform:sales:assessments:manage",
  },
  {
    id: "dealdesk",
    label: "Deal desk",
    permission: "platform:sales:discounts:request",
  },
  {
    id: "contracts",
    label: "Contrats",
    permission: "platform:sales:contracts:read",
  },
  {
    id: "orders",
    label: "Commandes",
    permission: "platform:sales:orders:manage",
  },
  {
    id: "governance",
    label: "Gouvernance",
    permission: "platform:sales:governance:manage",
  },
  {
    id: "performance",
    label: "Performance",
    permission: "platform:sales:analytics:read",
  },
  { id: "teams", label: "Équipes", permission: "platform:sales:teams:read" },
  {
    id: "partners",
    label: "Partenaires",
    permission: "platform:sales:opportunities:read",
  },
  {
    id: "tasks",
    label: "Tâches",
    permission: "platform:sales:activities:manage",
  },
];

const SALES_SECTION_IDS = TABS.map((t) => t.id) as Tab[];

const SALES_STUDIO_GROUPS: {
  title: string;
  itemIds: Tab[];
}[] = [
  {
    title: "Pipeline",
    itemIds: ["overview", "pipeline", "opportunities", "activities", "tasks"],
  },
  { title: "CRM", itemIds: ["accounts", "contacts", "leads"] },
  {
    title: "Devis et commandes",
    itemIds: ["quotes", "proposals", "dealdesk", "contracts", "orders"],
  },
  { title: "Conseil", itemIds: ["consulting"] },
  { title: "Gouvernance", itemIds: ["governance", "performance"] },
  { title: "Organisation", itemIds: ["teams", "partners"] },
];

export default function EdgeSalesPage() {
  return (
    <Suspense fallback={<EdgeLoadingState label="Chargement de l’espace ventes…" />}>
      <EdgeSalesStudio />
    </Suspense>
  );
}

function EdgeSalesStudio() {
  const { permissions, isLoading: platformLoading, activeVerticalId } =
    useEdgePlatform();
  const queryClient = useQueryClient();
  const [tab, setTab] = useStudioSectionParam<Tab>(
    "overview",
    SALES_SECTION_IDS,
  );
  const [accountForm, setAccountForm] = useState({
    legalName: "",
    tradeName: "",
    country: "",
    emailDomain: "",
    industry: "",
    companySize: "",
  });
  const [contactForm, setContactForm] = useState({
    accountId: "",
    firstName: "",
    lastName: "",
    email: "",
  });
  const [receiveLeadId, setReceiveLeadId] = useState("");
  const [rejectReason, setRejectReason] = useState("NO_FIT");
  const [rejectReasonText, setRejectReasonText] = useState("");
  const [qualifyLeadId, setQualifyLeadId] = useState("");
  const [qualifyForm, setQualifyForm] = useState({
    needConfirmed: true,
    productFit: true,
    decisionCapacity: true,
    budgetIndicative: "",
    decisionTimeline: "",
  });
  const [teamForm, setTeamForm] = useState({ code: "", name: "" });
  const [territoryForm, setTerritoryForm] = useState({
    code: "",
    name: "",
    country: "",
  });
  const [noteForm, setNoteForm] = useState({
    body: "",
    accountId: "",
  });
  const [taskForm, setTaskForm] = useState({
    title: "",
    accountId: "",
    salesLeadId: "",
    priority: "MEDIUM",
    dueAt: "",
  });
  const [oppForm, setOppForm] = useState({
    name: "",
    accountId: "",
    salesLeadId: "",
    productId: "",
    estimatedValue: "",
    currency: "USD",
    needSummary: "",
  });
  const [activityForm, setActivityForm] = useState({
    activityType: "CALL",
    subject: "",
    opportunityId: "",
  });
  const [quoteForm, setQuoteForm] = useState({
    opportunityId: "",
    offerConfigurationId: "",
    planId: "",
    description: "Abonnement au plan",
    quantity: "1",
    unitPrice: "1000",
  });
  const [discountForm, setDiscountForm] = useState({
    opportunityId: "",
    listAmount: "1000",
    requestedAmount: "850",
    justification: "",
  });
  const [contractForm, setContractForm] = useState({
    opportunityId: "",
    contractValue: "",
  });
  const [questionnaireForm, setQuestionnaireForm] = useState({
    code: "",
    name: "",
    status: "ACTIVE",
    productId: "",
    questionsJson: '[{"id":"q1","prompt":"What is the primary need?","type":"text"}]',
  });
  const [amendmentForm, setAmendmentForm] = useState({
    contractId: "",
    summary: "",
    changesJson: "",
    idempotencyKey: "",
  });
  const [orderForm, setOrderForm] = useState({
    contractId: "",
    opportunityId: "",
  });
  const [partnerForm, setPartnerForm] = useState({
    partnerCode: "",
    accountName: "",
    territoryCode: "",
    estimatedMrr: "",
  });
  const [bantForm, setBantForm] = useState({
    budget: true,
    authority: true,
    need: true,
    timeline: false,
  });
  const [leadScoreForm, setLeadScoreForm] = useState({
    fitScore: "70",
    intentScore: "60",
    engagementScore: "50",
    readinessScore: "40",
  });
  const [engineResult, setEngineResult] = useState<string | null>(null);
  const [searchQ, setSearchQ] = useState("");
  const [assessmentActionId, setAssessmentActionId] = useState("");
  const [assessmentFitDecision, setAssessmentFitDecision] = useState("FIT");
  const [amendmentExecuteId, setAmendmentExecuteId] = useState("");
  const [visibilitySubjectType, setVisibilitySubjectType] = useState("ACCOUNT");
  const [visibilitySubjectId, setVisibilitySubjectId] = useState("");
  const [visibilityGranteeAdminId, setVisibilityGranteeAdminId] = useState("");
  const [visibilityAccessLevel, setVisibilityAccessLevel] = useState("READ");
  const [visibilityAssertResult, setVisibilityAssertResult] = useState<
    string | null
  >(null);
  const [handoffRequireContract, setHandoffRequireContract] = useState(true);
  const [handoffOpen, setHandoffOpen] = useState(false);
  const [handoffOrderId, setHandoffOrderId] = useState("");
  const [duplicateSearch, setDuplicateSearch] = useState({
    legalName: "",
    emailDomain: "",
  });
  const [duplicateResult, setDuplicateResult] = useState<string | null>(null);
  const [mergeForm, setMergeForm] = useState({
    survivingAccountId: "",
    mergedAccountId: "",
    reason: "",
  });
  const [quoteInspectId, setQuoteInspectId] = useState("");
  const [quoteTransitionStatus, setQuoteTransitionStatus] = useState("SENT");
  const [orderOpsId, setOrderOpsId] = useState("");
  const [orderToStatus, setOrderToStatus] = useState("FULFILLED");
  const [orderLineForm, setOrderLineForm] = useState({
    description: "Ligne 1",
    quantity: "1",
    unitPrice: "100",
  });
  const [bantOpen, setBantOpen] = useState(false);
  const [leadScoreOpen, setLeadScoreOpen] = useState(false);
  const [newAccountOpen, setNewAccountOpen] = useState(false);
  const [findDuplicatesOpen, setFindDuplicatesOpen] = useState(false);
  const [mergeAccountsOpen, setMergeAccountsOpen] = useState(false);
  const [newContactOpen, setNewContactOpen] = useState(false);
  const [receiveLeadOpen, setReceiveLeadOpen] = useState(false);
  const [qualifyLeadOpen, setQualifyLeadOpen] = useState(false);
  const [newOpportunityOpen, setNewOpportunityOpen] = useState(false);
  const [newTeamOpen, setNewTeamOpen] = useState(false);
  const [newTerritoryOpen, setNewTerritoryOpen] = useState(false);
  const [logActivityOpen, setLogActivityOpen] = useState(false);
  const [addNoteOpen, setAddNoteOpen] = useState(false);
  const [newQuoteOpen, setNewQuoteOpen] = useState(false);
  const [completeAssessmentOpen, setCompleteAssessmentOpen] = useState(false);
  const [grantVisibilityOpen, setGrantVisibilityOpen] = useState(false);
  const [registerPartnerOpen, setRegisterPartnerOpen] = useState(false);
  const [requestDiscountOpen, setRequestDiscountOpen] = useState(false);
  const [newContractOpen, setNewContractOpen] = useState(false);
  const [newQuestionnaireOpen, setNewQuestionnaireOpen] = useState(false);
  const [newAmendmentOpen, setNewAmendmentOpen] = useState(false);
  const [executeAmendmentOpen, setExecuteAmendmentOpen] = useState(false);
  const [newOrderOpen, setNewOrderOpen] = useState(false);
  const [orderLinesOpen, setOrderLinesOpen] = useState(false);
  const [addTaskOpen, setAddTaskOpen] = useState(false);
  const [relationshipForm, setRelationshipForm] = useState({
    fromAccountId: "",
    toAccountId: "",
    relationshipType: "PARENT_OF",
    notes: "",
  });
  const [teamMemberForm, setTeamMemberForm] = useState({
    teamId: "",
    administratorId: "",
    memberRole: "REPRESENTATIVE",
    territoryId: "",
  });
  const [provisioningStatusForm, setProvisioningStatusForm] = useState({
    handoffId: "",
    confirmed: true,
    externalSystem: "",
    externalRef: "",
  });
  const [addRelationshipOpen, setAddRelationshipOpen] = useState(false);
  const [addTeamMemberOpen, setAddTeamMemberOpen] = useState(false);
  const [receiveProvisioningOpen, setReceiveProvisioningOpen] = useState(false);

  const canReadAny = useMemo(
    () =>
      TABS.some((t) => hasEdgePermission(permissions, t.permission)) ||
      hasEdgePermission(permissions, "platform:sales:accounts:read"),
    [permissions],
  );

  const overviewQuery = useQuery({
    queryKey: ["edge", "sales", "overview", activeVerticalId],
    queryFn: () =>
      edgeApi.getSalesOverview({ verticalId: activeVerticalId ?? undefined }),
    enabled: tab === "overview" && canReadAny,
  });

  const accountsQuery = useQuery({
    queryKey: ["edge", "sales", "accounts", activeVerticalId],
    queryFn: () =>
      edgeApi.listSalesAccounts({
        limit: 50,
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled:
      (tab === "accounts" ||
        tab === "contacts" ||
        tab === "opportunities" ||
        tab === "tasks" ||
        addTaskOpen ||
        newOpportunityOpen ||
        addRelationshipOpen ||
        mergeAccountsOpen) &&
      canReadAny,
  });

  const contactsQuery = useQuery({
    queryKey: ["edge", "sales", "contacts", activeVerticalId],
    queryFn: () =>
      edgeApi.listSalesContacts({
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled: tab === "contacts" && canReadAny,
  });

  const leadsQuery = useQuery({
    queryKey: ["edge", "sales", "leads", activeVerticalId],
    queryFn: () =>
      edgeApi.listSalesLeads({
        limit: 50,
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled:
      (tab === "leads" ||
        addTaskOpen ||
        newOpportunityOpen ||
        qualifyLeadOpen) &&
      canReadAny,
  });

  const productsQuery = useQuery({
    queryKey: ["edge", "products", "for-sales-forms", activeVerticalId],
    queryFn: async () => {
      const { data } = await edgeApi.listProducts({
        limit: 100,
        verticalId: activeVerticalId ?? undefined,
      });
      return data ?? [];
    },
    enabled: (newOpportunityOpen || newQuoteOpen) && canReadAny,
    retry: false,
  });

  const plansQuery = useQuery({
    queryKey: ["edge", "commercial", "plans", "for-sales-quote"],
    queryFn: async () => {
      const { data } = await edgeApi.listCommercialPlans();
      return data ?? [];
    },
    enabled: newQuoteOpen && canReadAny,
    retry: false,
  });

  const quoteOffersQuery = useQuery({
    queryKey: [
      "edge",
      "sales",
      "opportunity-offers",
      "for-quote",
      quoteForm.opportunityId,
    ],
    queryFn: () =>
      edgeApi.listSalesOpportunityOffers(quoteForm.opportunityId.trim()),
    enabled:
      newQuoteOpen && Boolean(quoteForm.opportunityId.trim()) && canReadAny,
    retry: false,
  });

  const teamsQuery = useQuery({
    queryKey: ["edge", "sales", "teams"],
    queryFn: () => edgeApi.listSalesTeams(),
    enabled: (tab === "teams" || addTeamMemberOpen) && canReadAny,
  });

  const territoriesQuery = useQuery({
    queryKey: ["edge", "sales", "territories"],
    queryFn: () => edgeApi.listSalesTerritories(),
    enabled: (tab === "teams" || addTeamMemberOpen) && canReadAny,
  });

  const administratorsQuery = useQuery({
    queryKey: ["edge", "administrators", "for-sales-team-member"],
    queryFn: async () => {
      const { data } = await edgeApi.listAdministrators("page=1&limit=100");
      return data ?? [];
    },
    enabled: addTeamMemberOpen && canReadAny,
    retry: false,
  });

  const handoffsQuery = useQuery({
    queryKey: ["edge", "sales", "handoffs"],
    queryFn: async () => {
      const { data } = await edgeApi.listSalesHandoffs({});
      return data;
    },
    enabled:
      (tab === "orders" || receiveProvisioningOpen) && canReadAny,
    retry: false,
  });

  const tasksQuery = useQuery({
    queryKey: ["edge", "sales", "tasks"],
    queryFn: () => edgeApi.listSalesTasks({ status: "OPEN" }),
    enabled: tab === "tasks" && canReadAny,
  });

  const opportunitiesQuery = useQuery({
    queryKey: ["edge", "sales", "opportunities", activeVerticalId],
    queryFn: () =>
      edgeApi.listSalesOpportunities({
        limit: 50,
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled:
      (tab === "opportunities" ||
        tab === "pipeline" ||
        tab === "activities" ||
        tab === "quotes" ||
        tab === "dealdesk" ||
        tab === "contracts" ||
        tab === "orders" ||
        tab === "consulting") &&
      canReadAny,
  });

  const consultingAssessmentsQuery = useQuery({
    queryKey: [
      "edge",
      "sales",
      "consulting-assessments",
      ((opportunitiesQuery.data as { items?: { id: string }[] } | undefined)
        ?.items ?? []
      )
        .map((o) => o.id)
        .join(","),
    ],
    queryFn: async () => {
      const opps =
        (
          opportunitiesQuery.data as
            | { items?: Record<string, unknown>[] }
            | undefined
        )?.items ?? [];
      const merged: { id: string; label: string }[] = [];
      for (const o of opps.slice(0, 25)) {
        const { data } = await edgeApi.listOpportunityAssessments(String(o.id));
        const items = Array.isArray(data)
          ? data
          : ((data as { items?: Record<string, unknown>[] } | undefined)?.items ??
            []);
        for (const a of items) {
          if (!a.id) continue;
          merged.push({
            id: String(a.id),
            label: `${String(o.name ?? o.opportunityNumber ?? o.id).slice(0, 28)} · ${String(a.status ?? "assessment")}`,
          });
        }
      }
      return merged;
    },
    enabled:
      tab === "consulting" &&
      canReadAny &&
      Boolean(
        (
          opportunitiesQuery.data as { items?: unknown[] } | undefined
        )?.items?.length,
      ),
  });

  const pipelineQuery = useQuery({
    queryKey: ["edge", "sales", "pipeline-board"],
    queryFn: () => edgeApi.getSalesPipelineBoard(),
    enabled: tab === "pipeline" && canReadAny,
  });

  const beachheadQuery = useQuery({
    queryKey: ["edge", "sales", "engine-beachhead"],
    queryFn: () => edgeApi.getSalesEngineBeachhead(),
    enabled: tab === "overview" && canReadAny,
  });

  const partnersQuery = useQuery({
    queryKey: ["edge", "sales", "partner-opportunities"],
    queryFn: () => edgeApi.listPartnerOpportunities({ limit: 50 }),
    enabled: tab === "partners" && canReadAny,
  });

  const activitiesQuery = useQuery({
    queryKey: ["edge", "sales", "activities"],
    queryFn: () => edgeApi.listSalesActivities({}),
    enabled: tab === "activities" && canReadAny,
  });

  const quotesQuery = useQuery({
    queryKey: ["edge", "sales", "quotes", activeVerticalId],
    queryFn: () =>
      edgeApi.listSalesQuotes({
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled: tab === "quotes" && canReadAny,
  });

  const discountsQuery = useQuery({
    queryKey: ["edge", "sales", "discounts", activeVerticalId],
    queryFn: () => edgeApi.listSalesDiscountRequests({}),
    enabled: tab === "dealdesk" && canReadAny,
  });

  const contractsQuery = useQuery({
    queryKey: ["edge", "sales", "contracts", activeVerticalId],
    queryFn: () =>
      edgeApi.listSalesContracts({
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled: (tab === "contracts" || tab === "orders") && canReadAny,
  });

  const ordersQuery = useQuery({
    queryKey: ["edge", "sales", "orders", activeVerticalId],
    queryFn: () =>
      edgeApi.listSalesOrders({
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled: tab === "orders" && canReadAny,
  });

  const quoteDetailQuery = useQuery({
    queryKey: ["edge", "sales", "quote", quoteInspectId],
    queryFn: () => edgeApi.getSalesQuote(quoteInspectId.trim()),
    enabled: tab === "quotes" && Boolean(quoteInspectId.trim()) && canReadAny,
  });

  const orderLinesQuery = useQuery({
    queryKey: ["edge", "sales", "order-lines", orderOpsId],
    queryFn: () => edgeApi.listSalesOrderLines(orderOpsId.trim()),
    enabled: tab === "orders" && Boolean(orderOpsId.trim()) && canReadAny,
  });

  const performanceQuery = useQuery({
    queryKey: ["edge", "sales", "performance", activeVerticalId],
    queryFn: () =>
      edgeApi.getSalesPerformance({ verticalId: activeVerticalId ?? undefined }),
    enabled: tab === "performance" && canReadAny,
  });

  const forecastQuery = useQuery({
    queryKey: ["edge", "sales", "forecast", activeVerticalId],
    queryFn: () =>
      edgeApi.getSalesForecast({
        model: "WEIGHTED",
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled: tab === "performance" && canReadAny,
  });

  const searchQuery = useQuery({
    queryKey: ["edge", "sales", "search", searchQ, activeVerticalId],
    queryFn: () =>
      edgeApi.searchSales({
        q: searchQ,
        limit: 20,
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled: searchQ.trim().length >= 2 && canReadAny,
  });

  const proposalsQuery = useQuery({
    queryKey: ["edge", "sales", "proposals"],
    queryFn: () => edgeApi.listSalesProposals(),
    enabled: tab === "proposals" && canReadAny,
  });

  const questionnairesQuery = useQuery({
    queryKey: ["edge", "sales", "questionnaires", activeVerticalId],
    queryFn: () =>
      edgeApi.listSalesQuestionnaires({
        verticalId: activeVerticalId ?? undefined,
      }),
    enabled: tab === "consulting" && canReadAny,
  });

  const approvalsQuery = useQuery({
    queryKey: ["edge", "sales", "approvals"],
    queryFn: () => edgeApi.listSalesApprovals({ status: "PENDING" }),
    enabled: tab === "governance" && canReadAny,
  });

  const createAccount = useMutation({
    mutationFn: () =>
      edgeApi.createSalesAccount({
        legalName: accountForm.legalName,
        tradeName: accountForm.tradeName.trim() || null,
        country: accountForm.country || null,
        emailDomain: accountForm.emailDomain || null,
        industry: accountForm.industry || null,
        companySize: accountForm.companySize || null,
        verticalId: activeVerticalId ?? null,
      }),
    onSuccess: () => {
      setNewAccountOpen(false);
      setAccountForm({
        legalName: "",
        tradeName: "",
        country: "",
        emailDomain: "",
        industry: "",
        companySize: "",
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "accounts"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "overview"],
      });
    },
  });

  const createContact = useMutation({
    mutationFn: () =>
      edgeApi.createSalesContact({
        accountId: contactForm.accountId,
        firstName: contactForm.firstName,
        lastName: contactForm.lastName,
        email: contactForm.email || null,
      }),
    onSuccess: () => {
      setNewContactOpen(false);
      setContactForm({
        accountId: "",
        firstName: "",
        lastName: "",
        email: "",
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "contacts"],
      });
    },
  });

  const receiveLead = useMutation({
    mutationFn: () =>
      edgeApi.receiveSalesLead({ marketingLeadId: receiveLeadId }),
    onSuccess: () => {
      setReceiveLeadOpen(false);
      setReceiveLeadId("");
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "leads"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "overview"],
      });
    },
  });

  const acceptLead = useMutation({
    mutationFn: (id: string) => edgeApi.acceptSalesLead(id),
    onSuccess: () =>
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "leads"],
      }),
  });

  const rejectLead = useMutation({
    mutationFn: (id: string) =>
      edgeApi.rejectSalesLead(id, {
        reasonCode: rejectReason,
        reasonText: rejectReasonText.trim() || undefined,
      }),
    onSuccess: () =>
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "leads"],
      }),
  });

  const qualifyLead = useMutation({
    mutationFn: () =>
      edgeApi.qualifySalesLead(qualifyLeadId, {
        needConfirmed: qualifyForm.needConfirmed,
        productFit: qualifyForm.productFit,
        decisionCapacity: qualifyForm.decisionCapacity,
        budgetIndicative: qualifyForm.budgetIndicative.trim() || null,
        decisionTimeline: qualifyForm.decisionTimeline.trim() || null,
      }),
    onSuccess: () => {
      setQualifyLeadOpen(false);
      setQualifyLeadId("");
      setQualifyForm({
        needConfirmed: true,
        productFit: true,
        decisionCapacity: true,
        budgetIndicative: "",
        decisionTimeline: "",
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "leads"],
      });
    },
  });

  const createTeam = useMutation({
    mutationFn: () =>
      edgeApi.createSalesTeam({
        code: teamForm.code,
        name: teamForm.name,
      }),
    onSuccess: () => {
      setNewTeamOpen(false);
      setTeamForm({ code: "", name: "" });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "teams"],
      });
    },
  });

  const createTerritory = useMutation({
    mutationFn: () =>
      edgeApi.createSalesTerritory({
        code: territoryForm.code,
        name: territoryForm.name,
        country: territoryForm.country || null,
      }),
    onSuccess: () => {
      setNewTerritoryOpen(false);
      setTerritoryForm({ code: "", name: "", country: "" });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "territories"],
      });
    },
  });

  const createNote = useMutation({
    mutationFn: () =>
      edgeApi.createSalesNote({
        body: noteForm.body,
        accountId: noteForm.accountId || null,
      }),
    onSuccess: () => {
      setNoteForm({ body: "", accountId: "" });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "accounts"],
      });
    },
  });

  const createTask = useMutation({
    mutationFn: () =>
      edgeApi.createSalesTask({
        title: taskForm.title,
        accountId: taskForm.accountId.trim() || null,
        salesLeadId: taskForm.salesLeadId.trim() || null,
        priority: taskForm.priority || undefined,
        dueAt: taskForm.dueAt.trim()
          ? new Date(taskForm.dueAt).toISOString()
          : null,
      }),
    onSuccess: () => {
      setAddTaskOpen(false);
      setTaskForm({
        title: "",
        accountId: "",
        salesLeadId: "",
        priority: "MEDIUM",
        dueAt: "",
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "tasks"],
      });
    },
  });

  const completeTask = useMutation({
    mutationFn: (id: string) => edgeApi.completeSalesTask(id),
    onSuccess: () =>
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "tasks"],
      }),
  });

  const decideApproval = useMutation({
    mutationFn: ({
      id,
      decision,
    }: {
      id: string;
      decision: "APPROVED" | "REJECTED" | "CHANGES_REQUESTED";
    }) => edgeApi.decideSalesApproval(id, { decision }),
    onSuccess: () =>
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "approvals"],
      }),
  });

  const transitionOpp = useMutation({
    mutationFn: ({
      id,
      toStageId,
    }: {
      id: string;
      toStageId: string;
    }) => edgeApi.transitionSalesOpportunityStage(id, { toStageId }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "pipeline-board"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "opportunities"],
      });
    },
  });

  const registerPartner = useMutation({
    mutationFn: () =>
      edgeApi.registerPartnerOpportunity({
        partnerCode: partnerForm.partnerCode,
        accountName: partnerForm.accountName,
        territoryCode: partnerForm.territoryCode || null,
        estimatedMrr: partnerForm.estimatedMrr
          ? Number(partnerForm.estimatedMrr)
          : null,
      }),
    onSuccess: () => {
      setRegisterPartnerOpen(false);
      setPartnerForm({
        partnerCode: "",
        accountName: "",
        territoryCode: "",
        estimatedMrr: "",
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "partner-opportunities"],
      });
    },
  });

  const transitionPartner = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      edgeApi.transitionPartnerOpportunity(id, { status }),
    onSuccess: () =>
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "partner-opportunities"],
      }),
  });

  const runBant = useMutation({
    mutationFn: () => edgeApi.evaluateSalesBant(bantForm),
    onSuccess: (res) => {
      const data = (res as { data?: Record<string, unknown> })?.data ?? res;
      setEngineResult(`BANT: ${JSON.stringify(data)}`);
    },
  });

  const runLeadScore = useMutation({
    mutationFn: () =>
      edgeApi.scoreSalesLead({
        fitScore: Number(leadScoreForm.fitScore),
        intentScore: Number(leadScoreForm.intentScore),
        engagementScore: Number(leadScoreForm.engagementScore),
        readinessScore: Number(leadScoreForm.readinessScore),
      }),
    onSuccess: (res) => {
      const data = (res as { data?: Record<string, unknown> })?.data ?? res;
      setEngineResult(`Score du prospect : ${JSON.stringify(data)}`);
    },
  });

  const createOpportunity = useMutation({
    mutationFn: () =>
      edgeApi.createSalesOpportunity({
        name: oppForm.name,
        accountId: oppForm.accountId,
        salesLeadId: oppForm.salesLeadId.trim() || null,
        productId: oppForm.productId.trim() || null,
        estimatedValue: oppForm.estimatedValue
          ? Number(oppForm.estimatedValue)
          : null,
        currency: oppForm.currency.trim() || undefined,
        needSummary: oppForm.needSummary || null,
      }),
    onSuccess: () => {
      setNewOpportunityOpen(false);
      setOppForm({
        name: "",
        accountId: "",
        salesLeadId: "",
        productId: "",
        estimatedValue: "",
        currency: "USD",
        needSummary: "",
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "opportunities"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "pipeline-board"],
      });
    },
  });

  const createActivity = useMutation({
    mutationFn: () =>
      edgeApi.createSalesActivity({
        activityType: activityForm.activityType,
        subject: activityForm.subject,
        opportunityId: activityForm.opportunityId || null,
      }),
    onSuccess: () => {
      setLogActivityOpen(false);
      setActivityForm({ activityType: "CALL", subject: "", opportunityId: "" });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "activities"],
      });
    },
  });

  const createQuote = useMutation({
    mutationFn: () =>
      edgeApi.createSalesQuote({
        opportunityId: quoteForm.opportunityId,
        offerConfigurationId: quoteForm.offerConfigurationId.trim() || null,
        lines: [
          {
            lineNumber: 1,
            description: quoteForm.description,
            quantity: Number(quoteForm.quantity),
            unitPrice: Number(quoteForm.unitPrice),
            planId: quoteForm.planId.trim() || null,
          },
        ],
      }),
    onSuccess: () => {
      setNewQuoteOpen(false);
      setQuoteForm({
        opportunityId: "",
        offerConfigurationId: "",
        planId: "",
        description: "Abonnement au plan",
        quantity: "1",
        unitPrice: "1000",
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "quotes"],
      });
    },
  });

  const createDiscount = useMutation({
    mutationFn: () =>
      edgeApi.createSalesDiscountRequest({
        opportunityId: discountForm.opportunityId,
        listAmount: Number(discountForm.listAmount),
        requestedAmount: Number(discountForm.requestedAmount),
        justification: discountForm.justification,
      }),
    onSuccess: () => {
      setRequestDiscountOpen(false);
      setDiscountForm({
        opportunityId: "",
        listAmount: "1000",
        requestedAmount: "850",
        justification: "",
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "discounts"],
      });
    },
  });

  const createContract = useMutation({
    mutationFn: () =>
      edgeApi.createSalesContract({
        opportunityId: contractForm.opportunityId,
        contractValue: contractForm.contractValue
          ? Number(contractForm.contractValue)
          : null,
      }),
    onSuccess: () => {
      setNewContractOpen(false);
      setContractForm({ opportunityId: "", contractValue: "" });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "contracts"],
      });
    },
  });

  const createQuestionnaire = useMutation({
    mutationFn: () => {
      let questions: unknown[] = [];
      try {
        const parsed = JSON.parse(questionnaireForm.questionsJson || "[]");
        if (!Array.isArray(parsed)) {
          throw new Error("Les questions doivent être un tableau JSON");
        }
        questions = parsed;
      } catch (err) {
        throw new Error(
          err instanceof Error ? err.message : "JSON des questions non valide",
        );
      }
      if (!questions.length) {
        throw new Error("Au moins une question est obligatoire");
      }
      return edgeApi.createSalesQuestionnaire({
        code: questionnaireForm.code.trim(),
        name: questionnaireForm.name.trim(),
        questions,
        status: questionnaireForm.status.trim() || undefined,
        productId: questionnaireForm.productId.trim() || null,
        verticalId: activeVerticalId || null,
      });
    },
    onSuccess: () => {
      setNewQuestionnaireOpen(false);
      setQuestionnaireForm({
        code: "",
        name: "",
        status: "ACTIVE",
        productId: "",
        questionsJson:
          '[{"id":"q1","prompt":"What is the primary need?","type":"text"}]',
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "questionnaires"],
      });
    },
  });

  const createAmendment = useMutation({
    mutationFn: () => {
      let changes: Record<string, unknown> | undefined;
      const raw = amendmentForm.changesJson.trim();
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as unknown;
          if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
            throw new Error("Les modifications doivent être un objet JSON");
          }
          changes = parsed as Record<string, unknown>;
        } catch (err) {
          throw new Error(
            err instanceof Error ? err.message : "JSON des modifications non valide",
          );
        }
      }
      return edgeApi.createSalesContractAmendment(
        amendmentForm.contractId.trim(),
        {
          summary: amendmentForm.summary.trim(),
          changes,
        },
        amendmentForm.idempotencyKey.trim() || undefined,
      );
    },
    onSuccess: () => {
      setNewAmendmentOpen(false);
      setAmendmentForm({
        contractId: "",
        summary: "",
        changesJson: "",
        idempotencyKey: "",
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "contracts"],
      });
    },
  });

  const executeAmendment = useMutation({
    mutationFn: () => edgeApi.executeSalesAmendment(amendmentExecuteId.trim()),
    onSuccess: () => {
      setExecuteAmendmentOpen(false);
      setAmendmentExecuteId("");
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "contracts"],
      });
    },
  });

  const completeAssessment = useMutation({
    mutationFn: () =>
      edgeApi.completeSalesAssessment(assessmentActionId.trim(), {
        fitDecision: assessmentFitDecision,
      }),
    onSuccess: () => {
      setCompleteAssessmentOpen(false);
      setAssessmentActionId("");
    },
  });

  const validateSolutionFit = useMutation({
    mutationFn: () =>
      edgeApi.validateSalesAssessmentSolutionFit(assessmentActionId.trim()),
    onSuccess: () => setAssessmentActionId(""),
  });

  const grantVisibility = useMutation({
    mutationFn: () =>
      edgeApi.grantSalesVisibility({
        subjectType: visibilitySubjectType,
        subjectId: visibilitySubjectId.trim(),
        granteeAdministratorId: visibilityGranteeAdminId.trim() || null,
        accessLevel: visibilityAccessLevel,
      }),
    onSuccess: () => {
      setGrantVisibilityOpen(false);
      setVisibilityGranteeAdminId("");
      setVisibilityAccessLevel("READ");
    },
  });

  const assertVisibility = useMutation({
    mutationFn: () =>
      edgeApi.assertSalesVisibility({
        subjectType: visibilitySubjectType,
        subjectId: visibilitySubjectId.trim(),
      }),
    onSuccess: (res) => {
      setVisibilityAssertResult(JSON.stringify(res ?? {}, null, 2));
    },
  });

  const createOrder = useMutation({
    mutationFn: () =>
      edgeApi.createSalesOrder({
        contractId: orderForm.contractId || null,
        opportunityId: orderForm.opportunityId || null,
      }),
    onSuccess: () => {
      setNewOrderOpen(false);
      setOrderForm({ contractId: "", opportunityId: "" });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "orders"],
      });
    },
  });

  const requestHandoff = useMutation({
    mutationFn: () =>
      edgeApi.requestSalesHandoff(handoffOrderId, {
        requireContract: handoffRequireContract,
      }),
    onSuccess: () => {
      setHandoffOpen(false);
      setHandoffOrderId("");
      setHandoffRequireContract(true);
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "orders"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "handoffs"],
      });
    },
  });

  const addAccountRelationship = useMutation({
    mutationFn: () =>
      edgeApi.addSalesAccountRelationship(relationshipForm.fromAccountId, {
        toAccountId: relationshipForm.toAccountId,
        relationshipType: relationshipForm.relationshipType,
        notes: relationshipForm.notes.trim() || null,
      }),
    onSuccess: () => {
      setAddRelationshipOpen(false);
      setRelationshipForm({
        fromAccountId: "",
        toAccountId: "",
        relationshipType: "PARENT_OF",
        notes: "",
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "accounts"],
      });
    },
  });

  const addTeamMember = useMutation({
    mutationFn: () =>
      edgeApi.addSalesTeamMember(teamMemberForm.teamId, {
        administratorId: teamMemberForm.administratorId,
        memberRole: teamMemberForm.memberRole || undefined,
        territoryId: teamMemberForm.territoryId.trim() || null,
      }),
    onSuccess: () => {
      setAddTeamMemberOpen(false);
      setTeamMemberForm({
        teamId: "",
        administratorId: "",
        memberRole: "REPRESENTATIVE",
        territoryId: "",
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "teams"],
      });
    },
  });

  const receiveProvisioningStatus = useMutation({
    mutationFn: () =>
      edgeApi.receiveSalesProvisioningStatus(
        provisioningStatusForm.handoffId,
        {
          confirmed: provisioningStatusForm.confirmed,
          externalSystem:
            provisioningStatusForm.externalSystem.trim() || undefined,
          externalRef: provisioningStatusForm.externalRef.trim() || null,
        },
      ),
    onSuccess: () => {
      setReceiveProvisioningOpen(false);
      setProvisioningStatusForm({
        handoffId: "",
        confirmed: true,
        externalSystem: "",
        externalRef: "",
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "handoffs"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "orders"],
      });
    },
  });

  const findDuplicates = useMutation({
    mutationFn: () =>
      edgeApi.findSalesAccountDuplicates({
        legalName: duplicateSearch.legalName,
        emailDomain: duplicateSearch.emailDomain || null,
      }),
    onSuccess: (res) =>
      setDuplicateResult(JSON.stringify(res ?? {}, null, 2)),
  });

  const mergeAccounts = useMutation({
    mutationFn: () =>
      edgeApi.mergeSalesAccounts({
        survivingAccountId: mergeForm.survivingAccountId,
        mergedAccountId: mergeForm.mergedAccountId,
        reason: mergeForm.reason,
      }),
    onSuccess: () => {
      setMergeAccountsOpen(false);
      setMergeForm({ survivingAccountId: "", mergedAccountId: "", reason: "" });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "accounts"],
      });
    },
  });

  const transitionQuote = useMutation({
    mutationFn: () =>
      edgeApi.transitionSalesQuote(quoteInspectId.trim(), {
        toStatus: quoteTransitionStatus,
      }),
    onSuccess: () => {
      void quoteDetailQuery.refetch();
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "quotes"],
      });
    },
  });

  const transitionOrder = useMutation({
    mutationFn: () =>
      edgeApi.transitionSalesOrder(orderOpsId.trim(), {
        toStatus: orderToStatus,
      }),
    onSuccess: () =>
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "orders"],
      }),
  });

  const setOrderLines = useMutation({
    mutationFn: () =>
      edgeApi.setSalesOrderLines(orderOpsId.trim(), {
        lines: [
          {
            lineNumber: 1,
            description: orderLineForm.description,
            quantity: Number(orderLineForm.quantity),
            unitPrice: Number(orderLineForm.unitPrice),
          },
        ],
      }),
    onSuccess: () => {
      setOrderLinesOpen(false);
      void orderLinesQuery.refetch();
    },
  });

  const opportunityPickOptions = useMemo(
    () =>
      (
        (
          opportunitiesQuery.data as
            | { items?: Record<string, unknown>[] }
            | undefined
        )?.items ?? []
      ).map((o) => ({
        id: String(o.id),
        label: `${String(o.name)} · ${String(o.opportunityNumber ?? o.id).slice(0, 8)}`,
      })),
    [opportunitiesQuery.data],
  );

  const accountPickOptions = useMemo(
    () =>
      (
        (
          accountsQuery.data as
            | { items?: Record<string, unknown>[] }
            | undefined
        )?.items ?? []
      ).map((a) => ({
        id: String(a.id),
        label: `${String(a.legalName)} · ${String(a.accountNumber ?? a.id).slice(0, 12)}`,
      })),
    [accountsQuery.data],
  );

  const teamPickOptions = useMemo(
    () =>
      asRecordList(teamsQuery.data).map((t) => ({
        id: String(t.id),
        label: `${String(t.name ?? t.code ?? t.id)} · ${String(t.code ?? "").slice(0, 12)}`,
      })),
    [teamsQuery.data],
  );

  const territoryPickOptions = useMemo(
    () =>
      asRecordList(territoriesQuery.data).map((t) => ({
        id: String(t.id),
        label: `${String(t.name ?? t.code ?? t.id)} · ${String(t.code ?? "").slice(0, 12)}`,
      })),
    [territoriesQuery.data],
  );

  const administratorPickOptions = useMemo(
    () =>
      (administratorsQuery.data ?? []).map((a) => ({
        id: a.id,
        label: `${a.displayName ?? a.email ?? a.id} · ${a.email ?? a.id.slice(0, 8)}`,
      })),
    [administratorsQuery.data],
  );

  const handoffPickOptions = useMemo(() => {
    const items = asRecordList(handoffsQuery.data);
    return items
      .map((h) => {
        const id = String(h.id ?? "").trim();
        if (!id) return null;
        return {
          id,
          label: `${String(h.handoffNumber ?? id).slice(0, 16)} · ${String(h.status ?? "handoff")}`,
        };
      })
      .filter((o): o is { id: string; label: string } => Boolean(o));
  }, [handoffsQuery.data]);

  const marketingLeadPickOptions = useMemo(() => {
    const items =
      (leadsQuery.data as { items?: Record<string, unknown>[] } | undefined)
        ?.items ?? [];
    const ids = new Set<string>();
    for (const l of items) {
      const mid = String(l.marketingLeadId ?? "").trim();
      if (mid && mid !== "undefined" && mid !== "null") ids.add(mid);
    }
    return [...ids].map((id) => ({
      id,
      label: `${id.slice(0, 8)}… · prospect marketing`,
    }));
  }, [leadsQuery.data]);

  const salesLeadPickOptions = useMemo(() => {
    const items =
      (leadsQuery.data as { items?: Record<string, unknown>[] } | undefined)
        ?.items ?? [];
    return items
      .map((l) => {
        const id = String(l.id ?? "").trim();
        if (!id) return null;
        return {
          id,
          label: `Prospect ${id.slice(0, 8)}… · ${String(l.status ?? "lead")}`,
        };
      })
      .filter((o): o is { id: string; label: string } => Boolean(o));
  }, [leadsQuery.data]);

  const productPickOptions = useMemo(
    () =>
      (productsQuery.data ?? []).map((p) => ({
        id: p.id,
        label: `${p.code ?? p.slug ?? p.id} — ${p.name ?? p.id}`,
      })),
    [productsQuery.data],
  );

  const planPickOptions = useMemo(
    () =>
      (plansQuery.data ?? []).map((plan) => ({
        id: plan.id,
        label: `${plan.code ?? plan.id} — ${plan.name ?? plan.id}`,
      })),
    [plansQuery.data],
  );

  const offerPickOptions = useMemo(() => {
    const raw = quoteOffersQuery.data as
      | { data?: unknown; items?: unknown }
      | unknown[]
      | undefined;
    const items = Array.isArray(raw)
      ? raw
      : Array.isArray((raw as { data?: unknown })?.data)
        ? ((raw as { data: unknown[] }).data)
        : Array.isArray((raw as { items?: unknown })?.items)
          ? ((raw as { items: unknown[] }).items)
          : [];
    return (items as Record<string, unknown>[])
      .map((o) => {
        const id = String(o.id ?? o.offerConfigurationId ?? "").trim();
        if (!id) return null;
        return {
          id,
          label: `${String(o.name ?? o.code ?? id).slice(0, 36)} · offre`,
        };
      })
      .filter((o): o is { id: string; label: string } => Boolean(o));
  }, [quoteOffersQuery.data]);

  const contractPickOptions = useMemo(
    () =>
      (
        (
          contractsQuery.data as
            | { items?: Record<string, unknown>[] }
            | undefined
        )?.items ??
        (Array.isArray(contractsQuery.data)
          ? (contractsQuery.data as Record<string, unknown>[])
          : [])
      ).map((c) => ({
        id: String(c.id),
        label: `${String(c.contractNumber ?? c.id).slice(0, 16)} · ${String(c.status ?? "")}`,
      })),
    [contractsQuery.data],
  );

  const amendmentPickOptions = useMemo(() => {
    const items =
      (
        contractsQuery.data as
          | { items?: Record<string, unknown>[] }
          | undefined
      )?.items ??
      (Array.isArray(contractsQuery.data)
        ? (contractsQuery.data as Record<string, unknown>[])
        : []);
    const out: { id: string; label: string }[] = [];
    for (const c of items) {
      const amds = c.amendments;
      if (!Array.isArray(amds)) continue;
      for (const a of amds as Record<string, unknown>[]) {
        if (!a.id) continue;
        out.push({
          id: String(a.id),
          label: `${String(c.contractNumber ?? "contract").slice(0, 12)} · ${String(a.status ?? a.id).slice(0, 12)}`,
        });
      }
    }
    return out;
  }, [contractsQuery.data]);

  const assessmentPickOptions = consultingAssessmentsQuery.data ?? [];

  const visibilitySubjectPickOptions = useMemo(() => {
    const t = visibilitySubjectType.trim().toUpperCase();
    if (t === "ACCOUNT") return accountPickOptions;
    if (t === "OPPORTUNITY") return opportunityPickOptions;
    return [];
  }, [visibilitySubjectType, accountPickOptions, opportunityPickOptions]);

  // Hooks must run before any conditional early return (rules-of-hooks).
  const studioGroups: StudioSectionGroup[] = useMemo(() => {
    return SALES_STUDIO_GROUPS.map((g) => ({
      title: g.title,
      items: g.itemIds
        .map((id) => TABS.find((t) => t.id === id))
        .filter((t): t is (typeof TABS)[number] => Boolean(t))
        .filter((t) => hasEdgePermission(permissions, t.permission))
        .map((t) => ({ id: t.id, label: t.label })),
    })).filter((g) => g.items.length > 0);
  }, [permissions]);

  if (platformLoading) return <EdgeLoadingState label="Chargement des ventes…" />;
  if (!canReadAny) return <EdgeForbiddenState />;

  const accounts = (accountsQuery.data as { items?: unknown[] } | undefined)
    ?.items;
  const contacts = (contactsQuery.data as { items?: unknown[] } | undefined)
    ?.items;
  const leads = (leadsQuery.data as { items?: unknown[] } | undefined)?.items;
  const opportunities = (
    opportunitiesQuery.data as { items?: unknown[] } | undefined
  )?.items;
  const pipelineBoard = pipelineQuery.data as
    | {
        pipeline?: { name?: string };
        board?: {
          stage: { id: string; name: string; code: string };
          opportunities: Record<string, unknown>[];
        }[];
      }
    | undefined;
  const teams = (teamsQuery.data as unknown[] | undefined) ?? [];
  const territories = (territoriesQuery.data as unknown[] | undefined) ?? [];
  const tasks = (tasksQuery.data as unknown[] | undefined) ?? [];
  const activities = (activitiesQuery.data as unknown[] | undefined) ?? [];
  const quotes = (quotesQuery.data as unknown[] | undefined) ?? [];
  const discounts = (discountsQuery.data as unknown[] | undefined) ?? [];
  const contracts = (contractsQuery.data as unknown[] | undefined) ?? [];
  const orders = (ordersQuery.data as unknown[] | undefined) ?? [];
  const partnerItems =
    (
      partnersQuery.data as
        | { data?: { items?: unknown[] }; items?: unknown[] }
        | undefined
    )?.data?.items ??
    (partnersQuery.data as { items?: unknown[] } | undefined)?.items ??
    (Array.isArray(partnersQuery.data) ? partnersQuery.data : []) ??
    [];
  const beachhead = beachheadQuery.data as
    | { data?: { pipeline?: unknown[]; lostReasons?: unknown[] } }
    | { pipeline?: unknown[]; lostReasons?: unknown[] }
    | undefined;
  const beachheadData =
    (beachhead as { data?: { pipeline?: unknown[] } })?.data ?? beachhead;
  const boardColumns = pipelineBoard?.board ?? [];
  const boardUsable =
    boardColumns.length > 0 &&
    boardColumns.some(
      (col) => Array.isArray(col.opportunities) && col.stage?.id,
    );
  const allBoardStages = boardColumns.map((col) => col.stage);
  const performanceEnvelope = performanceQuery.data as
    | (Record<string, unknown> & { data?: Record<string, unknown> })
    | undefined;
  const performance =
    performanceEnvelope?.data && typeof performanceEnvelope.data === "object"
      ? performanceEnvelope.data
      : performanceEnvelope;
  const forecastEnvelope = forecastQuery.data as
    | ({
        amount?: number;
        currency?: string;
        opportunityCount?: number;
      } & {
        data?: {
          amount?: number;
          currency?: string;
          opportunityCount?: number;
        };
      })
    | undefined;
  const forecast = forecastEnvelope?.data ?? forecastEnvelope;
  const overviewRaw = overviewQuery.data as
    | {
        accountsTotal?: number;
        leadsTotal?: number;
        openTasks?: number;
        inboxPending?: number;
        note?: string;
        dataQuality?: string;
        data?: {
          accountsTotal?: number;
          leadsTotal?: number;
          openTasks?: number;
          inboxPending?: number;
          note?: string;
          dataQuality?: string;
        };
      }
    | undefined;
  const overview = overviewRaw?.data ?? overviewRaw;

  return (
    <EdgeStudioShell
      title="Espace ventes"
      domainLabel="Ventes"
      description="Comptes, pipeline, devis, deal desk, contrats, commandes et passage au provisionnement."
      groups={studioGroups}
      section={tab}
      onSectionChange={(id) => setTab(id as Tab)}
      actions={
        <input
          className={fieldControlClass + " min-w-[14rem]"}
          placeholder="Rechercher comptes, contacts, opportunités…"
          value={searchQ}
          onChange={(e) => setSearchQ(e.target.value)}
          aria-label="Recherche commerciale globale"
        />
      }
    >
      {searchQ.trim().length >= 2 ? (
        <ul className="max-h-48 overflow-auto rounded-[var(--radius-md)] border border-[var(--border)] type-sm">
          {searchQuery.isLoading ? (
            <li className="p-3 text-[var(--text-muted)]">Recherche…</li>
          ) : !((searchQuery.data?.data as unknown[] | undefined) ?? []).length ? (
            <li className="p-3 text-[var(--text-muted)]">Aucun résultat</li>
          ) : (
            (
              (searchQuery.data?.data as Record<string, unknown>[] | undefined) ??
              []
            ).map((hit) => (
              <li
                key={`${String(hit.entityType)}-${String(hit.id)}`}
                className="border-b border-[var(--border)] p-3 last:border-0"
              >
                <span className="font-medium">{String(hit.title)}</span>
                <span className="ml-2 type-xs text-[var(--text-muted)]">
                  {String(hit.entityType)} · {String(hit.subtitle ?? "")}
                </span>
              </li>
            ))
          )}
        </ul>
      ) : null}

      {tab === "overview" ? (
        overviewQuery.isLoading ? (
          <EdgeLoadingState label="Chargement de la vue d’ensemble…" />
        ) : overviewQuery.isError ? (
          <EdgeErrorState
            description={
              overviewQuery.error instanceof Error
                ? overviewQuery.error.message
                : "Impossible de charger la vue d’ensemble"
            }
            onRetry={() => void overviewQuery.refetch()}
          />
        ) : (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <MetricCard
                label="Comptes"
                value={
                  overview?.accountsTotal != null
                    ? overview.accountsTotal
                    : "Indisponible"
                }
              />
              <MetricCard
                label="Prospects commerciaux"
                value={
                  overview?.leadsTotal != null
                    ? overview.leadsTotal
                    : "Indisponible"
                }
              />
              <MetricCard
                label="En attente dans la boîte"
                value={
                  overview?.inboxPending != null
                    ? overview.inboxPending
                    : "Indisponible"
                }
              />
              <MetricCard
                label="Tâches ouvertes"
                value={
                  overview?.openTasks != null
                    ? overview.openTasks
                    : "Indisponible"
                }
              />
              <p className="sm:col-span-2 lg:col-span-4 text-sm text-muted-foreground">
                {overview?.note}{" "}
                <Badge tone="default">
                  {overview?.dataQuality ?? "PARTIAL"}
                </Badge>
              </p>
            </div>

            <section className="space-y-3 rounded-xl border border-border/70 p-4">
              <h2 className="text-sm font-medium">Moteur commercial</h2>
              <p className="text-xs text-muted-foreground">
                Étapes de lancement :{" "}
                {(
                  (beachheadData as { pipeline?: { code?: string }[] })
                    ?.pipeline ?? []
                )
                  .map((s) => s.code)
                  .filter(Boolean)
                  .join(" → ") || "—"}
              </p>
              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-2 rounded-lg border border-border/50 p-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    BANT
                  </p>
                  <Button
                    size="sm"
                    data-testid="bant-open"
                    onClick={() => {
                      setEngineResult(null);
                      setBantOpen(true);
                    }}
                  >
                    Évaluer BANT
                  </Button>
                </div>
                <div className="grid gap-2 rounded-lg border border-border/50 p-3 sm:grid-cols-2">
                  <p className="sm:col-span-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Score du prospect
                  </p>
                  <div className="sm:col-span-2">
                    <Button
                      size="sm"
                      data-testid="lead-score-open"
                      onClick={() => {
                        setEngineResult(null);
                        setLeadScoreOpen(true);
                      }}
                    >
                      Noter le prospect
                    </Button>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )
      ) : null}

      {tab === "accounts" ? (
        <EdgePermissionGate permission="platform:sales:accounts:read">
          <section className="space-y-4">
            <EdgeCustomersModule embedded />
            <EdgePermissionGate permission="platform:sales:accounts:update">
              <div className="grid gap-4 rounded-xl border border-border/70 p-4 lg:grid-cols-3">
                <div className="space-y-3">
                  <h2 className="text-sm font-medium">Trouver les doublons</h2>
                  <Button
                    size="sm"
                    data-testid="find-duplicates-open"
                    onClick={() => {
                      setDuplicateResult(null);
                      setFindDuplicatesOpen(true);
                    }}
                  >
                    Rechercher des doublons
                  </Button>
                </div>
                <div className="space-y-3">
                  <h2 className="text-sm font-medium">Fusionner des comptes</h2>
                  <Button
                    size="sm"
                    data-testid="merge-accounts-open"
                    onClick={() => setMergeAccountsOpen(true)}
                  >
                    Fusionner
                  </Button>
                </div>
                <div className="space-y-3">
                  <h2 className="text-sm font-medium">Relation entre comptes</h2>
                  <Button
                    size="sm"
                    data-testid="add-relationship-open"
                    onClick={() => {
                      addAccountRelationship.reset();
                      setAddRelationshipOpen(true);
                    }}
                  >
                    Ajouter une relation
                  </Button>
                </div>
              </div>
            </EdgePermissionGate>
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "contacts" ? (
        <EdgePermissionGate permission="platform:sales:contacts:read">
          <section className="space-y-4">
            <EdgePermissionGate permission="platform:sales:contacts:manage">
              <div className="grid gap-3 rounded-xl border border-border/70 p-4 sm:grid-cols-2">
                <h2 className="sm:col-span-2 text-sm font-medium">
                  Nouveau contact
                </h2>
                <div className="sm:col-span-2">
                  <Button
                    size="sm"
                    data-testid="new-contact-open"
                    onClick={() => setNewContactOpen(true)}
                  >
                    Créer un contact
                  </Button>
                </div>
              </div>
            </EdgePermissionGate>
            {contactsQuery.isLoading ? (
              <EdgeLoadingState label="Chargement des contacts…" />
            ) : !contacts?.length ? (
              <EdgeEmptyState title="Aucun contact pour l’instant" />
            ) : (
              <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
                {(contacts as Record<string, unknown>[]).map((c) => (
                  <li key={String(c.id)} className="p-4">
                    <p className="font-medium">
                      {String(c.firstName)} {String(c.lastName)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {String(c.stakeholderType)} ·{" "}
                      {String(c.emailNormalized ?? "—")}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "leads" ? (
        <EdgePermissionGate permission="platform:sales:leads:read">
          <section className="space-y-4">
            <EdgePermissionGate permission="platform:sales:leads:accept">
              <div className="flex flex-wrap items-end gap-3 rounded-xl border border-border/70 p-4">
                <Button
                  size="sm"
                  data-testid="receive-lead-open"
                  onClick={() => {
                    receiveLead.reset();
                    setReceiveLeadOpen(true);
                  }}
                >
                  Recevoir dans la boîte
                </Button>
              </div>
            </EdgePermissionGate>

            <div className="flex flex-wrap items-end gap-3">
              <Field label="Code du motif de rejet">
                <Input
                  className="max-w-xs"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="NO_FIT"
                />
              </Field>
              <Field label="Texte du motif de rejet">
                <Input
                  className="min-w-[16rem] max-w-md"
                  value={rejectReasonText}
                  onChange={(e) => setRejectReasonText(e.target.value)}
                  placeholder="Explication facultative"
                />
              </Field>
            </div>

            {leadsQuery.isLoading ? (
              <EdgeLoadingState label="Chargement de la boîte des prospects…" />
            ) : !leads?.length ? (
              <EdgeEmptyState title="La boîte des prospects commerciaux est vide" />
            ) : (
              <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
                {(leads as Record<string, unknown>[]).map((l) => (
                  <li
                    key={String(l.id)}
                    className="flex flex-wrap items-center gap-3 p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm">
                        Prospect {String(l.id).slice(0, 8)}…
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Marketing {String(l.marketingLeadId).slice(0, 8)}… ·{" "}
                        {String(l.salesPriority)}
                      </p>
                    </div>
                    <Badge tone="default">{String(l.status)}</Badge>
                    <EdgePermissionGate permission="platform:sales:leads:accept">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={acceptLead.isPending}
                        onClick={() => acceptLead.mutate(String(l.id))}
                      >
                        Accepter
                      </Button>
                    </EdgePermissionGate>
                    <EdgePermissionGate permission="platform:sales:leads:reject">
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={rejectLead.isPending}
                        onClick={() => rejectLead.mutate(String(l.id))}
                      >
                        Rejeter
                      </Button>
                    </EdgePermissionGate>
                    <EdgePermissionGate permission="platform:sales:leads:qualify">
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={qualifyLead.isPending}
                        onClick={() => {
                          qualifyLead.reset();
                          setQualifyLeadId(String(l.id));
                          setQualifyForm({
                            needConfirmed: true,
                            productFit: true,
                            decisionCapacity: true,
                            budgetIndicative: "",
                            decisionTimeline: "",
                          });
                          setQualifyLeadOpen(true);
                        }}
                      >
                        Qualifier
                      </Button>
                    </EdgePermissionGate>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "opportunities" ? (
        <EdgePermissionGate permission="platform:sales:opportunities:read">
          <section className="space-y-4">
            <EdgePermissionGate permission="platform:sales:opportunities:create">
              <div className="grid gap-3 rounded-xl border border-border/70 p-4 sm:grid-cols-2">
                <h2 className="sm:col-span-2 text-sm font-medium">
                  Nouvelle opportunité
                </h2>
                <div className="sm:col-span-2">
                  <Button
                    size="sm"
                    data-testid="new-opportunity-open"
                    onClick={() => {
                      createOpportunity.reset();
                      setNewOpportunityOpen(true);
                    }}
                  >
                    Créer une opportunité
                  </Button>
                </div>
              </div>
            </EdgePermissionGate>
            {opportunitiesQuery.isLoading ? (
              <EdgeLoadingState label="Chargement des opportunités…" />
            ) : !opportunities?.length ? (
              <EdgeEmptyState title="Aucune opportunité pour l’instant" />
            ) : (
              <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
                {(opportunities as Record<string, unknown>[]).map((o) => (
                  <li key={String(o.id)} className="flex flex-wrap gap-3 p-4">
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/edge/sales/opportunities/${String(o.id)}`}
                        className="font-medium hover:underline"
                      >
                        {String(o.name)}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {String(o.opportunityNumber)} ·{" "}
                        {String(o.estimatedValue ?? "—")} {String(o.currency)}
                      </p>
                    </div>
                    <Badge tone="default">{String(o.status)}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "pipeline" ? (
        <EdgePermissionGate permission="platform:sales:opportunities:read">
          <section className="space-y-4">
            {pipelineQuery.isLoading ? (
              <EdgeLoadingState label="Chargement du pipeline…" />
            ) : pipelineQuery.isError &&
              (pipelineQuery.error as EdgeApiError)?.status === 404 ? (
              <EdgeEmptyState
                title="Aucun pipeline commercial actif"
                description="Le pipeline par défaut et ses étapes sont absents de la base. Sans lui, aucune opportunité ne peut être créée ni avancer d’étape. Un administrateur plateforme doit le rétablir."
              />
            ) : pipelineQuery.isError ? (
              <EdgeErrorState
                error={pipelineQuery.error}
                onRetry={() => void pipelineQuery.refetch()}
              />
            ) : boardUsable ? (
              <>
                <p className="text-sm text-muted-foreground">
                  {pipelineBoard?.pipeline?.name ?? "Pipeline"} — les changements d’étape sont validés côté serveur ; Gagné est soumis à conditions.
                </p>
                {transitionOpp.isError ? (
                  <p className="text-sm text-destructive">
                    {(transitionOpp.error as EdgeApiError)?.message ??
                      "Le changement d’étape a échoué"}
                  </p>
                ) : null}
                <div className="flex gap-3 overflow-x-auto pb-2">
                  {boardColumns.map((col) => (
                    <div
                      key={col.stage.id}
                      className="w-72 shrink-0 rounded-xl border border-border/70 bg-[var(--surface-muted)]/40 p-3"
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                          {col.stage.name}
                        </p>
                        <Badge tone="default">
                          {col.opportunities.length}
                        </Badge>
                      </div>
                      <ul className="space-y-2">
                        {col.opportunities.map((o) => (
                          <li
                            key={String(o.id)}
                            className="space-y-2 rounded-lg border border-border/60 bg-[var(--surface)] p-2 text-sm"
                          >
                            <Link
                              href={`/edge/sales/opportunities/${String(o.id)}`}
                              className="font-medium hover:underline"
                            >
                              {String(o.name)}
                            </Link>
                            <p className="text-xs text-muted-foreground">
                              {String(o.estimatedValue ?? "—")}{" "}
                              {String(o.currency ?? "")}
                            </p>
                            <EdgePermissionGate permission="platform:sales:opportunities:update">
                              <Select
                                className="text-xs"
                                defaultValue=""
                                disabled={transitionOpp.isPending}
                                onChange={(e) => {
                                  const toStageId = e.target.value;
                                  if (!toStageId) return;
                                  transitionOpp.mutate({
                                    id: String(o.id),
                                    toStageId,
                                  });
                                }}
                              >
                                <option value="">Déplacer vers…</option>
                                {allBoardStages
                                  .filter((s) => s.id !== col.stage.id)
                                  .map((s) => (
                                    <option key={s.id} value={s.id}>
                                      {s.name}
                                    </option>
                                  ))}
                              </Select>
                            </EdgePermissionGate>
                          </li>
                        ))}
                        {!col.opportunities.length ? (
                          <li className="text-xs text-muted-foreground">
                            Vide
                          </li>
                        ) : null}
                      </ul>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">
                  Tableau du pipeline indisponible — affichage de la liste des opportunités. Ouvrez une opportunité pour changer d’étape.
                </p>
                {opportunitiesQuery.isLoading ? (
                  <EdgeLoadingState label="Chargement des opportunités…" />
                ) : !opportunities?.length ? (
                  <EdgeEmptyState title="Aucune opportunité dans le pipeline" />
                ) : (
                  <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
                    {(opportunities as Record<string, unknown>[]).map((o) => (
                      <li
                        key={String(o.id)}
                        className="flex flex-wrap items-center gap-3 p-4"
                      >
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/edge/sales/opportunities/${String(o.id)}`}
                            className="font-medium hover:underline"
                          >
                            {String(o.name)}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            {String(o.opportunityNumber)} · étape{" "}
                            {String(o.stageId ?? "—").slice(0, 8)}
                          </p>
                        </div>
                        <Badge tone="default">{String(o.status)}</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "teams" ? (
        <EdgePermissionGate permission="platform:sales:teams:read">
          <section className="space-y-6">
            <div className="space-y-4">
              <h2 className="text-sm font-medium">Équipes</h2>
              <EdgePermissionGate permission="platform:sales:teams:manage">
                <div className="flex flex-wrap gap-3 rounded-xl border border-border/70 p-4">
                  <Button
                    size="sm"
                    data-testid="new-team-open"
                    onClick={() => setNewTeamOpen(true)}
                  >
                    Créer une équipe
                  </Button>
                  <Button
                    size="sm"
                    data-testid="add-team-member-open"
                    onClick={() => {
                      addTeamMember.reset();
                      setAddTeamMemberOpen(true);
                    }}
                  >
                    Ajouter un membre à l’équipe
                  </Button>
                </div>
              </EdgePermissionGate>
              {!teams.length ? (
                <EdgeEmptyState title="Aucune équipe commerciale pour l’instant" />
              ) : (
                <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
                  {(teams as Record<string, unknown>[]).map((t) => (
                    <li key={String(t.id)} className="p-4">
                      <p className="font-medium">{String(t.name)}</p>
                      <p className="text-xs text-muted-foreground">
                        {String(t.code)} · {String(t.status)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-4">
              <h2 className="text-sm font-medium">Territoires</h2>
              <EdgePermissionGate permission="platform:sales:teams:manage">
                <div className="flex flex-wrap gap-3 rounded-xl border border-border/70 p-4">
                  <Button
                    size="sm"
                    data-testid="new-territory-open"
                    onClick={() => setNewTerritoryOpen(true)}
                  >
                    Créer un territoire
                  </Button>
                </div>
              </EdgePermissionGate>
              {territoriesQuery.isLoading ? (
                <EdgeLoadingState label="Chargement des territoires…" />
              ) : !territories.length ? (
                <EdgeEmptyState title="Aucun territoire pour l’instant" />
              ) : (
                <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
                  {(territories as Record<string, unknown>[]).map((t) => (
                    <li key={String(t.id)} className="p-4">
                      <p className="font-medium">{String(t.name)}</p>
                      <p className="text-xs text-muted-foreground">
                        {String(t.code)} · {String(t.territoryType ?? "—")} ·{" "}
                        {String(t.country ?? "—")}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "activities" ? (
        <EdgePermissionGate permission="platform:sales:activities:manage">
          <section className="space-y-6">
            <div className="grid gap-3 rounded-xl border border-border/70 p-4 md:grid-cols-4">
              <Button
                size="sm"
                data-testid="log-activity-open"
                onClick={() => setLogActivityOpen(true)}
              >
                Consigner une activité
              </Button>
            </div>

            <div className="grid gap-3 rounded-xl border border-border/70 p-4 md:grid-cols-3">
              <h2 className="md:col-span-3 text-sm font-medium">Ajouter une note</h2>
              <div className="md:col-span-3">
                <Button
                  size="sm"
                  data-testid="add-note-open"
                  onClick={() => {
                    createNote.reset();
                    setAddNoteOpen(true);
                  }}
                >
                  Enregistrer la note
                </Button>
              </div>
            </div>

            {activitiesQuery.isLoading ? (
              <EdgeLoadingState label="Chargement des activités…" />
            ) : !activities.length ? (
              <EdgeEmptyState title="Aucune activité pour l’instant" />
            ) : (
              <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
                {(activities as Record<string, unknown>[]).map((a) => (
                  <li key={String(a.id)} className="p-4">
                    <p className="font-medium">{String(a.subject)}</p>
                    <p className="text-xs text-muted-foreground">
                      {String(a.activityType)} · {String(a.status)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "quotes" ? (
        <EdgePermissionGate permission="platform:sales:quotes:read">
          <section className="space-y-4">
            <EdgePermissionGate permission="platform:sales:quotes:create">
              <div className="grid gap-3 rounded-xl border border-border/70 p-4 md:grid-cols-5">
                <Button
                  size="sm"
                  data-testid="new-quote-open"
                  onClick={() => setNewQuoteOpen(true)}
                >
                  Créer un devis
                </Button>
              </div>
            </EdgePermissionGate>
            {quotesQuery.isLoading ? (
              <EdgeLoadingState label="Chargement des devis…" />
            ) : !quotes.length ? (
              <EdgeEmptyState title="Aucun devis pour l’instant" />
            ) : (
              <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
                {(quotes as Record<string, unknown>[]).map((q) => (
                  <li
                    key={String(q.id)}
                    className="flex items-center justify-between gap-3 p-4"
                  >
                    <div>
                      <p className="font-medium">{String(q.quoteNumber)}</p>
                      <p className="text-xs text-muted-foreground">
                        {String(q.totalAmount)} {String(q.currency)} ·{" "}
                        {String(q.status)} · v{String(q.currentVersion)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{String(q.status)}</Badge>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setQuoteInspectId(String(q.id))}
                      >
                        Détail
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {quoteInspectId ? (
              <div className="space-y-3 rounded-xl border border-border/70 p-4">
                <h2 className="text-sm font-medium">Détail du devis</h2>
                {quoteDetailQuery.isLoading ? (
                  <EdgeLoadingState label="Chargement du devis…" />
                ) : quoteDetailQuery.isError ? (
                  <EdgeErrorState
                    error={quoteDetailQuery.error}
                    onRetry={() => void quoteDetailQuery.refetch()}
                  />
                ) : (
                  <pre className="max-h-48 overflow-auto rounded-lg bg-muted/30 p-3 text-xs">
                    {JSON.stringify(quoteDetailQuery.data, null, 2)}
                  </pre>
                )}
                <EdgePermissionGate permission="platform:sales:quotes:manage">
                  <div className="flex flex-wrap items-end gap-3">
                    <Select
                      value={quoteTransitionStatus}
                      onChange={(e) => setQuoteTransitionStatus(e.target.value)}
                    >
                      <option value="SENT">SENT</option>
                      <option value="ACCEPTED">ACCEPTED</option>
                      <option value="REJECTED">REJECTED</option>
                      <option value="EXPIRED">EXPIRED</option>
                    </Select>
                    <Button
                      disabled={transitionQuote.isPending}
                      onClick={() => transitionQuote.mutate()}
                    >
                      Changer le statut du devis
                    </Button>
                  </div>
                </EdgePermissionGate>
              </div>
            ) : null}
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "proposals" ? (
        <EdgePermissionGate permission="platform:sales:proposals:manage">
          <section className="space-y-4">
            {proposalsQuery.isLoading ? (
              <EdgeLoadingState label="Chargement des propositions…" />
            ) : !asRecordList(proposalsQuery.data).length ? (
              <EdgeEmptyState title="Aucune proposition pour l’instant" />
            ) : (
              <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
                {asRecordList(proposalsQuery.data).map(
                  (p) => (
                    <li
                      key={String(p.id)}
                      className="flex items-center justify-between gap-3 p-4"
                    >
                      <div>
                        <p className="font-medium">{String(p.title)}</p>
                        <p className="text-xs text-muted-foreground">
                          {String(p.proposalNumber)} · {String(p.status)}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          void edgeApi.generateSalesProposalDocument(String(p.id))
                        }
                      >
                        PDF
                      </Button>
                    </li>
                  ),
                )}
              </ul>
            )}
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "consulting" ? (
        <EdgePermissionGate permission="platform:sales:assessments:manage">
          <section className="space-y-4">
            <div className="grid gap-3 rounded-xl border border-border/70 p-4 md:grid-cols-2">
              <Button
                size="sm"
                data-testid="new-questionnaire-open"
                onClick={() => setNewQuestionnaireOpen(true)}
              >
                Créer un questionnaire
              </Button>
              <Button
                size="sm"
                data-testid="complete-assessment-open"
                onClick={() => setCompleteAssessmentOpen(true)}
              >
                Terminer l’évaluation
              </Button>
            </div>
            {questionnairesQuery.isLoading ? (
              <EdgeLoadingState label="Chargement des questionnaires…" />
            ) : !asRecordList(questionnairesQuery.data).length ? (
              <EdgeEmptyState title="Aucun questionnaire de découverte pour l’instant" />
            ) : (
              <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
                {asRecordList(questionnairesQuery.data).map((q) => (
                  <li key={String(q.id)} className="p-4">
                    <p className="font-medium">{String(q.name)}</p>
                    <p className="text-xs text-muted-foreground">
                      {String(q.code)} · {String(q.status)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "governance" ? (
        <EdgePermissionGate permission="platform:sales:governance:manage">
          <section className="space-y-4">
            {approvalsQuery.isLoading ? (
              <EdgeLoadingState label="Chargement des approbations…" />
            ) : !asRecordList(approvalsQuery.data).length ? (
              <EdgeEmptyState title="Aucune approbation en attente" />
            ) : (
              <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
                {asRecordList(approvalsQuery.data).map(
                  (a) => (
                    <li
                      key={String(a.id)}
                      className="flex flex-wrap items-center gap-3 p-4"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">
                          {String(a.subjectType)} · {String(a.requiredLevel)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {String(a.status)} · {String(a.subjectId)}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={decideApproval.isPending}
                        onClick={() =>
                          decideApproval.mutate({
                            id: String(a.id),
                            decision: "APPROVED",
                          })
                        }
                      >
                        Approuver
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={decideApproval.isPending}
                        onClick={() =>
                          decideApproval.mutate({
                            id: String(a.id),
                            decision: "REJECTED",
                          })
                        }
                      >
                        Rejeter
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={decideApproval.isPending}
                        onClick={() =>
                          decideApproval.mutate({
                            id: String(a.id),
                            decision: "CHANGES_REQUESTED",
                          })
                        }
                      >
                        Demander des modifications
                      </Button>
                    </li>
                  ),
                )}
              </ul>
            )}
            {decideApproval.isError ? (
              <p className="text-sm text-destructive">
                {(decideApproval.error as EdgeApiError)?.message ??
                  "La décision a échoué"}
              </p>
            ) : null}
            <div className="space-y-3 rounded-xl border border-border/70 p-4">
              <h3 className="font-medium">Consigner un octroi de visibilité</h3>
              <div className="grid gap-3 md:grid-cols-2">
                <Button
                  size="sm"
                  data-testid="grant-visibility-open"
                  onClick={() => setGrantVisibilityOpen(true)}
                >
                  Accorder la visibilité
                </Button>
              </div>
              <EdgePermissionGate permission="platform:sales:accounts:read">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={
                    !visibilitySubjectId.trim() || assertVisibility.isPending
                  }
                  onClick={() => assertVisibility.mutate()}
                >
                  Vérifier l’accès
                </Button>
                {visibilityAssertResult ? (
                  <pre className="text-xs overflow-auto rounded border p-2">
                    {visibilityAssertResult}
                  </pre>
                ) : null}
              </EdgePermissionGate>
            </div>
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "partners" ? (
        <EdgePermissionGate permission="platform:sales:opportunities:read">
          <section className="space-y-4">
            <EdgePermissionGate permission="platform:sales:opportunities:create">
              <div className="grid gap-3 rounded-xl border border-border/70 p-4 sm:grid-cols-2">
                <h2 className="sm:col-span-2 text-sm font-medium">
                  Enregistrer une opportunité partenaire
                </h2>
                <div className="sm:col-span-2">
                  <Button
                    size="sm"
                    data-testid="register-partner-open"
                    onClick={() => {
                      registerPartner.reset();
                      setRegisterPartnerOpen(true);
                    }}
                  >
                    Enregistrer
                  </Button>
                </div>
              </div>
            </EdgePermissionGate>
            {partnersQuery.isLoading ? (
              <EdgeLoadingState label="Chargement des opportunités partenaires…" />
            ) : !partnerItems.length ? (
              <EdgeEmptyState title="Aucune opportunité partenaire" />
            ) : (
              <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
                {(partnerItems as Record<string, unknown>[]).map((p) => (
                  <li
                    key={String(p.id)}
                    className="flex flex-wrap items-center gap-3 p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{String(p.accountName)}</p>
                      <p className="text-xs text-muted-foreground">
                        {String(p.partnerCode)} ·{" "}
                        {String(p.territoryCode ?? "—")} · MRR{" "}
                        {String(p.estimatedMrr ?? "—")}
                      </p>
                    </div>
                    <Badge tone="default">{String(p.status)}</Badge>
                    <EdgePermissionGate permission="platform:sales:opportunities:update">
                      {String(p.status) === "REGISTERED" ? (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={transitionPartner.isPending}
                            onClick={() =>
                              transitionPartner.mutate({
                                id: String(p.id),
                                status: "ACCEPTED",
                              })
                            }
                          >
                            Accepter
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={transitionPartner.isPending}
                            onClick={() =>
                              transitionPartner.mutate({
                                id: String(p.id),
                                status: "REJECTED",
                              })
                            }
                          >
                            Rejeter
                          </Button>
                        </>
                      ) : null}
                      {String(p.status) === "ACCEPTED" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={transitionPartner.isPending}
                          onClick={() =>
                            transitionPartner.mutate({
                              id: String(p.id),
                              status: "CONVERTED",
                            })
                          }
                        >
                          Convertir
                        </Button>
                      ) : null}
                    </EdgePermissionGate>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "dealdesk" ? (
        <EdgePermissionGate permission="platform:sales:discounts:request">
          <section className="space-y-4">
            <div className="grid gap-3 rounded-xl border border-border/70 p-4 md:grid-cols-5">
              <Button
                size="sm"
                data-testid="request-discount-open"
                onClick={() => setRequestDiscountOpen(true)}
              >
                Demander une remise
              </Button>
            </div>
            {!discounts.length ? (
              <EdgeEmptyState title="Aucune demande de remise" />
            ) : (
              <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
                {(discounts as Record<string, unknown>[]).map((d) => (
                  <li key={String(d.id)} className="p-4">
                    <p className="font-medium">
                      {String(d.discountPercent)}% · {String(d.status)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Niveau {String(d.requiredApprovalLevel)} ·{" "}
                      {String(d.justification)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "contracts" ? (
        <EdgePermissionGate permission="platform:sales:contracts:read">
          <section className="space-y-4">
            <EdgePermissionGate permission="platform:sales:contracts:manage">
              <div className="grid gap-3 rounded-xl border border-border/70 p-4 md:grid-cols-3">
                <Button
                  size="sm"
                  data-testid="new-contract-open"
                  onClick={() => setNewContractOpen(true)}
                >
                  Créer un contrat
                </Button>
                <Button
                  size="sm"
                  data-testid="new-amendment-open"
                  onClick={() => setNewAmendmentOpen(true)}
                >
                  Créer un avenant
                </Button>
              </div>
            </EdgePermissionGate>
            {!contracts.length ? (
              <EdgeEmptyState title="Aucun contrat pour l’instant" />
            ) : (
              <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
                {(contracts as Record<string, unknown>[]).map((c) => (
                  <li key={String(c.id)} className="p-4">
                    <p className="font-medium">{String(c.contractNumber)}</p>
                    <p className="text-xs text-muted-foreground">
                      {String(c.status)} · {String(c.contractValue ?? "—")}{" "}
                      {String(c.currency)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <EdgePermissionGate permission="platform:sales:contracts:approve">
              <div className="flex flex-wrap gap-3 rounded-xl border border-border/70 p-4">
                <Button
                  size="sm"
                  data-testid="execute-amendment-open"
                  onClick={() => setExecuteAmendmentOpen(true)}
                >
                  Exécuter l’avenant
                </Button>
              </div>
            </EdgePermissionGate>
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "orders" ? (
        <EdgePermissionGate permission="platform:sales:orders:manage">
          <section className="space-y-4">
            <div className="grid gap-3 rounded-xl border border-border/70 p-4 md:grid-cols-3">
              <Button
                size="sm"
                data-testid="new-order-open"
                onClick={() => setNewOrderOpen(true)}
              >
                Créer une commande
              </Button>
              <EdgePermissionGate permission="platform:sales:handoff:execute">
                <Button
                  size="sm"
                  data-testid="receive-provisioning-open"
                  onClick={() => {
                    receiveProvisioningStatus.reset();
                    setReceiveProvisioningOpen(true);
                  }}
                >
                  Recevoir le statut de provisionnement
                </Button>
              </EdgePermissionGate>
            </div>
            {!orders.length ? (
              <EdgeEmptyState title="Aucune commande pour l’instant" />
            ) : (
              <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
                {(orders as Record<string, unknown>[]).map((o) => (
                  <li
                    key={String(o.id)}
                    className="flex items-center justify-between gap-3 p-4"
                  >
                    <div>
                      <p className="font-medium">{String(o.orderNumber)}</p>
                      <p className="text-xs text-muted-foreground">
                        {String(o.status)} · {String(o.totalAmount)}{" "}
                        {String(o.currency)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setOrderOpsId(String(o.id))}
                      >
                        Lignes
                      </Button>
                      <EdgePermissionGate permission="platform:sales:handoff:execute">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={requestHandoff.isPending}
                          onClick={() => {
                            requestHandoff.reset();
                            setHandoffOrderId(String(o.id));
                            setHandoffRequireContract(true);
                            setHandoffOpen(true);
                          }}
                        >
                          Passation
                        </Button>
                      </EdgePermissionGate>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {orderOpsId ? (
              <div className="space-y-3 rounded-xl border border-border/70 p-4">
                <h2 className="text-sm font-medium">Lignes de commande et transition</h2>
                {orderLinesQuery.isLoading ? (
                  <EdgeLoadingState label="Chargement des lignes…" />
                ) : (
                  <pre className="max-h-40 overflow-auto rounded-lg bg-muted/30 p-3 text-xs">
                    {JSON.stringify(orderLinesQuery.data ?? [], null, 2)}
                  </pre>
                )}
                <div className="grid gap-3 md:grid-cols-4">
                  <Button
                    size="sm"
                    data-testid="order-lines-open"
                    onClick={() => setOrderLinesOpen(true)}
                  >
                    Enregistrer les lignes
                  </Button>
                </div>
                <div className="flex flex-wrap items-end gap-3">
                  <Select
                    value={orderToStatus}
                    onChange={(e) => setOrderToStatus(e.target.value)}
                  >
                    <option value="FULFILLED">FULFILLED</option>
                    <option value="CANCELLED">CANCELLED</option>
                    <option value="IN_FULFILLMENT">IN_FULFILLMENT</option>
                  </Select>
                  <Button
                    disabled={transitionOrder.isPending}
                    onClick={() => transitionOrder.mutate()}
                  >
                    Changer le statut de la commande
                  </Button>
                </div>
              </div>
            ) : null}
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "performance" ? (
        <EdgePermissionGate permission="platform:sales:analytics:read">
          <section className="space-y-4">
            {performanceQuery.isLoading || forecastQuery.isLoading ? (
              <EdgeLoadingState label="Chargement de la performance…" />
            ) : performanceQuery.isError && forecastQuery.isError ? (
              <EdgeErrorState
                description="Vue d’ensemble de la performance commerciale indisponible."
                onRetry={() => {
                  void performanceQuery.refetch();
                  void forecastQuery.refetch();
                }}
              />
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <MetricCard
                    label="Opp. ouvertes"
                    value={metricOrUnavailable(performance?.openOpportunities)}
                  />
                  <MetricCard
                    label="Gagné"
                    value={metricOrUnavailable(performance?.wonOpportunities)}
                  />
                  <MetricCard
                    label="Pipeline"
                    value={metricOrUnavailable(performance?.pipelineValue)}
                  />
                  <MetricCard
                    label="Prévision pondérée"
                    value={metricOrUnavailable(forecast?.amount)}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  {String(
                    performance?.disclaimer ??
                      "Projections uniquement — pas du revenu reconnu.",
                  )}
                </p>
              </>
            )}
          </section>
        </EdgePermissionGate>
      ) : null}

      {tab === "tasks" ? (
        <EdgePermissionGate permission="platform:sales:activities:manage">
          <section className="space-y-4">
            <div className="flex flex-wrap gap-3 rounded-xl border border-border/70 p-4">
              <Button
                size="sm"
                data-testid="add-task-open"
                onClick={() => setAddTaskOpen(true)}
              >
                Ajouter une tâche
              </Button>
            </div>
            {!tasks.length ? (
              <EdgeEmptyState title="Aucune tâche ouverte" />
            ) : (
              <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
                {(tasks as Record<string, unknown>[]).map((t) => (
                  <li
                    key={String(t.id)}
                    className="flex flex-wrap items-center gap-3 p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{String(t.title)}</p>
                      <p className="text-xs text-muted-foreground">
                        {String(t.priority)} · {String(t.status)}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={completeTask.isPending}
                      onClick={() => completeTask.mutate(String(t.id))}
                    >
                      Terminer
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </EdgePermissionGate>
      ) : null}
      {/* Modal forms live outside the section conditionals so success states
          survive section changes (cf. administrators studio). */}
      <EdgeFormModal
        open={bantOpen}
        onOpenChange={setBantOpen}
        title="BANT"
        onSubmit={() => runBant.mutate()}
        submitting={runBant.isPending}
        submitLabel="Évaluer BANT"
        testId="bant-form"
      >
        {(
          ["budget", "authority", "need", "timeline"] as const
        ).map((key) => (
          <label key={key} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={bantForm[key]}
              onChange={(e) =>
                setBantForm((s) => ({ ...s, [key]: e.target.checked }))
              }
            />
            {key}
          </label>
        ))}
        {engineResult ? (
          <pre className="overflow-auto rounded-lg bg-[var(--surface-muted)]/50 p-3 text-xs">
            {engineResult}
          </pre>
        ) : null}
      </EdgeFormModal>

      <EdgeFormModal
        open={leadScoreOpen}
        onOpenChange={setLeadScoreOpen}
        title="Score du prospect"
        onSubmit={() => runLeadScore.mutate()}
        submitting={runLeadScore.isPending}
        submitLabel="Noter le prospect"
        testId="lead-score-form"
      >
        {(
          [
            ["fitScore", "Adéquation"],
            ["intentScore", "Intention"],
            ["engagementScore", "Engagement"],
            ["readinessScore", "Préparation"],
          ] as const
        ).map(([key, label]) => (
          <input
            key={key}
            className={fieldControlClass}
            placeholder={label}
            value={leadScoreForm[key]}
            onChange={(e) =>
              setLeadScoreForm((s) => ({ ...s, [key]: e.target.value }))
            }
          />
        ))}
        {engineResult ? (
          <pre className="overflow-auto rounded-lg bg-[var(--surface-muted)]/50 p-3 text-xs">
            {engineResult}
          </pre>
        ) : null}
      </EdgeFormModal>

      <EdgePermissionGate permission="platform:sales:accounts:read">
        <EdgePermissionGate permission="platform:sales:accounts:create">
          <EdgeFormModal
            open={newAccountOpen}
            onOpenChange={setNewAccountOpen}
            title="Nouveau compte commercial"
            onSubmit={() => createAccount.mutate()}
            submitting={createAccount.isPending}
            submitLabel="Créer le compte"
            error={
              createAccount.isError
                ? ((createAccount.error as EdgeApiError)?.message ??
                  "La création a échoué")
                : null
            }
            testId="new-account-form"
            validateStep={(index) =>
              index === 0
                ? accountForm.legalName.trim()
                  ? true
                  : "La raison sociale est obligatoire."
                : true
            }
            steps={[
              {
                id: "identity",
                label: "Identité",
                content: (
                  <>
                    <Field label="Raison sociale" required>
                      <Input
                        placeholder="Raison sociale"
                        value={accountForm.legalName}
                        onChange={(e) =>
                          setAccountForm((s) => ({
                            ...s,
                            legalName: e.target.value,
                          }))
                        }
                        required
                      />
                    </Field>
                    <Field label="Nom commercial">
                      <Input
                        placeholder="Nom commercial"
                        value={accountForm.tradeName}
                        onChange={(e) =>
                          setAccountForm((s) => ({
                            ...s,
                            tradeName: e.target.value,
                          }))
                        }
                      />
                    </Field>
                    <Field label="Pays">
                      <Input
                        placeholder="Pays"
                        value={accountForm.country}
                        onChange={(e) =>
                          setAccountForm((s) => ({
                            ...s,
                            country: e.target.value,
                          }))
                        }
                      />
                    </Field>
                  </>
                ),
              },
              {
                id: "enrichment",
                label: "Enrichissement",
                content: (
                  <>
                    <Field label="Domaine e-mail">
                      <Input
                        placeholder="company.com"
                        value={accountForm.emailDomain}
                        onChange={(e) =>
                          setAccountForm((s) => ({
                            ...s,
                            emailDomain: e.target.value,
                          }))
                        }
                      />
                    </Field>
                    <Field label="Secteur">
                      <Input
                        placeholder="Secteur"
                        value={accountForm.industry}
                        onChange={(e) =>
                          setAccountForm((s) => ({
                            ...s,
                            industry: e.target.value,
                          }))
                        }
                      />
                    </Field>
                    <Field label="Taille de l’entreprise">
                      <Select
                        value={accountForm.companySize}
                        onChange={(e) =>
                          setAccountForm((s) => ({
                            ...s,
                            companySize: e.target.value,
                          }))
                        }
                      >
                        <option value="">—</option>
                        {COMPANY_SIZE_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <p className="type-xs text-[var(--text-muted)]">
                      Périmètre de la verticale :{" "}
                      {activeVerticalId
                        ? `${activeVerticalId.slice(0, 8)}… (espace actif)`
                        : "aucun — créez depuis un espace de verticale pour rattacher verticalId"}
                    </p>
                  </>
                ),
              },
            ]}
          />
        </EdgePermissionGate>
        <EdgePermissionGate permission="platform:sales:accounts:update">
          <EdgeFormModal
            open={findDuplicatesOpen}
            onOpenChange={setFindDuplicatesOpen}
            title="Trouver les doublons"
            onSubmit={() => findDuplicates.mutate()}
            submitting={findDuplicates.isPending}
            submitLabel="Rechercher des doublons"
            testId="find-duplicates-form"
          >
            <input
              className={fieldControlClass}
              placeholder="Raison sociale"
              value={duplicateSearch.legalName}
              onChange={(e) =>
                setDuplicateSearch((s) => ({
                  ...s,
                  legalName: e.target.value,
                }))
              }
              required
            />
            <input
              className={fieldControlClass}
              placeholder="Domaine e-mail (facultatif)"
              value={duplicateSearch.emailDomain}
              onChange={(e) =>
                setDuplicateSearch((s) => ({
                  ...s,
                  emailDomain: e.target.value,
                }))
              }
            />
            {duplicateResult ? (
              <pre className="max-h-48 overflow-auto rounded-xl border border-border/70 bg-muted/30 p-3 text-xs">
                {duplicateResult}
              </pre>
            ) : null}
          </EdgeFormModal>

          <EdgeFormModal
            open={mergeAccountsOpen}
            onOpenChange={setMergeAccountsOpen}
            title="Fusionner des comptes"
            onSubmit={() => mergeAccounts.mutate()}
            submitting={mergeAccounts.isPending}
            submitLabel="Fusionner"
            testId="merge-accounts-form"
          >
            <ListOrUuidField
              value={mergeForm.survivingAccountId}
              onChange={(survivingAccountId) =>
                setMergeForm((f) => ({ ...f, survivingAccountId }))
              }
              options={accountPickOptions}
              placeholder="Compte conservé"
              fallbackPlaceholder="ID du compte conservé"
              required
            />
            <ListOrUuidField
              value={mergeForm.mergedAccountId}
              onChange={(mergedAccountId) =>
                setMergeForm((f) => ({ ...f, mergedAccountId }))
              }
              options={accountPickOptions}
              placeholder="Compte absorbé"
              fallbackPlaceholder="ID du compte fusionné"
              required
            />
            <input
              className={fieldControlClass}
              placeholder="Motif"
              value={mergeForm.reason}
              onChange={(e) =>
                setMergeForm((f) => ({ ...f, reason: e.target.value }))
              }
              required
            />
          </EdgeFormModal>

          <EdgeFormModal
            open={addRelationshipOpen}
            onOpenChange={setAddRelationshipOpen}
            title="Ajouter une relation entre comptes"
            description="Liez deux comptes commerciaux (maison mère, filiale, partenaire, etc.)."
            onSubmit={() => addAccountRelationship.mutate()}
            submitting={addAccountRelationship.isPending}
            submitLabel="Ajouter une relation"
            error={
              addAccountRelationship.isError
                ? ((addAccountRelationship.error as EdgeApiError)?.message ??
                  "La relation a échoué")
                : null
            }
            testId="add-relationship-form"
          >
            <Field label="Compte d’origine" required>
              <ListOrUuidField
                value={relationshipForm.fromAccountId}
                onChange={(fromAccountId) =>
                  setRelationshipForm((f) => ({ ...f, fromAccountId }))
                }
                options={accountPickOptions}
                placeholder="Sélectionner le compte d’origine"
                fallbackPlaceholder="ID du compte d’origine"
                required
              />
            </Field>
            <Field label="Compte de destination" required>
              <ListOrUuidField
                value={relationshipForm.toAccountId}
                onChange={(toAccountId) =>
                  setRelationshipForm((f) => ({ ...f, toAccountId }))
                }
                options={accountPickOptions}
                placeholder="Sélectionner le compte de destination"
                fallbackPlaceholder="ID du compte de destination"
                required
              />
            </Field>
            <Field label="Type de relation" required>
              <Select
                value={relationshipForm.relationshipType}
                onChange={(e) =>
                  setRelationshipForm((f) => ({
                    ...f,
                    relationshipType: e.target.value,
                  }))
                }
                required
              >
                <option value="PARENT_OF">PARENT_OF</option>
                <option value="SUBSIDIARY_OF">SUBSIDIARY_OF</option>
                <option value="PARTNER_OF">PARTNER_OF</option>
                <option value="RESELLER_OF">RESELLER_OF</option>
                <option value="AFFILIATE_OF">AFFILIATE_OF</option>
                <option value="RELATED_TO">RELATED_TO</option>
              </Select>
            </Field>
            <Field label="Notes">
              <Textarea
                placeholder="Notes facultatives"
                value={relationshipForm.notes}
                onChange={(e) =>
                  setRelationshipForm((f) => ({ ...f, notes: e.target.value }))
                }
              />
            </Field>
          </EdgeFormModal>
        </EdgePermissionGate>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:sales:contacts:read">
        <EdgePermissionGate permission="platform:sales:contacts:manage">
          <EdgeFormModal
            open={newContactOpen}
            onOpenChange={setNewContactOpen}
            title="Nouveau contact"
            onSubmit={() => createContact.mutate()}
            submitting={createContact.isPending}
            submitLabel="Créer un contact"
            testId="new-contact-form"
            validateStep={(index) =>
              index === 0
                ? contactForm.accountId
                  ? true
                  : "Sélectionnez un compte."
                : contactForm.firstName.trim() && contactForm.lastName.trim()
                  ? true
                  : "Le prénom et le nom sont obligatoires."
            }
            steps={[
              {
                id: "account",
                label: "Compte",
                content: (
                  <ListOrUuidField
                    value={contactForm.accountId}
                    onChange={(accountId) =>
                      setContactForm((s) => ({ ...s, accountId }))
                    }
                    options={accountPickOptions}
                    placeholder="Sélectionner un compte"
                    fallbackPlaceholder="ID du compte"
                    required
                  />
                ),
              },
              {
                id: "identity",
                label: "Identité",
                content: (
                  <>
                    <input
                      className={fieldControlClass}
                      placeholder="E-mail"
                      value={contactForm.email}
                      onChange={(e) =>
                        setContactForm((s) => ({ ...s, email: e.target.value }))
                      }
                    />
                    <input
                      className={fieldControlClass}
                      placeholder="Prénom"
                      value={contactForm.firstName}
                      onChange={(e) =>
                        setContactForm((s) => ({
                          ...s,
                          firstName: e.target.value,
                        }))
                      }
                      required
                    />
                    <input
                      className={fieldControlClass}
                      placeholder="Nom"
                      value={contactForm.lastName}
                      onChange={(e) =>
                        setContactForm((s) => ({
                          ...s,
                          lastName: e.target.value,
                        }))
                      }
                      required
                    />
                  </>
                ),
              },
            ]}
          />
        </EdgePermissionGate>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:sales:leads:read">
        <EdgePermissionGate permission="platform:sales:leads:accept">
          <EdgeFormModal
            open={receiveLeadOpen}
            onOpenChange={setReceiveLeadOpen}
            title="Recevoir un prospect"
            onSubmit={() => receiveLead.mutate()}
            submitting={receiveLead.isPending}
            submitLabel="Recevoir dans la boîte"
            error={
              receiveLead.isError
                ? ((receiveLead.error as EdgeApiError)?.message ??
                  "La réception a échoué")
                : null
            }
            testId="receive-lead-form"
          >
            <div className="min-w-[16rem] flex-1 space-y-1">
              <label className="text-xs text-muted-foreground">
                ID du prospect marketing (P3)
              </label>
              <ListOrUuidField
                value={receiveLeadId}
                onChange={setReceiveLeadId}
                options={marketingLeadPickOptions}
                placeholder="Sélectionner un ID de prospect marketing"
                fallbackPlaceholder="UUID du prospect marketing"
                required
              />
            </div>
          </EdgeFormModal>
        </EdgePermissionGate>

        <EdgePermissionGate permission="platform:sales:leads:qualify">
          <EdgeFormModal
            open={qualifyLeadOpen}
            onOpenChange={setQualifyLeadOpen}
            title="Qualifier un prospect commercial"
            description="Confirmez le besoin, l’adéquation à la verticale et la capacité de décision avant de qualifier."
            onSubmit={() => qualifyLead.mutate()}
            submitting={qualifyLead.isPending}
            submitLabel="Qualifier le prospect"
            error={
              qualifyLead.isError
                ? ((qualifyLead.error as EdgeApiError)?.message ??
                  "La qualification a échoué")
                : null
            }
            testId="qualify-lead-form"
          >
            <Checkbox
              checked={qualifyForm.needConfirmed}
              onChange={(e) =>
                setQualifyForm((s) => ({
                  ...s,
                  needConfirmed: e.target.checked,
                }))
              }
            >
              Besoin confirmé
            </Checkbox>
            <Checkbox
              checked={qualifyForm.productFit}
              onChange={(e) =>
                setQualifyForm((s) => ({
                  ...s,
                  productFit: e.target.checked,
                }))
              }
            >
              Adéquation à la verticale
            </Checkbox>
            <Checkbox
              checked={qualifyForm.decisionCapacity}
              onChange={(e) =>
                setQualifyForm((s) => ({
                  ...s,
                  decisionCapacity: e.target.checked,
                }))
              }
            >
              Capacité de décision
            </Checkbox>
            <Field label="Budget indicatif">
              <Input
                placeholder="ex. 50 k d’ARR"
                value={qualifyForm.budgetIndicative}
                onChange={(e) =>
                  setQualifyForm((s) => ({
                    ...s,
                    budgetIndicative: e.target.value,
                  }))
                }
              />
            </Field>
            <Field label="Calendrier de décision">
              <Input
                placeholder="ex. T2 / 30 jours"
                value={qualifyForm.decisionTimeline}
                onChange={(e) =>
                  setQualifyForm((s) => ({
                    ...s,
                    decisionTimeline: e.target.value,
                  }))
                }
              />
            </Field>
          </EdgeFormModal>
        </EdgePermissionGate>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:sales:opportunities:read">
        <EdgePermissionGate permission="platform:sales:opportunities:create">
          <EdgeFormModal
            open={newOpportunityOpen}
            onOpenChange={setNewOpportunityOpen}
            title="Nouvelle opportunité"
            onSubmit={() => createOpportunity.mutate()}
            submitting={createOpportunity.isPending}
            submitLabel="Créer une opportunité"
            error={
              createOpportunity.isError
                ? ((createOpportunity.error as EdgeApiError)?.message ??
                  "La création a échoué")
                : null
            }
            testId="new-opportunity-form"
            validateStep={(index) =>
              index === 0
                ? oppForm.name.trim() && oppForm.accountId
                  ? true
                  : "Le nom et le compte sont obligatoires."
                : true
            }
            steps={[
              {
                id: "identification",
                label: "Identification",
                content: (
                  <>
                    <Field label="Nom de l’opportunité" required>
                      <Input
                        placeholder="Nom de l’opportunité"
                        value={oppForm.name}
                        onChange={(e) =>
                          setOppForm((s) => ({ ...s, name: e.target.value }))
                        }
                        required
                      />
                    </Field>
                    <Field label="Compte" required>
                      <ListOrUuidField
                        value={oppForm.accountId}
                        onChange={(accountId) =>
                          setOppForm((s) => ({ ...s, accountId }))
                        }
                        options={accountPickOptions}
                        placeholder="Sélectionner un compte"
                        fallbackPlaceholder="ID du compte"
                        required
                      />
                    </Field>
                    <Field label="Prospect commercial">
                      <ListOrUuidField
                        value={oppForm.salesLeadId}
                        onChange={(salesLeadId) =>
                          setOppForm((s) => ({ ...s, salesLeadId }))
                        }
                        options={salesLeadPickOptions}
                        placeholder="Sélectionner un prospect commercial (facultatif)"
                        fallbackPlaceholder="ID du prospect commercial"
                      />
                    </Field>
                    <Field label="Verticale">
                      <ListOrUuidField
                        value={oppForm.productId}
                        onChange={(productId) =>
                          setOppForm((s) => ({ ...s, productId }))
                        }
                        options={productPickOptions}
                        placeholder="Sélectionner une verticale (facultatif)"
                        fallbackPlaceholder="ID de la verticale"
                      />
                    </Field>
                  </>
                ),
              },
              {
                id: "estimation",
                label: "Estimation",
                content: (
                  <>
                    <Field label="Valeur estimée">
                      <Input
                        placeholder="Valeur estimée"
                        value={oppForm.estimatedValue}
                        onChange={(e) =>
                          setOppForm((s) => ({
                            ...s,
                            estimatedValue: e.target.value,
                          }))
                        }
                      />
                    </Field>
                    <Field label="Devise">
                      <Input
                        placeholder="USD"
                        value={oppForm.currency}
                        onChange={(e) =>
                          setOppForm((s) => ({
                            ...s,
                            currency: e.target.value,
                          }))
                        }
                      />
                    </Field>
                    <Field label="Résumé du besoin">
                      <Textarea
                        placeholder="Résumé du besoin"
                        value={oppForm.needSummary}
                        onChange={(e) =>
                          setOppForm((s) => ({
                            ...s,
                            needSummary: e.target.value,
                          }))
                        }
                      />
                    </Field>
                  </>
                ),
              },
            ]}
          />

          <EdgeFormModal
            open={registerPartnerOpen}
            onOpenChange={setRegisterPartnerOpen}
            title="Enregistrer une opportunité partenaire"
            onSubmit={() => registerPartner.mutate()}
            submitting={registerPartner.isPending}
            submitLabel="Enregistrer"
            error={
              registerPartner.isError
                ? ((registerPartner.error as EdgeApiError)?.message ??
                  "L’enregistrement a échoué")
                : null
            }
            testId="register-partner-form"
            validateStep={(index) =>
              index === 0
                ? partnerForm.partnerCode.trim() &&
                  partnerForm.accountName.trim()
                  ? true
                  : "Le code partenaire et le nom du compte sont obligatoires."
                : true
            }
            steps={[
              {
                id: "partner",
                label: "Partenaire",
                content: (
                  <>
                    <input
                      className={fieldControlClass}
                      placeholder="Code partenaire"
                      value={partnerForm.partnerCode}
                      onChange={(e) =>
                        setPartnerForm((s) => ({
                          ...s,
                          partnerCode: e.target.value,
                        }))
                      }
                      required
                    />
                    <input
                      className={fieldControlClass}
                      placeholder="Nom du compte"
                      value={partnerForm.accountName}
                      onChange={(e) =>
                        setPartnerForm((s) => ({
                          ...s,
                          accountName: e.target.value,
                        }))
                      }
                      required
                    />
                  </>
                ),
              },
              {
                id: "territory",
                label: "Territoire et MRR",
                content: (
                  <>
                    <input
                      className={fieldControlClass}
                      placeholder="Code du territoire"
                      value={partnerForm.territoryCode}
                      onChange={(e) =>
                        setPartnerForm((s) => ({
                          ...s,
                          territoryCode: e.target.value,
                        }))
                      }
                    />
                    <input
                      className={fieldControlClass}
                      placeholder="MRR estimé"
                      value={partnerForm.estimatedMrr}
                      onChange={(e) =>
                        setPartnerForm((s) => ({
                          ...s,
                          estimatedMrr: e.target.value,
                        }))
                      }
                    />
                  </>
                ),
              },
            ]}
          />
        </EdgePermissionGate>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:sales:teams:read">
        <EdgePermissionGate permission="platform:sales:teams:manage">
          <EdgeFormModal
            open={newTeamOpen}
            onOpenChange={setNewTeamOpen}
            title="Créer une équipe"
            onSubmit={() => createTeam.mutate()}
            submitting={createTeam.isPending}
            submitLabel="Créer une équipe"
            testId="new-team-form"
          >
            <input
              className={fieldControlClass}
              placeholder="Code"
              value={teamForm.code}
              onChange={(e) =>
                setTeamForm((s) => ({ ...s, code: e.target.value }))
              }
              required
            />
            <input
              className={fieldControlClass}
              placeholder="Nom"
              value={teamForm.name}
              onChange={(e) =>
                setTeamForm((s) => ({ ...s, name: e.target.value }))
              }
              required
            />
          </EdgeFormModal>

          <EdgeFormModal
            open={newTerritoryOpen}
            onOpenChange={setNewTerritoryOpen}
            title="Créer un territoire"
            onSubmit={() => createTerritory.mutate()}
            submitting={createTerritory.isPending}
            submitLabel="Créer un territoire"
            testId="new-territory-form"
          >
            <input
              className={fieldControlClass}
              placeholder="Code"
              value={territoryForm.code}
              onChange={(e) =>
                setTerritoryForm((s) => ({
                  ...s,
                  code: e.target.value,
                }))
              }
              required
            />
            <input
              className={fieldControlClass}
              placeholder="Nom"
              value={territoryForm.name}
              onChange={(e) =>
                setTerritoryForm((s) => ({
                  ...s,
                  name: e.target.value,
                }))
              }
              required
            />
            <input
              className={fieldControlClass}
              placeholder="Pays"
              value={territoryForm.country}
              onChange={(e) =>
                setTerritoryForm((s) => ({
                  ...s,
                  country: e.target.value,
                }))
              }
            />
          </EdgeFormModal>

          <EdgeFormModal
            open={addTeamMemberOpen}
            onOpenChange={setAddTeamMemberOpen}
            title="Ajouter un membre à l’équipe"
            description="Affectez un administrateur à une équipe commerciale, avec un territoire facultatif."
            onSubmit={() => addTeamMember.mutate()}
            submitting={addTeamMember.isPending}
            submitLabel="Ajouter un membre"
            error={
              addTeamMember.isError
                ? ((addTeamMember.error as EdgeApiError)?.message ??
                  "L’ajout du membre a échoué")
                : null
            }
            testId="add-team-member-form"
          >
            <Field label="Équipe" required>
              <ListOrUuidField
                value={teamMemberForm.teamId}
                onChange={(teamId) =>
                  setTeamMemberForm((f) => ({ ...f, teamId }))
                }
                options={teamPickOptions}
                placeholder="Sélectionner une équipe"
                fallbackPlaceholder="ID de l’équipe"
                required
              />
            </Field>
            <Field label="Administrateur" required>
              <ListOrUuidField
                value={teamMemberForm.administratorId}
                onChange={(administratorId) =>
                  setTeamMemberForm((f) => ({ ...f, administratorId }))
                }
                options={administratorPickOptions}
                placeholder="Sélectionner un administrateur"
                fallbackPlaceholder="ID de l’administrateur"
                required
              />
            </Field>
            <Field label="Rôle du membre">
              <Select
                value={teamMemberForm.memberRole}
                onChange={(e) =>
                  setTeamMemberForm((f) => ({
                    ...f,
                    memberRole: e.target.value,
                  }))
                }
              >
                <option value="MANAGER">MANAGER</option>
                <option value="REPRESENTATIVE">REPRESENTATIVE</option>
                <option value="SPECIALIST">SPECIALIST</option>
                <option value="OBSERVER">OBSERVER</option>
              </Select>
            </Field>
            <Field label="Territoire">
              <ListOrUuidField
                value={teamMemberForm.territoryId}
                onChange={(territoryId) =>
                  setTeamMemberForm((f) => ({ ...f, territoryId }))
                }
                options={territoryPickOptions}
                placeholder="Sélectionner un territoire (facultatif)"
                fallbackPlaceholder="ID du territoire (facultatif)"
              />
            </Field>
          </EdgeFormModal>
        </EdgePermissionGate>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:sales:activities:manage">
        <EdgeFormModal
          open={logActivityOpen}
          onOpenChange={setLogActivityOpen}
          title="Consigner une activité"
          onSubmit={() => createActivity.mutate()}
          submitting={createActivity.isPending}
          submitLabel="Consigner une activité"
          testId="log-activity-form"
        >
          <Select
            value={activityForm.activityType}
            onChange={(e) =>
              setActivityForm((f) => ({
                ...f,
                activityType: e.target.value,
              }))
            }
          >
            <option value="CALL">Appel</option>
            <option value="MEETING">Réunion</option>
            <option value="DEMO">Démo</option>
            <option value="EMAIL">E-mail</option>
            <option value="FOLLOW_UP">Relance</option>
          </Select>
          <Input
            placeholder="Sujet"
            value={activityForm.subject}
            onChange={(e) =>
              setActivityForm((f) => ({ ...f, subject: e.target.value }))
            }
            required
          />
          <ListOrUuidField
            value={activityForm.opportunityId}
            onChange={(opportunityId) =>
              setActivityForm((f) => ({ ...f, opportunityId }))
            }
            options={opportunityPickOptions}
            placeholder="Sélectionner une opportunité"
            fallbackPlaceholder="ID de l’opportunité"
          />
        </EdgeFormModal>

        <EdgeFormModal
          open={addNoteOpen}
          onOpenChange={setAddNoteOpen}
          title="Ajouter une note"
          onSubmit={() => createNote.mutate()}
          submitting={createNote.isPending}
          submitLabel="Enregistrer la note"
          error={
            createNote.isError
              ? ((createNote.error as EdgeApiError)?.message ?? "La note a échoué")
              : null
          }
          testId="add-note-form"
        >
          <ListOrUuidField
            value={noteForm.accountId}
            onChange={(accountId) =>
              setNoteForm((s) => ({ ...s, accountId }))
            }
            options={accountPickOptions}
            placeholder="Sélectionner un compte (facultatif)"
            fallbackPlaceholder="ID du compte (facultatif)"
          />
          <input
            className={fieldControlClass + " md:col-span-2"}
            placeholder="Texte de la note"
            value={noteForm.body}
            onChange={(e) =>
              setNoteForm((s) => ({ ...s, body: e.target.value }))
            }
            required
          />
          {createNote.isSuccess ? (
            <p className="mt-2 text-sm text-muted-foreground">Note enregistrée.</p>
          ) : null}
        </EdgeFormModal>

        <EdgeFormModal
          open={addTaskOpen}
          onOpenChange={setAddTaskOpen}
          title="Ajouter une tâche"
          onSubmit={() => createTask.mutate()}
          submitting={createTask.isPending}
          submitLabel="Ajouter une tâche"
          error={
            createTask.isError
              ? ((createTask.error as EdgeApiError)?.message ?? "La tâche a échoué")
              : null
          }
          testId="add-task-form"
        >
          <Field label="Titre" required>
            <Input
              placeholder="Titre de la tâche"
              value={taskForm.title}
              onChange={(e) =>
                setTaskForm((s) => ({ ...s, title: e.target.value }))
              }
              required
            />
          </Field>
          <Field label="Compte">
            <ListOrUuidField
              value={taskForm.accountId}
              onChange={(accountId) =>
                setTaskForm((s) => ({ ...s, accountId }))
              }
              options={accountPickOptions}
              placeholder="Sélectionner un compte (facultatif)"
              fallbackPlaceholder="ID du compte"
            />
          </Field>
          <Field label="Prospect commercial">
            <ListOrUuidField
              value={taskForm.salesLeadId}
              onChange={(salesLeadId) =>
                setTaskForm((s) => ({ ...s, salesLeadId }))
              }
              options={salesLeadPickOptions}
              placeholder="Sélectionner un prospect commercial (facultatif)"
              fallbackPlaceholder="ID du prospect commercial"
            />
          </Field>
          <Field label="Priorité">
            <Select
              value={taskForm.priority}
              onChange={(e) =>
                setTaskForm((s) => ({ ...s, priority: e.target.value }))
              }
            >
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH">HIGH</option>
              <option value="URGENT">URGENT</option>
            </Select>
          </Field>
          <Field label="Échéance">
            <Input
              type="datetime-local"
              value={taskForm.dueAt}
              onChange={(e) =>
                setTaskForm((s) => ({ ...s, dueAt: e.target.value }))
              }
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:sales:quotes:read">
        <EdgePermissionGate permission="platform:sales:quotes:create">
          <EdgeFormModal
            open={newQuoteOpen}
            onOpenChange={setNewQuoteOpen}
            title="Créer un devis"
            onSubmit={() => createQuote.mutate()}
            submitting={createQuote.isPending}
            submitLabel="Créer un devis"
            error={
              createQuote.isError
                ? ((createQuote.error as EdgeApiError)?.message ??
                  "La création a échoué")
                : null
            }
            testId="new-quote-form"
            validateStep={(index) =>
              index === 0
                ? quoteForm.opportunityId
                  ? true
                  : "Sélectionnez une opportunité."
                : quoteForm.description.trim() &&
                    Number(quoteForm.quantity) > 0
                  ? true
                  : "La description et la quantité sont obligatoires."
            }
            steps={[
              {
                id: "opportunity",
                label: "Opportunité et offre",
                content: (
                  <>
                    <Field label="Opportunité" required>
                      <ListOrUuidField
                        value={quoteForm.opportunityId}
                        onChange={(opportunityId) =>
                          setQuoteForm((f) => ({
                            ...f,
                            opportunityId,
                            offerConfigurationId: "",
                          }))
                        }
                        options={opportunityPickOptions}
                        placeholder="Sélectionner une opportunité"
                        fallbackPlaceholder="ID de l’opportunité"
                        required
                      />
                    </Field>
                    <Field
                      label="Configuration de l’offre"
                      hint="Facultatif — parmi les offres de l’opportunité"
                    >
                      <ListOrUuidField
                        value={quoteForm.offerConfigurationId}
                        onChange={(offerConfigurationId) =>
                          setQuoteForm((f) => ({
                            ...f,
                            offerConfigurationId,
                          }))
                        }
                        options={offerPickOptions}
                        placeholder="Sélectionner une offre (facultatif)"
                        fallbackPlaceholder="ID de la configuration de l’offre"
                      />
                    </Field>
                  </>
                ),
              },
              {
                id: "line",
                label: "Ligne de devis",
                content: (
                  <>
                    <Field label="Plan" hint="Réf. de plan commercial facultative">
                      <ListOrUuidField
                        value={quoteForm.planId}
                        onChange={(planId) =>
                          setQuoteForm((f) => ({ ...f, planId }))
                        }
                        options={planPickOptions}
                        placeholder="Sélectionner un plan (facultatif)"
                        fallbackPlaceholder="ID du plan"
                      />
                    </Field>
                    <Field label="Description de la ligne" required>
                      <Input
                        placeholder="Description de la ligne"
                        value={quoteForm.description}
                        onChange={(e) =>
                          setQuoteForm((f) => ({
                            ...f,
                            description: e.target.value,
                          }))
                        }
                      />
                    </Field>
                    <Field label="Quantité" required>
                      <Input
                        type="number"
                        min={1}
                        step={1}
                        placeholder="Qté"
                        value={quoteForm.quantity}
                        onChange={(e) =>
                          setQuoteForm((f) => ({
                            ...f,
                            quantity: e.target.value,
                          }))
                        }
                      />
                    </Field>
                    <Field label="Prix unitaire / montant" required>
                      <Input
                        type="number"
                        min={0}
                        step="0.01"
                        placeholder="Prix unitaire"
                        value={quoteForm.unitPrice}
                        onChange={(e) =>
                          setQuoteForm((f) => ({
                            ...f,
                            unitPrice: e.target.value,
                          }))
                        }
                      />
                    </Field>
                  </>
                ),
              },
            ]}
          />
        </EdgePermissionGate>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:sales:assessments:manage">
        <EdgeFormModal
          open={newQuestionnaireOpen}
          onOpenChange={setNewQuestionnaireOpen}
          title="Créer un questionnaire de découverte"
          onSubmit={() => createQuestionnaire.mutate()}
          submitting={createQuestionnaire.isPending}
          submitLabel="Créer un questionnaire"
          error={
            createQuestionnaire.isError
              ? ((createQuestionnaire.error as EdgeApiError)?.message ??
                "La création du questionnaire a échoué")
              : null
          }
          testId="new-questionnaire-form"
        >
          <Field label="Code" required>
            <Input
              value={questionnaireForm.code}
              onChange={(e) =>
                setQuestionnaireForm((f) => ({ ...f, code: e.target.value }))
              }
              placeholder="ex. DISCOVERY_V1"
              required
            />
          </Field>
          <Field label="Nom" required>
            <Input
              value={questionnaireForm.name}
              onChange={(e) =>
                setQuestionnaireForm((f) => ({ ...f, name: e.target.value }))
              }
              placeholder="Nom du questionnaire"
              required
            />
          </Field>
          <Field label="Statut" required>
            <Select
              value={questionnaireForm.status}
              onChange={(e) =>
                setQuestionnaireForm((f) => ({ ...f, status: e.target.value }))
              }
              required
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="DRAFT">DRAFT</option>
              <option value="INACTIVE">INACTIVE</option>
            </Select>
          </Field>
          <Field label="Verticale">
            <ListOrUuidField
              value={questionnaireForm.productId}
              onChange={(productId) =>
                setQuestionnaireForm((f) => ({ ...f, productId }))
              }
              options={productPickOptions}
              placeholder="Sélectionner une verticale (facultatif)"
              fallbackPlaceholder="ID de la verticale"
            />
          </Field>
          <Field label="Questions (tableau JSON)" required>
            <Textarea
              value={questionnaireForm.questionsJson}
              onChange={(e) =>
                setQuestionnaireForm((f) => ({
                  ...f,
                  questionsJson: e.target.value,
                }))
              }
              placeholder='[{"id":"q1","prompt":"...","type":"text"}]'
              required
              rows={6}
            />
          </Field>
        </EdgeFormModal>

        <EdgeFormModal
          open={completeAssessmentOpen}
          onOpenChange={setCompleteAssessmentOpen}
          title="Terminer l’évaluation"
          onSubmit={() => completeAssessment.mutate()}
          submitting={completeAssessment.isPending}
          submitLabel="Terminer l’évaluation"
          testId="complete-assessment-form"
        >
          <ListOrUuidField
            value={assessmentActionId}
            onChange={setAssessmentActionId}
            options={assessmentPickOptions}
            placeholder="Sélectionner une évaluation"
            fallbackPlaceholder="ID de l’évaluation"
            required
          />
          <Select
            value={assessmentFitDecision}
            onChange={(e) => setAssessmentFitDecision(e.target.value)}
          >
            {["FIT", "PARTIAL", "NO_FIT", "UNKNOWN"].map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </Select>
          <Button
            type="button"
            variant="outline"
            disabled={
              !assessmentActionId.trim() || validateSolutionFit.isPending
            }
            onClick={() => validateSolutionFit.mutate()}
          >
            Valider l’adéquation de la solution
          </Button>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:sales:governance:manage">
        <EdgeFormModal
          open={grantVisibilityOpen}
          onOpenChange={setGrantVisibilityOpen}
          title="Consigner un octroi de visibilité"
          onSubmit={() => grantVisibility.mutate()}
          submitting={grantVisibility.isPending}
          submitLabel="Accorder la visibilité"
          error={
            grantVisibility.isError
              ? ((grantVisibility.error as EdgeApiError)?.message ??
                "L’octroi a échoué")
              : null
          }
          testId="grant-visibility-form"
        >
          <Field label="Type de sujet" required>
            <Select
              value={visibilitySubjectType}
              onChange={(e) => setVisibilitySubjectType(e.target.value)}
              required
            >
              <option value="ACCOUNT">ACCOUNT</option>
              <option value="OPPORTUNITY">OPPORTUNITY</option>
              <option value="LEAD">LEAD</option>
              <option value="QUOTE">QUOTE</option>
              <option value="CONTRACT">CONTRACT</option>
            </Select>
          </Field>
          <Field label="Sujet" required>
            <ListOrUuidField
              value={visibilitySubjectId}
              onChange={setVisibilitySubjectId}
              options={visibilitySubjectPickOptions}
              placeholder="Sélectionner un sujet"
              fallbackPlaceholder="ID du sujet"
              required
            />
          </Field>
          <Field label="ID de l’administrateur bénéficiaire">
            <Input
              placeholder="ID de l’administrateur bénéficiaire (facultatif)"
              value={visibilityGranteeAdminId}
              onChange={(e) => setVisibilityGranteeAdminId(e.target.value)}
            />
          </Field>
          <Field label="Niveau d’accès" required>
            <Select
              value={visibilityAccessLevel}
              onChange={(e) => setVisibilityAccessLevel(e.target.value)}
            >
              <option value="READ">READ</option>
              <option value="WRITE">WRITE</option>
              <option value="FULL">FULL</option>
              <option value="OWNER">OWNER</option>
            </Select>
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:sales:handoff:execute">
        <EdgeFormModal
          open={handoffOpen}
          onOpenChange={setHandoffOpen}
          title="Demander une passation commerciale"
          description="Transmettez cette commande au provisionnement / à la prise en charge de l’abonnement."
          onSubmit={() => requestHandoff.mutate()}
          submitting={requestHandoff.isPending}
          submitLabel="Demander la passation"
          error={
            requestHandoff.isError
              ? ((requestHandoff.error as EdgeApiError)?.message ??
                "La passation a échoué")
              : null
          }
          testId="request-handoff-form"
        >
          <p className="type-sm text-[var(--text-secondary)]">
            Ordre {handoffOrderId ? `${handoffOrderId.slice(0, 8)}…` : "—"}
          </p>
          <Checkbox
            checked={handoffRequireContract}
            onChange={(e) => setHandoffRequireContract(e.target.checked)}
          >
            Exiger un contrat
          </Checkbox>
        </EdgeFormModal>

        <EdgeFormModal
          open={receiveProvisioningOpen}
          onOpenChange={setReceiveProvisioningOpen}
          title="Recevoir le statut de provisionnement"
          description="Consignez la confirmation de provisionnement d’une passation commerciale (ne simule pas l’exécution)."
          onSubmit={() => receiveProvisioningStatus.mutate()}
          submitting={receiveProvisioningStatus.isPending}
          submitLabel="Envoyer le statut"
          error={
            receiveProvisioningStatus.isError
              ? ((receiveProvisioningStatus.error as EdgeApiError)?.message ??
                "Le statut de provisionnement a échoué")
              : null
          }
          testId="receive-provisioning-form"
        >
          <Field label="Passation" required>
            <ListOrUuidField
              value={provisioningStatusForm.handoffId}
              onChange={(handoffId) =>
                setProvisioningStatusForm((f) => ({ ...f, handoffId }))
              }
              options={handoffPickOptions}
              placeholder="Sélectionner une passation"
              fallbackPlaceholder="ID de la passation"
              required
            />
          </Field>
          <Checkbox
            checked={provisioningStatusForm.confirmed}
            onChange={(e) =>
              setProvisioningStatusForm((f) => ({
                ...f,
                confirmed: e.target.checked,
              }))
            }
          >
            Provisionnement confirmé
          </Checkbox>
          <Field label="Système externe">
            <Input
              placeholder="ex. plateforme-abonnement"
              value={provisioningStatusForm.externalSystem}
              onChange={(e) =>
                setProvisioningStatusForm((f) => ({
                  ...f,
                  externalSystem: e.target.value,
                }))
              }
            />
          </Field>
          <Field label="Référence externe">
            <Input
              placeholder="Réf. externe (facultatif)"
              value={provisioningStatusForm.externalRef}
              onChange={(e) =>
                setProvisioningStatusForm((f) => ({
                  ...f,
                  externalRef: e.target.value,
                }))
              }
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:sales:discounts:request">
        <EdgeFormModal
          open={requestDiscountOpen}
          onOpenChange={setRequestDiscountOpen}
          title="Demander une remise"
          onSubmit={() => createDiscount.mutate()}
          submitting={createDiscount.isPending}
          submitLabel="Demander une remise"
          testId="request-discount-form"
          validateStep={(index) =>
            index === 0
              ? discountForm.opportunityId
                ? true
                : "Sélectionnez une opportunité."
              : discountForm.justification.trim()
                ? true
                : "La justification est obligatoire."
          }
          steps={[
            {
              id: "opportunity",
              label: "Opportunité",
              content: (
                <ListOrUuidField
                  value={discountForm.opportunityId}
                  onChange={(opportunityId) =>
                    setDiscountForm((f) => ({ ...f, opportunityId }))
                  }
                  options={opportunityPickOptions}
                  placeholder="Sélectionner une opportunité"
                  fallbackPlaceholder="ID de l’opportunité"
                  required
                />
              ),
            },
            {
              id: "amounts",
              label: "Montants et justification",
              content: (
                <>
                  <input
                    className={fieldControlClass}
                    placeholder="Montant catalogue"
                    value={discountForm.listAmount}
                    onChange={(e) =>
                      setDiscountForm((f) => ({
                        ...f,
                        listAmount: e.target.value,
                      }))
                    }
                  />
                  <input
                    className={fieldControlClass}
                    placeholder="Montant demandé"
                    value={discountForm.requestedAmount}
                    onChange={(e) =>
                      setDiscountForm((f) => ({
                        ...f,
                        requestedAmount: e.target.value,
                      }))
                    }
                  />
                  <input
                    className={fieldControlClass}
                    placeholder="Justification"
                    value={discountForm.justification}
                    onChange={(e) =>
                      setDiscountForm((f) => ({
                        ...f,
                        justification: e.target.value,
                      }))
                    }
                    required
                  />
                </>
              ),
            },
          ]}
        />
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:sales:contracts:read">
        <EdgePermissionGate permission="platform:sales:contracts:manage">
          <EdgeFormModal
            open={newContractOpen}
            onOpenChange={setNewContractOpen}
            title="Créer un contrat"
            onSubmit={() => createContract.mutate()}
            submitting={createContract.isPending}
            submitLabel="Créer un contrat"
            testId="new-contract-form"
          >
            <ListOrUuidField
              value={contractForm.opportunityId}
              onChange={(opportunityId) =>
                setContractForm((f) => ({ ...f, opportunityId }))
              }
              options={opportunityPickOptions}
              placeholder="Sélectionner une opportunité"
              fallbackPlaceholder="ID de l’opportunité"
              required
            />
            <input
              className={fieldControlClass}
              placeholder="Valeur du contrat"
              value={contractForm.contractValue}
              onChange={(e) =>
                setContractForm((f) => ({
                  ...f,
                  contractValue: e.target.value,
                }))
              }
            />
          </EdgeFormModal>

          <EdgeFormModal
            open={newAmendmentOpen}
            onOpenChange={setNewAmendmentOpen}
            title="Créer un avenant au contrat"
            onSubmit={() => createAmendment.mutate()}
            submitting={createAmendment.isPending}
            submitLabel="Créer un avenant"
            error={
              createAmendment.isError
                ? ((createAmendment.error as EdgeApiError)?.message ??
                  "La création de l’avenant a échoué")
                : null
            }
            testId="new-amendment-form"
          >
            <Field label="Contrat" required>
              <ListOrUuidField
                value={amendmentForm.contractId}
                onChange={(contractId) =>
                  setAmendmentForm((f) => ({ ...f, contractId }))
                }
                options={contractPickOptions}
                placeholder="Sélectionner un contrat"
                fallbackPlaceholder="ID du contrat"
                required
              />
            </Field>
            <Field label="Résumé" required>
              <Textarea
                value={amendmentForm.summary}
                onChange={(e) =>
                  setAmendmentForm((f) => ({ ...f, summary: e.target.value }))
                }
                placeholder="Résumé de l’avenant"
                required
              />
            </Field>
            <Field label="Modifications (objet JSON)">
              <Textarea
                value={amendmentForm.changesJson}
                onChange={(e) =>
                  setAmendmentForm((f) => ({
                    ...f,
                    changesJson: e.target.value,
                  }))
                }
                placeholder='{"term":"extended","months":12}'
                rows={4}
              />
            </Field>
            <Field label="Clé d’idempotence">
              <Input
                value={amendmentForm.idempotencyKey}
                onChange={(e) =>
                  setAmendmentForm((f) => ({
                    ...f,
                    idempotencyKey: e.target.value,
                  }))
                }
                placeholder="En-tête Idempotency-Key facultatif"
              />
            </Field>
          </EdgeFormModal>
        </EdgePermissionGate>
        <EdgePermissionGate permission="platform:sales:contracts:approve">
          <EdgeFormModal
            open={executeAmendmentOpen}
            onOpenChange={setExecuteAmendmentOpen}
            title="Exécuter l’avenant"
            onSubmit={() => executeAmendment.mutate()}
            submitting={executeAmendment.isPending}
            submitLabel="Exécuter l’avenant"
            testId="execute-amendment-form"
          >
            <ListOrUuidField
              className="min-w-[16rem] flex-1"
              value={amendmentExecuteId}
              onChange={setAmendmentExecuteId}
              options={amendmentPickOptions}
              placeholder="Sélectionner un avenant"
              fallbackPlaceholder="ID de l’avenant à exécuter"
              required
            />
          </EdgeFormModal>
        </EdgePermissionGate>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:sales:orders:manage">
        <EdgeFormModal
          open={newOrderOpen}
          onOpenChange={setNewOrderOpen}
          title="Créer une commande"
          onSubmit={() => createOrder.mutate()}
          submitting={createOrder.isPending}
          submitLabel="Créer une commande"
          testId="new-order-form"
        >
          <ListOrUuidField
            value={orderForm.contractId}
            onChange={(contractId) =>
              setOrderForm((f) => ({ ...f, contractId }))
            }
            options={contractPickOptions}
            placeholder="Sélectionner un contrat"
            fallbackPlaceholder="ID du contrat (signé)"
          />
          <ListOrUuidField
            value={orderForm.opportunityId}
            onChange={(opportunityId) =>
              setOrderForm((f) => ({ ...f, opportunityId }))
            }
            options={opportunityPickOptions}
            placeholder="Sélectionner une opportunité"
            fallbackPlaceholder="ID de l’opportunité (facultatif)"
          />
        </EdgeFormModal>

        <EdgeFormModal
          open={orderLinesOpen}
          onOpenChange={setOrderLinesOpen}
          title="Lignes de commande"
          onSubmit={() => setOrderLines.mutate()}
          submitting={setOrderLines.isPending}
          submitLabel="Enregistrer les lignes"
          testId="order-lines-form"
        >
          <input
            className={fieldControlClass}
            value={orderLineForm.description}
            onChange={(e) =>
              setOrderLineForm((f) => ({
                ...f,
                description: e.target.value,
              }))
            }
          />
          <input
            className={fieldControlClass}
            value={orderLineForm.quantity}
            onChange={(e) =>
              setOrderLineForm((f) => ({
                ...f,
                quantity: e.target.value,
              }))
            }
          />
          <input
            className={fieldControlClass}
            value={orderLineForm.unitPrice}
            onChange={(e) =>
              setOrderLineForm((f) => ({
                ...f,
                unitPrice: e.target.value,
              }))
            }
          />
        </EdgeFormModal>
      </EdgePermissionGate>

    </EdgeStudioShell>
  );
}

function metricOrUnavailable(value: unknown): number | string {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "" && !Number.isNaN(Number(value))) {
    return Number(value);
  }
  return "Indisponible";
}

function MetricCard({
  label,
  value,
}: {
  label: string;
  value: number | string;
}) {
  return (
    <div className="rounded-xl border border-border/70 p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p
        className={
          typeof value === "number"
            ? "mt-2 font-display text-3xl tabular-nums"
            : "mt-2 type-md text-[var(--text-muted)]"
        }
      >
        {value}
      </p>
    </div>
  );
}
