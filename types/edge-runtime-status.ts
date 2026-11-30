/** Live runtime status report — mirrors `edge/platform/runtime-status` (CP). */

export type BusinessBackendRuntimeStatus = {
  configured: boolean;
  url: string | null;
  /** Transport-level reachability (an HTTP response was received). */
  reachable: boolean;
  status: "UP" | "DEGRADED" | "DOWN" | "UNCONFIGURED";
  httpStatus: number | null;
  latencyMs: number | null;
  detail: string | null;
  checkedAt: string;
};

export type VerticalRuntimeStatus = {
  id: string;
  code: string;
  displayName: string;
  lifecycleStatus: string;
  /** True only when BB answered 200 for this vertical's runtime tenant. */
  reachable: boolean;
  /** ACTIVE | READY | NOT_FOUND | NO_RUNTIME | BB_UNREACHABLE | HTTP_xxx … */
  state: string;
  detail: string | null;
  tenantRef: string | null;
  latencyMs: number | null;
  checkedAt: string;
};

export type RuntimeStatusReport = {
  businessBackend: BusinessBackendRuntimeStatus;
  verticals: VerticalRuntimeStatus[];
  checkedAt: string;
};
