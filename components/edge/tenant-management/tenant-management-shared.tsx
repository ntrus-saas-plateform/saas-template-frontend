"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { fieldControlClass } from "@/components/ui/field-control";
import { badgeToneFromStatus } from "@/lib/design-system/status";
import { formatNumber } from "@/lib/design-system/format";

/** @deprecated Prefer badgeToneFromStatus / StatusBadge — kept for module call sites */
export function statusTone(
  status: string | undefined,
): "default" | "success" | "warning" | "danger" | "info" {
  return badgeToneFromStatus(status);
}

export function DomainStatusBadge({
  status,
  label,
}: {
  status?: string | null;
  label?: string;
}) {
  const badge = badgeToneFromStatus(status);
  const tone = badge === "default" ? "neutral" : badge;
  return <StatusBadge tone={tone} label={label ?? status ?? "—"} />;
}

export function formatWhen(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("fr-FR");
  } catch {
    return iso;
  }
}

export function newIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}`;
}

export function ProjectionEmpty({ label }: { label: string }) {
  return (
    <p className="type-sm text-[var(--text-muted)]" data-testid="tm-projection-empty">
      {label} — UNAVAILABLE (pas de projection API)
    </p>
  );
}

type GovernanceRow = {
  id: string;
  tenantRegistryId: string;
  productTenantId: string;
  status: string;
  createdAt: string;
  title: string;
  subtitle?: string;
  body?: string;
};

export function GovernanceQueueList({
  rows,
  canApprove,
  pendingStatuses,
  onApprove,
  onReject,
  approvePending,
  testIdPrefix,
}: {
  rows: GovernanceRow[];
  canApprove: boolean;
  pendingStatuses: string[];
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  approvePending: boolean;
  testIdPrefix: string;
}) {
  return (
    <div className="flex flex-col gap-[var(--space-3)]" data-testid={`${testIdPrefix}-list`}>
      {rows.map((r) => {
        const showActions =
          canApprove && pendingStatuses.includes(r.status.toUpperCase());
        return (
          <Card key={r.id}>
            <CardBody className="flex flex-col gap-[var(--space-2)] md:flex-row md:items-center md:justify-between">
              <div>
                <p className="font-medium">
                  {r.title}{" "}
                  <DomainStatusBadge status={r.status} />
                </p>
                <p className="type-xs text-[var(--text-muted)]">
                  Locataire{" "}
                  <Link
                    href={`/edge/tenants/${r.tenantRegistryId}`}
                    className="text-[var(--primary)]"
                  >
                    {r.productTenantId}
                  </Link>
                  {r.subtitle ? ` · ${r.subtitle}` : null} · {formatWhen(r.createdAt)}
                </p>
                {r.body ? <p className="type-sm">{r.body}</p> : null}
              </div>
              {showActions ? (
                <div className="flex flex-wrap gap-[var(--space-2)]">
                  <Button
                    type="button"
                    size="sm"
                    disabled={approvePending}
                    onClick={() => onApprove(r.id)}
                    data-testid={`${testIdPrefix}-approve-${r.id}`}
                  >
                    Approuver
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => onReject(r.id)}
                  >
                    Rejeter
                  </Button>
                </div>
              ) : null}
            </CardBody>
          </Card>
        );
      })}
    </div>
  );
}

export function RejectReasonCard({
  title,
  rejectId,
  rejectReason,
  setRejectReason,
  onConfirm,
  onCancel,
  pending,
  testId,
}: {
  title: string;
  rejectId: string;
  rejectReason: string;
  setRejectReason: (v: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
  pending: boolean;
  testId?: string;
}) {
  if (!rejectId) return null;
  return (
    <Card data-testid={testId}>
      <CardBody className="flex flex-col gap-[var(--space-2)]">
        <p className="font-medium">{title}</p>
        <input
          className={fieldControlClass}
          required
          placeholder="Motif du rejet (séparation des tâches — rôle d’approbateur différent)"
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          aria-label="Motif du rejet"
        />
        <div className="flex gap-[var(--space-2)]">
          <Button
            type="button"
            disabled={pending || !rejectReason.trim()}
            onClick={onConfirm}
          >
            Confirmer le rejet
          </Button>
          <Button type="button" variant="secondary" onClick={onCancel}>
            Annuler
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

export function MetricCard({
  label,
  value,
  testId,
}: {
  label: string;
  value: number | string | undefined;
  testId: string;
}) {
  const display =
    value === undefined || value === null
      ? "—"
      : typeof value === "number"
        ? formatNumber(value)
        : value;
  return (
    <Card>
      <CardBody className="p-[var(--space-3)]">
        <p className="type-overline">{label}</p>
        <p
          className="type-lg font-semibold tabular-nums text-[var(--text-primary)]"
          data-testid={testId}
        >
          {display}
        </p>
      </CardBody>
    </Card>
  );
}

export function SectionProjection({
  title,
  availability,
  children,
  testId,
}: {
  title: string;
  availability?: string;
  children: ReactNode;
  testId?: string;
}) {
  const avail = availability ?? "UNKNOWN";
  return (
    <Card data-testid={testId}>
      <CardBody className="space-y-[var(--space-2)]">
        <div className="flex items-center justify-between gap-2">
          <p className="font-medium">{title}</p>
          <DomainStatusBadge status={avail} />
        </div>
        {children}
      </CardBody>
    </Card>
  );
}