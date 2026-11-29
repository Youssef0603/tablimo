import { formatFCFA } from "./format";
import type { PublicMenu } from "./menu-types";

export function dishPriceRange(menu: PublicMenu): string | undefined {
  const prices = menu.categories.flatMap((c) => c.dishes.flatMap((d) => (d.variants.length ? d.variants.map((v) => v.price_fcfa) : d.price_fcfa != null ? [d.price_fcfa] : [])));
  if (!prices.length) return undefined;
  return `${formatFCFA(Math.min(...prices))} – ${formatFCFA(Math.max(...prices))}`.replace(/ /g, " ");
}
