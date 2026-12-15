import { edgeRequest } from "@/lib/api/edge";

export const WORKSPACE_LOCALES = ["fr", "en", "sw"] as const;
export type WorkspaceLocale = (typeof WORKSPACE_LOCALES)[number];
export type Localized = Partial<Record<WorkspaceLocale, string>>;
export type Json = Record<string, unknown>;

export type SectionField = {
  key: string;
  label: string;
  type: "text" | "textarea" | "code" | "media" | "link" | "list";
  required?: boolean;
  max?: number;
  help?: string;
  item?: SectionField[];
  minItems?: number;
  maxItems?: number;
};
export type SectionType = {
  type: string;
  label: string;
  group: string;
  description: string;
  layouts: { id: string; label: string }[];
  fields: SectionField[];
  source?: "APPLICATIONS" | "PLANS";
};
export type SectionLibrary = {
  types: SectionType[];
  tones: string[];
  spacings: string[];
};

export type DocumentKind = "IDENTITY" | "SETTINGS" | "PAGE";
export type WorkspaceIssue = {
  level: "ERROR" | "WARNING";
  path: string;
  message: string;
  byReviewer?: true;
};
export type LiveVersion = {
  versionNumber: number;
  effectiveFrom: string;
  sourceRevision: number;
};
export type WorkspaceDocument<C = Json> = {
  id: string;
  kind: DocumentKind;
  key: string;
  content: C;
  revision: number;
  status: "DRAFT" | "IN_REVIEW" | "APPROVED";
  reviewNote: string | null;
  updatedAt: string;
  live: LiveVersion | null;
  scheduled: LiveVersion | null;
  issues: WorkspaceIssue[];
};
export type PageSection = {
  id: string;
  type: string;
  layout: string;
  tone: string;
  spacing: string;
  hidden: boolean;
  fields: Json;
};
export type PageContent = {
  title: Localized;
  showInNav: boolean;
  navOrder: number;
  seo: {
    title: Localized;
    description: Localized;
    noindex: boolean;
    imageMediaId: string | null;
  };
  sections: PageSection[];
};
export const PALETTE_KEYS = [
  "canvas",
  "surface",
  "ink",
  "primary",
  "onPrimary",
  "accent",
] as const;
export type Palette = Record<(typeof PALETTE_KEYS)[number], string>;
export type PlatformIdentity = {
  palette: Palette;
  typography: string;
  corners: string;
  pattern: string;
};
export type IdentityContent = PlatformIdentity & {
  displayName: string;
  tagline: Localized;
  summary: Localized;
  logoMediaId: string | null;
  coverMediaId: string | null;
};
export type SettingsContent = {
  defaultLocale: WorkspaceLocale;
  locales: WorkspaceLocale[];
  markets: string[];
  salesModes: string[];
  /** Countries sold differently from the product. */
  marketSales?: Record<string, string[]>;
};
export type WorkspaceMedia = {
  id: string;
  code: string;
  url: string;
  mimeType: string | null;
  alt: Localized;
  origin: string | null;
  verified: boolean;
  rights: string | null;
};
export type ReadinessDimension = {
  id: string;
  label: string;
  status: "READY" | "PARTIAL" | "MISSING";
  reasons: string[];
  href: string;
};
export type WorkspaceOverview = {
  workspace: {
    id: string;
    verticalId: string;
    verticalName: string;
    publicSlug: string;
    status: "ACTIVE" | "SUSPENDED" | "ARCHIVED";
  };
  documents: WorkspaceDocument[];
  media: WorkspaceMedia[];
  catalog: {
    products: {
      code: string;
      name: string;
      lifecycle: string;
      availability: string;
    }[];
    applications: {
      code: string;
      name: string;
      kind: string;
      description: string | null;
    }[];
    plans: {
      code: string;
      name: string;
      priceMode: string;
      prices: {
        currency: string;
        amount: string;
        billingFrequency: string | null;
      }[];
    }[];
    forms: { slug: string; name: string }[];
  };
  sales: {
    subscribable: boolean;
    mode: "SUBSCRIBE" | "APPLY" | "QUOTE" | "CONTACT";
    reasons: string[];
  };
  salesByMarket?: Record<
    string,
    { mode: "SUBSCRIBE" | "APPLY" | "QUOTE" | "CONTACT"; provenance: "PRODUCT" | "MARKET" }
  >;
  platformIdentity: PlatformIdentity;
  identityProvenance: Record<string, "PLATFORM" | "PRODUCT">;
  readiness: ReadinessDimension[];
};
export type DocumentVersion = {
  id: string;
  versionNumber: number;
  effectiveFrom: string;
  restoredFrom: number | null;
  withdrawnAt: string | null;
  createdAt: string;
  changesToDraft: { path: string; before: unknown; after: unknown }[];
};
export type WorkspaceEvent = {
  id: string;
  eventType: string;
  actorId: string | null;
  details: Json;
  createdAt: string;
};

export const FORM_FIELD_TYPES = [
  "short_text",
  "long_text",
  "email",
  "phone",
  "country",
  "integer",
  "boolean",
  "select",
  "multiselect",
  "date",
] as const;
/** The platform opens a request with these answers: they cannot be removed. */
export const IDENTITY_FIELDS = ["email", "contactName", "companyName"];
export type FormCondition =
  | { op: "EQ"; field: string; value: string | boolean }
  | { op: "EXISTS"; field: string };
