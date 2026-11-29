"use client";
import { IconPlus } from "@/components/icons";
import { cn } from "@/lib/cn";

/** Round "+" that floats on a dish photo; shows the quantity once added. */
export function AddButton({ qty, label, onClick, className, flat }: { qty: number; label: string; onClick: () => void; className?: string; flat?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      className={cn(
        "grid size-10 place-items-center rounded-full font-bold transition-transform active:scale-90",
        !flat && "shadow-float",
        qty > 0 ? "bg-accent text-on-accent" : flat ? "bg-surface-muted text-ink" : "bg-surface-raised text-ink",
        className,
      )}
    >
      {qty > 0 ? <span key={qty} className="animate-pop text-sm tabular-nums">{qty}</span> : <IconPlus size={20} strokeWidth={2.6} />}
    </button>
  );
}
