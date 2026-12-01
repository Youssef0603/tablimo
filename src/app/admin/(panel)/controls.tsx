"use client";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";

/** Compact desktop switch. */
export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
      className={cn("relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors disabled:opacity-50", checked ? "bg-success" : "bg-line-strong")}>
      <span aria-hidden className={cn("inline-block size-4 rounded-full bg-white shadow transition-transform", checked ? "translate-x-[18px] rtl:-translate-x-[18px]" : "translate-x-0.5 rtl:-translate-x-0.5")} />
    </button>
  );
}

/** Two or three options side by side. */
export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { id: T; label: string }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg border border-line bg-surface-muted p-0.5">
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)}
          className={cn("h-8 rounded-md px-3.5 text-sm font-medium", value === o.id ? "bg-surface text-ink shadow-sm" : "text-ink-muted hover:text-ink")}>{o.label}</button>
      ))}
    </div>
  );
}

/** Colour swatches + custom colour picker. */
export function ColorPicker({ value, onChange, presets, label, allowNone, noneLabel }: {
  value: string | null; onChange: (v: string | null) => void; presets: string[]; label: string; allowNone?: boolean; noneLabel?: string;
}) {
  const t = useT().admin.look;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {allowNone && (
        <button type="button" onClick={() => onChange(null)} aria-pressed={value === null}
          className={cn("h-8 rounded-lg border px-3 text-sm font-medium", value === null ? "border-ink bg-ink text-canvas" : "border-line hover:border-line-strong")}>{noneLabel}</button>
      )}
      {presets.map((c) => (
        <button key={c} type="button" aria-label={`${label} ${c}`} aria-pressed={value === c} onClick={() => onChange(c)}
          className={cn("size-8 rounded-full border border-black/10", value === c && "ring-2 ring-ink ring-offset-2 ring-offset-surface")} style={{ background: c }} />
      ))}
      <label className="ms-1 inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-line px-2 text-sm hover:border-line-strong">
        <input type="color" value={value ?? "#FFFFFF"} onChange={(e) => onChange(e.target.value.toUpperCase())} className="size-5 cursor-pointer rounded border-0 bg-transparent p-0" aria-label={t.otherColor(label)} />
        <span className="font-mono text-xs text-ink-muted">{value ?? t.other}</span>
      </label>
    </div>
  );
}
