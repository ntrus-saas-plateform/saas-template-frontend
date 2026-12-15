"use client";

/**
 * IAM governance actions the security studio exposes: second-person approval of delegations,
 * early revocation of privileged access, IAM notifications and manual access-review items.
 * Every action goes through the Edge backend; refusals (step-up, separation of duties) are shown as returned.
 */
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field, Select, Textarea } from "@/components/ui/form";
import { StatusBadge } from "@/components/ui/status-badge";
import { useEdgePlatform } from "@/providers/edge-platform-provider";
import type { EdgeAdministrator } from "@/types/edge";

type Row = Record<string, unknown>;

const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);
const when = (v: unknown): string | null => {
  const s = str(v);
  return s ? new Date(s).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" }) : null;
};
const errorText = (e: unknown) =>
  e instanceof EdgeApiError || e instanceof Error ? e.message : "La requête a échoué.";

/** Administrator names by id, so lists show people rather than identifiers. */
export function useAdministratorDirectory() {
  const query = useQuery({
    queryKey: ["edge", "administrators", "directory"],
    queryFn: async () => {
      const res = await edgeApi.listAdministrators({ page: 1, limit: 200, sortBy: "displayName", sortDirection: "ASC" });
      const raw = (res as { data?: unknown }).data;
      const items = Array.isArray(raw)
        ? raw
        : Array.isArray((raw as { items?: unknown })?.items)
          ? (raw as { items: unknown[] }).items
          : [];
      return items as EdgeAdministrator[];
    },
    staleTime: 5 * 60_000,
  });
  const admins = useMemo(() => query.data ?? [], [query.data]);
  const nameOf = useMemo(() => {
    const byId = new Map(admins.map((a) => [a.id, a.displayName || a.email || a.id.slice(0, 8)]));
    return (id: unknown) => {
      const s = str(id);
      return s ? (byId.get(s) ?? `${s.slice(0, 8)}…`) : "—";
    };
  }, [admins]);
  return { admins, nameOf, isLoading: query.isLoading };
}

function Feedback({ error, notice }: { error: string | null; notice: string | null }) {
  if (error)
    return (
      <p role="alert" className="type-sm text-[var(--danger)]">
        {error}
      </p>
    );
  if (notice)
    return (
      <p role="status" className="type-sm text-[var(--success)]">
        {notice}
      </p>
    );
  return null;
}

const listClass =
  "divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)]";
const rowClass = "flex flex-wrap items-center justify-between gap-3 px-[var(--space-4)] py-[var(--space-3)] type-sm";

// ---------------------------------------------------------------------------
// Delegations

