"use client";

import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Checkbox,
  Field,
  Input,
  Select,
  Textarea,
} from "@/components/ui/form";
import { fieldControlClass } from "@/components/ui/field-control";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import { ListOrUuidField } from "@/components/edge/list-or-uuid-field";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import Link from "next/link";

function asRecordList(data: unknown): Record<string, unknown>[] {
  if (Array.isArray(data)) return data as Record<string, unknown>[];
  if (!data || typeof data !== "object") return [];
  const obj = data as { data?: unknown; items?: unknown };
  if (Array.isArray(obj.data)) return obj.data as Record<string, unknown>[];
  if (Array.isArray(obj.items)) return obj.items as Record<string, unknown>[];
  return [];
}

export default function OpportunityWorkspacePage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const queryClient = useQueryClient();
  const [toStageId, setToStageId] = useState("");
  const [reopenReason, setReopenReason] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [assessmentId, setAssessmentId] = useState("");
  const [closeStageId, setCloseStageId] = useState("");
  const [closeReason, setCloseReason] = useState("");
  const [riskForm, setRiskForm] = useState({ code: "", title: "" });
  const [competitorName, setCompetitorName] = useState("");
  const [offerForm, setOfferForm] = useState({ productId: "", planId: "" });
  const [proposalForm, setProposalForm] = useState({
    title: "",
    quoteId: "",
    language: "en",
    templateCode: "",
  });
  const [revisionForm, setRevisionForm] = useState({
    quoteId: "",
    changeReason: "",
    description: "Revised line",
    quantity: "1",
    unitPrice: "1000",
    discountPercent: "0",
    planId: "",
  });
  const [assessmentForm, setAssessmentForm] = useState({
    templateCode: "",
    currentSituation: "",
    objectives: "",
  });
  const [addRiskOpen, setAddRiskOpen] = useState(false);
  const [addCompetitorOpen, setAddCompetitorOpen] = useState(false);
  const [createOfferOpen, setCreateOfferOpen] = useState(false);
  const [createProposalOpen, setCreateProposalOpen] = useState(false);
  const [createRevisionOpen, setCreateRevisionOpen] = useState(false);
  const [createAssessmentOpen, setCreateAssessmentOpen] = useState(false);
  const [addContactOpen, setAddContactOpen] = useState(false);
  const [contactForm, setContactForm] = useState({
    contactId: "",
    roleOnOpportunity: "INFLUENCER",
    isPrimary: false,
  });
  const { activeVerticalId } = useEdgePlatform();

  const query = useQuery({
    queryKey: ["edge", "sales", "opportunity", id],
    queryFn: () => edgeApi.getSalesOpportunity(id),
    enabled: Boolean(id),
  });

  const boardQuery = useQuery({
    queryKey: ["edge", "sales", "pipeline-board"],
    queryFn: () => edgeApi.getSalesPipelineBoard(),
    enabled: Boolean(id),
  });

  const offersQuery = useQuery({
    queryKey: ["edge", "sales", "opportunity-offers", id],
    queryFn: () => edgeApi.listSalesOpportunityOffers(id),
    enabled: Boolean(id),
  });

  const productsQuery = useQuery({
    queryKey: ["edge", "products", "opportunity-offer-pick"],
    queryFn: async () => {
      const { data } = await edgeApi.listProducts({ limit: 100 });
      return data ?? [];
    },
    enabled: Boolean(id),
  });

  const productPickOptions = useMemo(
    () =>
      (productsQuery.data ?? []).map((p) => ({
        id: p.id,
        label: `${p.code ?? p.slug ?? p.id} — ${p.name ?? p.id}`,
      })),
    [productsQuery.data],
  );

  const plansQuery = useQuery({
    queryKey: [
      "edge",
      "commercial",
      "plans",
      "opportunity-offer",
      offerForm.productId || "all",
    ],
    queryFn: async () => {
      const { data } = await edgeApi.listCommercialPlans(
        offerForm.productId || undefined,
      );
      return data ?? [];
    },
    enabled: Boolean(id),
  });

  const opportunityAccountId = (
    query.data as { opportunity?: { accountId?: string } } | undefined
  )?.opportunity?.accountId;

  const contactsQuery = useQuery({
    queryKey: [
      "edge",
      "sales",
      "contacts",
      "for-opportunity",
      opportunityAccountId ?? "all",
      activeVerticalId,
    ],
    queryFn: async () => {
      const { data } = await edgeApi.listSalesContacts({
        accountId: opportunityAccountId || undefined,
        verticalId: activeVerticalId ?? undefined,
      });
      return data;
    },
    enabled: Boolean(id) && addContactOpen,
    retry: false,
  });

  const planPickOptions = useMemo(
    () =>
      (plansQuery.data ?? []).map((plan) => ({
        id: plan.id,
        label: `${plan.code ?? plan.id} — ${plan.name ?? plan.id}`,
      })),
    [plansQuery.data],
  );

  const transition = useMutation({
    mutationFn: () =>
      edgeApi.transitionSalesOpportunityStage(id, { toStageId }),
    onSuccess: () => {
      setToStageId("");
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "opportunity", id],
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "pipeline-board"],
      });
    },
  });

  const reopen = useMutation({
    mutationFn: () =>
      edgeApi.reopenSalesOpportunity(id, { reason: reopenReason }),
    onSuccess: () => {
      setReopenReason("");
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "opportunity", id],
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "pipeline-board"],
      });
    },
  });

  const addNote = useMutation({
    mutationFn: () =>
      edgeApi.createSalesNote({
        body: noteBody,
        accountId:
          ((query.data as { opportunity?: { accountId?: string } })
            ?.opportunity?.accountId as string | undefined) ?? null,
      }),
    onSuccess: () => setNoteBody(""),
  });

  const completeAssessment = useMutation({
    mutationFn: () =>
      edgeApi.completeSalesAssessment(assessmentId.trim(), {
        fitDecision: "FIT",
      }),
    onSuccess: () => {
      setAssessmentId("");
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "opportunity", id],
      });
    },
  });

  const validateFit = useMutation({
    mutationFn: () =>
      edgeApi.validateSalesAssessmentSolutionFit(assessmentId.trim()),
    onSuccess: () => {
      setAssessmentId("");
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "opportunity", id],
      });
    },
  });

  const closeOpp = useMutation({
    mutationFn: () =>
      edgeApi.closeSalesOpportunity(id, {
        toStageId: closeStageId,
        reasonText: closeReason || null,
      }),
    onSuccess: () => {
      setCloseReason("");
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "opportunity", id],
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "pipeline-board"],
      });
    },
  });

  const addRisk = useMutation({
    mutationFn: () =>
      edgeApi.addSalesOpportunityRisk(id, {
        code: riskForm.code,
        title: riskForm.title,
      }),
    onSuccess: () => {
      setAddRiskOpen(false);
      setRiskForm({ code: "", title: "" });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "opportunity", id],
      });
    },
  });

  const addCompetitor = useMutation({
    mutationFn: () =>
      edgeApi.addSalesOpportunityCompetitor(id, {
        competitorName,
      }),
    onSuccess: () => {
      setAddCompetitorOpen(false);
      setCompetitorName("");
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "opportunity", id],
      });
    },
  });

  const createOffer = useMutation({
    mutationFn: () =>
      edgeApi.createSalesOpportunityOffer(id, {
        productId: offerForm.productId,
        productLifecycleStatus: "ACTIVE",
        planId: offerForm.planId,
        planProductId: offerForm.productId,
        planStatus: "PUBLISHED",
      }),
    onSuccess: () => {
      setCreateOfferOpen(false);
      setOfferForm({ productId: "", planId: "" });
      void offersQuery.refetch();
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "opportunity", id],
      });
    },
  });

  const createProposal = useMutation({
    mutationFn: () =>
      edgeApi.createSalesProposal({
        opportunityId: id,
        title: proposalForm.title.trim(),
        quoteId: proposalForm.quoteId.trim() || null,
        language: proposalForm.language.trim() || undefined,
        templateCode: proposalForm.templateCode.trim() || null,
      }),
    onSuccess: () => {
      setCreateProposalOpen(false);
      setProposalForm({
        title: "",
        quoteId: "",
        language: "en",
        templateCode: "",
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "opportunity", id],
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "proposals"],
      });
    },
  });

  const createQuoteRevision = useMutation({
    mutationFn: () =>
      edgeApi.createSalesQuoteRevision(revisionForm.quoteId.trim(), {
        changeReason: revisionForm.changeReason.trim(),
        lines: [
          {
            lineNumber: 1,
            description: revisionForm.description.trim(),
            quantity: Number(revisionForm.quantity),
            unitPrice: Number(revisionForm.unitPrice),
            discountPercent: revisionForm.discountPercent
              ? Number(revisionForm.discountPercent)
              : undefined,
            planId: revisionForm.planId.trim() || null,
          },
        ],
      }),
    onSuccess: () => {
      setCreateRevisionOpen(false);
      setRevisionForm({
        quoteId: "",
        changeReason: "",
        description: "Revised line",
        quantity: "1",
        unitPrice: "1000",
        discountPercent: "0",
        planId: "",
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "opportunity", id],
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "quotes"],
      });
    },
  });

  const createAssessment = useMutation({
    mutationFn: () =>
      edgeApi.createOpportunityAssessment(id, {
        templateCode: assessmentForm.templateCode.trim() || null,
        currentSituation: assessmentForm.currentSituation.trim() || null,
        objectives: assessmentForm.objectives.trim() || null,
      }),
    onSuccess: () => {
      setCreateAssessmentOpen(false);
      setAssessmentForm({
        templateCode: "",
        currentSituation: "",
        objectives: "",
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "opportunity", id],
      });
    },
  });

  const addOpportunityContact = useMutation({
    mutationFn: () =>
      edgeApi.addSalesOpportunityContact(id, {
        contactId: contactForm.contactId,
        roleOnOpportunity: contactForm.roleOnOpportunity || undefined,
        isPrimary: contactForm.isPrimary,
      }),
    onSuccess: () => {
      setAddContactOpen(false);
      setContactForm({
        contactId: "",
        roleOnOpportunity: "INFLUENCER",
        isPrimary: false,
      });
      void queryClient.invalidateQueries({
        queryKey: ["edge", "sales", "opportunity", id],
      });
    },
  });

  const contactPickOptions = useMemo(() => {
    const items = asRecordList(contactsQuery.data);
    return items
      .map((c) => {
        const cid = String(c.id ?? "").trim();
        if (!cid) return null;
        const name = [c.firstName, c.lastName].filter(Boolean).join(" ").trim();
        return {
          id: cid,
          label: `${name || cid.slice(0, 8)} · ${String(c.emailNormalized ?? c.jobTitle ?? "").slice(0, 24)}`,
        };
      })
      .filter((o): o is { id: string; label: string } => Boolean(o));
  }, [contactsQuery.data]);

  const stages = useMemo(() => {
    const board = boardQuery.data as
      | {
          board?: {
            stage: { id: string; name: string; code: string };
          }[];
        }
      | undefined;
    return (board?.board ?? []).map((col) => col.stage);
  }, [boardQuery.data]);

  if (query.isLoading) return <EdgeLoadingState label="Loading workspace…" />;
  if (query.isError) {
    const err = query.error;
    if (err instanceof EdgeApiError && err.status === 403) {
      return <EdgeEmptyState title="Forbidden" />;
    }
    return (
      <EdgeErrorState
        description={
          err instanceof Error ? err.message : "Unable to load opportunity."
        }
        onRetry={() => void query.refetch()}
      />
    );
  }

  const data = query.data as {
    opportunity?: Record<string, unknown>;
    stage?: Record<string, unknown>;
    risks?: unknown[];
    competitors?: unknown[];
    workspace?: {
      assessments?: unknown[];
      offers?: unknown[];
      quotes?: unknown[];
      proposals?: unknown[];
      contracts?: unknown[];
      activities?: unknown[];
      closeReadiness?: {
        hasAcceptedQuote?: boolean;
        hasExecutedContract?: boolean;
        note?: string;
      };
    };
    weightedPipelineValue?: number | null;
    revenueNote?: string;
  };

  const opp = data.opportunity ?? {};
  const ws = data.workspace;
  const status = String(opp.status ?? "");
  const isClosed = status === "WON" || status === "LOST";
  const currentStageId = String(opp.stageId ?? data.stage?.id ?? "");
  const quotePickOptions = asRecordList(ws?.quotes).map((q) => ({
    id: String(q.id),
    label: `${String(q.quoteNumber ?? q.id).slice(0, 16)} · ${String(q.status ?? "")}`,
  }));

  return (
    <EdgePermissionGate permission="platform:sales:opportunities:read">
      <div className="space-y-6">
        <header className="space-y-2">
          <Link
            href="/edge/sales"
            className="text-xs text-muted-foreground hover:underline"
          >
            ← Sales console
          </Link>
          <h1 className="font-display text-3xl tracking-tight">
            {String(opp.name ?? "Opportunity")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {String(opp.opportunityNumber ?? "")} ·{" "}
            {String(data.stage?.name ?? opp.status)} · weighted{" "}
            {data.weightedPipelineValue ?? "—"}
          </p>
          <p className="text-xs text-muted-foreground">{data.revenueNote}</p>
          <Badge tone="default">{status || "—"}</Badge>
        </header>

        <EdgePermissionGate permission="platform:sales:opportunities:update">
          <section className="space-y-3 rounded-xl border border-border/70 p-4">
            <h2 className="text-sm font-medium">Stage transition</h2>
            {!isClosed ? (
              <div className="flex flex-wrap items-end gap-3">
                <div className="min-w-[14rem] flex-1 space-y-1">
                  <label className="text-xs text-muted-foreground">
                    Target stage
                  </label>
                  <Select
                    value={toStageId}
                    onChange={(e) => setToStageId(e.target.value)}
                  >
                    <option value="">Select stage…</option>
                    {stages
                      .filter((s) => s.id !== currentStageId)
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.code})
                        </option>
                      ))}
                  </Select>
                </div>
                <Button
                  disabled={!toStageId || transition.isPending}
                  onClick={() => transition.mutate()}
                >
                  Move stage
                </Button>
              </div>
            ) : (
              <div className="flex flex-wrap items-end gap-3">
                <div className="min-w-[14rem] flex-1 space-y-1">
                  <label className="text-xs text-muted-foreground">
                    Reopen reason
                  </label>
                  <input
                    className={fieldControlClass}
                    value={reopenReason}
                    onChange={(e) => setReopenReason(e.target.value)}
                    placeholder="Why reopen?"
                  />
                </div>
                <Button
                  disabled={!reopenReason.trim() || reopen.isPending}
                  onClick={() => reopen.mutate()}
                >
                  Reopen
                </Button>
              </div>
            )}
            {transition.isError || reopen.isError ? (
              <p className="text-sm text-destructive">
                {(
                  (transition.error ?? reopen.error) as EdgeApiError
                )?.message ?? "Action failed"}
              </p>
            ) : null}
            {!stages.length && !boardQuery.isLoading ? (
              <p className="text-xs text-muted-foreground">
                No pipeline stages loaded — transitions unavailable until board
                API returns stages.
              </p>
            ) : null}
          </section>
        </EdgePermissionGate>

        <EdgePermissionGate permission="platform:sales:opportunities:update">
          <section className="space-y-3 rounded-xl border border-border/70 p-4">
            <h2 className="text-sm font-medium">Close opportunity</h2>
            <p className="text-xs text-muted-foreground">
              Uses pipeline won/lost stages — server validates quote/contract
              gates when configured.
            </p>
            <div className="flex flex-wrap items-end gap-3">
              <Select
                value={closeStageId}
                onChange={(e) => setCloseStageId(e.target.value)}
              >
                <option value="">Close stage…</option>
                {stages.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </Select>
              <Input
                className="min-w-[14rem] flex-1"
                placeholder="Reason (optional)"
                value={closeReason}
                onChange={(e) => setCloseReason(e.target.value)}
              />
              <Button
                disabled={!closeStageId || closeOpp.isPending || isClosed}
                onClick={() => closeOpp.mutate()}
              >
                Close
              </Button>
            </div>
            {closeOpp.isError ? (
              <p className="text-sm text-destructive">
                {(closeOpp.error as EdgeApiError)?.message ?? "Close failed"}
              </p>
            ) : null}
          </section>
        </EdgePermissionGate>

        <EdgePermissionGate permission="platform:sales:opportunities:update">
          <section className="space-y-3 rounded-xl border border-border/70 p-4">
            <h2 className="text-sm font-medium">Opportunity contacts</h2>
            <p className="text-xs text-muted-foreground">
              Link CRM contacts to this opportunity with a buying-committee role.
            </p>
            <Button
              size="sm"
              data-testid="add-opportunity-contact-open"
              onClick={() => {
                addOpportunityContact.reset();
                setAddContactOpen(true);
              }}
            >
              Add contact
            </Button>
          </section>
        </EdgePermissionGate>

        <div className="grid gap-4 lg:grid-cols-2">
          <EdgePermissionGate permission="platform:sales:opportunities:update">
            <section className="space-y-3 rounded-xl border border-border/70 p-4">
              <h2 className="text-sm font-medium">Risks &amp; competitors</h2>
              <Button
                size="sm"
                data-testid="add-risk-open"
                onClick={() => setAddRiskOpen(true)}
              >
                Add risk
              </Button>
              <Button
                size="sm"
                data-testid="add-competitor-open"
                onClick={() => setAddCompetitorOpen(true)}
              >
                Add competitor
              </Button>
              <div className="grid gap-2 sm:grid-cols-2 text-xs text-muted-foreground">
                <Panel
                  title="Risks"
                  items={data.risks}
                  empty="No risks logged"
                />
                <Panel
                  title="Competitors"
                  items={data.competitors}
                  empty="No competitors"
                />
              </div>
            </section>
          </EdgePermissionGate>

          <EdgePermissionGate permission="platform:sales:opportunities:update">
            <section className="space-y-3 rounded-xl border border-border/70 p-4">
              <h2 className="text-sm font-medium">Offer configurations</h2>
              <Button
                size="sm"
                data-testid="create-offer-open"
                onClick={() => setCreateOfferOpen(true)}
              >
                Create offer
              </Button>
              <Panel
                title="Offers (API list)"
                items={
                  (offersQuery.data as { items?: unknown[] } | undefined)
                    ?.items ??
                  (Array.isArray(offersQuery.data)
                    ? (offersQuery.data as unknown[])
                    : undefined)
                }
                empty="No offers"
              />
            </section>
          </EdgePermissionGate>
        </div>

        <EdgePermissionGate permission="platform:sales:activities:manage">
          <section className="flex flex-wrap gap-3 rounded-xl border border-border/70 p-4">
            <input
              className={fieldControlClass + " min-w-[16rem] flex-1"}
              placeholder="Add note on account"
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
            />
            <Button
              disabled={!noteBody.trim() || addNote.isPending}
              onClick={() => addNote.mutate()}
            >
              Save note
            </Button>
            {addNote.isError ? (
              <p className="w-full text-sm text-destructive">
                {(addNote.error as EdgeApiError)?.message ?? "Note failed"}
              </p>
            ) : null}
          </section>
        </EdgePermissionGate>

        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Metric
            label="Accepted quote"
            value={ws?.closeReadiness?.hasAcceptedQuote ? "Yes" : "No"}
          />
          <Metric
            label="Executed contract"
            value={ws?.closeReadiness?.hasExecutedContract ? "Yes" : "No"}
          />
          <Metric label="Quotes" value={String(ws?.quotes?.length ?? 0)} />
          <Metric
            label="Activities"
            value={String(ws?.activities?.length ?? 0)}
          />
        </section>

        <EdgePermissionGate permission="platform:sales:assessments:manage">
          <section className="flex flex-wrap gap-3 rounded-xl border border-border/70 p-4">
            <Button
              size="sm"
              data-testid="create-assessment-open"
              onClick={() => setCreateAssessmentOpen(true)}
            >
              Create assessment
            </Button>
            <input
              className={fieldControlClass + " min-w-[14rem] flex-1"}
              placeholder="Assessment ID"
              value={assessmentId}
              onChange={(e) => setAssessmentId(e.target.value)}
            />
            <Button
              size="sm"
              disabled={!assessmentId.trim() || completeAssessment.isPending}
              onClick={() => completeAssessment.mutate()}
            >
              Complete
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={!assessmentId.trim() || validateFit.isPending}
              onClick={() => validateFit.mutate()}
            >
              Solution fit
            </Button>
          </section>
        </EdgePermissionGate>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-medium">Assessments</h2>
            </div>
            <Panel
              title="Assessments"
              items={ws?.assessments}
              empty="No assessments"
            />
          </div>
          <Panel title="Offers" items={ws?.offers} empty="No offer configs" />
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-medium">Quotes</h2>
              <EdgePermissionGate permission="platform:sales:quotes:create">
                <Button
                  size="sm"
                  data-testid="create-quote-revision-open"
                  onClick={() => setCreateRevisionOpen(true)}
                >
                  Revise quote
                </Button>
              </EdgePermissionGate>
            </div>
            <Panel title="Quotes" items={ws?.quotes} empty="No quotes" />
          </div>
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-medium">Proposals</h2>
              <EdgePermissionGate permission="platform:sales:proposals:manage">
                <Button
                  size="sm"
                  data-testid="create-proposal-open"
                  onClick={() => setCreateProposalOpen(true)}
                >
                  Create proposal
                </Button>
              </EdgePermissionGate>
            </div>
            <Panel
              title="Proposals"
              items={ws?.proposals}
              empty="No proposals"
            />
          </div>
          <Panel
            title="Contracts"
            items={ws?.contracts}
            empty="No contracts"
          />
          <Panel
            title="Activities"
            items={ws?.activities}
            empty="No activities"
          />
        </div>

        {ws?.closeReadiness?.note ? (
          <p className="text-xs text-muted-foreground">
            {ws.closeReadiness.note}
          </p>
        ) : null}

        {/* Modal forms live outside the section conditionals so success
            states survive section changes (cf. administrators studio). */}
        <EdgePermissionGate permission="platform:sales:opportunities:update">
          <EdgeFormModal
            open={addRiskOpen}
            onOpenChange={setAddRiskOpen}
            title="Add risk"
            onSubmit={(e) => {
              e.preventDefault();
              addRisk.mutate();
            }}
            submitting={addRisk.isPending}
            submitLabel="Add risk"
            testId="add-risk-form"
          >
            <div className="flex flex-wrap gap-2">
              <input
                className={fieldControlClass}
                placeholder="Risk code"
                value={riskForm.code}
                onChange={(e) =>
                  setRiskForm((f) => ({ ...f, code: e.target.value }))
                }
                required
              />
              <input
                className={fieldControlClass + " min-w-[10rem] flex-1"}
                placeholder="Title"
                value={riskForm.title}
                onChange={(e) =>
                  setRiskForm((f) => ({ ...f, title: e.target.value }))
                }
                required
              />
            </div>
          </EdgeFormModal>

          <EdgeFormModal
            open={addCompetitorOpen}
            onOpenChange={setAddCompetitorOpen}
            title="Add competitor"
            onSubmit={(e) => {
              e.preventDefault();
              addCompetitor.mutate();
            }}
            submitting={addCompetitor.isPending}
            submitLabel="Add competitor"
            testId="add-competitor-form"
          >
            <div className="flex flex-wrap gap-2">
              <input
                className={fieldControlClass + " min-w-[12rem] flex-1"}
                placeholder="Competitor name"
                value={competitorName}
                onChange={(e) => setCompetitorName(e.target.value)}
                required
              />
            </div>
          </EdgeFormModal>

          <EdgeFormModal
            open={addContactOpen}
            onOpenChange={setAddContactOpen}
            title="Add opportunity contact"
            description="Attach a CRM contact to this opportunity."
            onSubmit={(e) => {
              e.preventDefault();
              addOpportunityContact.mutate();
            }}
            submitting={addOpportunityContact.isPending}
            submitLabel="Add contact"
            error={
              addOpportunityContact.isError
                ? ((addOpportunityContact.error as EdgeApiError)?.message ??
                  "Add contact failed")
                : null
            }
            testId="add-opportunity-contact-form"
          >
            <Field label="Contact" required>
              <ListOrUuidField
                value={contactForm.contactId}
                onChange={(contactId) =>
                  setContactForm((f) => ({ ...f, contactId }))
                }
                options={contactPickOptions}
                placeholder="Select contact"
                fallbackPlaceholder="Contact ID"
                required
              />
            </Field>
            <Field label="Role on opportunity">
              <Select
                value={contactForm.roleOnOpportunity}
                onChange={(e) =>
                  setContactForm((f) => ({
                    ...f,
                    roleOnOpportunity: e.target.value,
                  }))
                }
              >
                <option value="PRIMARY_CONTACT">PRIMARY_CONTACT</option>
                <option value="DECISION_MAKER">DECISION_MAKER</option>
                <option value="ECONOMIC_BUYER">ECONOMIC_BUYER</option>
                <option value="TECHNICAL_BUYER">TECHNICAL_BUYER</option>
                <option value="EXECUTIVE_SPONSOR">EXECUTIVE_SPONSOR</option>
                <option value="INFLUENCER">INFLUENCER</option>
                <option value="LEGAL_CONTACT">LEGAL_CONTACT</option>
                <option value="PARTNER_REPRESENTATIVE">
                  PARTNER_REPRESENTATIVE
                </option>
              </Select>
            </Field>
            <Checkbox
              checked={contactForm.isPrimary}
              onChange={(e) =>
                setContactForm((f) => ({
                  ...f,
                  isPrimary: e.target.checked,
                }))
              }
            >
              Primary contact on opportunity
            </Checkbox>
          </EdgeFormModal>

          <EdgeFormModal
            open={createOfferOpen}
            onOpenChange={setCreateOfferOpen}
            title="Create offer"
            onSubmit={(e) => {
              e.preventDefault();
              createOffer.mutate();
            }}
            submitting={createOffer.isPending}
            submitLabel="Create offer"
            testId="create-offer-form"
            validateStep={(index) =>
              index === 0
                ? offerForm.productId
                  ? true
                  : "Select a vertical."
                : true
            }
            steps={[
              {
                id: "product",
                label: "Vertical",
                content: (
                  <div className="grid gap-2">
                    <ListOrUuidField
                      value={offerForm.productId}
                      onChange={(productId) =>
                        setOfferForm((f) => ({
                          ...f,
                          productId,
                          planId: "",
                        }))
                      }
                      options={productPickOptions}
                      placeholder="Select vertical"
                      fallbackPlaceholder="Vertical ID"
                      required
                      aria-label="Offer vertical"
                    />
                  </div>
                ),
              },
              {
                id: "plan",
                label: "Plan",
                content: (
                  <div className="grid gap-2">
                    <ListOrUuidField
                      value={offerForm.planId}
                      onChange={(planId) =>
                        setOfferForm((f) => ({ ...f, planId }))
                      }
                      options={planPickOptions}
                      placeholder="Select plan"
                      fallbackPlaceholder="Plan ID"
                      required
                      aria-label="Offer plan"
                    />
                  </div>
                ),
              },
            ]}
          />
        </EdgePermissionGate>

        <EdgePermissionGate permission="platform:sales:proposals:manage">
          <EdgeFormModal
            open={createProposalOpen}
            onOpenChange={setCreateProposalOpen}
            title="Create proposal"
            onSubmit={(e) => {
              e.preventDefault();
              createProposal.mutate();
            }}
            submitting={createProposal.isPending}
            submitLabel="Create proposal"
            error={
              createProposal.isError
                ? ((createProposal.error as EdgeApiError)?.message ??
                  "Create proposal failed")
                : null
            }
            testId="create-proposal-form"
          >
            <Field label="Title" required>
              <Input
                value={proposalForm.title}
                onChange={(e) =>
                  setProposalForm((f) => ({ ...f, title: e.target.value }))
                }
                placeholder="Proposal title"
                required
              />
            </Field>
            <Field label="Linked quote">
              <ListOrUuidField
                value={proposalForm.quoteId}
                onChange={(quoteId) =>
                  setProposalForm((f) => ({ ...f, quoteId }))
                }
                options={quotePickOptions}
                placeholder="Select quote (optional)"
                fallbackPlaceholder="Quote ID"
              />
            </Field>
            <Field label="Language">
              <Select
                value={proposalForm.language}
                onChange={(e) =>
                  setProposalForm((f) => ({ ...f, language: e.target.value }))
                }
              >
                <option value="en">en</option>
                <option value="fr">fr</option>
                <option value="es">es</option>
                <option value="de">de</option>
              </Select>
            </Field>
            <Field label="Template code">
              <Input
                value={proposalForm.templateCode}
                onChange={(e) =>
                  setProposalForm((f) => ({
                    ...f,
                    templateCode: e.target.value,
                  }))
                }
                placeholder="Optional template code"
              />
            </Field>
          </EdgeFormModal>
        </EdgePermissionGate>

        <EdgePermissionGate permission="platform:sales:quotes:create">
          <EdgeFormModal
            open={createRevisionOpen}
            onOpenChange={setCreateRevisionOpen}
            title="Revise quote"
            onSubmit={(e) => {
              e.preventDefault();
              createQuoteRevision.mutate();
            }}
            submitting={createQuoteRevision.isPending}
            submitLabel="Create revision"
            error={
              createQuoteRevision.isError
                ? ((createQuoteRevision.error as EdgeApiError)?.message ??
                  "Quote revision failed")
                : null
            }
            testId="create-quote-revision-form"
          >
            <Field label="Quote" required>
              <ListOrUuidField
                value={revisionForm.quoteId}
                onChange={(quoteId) =>
                  setRevisionForm((f) => ({ ...f, quoteId }))
                }
                options={quotePickOptions}
                placeholder="Select quote"
                fallbackPlaceholder="Quote ID"
                required
              />
            </Field>
            <Field label="Change reason" required>
              <Textarea
                value={revisionForm.changeReason}
                onChange={(e) =>
                  setRevisionForm((f) => ({
                    ...f,
                    changeReason: e.target.value,
                  }))
                }
                placeholder="Why revise this quote?"
                required
              />
            </Field>
            <Field label="Line description" required>
              <Input
                value={revisionForm.description}
                onChange={(e) =>
                  setRevisionForm((f) => ({
                    ...f,
                    description: e.target.value,
                  }))
                }
                required
              />
            </Field>
            <Field label="Quantity" required>
              <Input
                type="number"
                min="0"
                step="any"
                value={revisionForm.quantity}
                onChange={(e) =>
                  setRevisionForm((f) => ({ ...f, quantity: e.target.value }))
                }
                required
              />
            </Field>
            <Field label="Unit price" required>
              <Input
                type="number"
                min="0"
                step="any"
                value={revisionForm.unitPrice}
                onChange={(e) =>
                  setRevisionForm((f) => ({ ...f, unitPrice: e.target.value }))
                }
                required
              />
            </Field>
            <Field label="Discount percent">
              <Input
                type="number"
                min="0"
                max="100"
                step="any"
                value={revisionForm.discountPercent}
                onChange={(e) =>
                  setRevisionForm((f) => ({
                    ...f,
                    discountPercent: e.target.value,
                  }))
                }
              />
            </Field>
            <Field label="Plan ID">
              <Input
                value={revisionForm.planId}
                onChange={(e) =>
                  setRevisionForm((f) => ({ ...f, planId: e.target.value }))
                }
                placeholder="Optional plan ID"
              />
            </Field>
          </EdgeFormModal>
        </EdgePermissionGate>

        <EdgePermissionGate permission="platform:sales:assessments:manage">
          <EdgeFormModal
            open={createAssessmentOpen}
            onOpenChange={setCreateAssessmentOpen}
            title="Create assessment"
            onSubmit={(e) => {
              e.preventDefault();
              createAssessment.mutate();
            }}
            submitting={createAssessment.isPending}
            submitLabel="Create assessment"
            error={
              createAssessment.isError
                ? ((createAssessment.error as EdgeApiError)?.message ??
                  "Create assessment failed")
                : null
            }
            testId="create-assessment-form"
          >
            <Field label="Template code">
              <Input
                value={assessmentForm.templateCode}
                onChange={(e) =>
                  setAssessmentForm((f) => ({
                    ...f,
                    templateCode: e.target.value,
                  }))
                }
                placeholder="Optional template code"
              />
            </Field>
            <Field label="Current situation">
              <Textarea
                value={assessmentForm.currentSituation}
                onChange={(e) =>
                  setAssessmentForm((f) => ({
                    ...f,
                    currentSituation: e.target.value,
                  }))
                }
                placeholder="Describe the current situation"
              />
            </Field>
            <Field label="Objectives">
              <Textarea
                value={assessmentForm.objectives}
                onChange={(e) =>
                  setAssessmentForm((f) => ({
                    ...f,
                    objectives: e.target.value,
                  }))
                }
                placeholder="Customer objectives"
              />
            </Field>
          </EdgeFormModal>
        </EdgePermissionGate>
      </div>
    </EdgePermissionGate>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border/70 p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-2 font-display text-2xl">{value}</p>
    </div>
  );
}

function Panel({
  title,
  items,
  empty,
}: {
  title: string;
  items?: unknown[];
  empty: string;
}) {
  const list = (items as Record<string, unknown>[] | undefined) ?? [];
  return (
    <section className="rounded-xl border border-border/70 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-medium">{title}</h2>
        <Badge tone="default">{list.length}</Badge>
      </div>
      {!list.length ? (
        <EdgeEmptyState title={empty} />
      ) : (
        <ul className="space-y-2 text-sm">
          {list.slice(0, 8).map((item, idx) => (
            <li
              key={String(item.id ?? idx)}
              className="truncate text-muted-foreground"
            >
              {String(
                item.quoteNumber ??
                  item.proposalNumber ??
                  item.contractNumber ??
                  item.subject ??
                  item.status ??
                  item.id,
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
