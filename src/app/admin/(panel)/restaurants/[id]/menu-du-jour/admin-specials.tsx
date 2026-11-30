"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { IconX } from "@/components/icons";
import { useAction } from "@/components/dashboard/use-action";
import { Button, Input, fieldClass } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatFCFA } from "@/lib/format";
import { addSpecial, copySpecials, deleteSpecial } from "@/server/actions/menu";
import { FormCard, FormSection, table } from "../../../ui";

type Special = { id: string; title_fr: string; description_fr: string | null; price_fcfa: number | null };
type Dish = { id: string; name: string; nameAr?: string | null; price: number | null; description: string | null; descriptionAr?: string | null };
const empty = { dishId: "", title: "", desc: "", titleAr: "", descAr: "", price: "" };

export function AdminSpecials({ rid, base, day, dayLabel, isTomorrow, yesterday, canCopyYesterday, specials, dishes }: {
  rid: string; base: string; day: string; dayLabel: string; isTomorrow: boolean; yesterday: string; canCopyYesterday: boolean; specials: Special[]; dishes: Dish[];
}) {
  const { run, pending } = useAction();
  const [f, setF] = useState(empty);
  const pick = (id: string) => {
    const d = dishes.find((x) => x.id === id);
    setF(d ? { dishId: id, title: d.name, desc: d.description ?? "", titleAr: d.nameAr ?? "", descAr: d.descriptionAr ?? "", price: d.price != null ? String(d.price) : "" } : { ...f, dishId: "" });
  };
  async function submit(e: FormEvent) {
    e.preventDefault();
    const res = await run(() => addSpecial(rid, { valid_on: day, dish_id: f.dishId || null, title_fr: f.title, description_fr: f.desc, title_ar: f.titleAr, description_ar: f.descAr, price_fcfa: f.price.trim() ? Number(f.price.replace(/\D/g, "")) : null }), { success: "Ajouté au menu du jour" });
    if (res.ok) setF(empty);
  }
  const tab = (href: string, label: string, on: boolean) => (
    <Link href={href} aria-current={on ? "page" : undefined} className={on ? "inline-flex h-8 items-center rounded-md bg-surface px-3.5 text-sm font-medium shadow-sm" : "inline-flex h-8 items-center rounded-md px-3.5 text-sm font-medium text-ink-muted hover:text-ink"}>{label}</Link>
  );

  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-line bg-surface-muted p-0.5">{tab(base, "Aujourd'hui", !isTomorrow)}{tab(`${base}?jour=demain`, "Demain", isTomorrow)}</div>
        {canCopyYesterday && specials.length === 0 && <Button size="sm" variant="secondary" loading={pending} onClick={() => run(() => copySpecials(rid, yesterday, day), { success: "Menu d'hier copié" })}>Reprendre le menu d&apos;hier</Button>}
      </div>

      <div className={table.card}>
        <div className="border-b border-line px-5 py-4"><h2 className="font-semibold">Menu du jour · {dayLabel}</h2><p className="text-sm text-ink-muted">Affiché en grand en haut du menu, seulement ce jour-là.</p></div>
        {specials.length === 0 ? <p className="px-5 py-8 text-center text-sm text-ink-muted">Rien pour ce jour. Ajoutez un plat ci-dessous.</p> : (
          <table className={table.table}>
            <thead className={cn(table.thead, "border-t-0")}><tr><th className={table.th}>Plat</th><th className={cn(table.th, "text-end")}>Prix</th><th className={cn(table.th, "w-12")}><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {specials.map((s) => (
                <tr key={s.id} className={table.tr}>
                  <td className={table.td}><p className="font-semibold">{s.title_fr}</p>{s.description_fr && <p className="text-[13px] text-ink-muted">{s.description_fr}</p>}</td>
                  <td className={cn(table.td, "text-end font-medium whitespace-nowrap tabular-nums")}>{s.price_fcfa != null ? formatFCFA(s.price_fcfa) : "—"}</td>
                  <td className={table.td}><button type="button" aria-label={`Retirer ${s.title_fr}`} onClick={() => run(() => deleteSpecial(rid, s.id), { success: "Retiré" })} className="grid size-8 place-items-center rounded-lg text-ink-muted hover:bg-danger-soft hover:text-danger"><IconX size={16} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <form onSubmit={submit}>
        <FormCard footer={<Button type="submit" size="sm" loading={pending} disabled={!f.title.trim()}>Ajouter au menu du jour</Button>}>
          <FormSection title="Ajouter un plat" hint="Choisissez un plat du menu pour tout remplir, ou écrivez une formule (ex. « Formule midi »).">
            <div className="grid gap-4 sm:grid-cols-2">
              {dishes.length > 0 && (
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label htmlFor="sp-dish" className="text-sm font-semibold">À partir d&apos;un plat</label>
                  <select id="sp-dish" value={f.dishId} onChange={(e) => pick(e.target.value)} className={cn(fieldClass, "max-w-md")}>
                    <option value="">Formule personnalisée</option>
                    {dishes.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
              )}
              <Input label="Titre" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Formule Kedjenou" maxLength={80} />
              <Input label="Prix" inputMode="numeric" suffix="FCFA" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value.replace(/[^\d ]/g, "") })} />
              <div className="sm:col-span-2"><Input label="Détail" value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} placeholder="Kedjenou de poulet + attiéké + bissap" maxLength={200} /></div>
              <Input label="Titre en arabe" value={f.titleAr} onChange={(e) => setF({ ...f, titleAr: e.target.value })} lang="ar" dir="rtl" maxLength={80} />
              <Input label="Détail en arabe" value={f.descAr} onChange={(e) => setF({ ...f, descAr: e.target.value })} lang="ar" dir="rtl" maxLength={200} />
            </div>
          </FormSection>
        </FormCard>
      </form>
    </div>
  );
}
