"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/form";
import {
  PALETTE_KEYS,
  productWorkspaceApi as api,
  type IdentityContent,
  type PlatformIdentity,
  type WorkspaceDocument,
  type WorkspaceLocale,
} from "@/lib/api/product-workspace";
import { useDraft, useProductWorkspace, useWorkspaceAction } from "./context";
import { EditorBar } from "./document-actions";
import { LocaleSwitch, LocalizedField, MediaField } from "./fields";

const COLOR_LABELS: Record<(typeof PALETTE_KEYS)[number], string> = {
  canvas: "Fond de page",
  surface: "Surface douce",
  ink: "Texte",
  primary: "Couleur principale",
  onPrimary: "Texte sur couleur principale",
  accent: "Accent",
};
const STYLE_FIELDS = [
  {
    key: "typography",
    label: "Typographie",
    options: { MODERN: "Moderne", EDITORIAL: "Éditoriale (à empattements)", TECHNICAL: "Technique" },
  },
  { key: "corners", label: "Angles", options: { SHARP: "Droits", SOFT: "Doux", ROUND: "Ronds" } },
  {
    key: "pattern",
    label: "Motif d’ouverture",
    options: { NONE: "Aucun", GRID: "Grille", DOTS: "Points", WAVES: "Ondes", DIAGONAL: "Diagonales" },
  },
] as const;
const HEX = /^#[0-9a-f]{6}$/i;

function Origin({
  field,
  draft,
  onReset,
}: {
  field: keyof PlatformIdentity;
  draft: IdentityContent;
  onReset: () => void;
}) {
  const { overview } = useProductWorkspace();
  const inherited =
    JSON.stringify(draft[field]) === JSON.stringify(overview.platformIdentity[field]);
  return inherited ? (
    <Badge>Hérité de la plateforme</Badge>
  ) : (
    <span className="flex items-center gap-2">
      <Badge tone="primary">Propre au produit</Badge>
      <Button size="sm" variant="link" type="button" className="px-0" onClick={onReset}>
        Reprendre la plateforme
      </Button>
    </span>
  );
}

