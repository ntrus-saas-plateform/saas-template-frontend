"use client";

/**
 * Billing reference data the finance team maintains from the console: exchange rates, revenue
 * recognition policies, payment-provider settlement statements and billing-profile history.
 * Amounts stay decimal strings end to end; the backend checks that a settlement balances.
 */
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { edgeApi, EdgeApiError } from "@/lib/api/edge";
import { EdgeEmptyState, EdgeErrorState, EdgeLoadingState } from "@/components/edge/states";
import { EdgePermissionGate } from "@/components/edge/permission-gate";
import { EdgeFormModal } from "@/components/edge/forms/edge-form-modal";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { StatusBadge } from "@/components/ui/status-badge";

type Row = Record<string, unknown>;

const rows = (payload: unknown): Row[] => {
  const data = payload && typeof payload === "object" && "data" in payload ? (payload as { data: unknown }).data : payload;
  if (Array.isArray(data)) return data as Row[];
  const items = (data as { items?: unknown })?.items;
  return Array.isArray(items) ? (items as Row[]) : [];
};
const s = (v: unknown) => (v === null || v === undefined || v === "" ? "—" : String(v));
const errorText = (e: unknown) =>
  e instanceof EdgeApiError || e instanceof Error ? e.message : "La requête a échoué.";
const day = (v: unknown) =>
  typeof v === "string" || v instanceof Date
    ? new Date(v as string).toLocaleDateString("fr-FR", { dateStyle: "medium" })
    : "—";
/** Decimal strings rendered with grouping, without float rounding. */
function amount(v: unknown, currency?: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  const [int, frac] = String(v).split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const cents = (frac ?? "").padEnd(2, "0").slice(0, Math.max(2, (frac ?? "").replace(/0+$/, "").length));
  return `${grouped}.${cents}${currency ? ` ${String(currency)}` : ""}`;
}

const CURRENCY = /^[A-Z]{3}$/;
const DECIMAL = /^\d{1,15}(\.\d{1,8})?$/;

const tableClass = "w-full min-w-[560px] border-collapse type-sm [font-variant-numeric:tabular-nums]";
const thClass =
  "border-b border-[var(--border)] px-[var(--space-3)] py-[var(--space-2)] text-left type-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]";
const tdClass = "border-b border-[var(--border)] px-[var(--space-3)] py-[var(--space-2)] align-top";
const numClass = `${tdClass} text-right`;

function PanelHeader({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="type-md font-semibold">{title}</h2>
        <p className="type-sm text-[var(--text-secondary)]">{description}</p>
      </div>
      {action}
    </div>
  );
}

const panelClass =
  "space-y-[var(--space-3)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--bg-surface)] p-[var(--space-5)]";

// ---------------------------------------------------------------------------