export function DelegationsPanel() {
  const qc = useQueryClient();
  const { me } = useEdgePlatform();
  const { nameOf } = useAdministratorDirectory();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [revoking, setRevoking] = useState<string | null>(null);

  const delegationsQ = useQuery({
    queryKey: ["edge", "security", "delegations"],
    queryFn: async () => {
      const { data } = await edgeApi.listSecurityDelegations();
      return (Array.isArray(data) ? data : []) as Row[];
    },
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["edge", "security", "delegations"] });

  const approve = useMutation({
    mutationFn: (id: string) => edgeApi.approveIamDelegation(id),
    onSuccess: async () => {
      setError(null);
      setNotice("Délégation approuvée.");
      await refresh();
    },
    onError: (e) => {
      setNotice(null);
      setError(errorText(e));
    },
  });
  const revoke = useMutation({
    mutationFn: (id: string) => edgeApi.revokeSecurityDelegation(id),
    onSuccess: async () => {
      setError(null);
      setNotice("Délégation révoquée.");
      await refresh();
    },
    onError: (e) => {
      setNotice(null);
      setError(errorText(e));
    },
    onSettled: () => setRevoking(null),
  });

  return (
    <section className="space-y-[var(--space-3)]" aria-labelledby="delegations-title">
      <div>
        <h2 id="delegations-title" className="type-md font-semibold">
          Délégations
        </h2>
        <p className="type-sm text-[var(--text-secondary)]">
          Opérations qu’un administrateur confie à un autre pour une durée limitée. Une délégation prend effet dès qu’un second administrateur l’approuve.
        </p>
      </div>
      <Feedback error={error} notice={notice} />
      {delegationsQ.isLoading ? <EdgeLoadingState /> : null}
      {delegationsQ.isError ? (
        <EdgeErrorState description={errorText(delegationsQ.error)} onRetry={() => void delegationsQ.refetch()} />
      ) : null}
      {delegationsQ.isSuccess && !delegationsQ.data.length ? (
        <EdgeEmptyState title="Aucune délégation" description="Les délégations que vous accordez ou recevez apparaissent ici." />
      ) : null}
      {delegationsQ.data?.length ? (
        <ul className={listClass}>
          {delegationsQ.data.map((row, i) => {
            const id = str(row.id) ?? `delegation-${i}`;
            const revoked = Boolean(row.revokedAt);
            const status = revoked ? "REVOKED" : (str(row.status) ?? "ACTIVE");
            const expired = !revoked && str(row.expiresAt) !== null && new Date(String(row.expiresAt)) < new Date();
            const pendingApproval = status === "ACTIVE" && !expired;
            const grantedByMe = me?.id !== undefined && row.grantorId === me.id;
            const ops = Array.isArray(row.permittedOperations) ? (row.permittedOperations as string[]) : [];
            return (
              <li key={id} className={rowClass}>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-[var(--text-primary)]">
                      {nameOf(row.grantorId)} → {nameOf(row.granteeId)}
                    </span>
                    <StatusBadge label={expired ? "EXPIRED" : pendingApproval ? "PENDING_APPROVAL" : status} />
                  </div>
                  <p className="type-xs text-[var(--text-muted)]">
                    {ops.length ? ops.join(", ") : "Aucune opération listée"}
                    {when(row.expiresAt) ? ` · jusqu’au ${when(row.expiresAt)}` : ""}
                    {str(row.justification) ? ` · ${row.justification}` : ""}
                  </p>
                </div>
                <div className="flex gap-2">
                  {pendingApproval && !grantedByMe ? (
                    <EdgePermissionGate permission="delegation:approve">
                      <Button size="sm" disabled={approve.isPending} onClick={() => approve.mutate(id)}>
                        Approuver
                      </Button>
                    </EdgePermissionGate>
                  ) : null}
                  {pendingApproval && grantedByMe ? (
                    <span className="type-xs text-[var(--text-muted)]">En attente d’un autre administrateur</span>
                  ) : null}
                  {!revoked && !expired ? (
                    <EdgePermissionGate permission="delegation:revoke">
                      <Button size="sm" variant="outline" onClick={() => setRevoking(id)}>
                        Révoquer
                      </Button>
                    </EdgePermissionGate>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
      <ConfirmDialog
        open={revoking !== null}
        onOpenChange={(open) => !open && setRevoking(null)}
        title="Révoquer cette délégation ?"
        description="Les opérations déléguées s’arrêtent immédiatement."
        confirmLabel="Révoquer"
        loading={revoke.isPending}
        onConfirm={() => {
          if (revoking) revoke.mutate(revoking);
        }}
      />
    </section>
  );
}

// ---------------------------------------------------------------------------
// Privileged access

export function PrivilegedAccessPanel() {
  const { nameOf } = useAdministratorDirectory();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<string | null>(null);
  const [denyTarget, setDenyTarget] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  const privilegedQ = useQuery({
    queryKey: ["edge", "iam", "privileged"],
    queryFn: async () => {
      const { data } = await edgeApi.listIamPrivilegedRequests();
      return (Array.isArray(data) ? data : []) as Row[];
    },
  });
  const done = (message: string) => async () => {
    setError(null);
    setNotice(message);
    setReason("");
    await privilegedQ.refetch();
  };
  const fail = (e: unknown) => {
    setNotice(null);
    setError(errorText(e));
  };
  const approve = useMutation({
    mutationFn: (id: string) => edgeApi.approveIamPrivilegedRequest(id, 60),
    onSuccess: done("Accès approuvé pour 60 minutes."),
    onError: fail,
  });
  const deny = useMutation({
    mutationFn: ({ id, why }: { id: string; why: string }) => edgeApi.denyIamPrivilegedRequest(id, why),
    onSuccess: done("Demande refusée."),
    onError: fail,
    onSettled: () => setDenyTarget(null),
  });
  const revoke = useMutation({
    mutationFn: ({ id, why }: { id: string; why: string }) => edgeApi.revokeIamPrivilegedRequest(id, why || undefined),
    onSuccess: done("Accès révoqué."),
    onError: fail,
    onSettled: () => setRevokeTarget(null),
  });

  return (
    <section className="space-y-[var(--space-3)]" aria-labelledby="privileged-title">
      <div>
        <h2 id="privileged-title" className="type-md font-semibold">
          Demandes d’accès privilégié
        </h2>
        <p className="type-sm text-[var(--text-secondary)]">
          Élévations temporaires. Approuver et révoquer exigent une authentification forte récente.
        </p>
      </div>
      <Feedback error={error} notice={notice} />
      {privilegedQ.isLoading ? <EdgeLoadingState /> : null}
      {privilegedQ.isError ? (
        <EdgeErrorState description={errorText(privilegedQ.error)} onRetry={() => void privilegedQ.refetch()} />
      ) : null}
      {privilegedQ.isSuccess && !privilegedQ.data.length ? (
        <EdgeEmptyState title="Aucune demande d’accès privilégié" description="Aucune élévation n’a été demandée." />
      ) : null}
      {privilegedQ.data?.length ? (
        <ul className={listClass}>
          {privilegedQ.data.map((row, i) => {
            const id = str(row.id) ?? `request-${i}`;
            const status = str(row.status) ?? "UNKNOWN";
            const live = status === "APPROVED" || status === "ACTIVE";
            return (
              <li key={id} className={rowClass}>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[var(--text-primary)]">{str(row.permission_code) ?? "—"}</span>
                    <StatusBadge label={status} />
                  </div>
                  <p className="type-xs text-[var(--text-muted)]">
                    Demandé par {nameOf(row.requester_id)}
                    {when(row.requested_at) ? ` · ${when(row.requested_at)}` : ""}
                    {live && when(row.expires_at) ? ` · expire le ${when(row.expires_at)}` : ""}
                    {str(row.justification) ? ` · ${row.justification}` : ""}
                  </p>
                </div>
                <div className="flex gap-2">
                  {status === "REQUESTED" ? (
                    <EdgePermissionGate permission="emergency-access:approve">
                      <Button size="sm" disabled={approve.isPending} onClick={() => approve.mutate(id)}>
                        Approuver 60 min
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setDenyTarget(id)}>
                        Refuser
                      </Button>
                    </EdgePermissionGate>
                  ) : null}
                  {live ? (
                    <EdgePermissionGate permission="emergency-access:revoke">
                      <Button size="sm" variant="outline" onClick={() => setRevokeTarget(id)}>
                        Révoquer
                      </Button>
                    </EdgePermissionGate>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
      <EdgeFormModal
        open={revokeTarget !== null}
        onOpenChange={(open) => !open && setRevokeTarget(null)}
        title="Révoquer l’accès privilégié"
        description="L’élévation prend fin maintenant, avant son expiration."
        submitLabel="Révoquer l’accès"
        submitting={revoke.isPending}
        onSubmit={() => revokeTarget && revoke.mutate({ id: revokeTarget, why: reason.trim() })}
      >
        <Field label="Motif" hint="Enregistré dans la piste d’audit.">
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} />
        </Field>
      </EdgeFormModal>
      <EdgeFormModal
        open={denyTarget !== null}
        onOpenChange={(open) => !open && setDenyTarget(null)}
        title="Refuser la demande"
        submitLabel="Refuser"
        submitting={deny.isPending}
        onSubmit={() => denyTarget && reason.trim() && deny.mutate({ id: denyTarget, why: reason.trim() })}
      >
        <Field label="Motif" required>
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} required />
        </Field>
      </EdgeFormModal>
    </section>
  );
}

// ---------------------------------------------------------------------------
// IAM notifications

const EVENT_TYPES = [
  { value: "edge.iam.notice", label: "Avis général" },
  { value: "edge.iam.access_review.reminder", label: "Rappel de revue d’accès" },
  { value: "edge.iam.mfa.reminder", label: "Rappel d’inscription à la MFA" },
  { value: "edge.iam.privileged_access.reminder", label: "Rappel d’accès privilégié" },
];

export function IamNotificationsPanel() {
  const qc = useQueryClient();
  const { admins, nameOf } = useAdministratorDirectory();
  const [open, setOpen] = useState(false);
  const [eventType, setEventType] = useState(EVENT_TYPES[0].value);
  const [recipient, setRecipient] = useState("");
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const notificationsQ = useQuery({
    queryKey: ["edge", "iam", "notifications"],
    queryFn: async () => {
      const { data } = await edgeApi.listIamNotifications(100);
      return (Array.isArray(data) ? data : []) as Row[];
    },
  });
  const send = useMutation({
    mutationFn: () =>
      edgeApi.createIamNotification({
        eventType,
        recipientAdministratorId: recipient || null,
        payload: message.trim() ? { message: message.trim() } : {},
      }),
    onSuccess: async () => {
      setOpen(false);
      setMessage("");
      setRecipient("");
      setNotice("Notification enregistrée.");
      await qc.invalidateQueries({ queryKey: ["edge", "iam", "notifications"] });
    },
    onError: (e) => setFormError(errorText(e)),
  });
  const labelOf = (code: unknown) => EVENT_TYPES.find((t) => t.value === code)?.label ?? str(code) ?? "—";

  return (
    <section className="space-y-[var(--space-3)]" aria-labelledby="iam-notifications-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="iam-notifications-title" className="type-md font-semibold">
            Notifications IAM
          </h2>
          <p className="type-sm text-[var(--text-secondary)]">
            Avis de sécurité adressés aux administrateurs, avec les événements remontés par la plateforme elle-même.
          </p>
        </div>
        <EdgePermissionGate permission="iam:notifications:create">
          <Button
            size="sm"
            onClick={() => {
              setFormError(null);
              setOpen(true);
            }}
          >
            Envoyer une notification
          </Button>
        </EdgePermissionGate>
      </div>
      <Feedback error={null} notice={notice} />
      {notificationsQ.isLoading ? <EdgeLoadingState /> : null}
      {notificationsQ.isError ? (
        <EdgeErrorState description={errorText(notificationsQ.error)} onRetry={() => void notificationsQ.refetch()} />
      ) : null}
      {notificationsQ.isSuccess && !notificationsQ.data.length ? (
        <EdgeEmptyState title="Aucune notification" description="Les notifications envoyées aux administrateurs apparaissent ici." />
      ) : null}
      {notificationsQ.data?.length ? (
        <ul className={listClass}>
          {notificationsQ.data.map((row, i) => {
            const payload = (row.payload ?? {}) as Row;
            return (
              <li key={str(row.id) ?? `n-${i}`} className={rowClass}>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-[var(--text-primary)]">{labelOf(row.event_type)}</span>
                    {str(row.delivery_status) ? <StatusBadge label={String(row.delivery_status)} /> : null}
                  </div>
                  <p className="type-xs text-[var(--text-muted)]">
                    {row.recipient_administrator_id ? `À ${nameOf(row.recipient_administrator_id)}` : "Tous les administrateurs"}
                    {when(row.created_at) ? ` · ${when(row.created_at)}` : ""}
                    {str(payload.message) ? ` · ${payload.message}` : ""}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
      <EdgeFormModal
        open={open}
        onOpenChange={setOpen}
        title="Envoyer une notification"
        submitLabel="Envoyer"
        submitting={send.isPending}
        error={formError}
        dirty={message.trim().length > 0}
        onSubmit={() => send.mutate()}
      >
        <div className="grid gap-[var(--space-3)]">
          <Field label="Type">
            <Select value={eventType} onChange={(e) => setEventType(e.target.value)}>
              {EVENT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Destinataire" hint="Laissez vide pour vous adresser à tous les administrateurs.">
            <Select value={recipient} onChange={(e) => setRecipient(e.target.value)}>
              <option value="">Tous les administrateurs</option>
              {admins.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.displayName || a.email || a.id}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Message">
            <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={4} />
          </Field>
        </div>
      </EdgeFormModal>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Access review: add an administrator to an open campaign

export function AddAccessReviewItemButton({ campaignId, onAdded }: { campaignId: string; onAdded: () => void }) {
  const { admins } = useAdministratorDirectory();
  const [open, setOpen] = useState(false);
  const [administratorId, setAdministratorId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const add = useMutation({
    mutationFn: () => edgeApi.addIamAccessReviewItem(campaignId, { administratorId }),
    onSuccess: () => {
      setOpen(false);
      setAdministratorId("");
      onAdded();
    },
    onError: (e) => setError(errorText(e)),
  });
  return (
    <EdgePermissionGate permission="iam:access-reviews:manage">
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        Ajouter un administrateur
      </Button>
      <EdgeFormModal
        open={open}
        onOpenChange={setOpen}
        title="Ajouter un administrateur à la revue"
        description="Ses attributions de rôles actuelles sont capturées pour la revue."
        submitLabel="Ajouter"
        submitting={add.isPending}
        error={error}
        onSubmit={() => administratorId && add.mutate()}
      >
        <Field label="Administrateur" required>
          <Select value={administratorId} onChange={(e) => setAdministratorId(e.target.value)} required>
            <option value="">Choisissez un administrateur</option>
            {admins.map((a) => (
              <option key={a.id} value={a.id}>
                {a.displayName || a.email || a.id}
              </option>
            ))}
          </Select>
        </Field>
      </EdgeFormModal>
    </EdgePermissionGate>
  );
}

