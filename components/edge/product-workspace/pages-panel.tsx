"use client";

/** Website studio: pages of the product, composed from the controlled section library. */
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Copy, Eye, EyeOff, Plus } from "lucide-react";
import { EdgeErrorState, EdgeLoadingState } from "@/components/edge/states";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox, Field, Input, Select } from "@/components/ui/form";
import { Tabs } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import {
  productWorkspaceApi as api,
  type PageContent,
  type PageSection,
  type SectionLibrary,
  type WorkspaceDocument,
  type WorkspaceLocale,
} from "@/lib/api/product-workspace";
import {
  SECTION_LIBRARY_KEY,
  hasUnsaved,
  useDraft,
  useProductWorkspace,
  useWorkspaceAction,
} from "./context";
import { DocumentStatus, EditorBar } from "./document-actions";
import {
  FieldsForm,
  LocaleSwitch,
  LocalizedField,
  MediaField,
  OrderButtons,
} from "./fields";
import { documentLabel, SPACING_LABELS, TONE_LABELS } from "./labels";

type PageDoc = WorkspaceDocument<PageContent>;

export function PagesPanel() {
  const { overview, can } = useProductWorkspace();
  const params = useSearchParams();
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const library = useQuery({
    queryKey: SECTION_LIBRARY_KEY,
    queryFn: api.sectionLibrary,
    staleTime: Infinity,
  });
  const pages = (overview.documents as unknown as PageDoc[])
    .filter((d) => d.kind === "PAGE")
    .sort(
      (a, b) =>
        Number(b.key === "home") - Number(a.key === "home") ||
        a.content.navOrder - b.content.navOrder,
    );
  const current = pages.find((p) => p.key === params.get("page")) ?? pages[0];
  const open = (key: string) => {
    const next = new URLSearchParams(params.toString());
    next.set("section", "pages");
    next.set("page", key);
    router.replace(`?${next}`, { scroll: false });
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[16rem_minmax(0,1fr)]">
      <Card className="self-start">
        <CardHeader
          title="Pages"
          action={
            can("content") ? (
              <Button size="sm" variant="outline" onClick={() => setCreating(true)}>
                <Plus aria-hidden />
                Ajouter
              </Button>
            ) : null
          }
        />
        <ul className="space-y-1">
          {pages.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                aria-current={p.key === current?.key ? "page" : undefined}
                onClick={() => open(p.key)}
                className={cn(
                  "w-full rounded-[var(--radius-sm)] px-3 py-2 text-left hover:bg-[var(--surface-muted)]",
                  p.key === current?.key && "bg-[var(--primary-soft)]",
                )}
              >
                <span className="block type-sm font-medium">
                  {documentLabel(p)}
                  {hasUnsaved(p.id) ? " (non enregistrée)" : ""}
                </span>
                <span className="mt-1 block">
                  <DocumentStatus doc={p as unknown as WorkspaceDocument} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Card>
      {library.isError ? (
        <EdgeErrorState error={library.error} onRetry={() => void library.refetch()} />
      ) : !library.data || !current ? (
        <EdgeLoadingState label="Chargement de la bibliothèque…" />
      ) : (
        <PageEditor
          key={current.id}
          doc={current}
          library={library.data}
          onArchived={() => open("home")}
        />
      )}
      {creating ? (
        <CreatePageDialog pages={pages} onClose={() => setCreating(false)} onCreated={open} />
      ) : null}
    </div>
  );
}

function CreatePageDialog({
  pages,
  onClose,
  onCreated,
}: {
  pages: PageDoc[];
  onClose: () => void;
  onCreated: (key: string) => void;
}) {
  const { verticalId } = useProductWorkspace();
  const action = useWorkspaceAction();
  const [title, setTitle] = useState("");
  const [key, setKey] = useState("");
  const [copyFrom, setCopyFrom] = useState("");
  const suggested = title
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const address = key || suggested;
  return (
    <Dialog
      open
      onOpenChange={onClose}
      title="Ajouter une page"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose}>
            Annuler
          </Button>
          <Button
            size="sm"
            loading={action.isPending}
            disabled={!title.trim() || address.length < 2}
            onClick={() =>
              action.mutate(
                {
                  run: () =>
                    api.createPage(verticalId, {
                      key: address,
                      title: { fr: title },
                      copyFrom: copyFrom || undefined,
                    }),
                  done: "Page ajoutée en brouillon",
                },
                {
                  onSuccess: () => {
                    onCreated(address);
                    onClose();
                  },
                },
              )
            }
          >
            Ajouter la page
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Titre en français" required>
          <Input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Adresse" hint="Minuscules, chiffres et tirets.">
          <Input
            value={key}
            placeholder={suggested}
            onChange={(e) => setKey(e.target.value.toLowerCase())}
          />
        </Field>
        <Field label="Partir de">
          <Select value={copyFrom} onChange={(e) => setCopyFrom(e.target.value)}>
            <option value="">Une page vide</option>
            {pages.map((p) => (
              <option key={p.key} value={p.key}>
                {`Copie de ${documentLabel(p)}`}
              </option>
            ))}
          </Select>
        </Field>
      </div>
    </Dialog>
  );
}

