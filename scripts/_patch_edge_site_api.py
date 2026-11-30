# -*- coding: utf-8 -*-
from pathlib import Path

edge = Path(r"E:\whatif\saas-template-frontend\lib\api\edge.ts")
et = edge.read_text(encoding="utf-8")
if 'site: {' in et and '/api/edge-backend/site/settings' in et:
    print("site API already present")
    raise SystemExit(0)

SITE_BLOCK = r'''
  // --- Site CMS (corporate adge-site) ---
  site: {
    getSettings: () => edgeRequest("/api/edge-backend/site/settings"),

    upsertSettings: (body: Record<string, unknown>) =>
      edgeRequest("/api/edge-backend/site/settings", {
        method: "PUT",
        body: JSON.stringify(body),
      }),

    listNav: (opts?: { publicationStatus?: string }) =>
      edgeRequest(
        `/api/edge-backend/site/nav${toQuery({
          publicationStatus: opts?.publicationStatus,
        })}`,
      ),

    upsertNav: (body: Record<string, unknown>) =>
      edgeRequest("/api/edge-backend/site/nav", {
        method: "POST",
        body: JSON.stringify(body),
      }),

    deleteNav: (id: string) =>
      edgeRequest(`/api/edge-backend/site/nav/${id}`, { method: "DELETE" }),

    listPages: (opts?: { publicationStatus?: string }) =>
      edgeRequest(
        `/api/edge-backend/site/pages${toQuery({
          publicationStatus: opts?.publicationStatus,
        })}`,
      ),

    getPage: (pageKey: string) =>
      edgeRequest(
        `/api/edge-backend/site/pages/${encodeURIComponent(pageKey)}`,
      ),

    upsertPage: (body: Record<string, unknown>) =>
      edgeRequest("/api/edge-backend/site/pages", {
        method: "PUT",
        body: JSON.stringify(body),
      }),

    listProducts: (opts?: { publicationStatus?: string }) =>
      edgeRequest(
        `/api/edge-backend/site/products${toQuery({
          publicationStatus: opts?.publicationStatus,
        })}`,
      ),

    getProduct: (slug: string) =>
      edgeRequest(
        `/api/edge-backend/site/products/${encodeURIComponent(slug)}`,
      ),

    upsertProduct: (body: Record<string, unknown>) =>
      edgeRequest("/api/edge-backend/site/products", {
        method: "PUT",
        body: JSON.stringify(body),
      }),

    listIndustries: (opts?: { publicationStatus?: string }) =>
      edgeRequest(
        `/api/edge-backend/site/industries${toQuery({
          publicationStatus: opts?.publicationStatus,
        })}`,
      ),

    upsertIndustry: (body: Record<string, unknown>) =>
      edgeRequest("/api/edge-backend/site/industries", {
        method: "PUT",
        body: JSON.stringify(body),
      }),

    listSegments: (opts?: { publicationStatus?: string }) =>
      edgeRequest(
        `/api/edge-backend/site/segments${toQuery({
          publicationStatus: opts?.publicationStatus,
        })}`,
      ),

    upsertSegment: (body: Record<string, unknown>) =>
      edgeRequest("/api/edge-backend/site/segments", {
        method: "PUT",
        body: JSON.stringify(body),
      }),

    listSolutions: (opts?: { publicationStatus?: string }) =>
      edgeRequest(
        `/api/edge-backend/site/solutions${toQuery({
          publicationStatus: opts?.publicationStatus,
        })}`,
      ),

    upsertSolution: (body: Record<string, unknown>) =>
      edgeRequest("/api/edge-backend/site/solutions", {
        method: "PUT",
        body: JSON.stringify(body),
      }),

    listCapabilities: (opts?: {
      publicationStatus?: string;
      productSlug?: string;
    }) =>
      edgeRequest(
        `/api/edge-backend/site/capabilities${toQuery({
          publicationStatus: opts?.publicationStatus,
          productSlug: opts?.productSlug,
        })}`,
      ),

    upsertCapability: (body: Record<string, unknown>) =>
      edgeRequest("/api/edge-backend/site/capabilities", {
        method: "PUT",
        body: JSON.stringify(body),
      }),

    listResourceCategories: (opts?: { publicationStatus?: string }) =>
      edgeRequest(
        `/api/edge-backend/site/resource-categories${toQuery({
          publicationStatus: opts?.publicationStatus,
        })}`,
      ),

    upsertResourceCategory: (body: Record<string, unknown>) =>
      edgeRequest("/api/edge-backend/site/resource-categories", {
        method: "PUT",
        body: JSON.stringify(body),
      }),

    listResources: (opts?: {
      publicationStatus?: string;
      productSlug?: string;
    }) =>
      edgeRequest(
        `/api/edge-backend/site/resources${toQuery({
          publicationStatus: opts?.publicationStatus,
          productSlug: opts?.productSlug,
        })}`,
      ),

    getResource: (slug: string) =>
      edgeRequest(
        `/api/edge-backend/site/resources/${encodeURIComponent(slug)}`,
      ),

    upsertResource: (body: Record<string, unknown>) =>
      edgeRequest("/api/edge-backend/site/resources", {
        method: "PUT",
        body: JSON.stringify(body),
      }),

    listPlanPresentations: (opts?: {
      publicationStatus?: string;
      productSlug?: string;
    }) =>
      edgeRequest(
        `/api/edge-backend/site/plan-presentations${toQuery({
          publicationStatus: opts?.publicationStatus,
          productSlug: opts?.productSlug,
        })}`,
      ),

    upsertPlanPresentation: (body: Record<string, unknown>) =>
      edgeRequest("/api/edge-backend/site/plan-presentations", {
        method: "PUT",
        body: JSON.stringify(body),
      }),

    getPricingCopy: (productSlug: string) =>
      edgeRequest(
        `/api/edge-backend/site/pricing/${encodeURIComponent(productSlug)}`,
      ),

    upsertPricingCopy: (
      productSlug: string,
      body: Record<string, unknown>,
    ) =>
      edgeRequest(
        `/api/edge-backend/site/pricing/${encodeURIComponent(productSlug)}`,
        {
          method: "PUT",
          body: JSON.stringify(body),
        },
      ),

    listMedia: (opts?: {
      publicationStatus?: string;
      productSlug?: string;
    }) =>
      edgeRequest(
        `/api/edge-backend/site/media${toQuery({
          publicationStatus: opts?.publicationStatus,
          productSlug: opts?.productSlug,
        })}`,
      ),

    upsertMedia: (body: Record<string, unknown>) =>
      edgeRequest("/api/edge-backend/site/media", {
        method: "PUT",
        body: JSON.stringify(body),
      }),

    deleteMedia: (id: string) =>
      edgeRequest(`/api/edge-backend/site/media/${id}`, { method: "DELETE" }),

    listLeads: (opts?: { status?: string }) =>
      edgeRequest(
        `/api/edge-backend/site/leads${toQuery({ status: opts?.status })}`,
      ),

    updateLeadStatus: (id: string, status: string) =>
      edgeRequest(`/api/edge-backend/site/leads/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),

    seed: (body: Record<string, unknown>) =>
      edgeRequest("/api/edge-backend/site/seed", {
        method: "POST",
        body: JSON.stringify(body),
      }),

    transition: (entityType: string, idOrKey: string, status: string) =>
      edgeRequest(
        `/api/edge-backend/site/${encodeURIComponent(entityType)}/${encodeURIComponent(idOrKey)}/transition`,
        {
          method: "POST",
          body: JSON.stringify({ status }),
        },
      ),
  },

'''

sales_marker = "  // --- P4 Sales ---"
if sales_marker not in et:
    raise SystemExit("P4 Sales marker not found")
edge.write_text(et.replace(sales_marker, SITE_BLOCK + sales_marker, 1), encoding="utf-8")
print("edge.ts site API ok")
