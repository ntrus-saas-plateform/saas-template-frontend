"use client";

import { Suspense, useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { EdgeErrorState, EdgeLoadingState } from "@/components/edge/states";
import { useEdgeSession } from "@/providers/edge-session-provider";
import { useEdgePlatform } from "@/providers/edge-platform-provider";

export function EdgeSignInCard({
  alert,
  onLogin,
}: {
  alert?: string | null;
  onLogin: () => void;
}) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--bg-canvas)] px-4">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-80"
        style={{
          background:
            "radial-gradient(ellipse 80% 50% at 20% 10%, color-mix(in oklab, var(--primary) 18%, transparent), transparent 55%), radial-gradient(ellipse 60% 40% at 90% 80%, color-mix(in oklab, var(--secondary) 14%, transparent), transparent 50%)",
        }}
      />
      <div className="relative w-full max-w-md space-y-[var(--space-5)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-8)] elevation-1">
        <div className="space-y-[var(--space-2)]">
          <p className="type-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
            Console d’administration
          </p>
          <h1
            className="text-3xl font-bold tracking-tight text-[var(--text-primary)]"
            style={{ fontFamily: "var(--font-signin-display), sans-serif" }}
          >
            Okapi Edge
          </h1>
          <p className="type-sm text-[var(--text-secondary)]">
            Connectez-vous avec le realm des administrateurs Edge pour gérer les verticales, les espaces de travail et la sécurité de la plateforme.
          </p>
        </div>
        {alert ? (
          <p
            role="alert"
            className="rounded-[var(--radius-sm)] bg-[color-mix(in_oklab,var(--danger)_12%,transparent)] px-[var(--space-3)] py-[var(--space-2)] type-sm text-[var(--danger)]"
          >
            {alert}
          </p>
        ) : null}
        <Button className="w-full" size="lg" onClick={onLogin}>
          Se connecter à Okapi Edge
        </Button>
        <p className="type-xs text-[var(--text-muted)]">
          Les sessions ERP sont distinctes.{" "}
          <Link href="/" className="underline underline-offset-2">
            Ouvrir l’ERP
          </Link>
        </p>
      </div>
    </div>
  );
}

function authErrorMessage(code: string | null): string | null {
  if (!code) return null;
  const map: Record<string, string> = {
    denied: "La connexion a été annulée ou refusée.",
    invalid_state: "L’état de connexion n’était pas valide. Réessayez.",
    failed: "La connexion a échoué. Réessayez ou contactez un opérateur.",
  };
  return map[code] ?? map.failed;
}

function EdgeAuthGateInner({ children }: { children: ReactNode }) {
  const auth = useEdgeSession();
  const platform = useEdgePlatform();
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isLoginRoute = pathname === "/edge/login";
  const requestedNext = searchParams.get("next");
  const currentQuery = searchParams.toString();
  const currentPath = `${pathname}${currentQuery ? `?${currentQuery}` : ""}`;
  const returnTo = isLoginRoute
    ? requestedNext?.startsWith("/edge/") && !requestedNext.startsWith("//")
      ? requestedNext
      : "/edge"
    : currentPath;
  const alert = authErrorMessage(searchParams.get("authError"));

  useEffect(() => {
    const code = searchParams.get("authError");
    if (!code || typeof window === "undefined") return;
    const url = new URL(window.location.href);
    url.searchParams.delete("authError");
    window.history.replaceState({}, "", url.pathname + url.search);
  }, [searchParams]);

  useEffect(() => {
    if (auth.status === "authenticated" && isLoginRoute) {
      router.replace(returnTo);
    }
  }, [auth.status, isLoginRoute, returnTo, router]);

  if (auth.status === "loading") {
    return (
      <EdgeLoadingState
        variant="page"
        label="Vérification de la session Edge…"
        hint="Validation des identifiants de l’administrateur"
      />
    );
  }

  if (auth.status === "unconfigured") {
    return (
      <EdgeSignInCard
        alert="Keycloak Edge n’est pas configuré (EDGE_KEYCLOAK_* / NEXT_PUBLIC_EDGE_*)."
        onLogin={() => auth.login(returnTo)}
      />
    );
  }

  if (auth.status === "anonymous") {
    return <EdgeSignInCard alert={alert} onLogin={() => auth.login(returnTo)} />;
  }

  if (isLoginRoute) {
    return (
      <EdgeLoadingState
        variant="page"
        label="Ouverture d’Okapi Edge…"
        hint="Établissement de la session sécurisée"
      />
    );
  }

  if (platform.isLoading) {
    return (
      <EdgeLoadingState
        variant="page"
        label="Chargement de la console Edge…"
        hint="Synchronisation des permissions et du contexte d’espace"
      />
    );
  }

  if (platform.isError) {
    const sessionExpired = /session expired|not authenticated/i.test(
      platform.error?.message ?? "",
    );
    if (sessionExpired) {
      return (
        <EdgeSignInCard
          alert="Votre session Edge a expiré. Reconnectez-vous."
          onLogin={() => auth.login(returnTo)}
        />
      );
    }
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-lg">
          <EdgeErrorState
            title="Impossible de charger Okapi Edge"
            description={
              platform.error?.message ??
              "L’initialisation a échoué. Réessayez ou reconnectez-vous."
            }
            onRetry={() => void platform.refetch()}
          />
          <div className="mt-[var(--space-4)] text-center">
            <Button variant="ghost" onClick={() => auth.login(returnTo)}>
              Se reconnecter
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

export function EdgeAuthGate({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <EdgeLoadingState
          variant="page"
          label="Chargement…"
          hint="Préparation d’Okapi Edge"
        />
      }
    >
      <EdgeAuthGateInner>{children}</EdgeAuthGateInner>
    </Suspense>
  );
}