export function FxRatesPanel() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ baseCurrency: "EUR", quoteCurrency: "", rate: "", source: "MANUAL" });
  const [error, setError] = useState<string | null>(null);
  const fxQ = useQuery({ queryKey: ["edge", "billing", "fx"], queryFn: () => edgeApi.listBillingFxRates() });
  const create = useMutation({
    mutationFn: () =>
      edgeApi.createBillingFxRate({
        baseCurrency: form.baseCurrency,
        quoteCurrency: form.quoteCurrency,
        rate: form.rate.trim(),
        source: form.source.trim() || "MANUAL",
      }),
    onSuccess: async () => {
      setOpen(false);
      setForm((f) => ({ ...f, quoteCurrency: "", rate: "" }));
      await qc.invalidateQueries({ queryKey: ["edge", "billing", "fx"] });
    },
    onError: (e) => setError(errorText(e)),
  });
  const list = rows(fxQ.data);
  const submit = () => {
    if (!CURRENCY.test(form.baseCurrency) || !CURRENCY.test(form.quoteCurrency))
      return setError("Les devises sont des codes ISO à trois lettres, comme EUR ou XAF.");
    if (form.baseCurrency === form.quoteCurrency) return setError("Choisissez deux devises différentes.");
    if (!DECIMAL.test(form.rate.trim()) || !(Number(form.rate) > 0)) return setError("Le taux est un nombre décimal positif.");
    setError(null);
    create.mutate();
  };

  return (
    <section className={panelClass} aria-label="Taux de change">
      <PanelHeader
        title="Taux de change"
        description="Taux utilisés pour convertir les montants entre devises. Un nouveau taux pour une paire en devient la version suivante."
        action={
          <EdgePermissionGate permission="platform:billing:policies:manage">
            <Button size="sm" onClick={() => { setError(null); setOpen(true); }}>
              Ajouter un taux
            </Button>
          </EdgePermissionGate>
        }
      />
      {fxQ.isLoading ? <EdgeLoadingState /> : null}
      {fxQ.isError ? <EdgeErrorState description={errorText(fxQ.error)} onRetry={() => void fxQ.refetch()} /> : null}
      {fxQ.isSuccess && !list.length ? (
        <EdgeEmptyState title="Aucun taux de change" description="Ajoutez les taux dont votre facturation a besoin pour convertir les montants." />
      ) : null}
      {list.length ? (
        <div className="overflow-x-auto">
          <table className={tableClass}>
            <thead>
              <tr>
                <th className={thClass}>Paire</th>
                <th className={`${thClass} text-right`}>Taux</th>
                <th className={thClass}>Source</th>
                <th className={`${thClass} text-right`}>Version</th>
                <th className={thClass}>En vigueur</th>
              </tr>
            </thead>
            <tbody>
              {list.map((fx, i) => (
                <tr key={s(fx.id) + i}>
                  <td className={tdClass}>
                    {s(fx.baseCurrency)} → {s(fx.quoteCurrency)}
                  </td>
                  <td className={numClass}>{s(fx.rate)}</td>
                  <td className={tdClass}>{s(fx.source)}</td>
                  <td className={numClass}>{s(fx.version)}</td>
                  <td className={tdClass}>{day(fx.effectiveAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <EdgeFormModal
        open={open}
        onOpenChange={setOpen}
        title="Ajouter un taux de change"
        description="1 unité de la devise de base vaut le taux dans la devise de cotation."
        submitLabel="Ajouter le taux"
        submitting={create.isPending}
        error={error}
        onSubmit={submit}
      >
        <div className="grid gap-[var(--space-3)] sm:grid-cols-2">
          <Field label="Devise de base" required>
            <Input value={form.baseCurrency} maxLength={3} onChange={(e) => setForm({ ...form, baseCurrency: e.target.value.toUpperCase() })} />
          </Field>
          <Field label="Devise de cotation" required>
            <Input value={form.quoteCurrency} maxLength={3} onChange={(e) => setForm({ ...form, quoteCurrency: e.target.value.toUpperCase() })} />
          </Field>
          <Field label="Taux" required hint="Jusqu’à 8 décimales.">
            <Input inputMode="decimal" value={form.rate} onChange={(e) => setForm({ ...form, rate: e.target.value })} />
          </Field>
          <Field label="Source" hint="Provenance du taux.">
            <Input value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} />
          </Field>
        </div>
      </EdgeFormModal>
    </section>
  );
}

// ---------------------------------------------------------------------------

const METHODS = [
  { value: "CASH_BASED_NET", label: "Encaissement, net des frais" },
  { value: "BILLING_BASED", label: "À la facturation" },
  { value: "DEFERRED_MANUAL", label: "Différé, reconnu manuellement" },
] as const;

export function RevenuePoliciesPanel() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<{ code: string; method: (typeof METHODS)[number]["value"]; status: "ACTIVE" | "INACTIVE" }>({
    code: "",
    method: "CASH_BASED_NET",
    status: "ACTIVE",
  });
  const [error, setError] = useState<string | null>(null);
  const policiesQ = useQuery({ queryKey: ["edge", "billing", "revenue-policies"], queryFn: () => edgeApi.listRevenuePolicies() });
  const save = useMutation({
    mutationFn: () => edgeApi.upsertRevenuePolicy({ code: form.code, method: form.method, status: form.status }),
    onSuccess: async () => {
      setOpen(false);
      await qc.invalidateQueries({ queryKey: ["edge", "billing", "revenue-policies"] });
    },
    onError: (e) => setError(errorText(e)),
  });
  const list = rows(policiesQ.data);
  const methodLabel = (m: unknown) => METHODS.find((x) => x.value === m)?.label ?? s(m);

  return (
    <section className={panelClass} aria-label="Reconnaissance du revenu">
      <PanelHeader
        title="Reconnaissance du revenu"
        description="Comment les montants facturés deviennent du revenu reconnu. Activer une politique désactive les autres."
        action={
          <EdgePermissionGate permission="platform:billing:policies:manage">
            <Button
              size="sm"
              onClick={() => {
                setError(null);
                setForm({ code: "", method: "CASH_BASED_NET", status: "ACTIVE" });
                setOpen(true);
              }}
            >
              Nouvelle politique
            </Button>
          </EdgePermissionGate>
        }
      />
      {policiesQ.isLoading ? <EdgeLoadingState /> : null}
      {policiesQ.isError ? <EdgeErrorState description={errorText(policiesQ.error)} onRetry={() => void policiesQ.refetch()} /> : null}
      {policiesQ.isSuccess && !list.length ? (
        <EdgeEmptyState title="Aucune politique de revenu" description="Créez la politique qui encadre la reconnaissance du revenu." />
      ) : null}
      {list.length ? (
        <ul className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)]">
          {list.map((p, i) => (
            <li key={s(p.id) + i} className="flex flex-wrap items-center justify-between gap-3 px-[var(--space-4)] py-[var(--space-3)] type-sm">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-medium">{s(p.code)}</span>
                  <StatusBadge label={s(p.status)} />
                </div>
                <p className="type-xs text-[var(--text-muted)]">
                  {methodLabel(p.method)} · version {s(p.version)}
                </p>
              </div>
              <EdgePermissionGate permission="platform:billing:policies:manage">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setError(null);
                    setForm({
                      code: String(p.code ?? ""),
                      method: (METHODS.find((m) => m.value === p.method)?.value ?? "CASH_BASED_NET"),
                      status: p.status === "INACTIVE" ? "INACTIVE" : "ACTIVE",
                    });
                    setOpen(true);
                  }}
                >
                  Modifier
                </Button>
              </EdgePermissionGate>
            </li>
          ))}
        </ul>
      ) : null}
      <EdgeFormModal
        open={open}
        onOpenChange={setOpen}
        title="Politique de reconnaissance du revenu"
        description="L’enregistrement crée une nouvelle version de la politique."
        submitLabel="Enregistrer la politique"
        submitting={save.isPending}
        error={error}
        onSubmit={() => {
          if (!/^[A-Z][A-Z0-9_]{1,63}$/.test(form.code)) return setError("Le code utilise des majuscules, des chiffres et des tirets bas.");
          setError(null);
          save.mutate();
        }}
      >
        <div className="grid gap-[var(--space-3)]">
          <Field label="Code" required hint="Par exemple REVENUE_DEFAULT.">
            <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, "_") })} />
          </Field>
          <Field label="Méthode de reconnaissance" required>
            <Select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value as typeof form.method })}>
              {METHODS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Statut">
            <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as typeof form.status })}>
              <option value="ACTIVE">Actif</option>
              <option value="INACTIVE">Inactif</option>
            </Select>
          </Field>
        </div>
      </EdgeFormModal>
    </section>
  );
}

