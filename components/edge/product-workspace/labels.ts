import type { WorkspaceLocale } from "@/lib/api/product-workspace";

export const LOCALE_LABELS: Record<WorkspaceLocale, string> = {
  fr: "Français",
  en: "Anglais",
  sw: "Swahili",
};
export const TONE_LABELS: Record<string, string> = {
  CANVAS: "Fond de page",
  SURFACE: "Surface douce",
  BRAND: "Couleur principale",
  INVERSE: "Fond sombre",
};
export const SPACING_LABELS: Record<string, string> = {
  COMPACT: "Serré",
  NORMAL: "Normal",
  SPACIOUS: "Aéré",
};
export const ORIGIN_LABELS: Record<string, string> = {
  REAL_CAPTURE: "Capture réelle du produit",
  PROTOTYPE: "Prototype (signalé au public)",
  PHOTO: "Photographie",
  ILLUSTRATION: "Illustration",
  BRAND: "Élément de marque",
};
export const SALES_MODE_LABELS: Record<string, { label: string; hint: string }> = {
  DIRECT: {
    label: "Souscription directe",
    hint: "Le client souscrit seul, si formule, prix et formulaire sont publiés.",
  },
  VALIDATION: {
    label: "Souscription avec validation",
    hint: "Le client dépose un dossier que votre équipe accepte.",
  },
  QUOTE: { label: "Devis", hint: "Le prix est établi pour chaque client." },
  ENTERPRISE: { label: "Entreprise", hint: "Vente accompagnée et contrat négocié." },
  SERVICE: { label: "Services", hint: "Installation, reprise de données, formation." },
};
export const POSTURE_LABELS: Record<string, string> = {
  SUBSCRIBE: "Souscription en ligne ouverte",
  APPLY: "Dépôt de dossier",
  QUOTE: "Demande de devis",
  CONTACT: "Prise de contact",
};
export const documentLabel = (d: {
  kind: string;
  key: string;
  content: unknown;
}) => {
  if (d.kind === "IDENTITY") return "Identité";
  if (d.kind === "SETTINGS") return "Marchés et vente";
  // Its title is the name of the product, which would not say which page it is.
  if (d.key === "home") return "Accueil du produit";
  const title = (d.content as { title?: Record<string, string> }).title ?? {};
  return title.fr ?? Object.values(title)[0] ?? d.key;
};

/** A product is online once its identity, its settings and its home page are. */
export const isEssential = (d: { kind: string; key: string }) =>
  d.kind !== "PAGE" || d.key === "home";
export const formatDate = (v: string) =>
  new Date(v).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });

export const FIELD_TYPE_LABELS: Record<string, string> = {
  short_text: "Texte court",
  long_text: "Texte long",
  email: "E-mail",
  phone: "Téléphone",
  country: "Pays",
  integer: "Nombre",
  boolean: "Case à cocher",
  select: "Choix unique",
  multiselect: "Choix multiples",
  date: "Date",
};
/** Status of a customer request, as the acquisition domain names it. */
export const REQUEST_STATUS: Record<
  string,
  { label: string; tone: "neutral" | "info" | "warning" | "success" | "danger" }
> = {
  DRAFT: { label: "Brouillon", tone: "neutral" },
  SUBMITTED: { label: "Nouvelle", tone: "warning" },
  IN_REVIEW: { label: "En examen", tone: "info" },
  UNDER_REVIEW: { label: "En examen", tone: "info" },
  INFORMATION_REQUIRED: { label: "Attend le client", tone: "neutral" },
  DOCUMENTS_PENDING: { label: "Attend le client", tone: "neutral" },
  INFORMATION_RECEIVED: { label: "Réponse reçue", tone: "warning" },
  QUALIFICATION_PENDING: { label: "Qualification en cours", tone: "info" },
  QUOTATION_PENDING: { label: "Devis à établir", tone: "warning" },
  QUALIFIED: { label: "Acceptée", tone: "success" },
  APPROVED: { label: "Acceptée", tone: "success" },
  ACCEPTED: { label: "Acceptée", tone: "success" },
  CHECKOUT_READY: { label: "Souscription à finaliser", tone: "info" },
  CHECKOUT_PENDING: { label: "Souscription à finaliser", tone: "info" },
  COMPLETED: { label: "Souscrite", tone: "success" },
  CONVERTED: { label: "Souscrite", tone: "success" },
  REJECTED: { label: "Refusée", tone: "danger" },
  DISQUALIFIED: { label: "Refusée", tone: "danger" },
  WITHDRAWN: { label: "Retirée", tone: "neutral" },
  EXPIRED: { label: "Expirée", tone: "neutral" },
};
export const DECISION_LABELS: Record<string, string> = {
  IN_REVIEW: "Prendre en examen",
  INFORMATION_REQUIRED: "Demander une précision",
  QUOTATION_PENDING: "Préparer un devis",
  APPROVED: "Accepter",
  REJECTED: "Refuser",
};
