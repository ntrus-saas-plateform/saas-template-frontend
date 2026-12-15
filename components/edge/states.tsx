"use client";

import { AlertCircle, ShieldOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState } from "@/components/shell/page-header";
import { cn } from "@/lib/utils";

function EdgeLoaderMark({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const dim =
    size === "lg" ? "size-14" : size === "sm" ? "size-9" : "size-11";
  const mark =
    size === "lg"
      ? "size-9 text-[12px]"
      : size === "sm"
        ? "size-6 text-[11px]"
        : "size-7 text-[11px]";

  return (
    <div className={cn("relative grid place-items-center", dim)} aria-hidden>
      <span
        className={cn(
          "edge-loader-ring absolute inset-0 rounded-full border-2 border-transparent border-t-[var(--primary)] border-r-[color-mix(in_oklab,var(--primary)_35%,transparent)]",
        )}
      />
      <span
        className={cn(
          "edge-loader-ring-reverse absolute inset-[3px] rounded-full border border-transparent border-b-[color-mix(in_oklab,var(--primary)_55%,transparent)]",
        )}
      />
      <span
        className={cn(
          "edge-loader-breathe relative z-[1] flex items-center justify-center rounded-[var(--radius-sm)] bg-[var(--primary)] font-bold tracking-tight text-[var(--on-primary)]",
          mark,
        )}
      >
        OE
      </span>
    </div>
  );
}

function EdgeIndeterminateBar({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative h-0.5 w-full max-w-[11rem] overflow-hidden rounded-full bg-[var(--surface-muted)]",
        className,
      )}
      aria-hidden
    >
      <span className="edge-loader-bar absolute inset-y-0 left-0 w-1/3 rounded-full bg-[var(--primary)]" />
    </div>
  );
}

export function EdgeLoadingState({
  label = "Chargement…",
  hint,
  variant = "panel",
  className,
}: {
  label?: string;
  /** Secondary status line (e.g. “Synchronizing permissions”). */
  hint?: string;
  /** `panel` for in-page sections; `page` for auth/bootstrap full viewport. */
  variant?: "panel" | "page" | "inline";
  className?: string;
}) {
  const markSize = variant === "page" ? "lg" : variant === "inline" ? "sm" : "md";

  const body = (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        variant === "inline"
          ? "gap-[var(--space-2)] py-[var(--space-4)]"
          : "gap-[var(--space-4)]",
        variant === "panel" && "min-h-[12rem] px-[var(--space-4)]",
        className,
      )}
    >
      <EdgeLoaderMark size={markSize} />
      <div className="space-y-[var(--space-1)]">
        <p
          className={cn(
            "font-medium text-[var(--text-primary)]",
            variant === "page" ? "type-md" : "type-sm",
          )}
        >
          {label}
        </p>
        {hint ? (
          <p className="type-xs text-[var(--text-muted)]">{hint}</p>
        ) : null}
      </div>
      {variant !== "inline" ? <EdgeIndeterminateBar /> : null}
    </div>
  );

  if (variant === "page") {
    return (
      <div
        className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--bg-canvas)] px-[var(--space-4)]"
        translate="no"
        aria-busy="true"
        aria-live="polite"
        aria-label={label}
        role="status"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-90"
          style={{
            background:
              "radial-gradient(ellipse 70% 45% at 50% 35%, color-mix(in oklab, var(--primary) 12%, transparent), transparent 60%)",
          }}
        />
        <div className="relative w-full max-w-sm rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] px-[var(--space-8)] py-[var(--space-8)] elevation-1">
          <div className="mb-[var(--space-5)] flex items-center justify-center gap-[var(--space-2)]">
            <span className="type-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
              Okapi Edge
            </span>
          </div>
          {body}
        </div>
      </div>
    );
  }

  return (
    <div
      translate="no"
      aria-busy="true"
      aria-live="polite"
      aria-label={label}
      role="status"
    >
      {body}
    </div>
  );
}

/** @deprecated Prefer EdgeLoadingState variant="page" */
export function EdgePageLoadingState({
  label,
  hint,
}: {
  label?: string;
  hint?: string;
}) {
  return <EdgeLoadingState variant="page" label={label} hint={hint} />;
}

/** Edge alias — uses shared EmptyState from the design system. */
export function EdgeEmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <EmptyState
      title={title}
      description={description}
      actionLabel={actionLabel}
      onAction={onAction}
    />
  );
}

export function EdgeErrorState({
  title = "Une erreur est survenue",
  description,
  error,
  onRetry,
}: {
  title?: string;
  description?: string;
  /** Alias accepted by console pages — maps to description. */
  error?: unknown;
  onRetry?: () => void;
}) {
  const resolvedDescription =
    description ??
    (error instanceof Error
      ? error.message
      : error != null
        ? String(error)
        : "Une erreur est survenue");
  return (
    <ErrorState
      title={title}
      description={resolvedDescription}
      onRetry={onRetry}
    />
  );
}

export function EdgeForbiddenState({
  title = "Accès restreint",
  description = "Vous n’avez pas la permission de consulter ce domaine.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="flex flex-col items-center gap-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] px-[var(--space-6)] py-[var(--space-8)] text-center">
      <ShieldOff
        className="size-[var(--icon-lg)] text-[var(--text-muted)]"
        aria-hidden
      />
      <h2 className="type-md text-[var(--text-primary)]">{title}</h2>
      <p className="max-w-md type-sm text-[var(--text-secondary)]">
        {description}
      </p>
    </div>
  );
}

/** @deprecated Prefer EdgeErrorState — kept for transitional imports */
export function EdgeAlertError(props: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex items-start gap-[var(--space-2)] rounded-[var(--radius-md)] border border-[var(--danger)]/30 bg-[var(--danger-soft)] p-[var(--space-3)]">
      <AlertCircle className="size-4 shrink-0 text-[var(--danger)]" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="type-sm font-semibold text-[var(--danger)]">
          {props.title ?? "Erreur"}
        </p>
        {props.description ? (
          <p className="type-sm text-[var(--text-secondary)]">
            {props.description}
          </p>
        ) : null}
        {props.onRetry ? (
          <Button
            variant="outline"
            size="sm"
            className="mt-2"
            onClick={props.onRetry}
          >
            Relancer
          </Button>
        ) : null}
      </div>
    </div>
  );
}
