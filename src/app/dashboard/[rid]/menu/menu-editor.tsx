"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { IconPlus, IconSettings } from "@/components/icons";
import { Button, Card, EmptyState, Input, Sheet, Toggle } from "@/components/ui";
import { SortableList } from "@/components/dashboard/SortableList";
import { useAction } from "@/components/dashboard/use-action";
import { formatFCFA } from "@/lib/format";
import { imageUrl } from "@/lib/images";
import { cn } from "@/lib/cn";
import { createCategory, deleteCategory, reorderCategories, reorderDishes, setAvailability, updateCategory } from "@/server/actions/menu";
import type { EditableCategory, EditableDish } from "@/server/services/menu-admin";

function priceText(d: EditableDish) {
  if (d.dish_variants.length) return `dès ${formatFCFA(Math.min(...d.dish_variants.map((v) => v.price_fcfa)))}`;
  return d.price_fcfa != null ? formatFCFA(d.price_fcfa) : "—";
}

export function MenuEditor({ rid, menu }: { rid: string; menu: EditableCategory[] }) {
  const { run, pending } = useAction();
  const [catSheet, setCatSheet] = useState<{ id: string | null; name_fr: string; name_en: string; visible: boolean } | null>(null);
  const [reorderCats, setReorderCats] = useState(false);

  async function saveCategory(e: FormEvent) {
    e.preventDefault();
    if (!catSheet) return;
    const input = { name_fr: catSheet.name_fr, name_en: catSheet.name_en, visible: catSheet.visible };
    const res = await run(() => (catSheet.id ? updateCategory(rid, catSheet.id, input) : createCategory(rid, input)), { success: catSheet.id ? "Catégorie modifiée" : "Catégorie ajoutée" });
    if (res.ok) setCatSheet(null);
  }

  if (menu.length === 0) {
    return (
      <Card>
        <EmptyState icon="📋" title="Votre menu est vide" description="Commencez par créer une catégorie, par exemple « Plats » ou « Boissons »."
          action={<Button onClick={() => setCatSheet({ id: null, name_fr: "", name_en: "", visible: true })}>Créer une catégorie</Button>} />
        <CategorySheet state={catSheet} setState={setCatSheet} onSubmit={saveCategory} pending={pending} rid={rid} run={run} />
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" icon={<IconPlus size={18} />} onClick={() => setCatSheet({ id: null, name_fr: "", name_en: "", visible: true })}>Catégorie</Button>
        {menu.length > 1 && (
          <Button variant={reorderCats ? "primary" : "ghost"} size="sm" onClick={() => setReorderCats((v) => !v)} aria-pressed={reorderCats}>
            {reorderCats ? "Terminé" : "Réorganiser les catégories"}
          </Button>
        )}
      </div>

      {reorderCats ? (
        <SortableList
          items={menu}
          label={(c) => c.name_fr}
          onReorder={(ids) => run(() => reorderCategories(rid, ids), { success: "Ordre enregistré" })}
          className="divide-y divide-line overflow-hidden rounded-card border border-line/70 bg-surface shadow-card"
          render={(c, handle) => (
            <div className="flex items-center gap-2 py-1 pr-4 pl-1">{handle}<span className="font-bold">{c.name_fr}</span><span className="ml-auto text-sm text-ink-muted">{c.dishes.length}</span></div>
          )}
        />
      ) : (
        menu.map((c) => (
          <section key={c.id} aria-labelledby={`cat-${c.id}`}>
            <div className="mb-2 flex items-center gap-2">
              <h2 id={`cat-${c.id}`} className="flex-1 text-lg font-extrabold">
                {c.name_fr}
                {!c.visible && <span className="ml-2 rounded-full bg-surface-muted px-2 py-0.5 align-middle text-xs font-bold text-ink-muted">Masquée</span>}
              </h2>
              <button type="button" aria-label={`Modifier la catégorie ${c.name_fr}`} onClick={() => setCatSheet({ id: c.id, name_fr: c.name_fr, name_en: c.name_en ?? "", visible: c.visible })}
                className="grid size-11 place-items-center rounded-full text-ink-muted hover:bg-surface-muted">
                <IconSettings size={20} />
              </button>
            </div>
            {c.dishes.length > 0 && (
              <SortableList
                items={c.dishes}
                label={(d) => d.name_fr}
                onReorder={(ids) => run(() => reorderDishes(rid, c.id, ids), { success: "Ordre enregistré" })}
                className="divide-y divide-line overflow-hidden rounded-t-card border border-b-0 border-line/70 bg-surface shadow-card"
                render={(d, handle) => <DishLine rid={rid} dish={d} handle={handle} />}
              />
            )}
            <Link href={`/dashboard/${rid}/menu/plat/nouveau?categorie=${c.id}`}
              className={cn("flex min-h-12 items-center justify-center gap-2 border border-line/70 bg-surface text-sm font-bold text-accent-text shadow-card", c.dishes.length ? "rounded-b-card" : "rounded-card border-dashed")}>
              <IconPlus size={18} /> Ajouter un plat
            </Link>
          </section>
        ))
      )}
      <CategorySheet state={catSheet} setState={setCatSheet} onSubmit={saveCategory} pending={pending} rid={rid} run={run} />
    </div>
  );
}

function DishLine({ rid, dish, handle }: { rid: string; dish: EditableDish; handle: React.ReactNode }) {
  const [available, setAvailable] = useState(dish.available);
  const { run } = useAction();
  return (
    <div className="flex items-center gap-1 py-1.5 pr-2 pl-0.5">
      {handle}
      <Link href={`/dashboard/${rid}/menu/plat/${dish.id}`} className="flex min-h-14 min-w-0 flex-1 items-center gap-3">
        {dish.image_path ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl(dish.image_path, 400)} alt="" width={48} height={48} loading="lazy" className="size-12 shrink-0 rounded-md object-cover" />
        ) : (
          <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-md bg-surface-muted text-lg">🍽️</span>
        )}
        <span className="min-w-0">
          <span className={cn("block truncate font-semibold", !dish.visible && "text-ink-muted line-through")}>{dish.name_fr}</span>
          <span className="block text-sm text-ink-muted tabular-nums">{priceText(dish)}{!available && " · Épuisé"}</span>
        </span>
      </Link>
      <Toggle hideLabel label={`${dish.name_fr} disponible`} checked={available} onChange={async (v) => {
        setAvailable(v);
        const res = await run(() => setAvailability(rid, dish.id, v), { success: v ? "Disponible" : "Marqué épuisé", refresh: false });
        if (!res.ok) setAvailable(!v);
      }} />
    </div>
  );
}

