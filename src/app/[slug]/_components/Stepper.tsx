"use client";
import { IconMinus, IconPlus } from "@/components/icons";
import type { MenuStrings } from "@/lib/i18n";
import { cn } from "@/lib/cn";

export function Stepper({ value, onChange, t, min = 1, label, size = "md" }: { value: number; onChange: (v: number) => void; t: MenuStrings; min?: number; label: string; size?: "sm" | "md" }) {
  const btn = cn("grid place-items-center rounded-full disabled:opacity-35", size === "sm" ? "size-9" : "size-12");
  return (
    <div role="group" aria-label={`${t.quantity} — ${label}`} className="flex shrink-0 items-center rounded-full bg-surface-muted">
      <button type="button" aria-label={t.decrease} onClick={() => onChange(value - 1)} disabled={value <= min && min > 0} className={btn}>
        <IconMinus size={18} strokeWidth={2.6} />
      </button>
      <span aria-live="polite" className="min-w-5 text-center text-base font-bold tabular-nums">{value}</span>
      <button type="button" aria-label={t.increase} onClick={() => onChange(value + 1)} disabled={value >= 99} className={btn}>
        <IconPlus size={18} strokeWidth={2.6} />
      </button>
    </div>
  );
}
