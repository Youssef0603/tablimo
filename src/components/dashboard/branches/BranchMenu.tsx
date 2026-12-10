"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { IconChevronRight, IconSearch } from "@/components/icons";
import { Button, Card, Input, Toggle } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { formatFCFA } from "@/lib/format";
import { normalizeSearch } from "@/lib/text";
import { setBranchDish } from "@/server/actions/branches";
import type { BranchPageData } from "@/server/services/branches";

type Override = { hidden: boolean; available: boolean | null; price_fcfa: number | null };

/** The menu at one location: show/hide, sold out and price for this location only. */
export function BranchMenu({ rid, branchId, categories, overrides, dishHrefPrefix }: {
  rid: string; branchId: string; categories: BranchPageData["categories"]; overrides: BranchPageData["overrides"];
  /** Link to edit the dish itself (name, photo…, shared by all locations). */
  dishHrefPrefix?: string;
}) {
  const t = useT();
  const s = t.settings.branches;
  const { run } = useAction();
  const [changes, setChanges] = useState<Map<string, Override>>(() => new Map(overrides.map((o) => [o.dish_id, { hidden: o.hidden, available: o.available, price_fcfa: o.price_fcfa }])));
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [query, setQuery] = useState("");
  const q = normalizeSearch(query);
  const shown = useMemo(() => categories
    .map((c) => ({ ...c, dishes: q ? c.dishes.filter((d) => normalizeSearch(`${d.name} ${c.name}`).includes(q)) : c.dishes }))
    .filter((c) => c.dishes.length > 0), [categories, q]);

  async function save(dishId: string, next: Override) {
    const before = changes.get(dishId);
    setChanges((m) => new Map(m).set(dishId, next));
    const res = await run(() => setBranchDish(rid, branchId, dishId, next), { success: s.savedChange, refresh: false });
    if (!res.ok) setChanges((m) => { const c = new Map(m); if (before) c.set(dishId, before); else c.delete(dishId); return c; });
  }

  if (categories.every((c) => c.dishes.length === 0)) return <p className="text-sm text-ink-muted">{s.noDishes}</p>;
  return (
    <div className="flex flex-col gap-4">
      <label className="flex min-h-12 items-center gap-2 rounded-full border border-transparent bg-surface px-4 shadow-card focus-within:border-accent-text">
        <IconSearch size={18} className="text-ink-muted" />
        <span className="sr-only">{s.search}</span>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={s.search} className="flex-1 bg-transparent text-base outline-none placeholder:text-ink-subtle" />
      </label>
      {shown.map((c) => (
        <div key={c.id} className="flex flex-col gap-2">
          <h3 className="text-sm font-bold text-ink-muted uppercase">{c.name}</h3>
          <Card className="divide-y divide-line">
            {c.dishes.map((d) => {
              const o = changes.get(d.id) ?? { hidden: false, available: null, price_fcfa: null };
              const available = o.available ?? d.available;
              const changed = o.hidden || o.available != null || o.price_fcfa != null;
              const draft = prices[d.id];
              const commitPrice = () => {
                if (draft === undefined) return;
                const digits = draft.replace(/\D/g, "");
                const value = digits ? Number(digits) : null;
                setPrices((p) => { const n = { ...p }; delete n[d.id]; return n; });
                if (value === o.price_fcfa || (value === d.price && o.price_fcfa == null)) return;
                void save(d.id, { ...o, price_fcfa: value === d.price ? null : value });
              };
              return (
                <div key={d.id} className={cn("flex flex-col gap-2 px-4 py-3", o.hidden && "bg-surface-muted")}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      {dishHrefPrefix ? (
                        <Link href={`${dishHrefPrefix}/${d.slug}`} className={cn("inline-flex items-center gap-1 font-semibold hover:underline", o.hidden && "text-ink-muted line-through")}>
                          {d.name}<IconChevronRight size={14} className="text-ink-muted" />
                        </Link>
                      ) : <p className={cn("font-semibold", o.hidden && "text-ink-muted line-through")}>{d.name}</p>}
                      {changed && <p className="text-xs font-semibold text-accent-text">{s.changed}</p>}
                    </div>
                    {changed && (
                      <button type="button" onClick={() => { setPrices((p) => { const n = { ...p }; delete n[d.id]; return n; }); void save(d.id, { hidden: false, available: null, price_fcfa: null }); }}
                        className="min-h-9 shrink-0 rounded-full px-3 text-xs font-semibold text-ink-muted hover:bg-surface-muted">{s.reset}</button>
                    )}
                  </div>
                  <Toggle label={o.hidden ? s.hidden : s.shown} checked={!o.hidden} onChange={(v) => save(d.id, { ...o, hidden: !v })} />
                  {!o.hidden && (
                    <>
                      <Toggle label={available ? s.available : s.soldOut} checked={available}
                        onChange={(v) => save(d.id, { ...o, available: v === d.available ? null : v })} />
                      {d.hasVariants ? <p className="text-sm text-ink-muted">{s.variantsPrice}</p> : (
                        <Input label={s.priceHere} inputMode="numeric" suffix="FCFA"
                          hint={d.price != null ? s.samePrice(formatFCFA(d.price)) : undefined}
                          value={draft ?? String(o.price_fcfa ?? d.price ?? "")}
                          onChange={(e) => setPrices((p) => ({ ...p, [d.id]: e.target.value.replace(/[^\d ]/g, "") }))}
                          onBlur={commitPrice}
                          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commitPrice(); } }} />
                      )}
                      {!d.hasVariants && draft !== undefined && draft.replace(/\D/g, "") !== String(o.price_fcfa ?? d.price ?? "") && (
                        <Button size="sm" className="self-start" onClick={commitPrice}>{s.savePrice}</Button>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </Card>
        </div>
      ))}
    </div>
  );
}
