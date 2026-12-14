"use client";
import { useEffect, useRef, useState } from "react";
import { Input, Sheet } from "@/components/ui";
import { IconWhatsApp } from "@/components/icons";
import type { Locale } from "@/config/site";
import { formatFCFA } from "@/lib/format";
import { tr, type MenuStrings } from "@/lib/i18n";
import type { PublicDish } from "@/lib/menu-types";
import { buildOrderMessage, mapsLinkFor, whatsappUrl, type OrderCustomer } from "@/lib/whatsapp";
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
  const [who, setWho] = useCustomer();
  const [tried, setTried] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const addressRef = useRef<HTMLInputElement>(null);
  // At a table the restaurant knows where to bring the order: only the name is asked.
  const needsAddress = !table;
  const missingName = !who.name?.trim();
  const missingAddress = needsAddress && !who.address?.trim();
  const ready = !missingName && !missingAddress;
  const message = buildOrderMessage(restaurantName, lines.map((l) => ({ name: l.dish.name_fr, variant: l.variantNameFr, unitPrice: l.unit, qty: l.item.qty })), table,
    { name: who.name, address: needsAddress ? who.address : null, maps: needsAddress ? who.maps : null });

  function locate() {
    if (!("geolocation" in navigator)) { setLocError(true); return; }
    setLocating(true); setLocError(false);
    navigator.geolocation.getCurrentPosition(
      (pos) => { setWho({ ...who, maps: mapsLinkFor(pos.coords.latitude, pos.coords.longitude) }); setLocating(false); },
      () => { setLocError(true); setLocating(false); },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  }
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
          {tried && !ready && <p role="alert" className="text-center text-sm font-medium text-danger">{needsAddress ? t.fillRequired : t.fillName}</p>}
          <a href={whatsappUrl(whatsapp, message)} target="_blank" rel="noopener noreferrer"
            aria-disabled={!ready || undefined}
            onClick={(e) => {
              if (!ready) { e.preventDefault(); setTried(true); (missingName ? nameRef : addressRef).current?.focus(); return; }
              onSend();
            }}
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
      {lines.length > 0 && (
        <section aria-labelledby="order-details" className="mt-4 flex flex-col gap-3 border-t border-line pt-4">
          <h3 id="order-details" className="text-base font-bold">{t.yourDetails}</h3>
          {table && <p className="text-sm text-ink-muted">{t.atTable(table)}</p>}
          <Input ref={nameRef} label={t.yourName} placeholder={t.yourNamePh} autoComplete="name" maxLength={60}
            value={who.name ?? ""} onChange={(e) => setWho({ ...who, name: e.target.value })}
            error={tried && missingName ? t.required : undefined} />
          {needsAddress && (
            <>
              <Input ref={addressRef} label={t.yourAddress} placeholder={t.yourAddressPh} autoComplete="street-address" maxLength={160}
                value={who.address ?? ""} onChange={(e) => setWho({ ...who, address: e.target.value })}
                error={tried && missingAddress ? t.required : undefined} />
              <Input label={t.mapsLink} placeholder={t.mapsLinkPh} type="url" inputMode="url" maxLength={300}
                value={who.maps ?? ""} onChange={(e) => setWho({ ...who, maps: e.target.value })} />
              <button type="button" onClick={locate} disabled={locating}
                className="flex min-h-11 items-center justify-center gap-2 self-start rounded-full bg-surface-muted px-4 text-sm font-semibold text-ink disabled:opacity-60">
                <span aria-hidden>📍</span> {locating ? t.locating : t.useMyLocation}
              </button>
              {locError && <p role="alert" className="text-sm text-danger">{t.locationError}</p>}
            </>
          )}
          <p className="text-xs text-ink-muted">{t.detailsSaved}</p>
        </section>
      )}
    </Sheet>
  );
}

const CUSTOMER_KEY = "tablimo:customer";

/** The customer's name / address / Maps link, kept only on this phone for the next order. */
function useCustomer(): [OrderCustomer, (c: OrderCustomer) => void] {
  const [c, setC] = useState<OrderCustomer>({});
  useEffect(() => {
    try { const v = JSON.parse(localStorage.getItem(CUSTOMER_KEY) ?? "{}"); if (v && typeof v === "object") setC(v); } catch { /* ignore */ }
  }, []);
  const set = (next: OrderCustomer) => {
    setC(next);
    try { localStorage.setItem(CUSTOMER_KEY, JSON.stringify(next)); } catch { /* private mode */ }
  };
  return [c, set];
}
