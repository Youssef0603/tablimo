"use client";
import type { Locale } from "@/config/site";
import { tr, type MenuStrings } from "@/lib/i18n";
import type { PublicDish } from "@/lib/menu-types";
import { AddButton } from "./AddButton";
import { Img } from "./Img";
import { PriceLabel } from "./Price";

/** Horizontal row of photo cards with a "+" (menu of the day, popular dishes). */
export function DishCarousel({ id, title, dishes, minCount = 1, locale, t, qtyOf, canOrder, onOpen, onQuickAdd }: {
  id: string; title: string; dishes: PublicDish[]; minCount?: number;
  locale: Locale; t: MenuStrings; qtyOf: (id: string) => number; canOrder: boolean;
  onOpen: (id: string) => void; onQuickAdd: (d: PublicDish) => void;
}) {
  if (dishes.length < minCount) return null;
  return (
    <section aria-labelledby={`${id}-title`} className="pt-6">
      <h2 id={`${id}-title`} className="px-4 text-xl font-extrabold lg:px-0 lg:text-2xl">{title}</h2>
      <ul className="no-scrollbar mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-1 lg:gap-4 lg:px-0">
        {dishes.map((d) => {
          const name = tr(d, "name", locale);
          return (
            <li key={d.id} className="relative w-[148px] shrink-0 snap-start lg:w-[200px]">
              <button type="button" onClick={() => onOpen(d.id)} className="block w-full text-start" aria-label={name}>
                <div className="relative">
                  <Img path={d.image_path!} sizes="(min-width: 1024px) 200px, 148px" max={400} className="aspect-square w-full rounded-card" />
                </div>
                <p className="mt-2 line-clamp-2 text-sm leading-snug font-semibold">{name}</p>
                <PriceLabel dish={d} t={t} className="text-sm font-semibold text-accent-text tabular-nums" />
              </button>
              {canOrder && d.available && (
                <AddButton qty={qtyOf(d.id)} label={t.quickAdd(name)} onClick={() => onQuickAdd(d)} className="absolute top-[104px] end-2 lg:top-[156px]" />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
