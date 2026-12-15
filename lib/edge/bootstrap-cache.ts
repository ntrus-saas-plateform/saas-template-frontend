import type { EdgeBootstrapPayload } from "@/types/edge";

/**
 * The console context (administrator, permissions, workspaces) kept for the life of the tab.
 * It lets the console draw at once on reload while a fresh copy loads; it never grants anything:
 * the backend checks every call, and the fresh copy replaces it within the same second.
 */
const KEY = "okapi-edge:bootstrap:v1";
/** Older than this, the copy is not shown: the console waits for the server instead. */
const MAX_AGE_MS = 15 * 60_000;

type Stored = { savedAt: number; data: EdgeBootstrapPayload };

export function readBootstrapCache(): Stored | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return undefined;
    const stored = JSON.parse(raw) as Stored;
    if (!stored?.data || Date.now() - stored.savedAt > MAX_AGE_MS) return undefined;
    return stored;
  } catch {
    return undefined;
  }
}

export function writeBootstrapCache(data: EdgeBootstrapPayload): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify({ savedAt: Date.now(), data }));
  } catch {
    // Storage full or blocked: the console simply waits for the server next time.
  }
}

export function clearBootstrapCache(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
