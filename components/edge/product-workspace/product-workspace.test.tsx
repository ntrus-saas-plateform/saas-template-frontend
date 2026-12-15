/** @vitest-environment jsdom */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { WorkspaceDocument, WorkspaceOverview } from "@/lib/api/product-workspace";

const state = vi.hoisted(() => ({
  permissions: [] as string[],
  section: "pages",
  push: vi.fn(),
  api: {
    sectionLibrary: vi.fn(),
    overview: vi.fn(),
    saveDraft: vi.fn(),
    saveSeo: vi.fn(),
    act: vi.fn(),
    forms: vi.fn(),
    saveForm: vi.fn(),
    publishForm: vi.fn(),
    requests: vi.fn(),
    request: vi.fn(),
    decideRequest: vi.fn(),
  },
}));
vi.mock("@/lib/api/product-workspace", async (original) => ({
  ...(await original<typeof import("@/lib/api/product-workspace")>()),
  productWorkspaceApi: state.api,
}));
vi.mock("@/providers/edge-platform-provider", () => ({
  useEdgePlatform: () => ({
    activeVerticalId: "v1",
    permissions: state.permissions,
    isLoading: false,
  }),
}));
vi.mock("@/components/feedback/toast", () => ({ useToast: () => ({ push: state.push }) }));
vi.mock("@/components/edge/edge-context-mode-banner", () => ({
  EdgeContextModeBanner: () => null,
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/edge/workspace/product",
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(`section=${state.section}`),
}));

import { ProductWorkspaceModule } from "./product-workspace-module";
import { newSectionId } from "./pages-panel";

const can = (...rights: string[]) =>
  (state.permissions = rights.map((r) => `platform:product_workspace:${r}`));
const base = {
  revision: 3,
  status: "DRAFT",
  reviewNote: null,
  updatedAt: "2026-12-14T10:00:00Z",
  live: null,
  scheduled: null,
  issues: [],
} as const;
const palette = {
  canvas: "#ffffff",
  surface: "#f4f4f6",
  ink: "#101014",
  primary: "#5b2fd6",
  onPrimary: "#ffffff",
  accent: "#8052ff",
};
let id = 0;
/** A new document id each time: unsaved work is remembered per document. */
function overview(home: Partial<WorkspaceDocument> = {}): WorkspaceOverview {
  id += 1;
  return {
    workspace: {
      id: "w1",
      verticalId: "v1",
      verticalName: "Pharmacie",
      publicSlug: "okapi-pharma",
      status: "ACTIVE",
    },
    documents: [
      { ...base, id: `i${id}`, kind: "IDENTITY", key: "identity", content: {
        displayName: "Okapi Pharma", tagline: {}, summary: {}, palette,
        typography: "EDITORIAL", corners: "SOFT", pattern: "NONE",
        logoMediaId: null, coverMediaId: null,
      } },
      { ...base, id: `s${id}`, kind: "SETTINGS", key: "settings", content: {
        defaultLocale: "fr", locales: ["fr", "en"], markets: [], salesModes: ["QUOTE"],
      } },
      { ...base, id: `h${id}`, kind: "PAGE", key: "home", content: {
        title: { fr: "Accueil" }, showInNav: true, navOrder: 0,
        seo: { title: { fr: "Okapi Pharma" }, description: {}, noindex: false, imageMediaId: null },
        sections: [{
          id: "ouverture", type: "EDITORIAL_HERO", layout: "DEFAULT", tone: "CANVAS",
          spacing: "NORMAL", hidden: false, fields: { title: { fr: "Bonjour" } },
        }],
      }, ...home },
    ] as WorkspaceDocument[],
    media: [],
    catalog: { products: [], applications: [], plans: [], forms: [] },
    sales: { subscribable: false, mode: "CONTACT", reasons: ["Aucune formule publiée"] },
    platformIdentity: { palette, typography: "MODERN", corners: "SOFT", pattern: "NONE" },
    identityProvenance: {},
    readiness: [{
      id: "COMMERCIAL", label: "Offre commerciale", status: "MISSING",
      reasons: ["Aucune formule publiée"], href: "/edge/commercial",
    }],
  };
}
function open(data: WorkspaceOverview, section: string) {
  state.section = section;
  state.api.overview.mockResolvedValue(data);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ProductWorkspaceModule />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  // Missing from jsdom, used by the option list.
  Element.prototype.scrollIntoView = vi.fn();
  vi.clearAllMocks();
  state.api.sectionLibrary.mockResolvedValue({
    types: [{
      type: "EDITORIAL_HERO", label: "Hero éditorial", group: "Ouverture",
      description: "Grande accroche", layouts: [{ id: "DEFAULT", label: "Standard" }],
      fields: [{ key: "title", label: "Titre", type: "text", required: true, max: 120 }],
    }],
    tones: ["CANVAS", "SURFACE"],
    spacings: ["NORMAL"],
  });
});

