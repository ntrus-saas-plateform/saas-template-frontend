"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field, Select } from "@/components/ui/form";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  productWorkspaceApi as api,
  siteUrl,
  WORKSPACE_LOCALES,
  type ReadinessDimension,
  type SettingsContent,
} from "@/lib/api/product-workspace";
import { unsavedCount, useProductWorkspace, useWorkspaceAction } from "./context";
import { documentLabel, isEssential, LOCALE_LABELS, POSTURE_LABELS } from "./labels";
import { countryName } from "./settings-panel";

const linkClass = "text-[var(--primary)] underline-offset-4 hover:underline";
const READINESS: Record<
  ReadinessDimension["status"],
  { tone: "success" | "warning" | "danger"; label: string }
> = {
  READY: { tone: "success", label: "Prêt" },
  PARTIAL: { tone: "warning", label: "À compléter" },
  MISSING: { tone: "danger", label: "Manquant" },
};

export function OverviewPanel() {
  const { overview, can } = useProductWorkspace();
  const { documents, readiness, sales, workspace } = overview;
  const active = workspace.status === "ACTIVE";
  const online = active && documents.filter(isEssential).every((d) => d.live);
  const pending = [
    ...(can("approve") ? documents.filter((d) => d.status === "IN_REVIEW") : []).map(
      (d) => ["À approuver", d] as const,
    ),
    ...(can("publish")
      ? documents.filter(
          (d) => d.status === "APPROVED" && d.live?.sourceRevision !== d.revision,
        )
      : []
    ).map((d) => ["À publier", d] as const),
  ];
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Sur le site" />
          <p className="type-sm">
            {online ? (
              <a
                href={siteUrl(`/fr/products/${workspace.publicSlug}`)}
                target="_blank"
                rel="noreferrer"
                className={linkClass}
              >
                Voir le produit en ligne
              </a>
            ) : active ? (
              "Le produit n’est pas encore visible du public."
            ) : (
              "Produit suspendu : il n’est pas visible du public."
            )}
          </p>
          <p className="mt-3 type-sm">
            Ce que le visiteur peut faire : <strong>{POSTURE_LABELS[sales.mode]}</strong>
          </p>
        </Card>
        <Card>
          <CardHeader title="En attente de vous" />
          {pending.length ? (
            <ul className="space-y-2 type-sm">
              {pending.map(([what, d]) => (
                <li key={d.id}>
                  <Link href="?section=publishing" className={linkClass}>
                    {what} : {documentLabel(d)}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="type-sm text-[var(--text-secondary)]">
              Aucune relecture ni publication en attente.
            </p>
          )}
        </Card>
      </div>
      <Card>
        <CardHeader title="Préparation au lancement" />
        <ul className="divide-y divide-[var(--border)]">
          {readiness.map((r) => (
            <li
              key={r.id}
              className="grid gap-2 py-3 sm:grid-cols-[12rem_8rem_minmax(0,1fr)_4rem]"
            >
              <span className="type-sm font-medium">{r.label}</span>
              <span>
                <StatusBadge {...READINESS[r.status]} />
              </span>
              <span className="type-sm text-[var(--text-secondary)]">
                {r.reasons.map((x) => (
                  <span key={x} className="block">
                    {x}
                  </span>
                ))}
              </span>
              <span>
                {r.status === "READY" ? null : (
                  <Link
                    href={r.href}
                    className={`type-sm ${linkClass}`}
                    aria-label={`Régler : ${r.label}`}
                  >
                    Régler
                  </Link>
                )}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function CatalogCard({
  title,
  href,
  linkLabel,
  empty,
  items,
}: {
  title: string;
  href: string;
  linkLabel: string;
  empty: string;
  items: { id: string; name: string; detail?: string }[];
}) {
  return (
    <Card>
      <CardHeader
        title={title}
        action={
          <Link href={href} className={`type-sm ${linkClass}`}>
            {linkLabel}
          </Link>
        }
      />
      {items.length ? (
        <ul className="divide-y divide-[var(--border)]">
          {items.map((i) => (
            <li key={i.id} className="py-2 type-sm">
              {i.name}
              {i.detail ? (
                <span className="block type-xs text-[var(--text-secondary)]">{i.detail}</span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="type-sm text-[var(--text-secondary)]">{empty}</p>
      )}
    </Card>
  );
}

/** What the official modules publish for this product: read here, managed there. */
export function OfferPanel() {
  const { overview } = useProductWorkspace();
  const { catalog, sales } = overview;
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title={POSTURE_LABELS[sales.mode]} />
        {sales.subscribable ? (
          <p className="type-sm">Le client peut souscrire seul depuis le site.</p>
        ) : (
          <>
            <p className="type-sm">La souscription en ligne reste fermée tant que :</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 type-sm text-[var(--text-secondary)]">
              {sales.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </>
        )}
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <CatalogCard
          title="Formules et prix"
          href="/edge/commercial"
          linkLabel="Catalogue commercial"
          empty="Aucune formule publiée : le site invite à demander une proposition."
          items={catalog.plans.map((p) => ({
            id: p.code,
            name: p.name,
            detail: p.prices.length
              ? p.prices.map((x) => `${x.amount} ${x.currency}`).join(", ")
              : "Sans prix officiel",
          }))}
        />
        <CatalogCard
          title="Formulaires de demande"
          href="/edge/workspace/product?section=forms"
          linkLabel="Formulaires"
          empty="Aucun formulaire publié pour ce produit."
          items={catalog.forms.map((f) => ({ id: f.slug, name: f.name, detail: f.slug }))}
        />
        <CatalogCard
          title="Candidatures"
          href="/edge/provisioning/experience"
          linkLabel="Registre"
          empty="Aucune application publiée dans le registre."
          items={catalog.applications.map((a) => ({
            id: a.code,
            name: a.name,
            detail: a.description ?? a.kind,
          }))}
        />
        <CatalogCard
          title="Produits techniques"
          href="/edge/catalog"
          linkLabel="Catalogue"
          empty="Aucun produit technique dans ce vertical."
          items={catalog.products.map((p) => ({
            id: p.code,
            name: p.name,
            detail: `${p.lifecycle} / ${p.availability}`,
          }))}
        />
      </div>
    </div>
  );
}

export function PreviewButton() {
  const { verticalId, overview } = useProductWorkspace();
  const action = useWorkspaceAction();
  const [open, setOpen] = useState(false);
  const [locale, setLocale] = useState<string>("fr");
  const [page, setPage] = useState("home");
  const [market, setMarket] = useState("");
  const [mode, setMode] = useState("");
  const [plan, setPlan] = useState("");
  const [hours, setHours] = useState("24");
  const settings = overview.documents.find((d) => d.kind === "SETTINGS")
    ?.content as SettingsContent | undefined;
  const [token, setToken] = useState<string | null>(null);
  const link = token
    ? siteUrl(
        `/${locale}/preview/${[token, market, mode, plan].map(encodeURIComponent).join("~")}${page === "home" ? "" : `/${page}`}`,
      )
    : null;
  const create = async () => {
    const created = await api.preview(verticalId, Number(hours));
    setToken(created.token);
  };
  return (
    <>
      <Button
        variant="outline"
        onClick={() => {
          setToken(null);
          setOpen(true);
        }}
      >
        Aperçu client
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Voir comme un client"
        description="Le brouillon enregistré, dans le vrai site. Le lien est temporaire et invisible des moteurs de recherche."
      >
        <div className="space-y-4">
          <Field label="Page">
            <Select value={page} onChange={(e) => setPage(e.target.value)}>
              {overview.documents
                .filter((d) => d.kind === "PAGE")
                .map((d) => (
                  <option key={d.key} value={d.key}>
                    {documentLabel(d)}
                  </option>
                ))}
            </Select>
          </Field>
          <Field label="Langue">
            <Select value={locale} onChange={(e) => setLocale(e.target.value)}>
              {WORKSPACE_LOCALES.map((l) => (
                <option key={l} value={l}>
                  {LOCALE_LABELS[l]}
                </option>
              ))}
            </Select>
          </Field>
          {settings?.markets.length ? (
            <Field label="Pays du client">
              <Select value={market} onChange={(e) => setMarket(e.target.value)}>
                <option value="">Non précisé</option>
                {settings.markets.map((m) => (
                  <option key={m} value={m}>
                    {countryName(m) ?? m}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}
          <Field label="Mode de vente" hint="Pour voir une situation sans changer les réglages.">
            <Select value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="">Réel, selon le pays et le catalogue</option>
              {Object.entries(POSTURE_LABELS).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          {overview.catalog.plans.length ? (
            <Field label="Formule">
              <Select value={plan} onChange={(e) => setPlan(e.target.value)}>
                <option value="">Toutes</option>
                {overview.catalog.plans.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}
          {link ? (
            <div className="space-y-3">
              <p className="break-all rounded-[var(--radius-sm)] bg-[var(--surface-muted)] p-3 font-mono type-xs">
                {link}
              </p>
              <Button asChild>
                <a href={link} target="_blank" rel="noreferrer">
                  Ouvrir l’aperçu
                </a>
              </Button>
              <p className="type-xs text-[var(--text-secondary)]">
                Toute personne qui possède ce lien voit le brouillon jusqu’à son expiration.
              </p>
            </div>
          ) : (
            <>
              <Field label="Durée du lien">
                <Select value={hours} onChange={(e) => setHours(e.target.value)}>
                  <option value="1">1 heure</option>
                  <option value="24">24 heures</option>
                  <option value="72">3 jours</option>
                </Select>
              </Field>
              {unsavedCount() ? (
                <p className="type-sm text-[var(--warning)]">
                  Vos modifications non enregistrées n’apparaîtront pas dans l’aperçu.
                </p>
              ) : null}
              <Button
                loading={action.isPending}
                onClick={() => action.mutate({ run: create, done: "Lien d’aperçu créé" })}
              >
                Créer le lien
              </Button>
            </>
          )}
        </div>
      </Dialog>
    </>
  );
}
