"use client";

import type { ReactNode } from "react";
import {
  hasAnyEdgePermission,
  hasEdgePermission,
} from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";

/** UI-only hide — backend remains source of truth. */
export function EdgePermissionGate({
  permission,
  children,
  fallback = null,
  /** When permission is an array: "all" (default) requires every permission; "any" requires one. */
  match = "all",
}: {
  permission: string | string[];
  children: ReactNode;
  fallback?: ReactNode;
  match?: "all" | "any";
}) {
  const { permissions } = useEdgePlatform();
  const allowed =
    match === "any" && Array.isArray(permission)
      ? hasAnyEdgePermission(permissions, permission)
      : hasEdgePermission(permissions, permission);
  if (!allowed) {
    return <>{fallback}</>;
  }
  return <>{children}</>;
}
