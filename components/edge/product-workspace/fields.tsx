"use client";

/** Editing fields, generated from the section library served by the backend. */
import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { cn } from "@/lib/utils";
import {
  consoleMediaUrl,
  WORKSPACE_LOCALES,
  type Json,
  type Localized,
  type SectionField,
  type SettingsContent,
  type WorkspaceLocale,
} from "@/lib/api/product-workspace";
import { useProductWorkspace } from "./context";
import { documentLabel, LOCALE_LABELS } from "./labels";

export function LocaleSwitch({
  value,
  onChange,
}: {
  value: WorkspaceLocale;
  onChange: (l: WorkspaceLocale) => void;
}) {
  const { overview } = useProductWorkspace();
  const settings = overview.documents.find((d) => d.kind === "SETTINGS")
    ?.content as SettingsContent | undefined;
  const offered = WORKSPACE_LOCALES.filter(
    (l) => settings?.locales?.includes(l) ?? true,
  );
  return (
    <div
      role="group"
      aria-label="Langue de saisie"
      className="inline-flex rounded-[var(--radius-sm)] border border-[var(--border)] p-0.5"
    >
      {offered.map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={l === value}
          onClick={() => onChange(l)}
          className={cn(
            "min-h-8 rounded-[var(--radius-sm)] px-3 type-sm",
            l === value
              ? "bg-[var(--primary-soft)] font-semibold text-[var(--primary)]"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
          )}
        >
          {LOCALE_LABELS[l]}
        </button>
      ))}
    </div>
  );
}

export function LocalizedField({
  label,
  value,
  onChange,
  locale,
  multiline,
  max,
  required,
  hint,
}: {
  label: string;
  value: Localized | undefined;
  onChange: (v: Localized) => void;
  locale: WorkspaceLocale;
  multiline?: boolean;
  max?: number;
  required?: boolean;
  hint?: string;
}) {
  const text = value?.[locale] ?? "";
  // The text of another language helps the translator without being saved in this one.
  const reference = text
    ? ""
    : (WORKSPACE_LOCALES.map((l) => value?.[l]).find(Boolean) ?? "");
  const props = {
    value: text,
    lang: locale,
    maxLength: max,
    placeholder: reference || undefined,
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => onChange({ ...value, [locale]: e.target.value }),
  };
  return (
    <Field
      label={label}
      required={required}
      hint={hint ?? (max ? `${text.length} / ${max} caractères` : undefined)}
    >
      {multiline ? (
        <Textarea rows={(max ?? 0) > 600 ? 10 : 3} {...props} />
      ) : (
        <Input {...props} />
      )}
    </Field>
  );
}

