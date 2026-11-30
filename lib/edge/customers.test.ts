import { describe, expect, it } from "vitest";
import {
  accountDisplayName,
  accountStatusTone,
  accountsFiltersFromSavedView,
  accountsToCsv,
  nextAccountStatuses,
  summarizeBulkAssign,
  unwrapAccountList,
  unwrapAccount,
  unwrapAdministrators,
  unwrapExportJob,
} from "./customers";

describe("customers helpers", () => {
  it("prefers trade name for display", () => {
    expect(
      accountDisplayName({ legalName: "Acme SAS", tradeName: "Acme Pharma" }),
    ).toBe("Acme Pharma");
    expect(
      accountDisplayName({ legalName: "Acme SAS", tradeName: null }),
    ).toBe("Acme SAS");
  });

  it("maps status tones without inventing success for prospects", () => {
    expect(accountStatusTone("ACTIVE_CUSTOMER")).toBe("success");
    expect(accountStatusTone("PROSPECT")).toBe("info");
    expect(accountStatusTone("INACTIVE")).toBe("warning");
  });

  it("unwraps paginated account lists", () => {
    const { items, total } = unwrapAccountList({
      items: [{ id: "a1", legalName: "A" }],
      total: 12,
    });
    expect(items).toHaveLength(1);
    expect(total).toBe(12);
  });

  it("unwraps nested account detail", () => {
    expect(unwrapAccount({ data: { id: "x", legalName: "X" } })?.id).toBe("x");
    expect(unwrapAccount({ id: "y", legalName: "Y" })?.id).toBe("y");
  });

  it("exposes lifecycle transitions without merging subscription semantics", () => {
    expect(nextAccountStatuses("PROSPECT")).toContain("QUALIFIED");
    expect(nextAccountStatuses("ARCHIVED")).toEqual([]);
  });

  it("applies saved-view filters without inventing values", () => {
    expect(
      accountsFiltersFromSavedView({
        id: "v1",
        name: "Unassigned prospects",
        scope: "PERSONAL",
        entityType: "ACCOUNT",
        filters: { status: "PROSPECT", unassignedOnly: true, q: "pharma" },
      }),
    ).toEqual({
      q: "pharma",
      status: "PROSPECT",
      unassignedOnly: true,
      ownerAdministratorId: "",
    });
  });

  it("summarizes bulk assign per-record outcomes", () => {
    expect(
      summarizeBulkAssign([
        { accountId: "a", ok: true },
        { accountId: "b", ok: false, error: "denied" },
        { accountId: "c", ok: true },
      ]),
    ).toEqual({ ok: 2, failed: 1 });
  });

  it("builds CSV without fabricating rows", () => {
    const csv = accountsToCsv([
      {
        id: "1",
        accountNumber: "A-1",
        legalName: 'Acme, "SAS"',
        tradeName: null,
        accountType: "BUSINESS_ORGANIZATION",
        status: "PROSPECT",
        country: "FR",
        region: null,
        city: null,
        addressLine1: null,
        industry: null,
        companySize: null,
        website: null,
        legalIdentifier: null,
        legalIdentifierType: null,
        emailDomainNormalized: null,
        phoneNormalized: null,
        parentAccountId: null,
        ownerAdministratorId: null,
        teamId: null,
        primaryProductId: null,
        verticalId: "v1",
        createdAt: "2026-01-01",
        updatedAt: "2026-01-02",
      },
    ]);
    expect(csv.split("\n")).toHaveLength(2);
    expect(csv).toContain('"Acme, ""SAS"""');
    expect(csv).toContain("v1");
  });

  it("unwraps export job denial honestly", () => {
    const job = unwrapExportJob({
      status: "DENIED",
      rowCount: 0,
      denialReason: "Missing sales export/read permission",
      payload: [],
    });
    expect(job.status).toBe("DENIED");
    expect(job.denialReason).toMatch(/permission/i);
  });

  it("unwraps administrator picker options", () => {
    expect(
      unwrapAdministrators({
        data: [{ id: "adm-1", displayName: "Ada", email: "ada@x.com" }],
      }),
    ).toEqual([{ id: "adm-1", label: "Ada" }]);
  });
});
