"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { EdgeEmptyState, EdgeErrorState, EdgeLoadingState } from "@/components/edge/states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { productWorkspaceApi as api, type WorkspaceDocument } from "@/lib/api/product-workspace";
import { hasUnsaved, overviewKey, useProductWorkspace, useWorkspaceAction } from "./context";
import { DocumentActions, DocumentStatus, IssueList } from "./document-actions";
import { documentLabel, formatDate, isEssential } from "./labels";

export function PublishingPanel() {
  const { overview } = useProductWorkspace();
  const [history, setHistory] = useState<WorkspaceDocument | null>(null);
  const documents = [...overview.documents].sort(
    (a, b) => Number(isEssential(b)) - Number(isEssential(a)),
  );
  const missing = documents.filter((d) => isEssential(d) && !d.live).map(documentLabel);
  return (
    <div className="space-y-4">
      <p className="max-w-prose type-sm text-[var(--text-secondary)]">
        {missing.length
          ? `Le produit n’est pas encore en ligne. Il le sera quand ces contenus seront publiés : ${missing.join(", ")}.`
          : "Le produit est en ligne. Une publication apparaît sur le site en une minute environ."}
      </p>
      <ul className="space-y-3">
        {documents.map((d) => (
          <li key={d.id}>
            <Card>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-2">
                  <h2 className="type-md">{documentLabel(d)}</h2>
                  <DocumentStatus doc={d} />
                </div>
                <div className="flex flex-wrap gap-2">
                  <DocumentActions doc={d} dirty={hasUnsaved(d.id)} />
                  <Button size="sm" variant="ghost" onClick={() => setHistory(d)}>
                    Historique
                  </Button>
                </div>
              </div>
              {hasUnsaved(d.id) ? (
                <p className="mt-2 type-sm text-[var(--warning)]">
                  Enregistrez ou abandonnez vos modifications avant d’agir sur ce contenu.
                </p>
              ) : null}
              <div className="mt-3">
                <IssueList doc={d} />
              </div>
            </Card>
          </li>
        ))}
      </ul>
      {history ? <HistoryDialog doc={history} onClose={() => setHistory(null)} /> : null}
    </div>
  );
}

const show = (v: unknown) =>
  v === null || v === undefined ? "vide" : typeof v === "string" ? v : JSON.stringify(v);

function HistoryDialog({ doc, onClose }: { doc: WorkspaceDocument; onClose: () => void }) {
  const { verticalId, can } = useProductWorkspace();
  const action = useWorkspaceAction();
  const query = useQuery({
    queryKey: [...overviewKey(verticalId), "history", doc.id],
    queryFn: () => api.versions(verticalId, doc),
  });
  return (
    <Dialog open onOpenChange={onClose} title={`Historique : ${documentLabel(doc)}`} size="lg">
      {query.isLoading ? (
        <EdgeLoadingState label="Chargement des versions…" />
      ) : query.isError ? (
        <EdgeErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : !query.data?.length ? (
        <EdgeEmptyState
          title="Aucune version publiée"
          description="Chaque publication crée une version définitive, conservée ici."
        />
      ) : (
        <ol className="space-y-3">
          {query.data.map((v) => (
            <li
              key={v.id}
              className="rounded-[var(--radius-sm)] border border-[var(--border)] p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="type-sm font-medium">Version {v.versionNumber}</p>
                  <p className="type-xs text-[var(--text-secondary)]">
                    {v.withdrawnAt
                      ? `Retirée le ${formatDate(v.withdrawnAt)}`
                      : `En vigueur le ${formatDate(v.effectiveFrom)}`}
                    {v.restoredFrom ? `, reprise de la version ${v.restoredFrom}` : ""}
                  </p>
                </div>
                {can("publish") ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={action.isPending}
                    onClick={() =>
                      action.mutate({
                        run: () => api.restore(verticalId, doc, v.versionNumber),
                        done: `Version ${v.versionNumber} remise en ligne`,
                      })
                    }
                  >
                    Remettre en ligne
                  </Button>
                ) : null}
              </div>
              <details className="mt-2">
                <summary className="cursor-pointer type-sm">
                  {v.changesToDraft.length
                    ? `${v.changesToDraft.length} différence(s) avec le brouillon`
                    : "Identique au brouillon"}
                </summary>
                <ul className="mt-2 space-y-2">
                  {v.changesToDraft.map((c) => (
                    <li key={c.path} className="break-words type-xs">
                      <span className="font-mono">{c.path}</span>
                      <span className="block text-[var(--danger)]">
                        Version : {show(c.before)}
                      </span>
                      <span className="block text-[var(--success)]">
                        Brouillon : {show(c.after)}
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          ))}
        </ol>
      )}
    </Dialog>
  );
}

const EVENT_LABELS: Record<string, string> = {
  workspace_updated: "Espace modifié",
  page_created: "Page ajoutée",
  page_archived: "Page archivée",
  draft_saved: "Brouillon enregistré",
  submitted: "Envoyé en relecture",
  approved: "Approuvé",
  returned: "Renvoyé pour correction",
  published: "Publié",
  restored: "Ancienne version remise en ligne",
  withdrawn: "Retiré du site",
  schedule_cancelled: "Programmation annulée",
  media_added: "Visuel ajouté",
  media_updated: "Visuel modifié",
  preview_created: "Lien d’aperçu créé",
};

export function ActivityPanel() {
  const { verticalId } = useProductWorkspace();
  const query = useQuery({
    queryKey: [...overviewKey(verticalId), "history", "activity"],
    queryFn: () => api.activity(verticalId),
  });
  if (query.isLoading) return <EdgeLoadingState label="Chargement du journal…" />;
  if (query.isError) {
    return <EdgeErrorState error={query.error} onRetry={() => void query.refetch()} />;
  }
  if (!query.data?.length) return <EdgeEmptyState title="Aucune activité" />;
  return (
    <ol className="divide-y divide-[var(--border)]">
      {query.data.map((e) => {
        const d = e.details as {
          key?: string;
          code?: string;
          note?: string;
          version?: number;
          selfApproved?: boolean;
        };
        return (
          <li key={e.id} className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-3 type-sm">
            <span>
              {EVENT_LABELS[e.eventType.replace("product_workspace.", "")] ?? e.eventType}
              {d.key || d.code ? ` : ${d.key ?? d.code}` : ""}
              {d.version ? `, version ${d.version}` : ""}
              {d.selfApproved ? " (approuvé par son auteur)" : ""}
              {d.note ? (
                <span className="block text-[var(--text-secondary)]">{d.note}</span>
              ) : null}
            </span>
            <span className="type-xs text-[var(--text-muted)]">
              {formatDate(e.createdAt)}
              <span className="block font-mono">{e.actorId ?? "système"}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
