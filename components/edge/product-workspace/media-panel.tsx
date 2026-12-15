"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/form";
import { StatusBadge } from "@/components/ui/status-badge";
import { EdgeEmptyState } from "@/components/edge/states";
import {
  productWorkspaceApi as api,
  type Localized,
  type WorkspaceLocale,
  type WorkspaceMedia,
} from "@/lib/api/product-workspace";
import { useProductWorkspace, useWorkspaceAction } from "./context";
import { LocaleSwitch, LocalizedField, MediaThumb } from "./fields";
import { ORIGIN_LABELS } from "./labels";

const MAX_SIDE = 2400;
const MAX_BASE64 = 900_000; // the API accepts bodies of one megabyte

/** Resizes in the browser: large photos never travel, and their metadata (place, device) is lost. */
async function toWebp(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  let scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  let quality = 0.86;
  while (scale > 0.05) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL("image/webp", quality);
    if (!url.startsWith("data:image/webp")) {
      throw new Error(
        "Ce navigateur ne sait pas préparer l’image. Utilisez Chrome, Edge ou Firefox.",
      );
    }
    const base64 = url.slice(url.indexOf(",") + 1);
    if (base64.length <= MAX_BASE64) return base64;
    if (quality > 0.6) quality -= 0.1;
    else scale *= 0.8;
  }
  throw new Error("Image trop lourde");
}

function OriginSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <Field label="Origine" hint="Un prototype est toujours signalé au visiteur." required>
      <Select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">À préciser</option>
        {Object.entries(ORIGIN_LABELS).map(([id, label]) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </Select>
    </Field>
  );
}

