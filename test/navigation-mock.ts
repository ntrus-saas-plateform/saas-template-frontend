import { act } from "@testing-library/react";
import { useSyncExternalStore } from "react";
import { vi } from "vitest";

/**
 * A `next/navigation` stand-in whose address is live: studio sections are opened from the sidebar,
 * which writes `?section=`, and the page re-renders like in the browser.
 *
 *   vi.mock("next/navigation", async () => (await import("@/test/navigation-mock")).navigationMock());
 *   openSection("requests");
 */
let search = new URLSearchParams();
let pathname = "/edge";
let params: Record<string, string> = {};
const listeners = new Set<() => void>();

function setSearch(next: URLSearchParams) {
  search = next;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function navigate(href: string) {
  const query = href.includes("?") ? href.slice(href.indexOf("?") + 1) : "";
  setSearch(new URLSearchParams(query));
}

export const routerSpies = {
  push: vi.fn(navigate),
  replace: vi.fn(navigate),
  back: vi.fn(),
  refresh: vi.fn(),
  prefetch: vi.fn(),
};

export function navigationMock(options: { pathname?: string; params?: Record<string, string> } = {}) {
  pathname = options.pathname ?? "/edge";
  params = options.params ?? {};
  return {
    useRouter: () => routerSpies,
    useSearchParams: () => useSyncExternalStore(subscribe, () => search, () => search),
    usePathname: () => pathname,
    useParams: () => params,
    redirect: vi.fn(),
    notFound: vi.fn(),
  };
}

/** Opens a studio section as the sidebar link does. */
export function openSection(id: string) {
  act(() => setSearch(new URLSearchParams({ section: id })));
}

/** Back to a bare address; call it in beforeEach. */
export function resetNavigation() {
  search = new URLSearchParams();
}
