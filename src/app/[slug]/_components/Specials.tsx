"use client";
import type { Locale } from "@/config/site";
import { formatFCFA } from "@/lib/format";
import { tr, type MenuStrings } from "@/lib/i18n";
import type { PublicSpecial } from "@/lib/menu-types";
import { cn } from "@/lib/cn";
import { Img } from "./Img";

/** "Menu du jour" as large immersive photo cards. */
export function Specials({ specials, fallbackImage, locale, t, onOpenDish }: {
  specials: PublicSpecial[]; fallbackImage: string | null; locale: Locale; t: MenuStrings; onOpenDish: (id: string) => void;
}) {
  if (specials.length === 0) return null;
  return (
    <section aria-labelledby="specials-title" className="pt-6">
      <h2 id="specials-title" className="px-4 text-xl font-extrabold">{t.specials}</h2>
      <ul className={cn("no-scrollbar mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4", specials.length === 1 && "pe-4")}>
        {specials.map((s) => {
          const img = s.image_path ?? fallbackImage;
          const desc = tr(s, "description", locale);
          const inner = (
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-card bg-accent">
              {img && <Img path={img} sizes="(min-width: 672px) 640px, 92vw" max={800} className="absolute inset-0 size-full" />}
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              <span className="absolute top-3 start-3 rounded-full bg-accent px-3 py-1 text-xs font-bold tracking-wide text-on-accent uppercase">{t.todayBadge}</span>
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 text-start text-white">
                <div className="min-w-0">
                  <p className="text-xl leading-tight font-extrabold">{tr(s, "title", locale)}</p>
                  {desc && <p className="mt-0.5 line-clamp-2 text-sm text-white/85">{desc}</p>}
                </div>
                {s.price_fcfa != null && (
                  <span className="shrink-0 rounded-full bg-white px-3 py-1.5 text-sm font-bold whitespace-nowrap text-[#0e0e10] tabular-nums">{formatFCFA(s.price_fcfa)}</span>
                )}
              </div>
            </div>
          );
          return (
            <li key={s.id} className={cn("shrink-0 snap-start", specials.length === 1 ? "w-full" : "w-[88%]")}>
              {s.dish_id ? <button type="button" className="block w-full" onClick={() => onOpenDish(s.dish_id!)}>{inner}</button> : inner}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
