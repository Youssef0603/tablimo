"use client";
import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface TabItem { id: string; label: ReactNode; }

export function Tabs({
  items, value, onChange, label, className,
}: {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  label: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const uid = useId();
  function onKey(e: KeyboardEvent) {
    const i = items.findIndex((t) => t.id === value);
    const next = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : null;
    if (next === null) return;
    e.preventDefault();
    const t = items[(next + items.length) % items.length]!;
    onChange(t.id);
    ref.current?.querySelector<HTMLButtonElement>(`[data-tab="${t.id}"]`)?.focus();
  }
  return (
    <div ref={ref} role="tablist" aria-label={label} onKeyDown={onKey} className={cn("flex gap-1 rounded-full bg-surface-muted p-1", className)}>
      {items.map((t) => {
        const selected = t.id === value;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`${uid}-${t.id}`}
            data-tab={t.id}
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(t.id)}
            className={cn(
              "min-h-10 flex-1 rounded-full px-3 text-sm font-semibold transition-colors",
              selected ? "bg-surface text-ink shadow-card" : "text-ink-muted hover:text-ink",
            )}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
