"use client";
import { useState } from "react";
import { IconPlus, IconX } from "@/components/icons";
import { Button, Card, Toggle } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { setOpeningHours } from "@/server/actions/restaurant";

const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
type Slot = { opens_at: string; closes_at: string };
type Week = Slot[][];

export function HoursForm({ rid, initial }: { rid: string; initial: { weekday: number; opens_at: string; closes_at: string }[] }) {
  const [week, setWeek] = useState<Week>(() => DAYS.map((_, d) => initial.filter((s) => s.weekday === d).map(({ opens_at, closes_at }) => ({ opens_at, closes_at }))));
  const { run, pending } = useAction();
  const update = (d: number, slots: Slot[]) => setWeek((w) => w.map((x, i) => (i === d ? slots : x)));

  return (
    <div className="flex flex-col gap-4 pb-8">
      <Card className="divide-y divide-line px-4">
        {DAYS.map((label, d) => {
          const open = week[d]!.length > 0;
          return (
            <div key={label} className="py-2">
              <Toggle label={label} description={open ? undefined : "Fermé"} checked={open} onChange={(v) => update(d, v ? [{ opens_at: "11:00", closes_at: "23:00" }] : [])} />
              {week[d]!.map((s, i) => (
                <div key={i} className="mt-1 mb-2 flex items-center gap-2">
                  <label className="sr-only" htmlFor={`o-${d}-${i}`}>{label} ouverture</label>
                  <input id={`o-${d}-${i}`} type="time" value={s.opens_at} onChange={(e) => update(d, week[d]!.map((x, j) => (j === i ? { ...x, opens_at: e.target.value } : x)))}
                    className="min-h-12 flex-1 rounded-md border border-line-strong bg-surface px-3 text-base" />
                  <span aria-hidden>–</span>
                  <label className="sr-only" htmlFor={`c-${d}-${i}`}>{label} fermeture</label>
                  <input id={`c-${d}-${i}`} type="time" value={s.closes_at} onChange={(e) => update(d, week[d]!.map((x, j) => (j === i ? { ...x, closes_at: e.target.value } : x)))}
                    className="min-h-12 flex-1 rounded-md border border-line-strong bg-surface px-3 text-base" />
                  {week[d]!.length > 1 && (
                    <button type="button" aria-label="Retirer ce créneau" onClick={() => update(d, week[d]!.filter((_, j) => j !== i))} className="grid size-11 place-items-center text-ink-muted"><IconX size={18} /></button>
                  )}
                </div>
              ))}
              {open && week[d]!.length < 3 && (
                <button type="button" onClick={() => update(d, [...week[d]!, { opens_at: "18:00", closes_at: "23:00" }])} className="mb-1 flex min-h-11 items-center gap-1 text-sm font-semibold text-accent-text">
                  <IconPlus size={16} /> Ajouter un créneau
                </button>
              )}
            </div>
          );
        })}
      </Card>
      <Button variant="secondary" onClick={() => { const mon = week[0]!; setWeek(week.map(() => mon.map((s) => ({ ...s })))); }} disabled={week[0]!.length === 0}>
        Appliquer les horaires du lundi à tous les jours
      </Button>
      <p className="text-sm text-ink-muted">Fermeture après minuit ? Indiquez par exemple 18:00 – 02:00.</p>
      <Button size="lg" block loading={pending} onClick={() => run(() => setOpeningHours(rid, week.flatMap((slots, weekday) => slots.map((s) => ({ weekday, ...s })))), { success: "Horaires enregistrés" })}>
        Enregistrer
      </Button>
    </div>
  );
}
