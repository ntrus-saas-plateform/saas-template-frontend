"use client";

/** Request forms of the product: steps, questions, answers and conditions, without any code. */
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/form";
import { StatusBadge } from "@/components/ui/status-badge";
import { EdgeEmptyState, EdgeErrorState, EdgeLoadingState } from "@/components/edge/states";
import {
  IDENTITY_FIELDS,
  productWorkspaceApi as api,
  siteUrl,
  type FormContent,
  type FormField,
  type Localized,
  type ProductForm,
  type WorkspaceDocument,
  type WorkspaceLocale,
} from "@/lib/api/product-workspace";
import { overviewKey, useDraft, useProductWorkspace, useWorkspaceAction } from "./context";
import { LocaleSwitch, LocalizedField } from "./fields";
import { FIELD_TYPE_LABELS } from "./labels";
import { QuestionEditor } from "./question-editor";

/** Same unsaved-work protection as the other documents: a form is revised by its version. */
const asDocument = (f: ProductForm) =>
  ({ id: f.id, content: f.content, revision: f.versionNumber }) as WorkspaceDocument<FormContent>;

/** Stable technical name, kept when the text changes; unique among `taken`. */
export function nextName(base: string, taken: string[], separator = ""): string {
  let n = 1;
  while (taken.includes(`${base}${separator}${n}`)) n += 1;
  return `${base}${separator}${n}`;
}
const slug = (label: string) =>
  label
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^[-0-9]+|-+$/g, "")
    .slice(0, 34) || "demande";
const move = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};
export const anyText = (l: Localized | undefined, fallback: string) =>
  l?.fr || l?.en || l?.sw || fallback;

