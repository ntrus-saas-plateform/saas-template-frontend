"use client";

/** The publication chain of one document: review, approval, publication, withdrawal. */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/form";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  productWorkspaceApi as api,
  type Json,
  type WorkspaceDocument,
} from "@/lib/api/product-workspace";
import { useProductWorkspace, useWorkspaceAction } from "./context";
import { documentLabel, formatDate } from "./labels";

const EDIT_RIGHT = { IDENTITY: "brand", SETTINGS: "settings", PAGE: "content" };

export function DocumentStatus({ doc }: { doc: WorkspaceDocument }) {
  const online = doc.live?.sourceRevision === doc.revision;
  return (
    <span className="flex flex-wrap gap-1">
      {doc.live ? (
        <StatusBadge tone="success" label={`En ligne, version ${doc.live.versionNumber}`} />
      ) : (
        <StatusBadge tone="neutral" label="Non publié" />
      )}
      {doc.scheduled ? (
        <StatusBadge
          tone="info"
          label={`Programmé le ${formatDate(doc.scheduled.effectiveFrom)}`}
        />
      ) : null}
      {online ? null : doc.status === "IN_REVIEW" ? (
        <StatusBadge tone="info" label="En relecture" />
      ) : doc.status === "APPROVED" ? (
        <StatusBadge tone="info" label="Approuvé" />
      ) : (
        <StatusBadge tone="warning" label={doc.live ? "Brouillon modifié" : "Brouillon"} />
      )}
    </span>
  );
}

export function IssueList({ doc }: { doc: WorkspaceDocument }) {
  if (!doc.issues.length) return null;
  const errors = doc.issues.filter((i) => i.level === "ERROR");
  return (
    <details className="rounded-[var(--radius-sm)] border border-[var(--border)] p-3">
      <summary className="cursor-pointer type-sm font-medium">
        {errors.length
          ? `${errors.length} point(s) à régler avant publication`
          : `${doc.issues.length} remarque(s), sans blocage`}
      </summary>
      <ul className="mt-3 space-y-2">
        {doc.issues.map((i, n) => (
          <li key={n} className="type-sm">
            <span
              className={
                i.level === "ERROR" ? "text-[var(--danger)]" : "text-[var(--text-secondary)]"
              }
            >
              {i.path} : {i.message}
            </span>
            {i.byReviewer ? (
              <span className="text-[var(--text-muted)]"> (à vérifier par l’approbateur)</span>
            ) : null}
          </li>
        ))}
      </ul>
    </details>
  );
}

type Asked = "RETURN" | "SCHEDULE" | "WITHDRAW" | null;