export function MediaField({
  label,
  value,
  onChange,
  required,
}: {
  label: string;
  value: string | null | undefined;
  onChange: (id: string | null) => void;
  required?: boolean;
}) {
  const { overview } = useProductWorkspace();
  const [open, setOpen] = useState(false);
  const current = overview.media.find((m) => m.id === value);
  return (
    <div>
      <p className="mb-1 type-sm font-medium text-[var(--text-secondary)]">
        {label}
        {required ? <span className="ml-1 text-[var(--danger)]">*</span> : null}
      </p>
      <div className="flex items-center gap-3">
        <MediaThumb id={value} className="h-16 w-24" />
        <div className="flex min-w-0 flex-col items-start gap-1">
          <span className="max-w-full truncate type-sm">
            {current?.code ?? "Aucun visuel"}
          </span>
          <span className="flex gap-2">
            <Button variant="outline" size="sm" type="button" onClick={() => setOpen(true)}>
              {value ? "Remplacer" : "Choisir"}
            </Button>
            {value ? (
              <Button variant="ghost" size="sm" type="button" onClick={() => onChange(null)}>
                Retirer
              </Button>
            ) : null}
          </span>
        </div>
      </div>
      <Dialog open={open} onOpenChange={setOpen} title={`Choisir : ${label}`} size="lg">
        {overview.media.length ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {overview.media.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  aria-pressed={m.id === value}
                  onClick={() => {
                    onChange(m.id);
                    setOpen(false);
                  }}
                  className={cn(
                    "w-full rounded-[var(--radius-sm)] border p-2 text-left hover:border-[var(--primary)]",
                    m.id === value ? "border-[var(--primary)]" : "border-[var(--border)]",
                  )}
                >
                  <MediaThumb id={m.id} className="h-24 w-full" />
                  <span className="mt-2 block truncate type-xs">{m.code}</span>
                  {m.verified ? null : (
                    <span className="block type-xs text-[var(--warning)]">
                      Droits à vérifier
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="type-sm text-[var(--text-secondary)]">
            La collection est vide. Ajoutez un visuel dans la section Médias.
          </p>
        )}
      </Dialog>
    </div>
  );
}

export function MediaThumb({
  id,
  className,
}: {
  id: string | null | undefined;
  className?: string;
}) {
  const { overview } = useProductWorkspace();
  const media = overview.media.find((m) => m.id === id);
  const image = media && (media.mimeType?.startsWith("image/") ?? true);
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-sm)] bg-[var(--surface-muted)] type-xs text-[var(--text-muted)]",
        className,
      )}
    >
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element -- files of several hosts, small previews
        <img
          src={consoleMediaUrl(media.url)}
          alt={media.alt.fr ?? media.code}
          loading="lazy"
          className="size-full object-cover"
        />
      ) : (
        (media?.mimeType ?? "Vide")
      )}
    </span>
  );
}

type LinkValue = { label?: Localized; target?: string } | null;
const ACTIONS = [
  ["action:start", "Souscrire ou demander une offre"],
  ["action:demo", "Demander une démonstration"],
  ["action:contact", "Contacter l’équipe"],
  ["action:pricing", "Demander un tarif"],
] as const;

export function LinkField({
  label,
  value,
  onChange,
  locale,
  required,
}: {
  label: string;
  value: LinkValue | undefined;
  onChange: (v: LinkValue) => void;
  locale: WorkspaceLocale;
  required?: boolean;
}) {
  const { overview } = useProductWorkspace();
  const pages = overview.documents.filter((d) => d.kind === "PAGE");
  const target = value?.target ?? "";
  const known =
    target.startsWith("action:") || pages.some((p) => `page:${p.key}` === target);
  const [custom, setCustom] = useState(Boolean(target) && !known);
  return (
    <fieldset className="grid gap-3 rounded-[var(--radius-sm)] border border-[var(--border)] p-3 sm:grid-cols-2">
      <legend className="px-1 type-sm font-medium text-[var(--text-secondary)]">
        {label}
        {required ? <span className="ml-1 text-[var(--danger)]">*</span> : null}
      </legend>
      <LocalizedField
        label="Texte du bouton"
        value={value?.label}
        locale={locale}
        max={60}
        onChange={(l) => onChange({ target, label: l })}
      />
      <Field label="Destination">
        <Select
          value={custom ? "custom" : target}
          onChange={(e) => {
            const next = e.target.value;
            setCustom(next === "custom");
            if (!next) onChange(null);
            else onChange({ label: value?.label, target: next === "custom" ? "" : next });
          }}
        >
          <option value="">Aucune</option>
          {ACTIONS.map(([id, text]) => (
            <option key={id} value={id}>
              {text}
            </option>
          ))}
          {pages.map((p) => (
            <option key={p.key} value={`page:${p.key}`}>
              {`Page : ${documentLabel(p)}`}
            </option>
          ))}
          <option value="custom">Autre adresse</option>
        </Select>
      </Field>
      {custom ? (
        <div className="sm:col-span-2">
          <Field label="Adresse" hint="Page du site (/enterprise) ou adresse https://">
            <Input
              value={target}
              onChange={(e) => onChange({ label: value?.label, target: e.target.value })}
            />
          </Field>
        </div>
      ) : null}
    </fieldset>
  );
}

