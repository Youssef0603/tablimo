"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { IconX } from "@/components/icons";
import { Button, Card, EmptyState, Input, Sheet, Tabs, fieldClass } from "@/components/ui";
import { useAction } from "@/components/dashboard/use-action";
import { PhotoPicker } from "@/components/dashboard/PhotoPicker";
import { useT } from "@/i18n/client";
import { formatFCFA } from "@/lib/format";
import { imageUrl } from "@/lib/images";
import { addSpecial, copySpecials, deleteSpecial } from "@/server/actions/menu";

interface Special { id: string; title_fr: string; description_fr: string | null; price_fcfa: number | null; dish_id: string | null; image: string | null; branch_id?: string | null }
interface DishOpt { id: string; name: string; nameEn?: string | null; nameAr?: string | null; price: number | null; description: string | null; descriptionEn?: string | null; descriptionAr?: string | null }

export function SpecialsEditor({ rid, basePath, day, isTomorrow, yesterday, canCopyYesterday, specials, dishes, location = null }: {
  rid: string; basePath: string; day: string; isTomorrow: boolean; yesterday: string; canCopyYesterday: boolean; specials: Special[]; dishes: DishOpt[];
  /** Several locations: the one picked at the top of the panel. */
  location?: { id: string; name: string } | null;
}) {
  const router = useRouter();
  const { run, pending } = useAction();
  const t = useT();
  const ts = t.menuEditor.specials;
  const [open, setOpen] = useState(false);
  const [dishId, setDishId] = useState("");
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [descEn, setDescEn] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [titleAr, setTitleAr] = useState("");
  const [descAr, setDescAr] = useState("");
  const [price, setPrice] = useState("");
  const [forAll, setForAll] = useState(false);
  const tb = t.settings.branches;

  function pickDish(id: string) {
    setDishId(id);
    const d = dishes.find((x) => x.id === id);
    if (d) {
      setTitle(d.name); setDesc(d.description ?? ""); setPrice(d.price != null ? String(d.price) : "");
      setTitleEn(d.nameEn ?? ""); setDescEn(d.descriptionEn ?? "");
      setTitleAr(d.nameAr ?? ""); setDescAr(d.descriptionAr ?? "");
      setImage(null);
    }
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    const res = await run(() => addSpecial(rid, {
      valid_on: day, dish_id: dishId || null, title_fr: title, description_fr: desc,
      title_en: titleEn, description_en: descEn, title_ar: titleAr, description_ar: descAr, image_path: dishId ? null : image,
      branch_id: location && !forAll ? location.id : null,
      price_fcfa: price.trim() ? Number(price.replace(/\D/g, "")) : null,
    }), { success: ts.added });
    if (res.ok) { setOpen(false); setDishId(""); setTitle(""); setDesc(""); setTitleEn(""); setDescEn(""); setTitleAr(""); setDescAr(""); setPrice(""); setImage(null); }
  }

  return (
    <div className="flex flex-col gap-4">
      <Tabs label={ts.day} value={isTomorrow ? "demain" : "aujourdhui"} onChange={(v) => router.replace(`${basePath}${v === "demain" ? "?jour=demain" : ""}`)}
        items={[{ id: "aujourdhui", label: ts.today }, { id: "demain", label: ts.tomorrow }]} />

      {specials.length === 0 ? (
        <Card>
          <EmptyState icon="⭐" title={ts.emptyTitle} description={ts.emptyDesc}
            action={canCopyYesterday ? <Button variant="secondary" loading={pending} onClick={() => run(() => copySpecials(rid, yesterday, day, location?.id ?? null), { success: ts.copied })}>{ts.copyYesterday}</Button> : undefined} />
        </Card>
      ) : (
        <ul className="flex flex-col gap-2">
          {specials.map((s) => (
            <li key={s.id}>
              <Card className="flex items-start gap-3 border-accent/25 bg-accent-soft p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {s.image && <img src={imageUrl(s.image, 400)} alt="" className="size-16 shrink-0 rounded-md object-cover" />}
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{s.title_fr}</p>
                  {s.description_fr && <p className="text-sm text-ink-muted">{s.description_fr}</p>}
                  {s.price_fcfa != null && <p className="mt-1 font-bold text-accent-text">{formatFCFA(s.price_fcfa)}</p>}
                  {location && <p className="mt-1 text-xs font-semibold text-ink-muted">📍 {s.branch_id ? tb.specialsOnly(location.name) : tb.specialsAllBadge}</p>}
                </div>
                <button type="button" aria-label={ts.remove(s.title_fr)} onClick={() => run(() => deleteSpecial(rid, s.id), { success: ts.removed })} className="grid size-11 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-surface">
                  <IconX size={18} />
                </button>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <Button size="lg" block onClick={() => setOpen(true)}>{ts.addCta}</Button>

      <Sheet open={open} onClose={() => setOpen(false)} title={ts.addCta} closeLabel={t.close}
        footer={<Button form="special-form" type="submit" size="lg" block loading={pending} disabled={!title.trim() || (!dishId && !price.trim())}>{t.add}</Button>}>
        <form id="special-form" onSubmit={submit} className="flex flex-col gap-4">
          {location && (
            <Tabs label={tb.specialsFor} value={forAll ? "all" : "here"} onChange={(v) => setForAll(v === "all")}
              items={[{ id: "here", label: tb.specialsOnly(location.name) }, { id: "all", label: tb.specialsAll }]} />
          )}
          {dishes.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="sp-dish" className="text-sm font-semibold">{ts.fromDish}</label>
              <select id="sp-dish" value={dishId} onChange={(e) => pickDish(e.target.value)} className={fieldClass}>
                <option value="">{ts.custom}</option>
                {dishes.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
          )}
          <Input label={ts.titleLabel} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={ts.titlePlaceholder} maxLength={80} />
          <Input label={ts.detail} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder={ts.detailPlaceholder} maxLength={200} />
          <Input label={ts.price} inputMode="numeric" suffix="FCFA" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d ]/g, ""))}
            hint={!dishId && !price.trim() ? ts.priceRequired : undefined} />
          {!dishId && <PhotoPicker restaurantId={rid} kind="dish" value={image} label={ts.photo} onChange={(path) => setImage(path)} />}
          <details className="group rounded-md border border-line px-4 py-3">
            <summary className="cursor-pointer list-none text-sm font-semibold marker:hidden">
              <span className="me-1 inline-block transition-transform group-open:rotate-90 rtl:group-open:-rotate-90">›</span>{ts.translations}
            </summary>
            <div className="mt-4 flex flex-col gap-4">
              <Input label={ts.titleEn} lang="en" value={titleEn} onChange={(e) => setTitleEn(e.target.value)} maxLength={80} />
              <Input label={ts.detailEn} lang="en" value={descEn} onChange={(e) => setDescEn(e.target.value)} maxLength={200} />
              <Input label={ts.titleAr} dir="rtl" lang="ar" value={titleAr} onChange={(e) => setTitleAr(e.target.value)} maxLength={80} />
              <Input label={ts.detailAr} dir="rtl" lang="ar" value={descAr} onChange={(e) => setDescAr(e.target.value)} maxLength={200} />
            </div>
          </details>
        </form>
      </Sheet>
    </div>
  );
}
