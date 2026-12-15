"use client";

/** Requests received for this product: read the answers, decide, give the tracking link again. */
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/form";
import { StatusBadge } from "@/components/ui/status-badge";
import { EdgeErrorState, EdgeForbiddenState, EdgeLoadingState } from "@/components/edge/states";
import {
  productWorkspaceApi as api,
  siteUrl,
  type CustomerRequest,
} from "@/lib/api/product-workspace";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import { overviewKey, useProductWorkspace, useWorkspaceAction } from "./context";
import { DECISION_LABELS, formatDate, REQUEST_STATUS } from "./labels";
import { countryName } from "./settings-panel";

const Status = ({ status }: { status: string }) => (
  <StatusBadge
    tone={REQUEST_STATUS[status]?.tone ?? "neutral"}
    label={REQUEST_STATUS[status]?.label ?? status}
  />
);
function show(type: string, value: unknown): string {
  if (typeof value === "boolean") return value ? "Oui" : "Non";
  if (type === "country") return countryName(String(value)) ?? String(value);
  return Array.isArray(value) ? value.join(", ") : String(value);
}
const needsReason = (d: string) => d === "INFORMATION_REQUIRED" || d === "REJECTED";

export function RequestsPanel() {
  const { verticalId, can } = useProductWorkspace();
  const allowed = can("requests");
  const [open, setOpen] = useState<CustomerRequest | null>(null);
  const query = useQuery({
    queryKey: [...overviewKey(verticalId), "requests"],
    queryFn: () => api.requests(verticalId),
    enabled: allowed,
  });
  if (!allowed) {
    return (
      <EdgeForbiddenState
        title="Accès restreint"
        description="Les demandes contiennent des données personnelles : un droit dédié est nécessaire."
      />
    );
  }
  if (query.isError) {
    return <EdgeErrorState error={query.error} onRetry={() => void query.refetch()} />;
  }
  return (
    <>
      <DataTable
        loading={query.isPending}
        rows={query.data ?? []}
        rowKey={(r) => r.id}
        emptyTitle="Aucune demande"
        emptyDescription="Les demandes envoyées depuis la page du produit apparaissent ici."
        columns={[
          { id: "reference", header: "Référence", cell: (r) => r.reference },
          {
            id: "company",
            header: "Organisation",
            cell: (r) => (
              <span>
                {r.companyName ?? "Non précisée"}
                <span className="block type-xs text-[var(--text-secondary)]">
                  {r.contactName ?? r.email}
                </span>
              </span>
            ),
          },
          { id: "plan", header: "Formule", cell: (r) => r.planName ?? "À conseiller" },
          {
            id: "date",
            header: "Reçue le",
            cell: (r) => (r.submittedAt ? formatDate(r.submittedAt) : ""),
          },
          { id: "status", header: "Statut", cell: (r) => <Status status={r.status} /> },
          {
            id: "open",
            header: "",
            align: "right",
            cell: (r) => (
              <Button
                size="sm"
                variant="outline"
                aria-label={`Ouvrir la demande ${r.reference}`}
                onClick={() => setOpen(r)}
              >
                Ouvrir
              </Button>
            ),
          },
        ]}
      />
      {open ? <RequestDialog request={open} onClose={() => setOpen(null)} /> : null}
    </>
  );
}

function RequestDialog({ request, onClose }: { request: CustomerRequest; onClose: () => void }) {
  const { verticalId } = useProductWorkspace();
  const { permissions } = useEdgePlatform();
  const action = useWorkspaceAction();
  const [reason, setReason] = useState("");
  const [link, setLink] = useState<string | null>(null);
  const requests = [...overviewKey(verticalId), "requests"];
  const query = useQuery({
    queryKey: [...requests, request.id],
    queryFn: () => api.request(verticalId, request.id),
  });
  const list = useQuery({
    queryKey: requests,
    queryFn: () => api.requests(verticalId),
    enabled: false,
  });
  const detail = query.data;
  const decisions = hasEdgePermission(permissions, "platform:acquisition:review")
    ? (detail?.decisions ?? [])
    : [];
  const decide = (decision: string) =>
    action.mutate(
      {
        run: () => api.decideRequest(verticalId, request.id, decision, reason),
        done: (result) =>
          `${DECISION_LABELS[decision]} : enregistré${
            (result as { emailed?: boolean }).emailed ? ", client prévenu par e-mail" : ""
          }`,
      },
      {
        onSuccess: () => {
          setReason("");
          void query.refetch();
          void list.refetch();
        },
      },
    );
  return (
    <Dialog
      open
      onOpenChange={onClose}
      title={`Demande ${request.reference}`}
      size="lg"
      dirty={reason.trim().length > 0}
    >
      {query.isError ? (
        <EdgeErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : !detail ? (
        <EdgeLoadingState label="Chargement de la demande…" />
      ) : (
        <div className="space-y-5">
          <Status status={detail.status} />
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {detail.answers.map((a) => (
              <div key={a.key}>
                <dt className="type-xs text-[var(--text-secondary)]">{a.label}</dt>
                <dd className="break-words type-sm">{show(a.type, a.value)}</dd>
              </div>
            ))}
          </dl>
          {detail.reason ? (
            <p className="rounded-[var(--radius-sm)] bg-[var(--surface-muted)] p-3 type-sm">
              Dernier message : {detail.reason}
            </p>
          ) : null}
          {decisions.length ? (
            <div className="space-y-3">
              <Field
                label="Message ou motif"
                hint="Une demande de précision est affichée au client ; un motif de refus reste interne."
              >
                <Textarea
                  rows={3}
                  value={reason}
                  maxLength={1000}
                  onChange={(e) => setReason(e.target.value)}
                />
              </Field>
              <div className="flex flex-wrap gap-2">
                {decisions.map((d) => (
                  <Button
                    key={d}
                    size="sm"
                    variant={d === "APPROVED" ? "primary" : "outline"}
                    disabled={action.isPending || (needsReason(d) && reason.trim().length < 5)}
                    title={needsReason(d) ? "Écrivez d’abord le message" : undefined}
                    onClick={() => decide(d)}
                  >
                    {DECISION_LABELS[d]}
                  </Button>
                ))}
              </div>
            </div>
          ) : null}
          <div className="space-y-2 border-t border-[var(--border)] pt-4">
            {link ? (
              <Field
                label="Nouveau lien de suivi"
                hint="Affiché une seule fois. Transmettez-le au client par votre canal habituel."
              >
                <Input readOnly value={link} onFocus={(e) => e.target.select()} />
              </Field>
            ) : (
              <>
                <p className="type-sm text-[var(--text-secondary)]">
                  Lien perdu ? Un nouveau lien désactive l’ancien.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={action.isPending}
                  onClick={() =>
                    action.mutate({
                      run: async () => {
                        const r = await api.renewRequestLink(verticalId, request.id);
                        setLink(siteUrl(`/${r.locale}/request/${r.token}`));
                      },
                      done: "Nouveau lien créé",
                    })
                  }
                >
                  Créer un nouveau lien
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </Dialog>
  );
}
