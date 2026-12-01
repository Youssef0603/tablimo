import { formatFCFA } from "@/lib/format";
import type { PublicDish } from "@/lib/menu-types";
import type { MenuStrings } from "@/lib/i18n";

export function dishPrice(d: Pick<PublicDish, "price_fcfa" | "variants">): { amount: number | null; from: boolean } {
  if (d.variants.length > 0) {
    const min = Math.min(...d.variants.map((v) => v.price_fcfa));
    const max = Math.max(...d.variants.map((v) => v.price_fcfa));
    return { amount: min, from: min !== max };
  }
  return { amount: d.price_fcfa, from: false };
}

export function PriceLabel({ dish, t, className }: { dish: Pick<PublicDish, "price_fcfa" | "variants">; t: MenuStrings; className?: string }) {
  const { amount, from } = dishPrice(dish);
  if (amount == null) return null;
  return (
    <span className={className}>
      {from && <span className="font-normal text-ink-muted">{t.from} </span>}
      <bdi dir="ltr">{formatFCFA(amount)}</bdi>
    </span>
  );
}
