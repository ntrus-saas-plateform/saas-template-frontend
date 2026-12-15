"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DataTable, type DataTableColumn } from "@/components/data/data-table";
import { Button } from "@/components/ui/button";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeForbiddenState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { hasEdgePermission } from "@/lib/edge/permissions";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type { EdgeAuditEvent } from "@/types/edge";

const PAGE_SIZE = 50;

function formatDateTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function errorMessage(error: unknown): string {
  if (error instanceof EdgeApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "La requête a échoué";
}

export function AdministratorActivityPanel({
  administratorId,
}: {
  administratorId: string;
}) {
  const { permissions } = useEdgePlatform();
  const canRead = hasEdgePermission(permissions, "audit:read");
  const [page, setPage] = useState(1);
  const eventsQuery = useQuery({
    queryKey: ["edge", "audit", "administrator", administratorId, page],
    enabled: canRead && Boolean(administratorId),
    queryFn: async () => {
      const { data } = await edgeApi.listAuditEvents({
        query: `page=${page}&limit=${PAGE_SIZE}`,
        subjectId: administratorId,
      });
      return data;
    },
  });

  const columns: DataTableColumn<EdgeAuditEvent>[] = [
    {
      id: "event",
      header: "Événement",
      cell: (event) => (
        <span className="font-medium text-[var(--text-primary)]">
          {event.eventType}
        </span>
      ),
    },
    {
      id: "actor",
      header: "Acteur",
      cell: (event) => (
        <span className="font-mono type-xs">
          {event.actorId ?? "Système"}
        </span>
      ),
    },
    {
      id: "occurred",
      header: "Survenu le",
      cell: (event) => formatDateTime(event.createdAt),
    },
  ];

  if (!canRead) {
    return <EdgeForbiddenState description="Nécessite audit:read." />;
  }
  if (eventsQuery.isPending) return <EdgeLoadingState />;
  if (eventsQuery.isError) {
    return (
      <EdgeErrorState
        description={errorMessage(eventsQuery.error)}
        onRetry={() => void eventsQuery.refetch()}
      />
    );
  }
  if (!eventsQuery.data.length) {
    return (
      <section className="space-y-[var(--space-3)]">
        <EdgeEmptyState
          title={page === 1 ? "Aucune activité enregistrée" : "Plus d’activité"}
          description="Aucun événement d’audit Edge n’est enregistré pour cet administrateur sur cette page."
        />
        {page > 1 ? (
          <div className="flex justify-end">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              Précédent
            </Button>
          </div>
        ) : null}
      </section>
    );
  }

  return (
    <section className="space-y-[var(--space-3)]">
      <DataTable<EdgeAuditEvent>
        columns={columns}
        rows={eventsQuery.data}
        directoryTitle="Activité de l’administrateur"
        directoryDescription="Actions enregistrées du plan de contrôle Edge. Les détails sensibles de l’audit ne sont pas exposés dans cette vue."
      />
      <div className="flex items-center justify-between gap-3">
        <span className="type-xs text-[var(--text-muted)]">Page {page}</span>
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={page === 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Précédent
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={eventsQuery.data.length < PAGE_SIZE}
            onClick={() => setPage((current) => current + 1)}
          >
            Suivant
          </Button>
        </div>
      </div>
    </section>
  );
}
