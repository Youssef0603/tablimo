"use client";
import type { Locale } from "@/config/site";
import { imageUrl } from "@/lib/images";
import { tr, type MenuStrings } from "@/lib/i18n";
import type { PublicDish } from "@/lib/menu-types";
import { tagLabel } from "@/lib/tags";
import { cn } from "@/lib/cn";
import { PriceLabel } from "./Price";

export function TagList({ tags, locale, className }: { tags: string[]; locale: Locale; className?: string }) {
  const items = tags.map((tag) => ({ tag, t: tagLabel(tag, locale) })).filter((x) => x.t);
  if (!items.length) return null;
  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)}>
      {items.map(({ tag, t }) => (
        <li key={tag} className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2 py-0.5 text-xs font-semibold text-ink-muted">
          <span aria-hidden>{t!.icon}</span>{t!.label}
        </li>
      ))}
    </ul>
  );
}

export function DishRow({ dish, locale, t, onOpen }: { dish: PublicDish; locale: Locale; t: MenuStrings; onOpen: () => void }) {
  const name = tr(dish, "name", locale);
  const desc = tr(dish, "description", locale);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-start gap-3 px-4 py-4 text-left transition-colors hover:bg-surface-muted/60 active:bg-surface-muted"
      aria-label={`${name}${dish.available ? "" : ` — ${t.soldOut}`}`}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h3 className={cn("text-base font-bold leading-snug", !dish.available && "text-ink-muted")}>{name}</h3>
        {desc && <p className="line-clamp-2 text-sm text-ink-muted">{desc}</p>}
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <PriceLabel dish={dish} t={t} className={cn("text-base font-bold", dish.available ? "text-ink" : "text-ink-muted line-through")} />
          {!dish.available && (
            <span className="rounded-full bg-warning-soft px-2 py-0.5 text-xs font-bold text-warning">{t.soldOut}</span>
          )}
        </div>
        <TagList tags={dish.tags} locale={locale} className="mt-1" />
      </div>
      {dish.image_path && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl(dish.image_path, 400)}
          alt=""
          width={96}
          height={96}
          loading="lazy"
          decoding="async"
          className={cn("size-24 shrink-0 rounded-md bg-surface-muted object-cover", !dish.available && "grayscale")}
        />
      )}
    </button>
  );
}
