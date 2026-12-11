"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fieldControlClass } from "@/components/ui/field-control";
import { Input, Select, Textarea } from "@/components/ui/form";
import {
  EdgeEmptyState,
  EdgeErrorState,
  EdgeLoadingState,
} from "@/components/edge/states";
import { EdgeStudioSplit } from "@/components/edge/studio";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";

type SiteRow = Record<string, unknown> & {
  id?: string;
  publicationStatus?: string;
  status?: string;
};

const SUBSCRIBER_STATUSES = ["active", "unsubscribed", "bounced"] as const;
const PARTNER_WORKFLOW = ["in_review", "approved", "published"] as const;
const PARTNER_WORKFLOW_LABELS: Record<(typeof PARTNER_WORKFLOW)[number], string> = {
  in_review: "Submit review",
  approved: "Approve",
  published: "Publish",
};

function errMessage(err: unknown): string {
  if (err instanceof EdgeApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "Request failed";
}

function asRows(data: unknown): SiteRow[] {
  return Array.isArray(data) ? (data as SiteRow[]) : [];
}

function pretty(value: unknown): string {
  try {
    return JSON.stringify(value ?? {}, null, 2);
  } catch {
    return "{}";
  }
}

function parseJsonObject(raw: string, label: string): Record<string, unknown> {
  const trimmed = raw.trim();
  if (!trimmed) return {};
  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error(`${label} must be a JSON object`);
    }
    return parsed as Record<string, unknown>;
  } catch (e) {
    if (e instanceof SyntaxError) throw new Error(`${label} must be valid JSON`);
    throw e;
  }
}

function statusTone(
  status: string | undefined,
): "success" | "warning" | "danger" | "default" {
  switch (status) {
    case "published":
    case "approved":
    case "active":
    case "sent":
      return "success";
    case "in_review":
    case "draft":
    case "sending":
      return "warning";
    case "failed":
    case "bounced":
    case "unsubscribed":
    case "archived":
      return "danger";
    default:
      return "default";
  }
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = () => {
      const result = String(reader.result ?? "");
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.readAsDataURL(file);
  });
}

