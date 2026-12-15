import { afterEach, describe, expect, it, vi } from "vitest";
import type { EdgeBootstrapPayload } from "@/types/edge";
import { clearBootstrapCache, readBootstrapCache, writeBootstrapCache } from "./bootstrap-cache";

const payload = { permissions: ["platform:read"] } as unknown as EdgeBootstrapPayload;

describe("console context cache", () => {
  afterEach(() => {
    clearBootstrapCache();
    vi.useRealTimers();
  });

  it("gives back the last context of this tab", () => {
    writeBootstrapCache(payload);
    expect(readBootstrapCache()?.data).toEqual(payload);
  });

  it("forgets it on sign-out", () => {
    writeBootstrapCache(payload);
    clearBootstrapCache();
    expect(readBootstrapCache()).toBeUndefined();
  });

  it("does not show a copy older than fifteen minutes", () => {
    vi.useFakeTimers();
    writeBootstrapCache(payload);
    vi.advanceTimersByTime(16 * 60_000);
    expect(readBootstrapCache()).toBeUndefined();
  });
});