export function FormsPanel() {
  const { verticalId, overview, can } = useProductWorkspace();
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const key = [...overviewKey(verticalId), "forms"];
  const query = useQuery({ queryKey: key, queryFn: () => api.forms(verticalId) });
  if (query.isPending) return <EdgeLoadingState label="Chargement des formulaires…" />;
  if (query.isError) {
    return <EdgeErrorState error={query.error} onRetry={() => void query.refetch()} />;
  }
  const form = query.data.find((f) => f.id === selected) ?? query.data[0];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-prose type-sm text-[var(--text-secondary)]">
          Ce que le client remplit sur la page de demande de {overview.workspace.verticalName}.
          Chaque enregistrement crée une version ; seule la version publiée est visible.
        </p>
        {can("forms") ? (
          <Button size="sm" onClick={() => setCreating(true)}>
            Nouveau formulaire
          </Button>
        ) : null}
      </div>
      {query.data.length > 1 ? (
        <Field label="Formulaire">
          <Select value={form!.id} onChange={(e) => setSelected(e.target.value)}>
            {query.data.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}
      {form ? (
        <FormEditor key={form.id} form={form} queryKey={key} />
      ) : (
        <EdgeEmptyState
          title="Aucun formulaire"
          description="Sans formulaire publié, le site propose le devis ou la prise de contact."
        />
      )}
      {creating ? (
        <CreateFormDialog
          onClose={() => setCreating(false)}
          onCreated={(id) => {
            setSelected(id);
            void query.refetch();
          }}
        />
      ) : null}
    </div>
  );
}

function CreateFormDialog({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const { verticalId } = useProductWorkspace();
  const action = useWorkspaceAction();
  const [label, setLabel] = useState("Demande de souscription");
  return (
    <Dialog
      open
      onOpenChange={onClose}
      title="Nouveau formulaire"
      footer={
        <Button
          size="sm"
          disabled={label.trim().length < 2}
          loading={action.isPending}
          onClick={() =>
            action.mutate(
              {
                run: () =>
                  api.createForm(verticalId, { key: slug(label), name: label.trim() }),
                done: "Formulaire créé",
              },
              {
                onSuccess: (result) => {
                  onCreated((result as { id: string }).id);
                  onClose();
                },
              },
            )
          }
        >
          Créer
        </Button>
      }
    >
      <Field label="Nom interne" hint="Le formulaire commence avec les questions indispensables.">
        <Input value={label} maxLength={120} onChange={(e) => setLabel(e.target.value)} />
      </Field>
    </Dialog>
  );
}

function FormEditor({ form, queryKey }: { form: ProductForm; queryKey: string[] }) {
  const { verticalId, overview, can } = useProductWorkspace();
  const client = useQueryClient();
  const action = useWorkspaceAction();
  const draft = useDraft(asDocument(form));
  const [locale, setLocale] = useState<WorkspaceLocale>("fr");
  const [open, setOpen] = useState<string | null>(null);
  const content = draft.value;
  const { fields, steps } = content;
  const set = (patch: Partial<FormContent>) => draft.set({ ...content, ...patch });
  const online = form.publication?.status === "ACTIVE";
  const current = online && form.publication!.versionNumber === form.versionNumber;
  const run = (call: () => Promise<ProductForm[]>, done: string, saved = false) =>
    action.mutate({
      run: async () => {
        const forms = await call();
        if (saved) draft.reset(asDocument(forms.find((f) => f.id === form.id)!));
        client.setQueryData(queryKey, forms);
      },
      done,
    });

  const setField = (key: string, next: FormField) =>
    set({ fields: fields.map((f) => (f.key === key ? next : f)) });
  const addField = (step: string) => {
    const key = nextName("question", fields.map((f) => f.key));
    const field: FormField = {
      key,
      type: "short_text",
      labels: {},
      help: {},
      required: false,
      step,
    };
    // Kept next to its step: a condition can only look at the questions before it.
    const rank = (k: string) => steps.findIndex((s) => s.key === k);
    const after = fields.findLastIndex((f) => rank(f.step) <= rank(step));
    set({ fields: [...fields.slice(0, after + 1), field, ...fields.slice(after + 1)] });
    setOpen(key);
  };
  const addStep = () =>
    set({
      steps: [...steps, { key: nextName("etape", steps.map((s) => s.key), "-"), labels: {} }],
    });

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="type-base font-semibold">{form.name}</h2>
            <StatusBadge
              tone={online ? "success" : "neutral"}
              label={online ? `En ligne, version ${form.publication!.versionNumber}` : "Hors ligne"}
            />
            {current ? null : (
              <StatusBadge tone="warning" label={`Brouillon, version ${form.versionNumber}`} />
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <LocaleSwitch value={locale} onChange={setLocale} />
            {can("forms") && draft.dirty ? (
              <>
                <Button size="sm" variant="ghost" onClick={() => draft.reset()}>
                  Annuler
                </Button>
                <Button
                  size="sm"
                  loading={action.isPending}
                  disabled={draft.outdated}
                  onClick={() =>
                    run(
                      () => api.saveForm(verticalId, form.id, draft.revision, content),
                      "Formulaire enregistré",
                      true,
                    )
                  }
                >
                  Enregistrer
                </Button>
              </>
            ) : null}
            {can("publish") && online ? (
              <Button
                size="sm"
                variant="outline"
                disabled={action.isPending}
                onClick={() =>
                  run(() => api.withdrawForm(verticalId, form.id), "Formulaire retiré du site")
                }
              >
                Retirer du site
              </Button>
            ) : null}
            {can("publish") && !current ? (
              <Button
                size="sm"
                variant="outline"
                disabled={draft.dirty || action.isPending || form.issues.length > 0}
                title={
                  draft.dirty
                    ? "Enregistrez d’abord vos modifications"
                    : form.issues.length
                      ? "Corrigez d’abord les points signalés"
                      : undefined
                }
                onClick={() =>
                  run(
                    () => api.publishForm(verticalId, form.id, form.versionNumber),
                    "Formulaire en ligne",
                  )
                }
              >
                Publier
              </Button>
            ) : null}
          </div>
        </div>
        {draft.outdated ? (
          <p role="alert" className="mt-3 type-sm text-[var(--danger)]">
            Une autre personne a enregistré ce formulaire. Annulez pour charger sa version.
          </p>
        ) : null}
        {form.issues.length ? (
          <ul className="mt-3 list-disc space-y-1 pl-5 type-sm text-[var(--text-secondary)]">
            {form.issues.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        ) : null}
        {online ? (
          <p className="mt-3 type-sm">
            <a
              className="text-[var(--primary)] underline"
              href={siteUrl(`/${locale}/products/${overview.workspace.publicSlug}/start`)}
              target="_blank"
              rel="noreferrer"
            >
              Voir la page de demande
            </a>{" "}
            <span className="text-[var(--text-secondary)]">
              (visible si le produit est en ligne)
            </span>
          </p>
        ) : null}
      </Card>

      <fieldset disabled={!can("forms")} className="space-y-4">
        {steps.map((step, s) => {
          const own = fields.filter((f) => f.step === step.key);
          return (
            <Card key={step.key}>
              <div className="flex flex-wrap items-end gap-3">
                <div className="min-w-0 flex-1">
                  <LocalizedField
                    label={`Étape ${s + 1}`}
                    value={step.labels}
                    locale={locale}
                    max={80}
                    onChange={(labels) =>
                      set({ steps: steps.map((x) => (x === step ? { ...x, labels } : x)) })
                    }
                  />
                </div>
                {own.length === 0 && steps.length > 1 ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => set({ steps: steps.filter((x) => x !== step) })}
                  >
                    Supprimer l’étape
                  </Button>
                ) : null}
              </div>
              <ol className="mt-4 divide-y divide-[var(--border)] border-y border-[var(--border)]">
                {own.map((field, position) => {
                  const index = fields.indexOf(field);
                  const label = anyText(field.labels, "Nouvelle question");
                  return (
                    <li key={field.key} className="py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          aria-expanded={open === field.key}
                          className="min-h-9 min-w-0 flex-1 text-left type-sm font-medium"
                          onClick={() => setOpen(open === field.key ? null : field.key)}
                        >
                          {label}
                          <span className="ml-2 font-normal text-[var(--text-secondary)]">
                            {FIELD_TYPE_LABELS[field.type]}
                            {field.required ? ", obligatoire" : ""}
                            {field.condition ? ", sous condition" : ""}
                          </span>
                        </button>
                        {([-1, 1] as const).map((d) => {
                          const neighbour = own[position + d];
                          return (
                            <Button
                              key={d}
                              type="button"
                              size="sm"
                              variant="ghost"
                              aria-label={`${d < 0 ? "Monter" : "Descendre"} : ${label}`}
                              disabled={!neighbour}
                              onClick={() =>
                                set({ fields: move(fields, index, fields.indexOf(neighbour!)) })
                              }
                            >
                              {d < 0 ? (
                                <ArrowUp className="size-4" aria-hidden />
                              ) : (
                                <ArrowDown className="size-4" aria-hidden />
                              )}
                            </Button>
                          );
                        })}
                        {IDENTITY_FIELDS.includes(field.key) ? null : (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            aria-label={`Supprimer : ${label}`}
                            onClick={() => set({ fields: fields.filter((f) => f !== field) })}
                          >
                            <Trash2 className="size-4" aria-hidden />
                          </Button>
                        )}
                      </div>
                      {open === field.key ? (
                        <QuestionEditor
                          field={field}
                          before={fields.slice(0, index)}
                          steps={steps}
                          locale={locale}
                          onChange={(next) => setField(field.key, next)}
                        />
                      ) : null}
                    </li>
                  );
                })}
              </ol>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="mt-3"
                onClick={() => addField(step.key)}
              >
                <Plus className="size-4" aria-hidden /> Ajouter une question
              </Button>
            </Card>
          );
        })}
        {steps.length < 8 ? (
          <Button type="button" size="sm" variant="outline" onClick={addStep}>
            <Plus className="size-4" aria-hidden /> Ajouter une étape
          </Button>
        ) : null}
        <Card>
          <CardHeader title="Textes de la page" />
          <div className="space-y-4">
            <LocalizedField
              label="Introduction"
              value={content.intro}
              locale={locale}
              max={400}
              multiline
              onChange={(intro) => set({ intro })}
            />
            <LocalizedField
              label="Accord demandé au client"
              value={content.consent}
              locale={locale}
              max={600}
              multiline
              required
              onChange={(consent) => set({ consent })}
            />
          </div>
        </Card>
      </fieldset>
    </div>
  );
}