export function IdentityPanel() {
  const { verticalId, overview, can } = useProductWorkspace();
  const doc = overview.documents.find(
    (d) => d.kind === "IDENTITY",
  ) as unknown as WorkspaceDocument<IdentityContent>;
  const draft = useDraft(doc);
  const action = useWorkspaceAction();
  const [locale, setLocale] = useState<WorkspaceLocale>("fr");
  const v = draft.value;
  const set = (patch: Partial<IdentityContent>) => draft.set({ ...v, ...patch });
  const inherit = (key: keyof PlatformIdentity) =>
    set({ [key]: overview.platformIdentity[key] } as Partial<IdentityContent>);
  const save = () =>
    action.mutate({
      run: async () => {
        const next = await api.saveDraft(verticalId, doc, draft.revision, v);
        draft.reset(
          next.documents.find((d) => d.id === doc.id) as unknown as WorkspaceDocument<IdentityContent>,
        );
        return next;
      },
      done: "Identité enregistrée",
    });
  const p = v.palette;

  return (
    <div className="space-y-4">
      <EditorBar
        doc={doc as unknown as WorkspaceDocument}
        dirty={draft.dirty}
        outdated={draft.outdated}
        onReset={() => draft.reset()}
        onSave={save}
        saving={action.isPending}
        readOnly={!can("brand")}
      />
      <fieldset disabled={!can("brand")} className="grid gap-4 xl:grid-cols-2">
        <Card className="min-w-0">
          <CardHeader
            title="Nom et message"
            action={<LocaleSwitch value={locale} onChange={setLocale} />}
          />
          <div className="space-y-4">
            <Field label="Nom public" required>
              <Input
                value={v.displayName}
                maxLength={80}
                onChange={(e) => set({ displayName: e.target.value })}
              />
            </Field>
            <LocalizedField
              label="Signature"
              value={v.tagline}
              locale={locale}
              max={120}
              required
              onChange={(tagline) => set({ tagline })}
            />
            <LocalizedField
              label="Résumé"
              hint="Affiché dans la liste des produits et dans les moteurs de recherche."
              value={v.summary}
              locale={locale}
              max={320}
              multiline
              required
              onChange={(summary) => set({ summary })}
            />
            <MediaField
              label="Logo"
              value={v.logoMediaId}
              onChange={(logoMediaId) => set({ logoMediaId })}
            />
            <MediaField
              label="Image de couverture"
              value={v.coverMediaId}
              onChange={(coverMediaId) => set({ coverMediaId })}
            />
          </div>
        </Card>
        <Card className="min-w-0">
          <CardHeader
            title="Direction artistique"
            action={
              <Origin field="palette" draft={v} onReset={() => inherit("palette")} />
            }
          />
          <div className="grid gap-4 sm:grid-cols-2">
            {PALETTE_KEYS.map((k) => (
              <div key={k} className="flex items-end gap-2">
                <input
                  type="color"
                  aria-label={`${COLOR_LABELS[k]}, nuancier`}
                  value={HEX.test(p[k]) ? p[k] : "#000000"}
                  onChange={(e) => set({ palette: { ...p, [k]: e.target.value } })}
                  className="h-10 w-12 shrink-0 cursor-pointer rounded-[var(--radius-sm)] border border-[var(--border)] bg-transparent p-1"
                />
                <div className="min-w-0 flex-1">
                  <Field label={COLOR_LABELS[k]}>
                    <Input
                      value={p[k]}
                      maxLength={7}
                      className="font-mono"
                      onChange={(e) => set({ palette: { ...p, [k]: e.target.value } })}
                    />
                  </Field>
                </div>
              </div>
            ))}
          </div>
          <div
            className="mt-5 overflow-hidden rounded-[var(--radius-sm)] border border-[var(--border)]"
            aria-label="Échantillon de la palette"
            role="img"
          >
            <div className="p-5" style={{ background: p.canvas, color: p.ink }}>
              <p className="type-sm" style={{ color: p.primary }}>
                Couleur principale sur fond
              </p>
              <p
                className="mt-1 text-2xl"
                style={{
                  fontFamily:
                    v.typography === "EDITORIAL"
                      ? "Georgia, serif"
                      : v.typography === "TECHNICAL"
                        ? "monospace"
                        : undefined,
                }}
              >
                {v.displayName || "Nom du produit"}
              </p>
              <span
                className="mt-3 inline-block px-4 py-2 type-sm font-semibold"
                style={{
                  background: p.primary,
                  color: p.onPrimary,
                  borderRadius: { SHARP: 0, SOFT: 8, ROUND: 22 }[v.corners],
                }}
              >
                Bouton
              </span>
            </div>
            <div className="px-5 py-3 type-sm" style={{ background: p.surface, color: p.ink }}>
              Texte sur surface douce
              <span
                className="ml-3 inline-block size-3 rounded-full align-middle"
                style={{ background: p.accent }}
              />
            </div>
          </div>
          <p className="mt-2 type-xs text-[var(--text-muted)]">
            Les contrastes sont contrôlés à l’enregistrement ; une palette illisible ne peut pas
            être publiée.
          </p>
          <div className="mt-5 space-y-4">
            {STYLE_FIELDS.map((f) => (
              <div key={f.key}>
                <Field label={f.label}>
                  <Select
                    value={v[f.key]}
                    onChange={(e) =>
                      set({ [f.key]: e.target.value } as Partial<IdentityContent>)
                    }
                  >
                    {Object.entries(f.options).map(([id, label]) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <div className="mt-1">
                  <Origin field={f.key} draft={v} onReset={() => inherit(f.key)} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </fieldset>
    </div>
  );
}
