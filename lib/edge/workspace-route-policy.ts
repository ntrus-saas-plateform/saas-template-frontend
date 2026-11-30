/**
 * After a workspace switch, keep the URL only when it is context-compatible.
 * Resource detail pages (UUID) are not portable across verticals. UX00-CTX-004
 *
 * Prefixed deep links `/edge/workspaces/[verticalId]/…` are supported as
 * aliases (UX-01 D-03 phased) — they resolve then redirect to flat `/edge/…`.
 */

const UUID_IN_PATH =
  /\/[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}(?:\/|$)/i;

const WORKSPACE_PREFIX =
  /^\/edge\/workspaces\/([^/]+)(?:\/(.*))?$/i;

/** Global-only destinations — never under a workspace prefix as "management". */
const GLOBAL_ONLY_FIRST_SEGMENTS = new Set([
  "administrators",
  "security",
  "login",
  "backends",
]);

export function isVerticalProductsPath(pathname: string): boolean {
  return /^\/edge\/verticals\/[^/]+\/products(?:\/|$)/.test(pathname);
}

export function isWorkspaceCompatiblePath(pathname: string): boolean {
  if (!pathname.startsWith("/edge")) return true;
  if (pathname === "/edge" || pathname === "/edge/login") return true;
  // Prefixed aliases must be checked before `/edge/workspace` (prefix collision).
  if (pathname.startsWith("/edge/workspaces/")) return false;
  if (
    pathname === "/edge/workspace" ||
    pathname.startsWith("/edge/workspace/")
  ) {
    return true;
  }
  // Caller rewrites products to the new vertical id.
  if (isVerticalProductsPath(pathname)) return false;
  if (UUID_IN_PATH.test(pathname)) return false;
  return true;
}

export function workspaceSwitchLandingPath(): string {
  return "/edge/workspace";
}

export function parseWorkspacePrefixedPath(pathname: string): {
  verticalId: string;
  restPath: string;
} | null {
  const m = pathname.match(WORKSPACE_PREFIX);
  if (!m?.[1]) return null;
  const rest = (m[2] ?? "").replace(/^\/+|\/+$/g, "");
  return {
    verticalId: m[1],
    restPath: rest ? `/edge/${rest}` : "/edge/workspace",
  };
}

/**
 * Map a prefixed deep link onto the flat App Router path after context switch.
 */
export function resolveWorkspacePrefixedTarget(
  verticalId: string,
  slug: string[] | undefined,
): string {
  if (!slug?.length) return "/edge/workspace";
  const first = slug[0]!;
  if (GLOBAL_ONLY_FIRST_SEGMENTS.has(first)) {
    return `/edge/${slug.join("/")}`;
  }
  if (first === "products") {
    return `/edge/verticals/${verticalId}/products`;
  }
  if (first === "overview" || first === "home") {
    return "/edge/workspace";
  }
  if (first === "configuration") {
    return "/edge/workspace/configuration";
  }
  if (first === "administration") {
    return "/edge/workspace/administration";
  }
  return `/edge/${slug.join("/")}`;
}

/** Build a shareable prefixed URL for the current flat path (optional). */
export function toWorkspacePrefixedPath(
  verticalId: string,
  flatPathname: string,
): string | null {
  if (!verticalId || !flatPathname.startsWith("/edge")) return null;
  if (flatPathname === "/edge" || flatPathname === "/edge/login") return null;
  if (flatPathname.startsWith("/edge/workspaces/")) return flatPathname;
  if (
    flatPathname === "/edge/workspace" ||
    flatPathname.startsWith("/edge/workspace/")
  ) {
    const rest = flatPathname.slice("/edge/workspace".length).replace(/^\//, "");
    return rest
      ? `/edge/workspaces/${verticalId}/${rest}`
      : `/edge/workspaces/${verticalId}`;
  }
  const products = flatPathname.match(
    /^\/edge\/verticals\/[^/]+\/products(\/.*)?$/,
  );
  if (products) {
    return `/edge/workspaces/${verticalId}/products${products[1] ?? ""}`;
  }
  const rest = flatPathname.slice("/edge/".length);
  const first = rest.split("/")[0] ?? "";
  if (GLOBAL_ONLY_FIRST_SEGMENTS.has(first)) return null;
  return `/edge/workspaces/${verticalId}/${rest}`;
}
