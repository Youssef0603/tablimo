"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { IconCamera, IconPlus, IconSettings } from "@/components/icons";
import { Button, Card, EmptyState, Input, Sheet, Toggle } from "@/components/ui";
import { SortableList } from "@/components/dashboard/SortableList";
import { useAction } from "@/components/dashboard/use-action";
import { useT } from "@/i18n/client";
import { formatFCFA } from "@/lib/format";
import { imageUrl } from "@/lib/images";
import { cn } from "@/lib/cn";
import { createCategory, deleteCategory, reorderCategories, reorderDishes, setAvailability, updateCategory } from "@/server/actions/menu";
import type { EditableCategory, EditableDish } from "@/server/services/menu-admin";

function priceText(d: EditableDish, from: (price: string) => string) {
  if (d.dish_variants.length) return from(formatFCFA(Math.min(...d.dish_variants.map((v) => v.price_fcfa))));
  return d.price_fcfa != null ? formatFCFA(d.price_fcfa) : "—";
}

export function MenuEditor({ rid, base, menu, categoryNamesAr }: { rid: string; base: string; menu: EditableCategory[]; categoryNamesAr: Record<string, string> }) {
  const { run, pending } = useAction();
  const t = useT();
  const te = t.menuEditor.editor;
  const [catSheet, setCatSheet] = useState<CatState>(null);
  const [reorderCats, setReorderCats] = useState(false);

  async function saveCategory(e: FormEvent) {
    e.preventDefault();
    if (!catSheet) return;
    const input = { name_fr: catSheet.name_fr, name_en: catSheet.name_en, name_ar: catSheet.name_ar, visible: catSheet.visible };
    const res = await run(() => (catSheet.id ? updateCategory(rid, catSheet.id, input) : createCategory(rid, input)), { success: catSheet.id ? te.catEdited : te.catAdded });
    if (res.ok) setCatSheet(null);
  }

  if (menu.length === 0) {
    return (
      <Card>
        <EmptyState icon="📋" title={te.emptyTitle} description={te.emptyDesc}
          action={<Button onClick={() => setCatSheet({ id: null, name_fr: "", name_en: "", name_ar: "", visible: true })}>{te.createCategory}</Button>} />
        <CategorySheet state={catSheet} setState={setCatSheet} onSubmit={saveCategory} pending={pending} rid={rid} run={run} />
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" icon={<IconPlus size={18} />} onClick={() => setCatSheet({ id: null, name_fr: "", name_en: "", name_ar: "", visible: true })}>{te.category}</Button>
        {menu.length > 1 && (
          <Button variant={reorderCats ? "primary" : "ghost"} size="sm" onClick={() => setReorderCats((v) => !v)} aria-pressed={reorderCats}>
            {reorderCats ? te.done : te.reorder}
          </Button>
        )}
      </div>

      {reorderCats ? (
        <SortableList
          items={menu}
          label={(c) => c.name_fr}
          onReorder={(ids) => run(() => reorderCategories(rid, ids), { success: te.orderSaved })}
          className="divide-y divide-line overflow-hidden rounded-card bg-surface shadow-card"
          render={(c, handle) => (
            <div className="flex items-center gap-2 py-1 pe-4 ps-1">{handle}<span className="font-bold">{c.name_fr}</span><span className="ms-auto text-sm text-ink-muted">{c.dishes.length}</span></div>
          )}
        />
      ) : (
        menu.map((c) => (
          <section key={c.id} aria-labelledby={`cat-${c.id}`}>
            <div className="mb-2 flex items-center gap-2">
              <h2 id={`cat-${c.id}`} className="flex-1 text-lg font-extrabold">
                {c.name_fr}
                {!c.visible && <span className="ms-2 rounded-full bg-surface-muted px-2 py-0.5 align-middle text-xs font-bold text-ink-muted">{te.hidden}</span>}
              </h2>
              <button type="button" aria-label={te.editCategoryOf(c.name_fr)} onClick={() => setCatSheet({ id: c.id, name_fr: c.name_fr, name_en: c.name_en ?? "", name_ar: categoryNamesAr[c.id] ?? "", visible: c.visible })}
                className="grid size-11 place-items-center rounded-full text-ink-muted hover:bg-surface-muted">
                <IconSettings size={20} />
              </button>
            </div>
            {c.dishes.length > 0 && (
              <SortableList
                items={c.dishes}
                label={(d) => d.name_fr}
                onReorder={(ids) => run(() => reorderDishes(rid, c.id, ids), { success: te.orderSaved })}
                className="divide-y divide-line overflow-hidden rounded-t-card bg-surface shadow-card"
                render={(d, handle) => <DishLine rid={rid} base={base} dish={d} handle={handle} />}
              />
            )}
            <Link href={`${base}/menu/plat/nouveau?categorie=${c.slug}`}
              className={cn("flex min-h-12 items-center justify-center gap-2 border-t border-line bg-surface text-sm font-bold text-accent-text shadow-card", c.dishes.length ? "rounded-b-card" : "rounded-card border-t-0")}>
              <IconPlus size={18} /> {te.addDish}
            </Link>
          </section>
        ))
      )}
      <CategorySheet state={catSheet} setState={setCatSheet} onSubmit={saveCategory} pending={pending} rid={rid} run={run} />
    </div>
  );
}

function DishLine({ rid, base, dish, handle }: { rid: string; base: string; dish: EditableDish; handle: React.ReactNode }) {
  const [available, setAvailable] = useState(dish.available);
  const { run } = useAction();
  const te = useT().menuEditor.editor;
  return (
    <div className="flex items-center gap-1 py-1.5 pe-2 ps-0.5">
      {handle}
      <Link href={`${base}/menu/plat/${dish.slug}`} className="flex min-h-14 min-w-0 flex-1 items-center gap-3">
        {dish.image_path ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl(dish.image_path, 400)} alt="" width={56} height={56} loading="lazy" className="size-14 shrink-0 rounded-xl object-cover" />
        ) : (
          <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-xl bg-surface-muted text-ink-subtle"><IconCamera size={20} /></span>
        )}
        <span className="min-w-0">
          <span className={cn("block truncate font-semibold", !dish.visible && "text-ink-muted line-through")}>{dish.name_fr}</span>
          <span className="block text-sm text-ink-muted tabular-nums">{priceText(dish, te.from)}{!available && te.soldOutSuffix}</span>
          {!dish.description_fr?.trim() && <span className="block text-xs font-medium text-warning">{te.noDescription}</span>}
        </span>
      </Link>
      <Toggle hideLabel label={te.dishAvailable(dish.name_fr)} checked={available} onChange={async (v) => {
        setAvailable(v);
        const res = await run(() => setAvailability(rid, dish.id, v), { success: v ? te.toastAvailable : te.toastSoldOut, refresh: false });
        if (!res.ok) setAvailable(!v);
      }} />
    </div>
  );
}

