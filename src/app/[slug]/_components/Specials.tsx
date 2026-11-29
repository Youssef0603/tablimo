"use client";
import type { Locale } from "@/config/site";
import { formatFCFA } from "@/lib/format";
import { imageUrl } from "@/lib/images";
import { tr, type MenuStrings } from "@/lib/i18n";
import type { PublicSpecial } from "@/lib/menu-types";

export function Specials({ specials, locale, t, onOpenDish }: { specials: PublicSpecial[]; locale: Locale; t: MenuStrings; onOpenDish: (id: string) => void }) {
  if (specials.length === 0) return null;
  return (
    <section aria-labelledby="specials-title" className="px-4">
      <h2 id="specials-title" className="mb-2 text-sm font-extrabold uppercase tracking-wider text-accent-text">{t.specials}</h2>
      <ul className="flex flex-col gap-2">
        {specials.map((s) => {
          const inner = (
            <>
              <div className="min-w-0 flex-1">
                <p className="text-lg font-extrabold leading-snug">{tr(s, "title", locale)}</p>
                {tr(s, "description", locale) && <p className="mt-0.5 text-sm text-ink-muted">{tr(s, "description", locale)}</p>}
                {s.price_fcfa != null && <p className="mt-2 text-lg font-extrabold text-accent-text">{formatFCFA(s.price_fcfa)}</p>}
              </div>
              {s.image_path && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imageUrl(s.image_path, 400)} alt="" width={88} height={88} className="size-22 shrink-0 rounded-md object-cover" />
              )}
            </>
          );
          const cls = "flex w-full items-center gap-3 rounded-card border border-accent/25 bg-accent-soft p-4 text-left";
          return (
            <li key={s.id}>
              {s.dish_id ? (
                <button type="button" className={cls} onClick={() => onOpenDish(s.dish_id!)}>{inner}</button>
              ) : (
                <div className={cls}>{inner}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
