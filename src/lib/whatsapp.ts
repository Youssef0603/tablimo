import { formatFCFA, waNumber } from "./format";

export interface SelectionLine {
  name: string;
  variant?: string | null;
  unitPrice: number | null;
  qty: number;
}

/** Pre-filled French message for the restaurant. */
export function buildOrderMessage(restaurantName: string, lines: SelectionLine[], table?: string | null): string {
  const out = [`Bonjour ${restaurantName} ! Je souhaite commander :`, ""];
  let total = 0;
  let allPriced = true;
  for (const l of lines) {
    const label = l.variant ? `${l.name} (${l.variant})` : l.name;
    if (l.unitPrice == null) allPriced = false;
    else total += l.unitPrice * l.qty;
    const price = l.unitPrice != null ? ` — ${formatFCFA(l.unitPrice * l.qty)}` : "";
    out.push(`• ${l.qty} × ${label}${price}`);
  }
  if (lines.length > 0 && allPriced) out.push("", `Total estimé : ${formatFCFA(total)}`);
  if (table) out.push(`Table : ${table}`);
  out.push("", "Merci !");
  return out.join("\n").replace(/ /g, " ");
}

export function whatsappUrl(phoneE164: string, message: string): string {
  return `https://wa.me/${waNumber(phoneE164)}?text=${encodeURIComponent(message)}`;
}
