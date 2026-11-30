"use client";
import type { Locale } from "@/config/site";
import { tr, type MenuStrings } from "@/lib/i18n";
import type { PublicDish } from "@/lib/menu-types";
import { cn } from "@/lib/cn";
import { AddButton } from "./AddButton";
import { Img } from "./Img";
import { PriceLabel } from "./Price";
import { Tags } from "./Tags";

export function DishRow({ dish, locale, t, qty, canOrder, onOpen, onQuickAdd }: {
  dish: PublicDish; locale: Locale; t: MenuStrings; qty: number; canOrder: boolean;
  onOpen: () => void; onQuickAdd: () => void;
}) {
  const name = tr(dish, "name", locale);
  const desc = tr(dish, "description", locale);
  const showAdd = canOrder && dish.available;
  return (
    <div className="relative flex gap-4 py-4">
      <button
        type="button"
        onClick={onOpen}
        className="absolute inset-0 rounded-md"
        aria-label={`${name}${dish.available ? "" : ` — ${t.soldOut}`}`}
      />
      <div className="pointer-events-none flex min-w-0 flex-1 flex-col gap-1">
        <h3 className={cn("text-base font-semibold leading-snug", !dish.available && "text-ink-muted")}>{name}</h3>
        {desc && <p className="line-clamp-2 text-sm text-ink-muted">{desc}</p>}
        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <PriceLabel dish={dish} t={t} className={cn("text-[15px] font-semibold tabular-nums", dish.available ? "text-accent-text" : "text-ink-muted line-through")} />
          {!dish.available && <span className="rounded-full bg-warning-soft px-2 py-0.5 text-xs font-bold text-warning">{t.soldOut}</span>}
        </div>
        <Tags tags={dish.tags} locale={locale} className="mt-0.5" />
      </div>
      {dish.image_path ? (
        <div className="pointer-events-none relative size-28 shrink-0">
          <Img path={dish.image_path} sizes="112px" max={400} className={cn("size-28 rounded-card", !dish.available && "opacity-50 grayscale")} />
          {showAdd && <AddButton qty={qty} label={t.quickAdd(name)} onClick={onQuickAdd} className="pointer-events-auto absolute -end-1.5 -bottom-1.5" />}
        </div>
      ) : (
        showAdd && <AddButton qty={qty} label={t.quickAdd(name)} onClick={onQuickAdd} flat className="relative self-center" />
      )}
    </div>
  );
}