const move = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

/** Order and removal, shared by the items of a list and the sections of a page. */
export function OrderButtons<T>({
  list,
  index,
  name,
  onChange,
  children,
}: {
  list: T[];
  index: number;
  name: string;
  onChange: (l: T[]) => void;
  children?: ReactNode;
}) {
  return (
    <span className="flex shrink-0">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled={index === 0}
        aria-label={`Monter ${name}`}
        onClick={() => onChange(move(list, index, index - 1))}
      >
        <ArrowUp aria-hidden />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled={index === list.length - 1}
        aria-label={`Descendre ${name}`}
        onClick={() => onChange(move(list, index, index + 1))}
      >
        <ArrowDown aria-hidden />
      </Button>
      {children}
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={`Supprimer ${name}`}
        onClick={() => onChange(list.filter((_, i) => i !== index))}
      >
        <Trash2 aria-hidden />
      </Button>
    </span>
  );
}

function ListField({
  def,
  value,
  onChange,
  locale,
}: {
  def: SectionField;
  value: Json[];
  onChange: (v: Json[]) => void;
  locale: WorkspaceLocale;
}) {
  const max = def.maxItems ?? 20;
  return (
    <fieldset className="space-y-3">
      <legend className="type-sm font-semibold text-[var(--text-primary)]">
        {def.label}
      </legend>
      <p className="type-xs text-[var(--text-muted)]">
        {def.minItems ? `De ${def.minItems} à ${max} éléments` : `Jusqu’à ${max} éléments`}
      </p>
      {value.map((item, i) => (
        <div
          key={i}
          className="space-y-3 rounded-[var(--radius-sm)] border border-[var(--border)] p-3"
        >
          <div className="flex items-center justify-between">
            <span className="type-sm font-medium">{i + 1}</span>
            <OrderButtons
              list={value}
              index={i}
              name={`l’élément ${i + 1}`}
              onChange={onChange}
            />
          </div>
          <FieldsForm
            defs={def.item ?? []}
            value={item}
            locale={locale}
            onChange={(next) => onChange(value.map((x, j) => (j === i ? next : x)))}
          />
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={value.length >= max}
        onClick={() => onChange([...value, {}])}
      >
        <Plus aria-hidden />
        Ajouter
      </Button>
    </fieldset>
  );
}

export function FieldsForm({
  defs,
  value,
  onChange,
  locale,
}: {
  defs: SectionField[];
  value: Json;
  onChange: (v: Json) => void;
  locale: WorkspaceLocale;
}) {
  return (
    <div className="space-y-4">
      {defs.map((d) => {
        const v = value[d.key];
        const set = (next: unknown) => onChange({ ...value, [d.key]: next });
        const common = { label: d.label, required: d.required };
        switch (d.type) {
          case "text":
          case "textarea":
            return (
              <LocalizedField
                key={d.key}
                {...common}
                value={v as Localized}
                onChange={set}
                locale={locale}
                multiline={d.type === "textarea"}
                max={d.max}
                hint={d.help}
              />
            );
          case "code":
            return (
              <Field key={d.key} {...common} hint={d.help}>
                <Input
                  value={(v as string) ?? ""}
                  maxLength={d.max}
                  onChange={(e) => set(e.target.value)}
                />
              </Field>
            );
          case "media":
            return (
              <MediaField key={d.key} {...common} value={v as string} onChange={set} />
            );
          case "link":
            return (
              <LinkField
                key={d.key}
                {...common}
                value={v as LinkValue}
                onChange={set}
                locale={locale}
              />
            );
          case "list":
            return (
              <ListField
                key={d.key}
                def={d}
                value={(v as Json[]) ?? []}
                onChange={set}
                locale={locale}
              />
            );
        }
      })}
    </div>
  );
}
