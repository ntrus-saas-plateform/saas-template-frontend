/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { TenantDomain, TenantDomainsDetail } from "@/types/edge-tenant-domains";

const api = vi.hoisted(() => ({
  getTenantDomains: vi.fn(),
  addTenantDomain: vi.fn(),
  checkTenantDomain: vi.fn(),
  makeTenantDomainPrimary: vi.fn(),
  removeTenantDomain: vi.fn(),
  assignTenantSubdomain: vi.fn(),
}));
vi.mock("@/lib/api/edge", () => ({ EdgeApiError: class extends Error {}, edgeApi: api }));
vi.mock("@/providers/edge-platform-provider", () => ({
  useEdgePlatform: () => ({
    permissions: ["platform:tenant_domains:read", "platform:tenant_domains:operate"],
  }),
}));

import { TenantDomainsPanel } from "./tenant-domains-panel";

const domain = (patch: Partial<TenantDomain>): TenantDomain => ({
  id: "d1",
  productTenantId: "t1",
  hostname: "shop.okapi.app",
  kind: "SUBDOMAIN",
  status: "ACTIVE",
  isPrimary: true,
  providerHostnameStatus: null,
  providerTlsStatus: null,
  dnsStatus: "RESOLVED",
  dnsRecords: [],
  lastError: null,
  lastCheckedAt: null,
  activatedAt: null,
  createdAt: "2026-12-14T00:00:00Z",
  ...patch,
});
const detail = (patch: Partial<TenantDomainsDetail> = {}): TenantDomainsDetail => ({
  productTenantId: "t1",
  provisioned: true,
  maxCustomDomains: 1,
  organizations: [
    { id: "o1", name: "Siège", alias: "a", isPrimary: true, status: "READY" },
    { id: "o2", name: "Magasin Gombe", alias: "b", isPrimary: false, status: "READY" },
  ],
  domains: [domain({})],
  capabilities: { baseDomain: "okapi.app", customDomains: true, cnameTarget: "customers.okapi.app" },
  ...patch,
});

function show(data: TenantDomainsDetail) {
  api.getTenantDomains.mockResolvedValue({ data });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <TenantDomainsPanel tenantId="t1" />
    </QueryClientProvider>,
  );
}

describe("TenantDomainsPanel", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(cleanup);

  it("shows the same address on every organization of the tenant", async () => {
    show(detail());
    expect(await screen.findByText("Magasin Gombe")).toBeTruthy();
    // Once as the tenant's subdomain, once per organization.
    expect(screen.getAllByText("shop.okapi.app")).toHaveLength(3);
  });

  it("says custom domains are unavailable instead of offering a form", async () => {
    show(detail({ capabilities: { baseDomain: "okapi.app", customDomains: false, cnameTarget: null } }));
    expect(await screen.findByTestId("custom-domains-unavailable")).toBeTruthy();
    expect(screen.queryByLabelText("Domaine du client")).toBeNull();
  });

  it("adds a domain", async () => {
    api.addTenantDomain.mockResolvedValue({ data: {} });
    show(detail());
    fireEvent.change(await screen.findByLabelText("Domaine du client"), {
      target: { value: "erp.client.com" },
    });
    fireEvent.click(screen.getByText("Ajouter le domaine"));
    await waitFor(() => expect(api.addTenantDomain).toHaveBeenCalledWith("t1", "erp.client.com"));
  });

  it("lists the DNS records to publish while a domain is being validated", async () => {
    show(
      detail({
        domains: [
          domain({}),
          domain({
            id: "d2",
            hostname: "erp.client.com",
            kind: "CUSTOM",
            status: "PENDING",
            isPrimary: false,
            dnsRecords: [
              { type: "CNAME", name: "erp.client.com", value: "customers.okapi.app", purpose: "ROUTING" },
            ],
          }),
        ],
      }),
    );
    expect(await screen.findByText("customers.okapi.app")).toBeTruthy();
    expect(screen.getByText("Validation en cours")).toBeTruthy();
    expect(screen.getByText(/Limite atteinte/)).toBeTruthy();
  });
});