export type FormField = {
  key: string;
  type: (typeof FORM_FIELD_TYPES)[number];
  labels: Localized;
  help: Localized;
  required: boolean;
  step: string;
  options?: { value: string; labels: Localized }[];
  min?: number;
  max?: number;
  maxLength?: number;
  condition?: FormCondition | { op: "NEQ" | "IN" | "AND" | "OR" };
};
export type FormContent = {
  steps: { key: string; labels: Localized }[];
  fields: FormField[];
  intro: Localized;
  consent: Localized;
};
export type ProductForm = {
  id: string;
  code: string;
  name: string;
  versionNumber: number;
  versionStatus: string;
  content: FormContent;
  issues: string[];
  publication: {
    publicSlug: string;
    status: string;
    versionNumber: number;
    publishedAt: string;
  } | null;
};
export type CustomerRequest = {
  id: string;
  reference: string;
  status: string;
  companyName: string | null;
  contactName: string | null;
  email: string;
  planName: string | null;
  submittedAt: string | null;
  updatedAt: string;
};
export type CustomerRequestDetail = {
  id: string;
  status: string;
  reason: string | null;
  answers: { key: string; type: string; label: string; value: unknown }[];
  decisions: string[];
};

const ROOT = "/api/edge-backend/product-workspaces";
const send = async <T>(method: string, path: string, body?: unknown) =>
  (
    await edgeRequest<T>(`${ROOT}${path}`, {
      method,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })
  ).data;
type DocRef = Pick<WorkspaceDocument, "kind" | "key">;

/** Every change returns the whole overview, so that issues and readiness stay in step. */
export const productWorkspaceApi = {
  sectionLibrary: () => send<SectionLibrary>("GET", "/section-types"),
  overview: (id: string) => send<WorkspaceOverview>("GET", `/${id}`),
  activity: (id: string) => send<WorkspaceEvent[]>("GET", `/${id}/activity`),
  update: (id: string, body: { publicSlug?: string; status?: string }) =>
    send<WorkspaceOverview>("PATCH", `/${id}`, body),
  createPage: (
    id: string,
    body: { key: string; title: Localized; copyFrom?: string },
  ) => send<{ key: string }>("POST", `/${id}/pages`, body),
  archivePage: (id: string, key: string) =>
    send<unknown>("DELETE", `/${id}/pages/${key}`),
  saveDraft: (id: string, doc: DocRef, revision: number, content: unknown) =>
    send<WorkspaceOverview>(
      "PUT",
      `/${id}/documents/${doc.kind}/${doc.key}/draft`,
      { revision, content },
    ),
  saveSeo: (id: string, key: string, revision: number, seo: unknown) =>
    send<WorkspaceOverview>("PUT", `/${id}/pages/${key}/seo`, { revision, seo }),
  act: (
    id: string,
    doc: DocRef,
    action: "submit" | "review" | "publish" | "withdraw",
    body: Json,
  ) =>
    send<WorkspaceOverview>(
      "POST",
      `/${id}/documents/${doc.kind}/${doc.key}/${action}`,
      body,
    ),
  versions: (id: string, doc: DocRef) =>
    send<DocumentVersion[]>(
      "GET",
      `/${id}/documents/${doc.kind}/${doc.key}/versions`,
    ),
  restore: (id: string, doc: DocRef, version: number) =>
    send<WorkspaceOverview>(
      "POST",
      `/${id}/documents/${doc.kind}/${doc.key}/versions/${version}/restore`,
    ),
  uploadMedia: (id: string, body: Json) =>
    send<WorkspaceMedia>("POST", `/${id}/media/upload`, body),
  registerMedia: (id: string, body: Json) =>
    send<WorkspaceMedia>("POST", `/${id}/media`, body),
  updateMedia: (id: string, mediaId: string, body: Json) =>
    send<WorkspaceMedia>("PATCH", `/${id}/media/${mediaId}`, body),
  archiveMedia: (id: string, mediaId: string) =>
    send<unknown>("DELETE", `/${id}/media/${mediaId}`),
  forms: (id: string) => send<ProductForm[]>("GET", `/${id}/forms`),
  createForm: (id: string, body: { key: string; name: string }) =>
    send<{ id: string }>("POST", `/${id}/forms`, body),
  saveForm: (id: string, formId: string, versionNumber: number, content: FormContent) =>
    send<ProductForm[]>("PUT", `/${id}/forms/${formId}`, { versionNumber, content }),
  publishForm: (id: string, formId: string, versionNumber: number) =>
    send<ProductForm[]>("POST", `/${id}/forms/${formId}/publish`, { versionNumber }),
  withdrawForm: (id: string, formId: string) =>
    send<ProductForm[]>("POST", `/${id}/forms/${formId}/withdraw`),
  requests: (id: string) => send<CustomerRequest[]>("GET", `/${id}/requests`),
  request: (id: string, requestId: string) =>
    send<CustomerRequestDetail>("GET", `/${id}/requests/${requestId}`),
  decideRequest: (id: string, requestId: string, decision: string, reason: string) =>
    send<CustomerRequestDetail & { emailed: boolean }>("POST", `/${id}/requests/${requestId}/decision`, {
      decision,
      reason,
    }),
  renewRequestLink: (id: string, requestId: string) =>
    send<{ token: string; locale: string }>("POST", `/${id}/requests/${requestId}/link`),
  preview: (id: string, hours: number) =>
    send<{ token: string; expiresAt: string }>("POST", `/${id}/previews`, {
      hours,
    }),
};

const SITE_URL = (
  process.env.NEXT_PUBLIC_EDGE_SITE_URL ?? "http://localhost:3002"
).replace(/\/$/, "");
export const siteUrl = (path: string) => `${SITE_URL}${path}`;

/** Uploads go through the console proxy; files of the site come from the site. */
export function consoleMediaUrl(url: string): string {
  const uploaded = "/api/edge/site/public/assets/";
  if (url.startsWith(uploaded)) {
    return `/api/edge-backend/site/public/assets/${url.slice(uploaded.length)}`;
  }
  return url.startsWith("/") ? siteUrl(url) : url;
}
