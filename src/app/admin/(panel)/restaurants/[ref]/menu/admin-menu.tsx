"use client";
import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { IconCamera, IconCopy, IconPlus, IconSearch, IconSettings, IconX } from "@/components/icons";
import { Button, EmptyState, Input, Sheet, Toggle, fieldClass } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { cn } from "@/lib/cn";
import { formatFCFA } from "@/lib/format";
import { imageUrl } from "@/lib/images";
import { normalizeSearch } from "@/lib/text";
import { tagLabel } from "@/lib/tags";
import {
  createCategory, deleteCategory, deleteDish, duplicateDish, setAvailability, setPrice, updateCategory,
} from "@/server/actions/menu";
import type { EditableCategory, EditableDish } from "@/server/services/menu-admin";

type CatForm = { id: string | null; name_fr: string; name_en: string; name_ar: string; visible: boolean };
const digits = (s: string) => s.replace(/\D/g, "");

export function AdminMenu({ rid, base, menu }: { rid: string; base: string; menu: EditableCategory[] }) {
  const { run, pending } = useAction();
  const [selected, setSelected] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<CatForm | null>(null);
  const [toDelete, setToDelete] = useState<{ kind: "dish" | "category"; id: string; name: string } | null>(null);
  const total = menu.reduce((s, c) => s + c.dishes.length, 0);

  const q = normalizeSearch(query);
  const groups = useMemo(() => menu
    .filter((c) => selected === "all" || c.id === selected)
    .map((c) => ({ ...c, dishes: q ? c.dishes.filter((d) => normalizeSearch(`${d.name_fr} ${d.description_fr ?? ""}`).includes(q)) : c.dishes }))
    .filter((c) => !q || c.dishes.length > 0), [menu, selected, q]);

  async function saveCategory(e: FormEvent) {
    e.preventDefault();
    if (!cat) return;
    const input = { name_fr: cat.name_fr, name_en: cat.name_en, name_ar: cat.name_ar, visible: cat.visible };
    const res = await run(() => (cat.id ? updateCategory(rid, cat.id, input) : createCategory(rid, input)), { success: cat.id ? "Catégorie enregistrée" : "Catégorie créée" });
    if (res.ok) setCat(null);
  }
  async function confirmDelete() {
    if (!toDelete) return;
    const res = await run(() => (toDelete.kind === "dish" ? deleteDish(rid, toDelete.id) : deleteCategory(rid, toDelete.id)), { success: "Supprimé" });
    if (res.ok) { setToDelete(null); if (toDelete.kind === "category") { setCat(null); setSelected("all"); } }
  }
  const newCat = () => setCat({ id: null, name_fr: "", name_en: "", name_ar: "", visible: true });
  const editCat = (c: EditableCategory) => setCat({ id: c.id, name_fr: c.name_fr, name_en: c.name_en ?? "", name_ar: c.name_ar ?? "", visible: c.visible });

  if (menu.length === 0) {
    return (
      <div className="rounded-xl border border-line bg-surface">
        <EmptyState icon="📋" title="Aucune catégorie" description="Commencez par créer une catégorie (Plats, Boissons…)." action={<Button onClick={newCat} icon={<IconPlus size={18} />}>Nouvelle catégorie</Button>} />
        <CategorySheet cat={cat} setCat={setCat} onSubmit={saveCategory} pending={pending} />
      </div>
    );
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <IconSearch size={16} className="pointer-events-none absolute top-1/2 start-3 -translate-y-1/2 text-ink-subtle" />
          <label htmlFor="menu-search" className="sr-only">Rechercher un plat</label>
          <input id="menu-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher un plat…" className={cn(fieldClass, "ps-9")} />
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={newCat} icon={<IconPlus size={16} />}>Catégorie</Button>
          <Link href={`${base}/nouveau${selected !== "all" ? `?categorie=${menu.find((c) => c.id === selected)?.slug ?? ""}` : ""}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-3.5 text-sm font-medium text-canvas hover:opacity-90"><IconPlus size={16} /> Ajouter un plat</Link>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Catégories" className="no-scrollbar flex gap-1 overflow-x-auto lg:sticky lg:top-6 lg:flex-col">
          {[{ id: "all", name_fr: "Tout le menu", dishes: { length: total } } as const, ...menu].map((c) => (
            <button key={c.id} type="button" onClick={() => setSelected(c.id)} aria-pressed={selected === c.id}
              className={cn("flex shrink-0 items-center justify-between gap-3 rounded-lg px-3 py-2 text-start text-sm", selected === c.id ? "bg-surface font-semibold shadow-[0_0_0_1px_var(--line)]" : "text-ink-muted hover:bg-surface hover:text-ink")}>
              <span className="truncate">{c.name_fr}</span>
              <span className="text-xs tabular-nums text-ink-subtle">{c.dishes.length}</span>
            </button>
          ))}
        </nav>

        <div className="flex flex-col gap-6">
          {groups.length === 0 && <div className="rounded-xl border border-line bg-surface"><EmptyState icon="🔍" title="Aucun plat trouvé" /></div>}
          {groups.map((c) => (
            <section key={c.id} className="overflow-hidden rounded-xl border border-line bg-surface">
              <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
                <h2 className="flex items-center gap-2 font-semibold">{c.name_fr} {!c.visible && <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs font-medium text-ink-muted">Masquée</span>}</h2>
                <div className="flex items-center gap-1">
                  <Link href={`${base}/nouveau?categorie=${c.slug}`} className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-sm font-medium text-ink-muted hover:bg-surface-muted hover:text-ink"><IconPlus size={15} /> Plat</Link>
                  <button type="button" onClick={() => editCat(c)} aria-label={`Modifier la catégorie ${c.name_fr}`} className="grid size-8 place-items-center rounded-lg text-ink-muted hover:bg-surface-muted hover:text-ink"><IconSettings size={16} /></button>
                </div>
              </header>
              {c.dishes.length === 0 ? <p className="px-4 py-6 text-center text-sm text-ink-muted">Aucun plat dans cette catégorie.</p> : (
                <ul className="divide-y divide-line">
                  {c.dishes.map((d) => <DishLine key={d.id} rid={rid} d={d} href={`${base}/${d.slug}`} run={run}
                    onDuplicate={() => run(() => duplicateDish(rid, d.id), { success: "Plat dupliqué" })}
                    onDelete={() => setToDelete({ kind: "dish", id: d.id, name: d.name_fr })} />)}
                </ul>
              )}
            </section>
          ))}
        </div>
      </div>

      <CategorySheet cat={cat} setCat={setCat} onSubmit={saveCategory} pending={pending}
        onDelete={cat?.id ? () => setToDelete({ kind: "category", id: cat.id!, name: cat.name_fr }) : undefined} />

      <Sheet open={toDelete !== null} onClose={() => setToDelete(null)} title="Supprimer ?"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setToDelete(null)}>Annuler</Button><Button variant="danger" loading={pending} onClick={confirmDelete}>Supprimer</Button></div>}>
        <p className="text-[15px]">
          {toDelete?.kind === "category" ? <>La catégorie <strong>{toDelete.name}</strong> et tous ses plats seront supprimés.</> : <>Le plat <strong>{toDelete?.name}</strong> sera supprimé.</>} Cette action est définitive.
        </p>
      </Sheet>
    </>
  );
}

function DishLine({ rid, d, href, run, onDuplicate, onDelete }: {
  rid: string; d: EditableDish; href: string; run: ReturnType<typeof useAction>["run"]; onDuplicate: () => void; onDelete: () => void;
}) {
  const [price, setPriceText] = useState(d.price_fcfa != null ? String(d.price_fcfa) : "");
  const [available, setAvailable] = useState(d.available);
  const single = d.dish_variants.length === 0;
  async function commitPrice() {
    const v = Number(digits(price));
    if (!digits(price) || v === d.price_fcfa) { setPriceText(d.price_fcfa != null ? String(d.price_fcfa) : ""); return; }
    await run(() => setPrice(rid, { dishId: d.id }, v), { success: "Prix enregistré" });
  }
  return (
    <li className="grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-4 py-3 md:grid-cols-[48px_minmax(0,1fr)_150px_140px_auto]">
      {d.image_path ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl(d.image_path, 400)} alt="" width={48} height={48} loading="lazy" className="size-12 rounded-lg object-cover" />
      ) : <span aria-hidden className="grid size-12 place-items-center rounded-lg bg-surface-muted text-ink-subtle"><IconCamera size={18} /></span>}
      <Link href={href} className="min-w-0">
        <p className={cn("truncate font-medium hover:underline", !d.visible && "text-ink-muted line-through")}>{d.name_fr}</p>
        <p className="truncate text-sm text-ink-muted">{d.description_fr || <span className="text-warning">Sans description</span>}</p>
        {d.tags.length > 0 && <p className="mt-0.5 truncate text-xs text-ink-subtle">{d.tags.map((t) => tagLabel(t, "fr")?.label ?? t).join(" · ")}</p>}
      </Link>
      <div className="col-start-2 md:col-start-auto">
        {single ? (
          <label className="relative block">
            <span className="sr-only">Prix de {d.name_fr}</span>
            <input inputMode="numeric" value={price} onChange={(e) => setPriceText(digits(e.target.value))} onBlur={commitPrice}
              onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
              className={cn(fieldClass, "pe-14 text-end tabular-nums")} />
            <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-xs text-ink-muted">FCFA</span>
          </label>
        ) : (
          <Link href={href} className="text-sm tabular-nums hover:underline">dès {formatFCFA(Math.min(...d.dish_variants.map((v) => v.price_fcfa)))}<span className="block text-xs text-ink-muted">{d.dish_variants.length} options</span></Link>
        )}
      </div>
      <div className="col-start-3 row-start-1 md:col-start-auto md:row-start-auto [&_label]:flex-row-reverse [&_label]:justify-end [&_label]:gap-2.5">
        <Toggle label={available ? "Disponible" : "Épuisé"} description={undefined} checked={available} onChange={async (v) => {
          setAvailable(v);
          const res = await run(() => setAvailability(rid, d.id, v), { success: v ? "Disponible" : "Marqué épuisé" });
          if (!res.ok) setAvailable(!v);
        }} />
      </div>
      <div className="col-span-3 flex justify-end gap-1 md:col-span-1">
        <Link href={href} className="inline-flex h-8 items-center rounded-lg px-2.5 text-sm font-medium hover:bg-surface-muted">Modifier</Link>
        <button type="button" onClick={onDuplicate} aria-label={`Dupliquer ${d.name_fr}`} title="Dupliquer" className="grid size-8 place-items-center rounded-lg text-ink-muted hover:bg-surface-muted hover:text-ink"><IconCopy size={16} /></button>
        <button type="button" onClick={onDelete} aria-label={`Supprimer ${d.name_fr}`} title="Supprimer" className="grid size-8 place-items-center rounded-lg text-ink-muted hover:bg-danger-soft hover:text-danger"><IconX size={16} /></button>
      </div>
    </li>
  );
}

function CategorySheet({ cat, setCat, onSubmit, pending, onDelete }: {
  cat: CatForm | null; setCat: (c: CatForm | null) => void; onSubmit: (e: FormEvent) => void; pending: boolean; onDelete?: () => void;
}) {
  return (
    <Sheet open={cat !== null} onClose={() => setCat(null)} title={cat?.id ? "Modifier la catégorie" : "Nouvelle catégorie"}
      footer={<div className="flex items-center justify-between gap-2">
        {onDelete ? <Button variant="ghost-danger" onClick={onDelete}>Supprimer</Button> : <span />}
        <Button type="submit" form="category-form" loading={pending} disabled={!cat?.name_fr.trim()}>Enregistrer</Button>
      </div>}>
      {cat && (
        <form id="category-form" onSubmit={onSubmit} className="flex flex-col gap-4">
          <Input label="Nom" value={cat.name_fr} onChange={(e) => setCat({ ...cat, name_fr: e.target.value })} placeholder="Grillades" maxLength={60} autoFocus />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Nom en anglais" value={cat.name_en} onChange={(e) => setCat({ ...cat, name_en: e.target.value })} lang="en" maxLength={60} />
            <Input label="Nom en arabe" value={cat.name_ar} onChange={(e) => setCat({ ...cat, name_ar: e.target.value })} lang="ar" dir="rtl" maxLength={60} />
          </div>
          <Toggle label="Visible sur le menu" checked={cat.visible} onChange={(v) => setCat({ ...cat, visible: v })} />
        </form>
      )}
    </Sheet>
  );
}
