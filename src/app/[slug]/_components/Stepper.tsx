"use client";
import { IconMinus, IconPlus } from "@/components/icons";
import type { MenuStrings } from "@/lib/i18n";

export function Stepper({ value, onChange, t, min = 1, label }: { value: number; onChange: (v: number) => void; t: MenuStrings; min?: number; label: string }) {
  return (
    <div role="group" aria-label={`${t.quantity} — ${label}`} className="flex items-center rounded-full border border-line-strong bg-surface">
      <button type="button" aria-label={t.decrease} onClick={() => onChange(value - 1)} disabled={value <= min && min > 0} className="grid size-11 place-items-center rounded-full disabled:opacity-40">
        <IconMinus size={18} />
      </button>
      <span aria-live="polite" className="min-w-6 text-center text-base font-bold tabular-nums">{value}</span>
      <button type="button" aria-label={t.increase} onClick={() => onChange(value + 1)} disabled={value >= 99} className="grid size-11 place-items-center rounded-full disabled:opacity-40">
        <IconPlus size={18} />
      </button>
    </div>
  );
}
