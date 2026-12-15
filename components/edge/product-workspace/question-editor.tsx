"use client";

/** One question of a request form: text, type, possible answers and when it is asked. */
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select } from "@/components/ui/form";
import {
  FORM_FIELD_TYPES,
  IDENTITY_FIELDS,
  type FormContent,
  type FormField,
  type WorkspaceLocale,
} from "@/lib/api/product-workspace";
import { LocalizedField } from "./fields";
import { anyText, nextName } from "./forms-panel";
import { FIELD_TYPE_LABELS } from "./labels";

type Props = {
  field: FormField;
  before: FormField[];
  locale: WorkspaceLocale;
  onChange: (f: FormField) => void;
};

export function QuestionEditor({
  field: f,
  before,
  steps,
  locale,
  onChange,
}: Props & { steps: FormContent["steps"] }) {
  const locked = IDENTITY_FIELDS.includes(f.key);
  const choice = f.type === "select" || f.type === "multiselect";
  const options = f.options ?? [];
  const number = (v: string) => (v === "" ? undefined : Math.trunc(Number(v)));
  return (
    <div className="mt-3 grid gap-4 rounded-[var(--radius-sm)] bg-[var(--surface-muted)] p-4 md:grid-cols-2">
      <LocalizedField
        label="Question"
        value={f.labels}
        locale={locale}
        max={160}
        required
        onChange={(labels) => onChange({ ...f, labels })}
      />
      <LocalizedField
        label="Aide (facultative)"
        value={f.help}
        locale={locale}
        max={240}
        onChange={(help) => onChange({ ...f, help })}
      />
      <Field label="Type de réponse">
        <Select
          value={f.type}
          disabled={locked}
          onChange={(e) => {
            const type = e.target.value as FormField["type"];
            const { key, labels, help, required, step, condition } = f;
            const answers = type === "select" || type === "multiselect" ? { options } : {};
            onChange({ key, labels, help, required, step, condition, type, ...answers });
          }}
        >
          {FORM_FIELD_TYPES.map((t) => (
            <option key={t} value={t}>
              {FIELD_TYPE_LABELS[t]}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Étape">
        <Select value={f.step} onChange={(e) => onChange({ ...f, step: e.target.value })}>
          {steps.map((s, i) => (
            <option key={s.key} value={s.key}>
              {anyText(s.labels, `Étape ${i + 1}`)}
            </option>
          ))}
        </Select>
      </Field>
      <Checkbox
        checked={f.required}
        disabled={locked}
        onChange={(e) => onChange({ ...f, required: e.target.checked })}
      >
        Réponse obligatoire
      </Checkbox>
      {f.type === "integer" ? (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Minimum">
            <Input
              type="number"
              min={0}
              value={f.min ?? ""}
              onChange={(e) => onChange({ ...f, min: number(e.target.value) })}
            />
          </Field>
          <Field label="Maximum">
            <Input
              type="number"
              min={0}
              value={f.max ?? ""}
              onChange={(e) => onChange({ ...f, max: number(e.target.value) })}
            />
          </Field>
        </div>
      ) : null}
      {choice ? (
        <fieldset className="space-y-3 md:col-span-2">
          <legend className="type-sm font-medium">Réponses possibles</legend>
          {options.map((o, i) => (
            <div key={o.value} className="flex items-end gap-2">
              <div className="min-w-0 flex-1">
                <LocalizedField
                  label={`Réponse ${i + 1}`}
                  value={o.labels}
                  locale={locale}
                  max={120}
                  onChange={(labels) =>
                    onChange({
                      ...f,
                      options: options.map((x) => (x === o ? { ...x, labels } : x)),
                    })
                  }
                />
              </div>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                aria-label={`Supprimer la réponse ${i + 1}`}
                onClick={() => onChange({ ...f, options: options.filter((x) => x !== o) })}
              >
                <Trash2 className="size-4" aria-hidden />
              </Button>
            </div>
          ))}
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              const value = nextName("reponse", options.map((o) => o.value), "-");
              onChange({ ...f, options: [...options, { value, labels: {} }] });
            }}
          >
            <Plus className="size-4" aria-hidden /> Ajouter une réponse
          </Button>
        </fieldset>
      ) : null}
      {locked ? (
        <p className="type-sm text-[var(--text-secondary)] md:col-span-2">
          Cette réponse est indispensable pour ouvrir une demande.
        </p>
      ) : (
        <ConditionEditor field={f} before={before} locale={locale} onChange={onChange} />
      )}
    </div>
  );
}

/** One condition on an earlier question; composed ones made elsewhere are kept as they are. */
function ConditionEditor({ field: f, before, locale, onChange }: Props) {
  const c = f.condition;
  if (c && c.op !== "EQ" && c.op !== "EXISTS") {
    return (
      <div className="flex flex-wrap items-center gap-3 type-sm md:col-span-2">
        Cette question a une condition composée.
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onChange({ ...f, condition: undefined })}
        >
          Toujours afficher
        </Button>
      </div>
    );
  }
  const source = before.find((b) => b.key === c?.field);
  const answers: [string, string][] =
    source?.type === "boolean"
      ? [["true", "Oui"]]
      : source?.type === "select"
        ? (source.options ?? []).map((o) => [
            o.value,
            o.labels[locale] || anyText(o.labels, o.value),
          ])
        : [];
  return (
    <div className="grid gap-4 md:col-span-2 md:grid-cols-2">
      <Field label="Afficher cette question">
        <Select
          value={c?.field ?? ""}
          onChange={(e) =>
            onChange({
              ...f,
              condition: e.target.value ? { op: "EXISTS", field: e.target.value } : undefined,
            })
          }
        >
          <option value="">Toujours</option>
          {before.map((b) => (
            <option key={b.key} value={b.key}>
              {`Selon : ${anyText(b.labels, b.key)}`}
            </option>
          ))}
        </Select>
      </Field>
      {c && source ? (
        <Field label="Quand la réponse est">
          <Select
            value={c.op === "EQ" ? String(c.value) : ""}
            onChange={(e) => {
              const value = source.type === "boolean" ? true : e.target.value;
              onChange({
                ...f,
                condition: e.target.value
                  ? { op: "EQ", field: c.field, value }
                  : { op: "EXISTS", field: c.field },
              });
            }}
          >
            <option value="">Donnée, quelle qu’elle soit</option>
            {answers.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}
    </div>
  );
}
