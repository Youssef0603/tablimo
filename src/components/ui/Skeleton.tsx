import { cn } from "@/lib/cn";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "rounded-md bg-[linear-gradient(90deg,var(--color-surface-muted)_25%,var(--color-line)_50%,var(--color-surface-muted)_75%)] bg-[length:200%_100%] animate-shimmer",
        className,
      )}
    />
  );
}
