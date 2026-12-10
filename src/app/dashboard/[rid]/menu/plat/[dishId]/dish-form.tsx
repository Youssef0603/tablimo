"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { IconPlus, IconX } from "@/components/icons";
import { Button, EmptyState, Input, Textarea, Toggle, fieldClass } from "@/components/ui";
import { PhotoPicker } from "@/components/dashboard/PhotoPicker";
import { useAction } from "@/components/dashboard/use-action";
import { useT, useUiLocale } from "@/i18n/client";
import { DISH_TAGS, type DishTag } from "@/lib/tags";
import { cn } from "@/lib/cn";
import { deleteDish, duplicateDish, saveDish, setDishImage } from "@/server/actions/menu";
import { limitDishToBranch } from "@/server/actions/branches";
import type { Database } from "@/server/db/database.types";

type DishRow = Database["public"]["Tables"]["dishes"]["Row"] & { dish_variants: { id: string; name_fr: string; name_en: string | null; name_ar: string | null; price_fcfa: number }[] };
type Variant = { key: string; name_fr: string; name_en: string; name_ar: string; price: string };

const digits = (s: string) => s.replace(/[^\d]/g, "");

export function DishForm({ rid, dish, categories, defaultCategory, translations, menuHref, dishHrefPrefix, desktop, location }: {
  rid: string; dish: DishRow | null; categories: { id: string; name_fr: string }[]; defaultCategory: string; translations: boolean;
  /** Where to go after saving or deleting (the admin panel has its own pages). */
  menuHref: string; dishHrefPrefix: string;
  /** Admin panel: plain footer instead of the phone's floating save bar. */
  desktop?: boolean;
  /** Several locations: the one picked at the top of the panel (a new dish can be added there only). */
  location?: { id: string; name: string } | null;
}) {
  const menuPath = menuHref;
  const dishPath = (slug: string) => `${dishHrefPrefix}/${slug}`;
  const router = useRouter();
  const { run, pending } = useAction();
  const t = useT();
  const td = t.menuEditor.dish;
  const locale = useUiLocale();
  const [f, setF] = useState({
    category_id: dish?.category_id ?? defaultCategory,
    name_fr: dish?.name_fr ?? "",
    name_en: dish?.name_en ?? "",
    name_ar: dish?.name_ar ?? "",
    description_fr: dish?.description_fr ?? "",
    description_en: dish?.description_en ?? "",
    description_ar: dish?.description_ar ?? "",
    price: dish?.price_fcfa != null ? String(dish.price_fcfa) : "",
    tags: (dish?.tags ?? []) as string[],
    available: dish?.available ?? true,
    visible: dish?.visible ?? true,
  });
  const [variants, setVariants] = useState<Variant[]>(() => (dish?.dish_variants ?? []).map((v) => ({ key: v.id, name_fr: v.name_fr, name_en: v.name_en ?? "", name_ar: v.name_ar ?? "", price: String(v.price_fcfa) })));
  const [image, setImage] = useState<string | null>(dish?.image_path ?? null);
  const [showTr, setShowTr] = useState(Boolean(dish?.name_en || dish?.description_en || dish?.name_ar || dish?.description_ar));
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [onlyHere, setOnlyHere] = useState(false);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  if (categories.length === 0) {
    return <EmptyState icon="📋" title={td.noCategory} action={<Button onClick={() => router.push(menuPath)}>{td.goToMenu}</Button>} />;
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await run(() => saveDish(rid, dish?.id ?? null, {
      category_id: f.category_id,
      name_fr: f.name_fr, name_en: f.name_en, name_ar: f.name_ar, description_fr: f.description_fr, description_en: f.description_en, description_ar: f.description_ar,
      price_fcfa: variants.length ? null : f.price.trim() ? Number(digits(f.price)) : null,
      tags: f.tags, available: f.available, visible: f.visible,
      variants: variants.map((v) => ({ name_fr: v.name_fr, name_en: v.name_en, name_ar: v.name_ar, price_fcfa: Number(digits(v.price) || "0") })),
    }), { success: dish ? td.saved : td.added, refresh: false });
    if (!res.ok) { setError(res.error); return; }
    // A photo chosen before the dish existed is attached now.
    if (!dish && image) await setDishImage(rid, res.data.id, image);
    // "Only at this location": hidden at every other location.
    if (!dish && onlyHere && location) await limitDishToBranch(rid, res.data.id, location.id);
    router.push(menuPath);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5 pb-8" noValidate>
      <PhotoPicker restaurantId={rid} kind="dish" value={image} label={td.photo} variant={desktop ? "panel" : "compact"} className={desktop ? "max-w-[280px]" : undefined} onChange={async (path) => {
        setImage(path);
        if (dish) await run(() => setDishImage(rid, dish.id, path), { success: path ? td.photoSaved : td.photoRemoved, refresh: false });
      }} />

      <Input label={td.name} value={f.name_fr} onChange={(e) => set("name_fr", e.target.value)} placeholder={td.namePlaceholder} maxLength={80} required />

      {variants.length === 0 && (
        <Input label={td.price} inputMode="numeric" suffix="FCFA" value={f.price} onChange={(e) => set("price", e.target.value.replace(/[^\d ]/g, ""))} placeholder="3 500" />
      )}

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-semibold">{td.variants} <span className="font-normal text-ink-muted">{td.variantsHint}</span></legend>
        {variants.map((v, i) => (
          <div key={v.key} className="flex items-end gap-2">
            <div className="flex-1"><Input label={td.variant(i + 1)} hideLabel value={v.name_fr} placeholder={td.variantPlaceholder} onChange={(e) => setVariants((xs) => xs.map((x) => (x.key === v.key ? { ...x, name_fr: e.target.value } : x)))} /></div>
            <div className="w-36"><Input label={td.variantPrice(i + 1)} hideLabel inputMode="numeric" suffix="FCFA" value={v.price} placeholder="4 000" onChange={(e) => setVariants((xs) => xs.map((x) => (x.key === v.key ? { ...x, price: e.target.value.replace(/[^\d ]/g, "") } : x)))} /></div>
            <button type="button" aria-label={td.removeVariant(i + 1)} onClick={() => setVariants((xs) => xs.filter((x) => x.key !== v.key))} className="grid size-12 shrink-0 place-items-center rounded-md text-ink-muted hover:bg-surface-muted"><IconX size={18} /></button>
          </div>
        ))}
        <Button variant="ghost-accent" size="sm" className="self-start" icon={<IconPlus size={18} />}
          onClick={() => setVariants((xs) => [...xs, { key: crypto.randomUUID(), name_fr: "", name_en: "", name_ar: "", price: xs.length === 0 ? f.price : "" }])}>
          {td.addVariant}
        </Button>
      </fieldset>

      <Textarea label={td.description} value={f.description_fr} onChange={(e) => set("description_fr", e.target.value)} placeholder={td.descriptionPlaceholder} maxLength={400} />

      <div className="flex flex-col gap-1.5">
        <label htmlFor="dish-cat" className="text-sm font-semibold">{td.category}</label>
        <select id="dish-cat" value={f.category_id} onChange={(e) => set("category_id", e.target.value)} className={fieldClass}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name_fr}</option>)}
        </select>
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{td.tags}</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(DISH_TAGS) as DishTag[]).map((tag) => {
            const on = f.tags.includes(tag);
            return (
              <button key={tag} type="button" aria-pressed={on} onClick={() => set("tags", on ? f.tags.filter((x) => x !== tag) : [...f.tags, tag])}
                className={cn("min-h-11 rounded-full px-3.5 text-sm font-semibold transition-colors", on ? "bg-ink text-canvas" : "bg-surface text-ink-muted shadow-card")}>
                <span aria-hidden>{DISH_TAGS[tag].icon}</span> {DISH_TAGS[tag][locale === "ar" ? "ar" : "fr"]}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="flex flex-col divide-y divide-line rounded-card bg-surface px-4">
        <Toggle label={td.availableToday} description={f.available ? td.availableYes : td.availableNo} checked={f.available} onChange={(v) => set("available", v)} />
        <Toggle label={td.visible} description={f.visible ? td.visibleYes : td.visibleNo} checked={f.visible} onChange={(v) => set("visible", v)} />
        {!dish && location && (
          <Toggle label={t.settings.branches.onlyHere(location.name)} description={t.settings.branches.onlyHereHint} checked={onlyHere} onChange={setOnlyHere} />
        )}
      </div>
      {location && <p className="-mt-2 text-sm text-ink-muted">{t.settings.branches.editAllHint}</p>}

      {translations && (
        <section aria-label={td.translations} className="flex flex-col gap-3">
          <Button variant="ghost" size="sm" className="self-start" aria-expanded={showTr} onClick={() => setShowTr((v) => !v)}>
            🌐 {showTr ? td.hideTranslations : td.showTranslations}
          </Button>
          {showTr && (
            <>
              <fieldset className="flex flex-col gap-3">
                <legend className="mb-1.5 text-sm font-bold">{td.english}</legend>
                <Input label={td.nameEn} lang="en" dir="ltr" value={f.name_en} onChange={(e) => set("name_en", e.target.value)} placeholder={td.namePlaceholderEn} maxLength={80} />
                <Textarea label={td.descriptionEn} lang="en" dir="ltr" value={f.description_en} onChange={(e) => set("description_en", e.target.value)} maxLength={400} />
                {variants.map((v, i) => (
                  <Input key={v.key} label={td.variantEn(i + 1, v.name_fr || "…")} lang="en" dir="ltr" value={v.name_en} maxLength={40} onChange={(e) => setVariants((xs) => xs.map((x) => (x.key === v.key ? { ...x, name_en: e.target.value } : x)))} />
                ))}
              </fieldset>
              <fieldset className="flex flex-col gap-3">
                <legend className="mb-1.5 text-sm font-bold">{td.arabic}</legend>
                <Input label={td.nameAr} lang="ar" dir="rtl" value={f.name_ar} onChange={(e) => set("name_ar", e.target.value)} placeholder={td.namePlaceholderAr} maxLength={80} />
                <Textarea label={td.descriptionAr} lang="ar" dir="rtl" value={f.description_ar} onChange={(e) => set("description_ar", e.target.value)} maxLength={400} />
                {variants.map((v, i) => (
                  <Input key={v.key} label={td.variantAr(i + 1, v.name_fr || "…")} lang="ar" dir="rtl" value={v.name_ar} maxLength={40} onChange={(e) => setVariants((xs) => xs.map((x) => (x.key === v.key ? { ...x, name_ar: e.target.value } : x)))} />
                ))}
              </fieldset>
            </>
          )}
        </section>
      )}

      {error && <p role="alert" className="rounded-md bg-danger-soft p-3 text-sm font-semibold text-danger">{error}</p>}

      {desktop ? (
        <div className="flex justify-end border-t border-line pt-5">
          <Button type="submit" loading={pending}>{dish ? t.save : td.submitNew}</Button>
        </div>
      ) : (
        <div className="sticky bottom-20 z-10 -mx-4 bg-surface-muted/90 px-4 py-3 backdrop-blur">
          <Button type="submit" size="lg" block loading={pending}>{dish ? t.save : td.submitNew}</Button>
        </div>
      )}

      {dish && (
        <div className="flex flex-col gap-2 border-t border-line pt-5">
          <Button variant="secondary" block loading={pending} onClick={async () => {
            const res = await run(() => duplicateDish(rid, dish.id), { success: td.duplicated, refresh: false });
            if (res.ok) router.push(dishPath(res.data.slug));
          }}>{td.duplicate}</Button>
          {confirmDelete ? (
            <div className="rounded-md bg-danger-soft p-3">
              <p className="text-sm font-semibold text-danger">{td.deleteConfirm(dish.name_fr)}</p>
              <div className="mt-2 flex gap-2">
                <Button variant="danger" size="sm" onClick={async () => {
                  const res = await run(() => deleteDish(rid, dish.id), { success: td.deleted, refresh: false });
                  if (res.ok) { router.push(menuPath); router.refresh(); }
                }}>{t.yesDelete}</Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>{t.cancel}</Button>
              </div>
            </div>
          ) : (
            <Button variant="ghost-danger" block onClick={() => setConfirmDelete(true)}>{td.deleteDish}</Button>
          )}
        </div>
      )}
    </form>
  );
}
