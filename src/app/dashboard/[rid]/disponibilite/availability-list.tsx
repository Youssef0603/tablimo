"use client";
import { useState } from "react";
import { EmptyState, Toggle } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { useT } from "@/i18n/client";
import { setAvailability } from "@/server/actions/menu";
import type { EditableCategory } from "@/server/services/menu-admin";

export function AvailabilityList({ rid, menu }: { rid: string; menu: EditableCategory[] }) {
  const [state, setState] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(menu.flatMap((c) => c.dishes.map((d) => [d.id, d.available]))));
  const { run } = useAction();
  const t = useT();
  const ta = t.menuEditor.availability;
  const soldOut = Object.values(state).filter((v) => !v).length;

  if (menu.every((c) => c.dishes.length === 0)) return <EmptyState icon="🍽️" title={ta.emptyTitle} description={ta.emptyDesc} />;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm font-semibold text-ink-muted" aria-live="polite">{soldOut === 0 ? ta.allAvailable : ta.soldOutCount(soldOut)}</p>
      {menu.filter((c) => c.dishes.length).map((c) => (
        <section key={c.id}>
          <h2 className="mb-1.5 text-sm font-bold uppercase tracking-wider text-ink-muted">{c.name_fr}</h2>
          <ul className="divide-y divide-line overflow-hidden rounded-card bg-surface px-4 shadow-card">
            {c.dishes.map((d) => (
              <li key={d.id} className="py-1">
                <Toggle
                  label={d.name_fr}
                  description={state[d.id] ? ta.available : ta.soldOutToday}
                  checked={state[d.id]!}
                  onChange={async (v) => {
                    setState((s) => ({ ...s, [d.id]: v }));
                    const res = await run(() => setAvailability(rid, d.id, v), { success: v ? ta.toastAvailable(d.name_fr) : ta.toastSoldOut(d.name_fr), refresh: false });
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
