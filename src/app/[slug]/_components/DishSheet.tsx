"use client";
import { useState } from "react";
import { Button, Sheet } from "@/components/ui";
import type { Locale } from "@/config/site";
import { formatFCFA } from "@/lib/format";
import { imageSrcSet, imageUrl } from "@/lib/images";
import { tr, type MenuStrings } from "@/lib/i18n";
import type { PublicDish } from "@/lib/menu-types";
import { cn } from "@/lib/cn";
import { TagList } from "./DishRow";
import { Stepper } from "./Stepper";

export function DishSheet({
  dish, locale, t, canOrder, onClose, onAdd,
}: {
  dish: PublicDish | null; locale: Locale; t: MenuStrings; canOrder: boolean;
  onClose: () => void; onAdd: (dish: PublicDish, variantId: string | null, qty: number) => void;
}) {
  return (
    <Sheet open={dish !== null} onClose={onClose} title={dish ? tr(dish, "name", locale) : ""}
      footer={dish && canOrder ? <Footer key={dish.id} dish={dish} t={t} locale={locale} onAdd={onAdd} /> : undefined}>
      {dish && <Body dish={dish} locale={locale} t={t} />}
    </Sheet>
  );
}

function Body({ dish, locale, t }: { dish: PublicDish; locale: Locale; t: MenuStrings }) {
  const desc = tr(dish, "description", locale);
  return (
    <div className="flex flex-col gap-4">
      {dish.image_path && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl(dish.image_path, 800)}
          srcSet={imageSrcSet(dish.image_path)}
          sizes="(min-width: 640px) 512px, 100vw"
          alt={tr(dish, "name", locale)}
          className={cn("aspect-[4/3] w-full rounded-card bg-surface-muted object-cover", !dish.available && "grayscale")}
        />
      )}
      {!dish.available && <p className="self-start rounded-full bg-warning-soft px-3 py-1 text-sm font-bold text-warning">{t.soldOut}</p>}
      {desc && <p className="text-base text-ink-muted">{desc}</p>}
      <TagList tags={dish.tags} locale={locale} />
      {dish.variants.length === 0 && dish.price_fcfa != null && (
        <p className="text-xl font-extrabold">{formatFCFA(dish.price_fcfa)}</p>
      )}
    </div>
  );
}

function Footer({ dish, t, locale, onAdd }: { dish: PublicDish; t: MenuStrings; locale: Locale; onAdd: (d: PublicDish, v: string | null, q: number) => void }) {
  const [variant, setVariant] = useState<string | null>(dish.variants[0]?.id ?? null);
  const [qty, setQty] = useState(1);
  const unit = dish.variants.find((v) => v.id === variant)?.price_fcfa ?? dish.price_fcfa;
  if (!dish.available) return <Button block size="lg" disabled>{t.soldOut}</Button>;
  return (
    <div className="flex flex-col gap-3">
      {dish.variants.length > 0 && (
        <fieldset className="flex flex-col gap-2">
          <legend className="sr-only">{tr(dish, "name", locale)}</legend>
          {dish.variants.map((v) => (
            <label key={v.id} className={cn("flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-md border px-4", variant === v.id ? "border-accent-text bg-accent-soft" : "border-line-strong")}>
              <span className="flex items-center gap-3">
                <input type="radio" name="variant" value={v.id} checked={variant === v.id} onChange={() => setVariant(v.id)} className="size-5 accent-[var(--accent)]" />
                <span className="font-semibold">{tr(v, "name", locale)}</span>
              </span>
              <span className="font-bold">{formatFCFA(v.price_fcfa)}</span>
            </label>
          ))}
        </fieldset>
      )}
      <div className="flex items-center justify-between gap-3">
        <Stepper value={qty} onChange={(v) => setQty(Math.max(1, v))} t={t} label={tr(dish, "name", locale)} />
        {unit != null && <span className="text-xl font-extrabold tabular-nums">{formatFCFA(unit * qty)}</span>}
      </div>
      <Button size="lg" block onClick={() => onAdd(dish, variant, qty)}>{t.addToSelection}</Button>
    </div>
  );
}
