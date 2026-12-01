"use client";
import { useState } from "react";
import { Sheet } from "@/components/ui";
import type { Locale } from "@/config/site";
import { formatFCFA } from "@/lib/format";
import { tr, type MenuStrings } from "@/lib/i18n";
import type { PublicDish } from "@/lib/menu-types";
import { cn } from "@/lib/cn";
import { Img } from "./Img";
import { PriceLabel } from "./Price";
import { Stepper } from "./Stepper";
import { Tags } from "./Tags";

export function DishSheet({
  dish, locale, t, canOrder, onClose, onAdd,
}: {
  dish: PublicDish | null; locale: Locale; t: MenuStrings; canOrder: boolean;
  onClose: () => void; onAdd: (dish: PublicDish, variantId: string | null, qty: number) => void;
}) {
  return (
    <Sheet
      open={dish !== null}
      onClose={onClose}
      title={dish ? tr(dish, "name", locale) : ""}
      closeLabel={t.close}
      hero={dish?.image_path ? (
        <Img path={dish.image_path} sizes="(min-width: 640px) 512px, 100vw" max={800} alt={tr(dish, "name", locale)}
          className={cn("aspect-[4/3] w-full", !dish.available && "grayscale")} />
      ) : undefined}
    >
      {dish && <Body key={dish.id} dish={dish} locale={locale} t={t} canOrder={canOrder} onAdd={onAdd} />}
    </Sheet>
  );
}

function Body({ dish, locale, t, canOrder, onAdd }: { dish: PublicDish; locale: Locale; t: MenuStrings; canOrder: boolean; onAdd: (d: PublicDish, v: string | null, q: number) => void }) {
  const [variant, setVariant] = useState<string | null>(dish.variants[0]?.id ?? null);
  const [qty, setQty] = useState(1);
  const desc = tr(dish, "description", locale);
  const unit = dish.variants.find((v) => v.id === variant)?.price_fcfa ?? dish.price_fcfa;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        {dish.image_path && <h2 className="text-2xl font-extrabold">{tr(dish, "name", locale)}</h2>}
        <PriceLabel dish={dish} t={t} className="text-lg font-semibold text-accent-text tabular-nums" />
        {desc && <p className="text-[15px] leading-relaxed text-ink-muted">{desc}</p>}
        <Tags tags={dish.tags} locale={locale} className="mt-1 text-sm" />
        {!dish.available && <p className="mt-1 self-start rounded-full bg-warning-soft px-3 py-1 text-sm font-bold text-warning">{t.soldOut}</p>}
      </div>

      {dish.variants.length > 0 && (
        <fieldset className="flex flex-col">
          <legend className="mb-2 flex w-full items-center justify-between">
            <span className="text-base font-bold">{t.choose}</span>
            <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-xs font-semibold text-ink-muted">{t.required}</span>
          </legend>
          <div className="divide-y divide-line">
            {dish.variants.map((v) => (
              <label key={v.id} className="flex min-h-14 cursor-pointer items-center justify-between gap-3">
                <span className="flex items-center gap-3">
                  <input type="radio" name="variant" value={v.id} checked={variant === v.id} onChange={() => setVariant(v.id)}
                    className="peer sr-only" />
                  <span aria-hidden className={cn("grid size-6 place-items-center rounded-full border-2 transition-colors peer-focus-visible:ring-3 peer-focus-visible:ring-accent/40", variant === v.id ? "border-accent bg-accent" : "border-line-strong")}>
                    {variant === v.id && <span className="size-2.5 rounded-full bg-on-accent" />}
                  </span>
                  <span className="text-[15px] font-medium">{tr(v, "name", locale)}</span>
                </span>
                <span className="text-[15px] font-semibold tabular-nums"><bdi dir="ltr">{formatFCFA(v.price_fcfa)}</bdi></span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {canOrder && dish.available && (
        <div className="sticky bottom-0 -mx-5 -mb-5 flex items-center gap-3 border-t border-line bg-surface-raised px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Stepper value={qty} onChange={(v) => setQty(Math.max(1, v))} t={t} label={tr(dish, "name", locale)} />
          <button type="button" onClick={() => onAdd(dish, variant, qty)}
            className="flex h-12 min-w-0 flex-1 items-center justify-center rounded-full bg-accent px-4 text-base font-bold whitespace-nowrap text-on-accent active:scale-[0.98]">
            {unit != null ? t.addPrice(`\u2066${formatFCFA(unit * qty)}\u2069`) : t.add}
          </button>
        </div>
      )}
    </div>
  );
}
