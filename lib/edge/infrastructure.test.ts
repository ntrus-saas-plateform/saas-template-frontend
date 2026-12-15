import { describe, expect, it } from "vitest";
import { unwrapInfraList } from "./infrastructure";

describe("unwrapInfraList", () => {
  it("reads a list still wrapped in the API response", () => {
    const response = { data: { items: [{ id: "p1" }], total: 1 }, pagination: undefined };
    expect(unwrapInfraList(response)).toEqual({ items: [{ id: "p1" }], total: 1 });
  });

  it("never returns something that is not a list", () => {
    expect(unwrapInfraList({ data: { items: { id: "p1" } } }).items).toEqual([]);
    expect(unwrapInfraList(null).items).toEqual([]);
  });
});