type CatState = { id: string | null; name_fr: string; name_en: string; name_ar: string; visible: boolean } | null;
function CategorySheet({ state, setState, onSubmit, pending, rid, run }: {
  state: CatState; setState: (s: CatState) => void; onSubmit: (e: FormEvent) => void; pending: boolean; rid: string;
  run: ReturnType<typeof useAction>["run"];
}) {
  const [confirm, setConfirm] = useState(false);
  const t = useT();
  const te = t.menuEditor.editor;
  return (
    <Sheet open={state !== null} onClose={() => { setState(null); setConfirm(false); }} title={state?.id ? te.editCategory : te.newCategory} closeLabel={t.close}
      footer={<Button form="cat-form" type="submit" size="lg" block loading={pending} disabled={!state?.name_fr.trim()}>{t.save}</Button>}>
      {state && (
        <form id="cat-form" onSubmit={onSubmit} className="flex flex-col gap-4">
          <Input label={te.name} value={state.name_fr} onChange={(e) => setState({ ...state, name_fr: e.target.value })} placeholder={te.namePlaceholder} maxLength={60} autoFocus />
          <Input label={te.nameEn} value={state.name_en} onChange={(e) => setState({ ...state, name_en: e.target.value })} placeholder={te.nameEnPlaceholder} maxLength={60} />
          <Input label={te.nameAr} dir="rtl" lang="ar" value={state.name_ar} onChange={(e) => setState({ ...state, name_ar: e.target.value })} placeholder={te.nameArPlaceholder} maxLength={60} />
          <Toggle label={te.visibleOnMenu} checked={state.visible} onChange={(v) => setState({ ...state, visible: v })} />
          {state.id && (
            confirm ? (
              <div className="rounded-md bg-danger-soft p-3">
                <p className="text-sm font-semibold text-danger">{te.deleteConfirm}</p>
                <div className="mt-2 flex gap-2">
                  <Button variant="danger" size="sm" onClick={async () => { const r = await run(() => deleteCategory(rid, state.id!), { success: te.catDeleted }); if (r.ok) setState(null); }}>{t.yesDelete}</Button>
                  <Button variant="ghost" size="sm" onClick={() => setConfirm(false)}>{t.cancel}</Button>
                </div>
              </div>
            ) : (
              <Button variant="ghost-danger" className="self-start" onClick={() => setConfirm(true)}>{te.deleteCategory}</Button>
            )
          )}
        </form>
      )}
    </Sheet>
  );
}
