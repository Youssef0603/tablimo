"use client";
import { Sheet } from "@/components/ui";
import { IconWhatsApp } from "@/components/icons";
import type { Locale } from "@/config/site";
import { formatFCFA } from "@/lib/format";
import { tr, type MenuStrings } from "@/lib/i18n";
import type { PublicDish } from "@/lib/menu-types";
import { buildOrderMessage, whatsappUrl } from "@/lib/whatsapp";
import type { SelectionItem } from "./hooks";
import { Img } from "./Img";
import { Stepper } from "./Stepper";

export interface ResolvedLine { item: SelectionItem; dish: PublicDish; variantName: string | null; variantNameFr: string | null; unit: number | null; }

export function resolveLines(items: SelectionItem[], dishes: Map<string, PublicDish>, locale: Locale): ResolvedLine[] {
  return items.flatMap((item) => {
    const dish = dishes.get(item.dishId);
    if (!dish || !dish.available) return [];
    const v = item.variantId ? dish.variants.find((x) => x.id === item.variantId) : null;
    if (item.variantId && !v) return [];
    return [{ item, dish, variantName: v ? tr(v, "name", locale) : null, variantNameFr: v?.name_fr ?? null, unit: v ? v.price_fcfa : dish.price_fcfa }];
  });
}

export function SelectionBar({ count, total, t, onOpen }: { count: number; total: number; t: MenuStrings; onOpen: () => void }) {
  if (count === 0) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-2xl px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <button type="button" onClick={onOpen} aria-label={`${t.mySelection} : ${t.items(count)}, ${formatFCFA(total)}`}
        className="flex h-14 w-full animate-toast-in items-center gap-3 rounded-full bg-accent pe-5 ps-2 text-on-accent shadow-raised active:scale-[0.99]">
        <span key={count} className="grid size-10 animate-pop place-items-center rounded-full bg-black/20 text-sm font-bold tabular-nums">{count}</span>
        <span className="flex-1 text-start text-base font-bold">{t.viewSelection}</span>
        <span className="text-base font-bold tabular-nums"><bdi dir="ltr">{formatFCFA(total)}</bdi></span>
      </button>
    </div>
  );
}

export function SelectionSheet({
  open, onClose, lines, t, locale, restaurantName, whatsapp, table, setQty, onSend,
}: {
  open: boolean; onClose: () => void; lines: ResolvedLine[]; t: MenuStrings; locale: Locale;
  restaurantName: string; whatsapp: string; table: string | null;
  setQty: (key: string, qty: number) => void; onSend: () => void;
}) {
  const total = lines.reduce((s, l) => s + (l.unit ?? 0) * l.item.qty, 0);
  const message = buildOrderMessage(restaurantName, lines.map((l) => ({ name: l.dish.name_fr, variant: l.variantNameFr, unitPrice: l.unit, qty: l.item.qty })), table);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t.mySelection}
      closeLabel={t.close}
      footer={lines.length > 0 ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <span className="text-base text-ink-muted">{t.total}</span>
            <span className="text-2xl font-extrabold tabular-nums"><bdi dir="ltr">{formatFCFA(total)}</bdi></span>
          </div>
          <a href={whatsappUrl(whatsapp, message)} target="_blank" rel="noopener noreferrer" onClick={onSend}
            className="flex h-14 items-center justify-center gap-2 rounded-full bg-whatsapp px-5 text-base font-bold text-white active:scale-[0.98]">
            <IconWhatsApp size={22} /> {t.orderWhatsapp}
          </a>
          <p className="text-center text-xs text-ink-muted">{t.selectionHint}</p>
        </div>
      ) : undefined}
    >
      {lines.length === 0 ? (
        <p className="py-10 text-center text-ink-muted">{t.emptySelection}</p>
      ) : (
        <ul className="divide-y divide-line">
          {lines.map((l) => (
            <li key={l.item.key} className="flex items-center gap-3 py-3">
              {l.dish.image_path
                ? <Img path={l.dish.image_path} sizes="56px" max={400} className="size-14 shrink-0 rounded-md" />
                : <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-md bg-surface-muted text-lg">🍽️</span>}
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{tr(l.dish, "name", locale)}</p>
                {l.variantName && <p className="text-sm text-ink-muted">{l.variantName}</p>}
                {l.unit != null && <p className="text-sm font-semibold tabular-nums"><bdi dir="ltr">{formatFCFA(l.unit * l.item.qty)}</bdi></p>}
              </div>
              <Stepper size="sm" value={l.item.qty} min={0} onChange={(v) => setQty(l.item.key, v)} t={t} label={tr(l.dish, "name", locale)} />
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}
