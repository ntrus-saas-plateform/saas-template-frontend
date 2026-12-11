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
    label: "Overview",
    permission: "platform:sales:analytics:read",
  },
  {
    id: "accounts",
    label: "Accounts",
    permission: "platform:sales:accounts:read",
  },
  {
    id: "contacts",
    label: "Contacts",
    permission: "platform:sales:contacts:read",
  },
  { id: "leads", label: "Lead Inbox", permission: "platform:sales:leads:read" },
  {
    id: "opportunities",
    label: "Opportunities",
    permission: "platform:sales:opportunities:read",
  },
  {
    id: "pipeline",
    label: "Pipeline",
    permission: "platform:sales:opportunities:read",
  },
  {
    id: "activities",
    label: "Activities",
    permission: "platform:sales:activities:manage",
  },
  {
    id: "quotes",
    label: "Quotes",
    permission: "platform:sales:quotes:read",
  },
  {
    id: "proposals",
    label: "Proposals",
    permission: "platform:sales:proposals:manage",
  },
  {
    id: "consulting",
    label: "Consulting",
    permission: "platform:sales:assessments:manage",
  },
  {
    id: "dealdesk",
    label: "Deal Desk",
    permission: "platform:sales:discounts:request",
  },
  {
    id: "contracts",
    label: "Contracts",
    permission: "platform:sales:contracts:read",
  },
  {
    id: "orders",
    label: "Orders",
    permission: "platform:sales:orders:manage",
  },
  {
    id: "governance",
    label: "Governance",
    permission: "platform:sales:governance:manage",
  },
  {
    id: "performance",
    label: "Performance",
    permission: "platform:sales:analytics:read",
  },
  { id: "teams", label: "Teams", permission: "platform:sales:teams:read" },
  {
    id: "partners",
    label: "Partners",
    permission: "platform:sales:opportunities:read",
  },
  {
    id: "tasks",
    label: "Tasks",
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
    title: "Quotes & orders",
    itemIds: ["quotes", "proposals", "dealdesk", "contracts", "orders"],
  },
  { title: "Consulting", itemIds: ["consulting"] },
  { title: "Governance", itemIds: ["governance", "performance"] },
  { title: "Organization", itemIds: ["teams", "partners"] },
];

