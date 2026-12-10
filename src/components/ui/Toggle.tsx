"use client";
import { cn } from "@/lib/cn";

export function Toggle({
  checked, onChange, label, description, disabled, hideLabel,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  hideLabel?: boolean;
}) {
  return (
    <label className={cn("flex min-h-14 cursor-pointer items-center justify-between gap-4 py-3", disabled && "opacity-50 cursor-not-allowed")}>
      <span className={cn("flex flex-col", hideLabel && "sr-only")}>
        <span className="text-base font-medium text-ink">{label}</span>
        {description && <span className="text-sm text-ink-muted">{description}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={hideLabel ? label : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors duration-150",
          checked ? "bg-success" : "bg-line-strong",
        )}
      >
        <span
          aria-hidden
          className={cn(
            "inline-block size-6 rounded-full bg-white shadow-card transition-transform duration-150",
            checked ? "translate-x-7 rtl:-translate-x-7" : "translate-x-1 rtl:-translate-x-1",
          )}
        />
      </button>
    </label>
  );
}
