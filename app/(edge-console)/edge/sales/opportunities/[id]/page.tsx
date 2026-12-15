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
import { OpportunityEditButton } from "@/components/edge/sales/opportunity-edit-dialog";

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
    description: "Ligne révisée",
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
        description: "Ligne révisée",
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

  if (query.isLoading) return <EdgeLoadingState label="Chargement de l’espace…" />;
  if (query.isError) {
    const err = query.error;
    if (err instanceof EdgeApiError && err.status === 403) {
      return <EdgeEmptyState title="Interdit" />;
    }
    return (
      <EdgeErrorState
        description={
          err instanceof Error ? err.message : "Impossible de charger l’opportunité."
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
            ← Console des ventes
          </Link>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h1 className="font-display text-3xl tracking-tight">
              {String(opp.name ?? "Opportunité")}
            </h1>
            <OpportunityEditButton
              key={String(opp.updatedAt ?? opp.version ?? "")}
              opportunityId={id}
              opportunity={opp}
              closed={isClosed}
            />
          </div>
          <p className="text-sm text-muted-foreground">
            {String(opp.opportunityNumber ?? "")} ·{" "}
            {String(data.stage?.name ?? opp.status)} · pondéré{" "}
            {data.weightedPipelineValue ?? "—"}
          </p>
          <p className="text-xs text-muted-foreground">{data.revenueNote}</p>
          <Badge tone="default">{status || "—"}</Badge>
        </header>

        <EdgePermissionGate permission="platform:sales:opportunities:update">
          <section className="space-y-3 rounded-xl border border-border/70 p-4">
            <h2 className="text-sm font-medium">Changement d’étape</h2>
            {!isClosed ? (
              <div className="flex flex-wrap items-end gap-3">
                <div className="min-w-[14rem] flex-1 space-y-1">
                  <label className="text-xs text-muted-foreground">
                    Étape cible
                  </label>
                  <Select
                    value={toStageId}
                    onChange={(e) => setToStageId(e.target.value)}
                  >
                    <option value="">Sélectionner une étape…</option>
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
                  Changer d’étape
                </Button>
              </div>
            ) : (
              <div className="flex flex-wrap items-end gap-3">
                <div className="min-w-[14rem] flex-1 space-y-1">
                  <label className="text-xs text-muted-foreground">
                    Motif de la réouverture
                  </label>
                  <input
                    className={fieldControlClass}
                    value={reopenReason}
                    onChange={(e) => setReopenReason(e.target.value)}
                    placeholder="Pourquoi rouvrir ?"
                  />
                </div>
                <Button
                  disabled={!reopenReason.trim() || reopen.isPending}
                  onClick={() => reopen.mutate()}
                >
                  Rouvrir
                </Button>
              </div>
            )}
            {transition.isError || reopen.isError ? (
              <p className="text-sm text-destructive">
                {(
                  (transition.error ?? reopen.error) as EdgeApiError
                )?.message ?? "L’action a échoué"}
              </p>
            ) : null}
            {!stages.length && !boardQuery.isLoading ? (
              <p className="text-xs text-muted-foreground">
                Aucune étape de pipeline chargée — transitions indisponibles tant que l’API du tableau ne renvoie pas les étapes.
              </p>
            ) : null}
          </section>
        </EdgePermissionGate>

        <EdgePermissionGate permission="platform:sales:opportunities:update">
          <section className="space-y-3 rounded-xl border border-border/70 p-4">
            <h2 className="text-sm font-medium">Clôturer l’opportunité</h2>
            <p className="text-xs text-muted-foreground">
              Utilise les étapes gagné/perdu du pipeline — le serveur vérifie les conditions de devis/contrat lorsqu’elles sont configurées.
            </p>
            <div className="flex flex-wrap items-end gap-3">
              <Select
                value={closeStageId}
                onChange={(e) => setCloseStageId(e.target.value)}
              >
                <option value="">Étape de clôture…</option>
                {stages.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </Select>
              <Input
                className="min-w-[14rem] flex-1"
                placeholder="Motif (facultatif)"
                value={closeReason}
                onChange={(e) => setCloseReason(e.target.value)}
              />
              <Button
                disabled={!closeStageId || closeOpp.isPending || isClosed}
                onClick={() => closeOpp.mutate()}
              >
                Clôturer
              </Button>
            </div>
            {closeOpp.isError ? (
              <p className="text-sm text-destructive">
                {(closeOpp.error as EdgeApiError)?.message ?? "La clôture a échoué"}
              </p>
            ) : null}
          </section>
        </EdgePermissionGate>

        <EdgePermissionGate permission="platform:sales:opportunities:update">
          <section className="space-y-3 rounded-xl border border-border/70 p-4">
            <h2 className="text-sm font-medium">Contacts de l’opportunité</h2>
            <p className="text-xs text-muted-foreground">
              Rattachez des contacts CRM à cette opportunité avec un rôle dans le comité d’achat.
            </p>
            <Button
              size="sm"
              data-testid="add-opportunity-contact-open"
              onClick={() => {
                addOpportunityContact.reset();
                setAddContactOpen(true);
              }}
            >
              Ajouter un contact
            </Button>
          </section>
        </EdgePermissionGate>

        <div className="grid gap-4 lg:grid-cols-2">
          <EdgePermissionGate permission="platform:sales:opportunities:update">
            <section className="space-y-3 rounded-xl border border-border/70 p-4">
              <h2 className="text-sm font-medium">Risques et concurrents</h2>
              <Button
                size="sm"
                data-testid="add-risk-open"
                onClick={() => setAddRiskOpen(true)}
              >
                Ajouter un risque
              </Button>
              <Button
                size="sm"
                data-testid="add-competitor-open"
                onClick={() => setAddCompetitorOpen(true)}
              >
                Ajouter un concurrent
              </Button>
              <div className="grid gap-2 sm:grid-cols-2 text-xs text-muted-foreground">
                <Panel
                  title="Risques"
                  items={data.risks}
                  empty="Aucun risque consigné"
                />
                <Panel
                  title="Concurrents"
                  items={data.competitors}
                  empty="Aucun concurrent"
                />
              </div>
            </section>
          </EdgePermissionGate>

          <EdgePermissionGate permission="platform:sales:opportunities:update">
            <section className="space-y-3 rounded-xl border border-border/70 p-4">
              <h2 className="text-sm font-medium">Configurations d’offre</h2>
              <Button
                size="sm"
                data-testid="create-offer-open"
                onClick={() => setCreateOfferOpen(true)}
              >
                Créer une offre
              </Button>
              <Panel
                title="Offres (liste API)"
                items={
                  (offersQuery.data as { items?: unknown[] } | undefined)
                    ?.items ??
                  (Array.isArray(offersQuery.data)
                    ? (offersQuery.data as unknown[])
                    : undefined)
                }
                empty="Aucune offre"
              />
            </section>
          </EdgePermissionGate>
        </div>

        <EdgePermissionGate permission="platform:sales:activities:manage">
          <section className="flex flex-wrap gap-3 rounded-xl border border-border/70 p-4">
            <input
              className={fieldControlClass + " min-w-[16rem] flex-1"}
              placeholder="Ajouter une note au compte"
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
            />
            <Button
              disabled={!noteBody.trim() || addNote.isPending}
              onClick={() => addNote.mutate()}
            >
              Enregistrer la note
            </Button>
            {addNote.isError ? (
              <p className="w-full text-sm text-destructive">
                {(addNote.error as EdgeApiError)?.message ?? "La note a échoué"}
              </p>
            ) : null}
          </section>
        </EdgePermissionGate>

        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Metric
            label="Devis accepté"
            value={ws?.closeReadiness?.hasAcceptedQuote ? "Oui" : "Non"}
          />
          <Metric
            label="Contrat signé"
            value={ws?.closeReadiness?.hasExecutedContract ? "Oui" : "Non"}
          />
          <Metric label="Devis" value={String(ws?.quotes?.length ?? 0)} />
          <Metric
            label="Activités"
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
              Créer une évaluation
            </Button>
            <input
              className={fieldControlClass + " min-w-[14rem] flex-1"}
              placeholder="ID de l’évaluation"
              value={assessmentId}
              onChange={(e) => setAssessmentId(e.target.value)}
            />
            <Button
              size="sm"
              disabled={!assessmentId.trim() || completeAssessment.isPending}
              onClick={() => completeAssessment.mutate()}
            >
              Terminer
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={!assessmentId.trim() || validateFit.isPending}
              onClick={() => validateFit.mutate()}
            >
              Adéquation de la solution
            </Button>
          </section>
        </EdgePermissionGate>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-medium">Évaluations</h2>
            </div>
            <Panel
              title="Évaluations"
              items={ws?.assessments}
              empty="Aucune évaluation"
            />
          </div>
          <Panel title="Offres" items={ws?.offers} empty="Aucune configuration d’offre" />
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-medium">Devis</h2>
              <EdgePermissionGate permission="platform:sales:quotes:create">
                <Button
                  size="sm"
                  data-testid="create-quote-revision-open"
                  onClick={() => setCreateRevisionOpen(true)}
                >
                  Réviser le devis
                </Button>
              </EdgePermissionGate>
            </div>
            <Panel title="Devis" items={ws?.quotes} empty="Aucun devis" />
          </div>
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-medium">Propositions</h2>
              <EdgePermissionGate permission="platform:sales:proposals:manage">
                <Button
                  size="sm"
                  data-testid="create-proposal-open"
                  onClick={() => setCreateProposalOpen(true)}
                >
                  Créer une proposition
                </Button>
              </EdgePermissionGate>
            </div>
            <Panel
              title="Propositions"
              items={ws?.proposals}
              empty="Aucune proposition"
            />
          </div>
          <Panel
            title="Contrats"
            items={ws?.contracts}
            empty="Aucun contrat"
          />
          <Panel
            title="Activités"
            items={ws?.activities}
            empty="Aucune activité"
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
            title="Ajouter un risque"
            onSubmit={(e) => {
              e.preventDefault();
              addRisk.mutate();
            }}
            submitting={addRisk.isPending}
            submitLabel="Ajouter un risque"
            testId="add-risk-form"
          >
            <div className="flex flex-wrap gap-2">
              <input
                className={fieldControlClass}
                placeholder="Code du risque"
                value={riskForm.code}
                onChange={(e) =>
                  setRiskForm((f) => ({ ...f, code: e.target.value }))
                }
                required
              />
              <input
                className={fieldControlClass + " min-w-[10rem] flex-1"}
                placeholder="Titre"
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
            title="Ajouter un concurrent"
            onSubmit={(e) => {
              e.preventDefault();
              addCompetitor.mutate();
            }}
            submitting={addCompetitor.isPending}
            submitLabel="Ajouter un concurrent"
            testId="add-competitor-form"
          >
            <div className="flex flex-wrap gap-2">
              <input
                className={fieldControlClass + " min-w-[12rem] flex-1"}
                placeholder="Nom du concurrent"
                value={competitorName}
                onChange={(e) => setCompetitorName(e.target.value)}
                required
              />
            </div>
          </EdgeFormModal>

          <EdgeFormModal
            open={addContactOpen}
            onOpenChange={setAddContactOpen}
            title="Ajouter un contact à l’opportunité"
            description="Rattachez un contact CRM à cette opportunité."
            onSubmit={(e) => {
              e.preventDefault();
              addOpportunityContact.mutate();
            }}
            submitting={addOpportunityContact.isPending}
            submitLabel="Ajouter un contact"
            error={
              addOpportunityContact.isError
                ? ((addOpportunityContact.error as EdgeApiError)?.message ??
                  "L’ajout du contact a échoué")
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
                placeholder="Sélectionner un contact"
                fallbackPlaceholder="ID du contact"
                required
              />
            </Field>
            <Field label="Rôle dans l’opportunité">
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
              Contact principal de l’opportunité
            </Checkbox>
          </EdgeFormModal>

          <EdgeFormModal
            open={createOfferOpen}
            onOpenChange={setCreateOfferOpen}
            title="Créer une offre"
            onSubmit={(e) => {
              e.preventDefault();
              createOffer.mutate();
            }}
            submitting={createOffer.isPending}
            submitLabel="Créer une offre"
            testId="create-offer-form"
            validateStep={(index) =>
              index === 0
                ? offerForm.productId
                  ? true
                  : "Sélectionnez une verticale."
                : true
            }
            steps={[
              {
                id: "product",
                label: "Verticale",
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
                      placeholder="Sélectionner une verticale"
                      fallbackPlaceholder="ID de la verticale"
                      required
                      aria-label="Verticale de l’offre"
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
                      placeholder="Sélectionner un plan"
                      fallbackPlaceholder="ID du plan"
                      required
                      aria-label="Plan de l’offre"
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
            title="Créer une proposition"
            onSubmit={(e) => {
              e.preventDefault();
              createProposal.mutate();
            }}
            submitting={createProposal.isPending}
            submitLabel="Créer une proposition"
            error={
              createProposal.isError
                ? ((createProposal.error as EdgeApiError)?.message ??
                  "La création de la proposition a échoué")
                : null
            }
            testId="create-proposal-form"
          >
            <Field label="Titre" required>
              <Input
                value={proposalForm.title}
                onChange={(e) =>
                  setProposalForm((f) => ({ ...f, title: e.target.value }))
                }
                placeholder="Titre de la proposition"
                required
              />
            </Field>
            <Field label="Devis lié">
              <ListOrUuidField
                value={proposalForm.quoteId}
                onChange={(quoteId) =>
                  setProposalForm((f) => ({ ...f, quoteId }))
                }
                options={quotePickOptions}
                placeholder="Sélectionner un devis (facultatif)"
                fallbackPlaceholder="ID du devis"
              />
            </Field>
            <Field label="Langue">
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
            <Field label="Code du modèle">
              <Input
                value={proposalForm.templateCode}
                onChange={(e) =>
                  setProposalForm((f) => ({
                    ...f,
                    templateCode: e.target.value,
                  }))
                }
                placeholder="Code de modèle facultatif"
              />
            </Field>
          </EdgeFormModal>
        </EdgePermissionGate>

        <EdgePermissionGate permission="platform:sales:quotes:create">
          <EdgeFormModal
            open={createRevisionOpen}
            onOpenChange={setCreateRevisionOpen}
            title="Réviser le devis"
            onSubmit={(e) => {
              e.preventDefault();
              createQuoteRevision.mutate();
            }}
            submitting={createQuoteRevision.isPending}
            submitLabel="Créer une révision"
            error={
              createQuoteRevision.isError
                ? ((createQuoteRevision.error as EdgeApiError)?.message ??
                  "La révision du devis a échoué")
                : null
            }
            testId="create-quote-revision-form"
          >
            <Field label="Devis" required>
              <ListOrUuidField
                value={revisionForm.quoteId}
                onChange={(quoteId) =>
                  setRevisionForm((f) => ({ ...f, quoteId }))
                }
                options={quotePickOptions}
                placeholder="Sélectionner un devis"
                fallbackPlaceholder="ID du devis"
                required
              />
            </Field>
            <Field label="Motif du changement" required>
              <Textarea
                value={revisionForm.changeReason}
                onChange={(e) =>
                  setRevisionForm((f) => ({
                    ...f,
                    changeReason: e.target.value,
                  }))
                }
                placeholder="Pourquoi réviser ce devis ?"
                required
              />
            </Field>
            <Field label="Description de la ligne" required>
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
            <Field label="Quantité" required>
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
            <Field label="Prix unitaire" required>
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
            <Field label="Pourcentage de remise">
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
            <Field label="ID du plan">
              <Input
                value={revisionForm.planId}
                onChange={(e) =>
                  setRevisionForm((f) => ({ ...f, planId: e.target.value }))
                }
                placeholder="ID de plan facultatif"
              />
            </Field>
          </EdgeFormModal>
        </EdgePermissionGate>

        <EdgePermissionGate permission="platform:sales:assessments:manage">
          <EdgeFormModal
            open={createAssessmentOpen}
            onOpenChange={setCreateAssessmentOpen}
            title="Créer une évaluation"
            onSubmit={(e) => {
              e.preventDefault();
              createAssessment.mutate();
            }}
            submitting={createAssessment.isPending}
            submitLabel="Créer une évaluation"
            error={
              createAssessment.isError
                ? ((createAssessment.error as EdgeApiError)?.message ??
                  "La création de l’évaluation a échoué")
                : null
            }
            testId="create-assessment-form"
          >
            <Field label="Code du modèle">
              <Input
                value={assessmentForm.templateCode}
                onChange={(e) =>
                  setAssessmentForm((f) => ({
                    ...f,
                    templateCode: e.target.value,
                  }))
                }
                placeholder="Code de modèle facultatif"
              />
            </Field>
            <Field label="Situation actuelle">
              <Textarea
                value={assessmentForm.currentSituation}
                onChange={(e) =>
                  setAssessmentForm((f) => ({
                    ...f,
                    currentSituation: e.target.value,
                  }))
                }
                placeholder="Décrivez la situation actuelle"
              />
            </Field>
            <Field label="Objectifs">
              <Textarea
                value={assessmentForm.objectives}
                onChange={(e) =>
                  setAssessmentForm((f) => ({
                    ...f,
                    objectives: e.target.value,
                  }))
                }
                placeholder="Objectifs du client"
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