function PageEditor({
  doc,
  library,
  onArchived,
}: {
  doc: PageDoc;
  library: SectionLibrary;
  onArchived: () => void;
}) {
  const { verticalId, can } = useProductWorkspace();
  const draft = useDraft(doc);
  const action = useWorkspaceAction();
  const [locale, setLocale] = useState<WorkspaceLocale>("fr");
  const mayWrite = can("content");
  const [tab, setTab] = useState(mayWrite || !can("seo") ? "sections" : "seo");
  const [archiving, setArchiving] = useState(false);
  const page = draft.value;
  const set = (patch: Partial<PageContent>) => draft.set({ ...page, ...patch });
  const seo = (patch: Partial<PageContent["seo"]>) => set({ seo: { ...page.seo, ...patch } });

  const save = () =>
    action.mutate({
      run: async () => {
        const next = mayWrite
          ? await api.saveDraft(verticalId, doc, draft.revision, page)
          : await api.saveSeo(verticalId, doc.key, draft.revision, page.seo);
        draft.reset(next.documents.find((d) => d.id === doc.id) as unknown as PageDoc);
        return next;
      },
      done: "Page enregistrée",
    });

  return (
    <div className="min-w-0 space-y-4">
      <EditorBar
        doc={doc as unknown as WorkspaceDocument}
        dirty={draft.dirty}
        outdated={draft.outdated}
        onReset={() => draft.reset()}
        onSave={save}
        saving={action.isPending}
        readOnly={!mayWrite && !can("seo")}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "sections", label: "Sections" },
            { id: "page", label: "Page et navigation" },
            { id: "seo", label: "Référencement" },
          ]}
        />
        <LocaleSwitch value={locale} onChange={setLocale} />
      </div>
      {tab === "sections" ? (
        <fieldset disabled={!mayWrite} className="min-w-0">
          <SectionsEditor
            sections={page.sections}
            library={library}
            locale={locale}
            onChange={(sections) => set({ sections })}
          />
        </fieldset>
      ) : tab === "page" ? (
        <Card>
          <fieldset disabled={!mayWrite} className="space-y-4">
            <LocalizedField
              label="Titre de la page"
              hint="Aussi utilisé dans la navigation du produit."
              value={page.title}
              locale={locale}
              max={120}
              required
              onChange={(title) => set({ title })}
            />
            {doc.key === "home" ? null : (
              <>
                <Checkbox
                  checked={page.showInNav}
                  onChange={(e) => set({ showInNav: e.target.checked })}
                >
                  Afficher dans la navigation du produit
                </Checkbox>
                <Field
                  label="Rang dans la navigation"
                  hint="Les plus petits nombres viennent en premier."
                >
                  <Input
                    type="number"
                    min={0}
                    max={999}
                    value={page.navOrder}
                    onChange={(e) => set({ navOrder: Number(e.target.value) || 0 })}
                  />
                </Field>
                <Button
                  type="button"
                  variant="outline"
                  disabled={Boolean(doc.live || doc.scheduled)}
                  title={doc.live ? "Retirez d’abord la page du site" : undefined}
                  onClick={() => setArchiving(true)}
                >
                  Archiver la page
                </Button>
              </>
            )}
          </fieldset>
        </Card>
      ) : (
        <Card>
          <fieldset disabled={!mayWrite && !can("seo")} className="space-y-4">
            <LocalizedField
              label="Titre pour les moteurs de recherche"
              value={page.seo.title}
              locale={locale}
              max={70}
              required={!page.seo.noindex}
              onChange={(title) => seo({ title })}
            />
            <LocalizedField
              label="Description"
              value={page.seo.description}
              locale={locale}
              max={170}
              multiline
              required={!page.seo.noindex}
              onChange={(description) => seo({ description })}
            />
            <MediaField
              label="Image de partage"
              value={page.seo.imageMediaId}
              onChange={(imageMediaId) => seo({ imageMediaId })}
            />
            <Checkbox
              checked={page.seo.noindex}
              onChange={(e) => seo({ noindex: e.target.checked })}
            >
              Ne pas proposer cette page aux moteurs de recherche
            </Checkbox>
          </fieldset>
        </Card>
      )}
      <ConfirmDialog
        open={archiving}
        onOpenChange={setArchiving}
        title={`Archiver « ${documentLabel(doc)} »`}
        description="La page quitte le studio. Son historique reste dans le journal."
        confirmLabel="Archiver"
        loading={action.isPending}
        onConfirm={() =>
          action.mutate(
            { run: () => api.archivePage(verticalId, doc.key), done: "Page archivée" },
            { onSuccess: onArchived },
          )
        }
      />
    </div>
  );
}

