import type { Locale } from "@/config/site";
import { tagLabel } from "@/lib/tags";
import { cn } from "@/lib/cn";

/** Compact inline tags: "★ Populaire · 🌶 Pimenté". Popular/house get the accent colour. */
export function Tags({ tags, locale, className }: { tags: string[]; locale: Locale; className?: string }) {
  const items = tags.map((tag) => ({ tag, t: tagLabel(tag, locale) })).filter((x) => x.t);
  if (!items.length) return null;
  return (
    <p className={cn("flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold text-ink-muted", className)}>
      {items.map(({ tag, t }, i) => (
        <span key={tag} className={cn("inline-flex items-center gap-1", (tag === "popular" || tag === "house") && "text-accent-text")}>
          {i > 0 && <span aria-hidden className="text-ink-subtle">·</span>}
          <span aria-hidden>{t!.icon}</span>{t!.label}
        </span>
      ))}
    </p>
  );
}
