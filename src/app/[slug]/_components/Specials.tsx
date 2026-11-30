"use client";
import type { Locale } from "@/config/site";
import { formatFCFA } from "@/lib/format";
import { tr, type MenuStrings } from "@/lib/i18n";
import type { PublicSpecial } from "@/lib/menu-types";
import { cn } from "@/lib/cn";
import { Img } from "./Img";

/** "Menu du jour": one large photo card, or a list when there are several dishes today. */
export function Specials({ specials, fallbackImage, locale, t, onOpenDish }: {
  specials: PublicSpecial[]; fallbackImage: string | null; locale: Locale; t: MenuStrings; onOpenDish: (id: string) => void;
}) {
  if (specials.length === 0) return null;
  const open = (s: PublicSpecial, inner: React.ReactNode, className?: string) =>
    s.dish_id ? <button type="button" className={cn("block w-full text-start", className)} onClick={() => onOpenDish(s.dish_id!)}>{inner}</button> : <div className={className}>{inner}</div>;

  if (specials.length === 1) {
    const s = specials[0]!;
    const img = s.image_path ?? fallbackImage;
    const desc = tr(s, "description", locale);
    return (
      <section aria-labelledby="specials-title" className="px-4 pt-6">
        <h2 id="specials-title" className="text-xl font-extrabold">{t.specials}</h2>
        <div className="mt-3">
          {open(s, (
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-card bg-accent">
              {img && <Img path={img} sizes="(min-width: 672px) 640px, 92vw" max={800} className="absolute inset-0 size-full" />}
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              <span className="absolute top-3 start-3 rounded-full bg-accent px-3 py-1 text-xs font-bold tracking-wide text-on-accent uppercase">{t.todayBadge}</span>
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 text-start text-white">
                <div className="min-w-0">
                  <p className="text-xl leading-tight font-extrabold">{tr(s, "title", locale)}</p>
                  {desc && <p className="mt-0.5 line-clamp-2 text-sm text-white/85">{desc}</p>}
                </div>
                {s.price_fcfa != null && <span className="shrink-0 rounded-full bg-white px-3 py-1.5 text-sm font-bold whitespace-nowrap text-[#0e0e10] tabular-nums">{formatFCFA(s.price_fcfa)}</span>}
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="specials-title" className="px-4 pt-6">
      <div className="overflow-hidden rounded-card border border-accent/20 bg-accent-soft">
        <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-2">
          <h2 id="specials-title" className="text-xl font-extrabold">{t.specials}</h2>
          <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold tracking-wide text-on-accent uppercase">{t.todayBadge}</span>
        </div>
        <ul className="flex flex-col gap-2 px-2 pb-2">
          {specials.map((s) => {
            const img = s.image_path ?? fallbackImage;
            const desc = tr(s, "description", locale);
            return (
              <li key={s.id}>
                {open(s, (
                  <div className="flex items-center gap-3 p-2">
                    <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-accent">
                      {img && <Img path={img} sizes="80px" max={400} className="absolute inset-0 size-full" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="leading-tight font-bold">{tr(s, "title", locale)}</p>
                      {desc && <p className="mt-0.5 line-clamp-2 text-sm text-ink-muted">{desc}</p>}
                      {s.price_fcfa != null && <p className="mt-1 font-bold text-accent-text tabular-nums">{formatFCFA(s.price_fcfa)}</p>}
                    </div>
                  </div>
                ), "rounded-xl bg-surface shadow-card")}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