describe("product workspace", () => {
  it("saves a page with the revision it was read at", async () => {
    can("read", "content");
    const data = overview();
    state.api.saveDraft.mockResolvedValue(data);
    open(data, "pages");
    fireEvent.change(await screen.findByLabelText(/^Titre/), { target: { value: "Salut" } });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
    await waitFor(() => expect(state.api.saveDraft).toHaveBeenCalledOnce());
    const [vertical, doc, revision, content] = state.api.saveDraft.mock.calls[0]!;
    expect([vertical, doc.key, revision]).toEqual(["v1", "home", 3]);
    expect(content.sections[0].fields.title).toEqual({ fr: "Salut" });
  });

  it("keeps the unsaved text when the server refuses it", async () => {
    can("read", "content");
    state.api.saveDraft.mockRejectedValue(new Error("Ce contenu a changé"));
    open(overview(), "pages");
    fireEvent.change(await screen.findByLabelText(/^Titre/), { target: { value: "Salut" } });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
    await waitFor(() =>
      expect(state.push).toHaveBeenCalledWith(
        expect.objectContaining({ tone: "danger", description: "Ce contenu a changé" }),
      ),
    );
    expect(screen.getByLabelText(/^Titre/)).toHaveValue("Salut");
  });

  it("is read only without a writing right", async () => {
    can("read");
    open(overview(), "pages");
    expect(await screen.findByText(/Lecture seule/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Titre/)).toBeDisabled();
  });

  it("sends only the SEO part for a person limited to SEO", async () => {
    can("read", "seo");
    const data = overview();
    state.api.saveSeo.mockResolvedValue(data);
    open(data, "pages");
    fireEvent.change(await screen.findByLabelText(/^Description/), {
      target: { value: "Gestion de pharmacie" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
    await waitFor(() => expect(state.api.saveSeo).toHaveBeenCalledOnce());
    expect(state.api.saveDraft).not.toHaveBeenCalled();
  });

  it("offers approval to approvers only, and never while a point is blocking", async () => {
    can("read", "content");
    const first = open(overview({ status: "IN_REVIEW" }), "publishing");
    await screen.findByText("En relecture");
    expect(screen.queryByRole("button", { name: "Approuver" })).toBeNull();
    first.unmount();

    can("read", "approve");
    open(
      overview({
        status: "IN_REVIEW",
        issues: [{ level: "ERROR", path: "1. Hero", message: "droits", byReviewer: true }],
      }),
      "publishing",
    );
    expect(await screen.findByRole("button", { name: "Approuver" })).toBeDisabled();
  });

  it("publishes the approved revision", async () => {
    can("read", "publish");
    const data = overview({ status: "APPROVED" });
    state.api.act.mockResolvedValue(data);
    open(data, "publishing");
    fireEvent.click(await screen.findByRole("button", { name: "Publier maintenant" }));
    await waitFor(() => expect(state.api.act).toHaveBeenCalledOnce());
    expect(state.api.act.mock.calls[0]!.slice(2)).toEqual(["publish", { revision: 3 }]);
  });

  it("explains why the product is not ready", async () => {
    can("read");
    open(overview(), "overview");
    const row = (await screen.findByText("Offre commerciale")).closest("li")!;
    expect(within(row).getByText("Aucune formule publiée")).toBeInTheDocument();
    expect(within(row).getByRole("link")).toHaveAttribute("href", "/edge/commercial");
  });

  it("does not load the product without the reading right", async () => {
    can();
    open(overview(), "overview");
    expect(await screen.findByText("Accès restreint")).toBeInTheDocument();
    expect(state.api.overview).not.toHaveBeenCalled();
  });

  it("gives each section its own identifier", () => {
    expect(newSectionId("FAQ", [{ id: "faq" }, { id: "faq-2" }])).toBe("faq-3");
  });

  const form = (issues: string[] = []) => {
    id += 1;
    return {
      id: `f${id}`, code: "okapi-pharma-demande", name: "Demande", versionNumber: 4,
      versionStatus: "DRAFT", issues, publication: null,
      content: {
        steps: [{ key: "contact", labels: { fr: "Contact" } }],
        fields: [
          { key: "email", type: "email", labels: { fr: "E-mail" }, help: {}, required: true, step: "contact" },
          { key: "chaine", type: "boolean", labels: { fr: "Réseau" }, help: {}, required: false, step: "contact" },
        ],
        intro: {}, consent: { fr: "J’accepte" },
      },
    };
  };

  it("adds a conditional question without touching the others", async () => {
    can("read", "forms");
    const f = form();
    state.api.forms.mockResolvedValue([f]);
    state.api.saveForm.mockResolvedValue([f]);
    open(overview(), "forms");
    fireEvent.click(await screen.findByRole("button", { name: /Ajouter une question/ }));
    fireEvent.change(screen.getByLabelText(/^Question/), { target: { value: "Nombre d’officines" } });
    const pick = (list: string, option: string) => {
      fireEvent.click(screen.getByLabelText(list));
      fireEvent.click(screen.getByRole("option", { name: option }));
    };
    pick("Afficher cette question", "Selon : Réseau");
    pick("Quand la réponse est", "Oui");
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
    await waitFor(() => expect(state.api.saveForm).toHaveBeenCalledOnce());
    const [, , version, content] = state.api.saveForm.mock.calls[0]!;
    expect(version).toBe(4);
    expect(content.fields.slice(0, 2)).toEqual(f.content.fields);
    expect(content.fields[2]).toMatchObject({
      key: "question1", step: "contact", labels: { fr: "Nombre d’officines" },
      condition: { op: "EQ", field: "chaine", value: true },
    });
  });

  it("keeps the questions a request needs and refuses to publish an incomplete form", async () => {
    can("read", "forms", "publish");
    state.api.forms.mockResolvedValue([form(["Titre manquant"])]);
    open(overview(), "forms");
    expect(await screen.findByRole("button", { name: "Publier" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Supprimer : E-mail" })).toBeNull();
    expect(screen.getByRole("button", { name: "Supprimer : Réseau" })).toBeEnabled();
  });

  it("asks the customer for information only with a message", async () => {
    can("read", "requests");
    state.permissions.push("platform:acquisition:review");
    state.api.requests.mockResolvedValue([{
      id: "r1", reference: "APP-1", status: "IN_REVIEW", companyName: "Démo", contactName: null,
      email: "a@example.com", planName: null, submittedAt: null, updatedAt: "2026-12-14T10:00:00Z",
    }]);
    const detail = {
      id: "r1", status: "IN_REVIEW", reason: null, decisions: ["INFORMATION_REQUIRED", "APPROVED"],
      answers: [{ key: "country", type: "country", label: "Pays", value: "CD" }],
    };
    state.api.request.mockResolvedValue(detail);
    state.api.decideRequest.mockResolvedValue(detail);
    open(overview(), "requests");
    fireEvent.click(await screen.findByRole("button", { name: "Ouvrir la demande APP-1" }));
    const ask = await screen.findByRole("button", { name: "Demander une précision" });
    expect(ask).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Message ou motif"), { target: { value: "Combien de dépôts ?" } });
    fireEvent.click(ask);
    await waitFor(() =>
      expect(state.api.decideRequest).toHaveBeenCalledWith(
        "v1", "r1", "INFORMATION_REQUIRED", "Combien de dépôts ?",
      ),
    );
  });

  it("hides personal data without the dedicated right", async () => {
    can("read");
    open(overview(), "requests");
    expect(await screen.findByText("Accès restreint")).toBeInTheDocument();
    expect(state.api.requests).not.toHaveBeenCalled();
  });
});
