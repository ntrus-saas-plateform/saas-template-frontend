"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Checkbox, Field, Input, Select } from "@/components/ui/form";
import {
  productWorkspaceApi as api,
  siteUrl,
  WORKSPACE_LOCALES,
  type SettingsContent,
  type WorkspaceDocument,
  type WorkspaceLocale,
} from "@/lib/api/product-workspace";
import { useDraft, useProductWorkspace, useWorkspaceAction } from "./context";
import { EditorBar } from "./document-actions";
import { LOCALE_LABELS, SALES_MODE_LABELS } from "./labels";

const regions = new Intl.DisplayNames(["fr"], { type: "region", fallback: "none" });
/** Undefined for a code that is not a country. */
export function countryName(code: string): string | undefined {
  try {
    return /^[A-Z]{2}$/.test(code) ? regions.of(code) : undefined;
  } catch {
    return undefined;
  }
}
const toggle = <T,>(list: T[], item: T, on: boolean) =>
  on ? [...list, item] : list.filter((x) => x !== item);

export function SettingsPanel() {
  const { verticalId, overview, can } = useProductWorkspace();
  const doc = overview.documents.find(
    (d) => d.kind === "SETTINGS",
  ) as unknown as WorkspaceDocument<SettingsContent>;
  const draft = useDraft(doc);
  const action = useWorkspaceAction();
  const [country, setCountry] = useState("");
  const v = draft.value;
  const set = (patch: Partial<SettingsContent>) => draft.set({ ...v, ...patch });
  const code = country.trim().toUpperCase();
  const found = countryName(code);
  const save = () =>
    action.mutate({
      run: async () => {
        const next = await api.saveDraft(verticalId, doc, draft.revision, v);
        draft.reset(
          next.documents.find((d) => d.id === doc.id) as unknown as WorkspaceDocument<SettingsContent>,
        );
        return next;
      },
      done: "Réglages enregistrés",
    });

  return (
    <div className="space-y-4">
      <EditorBar
        doc={doc as unknown as WorkspaceDocument}
        dirty={draft.dirty}
        outdated={draft.outdated}
        onReset={() => draft.reset()}
        onSave={save}
        saving={action.isPending}
        readOnly={!can("settings")}
      />
      <fieldset disabled={!can("settings")} className="grid gap-4 xl:grid-cols-2">
        <Card className="min-w-0">
          <CardHeader title="Langues" />
          <Field label="Langue de référence" hint="Utilisée quand un texte n’est pas traduit.">
            <Select
              value={v.defaultLocale}
              onChange={(e) => {
                const defaultLocale = e.target.value as WorkspaceLocale;
                set({ defaultLocale, locales: [...new Set([defaultLocale, ...v.locales])] });
              }}
            >
              {WORKSPACE_LOCALES.map((l) => (
                <option key={l} value={l}>
                  {LOCALE_LABELS[l]}
                </option>
              ))}
            </Select>
          </Field>
          <div className="mt-3 flex flex-wrap gap-x-6">
            {WORKSPACE_LOCALES.map((l) => (
              <Checkbox
                key={l}
                checked={v.locales.includes(l)}
                disabled={l === v.defaultLocale}
                onChange={(e) => set({ locales: toggle(v.locales, l, e.target.checked) })}
              >
                {LOCALE_LABELS[l]}
              </Checkbox>
            ))}
          </div>
        </Card>
        <Card className="min-w-0">
          <CardHeader title="Marchés" />
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!found || v.markets.includes(code)) return;
              set({ markets: [...v.markets, code] });
              setCountry("");
            }}
          >
            <div className="flex-1">
              <Field
                label="Pays (code à deux lettres)"
                hint={found ?? "Par exemple CD, CG, RW. Déclarez seulement les pays réellement servis."}
              >
                <Input
                  value={country}
                  maxLength={2}
                  onChange={(e) => setCountry(e.target.value)}
                />
              </Field>
            </div>
            <Button
              type="submit"
              variant="outline"
              className="mb-5"
              disabled={!found || v.markets.includes(code)}
            >
              Ajouter
            </Button>
          </form>
          <ul className="mt-2 flex flex-wrap gap-2">
            {v.markets.map((m) => (
              <li key={m}>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label={`Retirer ${countryName(m) ?? m}`}
                  onClick={() => set({ markets: toggle(v.markets, m, false) })}
                >
                  {countryName(m) ?? m} ×
                </Button>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="min-w-0 xl:col-span-2">
          <CardHeader title="Modes de vente" />
          <ul className="grid gap-2 md:grid-cols-2">
            {Object.entries(SALES_MODE_LABELS).map(([id, m]) => (
              <li key={id}>
                <Checkbox
                  checked={v.salesModes.includes(id)}
                  onChange={(e) =>
                    set({ salesModes: toggle(v.salesModes, id, e.target.checked) })
                  }
                >
                  <span className="block">{m.label}</span>
                  <span className="block type-xs text-[var(--text-muted)]">{m.hint}</span>
                </Checkbox>
              </li>
            ))}
          </ul>
        </Card>
        {v.markets.length ? (
          <Card className="min-w-0 xl:col-span-2">
            <CardHeader title="Vente par pays" />
            <p className="mb-3 type-sm text-[var(--text-secondary)]">
              Un pays suit les modes du produit tant que vous ne lui en donnez pas d’autres.
            </p>
            <ul className="divide-y divide-[var(--border)]">
              {v.markets.map((m) => {
                const own = v.marketSales?.[m];
                const setOwn = (modes: string[] | undefined) => {
                  const marketSales = { ...v.marketSales };
                  if (modes) marketSales[m] = modes;
                  else delete marketSales[m];
                  set({ marketSales });
                };
                return (
                  <li key={m} className="py-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="type-sm font-medium">
                        {countryName(m) ?? m}
                        <span className="ml-2 font-normal text-[var(--text-secondary)]">
                          {own ? "règle du pays" : "hérité du produit"}
                        </span>
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-label={`${own ? "Suivre le produit" : "Définir une règle"} : ${countryName(m) ?? m}`}
                        onClick={() => setOwn(own ? undefined : v.salesModes)}
                      >
                        {own ? "Suivre le produit" : "Définir une règle"}
                      </Button>
                    </div>
                    {own ? (
                      <div className="mt-2 flex flex-wrap gap-x-6">
                        {Object.entries(SALES_MODE_LABELS).map(([id, mode]) => (
                          <Checkbox
                            key={id}
                            checked={own.includes(id)}
                            onChange={(e) => setOwn(toggle(own, id, e.target.checked))}
                          >
                            {mode.label}
                          </Checkbox>
                        ))}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </Card>
        ) : null}
      </fieldset>
      <PublicAddress />
    </div>
  );
}

function PublicAddress() {
  const { verticalId, overview, can } = useProductWorkspace();
  const { workspace, documents } = overview;
  const action = useWorkspaceAction();
  const [slug, setSlug] = useState(workspace.publicSlug);
  const [confirm, setConfirm] = useState(false);
  const locked = documents.some((d) => d.live);
  const active = workspace.status === "ACTIVE";
  const update = (body: { publicSlug?: string; status?: string }, done: string) =>
    action.mutate(
      { run: () => api.update(verticalId, body), done },
      { onSuccess: () => setConfirm(false) },
    );
  return (
    <Card>
      <CardHeader title="Adresse et visibilité" />
      <fieldset disabled={!can("settings")} className="space-y-4">
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-64 flex-1">
            <Field
              label="Adresse publique"
              hint={
                locked
                  ? "L’adresse ne change plus une fois le produit publié."
                  : siteUrl(`/fr/products/${slug}`)
              }
            >
              <Input
                value={slug}
                disabled={locked}
                onChange={(e) => setSlug(e.target.value.toLowerCase())}
              />
            </Field>
          </div>
          {locked ? null : (
            <Button
              type="button"
              variant="outline"
              className="mb-5"
              disabled={slug === workspace.publicSlug || action.isPending}
              onClick={() => update({ publicSlug: slug }, "Adresse publique modifiée")}
            >
              Modifier l’adresse
            </Button>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="type-sm text-[var(--text-secondary)]">
            {active
              ? "Le produit est visible dès que son identité, ses réglages et son accueil sont publiés."
              : "Espace suspendu : le produit n’est pas visible sur le site, quel que soit l’état de ses pages."}
          </p>
          <Button
            type="button"
            variant="outline"
            disabled={action.isPending}
            onClick={() =>
              active ? setConfirm(true) : update({ status: "ACTIVE" }, "Produit réactivé")
            }
          >
            {active ? "Suspendre sur le site" : "Réactiver"}
          </Button>
        </div>
      </fieldset>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Suspendre le produit sur le site"
        description="Toutes ses pages publiques disparaissent. Les clients, abonnements et environnements existants ne changent pas."
        confirmLabel="Suspendre"
        loading={action.isPending}
        onConfirm={() => update({ status: "SUSPENDED" }, "Produit suspendu sur le site")}
      />
    </Card>
  );
}
