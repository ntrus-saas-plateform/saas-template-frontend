"use client";

/**
 * P7.12 — Edge Admin Console: Onboarding Operations module.
 *
 * Templates, journeys, start / advance / approve / close via P7.4 workflows.
 * NEVER invents CLOSED/PASSED — status badges reflect API state only.
 * Operational onboarding ≠ CRM / business invites / Subscription.ACTIVE.
 */
import { Suspense, useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { fieldControlClass } from "@/components/ui/field-control";
import { Select } from "@/components/ui/select";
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
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
import { hasAnyEdgePermission, hasEdgePermission } from "@/lib/edge/permissions";
import { unwrapInfraList } from "@/lib/edge/infrastructure";
import { edgeApi } from "@/lib/api/edge";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type {
  OnboardingEvidence,
  OnboardingJourney,
  OnboardingRun,
  OnboardingTemplate,
} from "@/types/edge-onboarding";

type TabId = "journeys" | "templates" | "history" | "cs";

const TABS: { id: TabId; label: string; permission: string }[] = [
  { id: "journeys", label: "Parcours", permission: "platform:onboarding:read" },
  { id: "templates", label: "Modèles", permission: "platform:onboarding:read" },
  {
    id: "history",
    label: "Historique",
    permission: "platform:onboarding:history:read",
  },
  { id: "cs", label: "Succès client / « aha »", permission: "platform:onboarding:read" },
];

const OB_SECTION_IDS = TABS.map((t) => t.id) as TabId[];

const OB_STUDIO_GROUPS: { title: string; itemIds: TabId[] }[] = [
  { title: "Opérations", itemIds: ["journeys", "templates"] },
  { title: "Historique", itemIds: ["history"] },
  { title: "Succès client", itemIds: ["cs"] },
];

function statusTone(
  status: string | undefined,
): "default" | "success" | "warning" | "danger" | "info" {
  if (!status) return "default";
  const s = status.toUpperCase();
  if (s === "CLOSED" || s === "PASSED" || s === "SUCCEEDED" || s === "PUBLISHED") {
    return "success";
  }
  if (s === "FAILED" || s === "REJECTED" || s === "CANCELLED" || s === "ERROR") {
    return "danger";
  }
  if (
    s === "WAITING_APPROVAL" ||
    s === "PENDING" ||
    s === "STARTING" ||
    s === "CLOSING" ||
    s === "BLOCKED" ||
    s === "DRAFT" ||
    s === "PARTIAL"
  ) {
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

export function EdgeOnboardingModule() {
  return (
    <Suspense fallback={<EdgeLoadingState label="Chargement de l’espace intégration…" />}>
      <EdgeOnboardingStudio />
    </Suspense>
  );
}

function EdgeOnboardingStudio() {
  const { permissions } = useEdgePlatform();
  const qc = useQueryClient();
  const [tab, setTab] = useStudioSectionParam<TabId>("journeys", OB_SECTION_IDS);
  const [selectedJourneyId, setSelectedJourneyId] = useState("");
  const [historyJourneyId, setHistoryJourneyId] = useState("");

  const [journeyFormOpen, setJourneyFormOpen] = useState(false);
  const [journeyForm, setJourneyForm] = useState({
    activationRecordId: "",
    templateId: "",
  });

  const [templateFormOpen, setTemplateFormOpen] = useState(false);
  const [templateForm, setTemplateForm] = useState({
    code: "",
    name: "",
    description: "",
  });

  const [csSegment, setCsSegment] = useState<
    "RETAIL_PHARMACY" | "WHOLESALE" | "RESTAURANT"
  >("RETAIL_PHARMACY");
  const [csSubscriptionId, setCsSubscriptionId] = useState("");
  const [csIngestCode, setCsIngestCode] = useState("pharmacy.first_sale");
  const [csHealthResult, setCsHealthResult] = useState<Record<
    string,
    unknown
  > | null>(null);
  const [csChurnResult, setCsChurnResult] = useState<Record<
    string,
    unknown
  > | null>(null);
  const [csExpansionResult, setCsExpansionResult] = useState<Record<
    string,
    unknown
  > | null>(null);

  const canRead = hasEdgePermission(permissions, "platform:onboarding:read");
  const canAnalytics = hasEdgePermission(
    permissions,
    "platform:subscriptions:read_analytics",
  );
  const canStart = hasEdgePermission(permissions, "platform:onboarding:start");
  const canAdvance = hasEdgePermission(
    permissions,
    "platform:onboarding:advance",
  );
  const canApprove = hasEdgePermission(
    permissions,
    "platform:onboarding:approve",
  );
  const canClose = hasEdgePermission(permissions, "platform:onboarding:close");
  const canHistory = hasEdgePermission(
    permissions,
    "platform:onboarding:history:read",
  );

  const journeysQ = useQuery({
    queryKey: ["ob", "journeys"],
    queryFn: () => edgeApi.listOnboardingJourneys({ limit: 50 }),
    enabled: canRead,
  });
  const journeyDetailQ = useQuery({
    queryKey: ["ob", "journey", selectedJourneyId],
    queryFn: () => edgeApi.getOnboardingJourney(selectedJourneyId),
    enabled: canRead && Boolean(selectedJourneyId) && tab === "journeys",
  });
  const templatesQ = useQuery({
    queryKey: ["ob", "templates"],
    queryFn: () => edgeApi.listOnboardingTemplates({ limit: 50 }),
    enabled: canRead && tab === "templates",
  });
  const runsQ = useQuery({
    queryKey: ["ob", "runs", historyJourneyId],
    queryFn: () => edgeApi.listOnboardingRuns(historyJourneyId),
    enabled: canHistory && Boolean(historyJourneyId) && tab === "history",
  });
  const evidenceQ = useQuery({
    queryKey: ["ob", "evidence", historyJourneyId],
    queryFn: () => edgeApi.listOnboardingEvidence(historyJourneyId),
    enabled: canHistory && Boolean(historyJourneyId) && tab === "history",
  });
  const ahaQ = useQuery({
    queryKey: ["ob", "cs", "aha", csSegment],
    queryFn: () => edgeApi.listAhaMoments(csSegment),
    enabled: canRead && tab === "cs",
  });
  const subscriptionsPickQ = useQuery({
    queryKey: ["ob", "subscriptions-pick"],
    queryFn: async () => {
      const { data } = await edgeApi.listSubscriptions({ limit: 100 });
      return data;
    },
    enabled: canRead && tab === "cs",
    retry: false,
  });
  const subscriptionPickOptions = useMemo(() => {
    const raw = subscriptionsPickQ.data as
      | { items?: Record<string, unknown>[] }
      | Record<string, unknown>[]
      | undefined;
    const items = Array.isArray(raw) ? raw : (raw?.items ?? []);
    return items
      .map((s) => {
        const id = String(s.id ?? "").trim();
        if (!id) return null;
        return {
          id,
          label: `${String(s.subscriptionNumber ?? id).slice(0, 20)} · ${String(s.status ?? "")}`,
        };
      })
      .filter((o): o is { id: string; label: string } => Boolean(o));
  }, [subscriptionsPickQ.data]);
  const adoptionQ = useQuery({
    queryKey: ["ob", "cs", "adoption", csSubscriptionId, csSegment],
    queryFn: () =>
      edgeApi.listAdoptionEvents({
        subscriptionId: csSubscriptionId,
        segment: csSegment,
      }),
    enabled: canRead && tab === "cs" && Boolean(csSubscriptionId),
  });

  const journeys = unwrapInfraList<OnboardingJourney>(journeysQ.data?.data);
  const templates = unwrapInfraList<OnboardingTemplate>(templatesQ.data?.data);
  const runs = unwrapInfraList<OnboardingRun>(runsQ.data?.data);
  const evidence = unwrapInfraList<OnboardingEvidence>(evidenceQ.data?.data);

  const journeyDetail = journeyDetailQ.data?.data ?? null;
  const selectedJourney =
    journeyDetail?.journey ??
    journeys.items.find((j) => j.id === selectedJourneyId) ??
    null;
  const openTasks =
    journeyDetail?.tasks?.filter((t) => t.taskStatus === "OPEN") ?? [];

  const createJourney = useMutation({
    mutationFn: () =>
      edgeApi.createOnboardingJourney({
        activationRecordId: journeyForm.activationRecordId,
        templateId: journeyForm.templateId || undefined,
      }),
    onSuccess: () => {
      setJourneyFormOpen(false);
      setJourneyForm({ activationRecordId: "", templateId: "" });
      void qc.invalidateQueries({ queryKey: ["ob", "journeys"] });
    },
  });

  const createTemplate = useMutation({
    mutationFn: () =>
      edgeApi.createOnboardingTemplate({
        code: templateForm.code,
        name: templateForm.name,
        description: templateForm.description || undefined,
      }),
    onSuccess: () => {
      setTemplateFormOpen(false);
      setTemplateForm({ code: "", name: "", description: "" });
      void qc.invalidateQueries({ queryKey: ["ob", "templates"] });
    },
  });

  const publishTemplate = useMutation({
    mutationFn: (t: OnboardingTemplate) =>
      edgeApi.publishOnboardingTemplate(t.id, { expectedVersion: t.version }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["ob", "templates"] }),
  });

  const startJourney = useMutation({
    mutationFn: (id: string) => edgeApi.startOnboardingJourney(id, {}),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["ob"] }),
  });

  const advanceJourney = useMutation({
    mutationFn: (id: string) => edgeApi.advanceOnboardingJourney(id, {}),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["ob"] }),
  });

  const closeJourney = useMutation({
    mutationFn: (id: string) => edgeApi.closeOnboardingJourney(id, {}),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["ob"] }),
  });

  const decideTask = useMutation({
    mutationFn: (input: {
      journeyId: string;
      taskId: string;
      decision: "APPROVE" | "REJECT";
    }) =>
      edgeApi.decideOnboardingTask(input.journeyId, input.taskId, {
        decision: input.decision,
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["ob"] }),
  });

  const ingestAdoption = useMutation({
    mutationFn: () =>
      edgeApi.ingestAdoptionEvent({
        subscriptionId: csSubscriptionId,
        eventCode: csIngestCode,
        source: "EDGE_OPS",
      }),
    onSuccess: () =>
      void qc.invalidateQueries({ queryKey: ["ob", "cs", "adoption"] }),
  });

  const runHealth = useMutation({
    mutationFn: async () => {
      const ahaPct = Number(
        (adoptionQ.data?.data?.ahaCompletion as { completionPct?: number } | undefined)
          ?.completionPct ?? null,
      );
      const res = await edgeApi.computeCustomerHealthScore({
        ahaCompletionPct: Number.isFinite(ahaPct) ? ahaPct : null,
        adoptionScore: Number.isFinite(ahaPct) ? ahaPct : null,
        paymentHealthScore: 100,
        supportLoadInverseScore: 80,
      });
      setCsHealthResult(res.data ?? null);
      return res;
    },
  });

  const runChurn = useMutation({
    mutationFn: async () => {
      const health = csHealthResult as {
        band?: "HIGH" | "MID" | "LOW" | "UNKNOWN";
        score?: number | null;
      } | null;
      const ahaPct = Number(
        (adoptionQ.data?.data?.ahaCompletion as { completionPct?: number } | undefined)
          ?.completionPct ?? null,
      );
      const res = await edgeApi.computeChurnRisk({
        healthBand: health?.band ?? "UNKNOWN",
        healthScore: health?.score ?? null,
        ahaCompletionPct: Number.isFinite(ahaPct) ? ahaPct : null,
        daysToRenewal: 30,
      });
      setCsChurnResult(res.data ?? null);
      return res;
    },
  });

  const runExpansion = useMutation({
    mutationFn: async () => {
      const res = await edgeApi.evaluateExpansionSignals({
        signals: [
          { kind: "USERS", observed: 48, granted: 50 },
          { kind: "MODULES", observed: 3, granted: 3 },
          { kind: "SITES", observed: 2, granted: 2 },
        ],
      });
      setCsExpansionResult(res.data ?? null);
      return res;
    },
  });

  const visibleTabs = useMemo(
    () => TABS.filter((t) => hasEdgePermission(permissions, t.permission)),
    [permissions],
  );

  const studioGroups: StudioSectionGroup[] = useMemo(() => {
    const visibleIds = new Set(visibleTabs.map((t) => t.id));
    return OB_STUDIO_GROUPS.map((g) => ({
      title: g.title,
      items: g.itemIds
        .filter((id) => visibleIds.has(id))
        .map((id) => {
          const t = TABS.find((x) => x.id === id)!;
          return { id: t.id, label: t.label };
        }),
    })).filter((g) => g.items.length > 0);
  }, [visibleTabs]);

  if (!hasAnyEdgePermission(permissions, ["platform:onboarding:read"])) {
    return <EdgeForbiddenState />;
  }

  function onCreateJourney(e: FormEvent) {
    e.preventDefault();
    createJourney.mutate();
  }

  function onCreateTemplate(e: FormEvent) {
    e.preventDefault();
    createTemplate.mutate();
  }

  function confirmStart(id: string) {
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        "Lancer le démarrage onboarding via le workflow P7.4 ? L'autorisation P7.1 sera revalidée.",
      )
    ) {
      return;
    }
    startJourney.mutate(id);
  }

  function confirmAdvance(id: string) {
    if (
      typeof window !== "undefined" &&
      !window.confirm("Avancer l'étape suivante via le workflow P7.4 ?")
    ) {
      return;
    }
    advanceJourney.mutate(id);
  }

  function confirmClose(id: string) {
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        "Clôturer le parcours ? Tous les steps requis doivent être PASSED.",
      )
    ) {
      return;
    }
    closeJourney.mutate(id);
  }

  const actionError =
    createJourney.error ??
    createTemplate.error ??
    publishTemplate.error ??
    startJourney.error ??
    advanceJourney.error ??
    closeJourney.error ??
    decideTask.error ??
    ingestAdoption.error ??
    runHealth.error ??
    runChurn.error ??
    runExpansion.error;

  return (
    <EdgeStudioShell
      title="Espace intégration"
      domainLabel="Intégration"
      description="Modèles d’intégration, parcours clients et signaux de succès."
      groups={studioGroups}
      section={tab}
      onSectionChange={(id) => setTab(id as TabId)}
      testId="ob-module"
      actions={
        actionError ? (
          <Alert tone="error" title="Action refusée">
            {(actionError as Error).message}
          </Alert>
        ) : null
      }
    >
      {tab === "journeys" && (
        <EdgePermissionGate permission="platform:onboarding:read">
          {journeysQ.isLoading ? (
            <EdgeLoadingState label="Chargement des parcours onboarding..." />
          ) : journeysQ.isError ? (
            <EdgeErrorState description={(journeysQ.error as Error).message} />
          ) : (
            <div className="flex flex-col gap-[var(--space-4)]">
              <div className="flex items-center justify-between">
                <p className="type-sm text-[var(--text-muted)]">
                  {journeys.total} parcours d’intégration
                </p>
              </div>

              {canStart ? (
                <Card>
                  <CardHeader title="Nouveau parcours (depuis une activation ACTIVE)" />
                  <CardBody>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setJourneyFormOpen(true)}
                      data-testid="ob-journey-open"
                    >
                      Créer un parcours
                    </Button>
                  </CardBody>
                </Card>
              ) : null}

              {journeys.items.length === 0 ? (
                <EdgeEmptyState
                  title="Aucun parcours onboarding"
                  description="Créez un parcours pour un locataire activé."
                />
              ) : (
                <>
                  <Select
                    value={selectedJourneyId}
                    onChange={(e) => setSelectedJourneyId(e.target.value)}
                    aria-label="Choisir un parcours d’intégration"
                  >
                    <option value="">Choisir un parcours</option>
                    {journeys.items.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.tenantId} — {j.journeyStatus}
                      </option>
                    ))}
                  </Select>

                  {!selectedJourneyId ? (
                    <EdgeEmptyState
                      title="Sélectionnez un parcours"
                      description="Démarrez, faites avancer, approuvez ou clôturez un parcours via son workflow."
                    />
                  ) : journeyDetailQ.isLoading ? (
                    <EdgeLoadingState label="Chargement du détail..." />
                  ) : journeyDetailQ.isError ? (
                    <EdgeErrorState
                      description={(journeyDetailQ.error as Error).message}
                    />
                  ) : selectedJourney ? (
                    <div
                      className="flex flex-col gap-[var(--space-4)]"
                      data-testid="ob-journey-detail"
                    >
                      <div className="flex flex-wrap items-center gap-[var(--space-2)]">
                        <span data-testid="ob-journey-status">
                          <Badge
                            tone={statusTone(
                              String(selectedJourney.journeyStatus),
                            )}
                          >
                            {selectedJourney.journeyStatus}
                          </Badge>
                        </span>
                      </div>

                      <dl className="grid gap-[var(--space-2)] type-sm md:grid-cols-2">
                        <div>
                          <dt className="text-[var(--text-muted)]">Locataire</dt>
                          <dd>{selectedJourney.tenantId}</dd>
                        </div>
                        <div>
                          <dt className="text-[var(--text-muted)]">Verticale</dt>
                          <dd>{selectedJourney.productId}</dd>
                        </div>
                        <div>
                          <dt className="text-[var(--text-muted)]">
                            Enregistrement d’activation
                          </dt>
                          <dd>{selectedJourney.activationRecordId}</dd>
                        </div>
                        <div>
                          <dt className="text-[var(--text-muted)]">
                            Étape en cours
                          </dt>
                          <dd>{selectedJourney.currentStepKey ?? "—"}</dd>
                        </div>
                        <div>
                          <dt className="text-[var(--text-muted)]">Workflow</dt>
                          <dd>{selectedJourney.workflowId ?? "—"}</dd>
                        </div>
                        <div>
                          <dt className="text-[var(--text-muted)]">
                            Réf. de la passation
                          </dt>
                          <dd>
                            {selectedJourney.handoverEvidenceRef ?? "—"}
                          </dd>
                        </div>
                      </dl>

                      {journeyDetail?.steps && journeyDetail.steps.length > 0 ? (
                        <Card>
                          <CardHeader
                            title={`Étapes (${journeyDetail.steps.length})`}
                          />
                          <CardBody>
                            <ul
                              className="flex flex-col gap-[var(--space-2)]"
                              data-testid="ob-steps-list"
                            >
                              {journeyDetail.steps.map((s) => (
                                <li
                                  key={s.id}
                                  className="flex flex-wrap items-center gap-[var(--space-2)] type-sm"
                                >
                                  <span className="font-medium">
                                    {s.stepOrder}. {s.stepKey}
                                  </span>
                                  <Badge tone="default">{s.stepKind}</Badge>
                                  <Badge tone={statusTone(String(s.stepStatus))}>
                                    {s.stepStatus}
                                  </Badge>
                                  {s.required ? (
                                    <Badge tone="info">obligatoire</Badge>
                                  ) : null}
                                </li>
                              ))}
                            </ul>
                          </CardBody>
                        </Card>
                      ) : null}

                      <div className="flex flex-wrap gap-[var(--space-2)]">
                        {canStart ? (
                          <Button
                            type="button"
                            data-testid="ob-start"
                            disabled={startJourney.isPending}
                            onClick={() => confirmStart(selectedJourney.id)}
                          >
                            Démarrer
                          </Button>
                        ) : null}
                        {canAdvance ? (
                          <Button
                            type="button"
                            data-testid="ob-advance"
                            disabled={advanceJourney.isPending}
                            onClick={() => confirmAdvance(selectedJourney.id)}
                          >
                            Avancer
                          </Button>
                        ) : null}
                        {canClose ? (
                          <Button
                            type="button"
                            data-testid="ob-close"
                            disabled={closeJourney.isPending}
                            onClick={() => confirmClose(selectedJourney.id)}
                          >
                            Clôturer
                          </Button>
                        ) : null}
                      </div>

                      {openTasks.length > 0 && canApprove ? (
                        <Card>
                          <CardHeader title="Tâches humaines ouvertes" />
                          <CardBody>
                            <ul className="flex flex-col gap-[var(--space-3)]">
                              {openTasks.map((t) => (
                                <li
                                  key={t.id}
                                  className="flex flex-wrap items-center gap-[var(--space-2)]"
                                  data-testid={`ob-task-${t.id}`}
                                >
                                  <span className="type-sm">{t.title}</span>
                                  <Button
                                    type="button"
                                    data-testid="ob-approve"
                                    disabled={decideTask.isPending}
                                    onClick={() =>
                                      decideTask.mutate({
                                        journeyId: selectedJourney.id,
                                        taskId: t.id,
                                        decision: "APPROVE",
                                      })
                                    }
                                  >
                                    Approuver
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="secondary"
                                    data-testid="ob-reject"
                                    disabled={decideTask.isPending}
                                    onClick={() =>
                                      decideTask.mutate({
                                        journeyId: selectedJourney.id,
                                        taskId: t.id,
                                        decision: "REJECT",
                                      })
                                    }
                                  >
                                    Rejeter
                                  </Button>
                                </li>
                              ))}
                            </ul>
                            <p className="mt-[var(--space-2)] type-xs text-[var(--text-muted)]">
                              L’approbation humaine ne contourne pas P7.1 — revalidation obligatoire.
                            </p>
                          </CardBody>
                        </Card>
                      ) : null}
                    </div>
                  ) : null}
                </>
              )}
            </div>
          )}
        </EdgePermissionGate>
      )}

      {tab === "templates" && (
        <EdgePermissionGate permission="platform:onboarding:read">
          {templatesQ.isLoading ? (
            <EdgeLoadingState label="Chargement des templates..." />
          ) : templatesQ.isError ? (
            <EdgeErrorState description={(templatesQ.error as Error).message} />
          ) : (
            <div className="flex flex-col gap-[var(--space-4)]">
              <div className="flex items-center justify-between">
                <p className="type-sm text-[var(--text-muted)]">
                  {templates.total} modèle(s)
                </p>
              </div>

              {canStart ? (
                <Card>
                  <CardHeader title="Nouveau modèle DRAFT" />
                  <CardBody>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setTemplateFormOpen(true)}
                      data-testid="ob-template-open"
                    >
                      Créer un template
                    </Button>
                  </CardBody>
                </Card>
              ) : null}

              {templates.items.length === 0 ? (
                <EdgeEmptyState
                  title="Aucun template"
                  description="Les templates définissent le plan d'étapes opérationnelles (pas de CRM)."
                />
              ) : (
                <ul
                  className="flex flex-col gap-[var(--space-3)]"
                  data-testid="ob-templates-list"
                >
                  {templates.items.map((t) => (
                    <li key={t.id}>
                      <Card>
                        <CardBody>
                          <div className="flex flex-wrap items-center justify-between gap-[var(--space-2)]">
                            <div>
                              <p className="font-medium">{t.name}</p>
                              <p className="type-sm text-[var(--text-muted)]">
                                {t.code}
                              </p>
                            </div>
                            <div className="flex items-center gap-[var(--space-2)]">
                              <Badge
                                tone={statusTone(String(t.templateStatus))}
                              >
                                {t.templateStatus}
                              </Badge>
                              {canStart &&
                              (t.templateStatus === "DRAFT" ||
                                t.templateStatus === "VALIDATED") ? (
                                <Button
                                  type="button"
                                  data-testid="ob-publish-template"
                                  disabled={publishTemplate.isPending}
                                  onClick={() => publishTemplate.mutate(t)}
                                >
                                  Publier
                                </Button>
                              ) : null}
                            </div>
                          </div>
                        </CardBody>
                      </Card>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </EdgePermissionGate>
      )}

      {tab === "history" && (
        <EdgePermissionGate permission="platform:onboarding:history:read">
          <div className="flex flex-col gap-[var(--space-4)]">
            <Select
              value={historyJourneyId}
              onChange={(e) => setHistoryJourneyId(e.target.value)}
              aria-label="Choisir un parcours pour l'historique"
            >
              <option value="">Choisir un parcours</option>
              {journeys.items.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.tenantId} — {j.journeyStatus}
                </option>
              ))}
            </Select>

            {!historyJourneyId ? (
              <EdgeEmptyState
                title="Sélectionnez un parcours"
                description="Exécutions d’intégration et leurs preuves."
              />
            ) : (
              <>
                <Card>
                  <CardHeader title={`Exécutions (${runs.total})`} />
                  <CardBody>
                    {runsQ.isLoading ? (
                      <EdgeLoadingState label="Chargement des runs..." />
                    ) : runs.items.length === 0 ? (
                      <EdgeEmptyState
                        title="Aucun run"
                        description="Aucun run d'onboarding pour ce parcours."
                      />
                    ) : (
                      <ul className="flex flex-col gap-[var(--space-2)] type-sm">
                        {runs.items.map((r) => (
                          <li key={r.id}>
                            {r.operation} — {r.outcome} —{" "}
                            {formatWhen(r.startedAt)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardBody>
                </Card>
                <Card>
                  <CardHeader title={`Preuves (${evidence.total})`} />
                  <CardBody>
                    {evidenceQ.isLoading ? (
                      <EdgeLoadingState label="Chargement des preuves…" />
                    ) : evidence.items.length === 0 ? (
                      <EdgeEmptyState
                        title="Aucune evidence"
                        description="Aucune evidence enregistrée pour ce parcours."
                      />
                    ) : (
                      <ul className="flex flex-col gap-[var(--space-2)] type-sm">
                        {evidence.items.map((ev) => (
                          <li key={ev.id}>
                            {ev.operation} — {ev.outcome} —{" "}
                            {formatWhen(ev.createdAt)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardBody>
                </Card>
              </>
            )}
          </div>
        </EdgePermissionGate>
      )}

      {tab === "cs" && (
        <EdgePermissionGate permission="platform:onboarding:read">
          <div
            className="flex flex-col gap-[var(--space-4)]"
            data-testid="ob-cs-panel"
          >
            <div className="flex flex-wrap items-end gap-[var(--space-3)]">
              <label className="flex flex-col gap-1 type-sm">
                Segment
                <Select
                  value={csSegment}
                  onChange={(e) =>
                    setCsSegment(
                      e.target.value as
                        | "RETAIL_PHARMACY"
                        | "WHOLESALE"
                        | "RESTAURANT",
                    )
                  }
                >
                  <option value="RETAIL_PHARMACY">Pharmacie de détail</option>
                  <option value="WHOLESALE">Commerce de gros</option>
                  <option value="RESTAURANT">Restaurant</option>
                </Select>
              </label>
              <label className="flex flex-col gap-1 type-sm min-w-[16rem]">
                ID de l’abonnement
                <ListOrUuidField
                  value={csSubscriptionId}
                  onChange={setCsSubscriptionId}
                  options={subscriptionPickOptions}
                  placeholder="Sélectionner un abonnement"
                  fallbackPlaceholder="UUID de l’abonnement"
                />
              </label>
            </div>

            <Card>
              <CardHeader title="Moments « aha » (registre)" />
              <CardBody>
                {ahaQ.isLoading ? (
                  <EdgeLoadingState label="Chargement des moments « aha »…" />
                ) : ahaQ.isError ? (
                  <EdgeErrorState description={(ahaQ.error as Error).message} />
                ) : (
                  <ul className="flex flex-col gap-[var(--space-2)] type-sm">
                    {(
                      (
                        ahaQ.data?.data?.moments as
                          | Array<{
                              code: string;
                              title: string;
                              targetDay: number;
                            }>
                          | undefined
                      ) ?? []
                    ).map((m) => (
                      <li key={m.code}>
                        <Badge tone="info">J{m.targetDay}</Badge> {m.code} —{" "}
                        {m.title}
                      </li>
                    ))}
                  </ul>
                )}
              </CardBody>
            </Card>

            <Card>
              <CardHeader title="Adoption remontée (BB → Edge)" />
              <CardBody>
                <div className="flex flex-wrap items-end gap-[var(--space-3)]">
                  <label className="flex flex-col gap-1 type-sm min-w-[14rem]">
                    Code de l’événement
                    <input
                      className={fieldControlClass}
                      value={csIngestCode}
                      onChange={(e) => setCsIngestCode(e.target.value)}
                    />
                  </label>
                  <Button
                    type="button"
                    disabled={
                      !canAdvance ||
                      !csSubscriptionId ||
                      ingestAdoption.isPending
                    }
                    onClick={() => ingestAdoption.mutate()}
                  >
                    Enregistrer un événement
                  </Button>
                </div>
                {adoptionQ.data?.data?.ahaCompletion ? (
                  <p className="type-sm text-[var(--text-muted)] mt-[var(--space-3)]">
                    Moments « aha » atteints :{" "}
                    {String(
                      (
                        adoptionQ.data.data.ahaCompletion as {
                          completionPct?: number;
                        }
                      ).completionPct ?? "—",
                    )}
                    %
                  </p>
                ) : null}
              </CardBody>
            </Card>

            <div className="flex flex-wrap gap-[var(--space-3)]">
              <Button
                type="button"
                disabled={!canAnalytics || runHealth.isPending}
                onClick={() => runHealth.mutate()}
              >
                Score de santé
              </Button>
              <Button
                type="button"
                disabled={!canAnalytics || runChurn.isPending}
                onClick={() => runChurn.mutate()}
              >
                Risque d’attrition
              </Button>
              <Button
                type="button"
                disabled={!canAnalytics || runExpansion.isPending}
                onClick={() => runExpansion.mutate()}
              >
                Signaux d’expansion
              </Button>
            </div>

            {csHealthResult ? (
              <Card>
                <CardHeader title="Santé" />
                <CardBody>
                  <pre className="type-xs overflow-auto">
                    {JSON.stringify(csHealthResult, null, 2)}
                  </pre>
                </CardBody>
              </Card>
            ) : null}
            {csChurnResult ? (
              <Card>
                <CardHeader title="Risque d’attrition" />
                <CardBody>
                  <pre className="type-xs overflow-auto">
                    {JSON.stringify(csChurnResult, null, 2)}
                  </pre>
                </CardBody>
              </Card>
            ) : null}
            {csExpansionResult ? (
              <Card>
                <CardHeader title="Expansion (par devis uniquement)" />
                <CardBody>
                  <pre className="type-xs overflow-auto">
                    {JSON.stringify(csExpansionResult, null, 2)}
                  </pre>
                </CardBody>
              </Card>
            ) : null}
          </div>
        </EdgePermissionGate>
      )}

      {/* Modal forms live outside the section conditionals so they survive
          section changes — same permission gates as the original inline forms. */}
      <EdgePermissionGate permission="platform:onboarding:start">
        <EdgeFormModal
          open={journeyFormOpen}
          onOpenChange={setJourneyFormOpen}
          title="Nouveau parcours (depuis une activation ACTIVE)"
          onSubmit={onCreateJourney}
          submitting={createJourney.isPending}
          submitLabel="Créer"
          testId="ob-journey-form"
        >
          <input
            className={fieldControlClass}
            placeholder="activationRecordId (P7.10 ACTIVE)"
            required
            value={journeyForm.activationRecordId}
            onChange={(e) =>
              setJourneyForm((f) => ({
                ...f,
                activationRecordId: e.target.value,
              }))
            }
            aria-label="ID de l’enregistrement d’activation"
          />
          <input
            className={fieldControlClass}
            placeholder="templateId (facultatif, PUBLISHED)"
            value={journeyForm.templateId}
            onChange={(e) =>
              setJourneyForm((f) => ({
                ...f,
                templateId: e.target.value,
              }))
            }
            aria-label="ID du modèle"
          />
        </EdgeFormModal>

        <EdgeFormModal
          open={templateFormOpen}
          onOpenChange={setTemplateFormOpen}
          title="Nouveau modèle DRAFT"
          onSubmit={onCreateTemplate}
          submitting={createTemplate.isPending}
          submitLabel="Créer"
          testId="ob-template-form"
        >
          <input
            className={fieldControlClass}
            placeholder="code"
            required
            value={templateForm.code}
            onChange={(e) =>
              setTemplateForm((f) => ({
                ...f,
                code: e.target.value,
              }))
            }
            aria-label="Code du modèle"
          />
          <input
            className={fieldControlClass}
            placeholder="name"
            required
            value={templateForm.name}
            onChange={(e) =>
              setTemplateForm((f) => ({
                ...f,
                name: e.target.value,
              }))
            }
            aria-label="Nom du modèle"
          />
          <input
            className={fieldControlClass}
            placeholder="description"
            value={templateForm.description}
            onChange={(e) =>
              setTemplateForm((f) => ({
                ...f,
                description: e.target.value,
              }))
            }
            aria-label="Description du modèle"
          />
        </EdgeFormModal>
      </EdgePermissionGate>
    </EdgeStudioShell>
  );
}
