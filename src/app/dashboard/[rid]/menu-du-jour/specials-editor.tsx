"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { IconX } from "@/components/icons";
import { Button, Card, EmptyState, Input, Sheet, Tabs, fieldClass } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { formatFCFA } from "@/lib/format";
import { addSpecial, copySpecials, deleteSpecial } from "@/server/actions/menu";

interface Special { id: string; title_fr: string; description_fr: string | null; price_fcfa: number | null; dish_id: string | null }
interface DishOpt { id: string; name: string; price: number | null; description: string | null }

export function SpecialsEditor({ rid, day, isTomorrow, yesterday, canCopyYesterday, specials, dishes }: {
  rid: string; day: string; isTomorrow: boolean; yesterday: string; canCopyYesterday: boolean; specials: Special[]; dishes: DishOpt[];
}) {
  const router = useRouter();
  const { run, pending } = useAction();
  const [open, setOpen] = useState(false);
  const [dishId, setDishId] = useState("");
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [price, setPrice] = useState("");

  function pickDish(id: string) {
    setDishId(id);
    const d = dishes.find((x) => x.id === id);
    if (d) { setTitle(d.name); setDesc(d.description ?? ""); setPrice(d.price != null ? String(d.price) : ""); }
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    const res = await run(() => addSpecial(rid, {
      valid_on: day, dish_id: dishId || null, title_fr: title, description_fr: desc,
      price_fcfa: price.trim() ? Number(price.replace(/\D/g, "")) : null,
    }), { success: "Ajouté au menu du jour" });
    if (res.ok) { setOpen(false); setDishId(""); setTitle(""); setDesc(""); setPrice(""); }
  }

  return (
    <div className="flex flex-col gap-4">
      <Tabs label="Jour" value={isTomorrow ? "demain" : "aujourdhui"} onChange={(v) => router.replace(`/dashboard/${rid}/menu-du-jour${v === "demain" ? "?jour=demain" : ""}`)}
        items={[{ id: "aujourdhui", label: "Aujourd'hui" }, { id: "demain", label: "Demain" }]} />

      {specials.length === 0 ? (
        <Card>
          <EmptyState icon="⭐" title="Pas de menu du jour" description="Mettez en avant une formule ou un plat du jour : il s'affiche en haut de votre menu."
            action={canCopyYesterday ? <Button variant="secondary" loading={pending} onClick={() => run(() => copySpecials(rid, yesterday, day), { success: "Menu d'hier repris" })}>Reprendre le menu d&apos;hier</Button> : undefined} />
        </Card>
      ) : (
        <ul className="flex flex-col gap-2">
          {specials.map((s) => (
            <li key={s.id}>
              <Card className="flex items-start gap-3 border-accent/25 bg-accent-soft p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{s.title_fr}</p>
                  {s.description_fr && <p className="text-sm text-ink-muted">{s.description_fr}</p>}
                  {s.price_fcfa != null && <p className="mt-1 font-bold text-accent-text">{formatFCFA(s.price_fcfa)}</p>}
                </div>
                <button type="button" aria-label={`Retirer ${s.title_fr}`} onClick={() => run(() => deleteSpecial(rid, s.id), { success: "Retiré" })} className="grid size-11 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-surface">
                  <IconX size={18} />
                </button>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <Button size="lg" block onClick={() => setOpen(true)}>Ajouter au menu du jour</Button>

      <Sheet open={open} onClose={() => setOpen(false)} title="Ajouter au menu du jour"
        footer={<Button form="special-form" type="submit" size="lg" block loading={pending} disabled={!title.trim()}>Ajouter</Button>}>
        <form id="special-form" onSubmit={submit} className="flex flex-col gap-4">
          {dishes.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="sp-dish" className="text-sm font-semibold">À partir d&apos;un plat (facultatif)</label>
              <select id="sp-dish" value={dishId} onChange={(e) => pickDish(e.target.value)} className={fieldClass}>
                <option value="">— Formule personnalisée —</option>
                {dishes.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
          )}
          <Input label="Titre" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Formule midi" maxLength={80} />
          <Input label="Détail (facultatif)" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Plat + boisson + dessert" maxLength={200} />
          <Input label="Prix (facultatif)" inputMode="numeric" suffix="FCFA" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d ]/g, ""))} />
        </form>
      </Sheet>
    </div>
  );
}