export function newSectionId(type: string, sections: Pick<PageSection, "id">[]) {
  const base = type.toLowerCase().replace(/_/g, "-");
  let n = 1;
  let id = base;
  while (sections.some((s) => s.id === id)) id = `${base}-${++n}`;
  return id;
}

function SectionsEditor({
  sections,
  library,
  locale,
  onChange,
}: {
  sections: PageSection[];
  library: SectionLibrary;
  locale: WorkspaceLocale;
  onChange: (s: PageSection[]) => void;
}) {
  const [selected, setSelected] = useState(sections[0]?.id ?? "");
  const [adding, setAdding] = useState(false);
  const index = Math.max(
    sections.findIndex((s) => s.id === selected),
    0,
  );
  const section = sections[index];
  const def = library.types.find((t) => t.type === section?.type);
  const patch = (p: Partial<PageSection>) =>
    onChange(sections.map((s, i) => (i === index ? { ...s, ...p } : s)));
  const typeLabel = (type: string) =>
    library.types.find((t) => t.type === type)?.label ?? type;
  const add = (type: string) => {
    const id = newSectionId(type, sections);
    const t = library.types.find((x) => x.type === type)!;
    const created: PageSection = {
      id,
      type,
      layout: t.layouts[0]!.id,
      tone: "CANVAS",
      spacing: "NORMAL",
      hidden: false,
      fields: {},
    };
    // An opening only makes sense at the top of the page.
    onChange(t.group === "Ouverture" ? [created, ...sections] : [...sections, created]);
    setSelected(id);
    setAdding(false);
  };
  const duplicate = (s: PageSection, i: number) => {
    const copy = { ...structuredClone(s), id: newSectionId(s.type, sections) };
    onChange([...sections.slice(0, i + 1), copy, ...sections.slice(i + 1)]);
    setSelected(copy.id);
  };
  const groups = [...new Set(library.types.map((t) => t.group))];

  return (
    <div className="grid gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <Card className="self-start">
        <ol className="space-y-1">
          {sections.map((s, i) => {
            const title = (s.fields.title as Record<string, string> | undefined)?.[locale];
            const name = `la section ${i + 1}`;
            return (
              <li
                key={s.id}
                className={cn(
                  "rounded-[var(--radius-sm)] p-2",
                  s === section && "bg-[var(--primary-soft)]",
                )}
              >
                <button
                  type="button"
                  aria-pressed={s === section}
                  className={cn("w-full text-left", s.hidden && "opacity-60")}
                  onClick={() => setSelected(s.id)}
                >
                  <span className="block type-sm font-medium">
                    {i + 1}. {typeLabel(s.type)}
                    {s.hidden ? " (masquée)" : ""}
                  </span>
                  {title ? (
                    <span className="block truncate type-xs text-[var(--text-secondary)]">
                      {title}
                    </span>
                  ) : null}
                </button>
                {s === section ? (
                  <OrderButtons list={sections} index={i} name={name} onChange={onChange}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`${s.hidden ? "Afficher" : "Masquer"} ${name}`}
                      onClick={() => patch({ hidden: !s.hidden })}
                    >
                      {s.hidden ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Dupliquer ${name}`}
                      onClick={() => duplicate(s, i)}
                    >
                      <Copy aria-hidden />
                    </Button>
                  </OrderButtons>
                ) : null}
              </li>
            );
          })}
        </ol>
        {sections.length ? null : (
          <p className="type-sm text-[var(--text-secondary)]">
            Cette page est vide. Commencez par une ouverture.
          </p>
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-3 w-full"
          disabled={sections.length >= 30}
          onClick={() => setAdding(true)}
        >
          <Plus aria-hidden />
          Ajouter une section
        </Button>
      </Card>

      {section && def ? (
        <Card className="min-w-0" key={section.id}>
          <CardHeader title={def.label} />
          <p className="mb-4 type-sm text-[var(--text-secondary)]">{def.description}</p>
          {def.source ? (
            <p className="mb-4 type-sm text-[var(--text-secondary)]">
              {def.source === "PLANS"
                ? "Les formules et les prix viennent du catalogue commercial ; ils ne se saisissent pas ici."
                : "Les applications viennent du registre officiel ; elles ne se saisissent pas ici."}
            </p>
          ) : null}
          <div className="mb-5 grid gap-4 sm:grid-cols-3">
            <Field label="Disposition">
              <Select
                value={section.layout}
                disabled={def.layouts.length < 2}
                onChange={(e) => patch({ layout: e.target.value })}
              >
                {def.layouts.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Ton">
              <Select value={section.tone} onChange={(e) => patch({ tone: e.target.value })}>
                {library.tones.map((t) => (
                  <option key={t} value={t}>
                    {TONE_LABELS[t] ?? t}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Espacement">
              <Select
                value={section.spacing}
                onChange={(e) => patch({ spacing: e.target.value })}
              >
                {library.spacings.map((t) => (
                  <option key={t} value={t}>
                    {SPACING_LABELS[t] ?? t}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <FieldsForm
            defs={def.fields}
            value={section.fields}
            locale={locale}
            onChange={(fields) => patch({ fields })}
          />
        </Card>
      ) : null}

      <Dialog open={adding} onOpenChange={setAdding} title="Ajouter une section" size="lg">
        <div className="space-y-5">
          {groups.map((g) => (
            <section key={g}>
              <h3 className="mb-2 type-sm font-semibold">{g}</h3>
              <ul className="grid gap-2 sm:grid-cols-2">
                {library.types
                  .filter((t) => t.group === g)
                  .map((t) => (
                    <li key={t.type}>
                      <button
                        type="button"
                        onClick={() => add(t.type)}
                        className="h-full w-full rounded-[var(--radius-sm)] border border-[var(--border)] p-3 text-left hover:border-[var(--primary)]"
                      >
                        <span className="block type-sm font-medium">{t.label}</span>
                        <span className="block type-xs text-[var(--text-secondary)]">
                          {t.description}
                        </span>
                      </button>
                    </li>
                  ))}
              </ul>
            </section>
          ))}
        </div>
      </Dialog>
    </div>
  );
}
