import { site } from "@/config/site";
import { cn } from "@/lib/cn";
import { BRAND, MARK, MARK_VIEWBOX } from "./mark";

/** The Tablimo mark (square icon). */
export function LogoMark({ size = 32, className, square }: { size?: number; className?: string; square?: boolean }) {
  return (
    <svg width={size} height={size} viewBox={MARK_VIEWBOX} aria-hidden focusable={false} className={cn("shrink-0", className)}>
      <rect x={0.75} y={0.75} width={46.5} height={46.5} rx={square ? 0 : 11.25} fill="#fff" stroke={BRAND.edge} strokeWidth={1.5} />
      <path d={MARK.corners} fill="none" stroke={BRAND.color} strokeOpacity={0.45} strokeWidth={3} strokeLinecap="round" />
      <rect {...MARK.top} fill={BRAND.color} />
      <rect {...MARK.leg} fill={BRAND.color} />
    </svg>
  );
}

/** Mark + "Tablimo". `tone="light"` for dark backgrounds. */
export function Logo({ size = 32, tone = "dark", className, label }: { size?: number; tone?: "dark" | "light"; className?: string; label?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark size={size} />
      <span className={cn("font-extrabold tracking-[-0.03em]", tone === "light" ? "text-white" : "text-ink")} style={{ fontSize: size * 0.62 }}>{site.name}</span>
      {label && <span className={cn("text-xs font-medium", tone === "light" ? "text-white/45" : "text-ink-muted")}>{label}</span>}
    </span>
  );
}
