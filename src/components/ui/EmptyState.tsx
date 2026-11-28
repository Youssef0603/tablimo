import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function EmptyState({
  icon, title, description, action, className, tone = "neutral",
}: {
  icon?: ReactNode;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  tone?: "neutral" | "danger";
}) {
  return (
    <div className={cn("flex flex-col items-center gap-3 px-6 py-12 text-center", className)} role={tone === "danger" ? "alert" : undefined}>
      {icon && (
        <div className={cn("grid size-14 place-items-center rounded-full text-2xl", tone === "danger" ? "bg-danger-soft text-danger" : "bg-accent-soft text-accent-text")} aria-hidden>
          {icon}
        </div>
      )}
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      {description && <p className="max-w-xs text-base text-ink-muted">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
