"use client";
import { useState } from "react";
import { EmptyState, Toggle } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { setAvailability } from "@/server/actions/menu";
import type { EditableCategory } from "@/server/services/menu-admin";

export function AvailabilityList({ rid, menu }: { rid: string; menu: EditableCategory[] }) {
  const [state, setState] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(menu.flatMap((c) => c.dishes.map((d) => [d.id, d.available]))));
  const { run } = useAction();
  const soldOut = Object.values(state).filter((v) => !v).length;

  if (menu.every((c) => c.dishes.length === 0)) return <EmptyState icon="🍽️" title="Aucun plat" description="Ajoutez des plats depuis l'onglet Menu." />;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm font-semibold text-ink-muted" aria-live="polite">{soldOut === 0 ? "Tout est disponible." : `${soldOut} plat${soldOut > 1 ? "s" : ""} épuisé${soldOut > 1 ? "s" : ""}.`}</p>
      {menu.filter((c) => c.dishes.length).map((c) => (
        <section key={c.id}>
          <h2 className="mb-1.5 text-sm font-bold uppercase tracking-wider text-ink-muted">{c.name_fr}</h2>
          <ul className="divide-y divide-line overflow-hidden rounded-card border border-line/70 bg-surface px-4 shadow-card">
            {c.dishes.map((d) => (
              <li key={d.id} className="py-1">
                <Toggle
                  label={d.name_fr}
                  description={state[d.id] ? "Disponible" : "Épuisé aujourd'hui"}
                  checked={state[d.id]!}
                  onChange={async (v) => {
                    setState((s) => ({ ...s, [d.id]: v }));
                    const res = await run(() => setAvailability(rid, d.id, v), { success: v ? `${d.name_fr} : disponible` : `${d.name_fr} : épuisé`, refresh: false });
                    if (!res.ok) setState((s) => ({ ...s, [d.id]: !v }));
                  }}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
