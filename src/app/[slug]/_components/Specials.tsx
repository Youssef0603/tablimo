"use client";
import type { Locale } from "@/config/site";
import { formatFCFA } from "@/lib/format";
import { tr, type MenuStrings } from "@/lib/i18n";
import type { PublicSpecial } from "@/lib/menu-types";
import { Img } from "./Img";

/** "Menu du jour": a horizontal row of photo cards, like "Les plus demandés". */
export function Specials({ specials, fallbackImage, locale, t, onOpenDish }: {
  specials: PublicSpecial[]; fallbackImage: string | null; locale: Locale; t: MenuStrings; onOpenDish: (id: string) => void;
}) {
  if (specials.length === 0) return null;
  return (
    <section aria-labelledby="specials-title" className="pt-6">
      <h2 id="specials-title" className="px-4 text-xl font-extrabold">{t.specials}</h2>
      <ul className="no-scrollbar mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-1">
        {specials.map((s) => {
          const img = s.image_path ?? fallbackImage;
          const title = tr(s, "title", locale);
          const desc = tr(s, "description", locale);
          const inner = (
            <>
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-card bg-surface-muted">
                {img && <Img path={img} sizes="208px" max={400} className="absolute inset-0 size-full" />}
              </div>
              <p className="mt-2 line-clamp-1 text-sm leading-snug font-semibold">{title}</p>
              {desc && <p className="line-clamp-1 text-[13px] text-ink-muted">{desc}</p>}
              {s.price_fcfa != null && <p className="text-sm font-semibold text-accent-text tabular-nums">{formatFCFA(s.price_fcfa)}</p>}
            </>
          );
          return (
            <li key={s.id} className="w-[208px] shrink-0 snap-start">
              {s.dish_id
                ? <button type="button" onClick={() => onOpenDish(s.dish_id!)} className="block w-full text-start" aria-label={title}>{inner}</button>
                : <div>{inner}</div>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