// ---------------------------------------------------------------------------

const emptySettlement = {
  provider: "",
  merchantAccount: "",
  settlementDate: "",
  currency: "EUR",
  grossAmount: "",
  fees: "0",
  refunds: "0",
  chargebacks: "0",
  bankReference: "",
};

/** Net = gross − fees − refunds − chargebacks, computed on cents to avoid float drift. */
function netOf(f: typeof emptySettlement): string | null {
  const parts = [f.grossAmount, f.fees || "0", f.refunds || "0", f.chargebacks || "0"].map((v) => v.trim());
  if (!parts.every((v) => DECIMAL.test(v))) return null;
  const cents = parts.map((v) => Math.round(Number(v) * 100));
  const net = cents[0] - cents[1] - cents[2] - cents[3];
  const sign = net < 0 ? "-" : "";
  const abs = Math.abs(net);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}

export function SettlementsPanel() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptySettlement);
  const [error, setError] = useState<string | null>(null);
  const settlementsQ = useQuery({ queryKey: ["edge", "billing", "settlements"], queryFn: () => edgeApi.listBillingSettlements() });
  const net = netOf(form);
  const create = useMutation({
    mutationFn: () =>
      edgeApi.createBillingSettlement({
        provider: form.provider.trim(),
        merchantAccount: form.merchantAccount.trim() || null,
        settlementDate: form.settlementDate,
        grossAmount: form.grossAmount.trim(),
        fees: form.fees.trim() || "0",
        refunds: form.refunds.trim() || "0",
        chargebacks: form.chargebacks.trim() || "0",
        netAmount: net ?? "",
        currency: form.currency,
        bankReference: form.bankReference.trim() || null,
      }),
    onSuccess: async () => {
      setOpen(false);
      setForm(emptySettlement);
      await qc.invalidateQueries({ queryKey: ["edge", "billing", "settlements"] });
    },
    onError: (e) => setError(errorText(e)),
  });
  const list = rows(settlementsQ.data);
  const set = (k: keyof typeof emptySettlement) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: k === "currency" ? e.target.value.toUpperCase() : e.target.value });

  return (
    <section className={panelClass} aria-label="Règlements des prestataires">
      <PanelHeader
        title="Règlements des prestataires"
        description="Versements déclarés par les prestataires de paiement, rapprochés des paiements lors du rapprochement."
        action={
          <EdgePermissionGate permission="platform:billing:reconciliation:execute">
            <Button size="sm" onClick={() => { setError(null); setOpen(true); }}>
              Enregistrer un règlement
            </Button>
          </EdgePermissionGate>
        }
      />
      {settlementsQ.isLoading ? <EdgeLoadingState /> : null}
      {settlementsQ.isError ? (
        <EdgeErrorState description={errorText(settlementsQ.error)} onRetry={() => void settlementsQ.refetch()} />
      ) : null}
      {settlementsQ.isSuccess && !list.length ? (
        <EdgeEmptyState title="Aucun règlement" description="Enregistrez chaque relevé de versement du prestataire pour le rapprocher." />
      ) : null}
      {list.length ? (
        <div className="overflow-x-auto">
          <table className={tableClass}>
            <thead>
              <tr>
                <th className={thClass}>Date</th>
                <th className={thClass}>Prestataire</th>
                <th className={`${thClass} text-right`}>Brut</th>
                <th className={`${thClass} text-right`}>Déductions</th>
                <th className={`${thClass} text-right`}>Net</th>
                <th className={thClass}>Statut</th>
              </tr>
            </thead>
            <tbody>
              {list.map((b, i) => {
                const deductions = [b.fees, b.refunds, b.chargebacks].reduce<number>(
                  (sum, v) => sum + Math.round(Number(v ?? 0) * 100),
                  0,
                );
                return (
                  <tr key={s(b.id) + i}>
                    <td className={tdClass}>{day(b.settlementDate)}</td>
                    <td className={tdClass}>
                      {s(b.provider)}
                      {b.bankReference ? <span className="block type-xs text-[var(--text-muted)]">{s(b.bankReference)}</span> : null}
                    </td>
                    <td className={numClass}>{amount(b.grossAmount, b.currency)}</td>
                    <td className={numClass}>{amount((deductions / 100).toFixed(2), b.currency)}</td>
                    <td className={`${numClass} font-medium`}>{amount(b.netAmount, b.currency)}</td>
                    <td className={tdClass}>{b.status ? <StatusBadge label={s(b.status)} /> : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
      <EdgeFormModal
        open={open}
        onOpenChange={setOpen}
        title="Enregistrer un règlement"
        description="Recopiez les chiffres du relevé de versement du prestataire. Le montant net est calculé."
        submitLabel="Enregistrer le règlement"
        submitting={create.isPending}
        error={error}
        size="lg"
        dirty={form.grossAmount !== ""}
        onSubmit={() => {
          if (!form.provider.trim() || !form.settlementDate) return setError("Le prestataire et la date de règlement sont obligatoires.");
          if (!CURRENCY.test(form.currency)) return setError("La devise est un code ISO à trois lettres.");
          if (net === null) return setError("Les montants sont des nombres décimaux, par exemple 1250.00.");
          setError(null);
          create.mutate();
        }}
      >
        <div className="grid gap-[var(--space-3)] sm:grid-cols-2">
          <Field label="Prestataire" required>
            <Input value={form.provider} onChange={set("provider")} placeholder="stripe" />
          </Field>
          <Field label="Compte marchand">
            <Input value={form.merchantAccount} onChange={set("merchantAccount")} />
          </Field>
          <Field label="Date de règlement" required>
            <Input type="date" value={form.settlementDate} onChange={set("settlementDate")} />
          </Field>
          <Field label="Devise" required>
            <Input value={form.currency} maxLength={3} onChange={set("currency")} />
          </Field>
          <Field label="Montant brut" required>
            <Input inputMode="decimal" value={form.grossAmount} onChange={set("grossAmount")} />
          </Field>
          <Field label="Frais">
            <Input inputMode="decimal" value={form.fees} onChange={set("fees")} />
          </Field>
          <Field label="Remboursements">
            <Input inputMode="decimal" value={form.refunds} onChange={set("refunds")} />
          </Field>
          <Field label="Rétrofacturations">
            <Input inputMode="decimal" value={form.chargebacks} onChange={set("chargebacks")} />
          </Field>
          <Field label="Référence bancaire">
            <Input value={form.bankReference} onChange={set("bankReference")} />
          </Field>
          <div className="flex flex-col justify-end">
            <p className="type-xs text-[var(--text-muted)]">Montant net</p>
            <p className="type-md font-semibold [font-variant-numeric:tabular-nums]" aria-live="polite">
              {net === null ? "—" : amount(net, form.currency)}
            </p>
          </div>
        </div>
      </EdgeFormModal>
    </section>
  );
}

// ---------------------------------------------------------------------------

export function BillingProfileHistory({ accountId }: { accountId: string }) {
  const profilesQ = useQuery({
    queryKey: ["edge", "billing", "profiles", accountId],
    queryFn: () => edgeApi.listBillingAccountProfiles(accountId),
    enabled: Boolean(accountId),
  });
  const list = rows(profilesQ.data);
  return (
    <section className={panelClass} aria-label="Historique du profil de facturation">
      <PanelHeader title="Historique du profil de facturation" description="Chaque changement de l’identité juridique ou des conditions crée une nouvelle version." />
      {profilesQ.isLoading ? <EdgeLoadingState /> : null}
      {profilesQ.isError ? <EdgeErrorState description={errorText(profilesQ.error)} onRetry={() => void profilesQ.refetch()} /> : null}
      {profilesQ.isSuccess && !list.length ? (
        <EdgeEmptyState title="Aucun profil de facturation" description="Ce compte n’a pas encore de profil de facturation." />
      ) : null}
      {list.length ? (
        <div className="overflow-x-auto">
          <table className={tableClass}>
            <thead>
              <tr>
                <th className={`${thClass} text-right`}>Version</th>
                <th className={thClass}>Raison sociale</th>
                <th className={thClass}>Pays</th>
                <th className={thClass}>Devise</th>
                <th className={`${thClass} text-right`}>Conditions de paiement</th>
                <th className={thClass}>Valable à partir du</th>
              </tr>
            </thead>
            <tbody>
              {list.map((p, i) => (
                <tr key={s(p.id) + i}>
                  <td className={numClass}>
                    {s(p.version)}
                    {p.isCurrent ? <span className="ml-2"><StatusBadge label="CURRENT" /></span> : null}
                  </td>
                  <td className={tdClass}>
                    {s(p.legalName)}
                    {p.tradeName ? <span className="block type-xs text-[var(--text-muted)]">{s(p.tradeName)}</span> : null}
                  </td>
                  <td className={tdClass}>{s(p.country)}</td>
                  <td className={tdClass}>{s(p.currency)}</td>
                  <td className={numClass}>{p.paymentTermsDays != null ? `${s(p.paymentTermsDays)} days` : "—"}</td>
                  <td className={tdClass}>{day(p.validFrom)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}
