import Link from "next/link";
import type { ReactNode } from "react";
import type { Dict } from "@/i18n";
import { cn } from "@/lib/cn";

/** Page title: small coloured section label, title, help text; optional key figure on the right. */
export function AdminHeader({ eyebrow, title, subtitle, kpi, actions }: {
  eyebrow?: string; title: ReactNode; subtitle?: ReactNode; kpi?: { value: ReactNode; label: string }; actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1.5 text-xs font-semibold tracking-[0.08em] text-brand-ink uppercase">{eyebrow}</p>}
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <div className="mt-1 text-[15px] text-ink-muted">{subtitle}</div>}
      </div>
      <div className="flex items-center gap-4">
        {actions}
        {kpi && (
          <div className="border-s-[3px] border-brand-ink ps-3">
            <p className="text-2xl leading-none font-semibold tabular-nums">{kpi.value}</p>
            <p className="mt-1 text-sm text-ink-muted">{kpi.label}</p>
          </div>
        )}
      </div>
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

const TONES = {
  green: "border-success/20 bg-success-soft text-success",
  red: "border-danger/20 bg-danger-soft text-danger",
  amber: "border-warning/20 bg-warning-soft text-warning",
  grey: "border-line-strong bg-surface-muted text-ink-muted",
};
/** Status pill with a dot. */
export function Badge({ tone, children, dot = true }: { tone: keyof typeof TONES; children: ReactNode; dot?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium", TONES[tone])}>
      {dot && <span aria-hidden className="size-1.5 rounded-full bg-current" />}{children}
    </span>
  );
}

/** Filter chips with counts (links, so the filter is in the URL). */
export function FilterChips({ items, label }: { items: { href: string; label: string; count?: number; active: boolean }[]; label: string }) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-2">
      {items.map((x) => (
        <Link key={x.href} href={x.href} aria-current={x.active ? "page" : undefined}
          className={cn("inline-flex h-8 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors",
            x.active ? "border-brand-ink bg-brand-ink text-white" : "border-line bg-surface text-ink hover:border-line-strong")}>
          {x.label}
          {x.count != null && <span className={cn("rounded-md px-1.5 text-xs tabular-nums", x.active ? "bg-white/20" : "bg-surface-muted text-ink-muted")}>{x.count}</span>}
        </Link>
      ))}
    </nav>
  );
}

/** Settings-style form: one card, sections with help on the left and fields on the right. */
export function FormCard({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="divide-y divide-line">{children}</div>
      {footer && <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line bg-surface-muted/50 px-5 py-3 md:px-6">{footer}</div>}
    </div>
  );
}
export function FormSection({ title, hint, children }: { title: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <section className="grid gap-4 px-5 py-6 md:grid-cols-[240px_minmax(0,1fr)] md:gap-10 md:px-6">
      <div><h2 className="text-sm font-semibold">{title}</h2>{hint && <p className="mt-1 text-sm text-ink-muted">{hint}</p>}</div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** Table card pieces. */
export const table = {
  card: "overflow-hidden rounded-xl border border-line bg-surface",
  toolbar: "flex flex-wrap items-center gap-2 p-4",
  table: "w-full text-sm",
  thead: "border-y border-line bg-surface-muted/70 text-start",
  th: "px-5 py-3 text-[13px] font-medium whitespace-nowrap text-ink-muted",
  tr: "border-b border-line last:border-0 hover:bg-surface-muted/50",
  td: "px-5 py-3.5 align-middle",
  footer: "flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3 text-sm text-ink-muted",
};

/** Bordered square icon button (toolbar). */
export const iconButton = "grid size-10 shrink-0 place-items-center rounded-lg border border-line bg-surface text-ink hover:border-line-strong hover:bg-surface-muted";
export const outlineButton = "inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border border-line bg-surface px-3.5 text-sm font-medium hover:border-line-strong hover:bg-surface-muted";

/** "1–20 sur 57" and previous / next. */
export function Pagination({ page, pages, total, from, to, href, t }: { page: number; pages: number; total: number; from: number; to: number; href: (p: number) => string; t: Dict["admin"]["pagination"] }) {
  const btn = "inline-flex h-8 items-center rounded-lg border border-line bg-surface px-3 font-medium text-ink";
  return (
    <div className={table.footer}>
      <span className="tabular-nums">{total === 0 ? t.none : t.range(from, to, total)}</span>
      <div className="flex items-center gap-2">
        {page > 1 ? <Link href={href(page - 1)} className={cn(btn, "hover:bg-surface-muted")}>{t.prev}</Link> : <span className={cn(btn, "opacity-50")}>{t.prev}</span>}
        <span className="px-1 tabular-nums">{t.page(page, Math.max(pages, 1))}</span>
        {page < pages ? <Link href={href(page + 1)} className={cn(btn, "hover:bg-surface-muted")}>{t.next}</Link> : <span className={cn(btn, "opacity-50")}>{t.next}</span>}
      </div>
    </div>
  );
}
