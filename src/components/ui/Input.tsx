import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/cn";

interface FieldProps {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  /** Visually hide the label (still read by screen readers). */
  hideLabel?: boolean;
  suffix?: ReactNode;
}

export const fieldClass =
  "w-full min-h-12 rounded-md border border-transparent bg-surface-muted px-4 text-base text-ink placeholder:text-ink-subtle transition-colors focus-visible:outline-none focus-visible:border-accent-text focus-visible:bg-surface focus-visible:ring-4 focus-visible:ring-accent/15 aria-invalid:border-danger aria-invalid:bg-danger-soft/40";

export function Input({ label, hint, error, hideLabel, suffix, className, id, ...rest }: FieldProps & ComponentProps<"input">) {
  const auto = useId();
  const inputId = id ?? auto;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errId = error ? `${inputId}-err` : undefined;
  // Numbers, prices, phones, e-mails and URLs always read left-to-right, even on an Arabic screen.
  const ltr = rest.dir === "ltr" || ["numeric", "decimal", "tel", "email", "url"].includes(String(rest.inputMode ?? "")) || ["tel", "email", "url", "number"].includes(String(rest.type ?? ""));
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className={cn("text-sm font-semibold text-ink", hideLabel && "sr-only")}>
        {label}
      </label>
      <div className="relative" dir={ltr ? "ltr" : undefined}>
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={[hintId, errId].filter(Boolean).join(" ") || undefined}
          className={cn(fieldClass, suffix ? "pe-16" : undefined, ltr && "[[dir=rtl]_&]:text-end", className)}
          {...rest}
        />
        {suffix && (
          <span className="pointer-events-none absolute inset-y-0 end-3.5 flex items-center text-sm font-medium text-ink-muted">
            {suffix}
          </span>
        )}
      </div>
      {hint && !error && <p id={hintId} className="text-sm text-ink-muted">{hint}</p>}
      {error && <p id={errId} role="alert" className="text-sm font-medium text-danger">{error}</p>}
    </div>
  );
}

export function Textarea({ label, hint, error, hideLabel, className, id, ...rest }: Omit<FieldProps, "suffix"> & ComponentProps<"textarea">) {
  const auto = useId();
  const inputId = id ?? auto;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className={cn("text-sm font-semibold text-ink", hideLabel && "sr-only")}>{label}</label>
      <textarea
        id={inputId}
        aria-invalid={error ? true : undefined}
        className={cn(fieldClass, "min-h-24 py-3", className)}
        {...rest}
      />
      {hint && !error && <p className="text-sm text-ink-muted">{hint}</p>}
      {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
    </div>
  );
}
