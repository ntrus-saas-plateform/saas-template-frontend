"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { EdgeSignInCard } from "@/components/edge/edge-auth-gate";
import { EdgeLoadingState } from "@/components/edge/states";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import { useEdgeSession } from "@/providers/edge-session-provider";

function AcceptInvitationContent() {
  const auth = useEdgeSession();
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get("token");
  const attemptedToken = useRef<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (
      auth.status !== "authenticated" ||
      !token ||
      attemptedToken.current === token
    ) {
      return;
    }
    attemptedToken.current = token;
    setPending(true);
    setError(null);
    void edgeApi
      .acceptInvitation({ token, displayName: auth.user?.name })
      .then(() => router.replace("/edge"))
      .catch((cause: unknown) => {
        setError(
          cause instanceof EdgeApiError || cause instanceof Error
            ? cause.message
            : "Invitation acceptance failed.",
        );
        attemptedToken.current = null;
      })
      .finally(() => setPending(false));
  }, [auth.status, auth.user?.name, router, token]);

  if (auth.status === "loading" || pending) {
    return <EdgeLoadingState variant="page" label="Accepting Edge invitation…" />;
  }
  if (!token) {
    return (
      <EdgeSignInCard
        alert="This invitation link is missing its one-time token. Ask an Edge administrator to send a new invitation."
        onLogin={() => auth.login("/edge")}
      />
    );
  }
  if (auth.status !== "authenticated") {
    return (
      <EdgeSignInCard
        alert={error ?? "Sign in with the invited, verified email to accept this invitation."}
        onLogin={() =>
          auth.login(`/edge/accept-invitation?token=${encodeURIComponent(token)}`)
        }
      />
    );
  }
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-6">
        <h1 className="type-md font-semibold">Invitation could not be accepted</h1>
        <p role="alert" className="mt-2 type-sm text-[var(--danger)]">
          {error ?? "Please retry or request a new invitation."}
        </p>
        <button
          type="button"
          className="mt-4 rounded-[var(--radius-sm)] bg-[var(--primary)] px-4 py-2 type-sm font-semibold text-white"
          onClick={() => {
            attemptedToken.current = null;
            setError(null);
          }}
        >
          Retry
        </button>
      </div>
    </div>
  );
}

export default function AcceptEdgeInvitationPage() {
  return (
    <Suspense fallback={<EdgeLoadingState variant="page" label="Loading invitation…" />}>
      <AcceptInvitationContent />
    </Suspense>
  );
}
