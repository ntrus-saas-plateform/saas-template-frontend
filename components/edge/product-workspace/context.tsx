"use client";

import { createContext, useContext, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/components/feedback/toast";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type {
  WorkspaceDocument,
  WorkspaceOverview,
} from "@/lib/api/product-workspace";

export const SECTION_LIBRARY_KEY = ["edge", "product-workspace-library"];
export const overviewKey = (id: string) => ["edge", "product-workspace", id];

type WorkspaceContext = { verticalId: string; overview: WorkspaceOverview };
export const ProductWorkspaceContext = createContext<WorkspaceContext | null>(null);

export function useProductWorkspace() {
  const value = useContext(ProductWorkspaceContext);
  if (!value) throw new Error("ProductWorkspaceContext is missing");
  const { permissions } = useEdgePlatform();
  return {
    ...value,
    /** Interface hint only: the server checks every action on this very product. */
    can: (action: string) =>
      hasEdgePermission(permissions, `platform:product_workspace:${action}`),
  };
}

/** Runs a change, then refreshes the workspace from the server answer. */
export function useWorkspaceAction() {
  const { verticalId } = useProductWorkspace();
  const client = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: ({ run }: { run: () => Promise<unknown>; done: string | ((result: unknown) => string) }) =>
      run(),
    onSuccess: async (result, { done }) => {
      const key = overviewKey(verticalId);
      if (result && typeof result === "object" && "documents" in result) {
        client.setQueryData(key, result);
      } else {
        await client.invalidateQueries({ queryKey: key, exact: true });
      }
      void client.invalidateQueries({ queryKey: [...key, "history"] });
      toast.push({ title: typeof done === "function" ? done(result) : done, tone: "success" });
    },
    onError: (error) =>
      toast.push({
        title: "Action refusée",
        description: error instanceof Error ? error.message : undefined,
        tone: "danger",
      }),
  });
}

type Draft = { revision: number; base: unknown; value: unknown };
/** Unsaved work survives a change of section or page inside the studio. */
const unsaved = new Map<string, Draft>();
export const hasUnsaved = (id: string) => unsaved.has(id);
export const unsavedCount = () => unsaved.size;

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function useDraft<C>(doc: WorkspaceDocument<C>) {
  const fresh = (d: WorkspaceDocument<C>): Draft => ({
    revision: d.revision,
    base: d.content,
    value: d.content,
  });
  const [draft, setDraft] = useState<Draft>(() => unsaved.get(doc.id) ?? fresh(doc));
  const dirty = !same(draft.base, draft.value);
  // Follow the server while nothing is being typed; never overwrite unsaved work.
  if (!dirty && draft.revision !== doc.revision) setDraft(fresh(doc));

  const apply = (next: Draft) => {
    if (same(next.base, next.value)) unsaved.delete(doc.id);
    else unsaved.set(doc.id, next);
    setDraft(next);
  };
  return {
    value: draft.value as C,
    revision: draft.revision,
    dirty,
    /** Somebody else saved while this draft was being written. */
    outdated: dirty && draft.revision !== doc.revision,
    set: (value: C) => apply({ ...draft, value }),
    reset: (d: WorkspaceDocument<C> = doc) => apply(fresh(d)),
  };
}