type CatState = { id: string | null; name_fr: string; name_en: string; visible: boolean } | null;
function CategorySheet({ state, setState, onSubmit, pending, rid, run }: {
  state: CatState; setState: (s: CatState) => void; onSubmit: (e: FormEvent) => void; pending: boolean; rid: string;
  run: ReturnType<typeof useAction>["run"];
}) {
  const [confirm, setConfirm] = useState(false);
  return (
    <Sheet open={state !== null} onClose={() => { setState(null); setConfirm(false); }} title={state?.id ? "Modifier la catégorie" : "Nouvelle catégorie"}
      footer={<Button form="cat-form" type="submit" size="lg" block loading={pending} disabled={!state?.name_fr.trim()}>Enregistrer</Button>}>
      {state && (
        <form id="cat-form" onSubmit={onSubmit} className="flex flex-col gap-4">
          <Input label="Nom" value={state.name_fr} onChange={(e) => setState({ ...state, name_fr: e.target.value })} placeholder="Grillades" maxLength={60} autoFocus />
          <Input label="Nom en anglais (facultatif)" value={state.name_en} onChange={(e) => setState({ ...state, name_en: e.target.value })} placeholder="Grills" maxLength={60} />
          <Toggle label="Visible sur le menu" checked={state.visible} onChange={(v) => setState({ ...state, visible: v })} />
          {state.id && (
            confirm ? (
              <div className="rounded-md bg-danger-soft p-3">
                <p className="text-sm font-semibold text-danger">Supprimer la catégorie et tous ses plats ? C&apos;est définitif.</p>
                <div className="mt-2 flex gap-2">
                  <Button variant="danger" size="sm" onClick={async () => { const r = await run(() => deleteCategory(rid, state.id!), { success: "Catégorie supprimée" }); if (r.ok) setState(null); }}>Oui, supprimer</Button>
                  <Button variant="ghost" size="sm" onClick={() => setConfirm(false)}>Annuler</Button>
                </div>
              </div>
            ) : (
              <Button variant="ghost-danger" className="self-start" onClick={() => setConfirm(true)}>Supprimer la catégorie</Button>
            )
          )}
        </form>
      )}
    </Sheet>
  );
}
