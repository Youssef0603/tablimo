import Link from "next/link";
import type { ReactNode } from "react";
import { IconChevronLeft } from "@/components/icons";
import { cn } from "@/lib/cn";

/** Page title row of the admin panel. */
export function AdminHeader({ title, subtitle, back, actions }: { title: ReactNode; subtitle?: ReactNode; back?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back && <Link href={back} className="mb-2 inline-flex items-center gap-1 text-sm font-semibold text-ink-muted hover:text-ink"><IconChevronLeft size={16} /> Retour</Link>}
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <div className="mt-1 text-sm text-ink-muted">{subtitle}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** A white panel with an optional title. */
export function Panel({ title, description, children, className }: { title?: ReactNode; description?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-xl border border-line bg-surface p-5", className)}>
      {title && <h2 className="font-semibold">{title}</h2>}
      {description && <p className="mt-0.5 text-sm text-ink-muted">{description}</p>}
      <div className={title || description ? "mt-4" : undefined}>{children}</div>
    </section>
  );
}

const TONES = { green: "bg-success-soft text-success", red: "bg-danger-soft text-danger", amber: "bg-warning-soft text-warning", grey: "bg-surface-muted text-ink-muted" };
export function Badge({ tone, children }: { tone: keyof typeof TONES; children: ReactNode }) {
  return <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold", TONES[tone])}>{children}</span>;
}
