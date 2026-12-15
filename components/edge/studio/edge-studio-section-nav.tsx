"use client";

import Link from "next/link";
import {
  Activity,
  Award,
  Bell,
  BellRing,
  BookOpen,
  Boxes,
  Building2,
  CalendarClock,
  CheckCircle2,
  CircleDot,
  ClipboardList,
  CreditCard,
  FileSearch,
  FileText,
  GitBranch,
  Handshake,
  History,
  Image,
  LayoutDashboard,
  ListTodo,
  Package,
  Palette,
  Radio,
  RefreshCw,
  Rocket,
  Scale,
  Server,
  Settings2,
  Shield,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Store,
  Tags,
  TrendingUp,
  Users,
  Workflow,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type StudioSectionItem = {
  id: string;
  label: string;
  description?: string;
  disabled?: boolean;
};

export type StudioSectionGroup = {
  title: string;
  items: StudioSectionItem[];
};

const STUDIO_SECTION_ICONS: Record<string, LucideIcon> = {
  overview: LayoutDashboard,
  services: Server,
  alerts: BellRing,
  incidents: Bell,
  problems: ShieldAlert,
  changes: GitBranch,
  releases: Rocket,
  notifications: Bell,
  maintenance: Wrench,
  requests: ClipboardList,
  tasks: ListTodo,
  oncall: CalendarClock,
  reliability: Activity,
  recovery: RefreshCw,
  runbooks: BookOpen,
  status: Radio,
  risks: ShieldAlert,
  automation: Workflow,
  products: Package,
  verticals: Building2,
  plans: Tags,
  forms: FileText,
  prospects: Users,
  leads: Handshake,
  applications: ClipboardList,
  documents: FileText,
  quotes: FileSearch,
  checkout: CreditCard,
  journeys: Workflow,
  analytics: TrendingUp,
  accounts: Building2,
  customers: Users,
  invoices: FileText,
  payments: CreditCard,
  billing: CreditCard,
  pipeline: Workflow,
  settings: Settings2,
  security: Shield,
  directory: Users,
  roles: Shield,
  permissions: Shield,
  integrations: Boxes,
  markets: Store,
  readiness: CheckCircle2,
  registry: Boxes,
  configuration: SlidersHorizontal,
  experience: Sparkles,
  onboarding: Rocket,
  lifecycle: RefreshCw,
  reconciliation: Scale,
  certification: Award,
  evidence: FileSearch,
  activation: CheckCircle2,
  tenants: Building2,
  sales: TrendingUp,
  identity: Palette,
  pages: FileText,
  media: Image,
  offer: Tags,
  publishing: Rocket,
  activity: History,
};

export function EdgeStudioSectionNav({
  groups,
  value,
  pathname,
  searchParams,
  onNavigate,
  className,
}: {
  groups: StudioSectionGroup[];
  value: string;
  pathname: string;
  searchParams: { toString(): string };
  onNavigate?: () => void;
  className?: string;
}) {
  function hrefForSection(id: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("section", id);
    return `${pathname}?${params.toString()}`;
  }

  const requestedSection = new URLSearchParams(searchParams.toString()).get(
    "section",
  );
  const activeSection =
    requestedSection &&
    groups.some((group) =>
      group.items.some((item) => item.id === requestedSection),
    )
      ? requestedSection
      : value;

  return (
    <nav
      aria-label="Sections de l’espace"
      className={cn(
        "ml-3 flex flex-col gap-[var(--space-3)] border-l border-[var(--border)] pl-3",
        className,
      )}
      data-testid="edge-studio-section-nav"
    >
      {groups.map((group) => {
        const hasDuplicateHeading = group.items.some(
          (item) => item.label === group.title,
        );
        return (
          <div key={group.title} className="space-y-[var(--space-1)]">
            {!hasDuplicateHeading ? (
              <p className="px-[var(--space-2)] type-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                {group.title}
              </p>
            ) : null}
            <ul className="flex flex-col gap-0.5">
              {group.items.map((item) => {
                const active = item.id === activeSection;
                const Icon = STUDIO_SECTION_ICONS[item.id] ?? CircleDot;
                return (
                  <li key={item.id}>
                    {item.disabled ? (
                      <span
                        aria-disabled="true"
                        title={item.description}
                        className="flex min-h-[var(--touch-min)] cursor-not-allowed items-center gap-[var(--space-2)] rounded-[var(--radius-sm)] px-[var(--space-3)] type-sm text-[var(--text-muted)] opacity-50"
                      >
                        <Icon className="size-4 shrink-0" aria-hidden />
                        {item.label}
                      </span>
                    ) : (
                      <Link
                        href={hrefForSection(item.id)}
                        aria-current={active ? "page" : undefined}
                        onClick={onNavigate}
                        title={item.description}
                        className={cn(
                          "relative flex min-h-[var(--touch-min)] items-center gap-[var(--space-2)] rounded-[var(--radius-sm)] px-[var(--space-3)] type-sm transition-colors",
                          active
                            ? "bg-[var(--primary-soft)] font-semibold text-[var(--primary)] before:absolute before:left-0 before:h-5 before:w-1 before:rounded-r-full before:bg-[var(--primary)]"
                            : "text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]",
                        )}
                      >
                        <Icon className="size-4 shrink-0" aria-hidden />
                        <span className="min-w-0 truncate">{item.label}</span>
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
