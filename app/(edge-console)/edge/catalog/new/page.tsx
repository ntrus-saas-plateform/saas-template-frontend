"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { BackLink } from "@/components/ui/back-link";
import { Button } from "@/components/ui/button";
import { fieldControlClass } from "@/components/ui/field-control";
import { Select, Textarea } from "@/components/ui/form";
import {
  EdgeErrorState,
  EdgeForbiddenState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type { EdgeCommercialAvailability } from "@/types/edge";

const COMMERCIAL_OPTIONS: EdgeCommercialAvailability[] = [
  "UNAVAILABLE",
  "INTERNAL_ONLY",
  "BETA",
  "CONTROLLED_ROLLOUT",
  "AVAILABLE",
  "DEPRECATED",
];

function EdgeNewProductForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { permissions } = useEdgePlatform();
  const permissionKnown = permissions.length > 0;
  const allowed =
    !permissionKnown ||
    hasEdgePermission(permissions, "platform:products:create");

  const [code, setCode] = useState("");
  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [productType, setProductType] = useState("");
  const [commercialAvailability, setCommercialAvailability] =
    useState<EdgeCommercialAvailability | "">("");
  const [verticalId, setVerticalId] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  // Dedicated form route: the modal opens on arrival, the page behind acts
  // as the re-entry point once it is closed.
  const [open, setOpen] = useState(true);

  useEffect(() => {
    const fromQuery = searchParams.get("verticalId");
    if (fromQuery) setVerticalId(fromQuery);
  }, [searchParams]);

  const verticalsQuery = useQuery({
    queryKey: ["edge", "verticals", "create-product"],
    enabled: allowed,
    queryFn: async () => {
      const { data } = await edgeApi.listVerticals("page=1&limit=100");
      return data ?? [];
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const { data } = await edgeApi.createProduct({
        code: code.trim(),
        slug: slug.trim(),
        name: name.trim(),
        verticalId,
        shortDescription: shortDescription.trim() || null,
        description: description.trim() || null,
        productType: productType.trim() || null,
        ...(commercialAvailability
          ? { commercialAvailability }
          : {}),
      });
      return data;
    },
    onSuccess: (product) => {
      if (product?.id) {
        router.push(`/edge/catalog/${product.id}`);
      } else {
        router.push("/edge/catalog");
      }
    },
    onError: (err) => {
      setFormError(
        err instanceof EdgeApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Failed to create product",
      );
    },
  });

  if (!allowed) {
    return (
      <EdgeForbiddenState description="Requires platform:products:create." />
    );
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!code.trim() || !slug.trim() || !name.trim() || !verticalId) {
      setFormError("Code, slug, name, and vertical are required.");
      return;
    }
    createMutation.mutate();
  }

  function validateIdentification(): true | string {
    if (!code.trim() || !slug.trim() || !name.trim()) {
      return "Code, slug, and name are required.";
    }
    return true;
  }

  return (
    <div className="space-y-[var(--space-5)]">
      <BackLink href="/edge/catalog" />
      <header className="space-y-[var(--space-1)]">
        <h1 className="type-xl font-semibold text-[var(--text-primary)]">
          New product
        </h1>
        <p className="type-sm text-[var(--text-secondary)]">
          Create a catalog product bound to a vertical workspace.
        </p>
      </header>

      <div className="max-w-xl space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]">
        <h2 className="type-md font-semibold text-[var(--text-primary)]">
          Product creation wizard
        </h2>
        <p className="type-sm text-[var(--text-secondary)]">
          Identification, classification, then optional commercial details.
        </p>
        <Button onClick={() => setOpen(true)} data-testid="new-product-open">
          Create product
        </Button>
      </div>

      <EdgeFormModal
        open={open}
        onOpenChange={setOpen}
        title="New product"
        description="Create a catalog product bound to a vertical workspace."
        onSubmit={onSubmit}
        submitting={createMutation.isPending}
        submitLabel="Create product"
        error={formError}
        size="md"
        testId="new-product-form"
        validateStep={(index) => (index === 0 ? validateIdentification() : true)}
        steps={[
          {
            id: "identification",
            label: "Identification",
            content: (
              <>
                <label className="block space-y-1">
                  <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                    Code
                  </span>
                  <input
                    className={fieldControlClass}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    required
                  />
                </label>
                <label className="block space-y-1">
                  <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                    Slug
                  </span>
                  <input
                    className={fieldControlClass}
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    required
                  />
                </label>
                <label className="block space-y-1">
                  <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                    Name
                  </span>
                  <input
                    className={fieldControlClass}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </label>
                <label className="block space-y-1">
                  <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                    Short description
                  </span>
                  <input
                    className={fieldControlClass}
                    value={shortDescription}
                    onChange={(e) => setShortDescription(e.target.value)}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                    Description
                  </span>
                  <Textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </label>
              </>
            ),
          },
          {
            id: "classification",
            label: "Classification",
            content: (
              <>
                {verticalsQuery.isLoading ? (
                  <p className="type-sm text-[var(--text-muted)]">
                    Loading verticals…
                  </p>
                ) : null}
                {verticalsQuery.isError ? (
                  <div className="space-y-[var(--space-2)]">
                    <p className="type-sm text-[var(--danger)]">
                      {verticalsQuery.error instanceof Error
                        ? verticalsQuery.error.message
                        : "Failed to load verticals"}
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void verticalsQuery.refetch()}
                    >
                      Retry
                    </Button>
                  </div>
                ) : null}
                <label className="block space-y-1">
                  <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                    Vertical
                  </span>
                  <Select
                    value={verticalId}
                    onChange={(e) => setVerticalId(e.target.value)}
                    required
                  >
                    <option value="">Select...</option>
                    {(verticalsQuery.data ?? []).map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.displayName ?? v.name ?? v.code ?? v.id}
                      </option>
                    ))}
                  </Select>
                </label>
                <label className="block space-y-1">
                  <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                    Product type
                  </span>
                  <input
                    className={fieldControlClass}
                    value={productType}
                    onChange={(e) => setProductType(e.target.value)}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="type-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
                    Commercial availability
                  </span>
                  <Select
                    value={commercialAvailability}
                    onChange={(e) =>
                      setCommercialAvailability(
                        e.target.value as EdgeCommercialAvailability | "",
                      )
                    }
                  >
                    <option value="">Default</option>
                    {COMMERCIAL_OPTIONS.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </Select>
                </label>
              </>
            ),
          },
        ]}
      />
    </div>
  );
}

export default function EdgeNewProductPage() {
  return (
    <Suspense fallback={<EdgeLoadingState label="Loading form..." />}>
      <EdgeNewProductForm />
    </Suspense>
  );
}
