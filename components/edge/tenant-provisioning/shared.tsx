import { Badge } from "@/components/ui/badge";

export const RUNS_READ_PERMISSION = "platform:tenant_provisioning:read";
export const RUNS_OPERATE_PERMISSION = "platform:tenant_provisioning:operate";

export const STAGE_LABELS: Record<string, { label: string; hint: string }> = {
  AUTHORIZATION: { label: "Autorisation", hint: "Signature et validité de l'autorisation P5" },
  PLACEMENT: { label: "Placement", hint: "Plateforme, environnement et capacité réservés" },
  INFRASTRUCTURE: { label: "Infrastructure", hint: "Runtime du produit vérifié ou provisionné" },
  IDENTITY: { label: "Identité", hint: "Organisation Keycloak du tenant" },
  BUSINESS_BACKEND: { label: "Backend métier", hint: "Création du tenant côté produit" },
  CONFIGURATION: { label: "Configuration", hint: "Paramètres et droits envoyés au produit, puis relus" },
  EXPERIENCE: { label: "Expérience", hint: "Applications et client de connexion du tenant" },
  READINESS: { label: "Préparation", hint: "Preuves exigées avant activation" },
  ACTIVATION: { label: "Activation", hint: "Activation technique" },
  REGISTRY: { label: "Registre", hint: "Inscription au cycle de vie des tenants" },
};

const STATUS_LABELS: Record<string, string> = {
  PENDING: "En attente",
  RUNNING: "En cours",
  WAITING: "En cours",
  DONE: "Terminée",
  SUCCEEDED: "Provisionné",
  FAILED: "Échec",
  CANCELLED: "Annulé",
};

const TONES: Record<string, "default" | "success" | "danger" | "info"> = {
  DONE: "success",
  SUCCEEDED: "success",
  FAILED: "danger",
  RUNNING: "info",
  WAITING: "info",
};

export function RunStatusBadge({ status }: { status: string }) {
  return <Badge tone={TONES[status] ?? "default"}>{STATUS_LABELS[status] ?? status}</Badge>;
}

export const isTerminalRun = (status: string) =>
  status === "SUCCEEDED" || status === "FAILED" || status === "CANCELLED";

export function formatRunDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "medium" });
}
