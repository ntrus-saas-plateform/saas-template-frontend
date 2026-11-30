/**
 * Typed notification destinations for operational alerts (UX00-TOP-001 / UX01-21).
 * Uses fields present on OperationalAlertRecord — never invents resources.
 */

export type AlertDeepLinkInput = {
  id: string;
  incidentId?: string | null;
  serviceId?: string | null;
};

/**
 * Prefer incident detail when linked; otherwise alert tab deep-link.
 */
export function resolveOperationalAlertHref(alert: AlertDeepLinkInput): string {
  const id = alert.id?.trim();
  if (alert.incidentId?.trim()) {
    return `/edge/operations?incident=${encodeURIComponent(alert.incidentId.trim())}`;
  }
  if (id) {
    return `/edge/operations?alert=${encodeURIComponent(id)}`;
  }
  return "/edge/operations";
}
