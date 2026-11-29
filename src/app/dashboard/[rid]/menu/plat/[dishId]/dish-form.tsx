"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { IconPlus, IconX } from "@/components/icons";
import { Button, EmptyState, Input, Textarea, Toggle, fieldClass } from "@/components/ui";
import { PhotoPicker } from "@/components/dashboard/PhotoPicker";
import { useAction } from "@/components/dashboard/use-action";
import { DISH_TAGS, type DishTag } from "@/lib/tags";
import { cn } from "@/lib/cn";
import { deleteDish, duplicateDish, saveDish, setDishImage } from "@/server/actions/menu";
import type { Database } from "@/server/db/database.types";

type DishRow = Database["public"]["Tables"]["dishes"]["Row"] & { dish_variants: { id: string; name_fr: string; name_en: string | null; price_fcfa: number }[] };
type Variant = { key: string; name_fr: string; name_en: string; price: string };

const digits = (s: string) => s.replace(/[^\d]/g, "");

export function DishForm({ rid, dish, categories, defaultCategory, translations }: {
  rid: string; dish: DishRow | null; categories: { id: string; name_fr: string }[]; defaultCategory: string; translations: boolean;
}) {
  const router = useRouter();
  const { run, pending } = useAction();
  const [f, setF] = useState({
    category_id: dish?.category_id ?? defaultCategory,
    name_fr: dish?.name_fr ?? "",
    name_en: dish?.name_en ?? "",
    description_fr: dish?.description_fr ?? "",
    description_en: dish?.description_en ?? "",
    price: dish?.price_fcfa != null ? String(dish.price_fcfa) : "",
    tags: (dish?.tags ?? []) as string[],
    available: dish?.available ?? true,
    visible: dish?.visible ?? true,
  });
  const [variants, setVariants] = useState<Variant[]>(() => (dish?.dish_variants ?? []).map((v) => ({ key: v.id, name_fr: v.name_fr, name_en: v.name_en ?? "", price: String(v.price_fcfa) })));
  const [image, setImage] = useState<string | null>(dish?.image_path ?? null);
  const [showEn, setShowEn] = useState(Boolean(dish?.name_en || dish?.description_en));
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  if (categories.length === 0) {
    return <EmptyState icon="📋" title="Créez d'abord une catégorie" action={<Button onClick={() => router.push(`/dashboard/${rid}/menu`)}>Aller au menu</Button>} />;
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await run(() => saveDish(rid, dish?.id ?? null, {
      category_id: f.category_id,
      name_fr: f.name_fr, name_en: f.name_en, description_fr: f.description_fr, description_en: f.description_en,
      price_fcfa: variants.length ? null : f.price.trim() ? Number(digits(f.price)) : null,
      tags: f.tags, available: f.available, visible: f.visible,
      variants: variants.map((v) => ({ name_fr: v.name_fr, name_en: v.name_en, price_fcfa: Number(digits(v.price) || "0") })),
    }), { success: dish ? "Plat enregistré" : "Plat ajouté", refresh: false });
    if (!res.ok) { setError(res.error); return; }
    // A photo chosen before the dish existed is attached now.
    if (!dish && image) await setDishImage(rid, res.data.id, image);
    router.push(`/dashboard/${rid}/menu`);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5 pb-8" noValidate>
      <PhotoPicker restaurantId={rid} kind="dish" value={image} label="Photo du plat" onChange={async (path) => {
        setImage(path);
        if (dish) await run(() => setDishImage(rid, dish.id, path), { success: path ? "Photo enregistrée" : "Photo retirée", refresh: false });
      }} />

      <Input label="Nom du plat" value={f.name_fr} onChange={(e) => set("name_fr", e.target.value)} placeholder="Poulet braisé" maxLength={80} required />

      {variants.length === 0 && (
        <Input label="Prix" inputMode="numeric" suffix="FCFA" value={f.price} onChange={(e) => set("price", e.target.value.replace(/[^\d ]/g, ""))} placeholder="3 500" />
      )}

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-semibold">Tailles / variantes <span className="font-normal text-ink-muted">(ex. Demi / Entier)</span></legend>
        {variants.map((v, i) => (
          <div key={v.key} className="flex items-end gap-2">
            <div className="flex-1"><Input label={`Variante ${i + 1}`} hideLabel value={v.name_fr} placeholder="Demi" onChange={(e) => setVariants((xs) => xs.map((x) => (x.key === v.key ? { ...x, name_fr: e.target.value } : x)))} /></div>
            <div className="w-36"><Input label={`Prix variante ${i + 1}`} hideLabel inputMode="numeric" suffix="FCFA" value={v.price} placeholder="4 000" onChange={(e) => setVariants((xs) => xs.map((x) => (x.key === v.key ? { ...x, price: e.target.value.replace(/[^\d ]/g, "") } : x)))} /></div>
            <button type="button" aria-label={`Retirer la variante ${i + 1}`} onClick={() => setVariants((xs) => xs.filter((x) => x.key !== v.key))} className="grid size-12 shrink-0 place-items-center rounded-md text-ink-muted hover:bg-surface-muted"><IconX size={18} /></button>
          </div>
        ))}
        <Button variant="ghost-accent" size="sm" className="self-start" icon={<IconPlus size={18} />}
          onClick={() => setVariants((xs) => [...xs, { key: crypto.randomUUID(), name_fr: "", name_en: "", price: xs.length === 0 ? f.price : "" }])}>
          Ajouter une variante
        </Button>
      </fieldset>

      <Textarea label="Description (facultatif)" value={f.description_fr} onChange={(e) => set("description_fr", e.target.value)} placeholder="Ingrédients, accompagnement…" maxLength={400} />

      <div className="flex flex-col gap-1.5">
        <label htmlFor="dish-cat" className="text-sm font-semibold">Catégorie</label>
        <select id="dish-cat" value={f.category_id} onChange={(e) => set("category_id", e.target.value)} className={fieldClass}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name_fr}</option>)}
        </select>
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Étiquettes</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(DISH_TAGS) as DishTag[]).map((t) => {
            const on = f.tags.includes(t);
            return (
              <button key={t} type="button" aria-pressed={on} onClick={() => set("tags", on ? f.tags.filter((x) => x !== t) : [...f.tags, t])}
                className={cn("min-h-11 rounded-full border px-3.5 text-sm font-semibold", on ? "border-accent-text bg-accent-soft text-accent-text" : "border-line-strong bg-surface text-ink-muted")}>
                <span aria-hidden>{DISH_TAGS[t].icon}</span> {DISH_TAGS[t].fr}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="flex flex-col divide-y divide-line rounded-card border border-line/70 bg-surface px-4">
        <Toggle label="Disponible aujourd'hui" description={f.available ? "Les clients peuvent le commander" : "Affiché « Épuisé »"} checked={f.available} onChange={(v) => set("available", v)} />
        <Toggle label="Visible sur le menu" description={f.visible ? "Affiché sur le menu" : "Caché aux clients"} checked={f.visible} onChange={(v) => set("visible", v)} />
      </div>

      {translations && (
        <div className="flex flex-col gap-3">
          <Button variant="ghost" size="sm" className="self-start" aria-expanded={showEn} onClick={() => setShowEn((v) => !v)}>
            🇬🇧 {showEn ? "Masquer la traduction anglaise" : "Ajouter la traduction anglaise"}
          </Button>
          {showEn && (
            <>
              <Input label="Nom en anglais" value={f.name_en} onChange={(e) => set("name_en", e.target.value)} placeholder="Braised chicken" maxLength={80} />
              <Textarea label="Description en anglais" value={f.description_en} onChange={(e) => set("description_en", e.target.value)} maxLength={400} />
              {variants.map((v, i) => (
                <Input key={v.key} label={`Variante ${i + 1} en anglais (${v.name_fr || "…"})`} value={v.name_en} onChange={(e) => setVariants((xs) => xs.map((x) => (x.key === v.key ? { ...x, name_en: e.target.value } : x)))} />
              ))}
            </>
          )}
        </div>
      )}

      {error && <p role="alert" className="rounded-md bg-danger-soft p-3 text-sm font-semibold text-danger">{error}</p>}

      <div className="sticky bottom-20 z-10 -mx-4 bg-canvas/95 px-4 py-3 backdrop-blur">
        <Button type="submit" size="lg" block loading={pending}>{dish ? "Enregistrer" : "Ajouter le plat"}</Button>
      </div>

      {dish && (
        <div className="flex flex-col gap-2 border-t border-line pt-5">
          <Button variant="secondary" block loading={pending} onClick={async () => {
            const res = await run(() => duplicateDish(rid, dish.id), { success: "Plat dupliqué", refresh: false });
            if (res.ok) router.push(`/dashboard/${rid}/menu/plat/${res.data.id}`);
          }}>Dupliquer ce plat</Button>
          {confirmDelete ? (
            <div className="rounded-md bg-danger-soft p-3">
              <p className="text-sm font-semibold text-danger">Supprimer « {dish.name_fr} » ? C&apos;est définitif.</p>
              <div className="mt-2 flex gap-2">
                <Button variant="danger" size="sm" onClick={async () => {
                  const res = await run(() => deleteDish(rid, dish.id), { success: "Plat supprimé", refresh: false });
                  if (res.ok) { router.push(`/dashboard/${rid}/menu`); router.refresh(); }
                }}>Oui, supprimer</Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>Annuler</Button>
              </div>
            </div>
          ) : (
            <Button variant="ghost-danger" block onClick={() => setConfirmDelete(true)}>Supprimer ce plat</Button>
          )}
        </div>
      )}
    </form>
  );
}
