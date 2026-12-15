"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/**
 * Edge console segment error boundary — prevents full-app white screen.
 */
export default function EdgeConsoleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      console.error("[edge-console]", error);
    }
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[50vh] max-w-lg flex-col items-start justify-center gap-4 p-6">
      <h1 className="type-xl font-semibold text-[var(--text-primary)]">
        Une erreur est survenue
      </h1>
      <p className="type-sm text-[var(--text-secondary)]">
        La console Edge a rencontré une erreur inattendue. Vous pouvez réessayer ou revenir au portefeuille. Aucune donnée de récupération fictive n’est affichée.
      </p>
      {error.message ? (
        <pre className="max-w-full overflow-auto rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-3 font-mono type-xs text-[var(--text-secondary)]">
          {error.message}
        </pre>
      ) : null}
      {error.digest ? (
        <p className="font-mono type-xs text-[var(--text-muted)]">
          {error.digest}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => reset()}>
          Réessayer
        </Button>
        <Button type="button" variant="outline" asChild>
          <a href="/edge">Retour au portefeuille</a>
        </Button>
      </div>
    </div>
  );
}
