import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "ghost-accent" | "ghost-danger";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 font-semibold rounded-full select-none transition-[background-color,transform,box-shadow] duration-150 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none";
const variants: Record<Variant, string> = {
  primary: "bg-accent text-on-accent hover:brightness-95",
  secondary: "bg-surface-muted text-ink hover:brightness-95",
  ghost: "bg-transparent text-ink hover:bg-surface-muted",
  danger: "bg-danger text-white hover:brightness-95",
  "ghost-accent": "bg-transparent text-accent-text hover:bg-accent-soft",
  "ghost-danger": "bg-transparent text-danger hover:bg-danger-soft",
};
// Every size keeps a ≥ 44px touch target.
const sizes: Record<Size, string> = {
  sm: "min-h-11 px-3 text-sm",
  md: "min-h-12 px-4 text-base",
  lg: "min-h-14 px-6 text-lg",
};

interface Common {
  variant?: Variant;
  size?: Size;
  block?: boolean;
  icon?: ReactNode;
}

export function buttonClass({ variant = "primary", size = "md", block }: Common = {}) {
  return cn(base, variants[variant], sizes[size], block && "w-full");
}

export function Button({
  variant, size, block, icon, className, children, type = "button", loading, ...rest
}: Common & ComponentProps<"button"> & { loading?: boolean }) {
  return (
    <button
      type={type}
      className={cn(buttonClass({ variant, size, block }), className)}
      data-size={size ?? "md"}
      data-block={block || undefined}
      aria-busy={loading || undefined}
      disabled={loading || rest.disabled}
      {...rest}
    >
      {loading ? <Spinner /> : icon}
      {children}
    </button>
  );
}

export function ButtonLink({
  variant, size, block, icon, className, children, ...rest
}: Common & ComponentProps<typeof Link>) {
  return (
    <Link className={cn(buttonClass({ variant, size, block }), className)} data-size={size ?? "md"} {...rest}>
      {icon}
      {children}
    </Link>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("size-4 rounded-full border-2 border-current border-r-transparent animate-spin", className)}
    />
  );
}
