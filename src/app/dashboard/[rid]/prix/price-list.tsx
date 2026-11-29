"use client";
import { useMemo, useState, type FormEvent } from "react";
import { IconSearch } from "@/components/icons";
import { Button, EmptyState, Input, Sheet } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { formatFCFA } from "@/lib/format";
import { normalizeSearch } from "@/lib/text";
import { setPrice } from "@/server/actions/menu";
import type { EditableCategory } from "@/server/services/menu-admin";

type Target = { label: string; sub?: string; current: number | null; target: { dishId: string } | { variantId: string } };

export function PriceList({ rid, menu }: { rid: string; menu: EditableCategory[] }) {
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Target | null>(null);
  const [value, setValue] = useState("");
  const { run, pending } = useAction();

  const rows = useMemo(() => {
    const nq = normalizeSearch(q);
    return menu.map((c) => ({
      ...c,
      rows: c.dishes
        .filter((d) => !nq || normalizeSearch(d.name_fr).includes(nq))
        .flatMap<Target>((d) => d.dish_variants.length
          ? d.dish_variants.map((v) => ({ label: d.name_fr, sub: v.name_fr, current: v.price_fcfa, target: { variantId: v.id } }))
          : [{ label: d.name_fr, current: d.price_fcfa, target: { dishId: d.id } }]),
    })).filter((c) => c.rows.length);
  }, [menu, q]);

  function open(t: Target) { setEditing(t); setValue(t.current != null ? String(t.current) : ""); }
  async function save(e: FormEvent) {
    e.preventDefault();
    const n = Number(value.replace(/\D/g, ""));
    if (!editing || !Number.isFinite(n) || value.trim() === "") return;
    const res = await run(() => setPrice(rid, editing.target, n), { success: "Prix mis à jour" });
    if (res.ok) setEditing(null);
  }

  return (
    <div className="flex flex-col gap-4">
      <label className="flex min-h-12 items-center gap-2 rounded-full border border-line-strong bg-surface px-4 focus-within:border-accent-text">
        <IconSearch size={18} className="text-ink-muted" />
        <span className="sr-only">Rechercher un plat</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un plat" className="flex-1 bg-transparent outline-none" />
      </label>
      {rows.length === 0 && <EmptyState icon="🔍" title="Aucun plat trouvé" />}
      {rows.map((c) => (
        <section key={c.id}>
          <h2 className="mb-1.5 text-sm font-bold uppercase tracking-wider text-ink-muted">{c.name_fr}</h2>
          <ul className="divide-y divide-line overflow-hidden rounded-card border border-line/70 bg-surface shadow-card">
            {c.rows.map((t) => (
              <li key={"dishId" in t.target ? t.target.dishId : t.target.variantId}>
                <button type="button" onClick={() => open(t)} className="flex min-h-14 w-full items-center justify-between gap-3 px-4 py-2 text-left active:bg-surface-muted">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{t.label}</span>
                    {t.sub && <span className="block text-sm text-ink-muted">{t.sub}</span>}
                  </span>
                  <span className="shrink-0 font-bold tabular-nums">{t.current != null ? formatFCFA(t.current) : "—"}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <Sheet
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing ? `${editing.label}${editing.sub ? ` · ${editing.sub}` : ""}` : ""}
        footer={<Button form="price-form" type="submit" block size="lg" loading={pending}>Enregistrer</Button>}
      >
        <form id="price-form" onSubmit={save}>
          <Input label="Nouveau prix" inputMode="numeric" pattern="[0-9 ]*" suffix="FCFA" value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d ]/g, ""))} autoFocus
            hint={editing?.current != null ? `Prix actuel : ${formatFCFA(editing.current)}` : undefined} className="text-xl font-bold" />
        </form>
      </Sheet>
    </div>
  );
}
