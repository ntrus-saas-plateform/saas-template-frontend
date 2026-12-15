"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { EdgeLoadingState } from "@/components/edge/states";

/**
 * Products and verticals are the same identity.
 * Keep this compatibility URL, but never render a separate product-creation flow.
 */
export default function EdgeNewProductPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/edge/verticals?create=1");
  }, [router]);

  return (
    <EdgeLoadingState label="Ouverture de l’espace verticale…" />
  );
}
