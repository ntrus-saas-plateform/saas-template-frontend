/** P7 — Domains of a Product Tenant. Mirrors backend `tenant-domain.ts`. */
export type TenantDomainStatus =
  | "RESERVED"
  | "PENDING"
  | "ACTIVE"
  | "FAILED"
  | "REMOVING"
  | "REMOVED";

export type TenantDnsRecord = {
  type: string;
  name: string;
  value: string;
  purpose: "ROUTING" | "OWNERSHIP" | "CERTIFICATE";
};

export type TenantDomain = {
  id: string;
  productTenantId: string;
  hostname: string;
  kind: "SUBDOMAIN" | "CUSTOM";
  status: TenantDomainStatus;
  isPrimary: boolean;
  providerHostnameStatus: string | null;
  providerTlsStatus: string | null;
  dnsStatus: "UNKNOWN" | "RESOLVED" | "UNRESOLVED";
  dnsRecords: TenantDnsRecord[];
  lastError: string | null;
  lastCheckedAt: string | null;
  activatedAt: string | null;
  createdAt: string;
};

export type TenantDomainsDetail = {
  productTenantId: string;
  provisioned: boolean;
  maxCustomDomains: number;
  organizations: Array<{
    id: string;
    name: string;
    alias: string;
    isPrimary: boolean;
    status: string;
  }>;
  domains: TenantDomain[];
  capabilities: {
    baseDomain: string | null;
    customDomains: boolean;
    cnameTarget: string | null;
  };
};
