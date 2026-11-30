"use client";

import {
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export type EdgeFormModalStep = {
  id: string;
  label: string;
  content: ReactNode;
};

export type EdgeFormModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  /** Single-stage form fields — use when `steps` is not provided. */
  children?: ReactNode;
  /** Multi-stage wizard: renders a step gauge + Précédent/Suivant navigation. */
  steps?: EdgeFormModalStep[];
  /**
   * Gate for "Suivant". Return `true` to advance or an error message to block.
   * Native constraint validation (`required`, `type=email`, …) runs automatically
   * on the current step before this callback.
   */
  validateStep?: (index: number) => true | string;
  /**
   * Called on final submit (single-stage, or last step of a wizard).
   * The default submit is already prevented by the modal.
   */
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  submitting?: boolean;
  /** Submit button label — defaults to "Valider". */
  submitLabel?: string;
  cancelLabel?: string;
  /** Submission / server-side error displayed above the fields. */
  error?: string | null;
  /** Left-aligned footer content (secondary actions, hints). */
  footerExtra?: ReactNode;
  size?: "sm" | "md" | "lg";
  /** Warn before closing when the underlying form is dirty. */
  dirty?: boolean;
  /** Rendered as `data-testid` on the `<form>` element. */
  testId?: string;
};

/**
 * Studio-grade modal form. Every console form must go through this component:
 * single-stage for short forms, `steps` wizard for long / multi-stage flows.
 */
export function EdgeFormModal({
  open,
  onOpenChange,
  title,
  description,
  children,
  steps,
  validateStep,
  onSubmit,
  submitting = false,
  submitLabel = "Valider",
  cancelLabel = "Annuler",
  error,
  footerExtra,
  size = "md",
  dirty = false,
  testId,
}: EdgeFormModalProps) {
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [stepError, setStepError] = useState<string | null>(null);

  const isWizard = Array.isArray(steps) && steps.length > 0;
  const stepCount = isWizard ? steps!.length : 0;
  const safeIndex = isWizard ? Math.min(stepIndex, stepCount - 1) : 0;
  const activeStep = isWizard ? steps![safeIndex] : null;
  const isFirst = safeIndex === 0;
  const isLast = !isWizard || safeIndex >= stepCount - 1;

  function handleOpenChange(next: boolean) {
    if (!next) {
      setStepIndex(0);
      setStepError(null);
    }
    onOpenChange(next);
  }

  function handleNext() {
    if (!isWizard) return;
    // Native validation on the visible step's fields.
    if (formRef.current && !formRef.current.reportValidity()) return;
    const verdict = validateStep ? validateStep(safeIndex) : true;
    if (verdict !== true) {
      setStepError(verdict);
      return;
    }
    setStepError(null);
    setStepIndex(safeIndex + 1);
  }

  function handlePrev() {
    setStepError(null);
    setStepIndex(Math.max(0, safeIndex - 1));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isLast) {
      handleNext();
      return;
    }
    onSubmit(event);
  }

  const footer = (
    <>
      {footerExtra ? (
        <div className="mr-auto flex items-center gap-[var(--space-2)]">
          {footerExtra}
        </div>
      ) : null}
      <Button
        type="button"
        variant="ghost"
        onClick={() => handleOpenChange(false)}
        disabled={submitting}
      >
        {cancelLabel}
      </Button>
      {isWizard && !isFirst ? (
        <Button type="button" variant="outline" onClick={handlePrev}>
          Précédent
        </Button>
      ) : null}
      {isLast ? (
        <Button
          type="submit"
          form={formId}
          disabled={submitting}
          data-testid="edge-form-modal-submit"
        >
          {submitting ? "En cours…" : submitLabel}
        </Button>
      ) : (
        <Button
          type="button"
          onClick={handleNext}
          data-testid="edge-form-modal-next"
        >
          Suivant
        </Button>
      )}
    </>
  );

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
      title={title}
      description={description}
      size={size}
      dirty={dirty}
      footer={footer}
      scrollBody={false}
      bodyClassName="flex flex-col overflow-hidden"
    >
      <div className="min-h-0 flex-1 overflow-y-auto">
        {isWizard ? (
          <div className="mb-[var(--space-4)] space-y-[var(--space-2)]">
            <div className="flex items-baseline justify-between gap-[var(--space-3)]">
              <p className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Étape {safeIndex + 1} / {stepCount}
              </p>
              <p className="type-sm text-[var(--text-secondary)]">
                {activeStep?.label}
              </p>
            </div>
            <ol
              className="flex gap-1"
              aria-label={`Étape ${safeIndex + 1} sur ${stepCount}`}
            >
              {steps!.map((step, index) => (
                <li
                  key={step.id}
                  aria-current={index === safeIndex ? "step" : undefined}
                  className={cn(
                    "h-1 flex-1 rounded-full transition-colors",
                    index <= safeIndex
                      ? "bg-[var(--accent)]"
                      : "bg-[var(--border)]",
                  )}
                />
              ))}
            </ol>
          </div>
        ) : null}

        <form
          ref={formRef}
          id={formId}
          onSubmit={handleSubmit}
          data-testid={testId}
          className="space-y-[var(--space-4)]"
        >
          {error ? (
            <p role="alert" className="type-sm text-[var(--danger)]">
              {error}
            </p>
          ) : null}
          {stepError ? (
            <p role="alert" className="type-sm text-[var(--danger)]">
              {stepError}
            </p>
          ) : null}
          {isWizard ? activeStep?.content : children}
        </form>
      </div>
    </Dialog>
  );
}