export function DocumentActions({
  doc,
  dirty = false,
}: {
  doc: WorkspaceDocument;
  /** Unsaved changes: the server would act on the saved version, not on what is shown. */
  dirty?: boolean;
}) {
  const { verticalId, can } = useProductWorkspace();
  const action = useWorkspaceAction();
  const [asked, setAsked] = useState<Asked>(null);
  const [text, setText] = useState("");
  const name = documentLabel(doc);
  const online = doc.live?.sourceRevision === doc.revision;

  const act = (
    verb: "submit" | "review" | "publish" | "withdraw",
    body: Json,
    done: string,
  ) =>
    action.mutate(
      {
        run: () => api.act(verticalId, doc, verb, { revision: doc.revision, ...body }),
        done,
      },
      { onSuccess: () => setAsked(null) },
    );
  const ask = (what: Asked) => {
    setText("");
    setAsked(what);
  };
  const button = { size: "sm" as const, type: "button" as const };
  const busy = action.isPending || dirty;
  const blocked = doc.issues.some((i) => i.level === "ERROR" && !i.byReviewer);
  const blockedForReviewer = doc.issues.some((i) => i.level === "ERROR");
  const mayEdit = can(EDIT_RIGHT[doc.kind]) || (doc.kind === "PAGE" && can("seo"));

  return (
    <div className="flex flex-wrap items-center gap-2">
      {doc.status === "DRAFT" && !online && mayEdit ? (
        <Button
          {...button}
          disabled={busy || blocked}
          title={blocked ? "Réglez d’abord les points signalés" : undefined}
          onClick={() => act("submit", {}, `${name} : envoyé en relecture`)}
        >
          Envoyer en relecture
        </Button>
      ) : null}
      {doc.status === "IN_REVIEW" && can("approve") ? (
        <>
          <Button
            {...button}
            disabled={busy || blockedForReviewer}
            title={blockedForReviewer ? "Réglez d’abord les points signalés" : undefined}
            onClick={() => act("review", { decision: "APPROVE" }, `${name} : approuvé`)}
          >
            Approuver
          </Button>
          <Button {...button} variant="outline" disabled={busy} onClick={() => ask("RETURN")}>
            Renvoyer
          </Button>
        </>
      ) : null}
      {doc.status === "APPROVED" && !online && can("publish") ? (
        <>
          <Button
            {...button}
            disabled={busy}
            onClick={() => act("publish", {}, `${name} : publié`)}
          >
            Publier maintenant
          </Button>
          <Button {...button} variant="outline" disabled={busy} onClick={() => ask("SCHEDULE")}>
            Programmer
          </Button>
        </>
      ) : null}
      {doc.scheduled && can("publish") ? (
        <Button
          {...button}
          variant="outline"
          disabled={action.isPending}
          onClick={() =>
            act("withdraw", { scheduledOnly: true }, `${name} : programmation annulée`)
          }
        >
          Annuler la programmation
        </Button>
      ) : null}
      {doc.live && can("publish") ? (
        <Button
          {...button}
          variant="ghost"
          disabled={action.isPending}
          onClick={() => ask("WITHDRAW")}
        >
          Retirer du site
        </Button>
      ) : null}

      <Dialog
        open={asked !== null}
        onOpenChange={(open) => (open ? null : setAsked(null))}
        title={
          asked === "RETURN"
            ? `Renvoyer « ${name} »`
            : asked === "SCHEDULE"
              ? `Programmer « ${name} »`
              : `Retirer « ${name} » du site`
        }
        footer={
          <>
            <Button {...button} variant="outline" onClick={() => setAsked(null)}>
              Annuler
            </Button>
            {asked === "RETURN" ? (
              <Button
                {...button}
                disabled={text.trim().length < 3}
                loading={action.isPending}
                onClick={() =>
                  act("review", { decision: "RETURN", note: text }, `${name} : renvoyé`)
                }
              >
                Renvoyer
              </Button>
            ) : asked === "SCHEDULE" ? (
              <Button
                {...button}
                disabled={!text || new Date(text) <= new Date()}
                loading={action.isPending}
                onClick={() =>
                  act(
                    "publish",
                    { effectiveFrom: new Date(text).toISOString() },
                    `${name} : publication programmée`,
                  )
                }
              >
                Programmer
              </Button>
            ) : (
              <Button
                {...button}
                variant="danger"
                loading={action.isPending}
                onClick={() => act("withdraw", {}, `${name} : retiré du site`)}
              >
                Retirer du site
              </Button>
            )}
          </>
        }
      >
        {asked === "RETURN" ? (
          <Field label="Ce qui doit être corrigé" required>
            <Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} />
          </Field>
        ) : asked === "SCHEDULE" ? (
          <Field
            label="Date et heure de mise en ligne"
            hint="Heure de votre appareil, dans l’année à venir."
            required
          >
            <Input
              type="datetime-local"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </Field>
        ) : (
          <p className="type-sm text-[var(--text-secondary)]">
            {doc.kind === "PAGE" && doc.key !== "home"
              ? "Cette page ne sera plus visible. Le brouillon et l’historique sont conservés."
              : "Tout le produit disparaîtra du site : ce contenu lui est indispensable. Le brouillon et l’historique sont conservés."}
          </p>
        )}
      </Dialog>
    </div>
  );
}

/** Save bar shared by the editors. */
export function EditorBar({
  doc,
  dirty,
  outdated,
  onReset,
  onSave,
  saving,
  readOnly,
}: {
  doc: WorkspaceDocument;
  dirty: boolean;
  outdated: boolean;
  onReset: () => void;
  onSave: () => void;
  saving: boolean;
  readOnly: boolean;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <DocumentStatus doc={doc} />
        <div className="flex flex-wrap items-center gap-2">
          {dirty ? (
            <>
              <span className="type-sm text-[var(--text-secondary)]">
                Modifications non enregistrées
              </span>
              <Button size="sm" variant="ghost" type="button" onClick={onReset}>
                Abandonner
              </Button>
              <Button
                size="sm"
                type="button"
                loading={saving}
                loadingLabel="Enregistrement…"
                disabled={outdated || readOnly}
                onClick={onSave}
              >
                Enregistrer
              </Button>
            </>
          ) : null}
          <DocumentActions doc={doc} dirty={dirty} />
        </div>
      </div>
      {readOnly ? (
        <p className="type-sm text-[var(--text-secondary)]">
          Lecture seule : vous n’avez pas le droit de modifier ce contenu.
        </p>
      ) : null}
      {outdated ? (
        <p role="alert" className="type-sm text-[var(--danger)]">
          Une autre personne a modifié ce contenu. Copiez ce que vous voulez garder,
          puis abandonnez vos modifications pour repartir de sa version.
        </p>
      ) : null}
      {doc.status === "DRAFT" && doc.reviewNote ? (
        <p className="type-sm text-[var(--warning)]">
          Renvoyé par l’approbateur : {doc.reviewNote}
        </p>
      ) : null}
      <IssueList doc={doc} />
    </div>
  );
}