export function MediaPanel() {
  const { overview, can } = useProductWorkspace();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const edited = overview.media.find((m) => m.id === editing);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-prose type-sm text-[var(--text-secondary)]">
          Collection propre à {overview.workspace.verticalName}. Un visuel n’est publié
          qu’avec une origine déclarée et des droits vérifiés.
        </p>
        {can("media") ? (
          <Button size="sm" onClick={() => setAdding(true)}>
            Ajouter un visuel
          </Button>
        ) : null}
      </div>
      {overview.media.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {overview.media.map((m) => (
            <li key={m.id}>
              <Card className="h-full">
                <MediaThumb id={m.id} className="h-40 w-full" />
                <p className="mt-3 break-all type-sm font-medium">{m.code}</p>
                <p className="type-xs text-[var(--text-secondary)]">
                  {m.origin ? ORIGIN_LABELS[m.origin] : "Origine à préciser"}
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <StatusBadge
                    tone={m.verified ? "success" : "warning"}
                    label={m.verified ? "Droits vérifiés" : "Droits à vérifier"}
                  />
                  <Button size="sm" variant="outline" onClick={() => setEditing(m.id)}>
                    Ouvrir
                  </Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <EdgeEmptyState
          title="Aucun visuel"
          description="Ajoutez des photos, captures ou illustrations propres à ce produit."
        />
      )}
      {adding ? <AddMediaDialog onClose={() => setAdding(false)} /> : null}
      {edited ? (
        <EditMediaDialog key={edited.id} media={edited} onClose={() => setEditing(null)} />
      ) : null}
    </div>
  );
}

const FORMATS = ["image/webp", "image/png", "image/jpeg", "video/mp4", "application/pdf"];

function AddMediaDialog({ onClose }: { onClose: () => void }) {
  const { verticalId } = useProductWorkspace();
  const action = useWorkspaceAction();
  const [source, setSource] = useState("file");
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState("");
  const [mimeType, setMimeType] = useState(FORMATS[0]!);
  const [code, setCode] = useState("");
  const [origin, setOrigin] = useState("");
  const [alt, setAlt] = useState<Localized>({});
  const [locale, setLocale] = useState<WorkspaceLocale>("fr");
  const ready =
    code.length > 1 && origin && alt.fr && (source === "file" ? file !== null : url);
  const add = async () =>
    source === "file"
      ? api.uploadMedia(verticalId, {
          code,
          origin,
          alt,
          mimeType: "image/webp",
          base64: await toWebp(file!),
        })
      : api.registerMedia(verticalId, { code, origin, alt, url, mimeType });
  return (
    <Dialog
      open
      onOpenChange={onClose}
      title="Ajouter un visuel"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose}>
            Annuler
          </Button>
          <Button
            size="sm"
            disabled={!ready}
            loading={action.isPending}
            onClick={() =>
              action.mutate(
                { run: add, done: "Visuel ajouté, droits à vérifier" },
                { onSuccess: onClose },
              )
            }
          >
            Ajouter
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Source">
          <Select value={source} onChange={(e) => setSource(e.target.value)}>
            <option value="file">Image de cet appareil</option>
            <option value="url">Fichier déjà en ligne (image, vidéo, PDF)</option>
          </Select>
        </Field>
        {source === "file" ? (
          <Field label="Image" hint="PNG, JPEG ou WebP ; réduite avant l’envoi." required>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="block w-full type-sm"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </Field>
        ) : (
          <>
            <Field label="Adresse" hint="/media/… du site, ou https://" required>
              <Input value={url} onChange={(e) => setUrl(e.target.value)} />
            </Field>
            <Field label="Format">
              <Select value={mimeType} onChange={(e) => setMimeType(e.target.value)}>
                {FORMATS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </Select>
            </Field>
          </>
        )}
        <Field
          label="Code"
          hint="Minuscules, chiffres et tirets, par exemple comptoir-vente."
          required
        >
          <Input value={code} onChange={(e) => setCode(e.target.value.toLowerCase())} />
        </Field>
        <OriginSelect value={origin} onChange={setOrigin} />
        <LocaleSwitch value={locale} onChange={setLocale} />
        <LocalizedField
          label="Description pour les lecteurs d’écran"
          value={alt}
          locale={locale}
          max={200}
          required
          onChange={setAlt}
        />
      </div>
    </Dialog>
  );
}

function EditMediaDialog({ media, onClose }: { media: WorkspaceMedia; onClose: () => void }) {
  const { verticalId, can } = useProductWorkspace();
  const action = useWorkspaceAction();
  const [origin, setOrigin] = useState(media.origin ?? "");
  const [rights, setRights] = useState(media.rights ?? "");
  const [alt, setAlt] = useState<Localized>(media.alt);
  const [locale, setLocale] = useState<WorkspaceLocale>("fr");
  // Sending origin or rights cancels the verification: only send what changed.
  const changes = {
    ...(origin && origin !== media.origin ? { origin } : {}),
    ...(rights.trim() !== (media.rights ?? "") ? { rights } : {}),
    ...(JSON.stringify(alt) !== JSON.stringify(media.alt) ? { alt } : {}),
  };
  const dirty = Object.keys(changes).length > 0;
  const certifiable = media.verified || (media.rights && media.origin);
  const send = (body: Record<string, unknown>, done: string) =>
    action.mutate({ run: () => api.updateMedia(verticalId, media.id, body), done });
  return (
    <Dialog
      open
      onOpenChange={onClose}
      dirty={dirty}
      title={media.code}
      size="lg"
      footer={
        <>
          {can("media") ? (
            <Button
              size="sm"
              variant="ghost"
              disabled={action.isPending}
              onClick={() =>
                action.mutate(
                  {
                    run: () => api.archiveMedia(verticalId, media.id),
                    done: "Visuel retiré de la collection",
                  },
                  { onSuccess: onClose },
                )
              }
            >
              Retirer de la collection
            </Button>
          ) : null}
          {can("approve") ? (
            <Button
              size="sm"
              variant="outline"
              disabled={dirty || action.isPending || !certifiable}
              title={certifiable ? undefined : "Déclarez d’abord l’origine et les droits"}
              onClick={() =>
                send(
                  { verified: !media.verified },
                  media.verified ? "Vérification retirée" : "Droits vérifiés",
                )
              }
            >
              {media.verified ? "Retirer la vérification" : "Certifier les droits"}
            </Button>
          ) : null}
          {can("media") ? (
            <Button
              size="sm"
              disabled={!dirty}
              loading={action.isPending}
              onClick={() => send(changes, "Visuel enregistré")}
            >
              Enregistrer
            </Button>
          ) : null}
        </>
      }
    >
      <div className="space-y-4">
        <MediaThumb id={media.id} className="h-56 w-full" />
        <fieldset disabled={!can("media")} className="space-y-4">
          <OriginSelect value={origin} onChange={setOrigin} />
          <Field
            label="Droits d’utilisation"
            hint="Auteur, licence ou accord écrit. Modifier ce champ ou l’origine annule la vérification."
            required
          >
            <Input value={rights} maxLength={300} onChange={(e) => setRights(e.target.value)} />
          </Field>
          <LocaleSwitch value={locale} onChange={setLocale} />
          <LocalizedField
            label="Description pour les lecteurs d’écran"
            value={alt}
            locale={locale}
            max={200}
            required
            onChange={setAlt}
          />
        </fieldset>
      </div>
    </Dialog>
  );
}
