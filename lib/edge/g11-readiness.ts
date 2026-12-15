/**
 * G11 commercial-presentability badge — driven by commercialAvailability + metadata.
 * Never invent PASS from product code hardcodes.
 */

export type G11Badge = {
  label: string;
  tone: "pass" | "partial" | "blocked" | "unknown";
};

export type G11BadgeUiTone = "success" | "warning" | "danger" | "default";

export function g11BadgeUiTone(tone: G11Badge["tone"]): G11BadgeUiTone {
  switch (tone) {
    case "pass":
      return "success";
    case "partial":
      return "warning";
    case "blocked":
      return "danger";
    default:
      return "default";
  }
}

export function g11BadgeFromProduct(input: {
  code?: string | null;
  commercialAvailability?: string | null;
  metadata?: Record<string, unknown> | null;
}): G11Badge {
  const avail = (input.commercialAvailability ?? "").toUpperCase();
  const meta = input.metadata ?? {};
  const roadmap = String(meta.rgomRoadmapStatus ?? meta.g11 ?? "").toUpperCase();
  const g11Pass = String(meta.g11LegalGate ?? meta.g11Pass ?? "").toUpperCase();

  // Explicit backend/metadata gate only — never invent from product code.
  if (avail === "AVAILABLE" && (g11Pass === "PASS" || g11Pass === "TRUE" || g11Pass === "1")) {
    return { label: "G11 PASS (passage légal enregistré)", tone: "pass" };
  }
  if (avail === "AVAILABLE") {
    return {
      label: "Commercialement AVAILABLE — passage légal G11 non enregistré",
      tone: "partial",
    };
  }
  if (avail === "INTERNAL_ONLY" || roadmap === "PLANNED" || roadmap.includes("PARTIAL")) {
    return { label: "G11 PARTIAL — INTERNAL_ONLY", tone: "partial" };
  }
  if (avail === "CONTROLLED_ROLLOUT" || avail === "BETA") {
    return { label: avail === "BETA" ? "Bêta" : "Déploiement contrôlé", tone: "partial" };
  }
  if (avail === "UNAVAILABLE" || avail === "DEPRECATED") {
    return { label: "Non vendable", tone: "blocked" };
  }
  return { label: "G11 inconnu", tone: "unknown" };
}