export default function EdgeSalesPage() {
  return (
    <Suspense fallback={<EdgeLoadingState label="Loading sales studio…" />}>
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
    description: "Plan subscription",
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
    description: "Line 1",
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
      setEngineResult(`Lead score: ${JSON.stringify(data)}`);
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
        description: "Plan subscription",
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
          throw new Error("Questions must be a JSON array");
        }
        questions = parsed;
      } catch (err) {
        throw new Error(
          err instanceof Error ? err.message : "Invalid questions JSON",
        );
      }
      if (!questions.length) {
        throw new Error("At least one question is required");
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
            throw new Error("Changes must be a JSON object");
          }
          changes = parsed as Record<string, unknown>;
        } catch (err) {
          throw new Error(
            err instanceof Error ? err.message : "Invalid changes JSON",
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
      label: `${id.slice(0, 8)}… · marketing lead`,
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
          label: `Lead ${id.slice(0, 8)}… · ${String(l.status ?? "lead")}`,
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
          label: `${String(o.name ?? o.code ?? id).slice(0, 36)} · offer`,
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

  if (platformLoading) return <EdgeLoadingState label="Loading sales…" />;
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
      title="Sales studio"
      domainLabel="Sales"
      description="End-to-end commercial cycle: CRM, pipeline, quotes, deal desk, contracts, orders and handoff. Accounts are not tenants; provisioning stays outside P4."
      groups={studioGroups}
      section={tab}
      onSectionChange={(id) => setTab(id as Tab)}
      actions={
        <input
          className={fieldControlClass + " min-w-[14rem]"}
          placeholder="Search accounts, contacts, opps…"
          value={searchQ}
          onChange={(e) => setSearchQ(e.target.value)}
          aria-label="Global sales search"
        />
      }
    >
      {searchQ.trim().length >= 2 ? (
        <ul className="max-h-48 overflow-auto rounded-[var(--radius-md)] border border-[var(--border)] type-sm">
          {searchQuery.isLoading ? (
            <li className="p-3 text-[var(--text-muted)]">Searching…</li>
          ) : !((searchQuery.data?.data as unknown[] | undefined) ?? []).length ? (
            <li className="p-3 text-[var(--text-muted)]">No matches</li>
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
          <EdgeLoadingState label="Loading overview…" />
        ) : overviewQuery.isError ? (
          <EdgeErrorState
            description={
              overviewQuery.error instanceof Error
                ? overviewQuery.error.message
                : "Failed to load overview"
            }
            onRetry={() => void overviewQuery.refetch()}
          />
        ) : (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <MetricCard
                label="Accounts"
                value={
                  overview?.accountsTotal != null
                    ? overview.accountsTotal
                    : "Unavailable"
                }
              />
              <MetricCard
                label="Sales leads"
                value={
                  overview?.leadsTotal != null
                    ? overview.leadsTotal
                    : "Unavailable"
                }
              />
              <MetricCard
                label="Inbox pending"
                value={
                  overview?.inboxPending != null
                    ? overview.inboxPending
                    : "Unavailable"
                }
              />
              <MetricCard
                label="Open tasks"
                value={
                  overview?.openTasks != null
                    ? overview.openTasks
                    : "Unavailable"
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
              <h2 className="text-sm font-medium">Sales engine</h2>
              <p className="text-xs text-muted-foreground">
                Beachhead stages:{" "}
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
                    Evaluate BANT
                  </Button>
                </div>
                <div className="grid gap-2 rounded-lg border border-border/50 p-3 sm:grid-cols-2">
                  <p className="sm:col-span-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Lead score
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
                      Score lead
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
                  <h2 className="text-sm font-medium">Find duplicates</h2>
                  <Button
                    size="sm"
                    data-testid="find-duplicates-open"
                    onClick={() => {
                      setDuplicateResult(null);
                      setFindDuplicatesOpen(true);
                    }}
                  >
                    Search duplicates
                  </Button>
                </div>
                <div className="space-y-3">
                  <h2 className="text-sm font-medium">Merge accounts</h2>
                  <Button
                    size="sm"
                    data-testid="merge-accounts-open"
                    onClick={() => setMergeAccountsOpen(true)}
                  >
                    Merge
                  </Button>
                </div>
                <div className="space-y-3">
                  <h2 className="text-sm font-medium">Account relationship</h2>
                  <Button
                    size="sm"
                    data-testid="add-relationship-open"
                    onClick={() => {
                      addAccountRelationship.reset();
                      setAddRelationshipOpen(true);
                    }}
                  >
                    Add relationship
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
                  New contact
                </h2>
                <div className="sm:col-span-2">
                  <Button
                    size="sm"
                    data-testid="new-contact-open"
                    onClick={() => setNewContactOpen(true)}
                  >
                    Create contact
                  </Button>
                </div>
              </div>
            </EdgePermissionGate>
            {contactsQuery.isLoading ? (
              <EdgeLoadingState label="Loading contacts…" />
            ) : !contacts?.length ? (
              <EdgeEmptyState title="No contacts yet" />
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
                  Receive into inbox
                </Button>
              </div>
            </EdgePermissionGate>

            <div className="flex flex-wrap items-end gap-3">
              <Field label="Reject reason code">
                <Input
                  className="max-w-xs"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="NO_FIT"
                />
              </Field>
              <Field label="Reject reason text">
                <Input
                  className="min-w-[16rem] max-w-md"
                  value={rejectReasonText}
                  onChange={(e) => setRejectReasonText(e.target.value)}
                  placeholder="Optional explanation"
                />
              </Field>
            </div>

            {leadsQuery.isLoading ? (
              <EdgeLoadingState label="Loading lead inbox…" />
            ) : !leads?.length ? (
              <EdgeEmptyState title="Sales lead inbox is empty" />
            ) : (
              <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
                {(leads as Record<string, unknown>[]).map((l) => (
                  <li
                    key={String(l.id)}
                    className="flex flex-wrap items-center gap-3 p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm">
                        Lead {String(l.id).slice(0, 8)}…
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
                        Accept
                      </Button>
                    </EdgePermissionGate>
                    <EdgePermissionGate permission="platform:sales:leads:reject">
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={rejectLead.isPending}
                        onClick={() => rejectLead.mutate(String(l.id))}
                      >
                        Reject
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
                        Qualify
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
                  New opportunity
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
                    Create opportunity
                  </Button>
                </div>
              </div>
            </EdgePermissionGate>
            {opportunitiesQuery.isLoading ? (
              <EdgeLoadingState label="Loading opportunities…" />
            ) : !opportunities?.length ? (
              <EdgeEmptyState title="No opportunities yet" />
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
              <EdgeLoadingState label="Loading pipeline…" />
            ) : pipelineQuery.isError ? (
              <EdgeErrorState
                error={pipelineQuery.error}
                onRetry={() => void pipelineQuery.refetch()}
              />
            ) : boardUsable ? (
              <>
                <p className="text-sm text-muted-foreground">
                  {pipelineBoard?.pipeline?.name ?? "Pipeline"} — stage moves
                  are validated server-side; Closed Won is gated.
                </p>
                {transitionOpp.isError ? (
                  <p className="text-sm text-destructive">
                    {(transitionOpp.error as EdgeApiError)?.message ??
                      "Stage transition failed"}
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
                                <option value="">Move to…</option>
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
                            Empty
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
                  Pipeline board unavailable — showing opportunity list. Open an
                  opportunity to transition stages.
                </p>
                {opportunitiesQuery.isLoading ? (
                  <EdgeLoadingState label="Loading opportunities…" />
                ) : !opportunities?.length ? (
                  <EdgeEmptyState title="No opportunities in pipeline" />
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
                            {String(o.opportunityNumber)} · stage{" "}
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
              <h2 className="text-sm font-medium">Teams</h2>
              <EdgePermissionGate permission="platform:sales:teams:manage">
                <div className="flex flex-wrap gap-3 rounded-xl border border-border/70 p-4">
                  <Button
                    size="sm"
                    data-testid="new-team-open"
                    onClick={() => setNewTeamOpen(true)}
                  >
                    Create team
                  </Button>
                  <Button
                    size="sm"
                    data-testid="add-team-member-open"
                    onClick={() => {
                      addTeamMember.reset();
                      setAddTeamMemberOpen(true);
                    }}
                  >
                    Add team member
                  </Button>
                </div>
              </EdgePermissionGate>
              {!teams.length ? (
                <EdgeEmptyState title="No sales teams yet" />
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
              <h2 className="text-sm font-medium">Territories</h2>
              <EdgePermissionGate permission="platform:sales:teams:manage">
                <div className="flex flex-wrap gap-3 rounded-xl border border-border/70 p-4">
                  <Button
                    size="sm"
                    data-testid="new-territory-open"
                    onClick={() => setNewTerritoryOpen(true)}
                  >
                    Create territory
                  </Button>
                </div>
              </EdgePermissionGate>
              {territoriesQuery.isLoading ? (
                <EdgeLoadingState label="Loading territories…" />
              ) : !territories.length ? (
                <EdgeEmptyState title="No territories yet" />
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
                Log activity
              </Button>
            </div>

            <div className="grid gap-3 rounded-xl border border-border/70 p-4 md:grid-cols-3">
              <h2 className="md:col-span-3 text-sm font-medium">Add note</h2>
              <div className="md:col-span-3">
                <Button
                  size="sm"
                  data-testid="add-note-open"
                  onClick={() => {
                    createNote.reset();
                    setAddNoteOpen(true);
                  }}
                >
                  Save note
                </Button>
              </div>
            </div>

            {activitiesQuery.isLoading ? (
              <EdgeLoadingState label="Loading activities…" />
            ) : !activities.length ? (
              <EdgeEmptyState title="No activities yet" />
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
                  Create quote
                </Button>
              </div>
            </EdgePermissionGate>
            {quotesQuery.isLoading ? (
              <EdgeLoadingState label="Loading quotes…" />
            ) : !quotes.length ? (
              <EdgeEmptyState title="No quotes yet" />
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
                        Detail
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {quoteInspectId ? (
              <div className="space-y-3 rounded-xl border border-border/70 p-4">
                <h2 className="text-sm font-medium">Quote detail</h2>
                {quoteDetailQuery.isLoading ? (
                  <EdgeLoadingState label="Loading quote…" />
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
                      Transition quote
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
              <EdgeLoadingState label="Loading proposals…" />
            ) : !asRecordList(proposalsQuery.data).length ? (
              <EdgeEmptyState title="No proposals yet" />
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
                Create questionnaire
              </Button>
              <Button
                size="sm"
                data-testid="complete-assessment-open"
                onClick={() => setCompleteAssessmentOpen(true)}
              >
                Complete assessment
              </Button>
            </div>
            {questionnairesQuery.isLoading ? (
              <EdgeLoadingState label="Loading questionnaires…" />
            ) : !asRecordList(questionnairesQuery.data).length ? (
              <EdgeEmptyState title="No discovery questionnaires yet" />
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
              <EdgeLoadingState label="Loading approvals…" />
            ) : !asRecordList(approvalsQuery.data).length ? (
              <EdgeEmptyState title="No pending approvals" />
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
                        Approve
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
                        Reject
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
                        Request changes
                      </Button>
                    </li>
                  ),
                )}
              </ul>
            )}
            {decideApproval.isError ? (
              <p className="text-sm text-destructive">
                {(decideApproval.error as EdgeApiError)?.message ??
                  "Decision failed"}
              </p>
            ) : null}
            <div className="space-y-3 rounded-xl border border-border/70 p-4">
              <h3 className="font-medium">Record visibility grant</h3>
              <div className="grid gap-3 md:grid-cols-2">
                <Button
                  size="sm"
                  data-testid="grant-visibility-open"
                  onClick={() => setGrantVisibilityOpen(true)}
                >
                  Grant visibility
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
                  Assert access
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
                  Register partner opportunity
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
                    Register
                  </Button>
                </div>
              </div>
            </EdgePermissionGate>
            {partnersQuery.isLoading ? (
              <EdgeLoadingState label="Loading partner opportunities…" />
            ) : !partnerItems.length ? (
              <EdgeEmptyState title="No partner opportunities" />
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
                            Accept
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
                            Reject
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
                          Convert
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
                Request discount
              </Button>
            </div>
            {!discounts.length ? (
              <EdgeEmptyState title="No discount requests" />
            ) : (
              <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
                {(discounts as Record<string, unknown>[]).map((d) => (
                  <li key={String(d.id)} className="p-4">
                    <p className="font-medium">
                      {String(d.discountPercent)}% · {String(d.status)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Level {String(d.requiredApprovalLevel)} ·{" "}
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
                  Create contract
                </Button>
                <Button
                  size="sm"
                  data-testid="new-amendment-open"
                  onClick={() => setNewAmendmentOpen(true)}
                >
                  Create amendment
                </Button>
              </div>
            </EdgePermissionGate>
            {!contracts.length ? (
              <EdgeEmptyState title="No contracts yet" />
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
                  Execute amendment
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
                Create order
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
                  Receive provisioning status
                </Button>
              </EdgePermissionGate>
            </div>
            {!orders.length ? (
              <EdgeEmptyState title="No sales orders yet" />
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
                        Lines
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
                          Handoff
                        </Button>
                      </EdgePermissionGate>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {orderOpsId ? (
              <div className="space-y-3 rounded-xl border border-border/70 p-4">
                <h2 className="text-sm font-medium">Order lines &amp; transition</h2>
                {orderLinesQuery.isLoading ? (
                  <EdgeLoadingState label="Loading lines…" />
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
                    Save lines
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
                    Transition order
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
              <EdgeLoadingState label="Loading performance…" />
            ) : performanceQuery.isError && forecastQuery.isError ? (
              <EdgeErrorState
                description="Sales performance overview unavailable."
                onRetry={() => {
                  void performanceQuery.refetch();
                  void forecastQuery.refetch();
                }}
              />
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <MetricCard
                    label="Open opps"
                    value={metricOrUnavailable(performance?.openOpportunities)}
                  />
                  <MetricCard
                    label="Won"
                    value={metricOrUnavailable(performance?.wonOpportunities)}
                  />
                  <MetricCard
                    label="Pipeline"
                    value={metricOrUnavailable(performance?.pipelineValue)}
                  />
                  <MetricCard
                    label="Weighted forecast"
                    value={metricOrUnavailable(forecast?.amount)}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  {String(
                    performance?.disclaimer ??
                      "Projections only — not recognized revenue.",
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
                Add task
              </Button>
            </div>
            {!tasks.length ? (
              <EdgeEmptyState title="No open tasks" />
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
                      Complete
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
        submitLabel="Evaluate BANT"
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
        title="Lead score"
        onSubmit={() => runLeadScore.mutate()}
        submitting={runLeadScore.isPending}
        submitLabel="Score lead"
        testId="lead-score-form"
      >
        {(
          [
            ["fitScore", "Fit"],
            ["intentScore", "Intent"],
            ["engagementScore", "Engagement"],
            ["readinessScore", "Readiness"],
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
            title="New commercial account"
            onSubmit={() => createAccount.mutate()}
            submitting={createAccount.isPending}
            submitLabel="Create account"
            error={
              createAccount.isError
                ? ((createAccount.error as EdgeApiError)?.message ??
                  "Create failed")
                : null
            }
            testId="new-account-form"
            validateStep={(index) =>
              index === 0
                ? accountForm.legalName.trim()
                  ? true
                  : "Legal name is required."
                : true
            }
            steps={[
              {
                id: "identity",
                label: "Identity",
                content: (
                  <>
                    <Field label="Legal name" required>
                      <Input
                        placeholder="Legal name"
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
                    <Field label="Trade name">
                      <Input
                        placeholder="Trade / DBA name"
                        value={accountForm.tradeName}
                        onChange={(e) =>
                          setAccountForm((s) => ({
                            ...s,
                            tradeName: e.target.value,
                          }))
                        }
                      />
                    </Field>
                    <Field label="Country">
                      <Input
                        placeholder="Country"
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
                label: "Enrichment",
                content: (
                  <>
                    <Field label="Email domain">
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
                    <Field label="Industry">
                      <Input
                        placeholder="Industry"
                        value={accountForm.industry}
                        onChange={(e) =>
                          setAccountForm((s) => ({
                            ...s,
                            industry: e.target.value,
                          }))
                        }
                      />
                    </Field>
                    <Field label="Company size">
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
                      Vertical scope:{" "}
                      {activeVerticalId
                        ? `${activeVerticalId.slice(0, 8)}… (active workspace)`
                        : "none — create from a Vertical Workspace to attach verticalId"}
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
            title="Find duplicates"
            onSubmit={() => findDuplicates.mutate()}
            submitting={findDuplicates.isPending}
            submitLabel="Search duplicates"
            testId="find-duplicates-form"
          >
            <input
              className={fieldControlClass}
              placeholder="Legal name"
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
              placeholder="Email domain (optional)"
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
            title="Merge accounts"
            onSubmit={() => mergeAccounts.mutate()}
            submitting={mergeAccounts.isPending}
            submitLabel="Merge"
            testId="merge-accounts-form"
          >
            <ListOrUuidField
              value={mergeForm.survivingAccountId}
              onChange={(survivingAccountId) =>
                setMergeForm((f) => ({ ...f, survivingAccountId }))
              }
              options={accountPickOptions}
              placeholder="Survivor account"
              fallbackPlaceholder="Survivor account ID"
              required
            />
            <ListOrUuidField
              value={mergeForm.mergedAccountId}
              onChange={(mergedAccountId) =>
                setMergeForm((f) => ({ ...f, mergedAccountId }))
              }
              options={accountPickOptions}
              placeholder="Merged-away account"
              fallbackPlaceholder="Merged account ID"
              required
            />
            <input
              className={fieldControlClass}
              placeholder="Reason"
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
            title="Add account relationship"
            description="Link two commercial accounts (parent, subsidiary, partner, etc.)."
            onSubmit={() => addAccountRelationship.mutate()}
            submitting={addAccountRelationship.isPending}
            submitLabel="Add relationship"
            error={
              addAccountRelationship.isError
                ? ((addAccountRelationship.error as EdgeApiError)?.message ??
                  "Relationship failed")
                : null
            }
            testId="add-relationship-form"
          >
            <Field label="From account" required>
              <ListOrUuidField
                value={relationshipForm.fromAccountId}
                onChange={(fromAccountId) =>
                  setRelationshipForm((f) => ({ ...f, fromAccountId }))
                }
                options={accountPickOptions}
                placeholder="Select from account"
                fallbackPlaceholder="From account ID"
                required
              />
            </Field>
            <Field label="To account" required>
              <ListOrUuidField
                value={relationshipForm.toAccountId}
                onChange={(toAccountId) =>
                  setRelationshipForm((f) => ({ ...f, toAccountId }))
                }
                options={accountPickOptions}
                placeholder="Select to account"
                fallbackPlaceholder="To account ID"
                required
              />
            </Field>
            <Field label="Relationship type" required>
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
                placeholder="Optional notes"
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
            title="New contact"
            onSubmit={() => createContact.mutate()}
            submitting={createContact.isPending}
            submitLabel="Create contact"
            testId="new-contact-form"
            validateStep={(index) =>
              index === 0
                ? contactForm.accountId
                  ? true
                  : "Select an account."
                : contactForm.firstName.trim() && contactForm.lastName.trim()
                  ? true
                  : "First and last name are required."
            }
            steps={[
              {
                id: "account",
                label: "Account",
                content: (
                  <ListOrUuidField
                    value={contactForm.accountId}
                    onChange={(accountId) =>
                      setContactForm((s) => ({ ...s, accountId }))
                    }
                    options={accountPickOptions}
                    placeholder="Select account"
                    fallbackPlaceholder="Account ID"
                    required
                  />
                ),
              },
              {
                id: "identity",
                label: "Identity",
                content: (
                  <>
                    <input
                      className={fieldControlClass}
                      placeholder="Email"
                      value={contactForm.email}
                      onChange={(e) =>
                        setContactForm((s) => ({ ...s, email: e.target.value }))
                      }
                    />
                    <input
                      className={fieldControlClass}
                      placeholder="First name"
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
                      placeholder="Last name"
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
            title="Receive lead"
            onSubmit={() => receiveLead.mutate()}
            submitting={receiveLead.isPending}
            submitLabel="Receive into inbox"
            error={
              receiveLead.isError
                ? ((receiveLead.error as EdgeApiError)?.message ??
                  "Receive failed")
                : null
            }
            testId="receive-lead-form"
          >
            <div className="min-w-[16rem] flex-1 space-y-1">
              <label className="text-xs text-muted-foreground">
                Marketing lead ID (P3)
              </label>
              <ListOrUuidField
                value={receiveLeadId}
                onChange={setReceiveLeadId}
                options={marketingLeadPickOptions}
                placeholder="Select marketing lead ID"
                fallbackPlaceholder="UUID from marketing lead"
                required
              />
            </div>
          </EdgeFormModal>
        </EdgePermissionGate>

        <EdgePermissionGate permission="platform:sales:leads:qualify">
          <EdgeFormModal
            open={qualifyLeadOpen}
            onOpenChange={setQualifyLeadOpen}
            title="Qualify sales lead"
            description="Confirm need, vertical fit, and decision capacity before qualifying."
            onSubmit={() => qualifyLead.mutate()}
            submitting={qualifyLead.isPending}
            submitLabel="Qualify lead"
            error={
              qualifyLead.isError
                ? ((qualifyLead.error as EdgeApiError)?.message ??
                  "Qualify failed")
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
              Need confirmed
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
              Vertical fit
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
              Decision capacity
            </Checkbox>
            <Field label="Budget indicative">
              <Input
                placeholder="e.g. 50k ARR"
                value={qualifyForm.budgetIndicative}
                onChange={(e) =>
                  setQualifyForm((s) => ({
                    ...s,
                    budgetIndicative: e.target.value,
                  }))
                }
              />
            </Field>
            <Field label="Decision timeline">
              <Input
                placeholder="e.g. Q2 / 30 days"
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
            title="New opportunity"
            onSubmit={() => createOpportunity.mutate()}
            submitting={createOpportunity.isPending}
            submitLabel="Create opportunity"
            error={
              createOpportunity.isError
                ? ((createOpportunity.error as EdgeApiError)?.message ??
                  "Create failed")
                : null
            }
            testId="new-opportunity-form"
            validateStep={(index) =>
              index === 0
                ? oppForm.name.trim() && oppForm.accountId
                  ? true
                  : "Name and account are required."
                : true
            }
            steps={[
              {
                id: "identification",
                label: "Identification",
                content: (
                  <>
                    <Field label="Opportunity name" required>
                      <Input
                        placeholder="Opportunity name"
                        value={oppForm.name}
                        onChange={(e) =>
                          setOppForm((s) => ({ ...s, name: e.target.value }))
                        }
                        required
                      />
                    </Field>
                    <Field label="Account" required>
                      <ListOrUuidField
                        value={oppForm.accountId}
                        onChange={(accountId) =>
                          setOppForm((s) => ({ ...s, accountId }))
                        }
                        options={accountPickOptions}
                        placeholder="Select account"
                        fallbackPlaceholder="Account ID"
                        required
                      />
                    </Field>
                    <Field label="Sales lead">
                      <ListOrUuidField
                        value={oppForm.salesLeadId}
                        onChange={(salesLeadId) =>
                          setOppForm((s) => ({ ...s, salesLeadId }))
                        }
                        options={salesLeadPickOptions}
                        placeholder="Select sales lead (optional)"
                        fallbackPlaceholder="Sales lead ID"
                      />
                    </Field>
                    <Field label="Vertical">
                      <ListOrUuidField
                        value={oppForm.productId}
                        onChange={(productId) =>
                          setOppForm((s) => ({ ...s, productId }))
                        }
                        options={productPickOptions}
                        placeholder="Select vertical (optional)"
                        fallbackPlaceholder="Vertical ID"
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
                    <Field label="Estimated value">
                      <Input
                        placeholder="Estimated value"
                        value={oppForm.estimatedValue}
                        onChange={(e) =>
                          setOppForm((s) => ({
                            ...s,
                            estimatedValue: e.target.value,
                          }))
                        }
                      />
                    </Field>
                    <Field label="Currency">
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
                    <Field label="Need summary">
                      <Textarea
                        placeholder="Need summary"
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
            title="Register partner opportunity"
            onSubmit={() => registerPartner.mutate()}
            submitting={registerPartner.isPending}
            submitLabel="Register"
            error={
              registerPartner.isError
                ? ((registerPartner.error as EdgeApiError)?.message ??
                  "Register failed")
                : null
            }
            testId="register-partner-form"
            validateStep={(index) =>
              index === 0
                ? partnerForm.partnerCode.trim() &&
                  partnerForm.accountName.trim()
                  ? true
                  : "Partner code and account name are required."
                : true
            }
            steps={[
              {
                id: "partner",
                label: "Partner",
                content: (
                  <>
                    <input
                      className={fieldControlClass}
                      placeholder="Partner code"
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
                      placeholder="Account name"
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
                label: "Territory & MRR",
                content: (
                  <>
                    <input
                      className={fieldControlClass}
                      placeholder="Territory code"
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
                      placeholder="Estimated MRR"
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
            title="Create team"
            onSubmit={() => createTeam.mutate()}
            submitting={createTeam.isPending}
            submitLabel="Create team"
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
              placeholder="Name"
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
            title="Create territory"
            onSubmit={() => createTerritory.mutate()}
            submitting={createTerritory.isPending}
            submitLabel="Create territory"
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
              placeholder="Name"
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
              placeholder="Country"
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
            title="Add team member"
            description="Assign an administrator to a sales team with an optional territory."
            onSubmit={() => addTeamMember.mutate()}
            submitting={addTeamMember.isPending}
            submitLabel="Add member"
            error={
              addTeamMember.isError
                ? ((addTeamMember.error as EdgeApiError)?.message ??
                  "Add member failed")
                : null
            }
            testId="add-team-member-form"
          >
            <Field label="Team" required>
              <ListOrUuidField
                value={teamMemberForm.teamId}
                onChange={(teamId) =>
                  setTeamMemberForm((f) => ({ ...f, teamId }))
                }
                options={teamPickOptions}
                placeholder="Select team"
                fallbackPlaceholder="Team ID"
                required
              />
            </Field>
            <Field label="Administrator" required>
              <ListOrUuidField
                value={teamMemberForm.administratorId}
                onChange={(administratorId) =>
                  setTeamMemberForm((f) => ({ ...f, administratorId }))
                }
                options={administratorPickOptions}
                placeholder="Select administrator"
                fallbackPlaceholder="Administrator ID"
                required
              />
            </Field>
            <Field label="Member role">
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
            <Field label="Territory">
              <ListOrUuidField
                value={teamMemberForm.territoryId}
                onChange={(territoryId) =>
                  setTeamMemberForm((f) => ({ ...f, territoryId }))
                }
                options={territoryPickOptions}
                placeholder="Select territory (optional)"
                fallbackPlaceholder="Territory ID (optional)"
              />
            </Field>
          </EdgeFormModal>
        </EdgePermissionGate>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:sales:activities:manage">
        <EdgeFormModal
          open={logActivityOpen}
          onOpenChange={setLogActivityOpen}
          title="Log activity"
          onSubmit={() => createActivity.mutate()}
          submitting={createActivity.isPending}
          submitLabel="Log activity"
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
            <option value="CALL">Call</option>
            <option value="MEETING">Meeting</option>
            <option value="DEMO">Demo</option>
            <option value="EMAIL">Email</option>
            <option value="FOLLOW_UP">Follow-up</option>
          </Select>
          <Input
            placeholder="Subject"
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
            placeholder="Select opportunity"
            fallbackPlaceholder="Opportunity ID"
          />
        </EdgeFormModal>

        <EdgeFormModal
          open={addNoteOpen}
          onOpenChange={setAddNoteOpen}
          title="Add note"
          onSubmit={() => createNote.mutate()}
          submitting={createNote.isPending}
          submitLabel="Save note"
          error={
            createNote.isError
              ? ((createNote.error as EdgeApiError)?.message ?? "Note failed")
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
            placeholder="Select account (optional)"
            fallbackPlaceholder="Account ID (optional)"
          />
          <input
            className={fieldControlClass + " md:col-span-2"}
            placeholder="Note body"
            value={noteForm.body}
            onChange={(e) =>
              setNoteForm((s) => ({ ...s, body: e.target.value }))
            }
            required
          />
          {createNote.isSuccess ? (
            <p className="mt-2 text-sm text-muted-foreground">Note saved.</p>
          ) : null}
        </EdgeFormModal>

        <EdgeFormModal
          open={addTaskOpen}
          onOpenChange={setAddTaskOpen}
          title="Add task"
          onSubmit={() => createTask.mutate()}
          submitting={createTask.isPending}
          submitLabel="Add task"
          error={
            createTask.isError
              ? ((createTask.error as EdgeApiError)?.message ?? "Task failed")
              : null
          }
          testId="add-task-form"
        >
          <Field label="Title" required>
            <Input
              placeholder="Task title"
              value={taskForm.title}
              onChange={(e) =>
                setTaskForm((s) => ({ ...s, title: e.target.value }))
              }
              required
            />
          </Field>
          <Field label="Account">
            <ListOrUuidField
              value={taskForm.accountId}
              onChange={(accountId) =>
                setTaskForm((s) => ({ ...s, accountId }))
              }
              options={accountPickOptions}
              placeholder="Select account (optional)"
              fallbackPlaceholder="Account ID"
            />
          </Field>
          <Field label="Sales lead">
            <ListOrUuidField
              value={taskForm.salesLeadId}
              onChange={(salesLeadId) =>
                setTaskForm((s) => ({ ...s, salesLeadId }))
              }
              options={salesLeadPickOptions}
              placeholder="Select sales lead (optional)"
              fallbackPlaceholder="Sales lead ID"
            />
          </Field>
          <Field label="Priority">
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
          <Field label="Due at">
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
            title="Create quote"
            onSubmit={() => createQuote.mutate()}
            submitting={createQuote.isPending}
            submitLabel="Create quote"
            error={
              createQuote.isError
                ? ((createQuote.error as EdgeApiError)?.message ??
                  "Create failed")
                : null
            }
            testId="new-quote-form"
            validateStep={(index) =>
              index === 0
                ? quoteForm.opportunityId
                  ? true
                  : "Select an opportunity."
                : quoteForm.description.trim() &&
                    Number(quoteForm.quantity) > 0
                  ? true
                  : "Description and quantity are required."
            }
            steps={[
              {
                id: "opportunity",
                label: "Opportunity & offer",
                content: (
                  <>
                    <Field label="Opportunity" required>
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
                        placeholder="Select opportunity"
                        fallbackPlaceholder="Opportunity ID"
                        required
                      />
                    </Field>
                    <Field
                      label="Offer configuration"
                      hint="Optional — from opportunity offers"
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
                        placeholder="Select offer (optional)"
                        fallbackPlaceholder="Offer configuration ID"
                      />
                    </Field>
                  </>
                ),
              },
              {
                id: "line",
                label: "Quote line",
                content: (
                  <>
                    <Field label="Plan" hint="Optional commercial plan ref">
                      <ListOrUuidField
                        value={quoteForm.planId}
                        onChange={(planId) =>
                          setQuoteForm((f) => ({ ...f, planId }))
                        }
                        options={planPickOptions}
                        placeholder="Select plan (optional)"
                        fallbackPlaceholder="Plan ID"
                      />
                    </Field>
                    <Field label="Line description" required>
                      <Input
                        placeholder="Line description"
                        value={quoteForm.description}
                        onChange={(e) =>
                          setQuoteForm((f) => ({
                            ...f,
                            description: e.target.value,
                          }))
                        }
                      />
                    </Field>
                    <Field label="Quantity" required>
                      <Input
                        type="number"
                        min={1}
                        step={1}
                        placeholder="Qty"
                        value={quoteForm.quantity}
                        onChange={(e) =>
                          setQuoteForm((f) => ({
                            ...f,
                            quantity: e.target.value,
                          }))
                        }
                      />
                    </Field>
                    <Field label="Unit price / amount" required>
                      <Input
                        type="number"
                        min={0}
                        step="0.01"
                        placeholder="Unit price"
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
          title="Create discovery questionnaire"
          onSubmit={() => createQuestionnaire.mutate()}
          submitting={createQuestionnaire.isPending}
          submitLabel="Create questionnaire"
          error={
            createQuestionnaire.isError
              ? ((createQuestionnaire.error as EdgeApiError)?.message ??
                "Create questionnaire failed")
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
              placeholder="e.g. DISCOVERY_V1"
              required
            />
          </Field>
          <Field label="Name" required>
            <Input
              value={questionnaireForm.name}
              onChange={(e) =>
                setQuestionnaireForm((f) => ({ ...f, name: e.target.value }))
              }
              placeholder="Questionnaire name"
              required
            />
          </Field>
          <Field label="Status" required>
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
          <Field label="Vertical">
            <ListOrUuidField
              value={questionnaireForm.productId}
              onChange={(productId) =>
                setQuestionnaireForm((f) => ({ ...f, productId }))
              }
              options={productPickOptions}
              placeholder="Select vertical (optional)"
              fallbackPlaceholder="Vertical ID"
            />
          </Field>
          <Field label="Questions (JSON array)" required>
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
          title="Complete assessment"
          onSubmit={() => completeAssessment.mutate()}
          submitting={completeAssessment.isPending}
          submitLabel="Complete assessment"
          testId="complete-assessment-form"
        >
          <ListOrUuidField
            value={assessmentActionId}
            onChange={setAssessmentActionId}
            options={assessmentPickOptions}
            placeholder="Select assessment"
            fallbackPlaceholder="Assessment ID"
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
            Validate solution fit
          </Button>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:sales:governance:manage">
        <EdgeFormModal
          open={grantVisibilityOpen}
          onOpenChange={setGrantVisibilityOpen}
          title="Record visibility grant"
          onSubmit={() => grantVisibility.mutate()}
          submitting={grantVisibility.isPending}
          submitLabel="Grant visibility"
          error={
            grantVisibility.isError
              ? ((grantVisibility.error as EdgeApiError)?.message ??
                "Grant failed")
              : null
          }
          testId="grant-visibility-form"
        >
          <Field label="Subject type" required>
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
          <Field label="Subject" required>
            <ListOrUuidField
              value={visibilitySubjectId}
              onChange={setVisibilitySubjectId}
              options={visibilitySubjectPickOptions}
              placeholder="Select subject"
              fallbackPlaceholder="Subject ID"
              required
            />
          </Field>
          <Field label="Grantee administrator ID">
            <Input
              placeholder="Grantee administrator ID (optional)"
              value={visibilityGranteeAdminId}
              onChange={(e) => setVisibilityGranteeAdminId(e.target.value)}
            />
          </Field>
          <Field label="Access level" required>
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
          title="Request sales handoff"
          description="Hand off this order into provisioning / subscription intake."
          onSubmit={() => requestHandoff.mutate()}
          submitting={requestHandoff.isPending}
          submitLabel="Request handoff"
          error={
            requestHandoff.isError
              ? ((requestHandoff.error as EdgeApiError)?.message ??
                "Handoff failed")
              : null
          }
          testId="request-handoff-form"
        >
          <p className="type-sm text-[var(--text-secondary)]">
            Order {handoffOrderId ? `${handoffOrderId.slice(0, 8)}…` : "—"}
          </p>
          <Checkbox
            checked={handoffRequireContract}
            onChange={(e) => setHandoffRequireContract(e.target.checked)}
          >
            Require contract
          </Checkbox>
        </EdgeFormModal>

        <EdgeFormModal
          open={receiveProvisioningOpen}
          onOpenChange={setReceiveProvisioningOpen}
          title="Receive provisioning status"
          description="Record provisioning confirmation for a sales handoff (does not fake fulfillment)."
          onSubmit={() => receiveProvisioningStatus.mutate()}
          submitting={receiveProvisioningStatus.isPending}
          submitLabel="Submit status"
          error={
            receiveProvisioningStatus.isError
              ? ((receiveProvisioningStatus.error as EdgeApiError)?.message ??
                "Provisioning status failed")
              : null
          }
          testId="receive-provisioning-form"
        >
          <Field label="Handoff" required>
            <ListOrUuidField
              value={provisioningStatusForm.handoffId}
              onChange={(handoffId) =>
                setProvisioningStatusForm((f) => ({ ...f, handoffId }))
              }
              options={handoffPickOptions}
              placeholder="Select handoff"
              fallbackPlaceholder="Handoff ID"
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
            Provisioning confirmed
          </Checkbox>
          <Field label="External system">
            <Input
              placeholder="e.g. subscription-platform"
              value={provisioningStatusForm.externalSystem}
              onChange={(e) =>
                setProvisioningStatusForm((f) => ({
                  ...f,
                  externalSystem: e.target.value,
                }))
              }
            />
          </Field>
          <Field label="External reference">
            <Input
              placeholder="External ref (optional)"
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
          title="Request discount"
          onSubmit={() => createDiscount.mutate()}
          submitting={createDiscount.isPending}
          submitLabel="Request discount"
          testId="request-discount-form"
          validateStep={(index) =>
            index === 0
              ? discountForm.opportunityId
                ? true
                : "Select an opportunity."
              : discountForm.justification.trim()
                ? true
                : "Justification is required."
          }
          steps={[
            {
              id: "opportunity",
              label: "Opportunity",
              content: (
                <ListOrUuidField
                  value={discountForm.opportunityId}
                  onChange={(opportunityId) =>
                    setDiscountForm((f) => ({ ...f, opportunityId }))
                  }
                  options={opportunityPickOptions}
                  placeholder="Select opportunity"
                  fallbackPlaceholder="Opportunity ID"
                  required
                />
              ),
            },
            {
              id: "amounts",
              label: "Amounts & justification",
              content: (
                <>
                  <input
                    className={fieldControlClass}
                    placeholder="List amount"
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
                    placeholder="Requested amount"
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
            title="Create contract"
            onSubmit={() => createContract.mutate()}
            submitting={createContract.isPending}
            submitLabel="Create contract"
            testId="new-contract-form"
          >
            <ListOrUuidField
              value={contractForm.opportunityId}
              onChange={(opportunityId) =>
                setContractForm((f) => ({ ...f, opportunityId }))
              }
              options={opportunityPickOptions}
              placeholder="Select opportunity"
              fallbackPlaceholder="Opportunity ID"
              required
            />
            <input
              className={fieldControlClass}
              placeholder="Contract value"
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
            title="Create contract amendment"
            onSubmit={() => createAmendment.mutate()}
            submitting={createAmendment.isPending}
            submitLabel="Create amendment"
            error={
              createAmendment.isError
                ? ((createAmendment.error as EdgeApiError)?.message ??
                  "Create amendment failed")
                : null
            }
            testId="new-amendment-form"
          >
            <Field label="Contract" required>
              <ListOrUuidField
                value={amendmentForm.contractId}
                onChange={(contractId) =>
                  setAmendmentForm((f) => ({ ...f, contractId }))
                }
                options={contractPickOptions}
                placeholder="Select contract"
                fallbackPlaceholder="Contract ID"
                required
              />
            </Field>
            <Field label="Summary" required>
              <Textarea
                value={amendmentForm.summary}
                onChange={(e) =>
                  setAmendmentForm((f) => ({ ...f, summary: e.target.value }))
                }
                placeholder="Amendment summary"
                required
              />
            </Field>
            <Field label="Changes (JSON object)">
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
            <Field label="Idempotency key">
              <Input
                value={amendmentForm.idempotencyKey}
                onChange={(e) =>
                  setAmendmentForm((f) => ({
                    ...f,
                    idempotencyKey: e.target.value,
                  }))
                }
                placeholder="Optional Idempotency-Key header"
              />
            </Field>
          </EdgeFormModal>
        </EdgePermissionGate>
        <EdgePermissionGate permission="platform:sales:contracts:approve">
          <EdgeFormModal
            open={executeAmendmentOpen}
            onOpenChange={setExecuteAmendmentOpen}
            title="Execute amendment"
            onSubmit={() => executeAmendment.mutate()}
            submitting={executeAmendment.isPending}
            submitLabel="Execute amendment"
            testId="execute-amendment-form"
          >
            <ListOrUuidField
              className="min-w-[16rem] flex-1"
              value={amendmentExecuteId}
              onChange={setAmendmentExecuteId}
              options={amendmentPickOptions}
              placeholder="Select amendment"
              fallbackPlaceholder="Amendment ID to execute"
              required
            />
          </EdgeFormModal>
        </EdgePermissionGate>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:sales:orders:manage">
        <EdgeFormModal
          open={newOrderOpen}
          onOpenChange={setNewOrderOpen}
          title="Create order"
          onSubmit={() => createOrder.mutate()}
          submitting={createOrder.isPending}
          submitLabel="Create order"
          testId="new-order-form"
        >
          <ListOrUuidField
            value={orderForm.contractId}
            onChange={(contractId) =>
              setOrderForm((f) => ({ ...f, contractId }))
            }
            options={contractPickOptions}
            placeholder="Select contract"
            fallbackPlaceholder="Contract ID (executed)"
          />
          <ListOrUuidField
            value={orderForm.opportunityId}
            onChange={(opportunityId) =>
              setOrderForm((f) => ({ ...f, opportunityId }))
            }
            options={opportunityPickOptions}
            placeholder="Select opportunity"
            fallbackPlaceholder="Opportunity ID (optional)"
          />
        </EdgeFormModal>

        <EdgeFormModal
          open={orderLinesOpen}
          onOpenChange={setOrderLinesOpen}
          title="Order lines"
          onSubmit={() => setOrderLines.mutate()}
          submitting={setOrderLines.isPending}
          submitLabel="Save lines"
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
  return "Unavailable";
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