export function SiteNewsletterPanel({
  canRead,
  canManage,
  canSend,
}: {
  canRead: boolean;
  canManage: boolean;
  canSend: boolean;
}) {
  const queryClient = useQueryClient();
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [subject, setSubject] = useState("");
  const [htmlBody, setHtmlBody] = useState("");
  const [textBody, setTextBody] = useState("");

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["edge", "site", "newsletter"] });
  };
  const noteOk = (text: string) => {
    setMsg(text);
    setErr(null);
    invalidate();
  };
  const noteErr = (e: unknown) => {
    setErr(errMessage(e));
    setMsg(null);
  };

  const subscribersQ = useQuery({
    queryKey: ["edge", "site", "newsletter", "subscribers"],
    enabled: canRead,
    queryFn: async () => {
      const { data } = await edgeApi.site.listNewsletterSubscribers();
      return asRows(data);
    },
  });

  const campaignsQ = useQuery({
    queryKey: ["edge", "site", "newsletter", "campaigns"],
    enabled: canRead,
    queryFn: async () => {
      const { data } = await edgeApi.site.listNewsletterCampaigns();
      return asRows(data);
    },
  });

  const statusMutation = useMutation({
    mutationFn: async (input: { id: string; status: string }) =>
      edgeApi.site.updateNewsletterSubscriberStatus(input.id, input.status),
    onSuccess: () => noteOk("Subscriber updated"),
    onError: noteErr,
  });

  const createMutation = useMutation({
    mutationFn: async () =>
      edgeApi.site.createNewsletterCampaign({
        code: code.trim(),
        subject: subject.trim(),
        htmlBody: htmlBody.trim() || undefined,
        textBody: textBody.trim() || undefined,
      }),
    onSuccess: () => {
      setCode("");
      setSubject("");
      setHtmlBody("");
      setTextBody("");
      noteOk("Campaign created");
    },
    onError: noteErr,
  });

  const sendMutation = useMutation({
    mutationFn: async (id: string) => edgeApi.site.sendNewsletterCampaign(id),
    onSuccess: () => noteOk("Campaign send started (Resend)"),
    onError: noteErr,
  });

  if (!canRead) {
    return (
      <EdgeEmptyState
        title="Newsletter locked"
        description="Requires platform:site:newsletter:read."
      />
    );
  }

  const subscribers = subscribersQ.data ?? [];
  const campaigns = campaignsQ.data ?? [];

  return (
    <section className="space-y-[var(--space-6)]">
      {msg ? (
        <p className="type-sm text-[var(--success)]" role="status">
          {msg}
        </p>
      ) : null}
      {err ? (
        <p className="type-sm text-[var(--danger)]" role="alert">
          {err}
        </p>
      ) : null}

      <p className="type-xs text-[var(--text-muted)]">
        Campaign emails go through Resend using SITE_RESEND_FROM / MAIL_FROM on
        the control plane.
      </p>

      <div className="space-y-[var(--space-3)]">
        <h3 className="type-sm font-medium">Subscribers</h3>
        {subscribersQ.isLoading ? (
          <EdgeLoadingState label="Loading subscribers…" />
        ) : subscribersQ.isError ? (
          <EdgeErrorState
            description={errMessage(subscribersQ.error)}
            onRetry={() => void subscribersQ.refetch()}
          />
        ) : subscribers.length === 0 ? (
          <EdgeEmptyState
            title="No subscribers"
            description="Public /newsletter/subscribe will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left type-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
                  <th className="py-2 pr-3 font-medium">Email</th>
                  <th className="py-2 pr-3 font-medium">Locale</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {subscribers.map((row) => (
                  <tr
                    key={String(row.id)}
                    className="border-b border-[var(--border)]"
                  >
                    <td className="py-2 pr-3">{String(row.email ?? "")}</td>
                    <td className="py-2 pr-3">{String(row.locale ?? "—")}</td>
                    <td className="py-2 pr-3">
                      <Select
                        className={fieldControlClass}
                        value={String(row.status ?? "active")}
                        disabled={!canManage || statusMutation.isPending}
                        onChange={(e) =>
                          statusMutation.mutate({
                            id: String(row.id),
                            status: e.target.value,
                          })
                        }
                        aria-label={`Subscriber status ${String(row.email ?? "")}`}
                      >
                        {SUBSCRIBER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </Select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {canManage ? (
        <div className="max-w-2xl space-y-[var(--space-3)]">
          <h3 className="type-sm font-medium">Create campaign</h3>
          <label className="block space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Code</span>
            <Input
              className={fieldControlClass}
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </label>
          <label className="block space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Subject</span>
            <Input
              className={fieldControlClass}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </label>
          <label className="block space-y-1">
            <span className="type-xs text-[var(--text-muted)]">HTML body</span>
            <Textarea
              className={`${fieldControlClass} min-h-28 font-mono type-xs`}
              value={htmlBody}
              onChange={(e) => setHtmlBody(e.target.value)}
            />
          </label>
          <label className="block space-y-1">
            <span className="type-xs text-[var(--text-muted)]">Text body</span>
            <Textarea
              className={`${fieldControlClass} min-h-20 font-mono type-xs`}
              value={textBody}
              onChange={(e) => setTextBody(e.target.value)}
            />
          </label>
          <Button
            type="button"
            onClick={() => createMutation.mutate()}
            disabled={
              createMutation.isPending || !code.trim() || !subject.trim()
            }
          >
            {createMutation.isPending ? "Creating…" : "Create campaign"}
          </Button>
        </div>
      ) : null}

      <div className="space-y-[var(--space-3)]">
        <h3 className="type-sm font-medium">Campaigns</h3>
        {campaignsQ.isLoading ? (
          <EdgeLoadingState label="Loading campaigns…" />
        ) : campaignsQ.isError ? (
          <EdgeErrorState
            description={errMessage(campaignsQ.error)}
            onRetry={() => void campaignsQ.refetch()}
          />
        ) : campaigns.length === 0 ? (
          <EdgeEmptyState
            title="No campaigns"
            description="Create a draft campaign above."
          />
        ) : (
          <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)]">
            {campaigns.map((campaign) => {
              const status = String(campaign.status ?? "draft");
              const canSendThis =
                canSend && (status === "draft" || status === "failed");
              return (
                <li
                  key={String(campaign.id)}
                  className="flex flex-wrap items-center justify-between gap-3 px-3 py-3"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="type-sm font-medium truncate">
                      {String(campaign.code ?? campaign.id)}
                    </p>
                    <p className="type-xs text-[var(--text-muted)] truncate">
                      {String(campaign.subject ?? "")}
                    </p>
                  </div>
                  <div className="flex items-center gap-[var(--space-2)]">
                    <Badge variant={statusTone(status)}>{status}</Badge>
                    {canSendThis ? (
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={sendMutation.isPending}
                        onClick={() =>
                          sendMutation.mutate(String(campaign.id))
                        }
                      >
                        Send
                      </Button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

export function SitePartnersPanel({
  canRead,
  canManage,
}: {
  canRead: boolean;
  canManage: boolean;
}) {
  const queryClient = useQueryClient();
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [useJson, setUseJson] = useState(false);
  const [editorText, setEditorText] = useState("");
  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [partnerType, setPartnerType] = useState("technology");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [summaryJson, setSummaryJson] = useState('{\n  "en": ""\n}');
  const [publicationStatus, setPublicationStatus] = useState("draft");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["edge", "site", "partners"] });
  };
  const noteOk = (text: string) => {
    setMsg(text);
    setErr(null);
    invalidate();
  };
  const noteErr = (e: unknown) => {
    setErr(errMessage(e));
    setMsg(null);
  };

  const listQ = useQuery({
    queryKey: ["edge", "site", "partners"],
    enabled: canRead,
    queryFn: async () => {
      const { data } = await edgeApi.site.listPartners();
      return asRows(data);
    },
  });

  const rows = listQ.data ?? [];
  const selected = useMemo(
    () => rows.find((r) => String(r.id ?? r.slug) === selectedKey) ?? null,
    [rows, selectedKey],
  );

  const loadRow = (row: SiteRow) => {
    const key = String(row.id ?? row.slug ?? "");
    setSelectedKey(key);
    setEditorText(pretty(row));
    setSlug(String(row.slug ?? ""));
    setName(String(row.name ?? ""));
    setPartnerType(String(row.partnerType ?? "technology"));
    setWebsiteUrl(String(row.websiteUrl ?? ""));
    setSummaryJson(pretty(row.summary ?? { en: "" }));
    setPublicationStatus(String(row.publicationStatus ?? "draft"));
  };

  const clearForm = () => {
    setSelectedKey(null);
    setEditorText("");
    setSlug("");
    setName("");
    setPartnerType("technology");
    setWebsiteUrl("");
    setSummaryJson('{\n  "en": ""\n}');
    setPublicationStatus("draft");
  };

  const buildBody = (): Record<string, unknown> => {
    if (useJson) {
      return parseJsonObject(editorText, "Partner JSON");
    }
    return {
      ...(selected?.id ? { id: selected.id } : {}),
      slug: slug.trim(),
      name: name.trim(),
      partnerType: partnerType.trim() || "technology",
      websiteUrl: websiteUrl.trim() || null,
      summary: parseJsonObject(summaryJson, "Summary"),
      publicationStatus,
    };
  };

  const saveMutation = useMutation({
    mutationFn: async () => edgeApi.site.upsertPartner(buildBody()),
    onSuccess: () => noteOk("Partner saved"),
    onError: noteErr,
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => edgeApi.site.deletePartner(id),
    onSuccess: () => {
      clearForm();
      noteOk("Partner deleted");
    },
    onError: noteErr,
  });

  const logoMutation = useMutation({
    mutationFn: async (file: File) => {
      if (!selected?.id) throw new Error("Select a saved partner first");
      const base64 = await readFileAsBase64(file);
      return edgeApi.site.uploadPartnerLogo(String(selected.id), {
        filename: file.name,
        mimeType: file.type || "application/octet-stream",
        base64,
      });
    },
    onSuccess: () => noteOk("Logo uploaded (R2)"),
    onError: noteErr,
  });

  const publishMutation = useMutation({
    mutationFn: async (status: string) => {
      if (!selected) throw new Error("Select a partner first");
      const id = String(selected.id ?? selected.slug);
      try {
        return await edgeApi.site.transition("partner", id, status);
      } catch {
        const body = {
          ...buildBody(),
          slug: String(selected.slug ?? slug),
          name: String(selected.name ?? name),
          publicationStatus: status,
        };
        return edgeApi.site.upsertPartner(body);
      }
    },
    onSuccess: (_d, status) => noteOk(`Partner → ${status}`),
    onError: noteErr,
  });

  if (!canRead) {
    return (
      <EdgeEmptyState
        title="Partners locked"
        description="Requires platform:site:read or partners:manage."
      />
    );
  }

  return (
    <section className="space-y-[var(--space-4)]">
      {msg ? (
        <p className="type-sm text-[var(--success)]" role="status">
          {msg}
        </p>
      ) : null}
      {err ? (
        <p className="type-sm text-[var(--danger)]" role="alert">
          {err}
        </p>
      ) : null}

      {listQ.isLoading ? (
        <EdgeLoadingState label="Loading partners…" />
      ) : listQ.isError ? (
        <EdgeErrorState
          description={errMessage(listQ.error)}
          onRetry={() => void listQ.refetch()}
        />
      ) : (
        <EdgeStudioSplit
          master={
            <div className="space-y-[var(--space-2)]">
              {canManage ? (
                <Button type="button" variant="secondary" onClick={clearForm}>
                  New partner
                </Button>
              ) : null}
              {rows.length === 0 ? (
                <EdgeEmptyState
                  title="No partners"
                  description="Create a partner to publish on adge-site."
                />
              ) : (
                <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)]">
                  {rows.map((row) => {
                    const key = String(row.id ?? row.slug);
                    const active = key === selectedKey;
                    return (
                      <li key={key}>
                        <button
                          type="button"
                          className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left type-sm ${
                            active
                              ? "bg-[var(--bg-muted)]"
                              : "hover:bg-[var(--bg-muted)]/60"
                          }`}
                          onClick={() => loadRow(row)}
                        >
                          <span className="truncate font-medium">
                            {String(row.name ?? row.slug ?? key)}
                          </span>
                          <Badge
                            variant={statusTone(
                              row.publicationStatus as string | undefined,
                            )}
                          >
                            {String(row.publicationStatus ?? "—")}
                          </Badge>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          }
          detail={
            <div className="space-y-[var(--space-3)]">
              <div className="flex flex-wrap items-center gap-[var(--space-2)]">
                <label className="flex items-center gap-2 type-xs text-[var(--text-muted)]">
                  <input
                    type="checkbox"
                    checked={useJson}
                    onChange={(e) => setUseJson(e.target.checked)}
                  />
                  JSON editor
                </label>
              </div>

              {useJson ? (
                <Textarea
                  className={`${fieldControlClass} min-h-64 font-mono type-xs`}
                  value={editorText}
                  onChange={(e) => setEditorText(e.target.value)}
                  aria-label="Partner JSON"
                />
              ) : (
                <div className="grid max-w-2xl gap-[var(--space-3)] sm:grid-cols-2">
                  <label className="block space-y-1">
                    <span className="type-xs text-[var(--text-muted)]">Slug</span>
                    <Input
                      className={fieldControlClass}
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="type-xs text-[var(--text-muted)]">Name</span>
                    <Input
                      className={fieldControlClass}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="type-xs text-[var(--text-muted)]">
                      Partner type
                    </span>
                    <Input
                      className={fieldControlClass}
                      value={partnerType}
                      onChange={(e) => setPartnerType(e.target.value)}
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="type-xs text-[var(--text-muted)]">
                      Website URL
                    </span>
                    <Input
                      className={fieldControlClass}
                      value={websiteUrl}
                      onChange={(e) => setWebsiteUrl(e.target.value)}
                    />
                  </label>
                  <label className="block space-y-1 sm:col-span-2">
                    <span className="type-xs text-[var(--text-muted)]">
                      Summary JSON
                    </span>
                    <Textarea
                      className={`${fieldControlClass} min-h-24 font-mono type-xs`}
                      value={summaryJson}
                      onChange={(e) => setSummaryJson(e.target.value)}
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="type-xs text-[var(--text-muted)]">
                      Publication status
                    </span>
                    <Select
                      className={fieldControlClass}
                      value={publicationStatus}
                      onChange={(e) => setPublicationStatus(e.target.value)}
                    >
                      {["draft", "in_review", "approved", "published", "archived"].map(
                        (s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ),
                      )}
                    </Select>
                  </label>
                  {selected?.logoUrl ? (
                    <div className="space-y-1">
                      <span className="type-xs text-[var(--text-muted)]">
                        Logo
                      </span>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={String(selected.logoUrl)}
                        alt=""
                        className="h-12 w-auto max-w-[160px] object-contain"
                      />
                    </div>
                  ) : null}
                </div>
              )}

              {canManage ? (
                <div className="flex flex-wrap gap-[var(--space-2)]">
                  <Button
                    type="button"
                    onClick={() => saveMutation.mutate()}
                    disabled={
                      saveMutation.isPending ||
                      (!useJson && (!slug.trim() || !name.trim()))
                    }
                  >
                    Save
                  </Button>
                  {PARTNER_WORKFLOW.map((status) => (
                    <Button
                      key={status}
                      type="button"
                      variant="secondary"
                      disabled={!selected || publishMutation.isPending}
                      onClick={() => publishMutation.mutate(status)}
                    >
                      {PARTNER_WORKFLOW_LABELS[status]}
                    </Button>
                  ))}
                  {selected?.id ? (
                    <>
                      <Input
                        type="file"
                        accept="image/*"
                        className={fieldControlClass}
                        aria-label="Partner logo"
                        disabled={logoMutation.isPending}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) logoMutation.mutate(file);
                          e.target.value = "";
                        }}
                      />
                      <Button
                        type="button"
                        variant="danger"
                        disabled={deleteMutation.isPending}
                        onClick={() =>
                          deleteMutation.mutate(String(selected.id))
                        }
                      >
                        Delete
                      </Button>
                    </>
                  ) : null}
                </div>
              ) : null}
            </div>
          }
        />
      )}
    </section>
  );
}

export function SiteMediaUploadPanel({
  canManage,
  onUploaded,
}: {
  canManage: boolean;
  onUploaded?: (url: string) => void;
}) {
  const [code, setCode] = useState("");
  const [altEn, setAltEn] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      if (!code.trim()) throw new Error("Code is required");
      const base64 = await readFileAsBase64(file);
      return edgeApi.site.uploadMedia({
        code: code.trim(),
        filename: file.name,
        mimeType: file.type || "application/octet-stream",
        base64,
        alt: { en: altEn.trim() || file.name },
      });
    },
    onSuccess: (res) => {
      const data = (res as { data?: SiteRow }).data ?? {};
      const nextUrl = String((data as SiteRow).url ?? "");
      setUrl(nextUrl || null);
      setMsg(nextUrl ? `Uploaded → ${nextUrl}` : "Uploaded");
      setErr(null);
      void queryClient.invalidateQueries({ queryKey: ["edge", "site"] });
      if (nextUrl) onUploaded?.(nextUrl);
    },
    onError: (e) => {
      setErr(errMessage(e));
      setMsg(null);
    },
  });

  if (!canManage) return null;

  return (
    <div className="max-w-2xl space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] p-[var(--space-3)]">
      <p className="type-sm font-medium">R2 / S3 upload</p>
      <p className="type-xs text-[var(--text-muted)]">
        Uploads via uploadMedia — public URL uses SITE_ASSET_PUBLIC_BASE_URL when
        configured.
      </p>
      <label className="block space-y-1">
        <span className="type-xs text-[var(--text-muted)]">Code</span>
        <Input
          className={fieldControlClass}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="hero vertical image key"
        />
      </label>
      <label className="block space-y-1">
        <span className="type-xs text-[var(--text-muted)]">Alt (en)</span>
        <Input
          className={fieldControlClass}
          value={altEn}
          onChange={(e) => setAltEn(e.target.value)}
        />
      </label>
      <Input
        type="file"
        className={fieldControlClass}
        aria-label="Upload media file"
        disabled={uploadMutation.isPending || !code.trim()}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) uploadMutation.mutate(file);
          e.target.value = "";
        }}
      />
      {msg ? (
        <p className="type-sm text-[var(--success)] break-all" role="status">
          {msg}
        </p>
      ) : null}
      {err ? (
        <p className="type-sm text-[var(--danger)]" role="alert">
          {err}
        </p>
      ) : null}
      {url ? (
        <p className="type-xs text-[var(--text-muted)] break-all">
          Public URL: {url}
        </p>
      ) : null}
    </div>
  );
}
