"use client";

/**
 * Dedicated login route. Renders the Edge sign-in gate; authenticated
 * visitors are redirected to /edge by EdgeAuthGate / this page.
 */
import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  EdgeSignInCard,
} from "@/components/edge/edge-auth-gate";
import { EdgeLoadingState } from "@/components/edge/states";
import { useEdgeSession } from "@/providers/edge-session-provider";

function authErrorMessage(code: string | null): string | null {
  if (!code) return null;
  const map: Record<string, string> = {
    denied: "La connexion a été annulée ou refusée.",
    invalid_state: "L’état de connexion n’était pas valide. Réessayez.",
    failed: "La connexion a échoué. Réessayez ou contactez un opérateur.",
  };
  return map[code] ?? map.failed;
}

function EdgeLoginInner() {
  const auth = useEdgeSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const alert = authErrorMessage(searchParams.get("authError"));

  useEffect(() => {
    if (auth.status === "authenticated") {
      const next = searchParams.get("next");
      router.replace(
        next?.startsWith("/edge/") && !next.startsWith("//") ? next : "/edge",
      );
    }
  }, [auth.status, router, searchParams]);

  if (auth.status === "loading" || auth.status === "authenticated") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <EdgeLoadingState label="Ouverture d’Okapi Edge…" />
      </div>
    );
  }

  if (auth.status === "unconfigured") {
    return (
      <EdgeSignInCard
        alert="Keycloak Edge n’est pas configuré (EDGE_KEYCLOAK_* / NEXT_PUBLIC_EDGE_*)."
        onLogin={() => auth.login(searchParams.get("next") ?? "/edge")}
      />
    );
  }

  return (
    <EdgeSignInCard
      alert={alert}
      onLogin={() => auth.login(searchParams.get("next") ?? "/edge")}
    />
  );
}

export default function EdgeLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <EdgeLoadingState label="Chargement de la connexion…" />
        </div>
      }
    >
      <EdgeLoginInner />
    </Suspense>
  );
}
